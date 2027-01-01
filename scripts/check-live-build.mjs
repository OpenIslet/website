// Checks that a build is the live site before it is deployed, so a plain `npm run build` can never go live by mistake.
// A plain build has the submission form switched off, the pages marked noindex and the connector shown as planned.
//
//   export PUBLIC_DISCUSSION_OPEN=false          (or true, per the approved release)
//   npm run build:live && npm run check:live     (checks ./dist)
//   node scripts/check-live-build.mjs <folder>    (checks another build folder)
//
// It prints what is wrong in plain words and exits with 1, or prints "Live build: OK" and exits with 0.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { privateReview } from './private-review-files.mjs';

// Require release intent in the calling environment, independent of Astro's
// .env files. Never infer the intended mode from the rendered HTML.
const staging = process.argv[2] === '--discussion-staging';
const mode = staging ? 'true' : process.env.PUBLIC_DISCUSSION_OPEN;
if (mode !== 'true' && mode !== 'false') {
  console.error('Set PUBLIC_DISCUSSION_OPEN explicitly to true or false for both build:live and check:live.');
  process.exit(1);
}
const discussionOpen = mode === 'true';
const dist = staging ? 'dist-staging' : (process.argv[2] ?? 'dist');
// Test release intent against the reviewed source, independent of any old dist.
const origins = await import(pathToFileURL(resolve('src/data/origins.ts')).href);
const showOrigins = staging || origins.originsPreview === false;
if (!showOrigins && discussionOpen) {
  console.error('T1D Origins is unapproved. Discussion must launch together with Origins.');
  process.exit(1);
}
if (showOrigins) origins.validateOrigins(origins.candidates, staging && origins.originsPreview === true);
if (process.argv[2] === '--require-discussion-mode') process.exit(0);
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

// PUBLIC_QUEUE_API overrides PUBLIC_MCP_ENDPOINT. Inspect the rendered form,
// callbacks and discussion controls, including pages intentionally kept out of search.
const API = staging ? 'https://mcp-staging.openislet.org' : 'https://mcp.openislet.org';
const address = staging ? 'staging' : 'production';
const site = staging ? 'https://staging.openislet.org' : 'https://openislet.org';
const CALLBACKS = ['/submit/finish', '/submit/orcid'];
const requiredApiPages = new Map([
  ['submit/index.html', ['submit-form']],
  ...CALLBACKS.map(path => [path.slice(1) + '/index.html', ['result']]),
]);
const originsPath = 't1d-origins/index.html';
// The living theory takes correspondence directly. It has no connector thread.
const theoryPath = 'research/origins-000/index.html';
requiredApiPages.set(theoryPath, []);
// The synthesis and its permanent edition use the existing candidate thread.
const editions = new Set(['research/origins-001/index.html', 'research/origins-001/v2/index.html']);
for (const path of editions) requiredApiPages.set(path, discussionOpen ? ['reader-discussion'] : []);
const boardHref = '/t1d-origins/proposals';
const boardPath = boardHref.slice(1) + '/index.html';
if (showOrigins) requiredApiPages.set(originsPath, discussionOpen ? ['reader-discussion', 'op-dialog'] : []);
else if (existsSync(join(dist, 't1d-origins')) || existsSync(join(dist, 't1d-origins.html'))) {
  problems.push('A closed preview build must omit the T1D Origins route.');
}
if (discussionOpen) requiredApiPages.set(boardPath, ['reader-discussion', 'op-dialog']);
else if (existsSync(join(dist, boardHref.slice(1))) || existsSync(join(dist, boardHref.slice(1) + '.html'))) {
  problems.push('A closed discussion build must omit the proposal board.');
}
const sitemap = read('sitemap.xml') ?? '';
if (showOrigins ? !sitemap.includes('<loc>' + site + '/t1d-origins</loc>') : /\/t1d-origins\b/.test(sitemap)) {
  problems.push('The Origins sitemap entry must match the approved route and site origin.');
}
if (discussionOpen ? !sitemap.includes('<loc>' + site + boardHref + '</loc>') : sitemap.includes(boardHref)) {
  problems.push('The proposal board sitemap entry must match the discussion setting and site origin.');
}

// Cross-check the visible credit against the source. The validator above
// checks its structure and permalink, even if a stale page looks plausible.
function checkCredits(html) {
  const [candidate] = origins.candidates;
  const revisions = candidate.revisions ?? [];
  const text = value => value?.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replace(/&#(?:39|x27);|&apos;/gi, "'").replaceAll('&amp;', '&').trim();
  const rows = [...html.matchAll(/<li\s+data-origin-revision\b[^>]*>([\s\S]*?)<\/li>/g)];
  if (text(html.match(/<span\s+data-origin-proposer\b[^>]*>([^<]*)<\/span>/)?.[1]) !== candidate.proposer.trim()) {
    problems.push('Origins needs its approved proposer credit.');
  }
  if (rows.length !== revisions.length || revisions.some((rev, index) => {
    const row = rows[index][1];
    return !row.includes('datetime="' + rev.date + '"') ||
      text(row.match(/<h4\b[^>]*>([^<]*)<\/h4>/)?.[1]) !== rev.label.trim() ||
      text(row.match(/<p\s+data-revision-reason\b[^>]*>([^<]*)<\/p>/)?.[1]) !== rev.reason.trim() ||
      text(row.match(/<span\s+data-revision-credit\b[^>]*>([^<]*)<\/span>/)?.[1]) !== rev.contributors.join(', ').trim() ||
      row.match(/<a\s+data-revision-source\b[^>]*\shref="([^"]+)"/)?.[1] !== rev.href;
  })) problems.push('Origins revision history must give the date, change, reason, contributor credit and suggestion link.');
}

// The open build writes this registry before the connector is bundled.
// Check in both directions so a missing page or an unmapped new paper fails.
const paperIds = new Map();
if (discussionOpen) {
  const notice = (read('contact/index.html') ?? '').replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  if (!/<[a-z][^>]*\sid=["']discussion-privacy["']/i.test(notice) || (!staging && /\sdata-privacy-draft\b/i.test(notice))) {
    problems.push('An approved discussion privacy notice is required before launch.');
  }
  const noticeText = notice.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  if (!noticeText.includes('Public proposals') || !noticeText.includes('Anyone can read them immediately') ||
      /private proposals|only you and the moderator|discussion decisions stay private/i.test(noticeText)) {
    problems.push('The notice must make clear that GitHub proposals are immediately public.');
  }
  const registry = 'connector/src/discussion/papers.json';
  try {
    const papers = JSON.parse(readFileSync(registry, 'utf8'));
    const seen = new Set();
    if (!Array.isArray(papers) || !papers.length) throw new Error();
    for (const { id, slug } of papers) {
      const path = 'research/' + slug + '/index.html';
      if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug) || typeof id !== 'string' ||
          !/^OI-RES-\d+$/.test(id) || path === theoryPath || paperIds.has(path) || seen.has(id)) throw new Error();
      seen.add(id);
      paperIds.set(path, id);
      requiredApiPages.set(path, ['reader-discussion']);
    }
    if (!seen.has('OI-RES-003')) throw new Error();
  } catch {
    problems.push('Missing or invalid discussion registry ' + registry + '. Rebuild the website before the connector.');
  }
}

function checkApiPage(path, html) {
  if (!staging && /\sdata-privacy-draft\b/i.test(html)) problems.push(path + ' contains a draft privacy notice.');
  if (!showOrigins && /\bhref\s*=\s*["']?(?:https:\/\/openislet\.org)?\/t1d-origins\b/i.test(html)) {
    problems.push(path + ' still links to the hidden Origins preview.');
  }
  if (!discussionOpen && /\bhref\s*=\s*["']?(?:https:\/\/openislet\.org)?\/t1d-origins\/proposals\b/i.test(html)) {
    problems.push(path + ' still links to the closed proposal board.');
  }
  const isPaper = /^research\/[^/]+\/index\.html$/.test(path);
  const isOrigins = path === originsPath;
  const onCandidate = isOrigins || editions.has(path);
  const isBoard = path === boardPath;
  const targets = requiredApiPages.get(path) ?? [];
  if (!targets.length && !isPaper && !isOrigins && !/data-api|reader-discussion|op-dialog|data-propose/i.test(html)) return;
  // Only count rendered elements, never examples inside scripts or comments.
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const tags = markup.match(/<[a-z][\w-]*\b[^>]*>/gi) ?? [];
  const findId = id => {
    const pattern = new RegExp(`\\sid\\s*=\\s*(?:"${id}"|'${id}'|${id}(?=[\\s>]))`, 'i');
    return tags.filter(tag => pattern.test(tag));
  };
  const apiFields = tag => tag.match(/\sdata-api(?=[\s=>])/gi) ?? [];
  if (tags.reduce((count, tag) => count + apiFields(tag).length, 0) !== targets.length ||
      targets.some(id => {
        const matches = findId(id);
        return matches.length !== 1 || apiFields(matches[0]).length !== 1 ||
          !matches[0].includes(' data-api="' + API + '"');
      })) {
    problems.push(path + ' must use the exact ' + address + ' data-api ' + API + '.');
  }
  if ((isOrigins || isBoard) && !staging && /\bog-draft\b/.test(markup)) problems.push(path + ' still contains an Origins preview.');
  if (isOrigins && showOrigins) checkCredits(markup);
  const comments = findId('reader-discussion');
  const dialogs = findId('op-dialog');
  const links = tags.some(tag => /^<a\s/i.test(tag) && /\shref\s*=\s*["']?#reader-discussion["'\s>]/i.test(tag));
  const propose = tags.some(tag => /^<button\s/i.test(tag) && /\sdata-propose(?=[\s=>])/i.test(tag));
  if (path === theoryPath) {
    const mail = tags.filter(tag => /^<a\s/i.test(tag) &&
      tag.includes(' href="mailto:hello@openislet.org?subject=ORIGINS-000%20v0.6"'));
    if (mail.length !== 1) problems.push(path + ' needs the ORIGINS-000 correspondence link.');
    if (comments.length || dialogs.length || links || propose ||
        tags.some(tag => /\sdata-(?:paper|surface)\b|#reader-discussion/i.test(tag))) {
      problems.push(path + ' must keep correspondence separate from other papers and proposals.');
    }
  } else if (discussionOpen && (isPaper || onCandidate || isBoard)) {
    const paper = isBoard ? 'OCP-BOARD' : onCandidate ? 'OI-RES-003' : paperIds.get(path);
    const section = comments[0] ?? '';
    if (!paper) problems.push(path + ' has no matching connector discussion registry entry.');
    if (comments.length !== 1 || !/^<section\s/.test(section) || !links ||
        !section.includes(' data-paper="' + paper + '"') ||
        (onCandidate ? !section.includes(' data-surface="ORIGINS-001"') : /\sdata-surface\b/.test(section))) {
      problems.push(path + ' needs reader comments linked to the correct paper and surface.');
    }
    const hasProposal = dialogs.length === 1 && /^<dialog\s/.test(dialogs[0]) && propose;
    if ((isOrigins || isBoard) ? !hasProposal : (dialogs.length || propose)) {
      problems.push(path + ' must show candidate proposal controls on Origins only.');
    }
    if (isOrigins && !tags.some(tag => /^<a\s/i.test(tag) && tag.includes(' href="' + boardHref + '"'))) {
      problems.push(path + ' needs a link to the public proposal board.');
    }
    if (isOrigins || isBoard) {
      const composer = markup.match(/<dialog\b[^>]*\sid=["']op-dialog["'][^>]*>([\s\S]*?)<\/dialog>/i)?.[1] ?? '';
      const copy = composer.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      if (!/\bGitHub\b/i.test(copy) || !/\b(public|anyone can read)\b/i.test(copy) ||
          /\b(privately|private|confidential)\b/i.test(copy) || /\s(?:form)?action\s*=/i.test(composer)) {
        problems.push(path + ' needs the public GitHub proposal composer without a website submission action.');
      }
    }
  } else if (comments.length || dialogs.length || links || propose) {
    problems.push(path + ' has unexpected discussion or proposal controls.');
  }
  if (targets.includes('result')) {
    const beforeLoads = html.split(/<(?:link|script)\b/i, 1)[0];
    if (!beforeLoads.includes('<meta name="referrer" content="no-referrer">') ||
        !/<meta http-equiv="Content-Security-Policy" content="script-src 'self'(?: 'sha256-[\w+/=]+')*">/.test(beforeLoads)) {
      problems.push('Missing callback privacy controls before resource loads on ' + path);
    }
  }
}

function checkApiHeaders() {
  const rules = new Map((read('_headers') ?? '').split(/\r?\n(?=\/)/).map(rule => {
    const [path, ...fields] = rule.split(/\r?\n/);
    return [path, fields.map(line => line.trim())];
  }));
  for (const path of ['/*', ...CALLBACKS.flatMap(p => [p, p + '/', p + '/index.html'])]) {
    const fields = rules.get(path) ?? [];
    const policies = fields.filter(field => field.startsWith('Content-Security-Policy:'));
    const sources = policies[0]?.match(/;\s*connect-src ([^;]+)/)?.[1];
    if (policies.length !== 1 || sources !== "'self' " + API) {
      problems.push('Expected only the ' + address + ' connector and self in connect-src for ' + path);
    }
    if (path !== '/*' && (!fields.includes('! Content-Security-Policy') || !fields.includes('! Referrer-Policy') ||
        !fields.includes('Referrer-Policy: no-referrer') || !fields.includes('Cache-Control: private, no-store') ||
        !/; script-src 'self'(?: 'sha256-[\w+/=]+')*;/.test(policies[0] ?? ''))) {
      problems.push('Missing callback privacy headers for ' + path);
    }
  }
}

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
  checkApiHeaders();
  for (const path of requiredApiPages.keys()) {
    if (!existsSync(join(dist, path))) problems.push('Missing required page ' + path);
  }
  for (const f of walkFiles(dist)) {
    if (privateReview(f.rel)) problems.push('Private review artifact in site output: ' + f.rel);
    if (!f.rel.endsWith('.html')) continue;
    const norm = f.rel.replace(/\\/g, '/');
    const html = readFileSync(f.abs, 'utf8');
    checkApiPage(norm, html);
    if (staging) continue;
    if (INTENTIONAL_NOINDEX_HTML.has(norm) || norm.startsWith('therapeutics/v1.3/')) continue;
    if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) {
      problems.push(`Public page ${norm} is marked noindex, so search engines would drop it. Build with npm run build:live.`);
    }
  }
  if (staging) {
    const policy = JSON.parse(read('security-headers.json') ?? '{}')['Content-Security-Policy'] ?? '';
    if (policy.match(/;\s*connect-src ([^;]+)/)?.[1] !== "'self' " + API) problems.push('Incorrect staging Worker connect-src.');
    if (!start.includes(API + '/mcp') || !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(home) ||
        !/^Disallow: \/$/m.test(read('robots.txt') ?? '')) problems.push('Expected a private, non-indexable staging site.');
    if (problems.length) {
      console.error('Invalid private staging build:\n- ' + problems.join('\n- '));
      process.exit(1);
    }
    console.log('Private staging controls: OK. This check does not authorise publication.');
    process.exit(0);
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
console.log(`Live build: OK (${dist}: form open, discussion ${discussionOpen ? 'open' : 'closed'}, pages indexable, live connector address, no example rows).`);
