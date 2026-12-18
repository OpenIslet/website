import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fixedHomeWitness, pct2, readSpecEvidence, receipt87Path, receipt85Path, receipt81Path, renderStageHomes, validateCitationYears } from '../scripts/spec-evidence.mjs';
import { renderSpecFromTemplate } from '../scripts/spec-render.mjs';
import { openTrackArmOdds, openTrackDesignDetails, openTrackDesigns, openTrackHurdles, openTrackStagedFollowOns } from '../src/data/openTrack.ts';

const bytes = p => readFileSync(new URL('../' + p, import.meta.url));
const source = p => bytes('public/downloads/' + p);
const json = p => JSON.parse(bytes(p));
const hash = b => createHash('sha256').update(b).digest('hex');
const registryBytes = source('data/protocols/blueprint_spec_registry.json');
const registry = JSON.parse(registryBytes);
const latest = json('src/data/changelog.json')[0];
const scenarios = json('src/data/success-probability.json').portfolioScenarios;
const evidence = { ...readSpecEvidence(registry, source, latest, scenarios), registrySha256: hash(registryBytes) };
const template = bytes('src/data/spec-template.md').toString();
const rendered = renderSpecFromTemplate(template, registry, evidence);

test('percentage domain and fixed-home fraction fail closed before formatting', () => {
  assert.equal(pct2(0), '0.00%');
  assert.equal(pct2(100), '100.00%');
  for (const bad of [undefined, null, true, false, [5], '', ' ', '5', -1, 101, NaN, Infinity, -Infinity]) {
    assert.throws(() => pct2(bad));
  }
  const witness = evidence.receipt.round4_audit_refinements.pairwise_constrained_six_home_counterexamples.V4_Lead_A20_CLU;
  assert.equal(fixedHomeWitness(witness), 79.31);
  for (const edit of [{ exact_num_str: 'bad' }, { exact_num_str: 1 }, { exact_den_str: '0' }, { exact_den_str: '1' },
    { six_home_pw_feasible_pct: 79.312948 }, { six_home_pw_feasible_pct: '79.312947' }]) {
    assert.throws(() => fixedHomeWitness({ ...witness, ...edit }));
  }
  // 79.3149999 rounds to 79.315000 at six places but directly to 79.31 at two.
  assert.equal(fixedHomeWitness({ exact_num_str: '793149999', exact_den_str: '1000000000', six_home_pw_feasible_pct: 79.315 }), 79.31);
});

test('draft revision, receipt hashes, self-tests and individual Regime 1 values cannot drift', () => {
  for (const key of ['latest_iip', 'latest_decision', 'last_updated', 'draft_revision', 'baseline_release_date']) {
    const stale = structuredClone(registry);
    stale.versioning[key] = 'old';
    assert.throws(() => readSpecEvidence(stale, source, latest, scenarios));
  }
  for (const key of ['title', 'date', 'changes']) {
    const stale = structuredClone(latest);
    if (key === 'changes') stale.changes[0].text = 'DEC-166';
    else stale[key] = 'IIP-0083';
    assert.throws(() => readSpecEvidence(registry, source, stale, scenarios));
  }
  for (const path of [receipt81Path, receipt85Path, receipt87Path]) {
    for (const b of [undefined, Buffer.from('{}')]) {
      assert.throws(() => readSpecEvidence(registry, p => p === path ? b : source(p), latest, scenarios));
    }
  }
  assert.equal(scenarios.primaryOpenPathwayExOpenGPct, 92.37);
  for (const bad of [undefined, null, true, '92.37', 92.68, 78.52, 80.98]) {
    assert.throws(() => readSpecEvidence(registry, source, latest, { ...scenarios, primaryOpenPathwayExOpenGPct: bad }));
  }
  const field = 'open80Class0FiveArmGinsWithheldCentralModularPct';
  for (const bad of [undefined, null, true, NaN, '80.98', 69.94, 79.51]) {
    assert.throws(() => readSpecEvidence(registry, source, latest, { ...scenarios, [field]: bad }));
  }
  const changed = structuredClone(evidence.receipt);
  const row = changed.eligibility_aware_five_regime_comparison.V4_Lead_A20_CLU.regime_1_gins_withheld_gy036_active;
  row.phi_0p25_central.modular_pct = 12.340003;
  const newBytes = Buffer.from(JSON.stringify(changed));
  const newReg = structuredClone(registry);
  newReg.source_sha256[receipt85Path] = hash(newBytes);
  const fixture = p => p === receipt85Path ? newBytes : source(p);
  assert.throws(() => readSpecEvidence(newReg, fixture, latest, scenarios));
  const replaced = readSpecEvidence(newReg, fixture, latest, { ...scenarios, [field]: 12.34 });
  const out = renderSpecFromTemplate(template, newReg, { ...replaced, registrySha256: hash(JSON.stringify(newReg)) });
  assert.ok((out.match(/12\.34%/g) ?? []).length >= 2);
  assert.doesNotMatch(out, /80\.98%/);
});

test('public exports, odds provenance, Class 0 and retrospective clinical scope', () => {
  const release = json('src/data/release.json');
  assert.deepEqual(release.specRevision, registry.versioning);
  assert.equal(release.source_registry_sha256, evidence.registrySha256);
  assert.equal(release.source_iip0085_sha256, hash(source(receipt85Path)));
  assert.equal(release.gate52Checks, '56/56', 'Published IIP-0081 receipt, separate from expanded internal checks');
  assert.equal(release.gate52Checks, evidence.gate52);
  assert.ok(bytes('src/content/blueprint-spec.md').toString() === rendered, 'regenerate synced specification');
  const caption = rendered.split('\n').find(l => l.startsWith('*Table 4.'));
  for (const part of [receipt85Path, evidence.receiptSha256, evidence.registrySha256, 'core_3design_baseline',
    'track2_v2_ws7_43_keys_2dp', 'odds_snapshot.track1', 'editorial', '0.25', '0.50']) assert.ok(caption.includes(part), part);
  const headline = rendered.split('\n').find(l => l.startsWith('| **Six-design Open'));
  assert.match(headline, /Flexible.*80\.42%.*feasible fixed 6-home counterexample 79\.31%.*80\.98% central.*79\.51% stricter/);
  assert.match(rendered, /2-Arm No-X.*FTO-14.*FTO-07.*Gate 46/);
  assert.doesNotMatch(rendered, /NaN%|Infinity%|no-pump|pending verifier hardening|10 earned core|12 published designs|rejects them unless patients|2–3× within-family|8–9-fold/);
  for (const part of ['background insulin', '90-day automated insulin delivery', '0.930/0.950/0.942', '0.972995/0.969330/0.960910',
    '79.79%', '78.54%', 'whole mask', '56/56', 'release_authorizing=false', 'Stage-0 manufacture', '933.5 million',
    '453.5 million', '48.58061%', '17 of 50', 'mouse', 'n=19', 'n=18', 'spatial transport', 'cooperative soluble',
    'Layer 4 RK4 simulated', '3.57 mM', '3.43 mM', '3.45 mM', '3.38 mM', 'The model assumes a fixed ~5% uncleaved 2A readthrough. This is unmeasured.',
    'The separate 0.88 factor describes downstream expression.',
    'across all 12 topology entries (6 Reference, 4 published Open and 2 staged Open follow-ons)',
    'liver transplant', 'primary donor islets', 'without inducing cell death and without inhibiting blood-vessel growth',
    'HUES8 stage-6 clusters', 'Kato 2026']) assert.ok(rendered.includes(part), part);
  const component = bytes('src/components/OpenTrack.astro').toString();
  assert.match(component, /no extra pump credit/i);
  assert.doesNotMatch(component, /no-pump/);
  const reference = bytes('src/components/Odds.astro').toString();
  assert.match(reference, /local pouch coatings.*drug-free coating.*periodic targeted biologics/);
  assert.match(reference, /45% weight.*0\.93/);
  assert.match(reference, /Design D hurdle 2 fixed at 0\.92/);
  const componentRow = rendered.split('| Component | Disposition |')[1].split('*Table 5.')[0];
  assert.match(componentRow, /OpenFokI-Het-v2.*OpenFokI-Het-v3.*both US-held/);
  assert.match(componentRow, /Historical v0.8.0 comparator.*A, B, X and D.*single switch.*Y and Z.*dual switches/);
});

test('all citation occurrences match the catalog, including a later appearance of the same ID', () => {
  const catalog = json('src/data/references.json');
  validateCitationYears(rendered, catalog);
  const anchors = rendered.match(/#ref-\d+/g);
  assert.equal(anchors.length, 344);
  // Removing the unsupported case attribution drops one unique PMID. Parent 2021 also appears in the HLA discussion.
  const ids = anchors.map(link => link.slice(5));
  assert.equal(new Set(ids).size, 273);
  assert.deepEqual([...new Set(ids)].sort(), Object.keys(catalog).sort());
  assert.equal(ids.filter(id => id === '34407395').length, 2);
  assert.ok(!ids.includes('10655528'));
  assert.equal(hash(ids.sort().join('\n')), 'cb632fbe308bb56199359ef3c15cc6e6647d074046d9971765cca875b2812a60');
  assert.throws(() => validateCitationYears(rendered + '\n[Kato 2025](#ref-41870990)', catalog));
  delete catalog['41870990'];
  assert.throws(() => validateCitationYears(rendered, catalog));
});

test('10 published, 12 topology, five scored WS7, six conditional Open80 options', () => {
  const {open_track: o, reference_track: r} = registry.design_catalog;
  const refs = [...r.core_3, ...r.staged_3];
  const open = [...o.core_public_families, ...o.track2_v2_staged_followons];
  const ids = rows => rows.map(d => d.canonical_id).sort();
  assert.deepEqual(ids(o.core_public_families), ['Open-C','Open-M','Open-N','Open-S']);
  assert.deepEqual(ids(refs), ['A','B','D','X','Y','Z']);
  assert.equal(refs.length + o.core_public_families.length, 10);
  assert.equal(refs.length + open.length, 12);
  assert.deepEqual(ids(open), [...openTrackDesigns, ...openTrackStagedFollowOns].map(d => d.code).sort());
  assert.deepEqual(openTrackArmOdds.map(d => d.code).sort(), ids(open).filter(id => id !== 'Open-M'));
  assert.deepEqual(openTrackDesignDetails.map(d => d.id).sort(), [...openTrackArmOdds.map(d => d.id), 'open-m'].sort());
  const wave6 = JSON.parse(source('data/protocols/wave6_canonical_arm_manifest.json')).arms;
  for (const arm of refs) {
    assert.equal(arm.safety_switch, wave6[arm.canonical_id].safety_switch);
    assert.equal(wave6[arm.canonical_id].dual_switch_required_for_release, ['Y','Z'].includes(arm.canonical_id));
  }
  const homeTable = renderStageHomes(evidence.receipt);
  assert.ok(rendered.includes(homeTable));
  assert.equal(homeTable.split('\n').filter(line => line.startsWith('| ')).length, 8);
  assert.match(homeTable, /\| O-miR-Open \| R2-Open \|.*\| R3P-Open \| R5-VascBed-Open \| R5-VascBed-Open \|/);
  assert.match(homeTable, /Auto-GINS-Open.*GY-036/);
  const tamper = structuredClone(evidence.receipt);
  tamper.authoritative_stage_home_map.W6_6route[3] = 'R2-Open';
  assert.throws(() => renderStageHomes(tamper));
  const lead = evidence.receipt.final_three_designs.V4_Lead_A20_CLU.phi_0p25;
  const unrounded = lead.any_arm_by_hurdle_pct;
  const bars = openTrackHurdles.map(h => h.portfolioPct);
  assert.deepEqual(bars, unrounded.map(Math.round));
  const product = x => x.reduce((a,b) => a*b/100,100).toFixed(6);
  assert.equal(product(unrounded), '83.369623');
  assert.equal(product(bars), '83.156160');
  assert.equal(lead.modular_pct, 82.914996);
});

test('Core-3 inclusion-exclusion separates H2/H3 coupling from the fixed two-route law', () => {
  function score(phi) {
    const together = (p, c) => (1-phi)*p.reduce((a,b) => a*b/c,c) + phi*Math.min(...p);
    let modular = 0, locked = 0;
    for (let mask = 1; mask < 8; mask++) {
      const indices = [0,1,2].filter(i => mask & (1<<i));
      const p = (-1)**(indices.length+1)*0.88*together(indices.map(i=>[0.78,0.79,0.82][i]),0.87)
        * together(indices.map(i=>[0.57,0.64,0.73][i]),0.89);
      modular += p*(0.69+0.70-0.69*0.70/0.85);
      // A and X use one route. Include its probability only once.
      const routes = new Set(indices.map(i => i === 1 ? 'R2' : 'R1'));
      locked += p*[...routes].reduce((q,r)=>q*(r==='R1'?0.69:0.70)/0.85,0.85);
    }
    return [modular,locked].map(x => (100*x).toFixed(6));
  }
  const core = registry.odds_snapshot.core_3design_baseline;
  assert.equal(core.residual_phi, 0);
  assert.deepEqual(score(core.residual_phi), ['54.116275','50.778198']);
  assert.deepEqual(score(0.25), ['51.341601','48.598534']);
  assert.deepEqual(score(core.residual_phi), [core.modular_full_pct,core.locked_full_pct].map(v => v.toFixed(6)));
  assert.match(rendered, /Core 3-Design Baseline.*residual H2\/H3.*φ = 0\.00.*shared A\/X route/);
});

test('each Table 2A row separates the Open-C licence from outstanding source-line review', () => {
  for (const [id, condition] of [
    ['Open-S', 'subject to GATE-46/47/48/49 legal & Stage-0 qualification'],
    ['Open-N', 'pre-G48-08 allogeneic R4-Open held'],
    ['Open-C', 'REQUIRES EXECUTED KYOTO/CiRA LICENCE AGREEMENT UNDER GATE-46'],
  ]) {
    const row = rendered.split('\n').find(line => line.startsWith('| **' + id + '** ('));
    assert.ok(row?.includes(condition), id);
    assert.match(row, /HLA-C licence .*?\(FTO-14\)\. Kyoto\/CiRA reprogramming and source-line review \(FTO-07\) stays open pending Gate 46 written counsel review/);
    assert.doesNotMatch(row, /no Kyoto\/CiRA licence (?:expected|required)/i);
    if (id === 'Open-C') assert.ok(row.includes('2-arm fallback excluding X-Open-v2 omits the Open-C HLA-C licence assumption'));
    else assert.ok(row.includes('no Kyoto/CiRA HLA-C licence expected'));
  }
});
