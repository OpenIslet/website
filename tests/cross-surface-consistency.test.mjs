// Cross-surface consistency checks: whenever an Islet Improvement Proposal (IIP) or odds update changes a design,
// hurdle, citation, wet-lab metadata key or changelog entry, every place on the website, starter pack and connector
// that describes the same part must agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scienceRepo = process.env.OPENISLET_REPO ?? resolve(root, '..', 'OpenIslet');
const requireDist = process.env.CI_REQUIRE_DIST === '1';
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

test('Home points to the open designs and Blueprint keeps the reference comparison', (t) => {
  if (!requireDist && !existsSync(join(root, 'dist/index.html'))) return t.skip('Build the site first');
  const home = read('dist/index.html');
  const open = read('dist/blueprint/index.html');
  const reference = read('dist/blueprint/reference/index.html');
  assert.match(home, /id="designs"[^>]*>[\s\S]*?Open-S[\s\S]*?Open-N[\s\S]*?Open-C[\s\S]*?href="\/blueprint#open-designs"/);
  assert.match(open, /id="open-designs"/);
  for (const page of [home, open]) {
    assert.doesNotMatch(page, /id="reference-comparison"|How the computer model ranks the/);
  }
  assert.equal(reference.match(/id="designs"/g)?.length, 1);
  assert.match(reference, /id="reference-comparison"/);
  assert.match(reference, /How the computer model ranks the/);
  for (const name of ['A', 'B', 'X']) assert.ok(reference.includes('Gene edits in Design ' + name));
});

test('Blueprint #odds, #designs, #spec and reference illustrations carry no cross-section contradictions on Designs A, B and X', () => {
  const odds = readJson('src/data/success-probability.json');
  const blueprintTs = read('src/data/blueprint.ts');
  const specMd = read('src/content/blueprint-spec.md');
  const referenceDesigns = read('src/components/Designs.astro');

  for (const [name, text] of [
    ['src/data/blueprint.ts', blueprintTs],
    ['src/content/blueprint-spec.md', specMd],
    ['src/components/Designs.astro', referenceDesigns],
  ]) {
    assert.ok(!/HLA-E (?:itself )?stays unchanged/i.test(text), `${name} still claims HLA-E stays unchanged`);
  }

  const cloakPlain = odds.gates.find((g) => g.id === 'cloak')?.plain ?? '';
  if (/20-variant HLA-E/i.test(cloakPlain)) {
    assert.match(blueprintTs, /20-(?:variant|construct).*HLA-E/s, 'src/data/blueprint.ts should reflect the 20-variant HLA-E panel');
    assert.match(specMd, /20-construct.*HLA-E/s, 'src/content/blueprint-spec.md should reflect the 20-construct HLA-E panel');
  }

  const attackPlain = odds.gates.find((g) => g.id === 'attack')?.plain ?? '';
  if (/scar-free SERPINB9/i.test(attackPlain)) {
    assert.match(blueprintTs, /scar-free \(2A-free\)/i, 'src/data/blueprint.ts should explain the scar-free SERPINB9 comparator');
    assert.match(specMd, /scar-free \(`?2A`?-free\)/i, 'src/content/blueprint-spec.md should explain the scar-free SERPINB9 comparator');
  }
  if (/IL-1 and Fas/i.test(attackPlain)) {
    assert.match(blueprintTs, /Multi-miR\(IL1R1 \+ FAS\)/, 'src/data/blueprint.ts should include Multi-miR(IL1R1 + FAS) on Design X');
    assert.match(specMd, /Multi-miR\(IL1R1 \+ FAS\)/, 'src/content/blueprint-spec.md should include Multi-miR(IL1R1 + FAS)');
  }

  const oxygenPlain = odds.gates.find((g) => g.id === 'oxygen')?.plain ?? '';
  if (/140 µm bead-free/i.test(oxygenPlain)) {
    assert.match(blueprintTs, /140 µm bead-free/i, 'src/data/blueprint.ts should link Design B to the 140 µm bead-free sheet comparator');
    assert.match(specMd, /140 µm`? bead-free/i, 'src/content/blueprint-spec.md should link Design B to the 140 µm bead-free sheet comparator');
    assert.match(referenceDesigns, /140 µm bead-free/i, 'src/components/Designs.astro should note the 140 µm bead-free sheet comparator');
  }
});

test('every #ref-PMID in blueprint-spec.md and every locus PMID in blueprint.ts and openTrack.ts resolves to verified bibliography metadata', () => {
  const refs = readJson('src/data/references.json');
  const refsExtra = readJson('src/data/references.extra.json');
  const cachePath = join(scienceRepo, 'data/raw/doc_citation_metadata_cache.json');
  const docCache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')).pmids ?? {} : {};
  const hasMetadata = (id) => Boolean(refs[id]?.title || refsExtra[id]?.title || docCache[id]?.title);

  const specMd = read('src/content/blueprint-spec.md');
  const missingSpec = [...specMd.matchAll(/#ref-(\d{5,9})\b/g)]
    .map((m) => m[1])
    .filter((id) => !refs[id]?.title);
  assert.deepEqual(missingSpec, [], `Unresolved #ref-PMID citations in src/content/blueprint-spec.md: ${missingSpec.join(', ')}`);

  for (const rel of ['src/data/blueprint.ts', 'src/data/openTrack.ts']) {
    const src = read(rel);
    const extracted = [...src.matchAll(/pmids:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]));
    const malformed = extracted.filter((id) => !/^\d{7,9}$/.test(id));
    assert.deepEqual(malformed, [], `Malformed pmids in ${rel}: ${malformed.join(', ')}`);
    const unindexed = [...new Set(extracted.filter((id) => !hasMetadata(id)))];
    assert.deepEqual(unindexed, [], `Unindexed/phantom pmids in ${rel} (not in references.json, references.extra.json, or doc_citation_metadata_cache.json): ${unindexed.join(', ')}`);
  }

  const oqs = readJson('connector/data/open-questions.json');
  const badOq = oqs.flatMap((q) => (q.pmids ?? []).filter((id) => !/^\d{7,9}$/.test(String(id))).map((id) => `${q.id}:${id}`));
  assert.deepEqual(badOq, [], `Malformed pmids in connector/data/open-questions.json: ${badOq.join(', ')}`);
});

test('blueprint.astro renders contributor credits for both recent and older changelog entries', () => {
  const bpPage = read('src/pages/blueprint.astro');
  const creditBlocks = [...bpPage.matchAll(/class="cl__credit"/g)];
  assert.ok(creditBlocks.length >= 2, 'src/pages/blueprint.astro must render cl__credit in both recent and older changelog lists');
});

test('connector server derives wet-lab readout metadata keys from wetlab-endpoint-contract.json', () => {
  const serverTs = read('connector/src/server.ts');
  const contract = readJson('connector/src/core/wetlab-endpoint-contract.json');
  assert.ok(Array.isArray(contract.metadata_keys) && contract.metadata_keys.length >= 30, 'expected metadata_keys in wetlab-endpoint-contract.json');
  assert.match(serverTs, /WETLAB_METADATA_KEYS\.map/, 'connector/src/server.ts must derive wetlabReadoutsSchema metadata fields from WETLAB_METADATA_KEYS');
});

test('built starter pack word count and blueprint changelog credits stay in sync when dist/ is present', () => {
  const packPath = join(root, 'dist/openislet-starter-pack.md');
  if (requireDist) {
    assert.ok(existsSync(packPath), 'CI_REQUIRE_DIST=1 requires built dist/openislet-starter-pack.md');
  }
  if (existsSync(packPath)) {
    const pack = readFileSync(packPath, 'utf8');
    const actualWords = pack.trim().split(/\s+/).length;
    const startPage = read('dist/start/index.html');
    const m = /About ([\d,]+) words/.exec(startPage);
    assert.ok(m, 'expected "About X,000 words" in dist/start/index.html');
    const statedWords = Number(m[1].replace(/,/g, ''));
    const relDiff = Math.abs(actualWords - statedWords) / actualWords;
    assert.ok(
      relDiff <= 0.2 && Math.round(actualWords / 1000) * 1000 === statedWords,
      `dist/start/index.html states ~${statedWords} words, but dist/openislet-starter-pack.md has ${actualWords} words`,
    );
    assert.match(pack, /Four-hurdle computational odds/, 'starter pack should include the four-hurdle computational odds section');
    for (const target of ['/blueprint#open-odds', '/blueprint/reference#odds']) {
      assert.ok(pack.includes('https://openislet.org' + target), 'starter pack links directly to ' + target);
    }
    assert.match(pack, /\*\*Table 3A\.\*\*/, 'starter pack should include Table 3A controlled stepping stones');
    assert.match(pack, /\*\*Table 3B\.\*\*/, 'starter pack should include Table 3B edit-count Pareto frontier');
    assert.match(pack, /0\.0531/, 'starter pack should surface the #45 (0.0531) niche+switch-matched minimal HIP stepping stone');
    assert.doesNotMatch(pack, /0\.0526/, 'starter pack should not retain superseded 0.0526 stepping-stone score');
    assert.match(pack, /GY-017/, 'starter pack should include backfilled off-grid Idea Graveyard entries through GY-017');
  }

  const bpHtmlPath = join(root, 'dist/blueprint/index.html');
  if (requireDist) {
    assert.ok(existsSync(bpHtmlPath), 'CI_REQUIRE_DIST=1 requires built dist/blueprint/index.html');
  }
  if (existsSync(bpHtmlPath)) {
    const bpHtml = readFileSync(bpHtmlPath, 'utf8');
    assert.ok(bpHtml.includes('id="table-3-stepping-stones"'), 'dist/blueprint/index.html should render #table-3-stepping-stones beneath Table 3');
    assert.ok(bpHtml.includes('0.0531'), 'dist/blueprint/index.html should surface the #45 (0.0531) stepping-stone score');
    assert.ok(!bpHtml.includes('0.0526'), 'dist/blueprint/index.html should not retain superseded 0.0526 stepping-stone score');
    const changelog = readJson('src/data/changelog.json');
    for (const entry of changelog) {
      if (entry.contribution) {
        assert.ok(
          bpHtml.includes(`/contributions#${entry.contribution.toLowerCase()}`),
          `dist/blueprint/index.html is missing credit link for ${entry.contribution}`,
        );
      }
    }
  }
});

test('Idea Graveyard parity and downloadable protocol/Pareto JSONs stay locked across OpenIslet, website and starter-pack sources', () => {
  const release = readJson('src/data/release.json');
  const gyCards = readJson('src/data/graveyard.json');
  const gyRepo = readJson('src/data/idea_graveyard_v0.5.json');
  const assets = readJson('src/data/assets.json');
  const technicalSources = read('src/data/technical-sources.json');

  const gridCount = gyRepo.graveyard_entries.length;
  const offGridCount = gyRepo.off_grid_molecular_dead_end_guardrails?.guardrails?.length ?? 0;
  assert.equal(gridCount, 10, 'combinatorial grid graveyard_entries must remain 10');
  assert.ok(offGridCount >= 7, 'expected at least 7 off-grid Stage-0 guardrails');
  assert.equal(gyCards.length, gridCount + offGridCount, 'src/data/graveyard.json must match grid + off-grid repository rules 1-to-1');
  assert.equal(release.counts.graveyardRules, gyCards.length, 'release.counts.graveyardRules must equal total public Idea Graveyard entries');
  assert.equal(release.counts.graveyardGridRules, gridCount, 'release.counts.graveyardGridRules must equal 10');
  assert.equal(release.counts.graveyardOffGridRules, offGridCount, 'release.counts.graveyardOffGridRules must equal off-grid guardrail count');

  assert.ok(Array.isArray(release.steppingStones) && release.steppingStones.length >= 7, 'release.steppingStones must be populated by sync-data.mjs');
  assert.equal(release.paretoByEdits?.length, 8, 'release.paretoByEdits must cover K = 0..7');
  const step45 = release.steppingStones.find((s) => s.id === 'MINIMAL_HIP_NICHE_PLUS_SWITCH');
  assert.equal(step45?.rank, 45);
  assert.equal(step45?.children, 0.0531);

  const assetPaths = new Set(assets.map((a) => a.path));
  for (const reqPath of [
    'data/extracted/islet1_combinatorial_pareto_and_ladder_v0.8.0.json',
    'data/protocols/hip_core_fractional_factorial_v0.6.2.json',
    'data/protocols/wetlab_endpoint_contract_v0.8.0.json',
    'data/extracted/islet1_multiparadigm_portfolio_v0.8.0.json',
    'data/extracted/islet1_5arm_autologous_portfolio_v0.8.0.json',
    'data/constructs/islet1_design_y_fullstack_v2_v0.8.0.fasta',
    'data/constructs/islet1_d1b_auto_v2_v0.8.0.fasta',
    'data/constructs/islet1_locus2_ciita_modeb_comparators_v0.8.0.fasta',
  ]) {
    assert.ok(assetPaths.has(reqPath), `src/data/assets.json must expose ${reqPath} on /blueprint#data`);
    assert.ok(existsSync(join(root, 'public/downloads', reqPath)), `public/downloads/${reqPath} must exist`);
  }
  assert.match(technicalSources, /islet1_combinatorial_pareto_and_ladder_v0\.8\.0\.json/, 'The technical source list should list the Pareto/ladder summary JSON');
  assert.match(technicalSources, /hip_core_fractional_factorial_v0\.6\.2\.json/, 'The technical source list should list the 36-run Stage-0 protocol JSON');
  assert.match(technicalSources, /islet1_multiparadigm_portfolio_v0\.8\.0\.json/, 'The technical source list should list the 4-arm Design Y portfolio JSON');
  assert.match(technicalSources, /islet1_5arm_autologous_portfolio_v0\.8\.0\.json/, 'The technical source list should list the 5-arm autologous D1b-Auto portfolio JSON');
});

test('zero stale hardcoded CEG or corpus counts remain across website and connector sources', () => {
  const stalePattern = /\b(?:1,150|1,151|1,165|1,172|1,176|7,659|14,105|2,447|3,922)\b/;
  for (const rel of [
    'src/data/assets.json',
    'src/pages/ceg.astro',
    'src/components/BuildLayers.astro',
    'src/data/roadmap.ts',
    'src/components/Designs.astro',
    'connector/src/server.ts',
    'connector/src/core/layers.ts',
    'connector/src/core/blueprint.ts',
  ]) {
    const text = read(rel);
    const match = stalePattern.exec(text);
    assert.ok(!match, `${rel} contains stale hardcoded CEG/corpus count "${match?.[0]}" — use release.counts tokens instead`);
  }
  const release = readJson('src/data/release.json');
  assert.ok(Number.isInteger(release.counts.cegEmpiricalStudies) && release.counts.cegEmpiricalStudies > 0, 'release.counts.cegEmpiricalStudies must be populated by sync-data.mjs');
  assert.ok(Number.isInteger(release.counts.cegNonEmpiricalStudies) && release.counts.cegNonEmpiricalStudies >= 0, 'release.counts.cegNonEmpiricalStudies must be populated by sync-data.mjs');
  assert.equal(release.counts.cegEmpiricalStudies + release.counts.cegNonEmpiricalStudies, release.counts.cegStudies, 'empirical + non-empirical CEG records must sum to cegStudies');
});

test('all six blueprint designs (A, B, X, Y, D1, Z) stay wired across drawing, matrix, edit-by-edit, odds and changelog', () => {
  const blueprintTs = read('src/data/blueprint.ts');
  const blueprintAstro = read('src/pages/blueprint.astro');
  const figureAstro = read('src/components/BlueprintFigure.astro');
  const oddsAstro = read('src/components/Odds.astro');
  const specMd = read('src/content/blueprint-spec.md');
  const gyCards = readJson('src/data/graveyard.json');
  const contributions = readJson('src/data/contributions.json');
  const changelog = readJson('src/data/changelog.json');

  for (const id of ['A', 'B', 'X', 'Y', 'D1', 'Z']) {
    assert.match(blueprintTs, new RegExp(`id:\\s*'${id}'`), `src/data/blueprint.ts must define design ${id}`);
    assert.match(figureAstro, new RegExp(`\\b${id}\\b`), `src/components/BlueprintFigure.astro must render design ${id}`);
    assert.match(oddsAstro, new RegExp(`id:\\s*'${id}'`), `src/components/Odds.astro must include hurdle bar scenario ${id}`);
  }
  assert.match(blueprintAstro, /allBlueprintDesigns/, 'src/pages/blueprint.astro must render switcher, matrix and edit-by-edit from allBlueprintDesigns');
  assert.match(figureAstro, /changelog\[0\]\?\.date/, 'src/components/BlueprintFigure.astro must derive its title-block date from changelog[0]?.date');

  const knownGyIds = new Set(gyCards.map((gy) => gy.id));
  for (const m of specMd.matchAll(/\bGY-\d{3}\b/g)) {
    assert.ok(knownGyIds.has(m[0]), `src/content/blueprint-spec.md cites unknown Idea Graveyard ID ${m[0]}`);
  }
  const changelogIips = new Set(changelog.map((e) => e.contribution).filter(Boolean));
  for (const rec of contributions) {
    if (rec.id !== 'IIP-0001' && ['changed_blueprint', 'dead_end', 'evidence', 'open_question'].includes(rec.kind)) {
      assert.ok(changelogIips.has(rec.id), `merged ${rec.id} (${rec.kind}) in contributions.json must have a changelog entry in changelog.json`);
    }
  }

  const bpHtmlPath = join(root, 'dist/blueprint/index.html');
  const bpRefHtmlPath = join(root, 'dist/blueprint/reference/index.html');
  if (requireDist) {
    assert.ok(existsSync(bpHtmlPath), 'CI_REQUIRE_DIST=1 requires built dist/blueprint/index.html');
    assert.ok(existsSync(bpRefHtmlPath), 'CI_REQUIRE_DIST=1 requires built dist/blueprint/reference/index.html');
  }
  if (existsSync(bpHtmlPath)) {
    const bpHtml = readFileSync(bpHtmlPath, 'utf8');
    for (const id of ['open-s', 'open-n', 'open-c', 'open-mir', 'open-z', 'open-g', 'open-m']) {
      assert.ok(bpHtml.includes(`data-open-scen="${id}"`), `dist/blueprint/index.html missing open switcher button for ${id}`);
    }
    assert.ok(bpHtml.includes('id="open-designs"'), 'dist/blueprint/index.html missing #open-designs dot-matrix section');
    assert.ok(bpHtml.includes('id="open-edits"'), 'dist/blueprint/index.html missing #open-edits DNA cassette section');
    const dataSection = bpHtml.slice(bpHtml.indexOf('id="data"'));
    assert.ok(!dataSection.includes('1,151'), 'dist/blueprint/index.html #data must not contain stale 1,151 CEG count');
    assert.ok(dataSection.includes('typed records'), 'dist/blueprint/index.html #data should render dynamic typed records CEG label');
  }
  const release = readJson('src/data/release.json');
  assert.equal(release.variance.assumptions, 97.01, 'release.variance.assumptions must round to 97.01');
  assert.equal(release.variance.overlap, 2.88, 'release.variance.overlap must round independently to 2.88 (not 2.87)');
  assert.equal(release.variance.findings, 0.12, 'release.variance.findings must round to 0.12');
  const checksHtmlPath = join(root, 'dist/checks/index.html');
  if (existsSync(checksHtmlPath)) {
    const checksHtml = readFileSync(checksHtmlPath, 'utf8');
    const families = checksHtml.slice(checksHtml.indexOf('id="design-families"'));
    assert.match(families, /<summary\b[^>]*>\s*Open-R\s*<\/summary>/, '/checks #design-families should display Open-R');
    assert.match(families, /<summary\b[^>]*>\s*Open-Z\s*<\/summary>/, '/checks #design-families should display Open-Z');
    assert.ok(families.includes('Open-G · Early concept · on hold'), '/checks #design-families should note held Open-G');
    assert.ok(families.includes('O-miR-Open') && families.includes('Arm-Z-Open-EP'), '/checks #design-families must preserve canonical IDs inside disclosures');
  }
  if (existsSync(join(root, 'dist/openislet-starter-pack.md'))) {
    const packText = read('dist/openislet-starter-pack.md');
    for (const token of ['Open-R', 'Open-Z', 'Open-G', 'O-miR-Open', 'Arm-Z-Open-EP', 'Auto-GINS-Open', '97.01%', '2.88%', '0.12%', '49.55% to 57.71%']) {
      assert.ok(packText.includes(token), `dist/openislet-starter-pack.md missing ${token}`);
    }
    assert.ok(!packText.includes('2.87%'), 'dist/openislet-starter-pack.md must not report stale 2.87% variance overlap');
  }
  if (existsSync(bpRefHtmlPath)) {
    const bpRefHtml = readFileSync(bpRefHtmlPath, 'utf8');
    for (const id of ['A', 'B', 'X', 'Y', 'D1', 'Z']) {
      assert.ok(bpRefHtml.includes(`data-scen="${id}"`), `dist/blueprint/reference/index.html missing switcher button for ${id}`);
    }
    assert.ok(bpRefHtml.includes('id="table-3-stepping-stones"'), 'dist/blueprint/reference/index.html should render #table-3-stepping-stones');
    assert.ok(bpRefHtml.includes('0.0531'), 'dist/blueprint/reference/index.html should surface the #45 (0.0531) stepping-stone score');
    const refDataSection = bpRefHtml.slice(bpRefHtml.indexOf('id="data"'));
    assert.ok(!refDataSection.includes('1,151'), 'dist/blueprint/reference/index.html #data must not contain stale 1,151 CEG count');
    assert.ok(refDataSection.includes('typed records'), 'dist/blueprint/reference/index.html #data should render dynamic typed records CEG label');
  }
  const gyHtmlPath = join(root, 'dist/idea-graveyard/index.html');
  const packPath = join(root, 'dist/openislet-starter-pack.md');
  if (requireDist) {
    assert.ok(existsSync(gyHtmlPath), 'CI_REQUIRE_DIST=1 requires built dist/idea-graveyard/index.html');
    assert.ok(existsSync(packPath), 'CI_REQUIRE_DIST=1 requires built dist/openislet-starter-pack.md');
  }
  if (existsSync(gyHtmlPath) && existsSync(packPath)) {
    const gyHtml = readFileSync(gyHtmlPath, 'utf8');
    const pack = readFileSync(packPath, 'utf8');
    for (const gy of gyCards) {
      assert.ok(gyHtml.includes(gy.id), `dist/idea-graveyard/index.html missing ${gy.id}`);
      assert.ok(pack.includes(gy.id), `dist/openislet-starter-pack.md missing ${gy.id}`);
    }
  }
});

test('fail-closed GitHub IIP parity guardrail is wired into package.json, CI, and changelog/contributions parity', () => {
  const pkg = readJson('package.json');
  const contributions = readJson('src/data/contributions.json');
  const changelog = readJson('src/data/changelog.json');

  assert.ok(existsSync(join(root, 'scripts/check-iip-github-parity.mjs')), 'Missing scripts/check-iip-github-parity.mjs');
  assert.equal(pkg.scripts?.['check:iips'], 'node scripts/check-iip-github-parity.mjs', 'package.json must expose npm run check:iips');

  const ciRel = existsSync(join(root, '.github/workflows/ci.yml'))
    ? '.github/workflows/ci.yml'
    : 'scripts/export/github/workflows/ci.yml';
  assert.ok(existsSync(join(root, ciRel)), 'Missing GitHub Actions ci.yml');
  assert.match(read(ciRel), /npm run check:iips/, `${ciRel} must enforce npm run check:iips on every push/PR`);

  const contribIds = new Set(contributions.map((r) => r.id));
  for (const entry of changelog) {
    if (entry.contribution) {
      assert.ok(contribIds.has(entry.contribution), `changelog.json cites ${entry.contribution} missing from contributions.json`);
    }
  }
});
