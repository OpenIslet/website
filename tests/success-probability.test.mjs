// The "realistic chance of working" estimates on the Blueprint page (src/data/success-probability.json and
// src/data/successProbability.ts). The percentages are the team's own computational estimates and are meant to be edited by hand, so these
// tests check that the combined figures always follow from them, and that a slip in the file stops the build instead of reaching the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = join(root, 'src/data/successProbability.ts');

/** Loads the module, optionally with other JSON in place of success-probability.json. */
async function load(json) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    plugins: json
      ? [
          {
            name: 'other-json',
            setup(b) {
              b.onResolve({ filter: /success-probability\.json$/ }, () => ({ path: 'other.json', namespace: 'other' }));
              b.onLoad({ filter: /.*/, namespace: 'other' }, () => ({ contents: JSON.stringify(json), loader: 'json' }));
            },
          },
        ]
      : [],
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}#${Math.random()}`);
}

const file = JSON.parse(await readFile(join(root, 'src/data/success-probability.json'), 'utf8'));
const odds = await load();

test('there are four hurdles, each with percentages for A, B, X, Design Y, D1b-Auto, Design Z and three side by side from 0 to 100 and the words the page needs', () => {
  assert.equal(odds.oddsGates.length, 4);
  for (const g of odds.oddsGates) {
    for (const key of ['singleArmPct', 'designBPct', 'designXPct', 'designYPct', 'designD1Pct', 'designZPct', 'threeArmPct']) {
      assert.ok(g[key] >= 0 && g[key] <= 100, `${g.id} ${key}`);
    }
    for (const key of ['title', 'badge', 'plain', 'evidence']) assert.ok(g[key].trim().length > 0, `${g.id} ${key}`);
    assert.ok(['shown', 'partial', 'unknown'].includes(g.badgeKind), g.id);
  }
  assert.deepEqual(odds.oddsGates.map((g) => g.number), [1, 2, 3, 4]);
  assert.match(odds.oddsLastUpdated, /^\d{4}-\d{2}-\d{2}$/);
});

test('the combined figures are the hurdles multiplied together, and shown as whole numbers', () => {
  assert.ok(Math.abs(odds.combine([88, 50]) - 44) < 1e-9);
  assert.ok(Math.abs(odds.combine([100, 100]) - 100) < 1e-9);
  assert.equal(odds.combine([50, 0, 90]), 0);
  const product = (key) => odds.oddsGates.reduce((total, g) => (total * g[key]) / 100, 100);
  assert.ok(Math.abs(odds.oddsSingle - product('singleArmPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignA - product('singleArmPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignB - product('designBPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignX - product('designXPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignY - product('designYPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignD1 - product('designD1Pct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsDesignZ - product('designZPct')) < 1e-9);
  assert.ok(Math.abs(odds.oddsThree - product('threeArmPct')) < 1e-9);
  assert.equal(odds.wholePercent(20.592), 21);
  assert.equal(odds.wholePercent(37.4), 37);
  // Current figures across Designs A, B, X, staged Design Y, staged D1b-Auto, staged Design Z and three core side by side:
  assert.equal(odds.wholePercent(odds.oddsDesignA), 27);
  assert.equal(odds.wholePercent(odds.oddsDesignB), 31);
  assert.equal(odds.wholePercent(odds.oddsDesignX), 36);
  assert.equal(odds.wholePercent(odds.oddsDesignY), 43);
  assert.equal(odds.wholePercent(odds.oddsDesignD1), 28);
  assert.equal(odds.wholePercent(odds.oddsDesignZ), 38);
  assert.equal(odds.wholePercent(odds.oddsThree), 53);
});

test('testing three designs never lowers a hurdle below any single design, and never makes the whole more likely than any one hurdle', () => {
  for (const g of odds.oddsGates) {
    const bestSingle = Math.max(g.singleArmPct, g.designBPct, g.designXPct);
    assert.ok(g.threeArmPct >= bestSingle, `${g.id}: three side by side should be at least as likely as each single design`);
  }
  assert.ok(odds.oddsThree >= Math.max(odds.oddsDesignA, odds.oddsDesignB, odds.oddsDesignX));
  assert.ok(odds.oddsThree <= Math.min(...odds.oddsGates.map((g) => g.threeArmPct)));
});

test('a hurdle links to PubMed only where its evidence is a paper, and the PubMed ID is well formed', () => {
  const cited = odds.oddsGates.filter((g) => g.pmid);
  for (const g of cited) assert.match(g.pmid, /^\d{5,9}$/, g.id);
  assert.equal(new Set(cited.map((g) => g.pmid)).size, cited.length, 'a paper is cited twice');
  assert.ok(cited.length >= 2, 'the two human trials should be cited');
  for (const g of odds.oddsGates.filter((x) => x.followUpPmid)) {
    assert.match(g.followUpPmid, /^\d{5,9}$/, `${g.id} followUpPmid`);
    assert.notEqual(g.followUpPmid, g.pmid, `${g.id} followUpPmid duplicates pmid`);
  }
  const cloak = odds.oddsGates.find((g) => g.id === 'cloak');
  assert.equal(cloak?.pmid, '40757665');
  assert.equal(cloak?.followUpPmid, '42430558');
});

test('structured two-route, legacy three-slot 2^12, and staged five-arm 2^20 portfolio scenarios are exported and ordered sensibly', () => {
  const s = odds.oddsPortfolioScenarios;
  assert.equal(s.sharedAxLockedPct, 50.78);
  assert.equal(s.sharedAxModularPct, 54.12);
  assert.equal(s.legacyThreeSlotLockedPct, 52.59);
  assert.equal(s.legacyThreeSlotModularPct, 55.63);
  assert.equal(s.commonShockCeilingPct, 57.92);
  assert.equal(s.fiveArmStagedLockedPct, 60.64);
  assert.equal(s.fiveArmStagedModularPct, 61.59);
  assert.equal(s.fiveArmStagedCeilingPct, 66.41);
  assert.equal(s.fiveArmNestedLockedPct, 63.41);
  assert.equal(s.fiveArmNestedModularPct, 64.46);
  assert.equal(s.wave5Comp1ZeroDrugLockedPct, 64.47);
  assert.equal(s.wave5Comp1ZeroDrugModularPct, 65.04);
  assert.equal(s.wave5ZeroDrugLockedPct, 66.01);
  assert.equal(s.wave5ZeroDrugModularPct, 66.57);
  assert.equal(s.wave5ZeroDrugCeilingPct, 70.59);
  assert.equal(s.wave5WithResetLockedPct, 66.65);
  assert.equal(s.wave5WithResetModularPct, 67.21);
  assert.equal(s.wave5WithResetCeilingPct, 71.27);
  assert.ok(s.sharedAxLockedPct < s.legacyThreeSlotLockedPct);
  assert.ok(s.sharedAxLockedPct < s.sharedAxModularPct);
  assert.ok(s.legacyThreeSlotModularPct < s.commonShockCeilingPct);
  assert.ok(s.commonShockCeilingPct < s.fiveArmStagedLockedPct);
  assert.ok(s.fiveArmStagedLockedPct < s.fiveArmStagedModularPct);
  assert.ok(s.fiveArmStagedModularPct < s.fiveArmNestedModularPct);
  assert.ok(s.fiveArmStagedModularPct < s.fiveArmStagedCeilingPct);
  assert.ok(s.fiveArmStagedModularPct < s.wave5Comp1ZeroDrugModularPct);
  assert.ok(s.wave5Comp1ZeroDrugModularPct < s.wave5ZeroDrugModularPct);
  assert.ok(s.wave5ZeroDrugLockedPct < s.wave5ZeroDrugModularPct);
  assert.ok(s.wave5ZeroDrugModularPct < s.wave5WithResetModularPct);
  assert.ok(s.wave5ZeroDrugModularPct < s.wave5ZeroDrugCeilingPct);
  assert.ok(s.wave5WithResetModularPct < s.wave5WithResetCeilingPct);
  assert.equal(odds.wholePercent(s.fiveArmStagedModularPct), 62);
  assert.equal(odds.wholePercent(s.wave5ZeroDrugModularPct), 67);
  assert.equal(odds.wholePercent(s.wave5WithResetModularPct), 67);
  assert.equal(s.wave6FiveArmCentralModularPct, 70.16);
  assert.equal(s.wave6SixArmCentralLockedPct, 70.6);
  assert.equal(s.wave6SixArmCentralModularPct, 71.79);
  assert.equal(s.wave6ScenarioAvg24CentralModularPct, 63.47);
  assert.ok(s.wave5ZeroDrugModularPct < s.wave6FiveArmCentralModularPct);
  assert.ok(s.wave6FiveArmCentralModularPct < s.wave6SixArmCentralModularPct);
  assert.ok(s.wave6SixArmCentralLockedPct < s.wave6SixArmCentralModularPct);
  assert.equal(odds.wholePercent(s.wave6SixArmCentralModularPct), 72);
  assert.equal(s.wave7StandalonePirfenidoneModularPct, 72.53);
  assert.equal(s.wave7StandaloneDeucravacitinibModularPct, 72.51);
  assert.equal(s.wave7StandaloneChannelCModularPct, 72.3);
  assert.equal(s.wave7SixArmCentralLockedPct, 72.42);
  assert.equal(s.wave7SixArmCentralModularPct, 73.52);
  assert.equal(s.wave7SixArmCentralCeilingPct, 76.73);
  assert.equal(s.wave7ScenarioAvg192CentralModularPct, 64.44);
  assert.ok(s.wave6SixArmCentralModularPct < s.wave7SixArmCentralModularPct);
  assert.ok(s.wave7SixArmCentralLockedPct < s.wave7SixArmCentralModularPct);
  assert.ok(s.wave7SixArmCentralModularPct < s.wave7SixArmCentralCeilingPct);
  assert.ok(s.wave6ScenarioAvg24CentralModularPct < s.wave7ScenarioAvg192CentralModularPct);
  assert.equal(odds.wholePercent(s.wave7SixArmCentralModularPct), 74);
  // Mega-Wave Booking A (IIP-0069..0072 / DEC-151..154): flat 73.52% headline + 30 verified megaWave* keys
  assert.equal(s.megaWaveBookingAHeadlineModularPct, 73.52);
  assert.equal(s.megaWaveBookingAHeadlineLockedPct, 72.42);
  assert.equal(s.megaWaveBookingAHeadlineCeilingPct, 76.73);
  assert.equal(s.megaWavePrimaryDrugFreeStrictG28AModularPct, 73.05);
  assert.equal(s.megaWavePrimaryDrugFreeArch1ModularPct, 73.20);
  assert.equal(s.megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct, 73.11);
  assert.equal(s.megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct, 73.25);
  assert.equal(s.megaWaveTristatePhold1NoFallbackStrictG28AModularPct, 64.12);
  assert.equal(s.megaWaveTristatePhold050MidpointStrictG28AModularPct, 64.22);
  assert.equal(s.megaWaveTristatePhold0UpperSensStrictG28AModularPct, 64.32);
  assert.equal(s.megaWaveTristatePhold0UpperSensArch1ModularPct, 64.33);
  assert.equal(s.megaWaveRetiredGate40Counterfactual3072StrictG28AModularPct, 64.53);
  assert.equal(s.megaWaveLiveGate28ARegulated90OnlyModularPct, 74.05);
  assert.equal(s.megaWaveUncalibratedCondDesignDH2093SensGate28A90ModularPct, 74.11);
  assert.equal(s.megaWaveJointHypotheticalSensH194PlusR4Plus2xCcl22RouteCeilingPct, 82.05);
  assert.ok(s.megaWaveTristatePhold1NoFallbackStrictG28AModularPct < s.megaWaveTristatePhold050MidpointStrictG28AModularPct);
  assert.ok(s.megaWaveTristatePhold050MidpointStrictG28AModularPct < s.megaWaveTristatePhold0UpperSensStrictG28AModularPct);
  assert.ok(s.megaWavePrimaryDrugFreeStrictG28AModularPct < s.megaWaveLiveGate28ARegulated90OnlyModularPct);
  // Track 2 v2 Earned-Only (IIP-0073..0076 / DEC-155..158 / WS7 v2.14.0): exact 43 additive track2V2* keys
  const expectedTrack2V2 = {
    track2V2BaselineE0ModularPct: 61.80,
    track2V2BaselineE0LockedPct: 59.81,
    track2V2CounterfactualNoPdl1PreG48ModularPct: 55.72,
    track2V2HardwarePlusR2ModularPct: 59.37,
    track2V2HardwarePlus4AModularPct: 61.72,
    track2V2EarnedCore3ArmZeroDrugModularPct: 63.71,
    track2V2EarnedCore3ArmZeroDrugLockedPct: 59.28,
    track2V2EarnedCore3ArmZeroDrugPhi025ModularPct: 66.89,
    track2V2EarnedCore2ArmNoXZeroDrugModularPct: 61.88,
    track2V2EarnedCore2ArmNoXZeroDrugLockedPct: 55.34,
    track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct: 64.02,
    track2V2EarnedCore3ArmMeldAtgModularPct: 66.76,
    track2V2EarnedCore3ArmMeldAtgLockedPct: 62.32,
    track2V2EarnedCore3ArmMeldAtgPhi025ModularPct: 69.53,
    track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct: 64.18,
    track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct: 67.12,
    track2V2EarnedGate28A3ArmZeroDrugModularPct: 65.00,
    track2V2EarnedGate28A3ArmZeroDrugLockedPct: 60.43,
    track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct: 68.25,
    track2V2EarnedGate28A3ArmMeldAtgModularPct: 68.11,
    track2V2EarnedGate28A3ArmMeldAtgLockedPct: 63.54,
    track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct: 70.95,
    track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct: 65.48,
    track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct: 68.48,
    track2V2Staged5ArmZeroDrugModularPct: 66.87,
    track2V2Staged5ArmZeroDrugLockedPct: 64.33,
    track2V2Staged5ArmZeroDrugPhi025ModularPct: 69.94,
    track2V2Staged4ArmNoXZeroDrugModularPct: 66.49,
    track2V2Staged4ArmNoXZeroDrugLockedPct: 63.13,
    track2V2Staged4ArmNoXZeroDrugPhi025ModularPct: 69.33,
    track2V2Staged5ArmMeldAtgModularPct: 69.72,
    track2V2Staged5ArmMeldAtgLockedPct: 67.28,
    track2V2Staged5ArmMeldAtgPhi025ModularPct: 72.34,
    track2V2Staged5ArmMeldAtgAeDownsideModularPct: 67.20,
    track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct: 69.99,
    track2V2StagedGate28A5ArmZeroDrugModularPct: 67.77,
    track2V2StagedGate28A5ArmZeroDrugLockedPct: 65.25,
    track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct: 70.92,
    track2V2StagedGate28A5ArmMeldAtgModularPct: 70.65,
    track2V2StagedGate28A5ArmMeldAtgLockedPct: 68.23,
    track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct: 73.34,
    track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct: 68.09,
    track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct: 70.96,
  };
  assert.equal(Object.keys(expectedTrack2V2).length, 43);
  for (const [k, v] of Object.entries(expectedTrack2V2)) {
    assert.equal(s[k], v, `track2V2 scenario ${k}`);
  }
  assert.equal(odds.wholePercent(s.track2V2EarnedCore3ArmZeroDrugModularPct), 64);
  assert.equal(odds.wholePercent(s.track2V2Staged5ArmZeroDrugModularPct), 67);
  assert.ok(s.track2V2CounterfactualNoPdl1PreG48ModularPct < s.track2V2HardwarePlusR2ModularPct);
  assert.ok(s.track2V2HardwarePlusR2ModularPct < s.track2V2HardwarePlus4AModularPct);
  assert.ok(s.track2V2HardwarePlus4AModularPct < s.track2V2EarnedCore3ArmZeroDrugModularPct);
  assert.ok(s.track2V2EarnedCore2ArmNoXZeroDrugModularPct < s.track2V2EarnedCore3ArmZeroDrugModularPct);
  assert.ok(s.track2V2EarnedCore3ArmZeroDrugModularPct < s.track2V2Staged5ArmZeroDrugModularPct);
  assert.ok(s.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct < s.track2V2EarnedCore3ArmMeldAtgModularPct);
  assert.ok(s.track2V2Staged5ArmMeldAtgAeDownsideModularPct < s.track2V2Staged5ArmMeldAtgModularPct);
});

test('a slip in the file stops the build with a clear message', async () => {
  const gate = file.gates[0];
  await assert.rejects(load({ ...file, gates: [{ ...gate, singleArmPct: 120 }] }), /singleArmPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, designBPct: -5 }] }), /designBPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, designXPct: '81' }] }), /designXPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, designYPct: 101 }] }), /designYPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, designD1Pct: -1 }] }), /designD1Pct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, designZPct: 105 }] }), /designZPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, threeArmPct: '88' }] }), /threeArmPct must be a number from 0 to 100/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, badgeKind: 'proven' }] }), /badgeKind must be one of/);
  await assert.rejects(load({ ...file, gates: [{ ...gate, plain: '  ' }] }), /plain must be text and cannot be empty/);
  await assert.rejects(load({ ...file, lastUpdated: 'yesterday' }), /lastUpdated must be a date/);
  await assert.rejects(load({ ...file, gates: [] }), /at least one hurdle/);
  // ...and a good file with a changed percentage works through to the totals.
  const changed = await load({
    ...file,
    gates: file.gates.map((g) => ({ ...g, singleArmPct: 100, designBPct: 100, designXPct: 100, threeArmPct: 100 })),
  });
  assert.equal(changed.wholePercent(changed.oddsSingle), 100);
  assert.equal(changed.wholePercent(changed.oddsDesignX), 100);
});

test('the page takes its numbers from the file, so none of the figures is typed into the page', async () => {
  const section = await readFile(join(root, 'src/components/Odds.astro'), 'utf8');
  const markup = section.slice(0, section.indexOf('<style>'));
  assert.ok(!/\b(21|26|27|28|31|34|36|37|43|51|53|54|56|61|62|64|65|66|67|71|72|74)\s*%/.test(markup), 'a combined figure is written into the section instead of being worked out');
  assert.ok(!/\b(50\.78|54\.12|52\.59|55\.63|57\.92|60\.64|61\.59|66\.41|63\.41|64\.46|64\.47|65\.04|66\.01|66\.57|70\.59|66\.65|67\.21|71\.27|71\.79|73\.52|72\.42|76\.73|64\.44)\s*%/.test(markup), 'a portfolio scenario figure is written into the section instead of being worked out');
  for (const g of odds.oddsGates) {
    for (const key of ['singleArmPct', 'designBPct', 'designXPct', 'designYPct', 'designD1Pct', 'threeArmPct']) {
      assert.ok(!markup.includes(`>${g[key]}%<`), `${g.id} ${key} is written into the section`);
    }
  }
});
