// The security headers for every page, written after each build (an Astro integration, see astro.config.mjs).
//  - <outDir>/_headers               what Cloudflare adds to the live site's files
//  - <outDir>/security-headers.json  the same list for site-worker/staging-gate.js: staging answers from Worker code,
//                                    which _headers does not reach
//  - <outDir>/.assetsignore          keeps that JSON file from being uploaded as a page
// The Content-Security-Policy lets in only this site's own files, the connector the forms talk to (each page's
// data-api), the small scripts written into the pages, each by its hash, and Cloudflare's visitor counter. Nothing
// else is typed in by hand, so a new inline script or connector address is picked up by the next build. The build stops on an inline event handler
// (onclick="…") or a javascript: link, because the policy would quietly block them.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Script types the browser runs. Anything else (JSON data, for example) is not covered by the policy.
const RUNS = new Set(['', 'module', 'text/javascript', 'application/javascript']);
// Cloudflare reads at most 2,000 characters on one _headers line.
const MAX_LINE = 2000;
// Cloudflare Web Analytics (visitor counts and countries; Kev, 30 October 2026). Cloudflare adds its script to each
// page itself; the script's file name carries a version, so the whole host is allowed. It reports to /cdn-cgi/rum on
// this site's own address, which 'self' already covers.
const CLOUDFLARE_ANALYTICS = 'https://static.cloudflareinsights.com';
export const CALLBACKS = ['/submit/finish', '/submit/orcid'];
const callbackPaths = new Map(CALLBACKS.map(route => [route.slice(1) + '/index.html', route]));

/** Reads every built page: the hashes of its inline scripts, the connector it calls, and anything the policy would block. */
export async function readPages(dir) {
  const hashes = new Set();
  const origins = new Set();
  const problems = [];
  const callbacks = new Map();
  const files = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.html')).sort();
  for (const file of files) {
    const html = await readFile(join(dir, file), 'utf8');
    const route = callbackPaths.get(file.replaceAll('\\', '/'));
    const pageHashes = new Set();
    for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\ssrc\s*=/i.test(attrs)) continue;
      const type = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? '').toLowerCase();
      if (RUNS.has(type)) {
        const hash = createHash('sha256').update(body, 'utf8').digest('base64');
        hashes.add(hash);
        pageHashes.add(hash);
      }
    }
    if (route) callbacks.set(route, { file, html, hashes: pageHashes });
    for (const [, api] of html.matchAll(/\sdata-api="([^"]+)"/g)) {
      try {
        origins.add(new URL(api).origin);
      } catch {
        problems.push(`${file}: data-api "${api}" is not an address`);
      }
    }
    for (const [tag] of html.matchAll(/<[a-z][^>]*?\son[a-z]+\s*=/gi)) problems.push(`${file}: inline event handler in ${tag.slice(0, 80)}`);
    if (/\s(?:href|src|action)\s*=\s*["']?\s*javascript:/i.test(html)) problems.push(`${file}: a javascript: link`);
  }
  return { pages: files.length, hashes, origins, problems, callbacks };
}

/** The header list, from what readPages found. */
function scriptPolicy(hashes, callback) {
  const sources = ["script-src 'self'"];
  if (!callback) sources.push(CLOUDFLARE_ANALYTICS);
  return [...sources, ...[...hashes].sort().map(h => `'sha256-${h}'`)].join(' ');
}

export function securityHeaders({ hashes, origins }, callback = false) {
  const policy = [
    "default-src 'self'",
    scriptPolicy(hashes, callback),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    "worker-src 'self' blob:",
    ["connect-src 'self'", ...[...origins].sort()].join(' '),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': policy,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': callback ? 'no-referrer' : 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000',
  };
}

export default function securityHeadersIntegration() {
  return {
    name: 'openislet-security-headers',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const found = await readPages(out);
        if (found.problems.length) throw new Error(`The security policy would block part of these pages:\n  ${found.problems.join('\n  ')}`);
        const headers = securityHeaders(found);
        const lines = ['/*', ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)];
        // The live static asset server applies every matching rule in order. Remove the
        // global values first so each callback has one unambiguous policy.
        for (const route of CALLBACKS) {
          const page = found.callbacks.get(route);
          if (!page) throw new Error('Missing sign-in callback ' + route);
          const custom = securityHeaders({ hashes: page.hashes, origins: found.origins }, true);
          for (const path of [route, route + '/', route + '/index.html']) {
            lines.push(path, '  ! Content-Security-Policy', '  ! Referrer-Policy',
              '  Content-Security-Policy: ' + custom['Content-Security-Policy'],
              '  Referrer-Policy: no-referrer', '  Cache-Control: private, no-store');
          }

          // The staging gate sends common headers and private, no-store on all pages.
          // A second, additive script policy also excludes analytics there. Astro can
          // inline small modules, so derive the permitted hashes from the built HTML.
          const marker = '<meta name="referrer" content="no-referrer">';
          const start = page.html.indexOf(marker);
          if (start < 0 || /<(?:script|link)\b/i.test(page.html.slice(0, start))) {
            throw new Error('Missing early no-referrer policy on ' + route);
          }
          const meta = `<meta http-equiv="Content-Security-Policy" content="${scriptPolicy(page.hashes, true)}">`;
          if (!page.html.includes(meta)) {
            await writeFile(join(out, page.file), page.html.replace(marker, marker + '\n    ' + meta));
          }
        }
        const long = lines.find((line) => line.length > MAX_LINE);
        if (long) throw new Error(`A _headers line is ${long.length} characters, over Cloudflare's ${MAX_LINE}: ${long.slice(0, 60)}…`);
        await writeFile(join(out, '_headers'), `${lines.join('\n')}\n`);
        await writeFile(join(out, 'security-headers.json'), `${JSON.stringify(headers, null, 2)}\n`);
        await writeFile(join(out, '.assetsignore'), 'security-headers.json\n');
        logger.info(`security headers: ${found.hashes.size} inline scripts allowed by hash over ${found.pages} pages; connector ${[...found.origins].join(', ') || 'none'}`);
      },
    },
  };
}
