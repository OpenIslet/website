import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const ts = read('src/data/therapeutics.ts');
const page = read('src/pages/therapeutics.astro');
const snapshot = JSON.parse(read('src/data/foundry-v1.3-snapshot.json'));

test('Foundry reporting is reproducible from the immutable tables and two 100-frame traces', () => {
  execFileSync(process.execPath, ['scripts/reconcile-foundry-v13.mjs'], { cwd: root });
  const g = snapshot.comp2V13.registered_gates;
  const note = read('public/therapeutics/v1.3-erratum.md');
  assert.equal(g[0].result, 'PASS');
  assert.match(g[0].observed, /b_pep >= 0\.60 only.*max_clashes_lt_2A=0.*unscored.*9\/12.*1\/1/);
  for (const text of [note, g[8].observed]) {
    assert.match(text, /20\.43, 14\.95, 10\.87 Å.*10\.87–20\.43 Å/);
    assert.match(text, /binder RMSDs.*Protenix T006 seed 303.*5\.40, 61\.77, 2\.32 Å.*sample 3 only/);
  }
  for (const text of [ts, page, g[10].observed, note]) {
    assert.match(text, /last 25 frames.*67\.2%.*2\.8 percentage points \(4\.0% relative\).*70\.0% cutoff.*final frame.*70\.0%.*72\.56%/);
  }
  for (const text of [ts, note]) {
    assert.match(text, /31 jobs and 186 distinct/);
    assert.match(text, /63 distinct stated samples/);
    assert.match(text, /51-sample sweep/);
  }
  assert.match(ts, /8 selected per-seed summaries/);
  assert.match(ts, /13\/14 PASS/);
  assert.match(page, /href="\/therapeutics\/v1\.3-erratum\.md"/);
  assert.match(page, /g\.observed/);
});

test('all 21 plain labels are neutral questions mapped to the independent verdicts', () => {
  for (const [name, rows, count] of [
    ['gatePlainLabels', snapshot.registeredGates, 10],
    ['comp2PlainLabels', snapshot.comp2V13.registered_gates, 11],
  ]) {
    const source = ts.split('const ' + name + ': Record<string, string> = {')[1].split('\n};')[0];
    const labels = new Map([...source.matchAll(/^\s*'([^']+)': '([^']+)',$/gm)].map(([, k, v]) => [k, v]));
    assert.equal(labels.size, count);
    assert.equal(rows.length, count);
    for (const row of rows) {
      assert.match(labels.get(row.gate), /^(How|What|Which|Did|Do) .+\?$/);
      if (row.gate.startsWith('6DFX')) assert.match(labels.get(row.gate), /geometric proxy only/);
    }
  }
  assert.equal(page.match(/\{g\.plainLabel\}/g).length, 2);
});

test('website and connector distinguish reference inventory, partners and single models', () => {
  const layers = read('src/components/BuildLayers.astro');
  const api = read('connector/src/core/layers.ts');
  assert.match(layers, /five show both partners.*three protein pairs.*Three provide partial.*seven support.*separate AlphaFold models/);
  assert.match(api, /five complexes for three pairs.*three partial references.*seven ancillary references.*individual proteins/);
  const ids = api.split('The experimental inventory')[1].split('For SERPINB9')[0].match(/\b[1-9][A-Z0-9]{3}\b/g);
  assert.equal(new Set(ids).size, 15);
  assert.deepEqual(ids, '3CDG 2JJS 4CMM 4KJY 4ZQK 1MHE 3BZE 1IAU 1EFX 1IM9 1BL4 1JXQ 1NW9 2WII 5O32'.split(' '));
});

test('the live and source specs distinguish measurement assumptions and switch scope', () => {
  const spec = read('src/content/blueprint-spec.md');
  for (const text of [read('src/data/spec-template.md'), spec]) {
    assert.match(text, /fixed ~5% uncleaved 2A readthrough.*separate 0\.88 factor describes downstream expression/);
    assert.match(text, /3,459-bp.*Arm 1C.*only B1 lacks a donor set.*base and PE.*execution disabled/);
    assert.match(text, /intended to respond to inflammation.*activity (even )?at rest.*cell surface remain unvalidated/);
    assert.doesNotMatch(text, /switch on only when inflammation appears/);
    assert.match(text, /Open-N .*no immune-cloaking fusion transgenes.*safety-switch fusions.*separate yeast FCY1-FUR1 DivGuard/);
    assert.match(text, /secondary human-domain .*OpenSwitch-2.*separate yeast FCY1-FUR1 DivGuard/);
  }
  const rows = spec.split('\n').filter(x => /^\| \*\*Open-[SCN]\*\*/.test(x));
  assert.equal(rows.length, 3);
  for (const row of rows) {
    assert.match(row, /Primary OSH1_Switch1 and secondary human-domain OpenSwitch-2/);
    assert.doesNotMatch(row, /fusion-free|B2M\/CIITA only/);
    assert.equal(row.includes('Separate yeast FCY1-FUR1 DivGuard'), row.startsWith('| **Open-N**'));
  }
});

test('the visible Step-0 correction uses the two recorded results without rewriting the frozen release', () => {
  const snapshot = JSON.parse(read('src/data/checks_v1_public_snapshot.json'));
  const status = snapshot.display_sections.missing_applicable_evidence_and_withheld.withheld_cellgemma_column;
  assert.deepEqual([status.track1_status, status.track2_status, status.withheld], ['FAILED', 'FAILED', true]);
  const gap = read('src/components/checks/Gaps.astro');
  assert.match(gap, /Correction to the archived CellGemma summary/);
  assert.match(gap, /3 generations per condition per regime instead of the planned 15/);
  assert.doesNotMatch(gap, /failing 0\/2/);
  assert.match(gap, /tracks\.filter.*PASSED/);
  assert.match(gap, /passing \{passed\}\/\{tracks\.length\} \(failing \{tracks\.length - passed\}\/\{tracks\.length\}\)/);
  assert.ok(gap.indexOf('Correction to the archived CellGemma summary') < gap.indexOf('Why we withheld CellGemma predictions'));
});
