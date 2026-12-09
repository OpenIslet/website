// Guardrail #4: Registry-driven retired-component, stale-phrase, stale-count, and historical-token drift linter.
// Reads canonical retired_components from blueprint_spec_registry.json and fails closed if retired items appear
// as active primary recommendations, if stale design counts/corpus counts leak, or if live tokens sit in
// historical Wave 5/6/7 sentences in spec-template.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const registryPath = join(root, 'public/downloads/data/protocols/blueprint_spec_registry.json');
const requireDist = process.env.CI_REQUIRE_DIST === '1';
const RETIRED_CONTEXT_RE =
  /\b(retir\w*|remov\w*|legacy|archiv\w*|comparator|cold-storage|ban(?:ned|ning)?|block(?:ed|ing|s)?|exclud\w*|graveyard|historical|purg\w*|prohibit\w*|withdrawn|replac\w*|supersed\w*|forbid\w*|non-executable|0\.00\s*pp|zero\s+(?:odds\s+|failed-biologic\s+)?credit|zero\s+TXNIP-KO|counterfactual|fail(?:ed|s|ure)\w*|unqualified|us-held|held\s+out|GY-0(?:26|33|40|41)|GATE-33|Gate 33|GATE-40|Gate 40|Table 5|RETIRED_|PERMANENTLY_|US_HELD_)\b/i;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) walk(abs, out);
    else if (entry.isFile()) out.push(abs);
  }
  return out;
}

test('retired components from blueprint_spec_registry.json never appear as active primary choices in blueprint surfaces', () => {
  assert.ok(existsSync(registryPath), 'Missing public/downloads/data/protocols/blueprint_spec_registry.json');
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  const retiredIds = new Set(registry.retired_components.map((r) => r.component_id));

  const guardedRetired = [
    { id: 'hTMPK', re: /\bhTMPK(?:-F105Y)?\b/g },
    { id: 'INS-L82I', re: /\bINS-L82I\b/g },
    { id: 'GATE-40 pirfenidone', re: /\b(?:GATE-40|Gate 40)\s+pirfenidone\b|\bpirfenidone\s*\((?:GATE-40|Gate 40)\)/gi },
    { id: '1.5 mm TMTD-alginate', re: /1\.5\s*mm\s+TMTD-alginate/gi },
    { id: 'ACTB::huEGFRt', re: /ACTB::huEGFRt/g },
    { id: 'TXNIP-KO', re: /\bTXNIP-KO\b/g },
    { id: 'SHIELD v3.0', re: /\bSHIELD\s+v3\.0\b/g },
    { id: 'DONTEAT', re: /\bDONTEAT\b/g },
    { id: 'FcCAP', re: /\bFcCAP\b/g },
    { id: 'NKCALM', re: /\bNKCALM\b/g },
    { id: 'PMAIP1 KO', re: /\bPMAIP1\s+KO\b|\bPMAIP1\s+knockout\b/gi },
    { id: 'OpenFokI-Het-v2 [US-held]', re: /\bOpenFokI-Het-v2\b/g },
  ];

  assert.equal(
    guardedRetired.length,
    registry.retired_components.length,
    `guardedRetired (${guardedRetired.length}) must cover all ${registry.retired_components.length} retired_components in blueprint_spec_registry.json`,
  );
  for (const item of guardedRetired) {
    assert.ok(retiredIds.has(item.id), `Expected ${item.id} in blueprint_spec_registry.json retired_components`);
  }

  const targetFiles = [
    'src/content/blueprint-spec.md',
    'src/data/blueprint.ts',
    'src/components/BlueprintFigure.astro',
    'src/data/openTrack.ts',
    'src/data/graveyard.json',
    'src/data/roadmap.ts',
    'src/data/assets.json',
    'connector/data/open-questions.json',
  ];
  const starterRel = 'dist/openislet-starter-pack.md';
  if (requireDist) {
    assert.ok(existsSync(join(root, starterRel)), 'CI_REQUIRE_DIST=1 requires built dist/openislet-starter-pack.md');
  }
  if (existsSync(join(root, starterRel))) {
    targetFiles.push(starterRel);
  }

  const violations = [];
  for (const rel of targetFiles) {
    const lines = read(rel).split('\n');
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      const isTableRow = line.trim().startsWith('|');
      if (isTableRow) {
        const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        // Table 5 (retired_components_table) rows carry an explicit RETIRED_/PERMANENTLY_/US_HELD_ status cell.
        const isRetiredRegistryRow = cells.some((c) => /\b(?:RETIRED_|PERMANENTLY_|US_HELD_)/.test(c));
        if (isRetiredRegistryRow) continue;
        // On every other table (e.g., active Open/Reference design tables), inspect each pipe-delimited cell individually!
        for (const cell of cells) {
          for (const item of guardedRetired) {
            item.re.lastIndex = 0;
            if (!item.re.test(cell)) continue;
            if (!RETIRED_CONTEXT_RE.test(cell)) {
              violations.push(`${rel}:${idx + 1} table cell mentions retired ${item.id} without retirement/comparator context: ${cell.slice(0, 140)}`);
            }
          }
        }
        continue;
      }
      // Check sentence-by-sentence on prose lines so a single qualifying disclaimer elsewhere on a huge paragraph cannot mask an unqualified active claim.
      const clauses = line.split(/(?<=[.!?])\s+(?=[A-Z*`0-9])/);
      for (const clause of clauses) {
        for (const item of guardedRetired) {
          item.re.lastIndex = 0;
          if (!item.re.test(clause)) continue;
          // For BlueprintFigure.astro, zero occurrences of retired components at all!
          if (rel === 'src/components/BlueprintFigure.astro') {
            violations.push(`${rel}:${idx + 1} mentions retired ${item.id} inside SVG/figure component`);
            continue;
          }
          if (!RETIRED_CONTEXT_RE.test(clause)) {
            violations.push(`${rel}:${idx + 1} mentions retired ${item.id} without retirement/comparator context: ${clause.slice(0, 140)}`);
          }
        }
      }
    }
  }

  assert.deepEqual(violations, [], `Retired components framed without retirement/comparator qualification:\n- ${violations.join('\n- ')}`);
});

test('unified blueprint specification and template contain zero stale design-count headings or phrases', () => {
  for (const rel of ['src/content/blueprint-spec.md', 'src/data/spec-template.md']) {
    const text = read(rel);
    assert.ok(!/^##\s*3\.\s*Six designs\b/m.test(text), `${rel} still contains stale "## 3. Six designs" heading`);
    assert.ok(!/\ball five designs\b/i.test(text), `${rel} still contains stale "all five designs" phrasing`);
    assert.ok(text.includes('## 3. Ten designs: Open track and Reference track'), `${rel} must contain unified 10-design Section 3 heading`);
  }
});

test('stale corpus/CEG study counts (563, 583, 604, 1,182, 1,234) do not leak into active website surfaces', () => {
  const ALLOWLIST = new Set([
    'src/content/about.md',
    'src/pages/launch-film-transcript.astro',
    'src/data/changelog.json',
    'src/data/contributions.json',
    'src/data/graveyard.json',
    'src/data/idea_graveyard_v0.5.json',
    'src/data/spec-template.md',
    'src/content/blueprint-spec.md',
    'src/data/assets.json',
  ]);
  const STALE_COUNT_RE = /\b(?:563|583|604|1,182|1,234)\s+(?:studies|study\s+records|typed\s+evidence|CEG|records|papers)\b/gi;

  const files = [
    ...walk(join(root, 'src/pages')),
    ...walk(join(root, 'src/components')),
    ...walk(join(root, 'src/data')),
  ];

  const hits = [];
  for (const abs of files) {
    const rel = relative(root, abs);
    if (ALLOWLIST.has(rel)) continue;
    if (!/\.(astro|ts|tsx|js|mjs|json|md)$/.test(rel)) continue;
    const text = readFileSync(abs, 'utf8');
    for (const m of text.matchAll(STALE_COUNT_RE)) {
      hits.push(`${rel}: "${m[0]}"`);
    }
  }

  assert.deepEqual(hits, [], `Stale historical corpus/CEG counts leaked into active surfaces:\n- ${hits.join('\n- ')}`);
});

test('src/data/spec-template.md never embeds live {{rules}}/{{studies}}/{{cegStudies}} tokens inside historical Wave 5/6/7, Mega-Wave, or Track 2 v2 sentences', () => {
  const template = read('src/data/spec-template.md');
  const lines = template.split('\n');
  const violations = [];
  for (let i = 0; i < lines.length; i++) {
    const sentences = lines[i].split(/(?<=[.!?])\s+(?=[A-Z`])/);
    for (const s of sentences) {
      if (
        /^(?:Wave\s+[567]\b|Mega-Wave\b|Most recently,\s+Track\s+2\s+v2\b|Track\s+2\s+v2\b)/.test(s) &&
        /\{\{(?:rules|studies|cegStudies)\}\}/.test(s)
      ) {
        violations.push(`src/data/spec-template.md:${i + 1} uses live token inside historical wave sentence: ${s.slice(0, 140)}`);
      }
    }
  }
  assert.deepEqual(violations, [], `Live tokens inside historical Wave/Mega-Wave/Track 2 v2 sentences:\n- ${violations.join('\n- ')}`);
});
