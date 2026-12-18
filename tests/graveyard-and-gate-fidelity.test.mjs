// Guardrail #5: Idea Graveyard & Stage-0 Gate factual fidelity across website, roadmap, spec, OQs, and MCP bundle.
// Cross-checks every GY-### citation against graveyard.json, locks exact semantic fidelity for GY-038..043 and Gate 38
// in src/data/roadmap.ts, and enforces exact 43-rule count parity across repo, website, and connector bundle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

test('every GY-### citation across roadmap, spec, openTrack, blueprint, and open-questions resolves to a real rule in graveyard.json', () => {
  const graveyard = readJson('src/data/graveyard.json');
  const validIds = new Set(graveyard.map((r) => r.id));
  assert.equal(validIds.size, 44, `Expected 44 unique rules in src/data/graveyard.json, got ${validIds.size}`);

  const filesToScan = [
    'src/data/roadmap.ts',
    'src/content/blueprint-spec.md',
    'src/data/openTrack.ts',
    'src/data/blueprint.ts',
    'connector/data/open-questions.json',
  ];

  const unknown = [];
  for (const rel of filesToScan) {
    const text = read(rel);
    for (const m of text.matchAll(/\bGY-(\d{3})\b/g)) {
      if (!validIds.has(m[0])) unknown.push(`${rel}: ${m[0]}`);
    }
  }
  assert.deepEqual(unknown, [], `Unknown GY-### rule citations found:\n- ${unknown.join('\n- ')}`);
});

test('src/data/roadmap.ts has exact factual fidelity on Gate 38 (iCasp9, NOT iCasp8) and GY-038..GY-043', () => {
  const roadmap = read('src/data/roadmap.ts');

  // Gate 38 clause: must cite iCasp9 and MUST NOT cite iCasp8
  const gate38Match = roadmap.match(/Gate 38[^)]*\)/);
  assert.ok(gate38Match, 'Expected Gate 38 clause in src/data/roadmap.ts');
  assert.match(gate38Match[0], /\biCasp9\b/, `Gate 38 clause in roadmap.ts must cite iCasp9 (got: ${gate38Match[0]})`);
  assert.doesNotMatch(gate38Match[0], /\biCasp8\b/, `Gate 38 clause in roadmap.ts must NOT cite iCasp8 (got: ${gate38Match[0]})`);

  // GY-038: AV-shunt ~340 mL/min blood-perfused islet cartridges, anticoagulation & 90 µm annular gap jamming (zero fabricated biosensor copy)
  const gy38Match = roadmap.match(/GY-038\s*\([^)]*\)/);
  assert.ok(gy38Match, 'Expected GY-038 (...) description in src/data/roadmap.ts');
  assert.match(gy38Match[0], /340\s*mL\/min/i, `GY-038 description in roadmap.ts must cite ~340 mL/min AV shunt: ${gy38Match[0]}`);
  assert.match(gy38Match[0], /shunt|anticoagul/i, `GY-038 description in roadmap.ts must cite AV shunt / anticoagulation: ${gy38Match[0]}`);
  assert.doesNotMatch(gy38Match[0], /bio-?sensors?/i, `GY-038 description in roadmap.ts must NOT mention biosensors: ${gy38Match[0]}`);

  // GY-039: actively pumped 40 mL/min circulating oxygenated islet grafts (idealized 1.0 µm wall, shear, H2) & 50:50 Design D lot splits
  const gy39Match = roadmap.match(/GY-039\s*\([^)]*\)/);
  assert.ok(gy39Match, 'Expected GY-039 (...) description in src/data/roadmap.ts');
  assert.match(gy39Match[0], /40\s*mL\/min/i, `GY-039 description in roadmap.ts must cite 40 mL/min circulating graft: ${gy39Match[0]}`);
  assert.match(gy39Match[0], /circulating|1\.0\s*µm|shear/i, `GY-039 description in roadmap.ts must cite circulating / 1.0 µm wall / shear: ${gy39Match[0]}`);
  assert.match(gy39Match[0], /4A-OpenV3/, `GY-039 description in roadmap.ts must retain Track 2 v2 4A-OpenV3 reconciliation: ${gy39Match[0]}`);

  // Also check src/data/graveyard.json & graveyard-previews.json directly for GY-038, GY-039 and GY-041
  const siteGy = readJson('src/data/graveyard.json');
  const gy38Card = siteGy.find((r) => r.id === 'GY-038');
  const gy39Card = siteGy.find((r) => r.id === 'GY-039');
  assert.ok(gy38Card && gy39Card, 'Expected GY-038 and GY-039 in src/data/graveyard.json');
  const gy38Blob = `${gy38Card.title} ${gy38Card.idea} ${gy38Card.why}`;
  assert.match(gy38Blob, /340\s*mL\/min/i, 'graveyard.json GY-038 must cite ~340 mL/min AV shunt');
  assert.match(gy38Blob, /anticoagul/i, 'graveyard.json GY-038 must cite chronic anticoagulation');
  assert.match(gy38Blob, /90\.0\s*µm/i, 'graveyard.json GY-038 must cite 90.0 µm annular radial gap');
  assert.doesNotMatch(gy38Blob, /bio-?sensors?|optical fibers/i, 'graveyard.json GY-038 must NOT contain fabricated biosensor wording');

  const gy39Blob = `${gy39Card.title} ${gy39Card.idea} ${gy39Card.why} ${gy39Card.instead}`;
  assert.match(gy39Blob, /40\s*mL\/min/i, 'graveyard.json GY-039 must cite 40 mL/min circulating graft');
  assert.match(gy39Blob, /1\.0\s*µm/i, 'graveyard.json GY-039 must cite idealized 1.0 µm wall');
  assert.match(gy39Blob, /5\.52–5\.54\s*dyn\/cm/i, 'graveyard.json GY-039 must cite 5.52–5.54 dyn/cm² wall shear');
  assert.match(gy39Blob, /4A-OpenV3/, 'graveyard.json GY-039 must preserve Track 2 v2 4A-OpenV3 reconciliation');

  const previews = readJson('src/data/graveyard-previews.json');
  for (let i = 1; i <= 44; i++) {
    const id = `GY-${String(i).padStart(3, '0')}`;
    assert.ok(typeof previews[id] === 'string' && previews[id].trim().length > 10, `src/data/graveyard-previews.json missing curated plain-English preview for ${id}`);
  }
  assert.doesNotMatch(previews['GY-038'], /sensors?/i, 'graveyard-previews.json GY-038 must NOT mention sensors');

  const gy42Card = siteGy.find((r) => r.id === 'GY-042');
  assert.ok(gy42Card, 'Expected GY-042 in src/data/graveyard.json');
  const gy42Blob = `${gy42Card.title} ${gy42Card.idea} ${gy42Card.why} ${gy42Card.instead}`;
  assert.match(gy42Blob, /PGK1_300/, 'graveyard.json GY-042 must cite PGK1_300');
  assert.match(gy42Blob, /EEF1A1_230_HARD_V2/, 'graveyard.json GY-042 must cite conditional EEF1A1_230_HARD_V2 backup');
  assert.match(gy42Blob, /GY-002/, 'graveyard.json GY-042 must cite GY-002 for CDK1_300 exclusion');
  assert.match(gy42Blob, /revocable/i, 'graveyard.json GY-042 must state revocable WARN status');

  const gy43Card = siteGy.find((r) => r.id === 'GY-043');
  assert.ok(gy43Card, 'Expected GY-043 in src/data/graveyard.json');
  const gy43Blob = `${gy43Card.title} ${gy43Card.idea} ${gy43Card.why} ${gy43Card.check} ${gy43Card.instead}`;
  assert.match(gy43Blob, /Gate 52/, 'graveyard.json GY-043 must cite Gate 52');
  assert.match(gy43Blob, /Open-N/, 'graveyard.json GY-043 must cite Open-N');
  assert.match(gy43Blob, /Arm-Z-Open-EP/, 'graveyard.json GY-043 must cite Arm-Z-Open-EP');
  assert.match(gy43Blob, /revocable/i, 'graveyard.json GY-043 must state revocable WARN status');

  // GY-040: 1.5 mm TMTD-alginate spheres, cross-linked zwitterionic networks, retired pirfenidone
  const gy40Match = roadmap.match(/GY-040\s*\([^)]*\)/);
  assert.ok(gy40Match, 'Expected GY-040 (...) description in src/data/roadmap.ts');
  assert.match(gy40Match[0], /TMTD-alginate/i, `GY-040 description in roadmap.ts must cite TMTD-alginate: ${gy40Match[0]}`);
  assert.match(gy40Match[0], /pirfenidone/i, `GY-040 description in roadmap.ts must cite retired pirfenidone: ${gy40Match[0]}`);

  // Track 2 v2 & GY-041 sentence: earned-only odds + failed Wave-2 biologics zero credit
  assert.match(roadmap, /GY-041/, 'src/data/roadmap.ts must cite GY-041');
  assert.match(roadmap, /63\.71%/, 'src/data/roadmap.ts must cite Track 2 v2 63.71% core zero-drug odds');
  assert.match(roadmap, /61\.88%/, 'src/data/roadmap.ts must cite Track 2 v2 61.88% 2-arm no-X odds');
  assert.match(roadmap, /66\.87%/, 'src/data/roadmap.ts must cite Track 2 v2 66.87% 5-arm staged odds');
  assert.match(roadmap, /(?:Wave-2|earlier)[\s\S]{0,60}(?:biologics|protein candidates)[\s\S]{0,60}GY-041/i, 'src/data/roadmap.ts must link failed earlier biologics zero credit to GY-041');
  assert.match(roadmap, /GY-042/, 'src/data/roadmap.ts must cite GY-042');
  assert.match(roadmap, /PGK1_300/, 'src/data/roadmap.ts must disclose shared PGK1_300 switch promoter');
  assert.match(roadmap, /GY-043/, 'src/data/roadmap.ts must cite GY-043');
  assert.match(roadmap, /Gate 52/, 'src/data/roadmap.ts must cite Gate 52');
  assert.match(roadmap, /OQ-021/, 'src/data/roadmap.ts must cite OQ-021');
  assert.match(roadmap, /GY-044/, 'src/data/roadmap.ts must cite GY-044');
  assert.match(roadmap, /IIP-0083/, 'src/data/roadmap.ts must cite IIP-0083');
});

test('exact 44-rule Idea Graveyard count parity across idea_graveyard_v0.5.json, graveyard.json, release.json, registry, and MCP bundle', () => {
  const sourceGy = readJson('src/data/idea_graveyard_v0.5.json');
  const siteGy = readJson('src/data/graveyard.json');
  const release = readJson('src/data/release.json');
  const registry = readJson('public/downloads/data/protocols/blueprint_spec_registry.json');

  const gridCount = Array.isArray(sourceGy.graveyard_entries) ? sourceGy.graveyard_entries.length : 0;
  const offGridList = sourceGy.off_grid_molecular_dead_end_guardrails?.guardrails ?? [];
  const offGridCount = Array.isArray(offGridList) ? offGridList.length : Object.keys(offGridList).length;
  const sourceTotal = gridCount + offGridCount;

  assert.equal(gridCount, 10, `Expected 10 grid rules in idea_graveyard_v0.5.json, got ${gridCount}`);
  assert.equal(offGridCount, 34, `Expected 34 off-grid guardrails in idea_graveyard_v0.5.json, got ${offGridCount}`);
  assert.equal(sourceTotal, 44, `Expected 44 total rules in idea_graveyard_v0.5.json, got ${sourceTotal}`);
  assert.equal(siteGy.length, 44, `Expected 44 rules in src/data/graveyard.json, got ${siteGy.length}`);
  assert.equal(release.counts.graveyardRules, 44);
  assert.equal(release.counts.graveyardGridRules, 10);
  assert.equal(release.counts.graveyardOffGridRules, 34);
  assert.equal(registry.counts.graveyard_total, 44);

  for (let i = 1; i <= 44; i++) {
    const id = `GY-${String(i).padStart(3, '0')}`;
    assert.ok(siteGy.some((r) => r.id === id), `src/data/graveyard.json missing ${id}`);
  }

  const bundleRulesPath = join(root, 'connector/bundle/islet-1-draft/graveyard/rules.json');
  if (existsSync(bundleRulesPath)) {
    const bundleRules = JSON.parse(readFileSync(bundleRulesPath, 'utf8'));
    assert.equal(bundleRules.length, 44, `connector/bundle/islet-1-draft/graveyard/rules.json expected 44 rules, got ${bundleRules.length}`);
    for (const id of ['GY-038', 'GY-039', 'GY-040', 'GY-041', 'GY-042', 'GY-043', 'GY-044']) {
      assert.ok(bundleRules.some((r) => r.id === id), `MCP bundle graveyard/rules.json missing ${id}`);
    }
  }
});

test('Graveyard safety coverage and historical comparator scope', () => {
  const cards = readJson('src/data/graveyard.json');
  const safety = cards.find((row) => row.id === 'GY-002');
  const compatibility = cards.find((row) => row.id === 'GY-026');
  for (const text of [safety.why, read('connector/src/core/graveyard.ts')]) {
    assert.match(text, /Complete coverage across relevant cell states has not been demonstrated/);
    assert.doesNotMatch(text, /100% resistant|stay silent in immature/i);
  }
  assert.doesNotMatch(safety.idea, /mature-beta-only/);
  assert.doesNotMatch(compatibility.instead, /exclusively with OpenIslet/);
  assert.match(compatibility.instead, /IIP-0032.*AAVS1-iCasp9.*historical comparator/);
  assert.match(compatibility.instead, /Arms B and X use TBP::iCasp9/);
  assert.match(compatibility.instead, /compatibility hold.*remains in place/);
  assert.match(compatibility.why, /DEC-136/);
});
