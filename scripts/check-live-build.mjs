// Checks that a build is the live site before it is deployed, so a plain `npm run build` can never go live by mistake.
// A plain build has the submission form switched off, the pages marked noindex and the connector shown as planned.
//
//   npm run build:live && npm run check:live     (checks ./dist)
//   node scripts/check-live-build.mjs <folder>    (checks another build folder)
//
// It prints what is wrong in plain words and exits with 1, or prints "Live build: OK" and exits with 0.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const read = (file) => (existsSync(join(dist, file)) ? readFileSync(join(dist, file), 'utf8') : null);
const problems = [];

const submit = read('submit/index.html');
const home = read('index.html');
const start = read('start/index.html');
const contributions = read('contributions/index.html');
const blueprint = read('blueprint/index.html');
const pack = read('openislet-starter-pack.md');
const changelog = JSON.parse(readFileSync('src/data/changelog.json', 'utf8'));

if (!submit || !home || !start || !blueprint || !pack) {
  problems.push(`${dist}/ is not a finished build (a page is missing). Run npm run build:live first.`);
} else {
  if (!submit.includes('data-open="true"')) problems.push('The submission form is built CLOSED: visitors would see "not open yet". Build with npm run build:live.');
  if (/<meta name="robots" content="[^"]*noindex/.test(home)) problems.push('The pages are marked noindex, so search engines would drop the site. Build with npm run build:live.');
  if (!start.includes('https://mcp.openislet.org/mcp')) problems.push('Start here does not show the live connector address (https://mcp.openislet.org/mcp).');
  if (start.includes('mcp-staging')) problems.push('Start here mentions the staging connector.');
  if (/HLA-E (?:itself )?stays unchanged/i.test(blueprint)) problems.push('Blueprint page still contains stale "HLA-E stays unchanged" text.');
  for (const entry of changelog) {
    if (entry.contribution && !blueprint.includes(`/contributions#${entry.contribution.toLowerCase()}`)) {
      problems.push(`Blueprint changelog is missing contributor credit link for ${entry.contribution}.`);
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
  const releasePath = join('src', 'data', 'release.json');
  const downloadsJsonPath = join('src', 'data', 'downloads.json');
  const stagedCegRel = join('downloads', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const stagedCegDist = join(dist, stagedCegRel);
  const stagedCegPublic = join('public', stagedCegRel);

  if (!existsSync(releasePath)) {
    problems.push('Missing required website metadata src/data/release.json.');
  }
  if (!existsSync(downloadsJsonPath)) {
    problems.push('Missing required website metadata src/data/downloads.json.');
  }
  if (!existsSync(bundleMetaPath)) {
    problems.push('Missing required connector bundle metadata connector/bundle/islet-1-draft/meta.json.');
  }
  if (!existsSync(stagedCegDist)) {
    problems.push(`Missing required staged CEG download at ${stagedCegDist}.`);
  }
  if (existsSync(bundleMetaPath) && existsSync(releasePath) && existsSync(downloadsJsonPath) && existsSync(stagedCegDist)) {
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
    const stagedBytes = readFileSync(stagedCegDist);
    const actualStagedSha = createHash('sha256').update(stagedBytes).digest('hex');
    const dlEntry = dlMeta['data/extracted/context_evidence_graph_v1.json'];
    const declaredDlBytes = typeof dlEntry === 'number' ? dlEntry : dlEntry?.bytes;
    if (typeof declaredDlBytes !== 'number' || declaredDlBytes !== stagedBytes.length) {
      problems.push(`Staged CEG download byte length (${stagedBytes.length}) does not match src/data/downloads.json (${declaredDlBytes}).`);
    }
    if (hex64.test(String(rel.source_ceg_sha256 ?? '')) && actualStagedSha !== rel.source_ceg_sha256) {
      problems.push(`Staged CEG download SHA-256 (${actualStagedSha.slice(0, 12)}) does not match src/data/release.json (${rel.source_ceg_sha256.slice(0, 12)}).`);
    }
    if (hex64.test(String(bMeta.source?.ceg_sha256 ?? '')) && actualStagedSha !== bMeta.source.ceg_sha256) {
      problems.push(`Staged CEG download SHA-256 (${actualStagedSha.slice(0, 12)}) does not match connector bundle meta.json (${bMeta.source.ceg_sha256.slice(0, 12)}).`);
    }
    if (existsSync(stagedCegPublic)) {
      const publicSha = createHash('sha256').update(readFileSync(stagedCegPublic)).digest('hex');
      if (publicSha !== actualStagedSha) {
        problems.push(`public/${stagedCegRel} (${publicSha.slice(0, 12)}) diverges from ${stagedCegDist} (${actualStagedSha.slice(0, 12)}).`);
      }
    }
  }
}
if (contributions && contributions.includes('IIP-EXAMPLE')) problems.push('The Contributions page shows the labelled example rows. They must be off for the live site.');

if (problems.length) {
  console.error(`NOT a live build (${dist}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Live build: OK (${dist}: form open, pages indexable, live connector address, no example rows).`);
