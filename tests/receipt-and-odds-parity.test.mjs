// Guardrail #2: Exact receipt-to-website odds, arm hurdle, and registry parity.
// Fails closed if any Track 2 v2 (43 keys), Track 1 headline/drug-free, Core 3-design,
// Design A standalone, openTrackArmOdds hurdle, release count, or spec/starter-pack figure
// drifts from blueprint_spec_registry.json, ws7_open80_receipt.json, or phase1_megawave_receipt.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scienceRepo = process.env.OPENISLET_REPO ?? resolve(root, '..', 'OpenIslet');
const hasScienceRepo = existsSync(join(scienceRepo, 'data/protocols/blueprint_spec_registry.json'));

const read = (rel) => readFileSync(join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));
const sha256File = (absPath) => createHash('sha256').update(readFileSync(absPath)).digest('hex');
const round2 = (x) => Math.round(x * 100) / 100;

const registryPath = join(root, 'public/downloads/data/protocols/blueprint_spec_registry.json');
const ws7Path = join(root, 'public/downloads/data/extracted/ws7_open80_receipt.json');
const megawavePath = join(root, 'public/downloads/data/extracted/phase1_megawave_receipt.json');

test('blueprint_spec_registry.json SHA-256 matches release.json and sibling OpenIslet repo when present', () => {
  const release = readJson('src/data/release.json');
  assert.ok(existsSync(registryPath), 'Missing public/downloads/data/protocols/blueprint_spec_registry.json');
  const actualSha = sha256File(registryPath);
  assert.equal(actualSha, release.source_registry_sha256, 'release.json source_registry_sha256 drifted from blueprint_spec_registry.json');

  if (hasScienceRepo) {
    const repoRegSha = sha256File(join(scienceRepo, 'data/protocols/blueprint_spec_registry.json'));
    assert.equal(actualSha, repoRegSha, 'public/downloads blueprint_spec_registry.json drifted from ../OpenIslet');
    if (existsSync(ws7Path) && existsSync(join(scienceRepo, 'data/extracted/ws7_open80_receipt.json'))) {
      assert.equal(
        sha256File(ws7Path),
        sha256File(join(scienceRepo, 'data/extracted/ws7_open80_receipt.json')),
        'public/downloads ws7_open80_receipt.json drifted from ../OpenIslet',
      );
    }
    if (existsSync(megawavePath) && existsSync(join(scienceRepo, 'data/extracted/phase1_megawave_receipt.json'))) {
      assert.equal(
        sha256File(megawavePath),
        sha256File(join(scienceRepo, 'data/extracted/phase1_megawave_receipt.json')),
        'public/downloads phase1_megawave_receipt.json drifted from ../OpenIslet',
      );
    }
  }
});

test('all 43 Track 2 v2 keys in success-probability.json match blueprint_spec_registry.json and ws7_open80_receipt.json 1-to-1', () => {
  const odds = readJson('src/data/success-probability.json');
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  const ws7 = JSON.parse(readFileSync(ws7Path, 'utf8'));

  const reg43 = registry.odds_snapshot.track2_v2_ws7_43_keys_2dp;
  const regKeys = Object.keys(reg43).sort();
  const site43Keys = Object.keys(odds.portfolioScenarios).filter((k) => k.startsWith('track2V2')).sort();

  assert.equal(regKeys.length, 43, `Expected 43 Track 2 v2 keys in registry, got ${regKeys.length}`);
  assert.deepEqual(site43Keys, regKeys, 'Track 2 v2 key set in success-probability.json differs from blueprint_spec_registry.json');

  for (const key of regKeys) {
    assert.equal(
      odds.portfolioScenarios[key],
      reg43[key],
      `success-probability.json portfolioScenarios.${key} (${odds.portfolioScenarios[key]}) !== registry (${reg43[key]})`,
    );
  }

  // Direct cross-check against raw WS7 receipt payload digest & core earned/staged scenarios
  assert.equal(
    ws7.portable_payload_sha256,
    registry.odds_snapshot.track2_v2_ws7_portable_payload_sha256,
    'ws7_open80_receipt.json portable_payload_sha256 mismatch vs blueprint_spec_registry.json',
  );
  const c3 = ws7.earned_track2_v2_iip0073_0076.frozen_deliverable_earned_core_3arm;
  const s5 = ws7.earned_track2_v2_iip0073_0076.conditional_staged_follow_on_5arm;
  assert.equal(round2(c3.scenarios.E3_Earned_3Arm_Locked_ZD.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2EarnedCore3ArmZeroDrugModularPct);
  assert.equal(round2(c3.scenarios.E3_Earned_3Arm_Locked_ZD.phi_0p50.locked_pct), odds.portfolioScenarios.track2V2EarnedCore3ArmZeroDrugLockedPct);
  assert.equal(round2(c3.scenarios.E5_Earned_G28A_3Arm_ZD.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugModularPct);
  assert.equal(round2(c3.scenarios.E5_Earned_G28A_3Arm_ZD.phi_0p50.locked_pct), odds.portfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugLockedPct);
  assert.equal(round2(c3.sensitivities.E3_Earned_2Arm_noX_ZD.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugModularPct);
  assert.equal(round2(c3.sensitivities.E3_Earned_2Arm_noX_ZD.phi_0p50.locked_pct), odds.portfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugLockedPct);
  assert.equal(round2(c3.sensitivities.E4_AE_Downside_3Arm_ATG.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct);
  assert.equal(round2(c3.sensitivities.E6_AE_Downside_3Arm_ATG.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct);
  assert.equal(round2(s5.scenarios.E3_Staged_5Arm_FollowOn_ZD.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2Staged5ArmZeroDrugModularPct);
  assert.equal(round2(s5.scenarios.E3_Staged_5Arm_FollowOn_ZD.phi_0p50.locked_pct), odds.portfolioScenarios.track2V2Staged5ArmZeroDrugLockedPct);
  assert.equal(round2(s5.scenarios.E5_Staged_G28A_EligOnly_5Arm_ZD.phi_0p50.modular_pct), odds.portfolioScenarios.track2V2StagedGate28A5ArmZeroDrugModularPct);
  assert.equal(round2(s5.scenarios.E5_Staged_G28A_EligOnly_5Arm_ZD.phi_0p50.locked_pct), odds.portfolioScenarios.track2V2StagedGate28A5ArmZeroDrugLockedPct);
});

test('Track 1 headline, drug-free primary, Core 3-design, and Design A standalone match registry and Mega-Wave receipt', () => {
  const odds = readJson('src/data/success-probability.json');
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  const mw = JSON.parse(readFileSync(megawavePath, 'utf8'));
  const ps = odds.portfolioScenarios;
  const t1 = registry.odds_snapshot.track1;
  const core = registry.odds_snapshot.core_3design_baseline;

  assert.equal(ps.megaWaveBookingAHeadlineModularPct, t1.staged_6arm_modular_headline_pct);
  assert.equal(ps.megaWaveBookingAHeadlineLockedPct, t1.staged_6arm_locked_pct);
  assert.equal(ps.megaWaveBookingAHeadlineCeilingPct, t1.staged_6arm_ceiling_pct);
  assert.equal(ps.megaWavePrimaryDrugFreeStrictG28AModularPct, t1.drug_free_simplified_strict_gate28a_modular_pct);
  assert.equal(ps.megaWavePrimaryDrugFreeArch1ModularPct, t1.drug_free_simplified_arch1_modular_pct);
  assert.equal(ps.megaWaveLiveGate28ARegulated90OnlyModularPct, t1.regulated_gate28a_88_to_90_modular_pct);

  assert.equal(ps.sharedAxModularPct, core.modular_pct);
  assert.equal(ps.sharedAxLockedPct, core.locked_pct);
  assert.equal(ps.commonShockCeilingPct, core.ceiling_pct);

  // Raw Mega-Wave receipt parity
  assert.equal(round2(mw.live_baseline_parity.Wave7_6Arm_Central.modular_pct), ps.megaWaveBookingAHeadlineModularPct);
  assert.equal(round2(mw.live_baseline_parity.Wave7_6Arm_Central.locked_pct), ps.megaWaveBookingAHeadlineLockedPct);
  assert.equal(round2(mw.live_baseline_parity.Wave7_6Arm_Central.ceiling_pct), ps.megaWaveBookingAHeadlineCeilingPct);
  assert.equal(round2(mw.live_baseline_parity.L0_core_3arm.modular_pct), ps.sharedAxModularPct);
  assert.equal(round2(mw.live_baseline_parity.L0_core_3arm.locked_pct), ps.sharedAxLockedPct);

  // Design A standalone exact product (88% x 78% x 57% x 69% = 26.996112% -> 26.9961%) & zero coated leak
  const designAProd = odds.gates.reduce((acc, g) => acc * (g.singleArmPct / 100), 1) * 100;
  assert.equal(Math.round(designAProd * 10000) / 10000, t1.design_a_standalone_pct);
  assert.equal(mw.live_baseline_parity.Wave7_6Arm_Central.design_a_standalone_pct, t1.design_a_standalone_pct);
  assert.equal(mw.live_baseline_parity.Wave7_6Arm_Central.design_a_only_coated_route_leak_pp, 0);
  assert.equal(mw.design_a_firewall_global_pass, true);
});

test('openTrackArmOdds hurdles in src/data/openTrack.ts match blueprint_spec_registry.json', () => {
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  const openTrackTs = read('src/data/openTrack.ts');

  const expectedByCode = new Map();
  for (const row of [
    ...registry.design_catalog.open_track.core_public_families,
    ...registry.design_catalog.open_track.track2_v2_staged_followons,
  ]) {
    if (Array.isArray(row.hurdles_pct)) {
      expectedByCode.set(row.canonical_id, row.hurdles_pct);
    }
  }
  assert.equal(expectedByCode.size, 5, 'Expected 5 Track 2 v2 scored open arms in registry');

  const blockMatch = openTrackTs.match(/export const openTrackArmOdds:[\s\S]*?\n\];/);
  assert.ok(blockMatch, 'Could not locate openTrackArmOdds array in src/data/openTrack.ts');
  const armBlocks = [...blockMatch[0].matchAll(/code:\s*'([^']+)'[\s\S]*?hurdles:\s*\[([^\]]+)\]/g)];
  assert.equal(armBlocks.length, 5, 'Expected exactly 5 arm hurdle entries in openTrackArmOdds');

  for (const [, code, rawHurdles] of armBlocks) {
    const parsed = rawHurdles.split(',').map((s) => Number(s.trim()));
    assert.deepEqual(parsed, expectedByCode.get(code), `openTrackArmOdds hurdles mismatch for ${code}`);
  }
});

test('release.json counts, blueprint-spec.md dual-track table, and built starter pack stay locked to registry', () => {
  const release = readJson('src/data/release.json');
  const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
  const rc = registry.counts;

  assert.equal(release.counts.cegStudies, rc.ceg_studies);
  assert.equal(release.counts.cegOutcomes, rc.ceg_outcomes);
  assert.equal(release.counts.graveyardRules, rc.graveyard_total);
  assert.equal(release.counts.graveyardGridRules, rc.graveyard_grid);
  assert.equal(release.counts.graveyardOffGridRules, rc.graveyard_offgrid);
  assert.equal(release.counts.experimentalStructures, rc.pdb_structures_verified);
  assert.equal(release.counts.predictedStructures, rc.alphafold_structures_verified);
  assert.equal(release.publishedDesignsTotal, rc.published_designs_total);
  assert.equal(release.draftRevision, registry.versioning.draft_revision);
  assert.equal(release.lastUpdated, registry.versioning.last_updated);
  assert.equal(release.latestIip, registry.versioning.latest_iip);
  assert.equal(release.latestDecision, registry.versioning.latest_decision);
  assert.notEqual(release.draftRevision, release.version, 'the release family cannot replace the draft revision');

  const specMd = read('src/content/blueprint-spec.md');
  const requiredOddsTokens = [
    '73.52%',
    '72.42%',
    '73.05%–73.20%',
    '54.12%',
    '50.78%',
    '26.9961%',
    '63.71%',
    '65.00%',
    '61.88%',
    '66.87%',
    '67.77%',
    '66.76%',
    '64.18%',
    '69.72%',
    '67.20%',
  ];
  for (const tok of requiredOddsTokens) {
    assert.ok(specMd.includes(tok), `src/content/blueprint-spec.md missing dual-track odds value ${tok}`);
  }

  const starterPath = join(root, 'dist/openislet-starter-pack.md');
  if (process.env.CI_REQUIRE_DIST === '1') {
    assert.ok(existsSync(starterPath), 'CI_REQUIRE_DIST=1 requires built dist/openislet-starter-pack.md');
  }
  if (existsSync(starterPath)) {
    const pack = readFileSync(starterPath, 'utf8');
    const updated = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
    }).format(new Date(release.lastUpdated + 'T00:00:00Z'));
    const drawer = read('dist/blueprint/index.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const packSummary = pack.split('## How to use this pack')[0];
    const drawerSummary = drawer.split('Unified specification · ')[1]?.slice(0, 250) ?? '';
    for (const value of [release.draftRevision, release.latestIip, release.latestDecision, updated]) {
      assert.ok(packSummary.includes(value), 'Starter pack revision missing ' + value);
      assert.ok(drawerSummary.includes(value), 'Blueprint drawer revision missing ' + value);
    }
    for (const tok of ['73.52%', '72.42%', '73.05%', '73.20%', '54.12%', '50.78%', '63.71%', '61.88%', '66.87%', '64.18%', '67.20%']) {
      assert.ok(pack.includes(tok), `dist/openislet-starter-pack.md missing dual-track odds value ${tok}`);
    }
  }
});

test('download descriptions track the master topology verification receipt', () => {
  const assets = readJson('src/data/assets.json');
  const receipt = assets.find((a) => a.path.includes('stage0_master_gate_topology_verification_'));
  const r = readJson('public/downloads/' + receipt.path);
  const registry = assets.find((a) => a.path === r.topology_path);
  const verifier = assets.find((a) => a.path === 'scripts/verify_stage0_master_gate_topology.py');
  for (const asset of [registry, receipt, verifier]) {
    assert.ok(asset.title.includes(r.latest_amendment_decision_id), asset.title);
  }
  for (const asset of [registry, receipt]) assert.ok(asset.what.includes(r.latest_amendment_decision_id));
  assert.ok(registry.what.includes(`${r.stage0_companion_gates_verified} Stage-0 companion gates`));
  assert.ok(registry.what.includes(`${r.frozen_core_gates_verified} frozen core gates`));
  assert.ok(registry.what.includes(`${r.dag_verification.node_count} gates in total`));
  for (const asset of [receipt, verifier]) {
    assert.ok(asset.what.includes(`${r.dag_verification.node_count}-gate DAG`));
    assert.ok(asset.what.includes(`${r.graveyard_totals_verified.total}-rule graveyard`));
    assert.ok(asset.what.includes(`${r.self_tests_passed}/${r.self_tests_total}`));
  }
});
