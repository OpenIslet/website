// Checks that a build is the live site before it is deployed, so a plain `npm run build` can never go live by mistake.
// A plain build has the submission form switched off, the pages marked noindex and the connector shown as planned.
//
//   npm run build:live && npm run check:live     (checks ./dist)
//   node scripts/check-live-build.mjs <folder>    (checks another build folder)
//
// It prints what is wrong in plain words and exits with 1, or prints "Live build: OK" and exits with 0.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const MAX_STATIC_ASSET_BYTES = 20 * 1024 * 1024; // Keep every static Cloudflare asset safely below the 25 MiB hard ceiling.
// Only the two approved research encodings can exceed the general 20 MiB ceiling.
// Each must match its reviewed path, length and digest and remain below 25 MiB.
function isReviewedResearchFilm({ rel, abs, size }) {
  if (rel === 'research/islet-gaze-conjecture-26-evidence/Islet-GAZE-003.mp4') {
    return size === 24_005_563
      && size < 25 * 1024 * 1024
      && createHash('sha256').update(readFileSync(abs)).digest('hex') === '5b4c5df2a4932e5e0e4060f3165b7d37f3c7e9409559152c4165c54a1aad95b6';
  }
  return rel === 'research/islet-gaze-conjecture-26/Islet-GAZE.mp4'
    && size === 24_852_670
    && size < 25 * 1024 * 1024
    && createHash('sha256').update(readFileSync(abs)).digest('hex') === '29c45cb5cdbf9f72f65b53212c0ed792e7e2a31591156fcbf8a55550341d193c';
}

const read = (file) => (existsSync(join(dist, file)) ? readFileSync(join(dist, file), 'utf8') : null);
const problems = [];

function walkFiles(dir, prefix = '') {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walkFiles(abs, rel));
    else if (entry.isFile()) out.push({ rel, abs, size: statSync(abs).size });
  }
  return out;
}

const submit = read('submit/index.html');
const home = read('index.html');
const problem = read('problem/index.html');
const start = read('start/index.html');
const contributions = read('contributions/index.html');
const blueprint = read('blueprint/index.html');
const pack = read('openislet-starter-pack.md');
const changelog = JSON.parse(readFileSync('src/data/changelog.json', 'utf8'));

const INTENTIONAL_NOINDEX_HTML = new Set([
  '404.html',
  'submit/orcid/index.html',
  'submit/finish/index.html',
  'mcp/index.html',
  'graveyard/index.html',
  'contributors/index.html',
  'contribute/submit/index.html',
  'impact/index.html',
  'help/index.html',
]);

if (!submit || !home || !start || !contributions || !blueprint || !pack) {
  problems.push(`${dist}/ is not a finished build (a required page is missing, e.g. index, start, submit, contributions, blueprint, or openislet-starter-pack.md). Run npm run build:live first.`);
} else {
  if (!problem || !problem.includes('<h1') || !read('sitemap.xml')?.includes('/problem</loc>')) {
    problems.push('The problem is missing its page heading or sitemap entry.');
  }
  if (!submit.includes('data-open="true"')) problems.push('The submission form is built CLOSED: visitors would see "not open yet". Build with npm run build:live.');
  if (!submit.includes('method="post"') || !submit.includes('id="submit-fields" class="fields" disabled')) {
    problems.push('The submission form is missing static POST / disabled-fieldset protection against unscripted GET draft leaks.');
  }
  for (const f of walkFiles(dist)) {
    if (!f.rel.endsWith('.html')) continue;
    const norm = f.rel.replace(/\\/g, '/');
    if (INTENTIONAL_NOINDEX_HTML.has(norm) || norm.startsWith('therapeutics/v1.3/')) continue;
    const html = readFileSync(f.abs, 'utf8');
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) {
      problems.push(`Public page ${norm} is marked noindex, so search engines would drop it. Build with npm run build:live.`);
    }
  }
  if (!start.includes('https://mcp.openislet.org/mcp')) problems.push('Start here does not show the live connector address (https://mcp.openislet.org/mcp).');
  if (start.includes('mcp-staging')) problems.push('Start here mentions the staging connector.');
  if (/HLA-E (?:itself )?stays unchanged/i.test(blueprint)) problems.push('Blueprint page still contains stale "HLA-E stays unchanged" text.');
  for (const entry of changelog) {
    if (entry.contribution) {
      const frag = entry.contribution.toLowerCase();
      if (!blueprint.includes(`/contributions#${frag}`)) {
        problems.push(`Blueprint changelog is missing contributor credit link for ${entry.contribution}.`);
      }
      if (!contributions.includes(`id="${frag}"`)) {
        problems.push(`Contributions page is missing anchor id="${frag}" linked from Blueprint changelog.`);
      }
    }
  }
  const actualWords = pack.trim().split(/\s+/).length;
  const wordMatch = /About ([\d,]+) words/.exec(start);
  if (wordMatch) {
    const statedWords = Number(wordMatch[1].replace(/,/g, ''));
    if (Math.abs(actualWords - statedWords) / actualWords > 0.2) {
      problems.push(`Start here claims ~${statedWords} words, but openislet-starter-pack.md has ${actualWords} words.`);
    }
  }
  if (start.includes('exact quotes where the publisher allows them')) problems.push('Start here still claims get_study serves republished verbatim quotes.');
  if (start.includes('quoted sentence really says')) problems.push('Start here "Check the evidence" prompt still assumes republished verbatim quotes.');
  const downloads = read('downloads/index.html');
  for (const [label, body] of [['downloads', downloads], ['start', start], ['starter pack', pack]]) {
    if (body && (body.includes('ring1_atomic_effects_v0.5.jsonl') || body.includes('cross_study_discovery_graph.json'))) {
      problems.push(`Legacy Ring-1 artifact still referenced in live ${label}.`);
    }
  }
  const bundleMetaPath = join('connector', 'bundle', 'islet-1-draft', 'meta.json');
  const r2CegPath = join('connector', 'bundle', 'islet-1-draft', 'repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const releasePath = join('src', 'data', 'release.json');
  const downloadsJsonPath = join('src', 'data', 'downloads.json');
  const wranglerSitePath = 'wrangler.site.jsonc';
  const legacyStaticCegRel = join('downloads', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const legacyStaticCegDist = join(dist, legacyStaticCegRel);
  const legacyStaticCegPublic = join('public', legacyStaticCegRel);

  if (existsSync(legacyStaticCegDist)) {
    problems.push(`Static ${legacyStaticCegDist} must not exist in ${dist}/; context_evidence_graph_v1.json is served from R2 via site-worker/files.js.`);
  }
  if (existsSync(legacyStaticCegPublic)) {
    problems.push(`Static public/${legacyStaticCegRel} must be removed; context_evidence_graph_v1.json is served from R2 via site-worker/files.js.`);
  }
  for (const f of walkFiles(dist)) {
    if (f.size > MAX_STATIC_ASSET_BYTES && !isReviewedResearchFilm(f)) {
      problems.push(`Static asset ${dist}/${f.rel} is ${(f.size / (1024 * 1024)).toFixed(2)} MiB, exceeding the 20 MiB static safety ceiling (Cloudflare limit is 25 MiB).`);
    }
  }
  if (!existsSync(wranglerSitePath)) {
    problems.push(`Missing required site Worker config ${wranglerSitePath}.`);
  } else {
    const wText = readFileSync(wranglerSitePath, 'utf8');
    for (const req of ['"binding": "BUNDLE"', '"bucket_name": "openislet-bundle"', '/files/*', '/source', '/source/*', '/downloads/data/extracted/context_evidence_graph_v1.json', '/downloads/docs/*', '/downloads/scripts/*']) {
      if (!wText.includes(req)) {
        problems.push(`${wranglerSitePath} is missing required R2/Worker routing entry: ${req}`);
      }
    }
  }

  if (!existsSync(releasePath)) {
    problems.push('Missing required website metadata src/data/release.json.');
  }
  if (!existsSync(downloadsJsonPath)) {
    problems.push('Missing required website metadata src/data/downloads.json.');
  }
  if (!existsSync(bundleMetaPath)) {
    problems.push('Missing required connector bundle metadata connector/bundle/islet-1-draft/meta.json.');
  }
  if (!existsSync(r2CegPath)) {
    problems.push(`Missing required R2-backed CEG artifact at ${r2CegPath}. Run "npm run bundle --prefix connector".`);
  }
  if (existsSync(bundleMetaPath) && existsSync(releasePath) && existsSync(downloadsJsonPath) && existsSync(r2CegPath)) {
    const bMeta = JSON.parse(readFileSync(bundleMetaPath, 'utf8'));
    const rel = JSON.parse(readFileSync(releasePath, 'utf8'));
    const dlMeta = JSON.parse(readFileSync(downloadsJsonPath, 'utf8'));
    const hex64 = /^[0-9a-f]{64}$/;
    if (bMeta.source?.evidence_database !== 'context_evidence_graph_v1.json') {
      problems.push('Connector bundle meta.json does not declare context_evidence_graph_v1.json as sole evidence database.');
    }
    if (!hex64.test(String(rel.source_ceg_sha256 ?? ''))) {
      problems.push('src/data/release.json is missing a valid 64-hex source_ceg_sha256 digest.');
    }
    if (!hex64.test(String(bMeta.source?.ceg_sha256 ?? ''))) {
      problems.push('connector/bundle/islet-1-draft/meta.json is missing a valid 64-hex source.ceg_sha256 digest.');
    }
    const r2CegBytes = readFileSync(r2CegPath);
    const actualR2Sha = createHash('sha256').update(r2CegBytes).digest('hex');
    const dlEntry = dlMeta['data/extracted/context_evidence_graph_v1.json'];
    const declaredDlBytes = typeof dlEntry === 'number' ? dlEntry : dlEntry?.bytes;
    if (typeof declaredDlBytes !== 'number' || declaredDlBytes !== r2CegBytes.length) {
      problems.push(`R2-backed CEG artifact byte length (${r2CegBytes.length}) does not match src/data/downloads.json (${declaredDlBytes}).`);
    }
    if (hex64.test(String(rel.source_ceg_sha256 ?? '')) && actualR2Sha !== rel.source_ceg_sha256) {
      problems.push(`R2-backed CEG artifact SHA-256 (${actualR2Sha.slice(0, 12)}) does not match src/data/release.json (${rel.source_ceg_sha256.slice(0, 12)}).`);
    }
    if (hex64.test(String(bMeta.source?.ceg_sha256 ?? '')) && actualR2Sha !== bMeta.source.ceg_sha256) {
      problems.push(`R2-backed CEG artifact SHA-256 (${actualR2Sha.slice(0, 12)}) does not match connector bundle meta.json (${bMeta.source.ceg_sha256.slice(0, 12)}).`);
    }
    const publishedPath = 'src/data/published-sources.json';
    const published = existsSync(publishedPath) && JSON.parse(readFileSync(publishedPath, 'utf8'));
    if (!/^gen-[0-9a-f]{16}$/.test(published?.generation)) {
      problems.push('Missing a valid published catalog generation.');
    } else {
      const pinned = new Set([...pack.matchAll(/\/(?:source|files)\/(gen-[0-9a-f]{16})\//g)].map(m => m[1]));
      if (pinned.size !== 1 || !pinned.has(published.generation) || !pack.includes('/files/' + published.generation + '/catalog.json')) {
        problems.push('Starter pack is not pinned to active published generation ' + published.generation);
      }
      for (const entry of published.entries) {
        if (!pack.includes('/files/' + published.generation + '/' + entry.path) ||
            (entry.slug && !pack.includes('/source/' + published.generation + '/' + entry.slug))) {
          problems.push('Missing published starter-pack citation for ' + entry.path);
        }
      }
      for (const entry of published.pendingR2 ?? []) {
        if (Object.hasOwn(dlMeta, entry.path) && entry.path !== 'data/extracted/context_evidence_graph_v1.json') {
          const distDownload = join(dist, 'downloads', entry.path);
          if (!existsSync(distDownload)) {
            problems.push(`Pending-R2 asset listed in downloads.json is missing from ${distDownload}`);
          }
          if (!pack.includes(`/downloads/${entry.path}`)) {
            problems.push(`Missing pending-R2 starter-pack download link for ${entry.path}`);
          }
        } else if (!pack.includes(entry.path)) {
          problems.push(`Missing pending-R2 starter-pack citation for ${entry.path}`);
        }
      }
    }
  }
  if (contributions.includes('IIP-EXAMPLE')) problems.push('The Contributions page shows the labelled example rows. They must be off for the live site.');
}

// A direct video src overrides child sources. Static MP4s work in local preview
// but the production static host ignores Range requests and breaks seeking.
for (const [slug, filename, key] of [
  ['islet-gaze-conjecture-26', 'Islet-GAZE.mp4', 'islet-gaze'],
  ['islet-gaze-conjecture-26-follow-up', 'Islet-GAZE-002-narrated.mp4', 'islet-gaze-002'],
  ['islet-gaze-conjecture-26-evidence', 'Islet-GAZE-003.mp4', 'islet-gaze-003'],
]) {
  const folder = 'research/' + slug;
  const film = join(dist, folder, filename);
  const player = read(folder + '/index.html')?.match(/<video\b([^>]*)>([\s\S]*?)<\/video>/i);
  if (!existsSync(film) || !player) {
    problems.push('Missing research film or player in ' + folder);
    continue;
  }
  const hash = createHash('sha256').update(readFileSync(film)).digest('hex').slice(0, 12);
  const sources = Array.from(player[2].matchAll(/<source\b[^>]*\ssrc="([^"]+)"/gi), match => match[1]);
  if (/\ssrc\s*=/i.test(player[1]) || sources[0] !== '/media/' + key + '-' + hash + '.mp4'
      || sources[1] !== '/' + folder + '/' + filename) {
    problems.push('Expected a seekable /media/ source followed by the static fallback in ' + folder);
  }
}

if (problems.length) {
  console.error(`NOT a live build (${dist}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Live build: OK (${dist}: form open, pages indexable, live connector address, no example rows).`);
