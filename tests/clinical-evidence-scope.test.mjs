// Distinguish scored proxies, published product descriptions and time windows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { openTrackHurdles } from '../src/data/openTrack.ts';

const text = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const gates = JSON.parse(text('src/data/success-probability.json')).gates;

test('the three-edit comparator is a synthetic proxy on both display surfaces', () => {
  const sync = text('scripts/sync-data.mjs');
  assert.match(sync, /BENCHMARK_2_CRISPR_VIACYTE_VCTX210:\s*'BENCHMARK_2_PROXY'/);
  assert.match(sync, /unscoredClinicalReferences: rankings\.unscored_clinical_references/);
  const scores = text('src/data/scenarios.ts');
  assert.match(scores, /BENCHMARK_2_PROXY: \{ name: 'Benchmark 2 \(synthetic proxy\)'.*reference: false/);
  const connector = text('connector/src/core/blueprint.ts');
  assert.match(connector, /BENCHMARK_2_PROXY.*synthetic proxy/);
  assert.match(text('connector/scripts/build-bundle.mjs'), /unscored_clinical_references: release\.unscoredClinicalReferences/);
  for (const source of [scores, connector]) {
    assert.match(source, /VCTX210.*VCTX211.*unscored/);
    assert.doesNotMatch(source, /reference designs.*as originally reported/);
  }
});

test('trial observations stay distinct from the model and from sustained outcomes', () => {
  for (const group of [gates, openTrackHurdles]) {
    const result = group.find((g) => g.id === 'people').plain;
    for (const detail of ['days 90–365', 'days 180–365', 'at least one percentage point',
      'one or more visits', 'interim', 'all 12', 'day 365', '10 of 12', 'anti-rejection drugs']) {
      assert.ok(result.toLowerCase().includes(detail), detail);
    }
    const tracked = group.find((g) => g.pmid === '40757665');
    assert.equal(tracked.followUpPmid, '42430558');
    assert.match(tracked.plain, /14 months.*one (recipient|person)/);
    assert.match(tracked.plain, /one year/);
    assert.match(tracked.plain, /still needed insulin/);
  }
});

test('the sponsor decision and registry status have different dates', () => {
  for (const source of [text('src/components/ProblemSection.astro'), text('src/data/future.ts')]) {
    assert.match(source, /28 March 2025.*VX-264.*Part B.*C-peptide.*No single cause.*9 October 2026.*NCT05791201.*seven participants.*active, not recruiting/);
    assert.doesNotMatch(source, /VX-264[^.\n]*(stopped the trial|terminated)/);
  }
});

test('the source template keeps model modes and human evidence separate', () => {
  const spec = text('src/data/spec-template.md');
  assert.match(spec, /legacy_fixed_200cm2.*92\.5019%.*97\.4963%.*aliases|legacy_fixed_200cm2.*92\.5019%.*97\.4963%.*fixed-area run/);
  assert.match(spec, /selected_physical_route.*97\.5433%.*no matched standard.*forced_200cm2.*56\.9830%.*frozen pending review/);
  assert.match(spec, /Kendall 1997.*intrahepatic.*versus controls.*did not compare human transplant sites.*simulated/);
});
