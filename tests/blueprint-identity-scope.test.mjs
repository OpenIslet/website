import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderSpecFromTemplate } from '../scripts/spec-render.mjs';

const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const cards = read('src/data/blueprint.ts');
const sync = read('scripts/sync-data.mjs');
const source = read('scripts/spec-render.mjs');
const registry = JSON.parse(read('public/downloads/data/protocols/blueprint_spec_registry.json'));
const renderTables = (data) => renderSpecFromTemplate('<!--gen:open_designs_table-->\n<!--gen:ref_core_table-->', data, {});
const tables = renderTables(registry);
const template = read('src/data/spec-template.md');

test('The staged c5 declaration stays local to B', () => {
  const shared = cards.slice(cards.indexOf('const aavs1:'), cards.indexOf('const ciita:'));
  const b = cards.slice(cards.indexOf("    id: 'B',"), cards.indexOf('const designA ='));
  assert.match(shared, /AAVS1 reference insertion location/);
  assert.doesNotMatch(shared, /B2 only|CD47-IgV-GPI/);
  assert.match(b, /\.\.\.aavs1,[\s\S]*?staged c5[\s\S]*?CD47-IgV-GPI[\s\S]*?B2 only/);
  assert.doesNotMatch(cards, /\baavs1\.\w+\s*=(?!=)/);
  assert.match(b, /Both B2 variants remain on research hold/);
});

test('Wave-6 product IDs and historical score consumers are separate', () => {
  assert.doesNotMatch(sync, /d[BX]\.layer1_/);
  assert.doesNotMatch(source, /d[BX]\.layer1_/);
  assert.match(sync, /import \{ renderSpecFromTemplate \} from '\.\/spec-render\.mjs'/);
  assert.match(sync, /matched_combinatorial_search_id !== expected\.combination_id/);
  assert.match(sync, /row\.children !== source\.layer1_child_score/);
  assert.match(sync, /row\.adults !== source\.layer1_adult_score/);
  assert.match(tables, /Historical B1 only \(K6\/B1\), rank #25 .*?0\.0670.*?0\.0660/);
  assert.match(tables, /Historical X only \(K4\/B1\), rank #2 .*?0\.1053.*?0\.1038/);
  for (const [key, name, historical, current] of [['B', 'B1', 'K6/B1', 'K4/B0'], ['X', 'X', 'K4/B1', 'K5/B0']]) {
    assert.ok(source.includes('d' + key + '.historical_layer1_comparator'));
    for (const field of ['composite', 'child']) {
      assert.ok(source.includes('historical' + name + '.layer1_' + field + '_score.toFixed(4)'));
    }
    const altered = structuredClone(registry);
    const row = altered.design_catalog.reference_track.core_3.find((item) => item.canonical_id === key);
    row.layer1_composite_score = null;
    row.layer1_child_score = null;
    assert.equal(renderTables(altered), tables);
    delete row.historical_layer1_comparator;
    assert.throws(() => renderTables(altered), /historical Layer 1 comparator/);
    for (const surface of [cards, source, template, tables]) {
      assert.ok(surface.includes('Historical ' + name));
      assert.ok(surface.includes(historical));
      assert.ok(surface.includes('Wave-6 ' + key));
      assert.ok(surface.includes(current));
    }
  }
});

test('Open-C inherited declarations and the identity hold remain visible', () => {
  assert.match(source, /HLA_A_KO,HLA_B_KO,CIITA_KO/);
  assert.match(tables, /Open-C.*HLA-A, HLA-B and CIITA knockouts separately/);
  const altered = structuredClone(registry);
  const row = altered.design_catalog.open_track.core_public_families.find((arm) => arm.canonical_id === 'Open-C');
  assert.equal(row.declared_constructs.length, 8);
  row.inherited_identity.inherited_edits.pop();
  assert.throws(() => renderTables(altered), /Open-C inherited identity mismatch/);
  assert.match(source, /HLA-A, HLA-B and CIITA knockouts separately/);
  assert.match(template, /reduced class I expression[\s\S]*?intact class I[\s\S]*?Both remain on hold/);
});
