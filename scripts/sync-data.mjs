// Copies data from the sibling OpenIslet repository into the website and works out the numbers the site shows.
//  - src/data/idea_graveyard_v0.5.json  (rule data behind the Idea Graveyard: severity and papers)
//  - public/downloads/<path>            (the files listed in src/data/assets.json)
//  - src/data/downloads.json            (their sizes, shown next to each download)
//  - src/data/release.json              (version, date, counts, registry metadata and design scores. Nothing is typed in by hand.)
//  - src/content/blueprint-spec.md      (deterministically generated from src/data/spec-template.md + blueprint_spec_registry.json)
//  - src/data/references.json           (full citations for the papers cited in src/content/blueprint-spec.md)
// The repository stays the source of truth. `npm run dev` and `npm run build` run this
// first with --soft, which only warns if the repository is missing.
// Pass --check to verify every generated/synced file matches disk byte-for-byte without writing (exits 1 on drift).
// Override the location with OPENISLET_REPO=/path/to/OpenIslet.
import { buildLibraryData } from './build-ceg-library.mjs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { verifyPublicExport, readPublicArtifact } from '../connector/scripts/bundle-io.mjs';
import { readPinnedSource, assertPublicDownload, publishFiles, acquireSyncLock } from './sync-io.mjs';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const repo = process.env.OPENISLET_REPO ?? resolve(root, '..', 'OpenIslet');
const soft = process.argv.includes('--soft');
const checkOnly = process.argv.includes('--check');
const sizesPath = join(root, 'src/data/downloads.json');

if (!existsSync(repo)) {
  const msg = `OpenIslet repository not found at ${repo}. Set OPENISLET_REPO to its path.`;
  if (!soft || checkOnly) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(`${msg} Using the data already copied.`);
  if (!existsSync(sizesPath)) await writeFile(sizesPath, '{}\n');
  process.exit(0);
}

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;
const pct2 = (v) => `${Number(v).toFixed(2)}%`;
const escCell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();

function formatOccupancy(occ) {
  if (!occ) return 'Regional haplobank governance (IIP-0069)';
  return Object.entries(occ)
    .map(([slot, payload]) => `\`${slot}\`: ${payload}`)
    .join('; ');
}

function formatHurdles(arm) {
  if (!Array.isArray(arm.hurdles_pct)) {
    return arm.iip0069_t2a2_with_d_open_modular_pct
      ? `Regional fallback (IIP-0069 D-Open + O-Haplo ${pct2(arm.iip0069_t2a2_with_d_open_modular_pct)} modular; excluded from Track 2 v2 headlines)`
      : 'Excluded from Track 2 v2 headlines';
  }
  const prod = arm.hurdles_pct.map((h) => `${h}%`).join(' × ');
  const standalone = typeof arm.standalone_pct === 'number' ? pct2(arm.standalone_pct) : '';
  return `${standalone} (${prod})`;
}

function renderOpenDesignsTable(registry) {
  const openTrack = registry.design_catalog?.open_track;
  if (!openTrack) throw new Error('blueprint_spec_registry.json missing design_catalog.open_track');

  const tierLabel = {
    tier1_locked_core: '**Tier-1 locked core**',
    regional_fallback_iip0069: 'Regional donor-bank fallback',
    tier2_conditional_staged_followon: '*Tier-2 staged follow-on* (segregated)',
  };

  const cellOriginLabel = {
    autologous_hiPSC: 'Patient’s own hiPSCs (native self-HLA preserved)',
    allogeneic_hiPSC: 'Universal allogeneic hiPSC (`B2M−/− CIITA−/−`, fusion-free, zero CD47/CD64t/PD-L1)',
    allogeneic_hiPSC_HLA_C_retained_SP1C: 'Academic `SP-1C` `HLA-C`-retained universal hiPSC (~12 lines; `HLA-A/B/CIITA` KO)',
    allogeneic_hiPSC_HLA_homozygous_haplobank: 'Volunteer `HLA`-homozygous donor line matched via public regional registries',
    allogeneic_hiPSC_fusion_free_B2M_miR_HLAG1: 'Universal allogeneic hiPSC (`B2M-miR` + unfused `HLA-G1`; deferred donor)',
    allogeneic_EnSC_open_access_US9476030B2_lapsed: 'Open-access endoderm progenitor (`<= 55.0 PD / P20`, ALK5i-free; `US9476030B2` lapsed)',
  };

  const allArms = [
    ...(openTrack.core_public_families ?? []),
    ...(openTrack.track2_v2_staged_followons ?? []),
  ];

  const rows = allArms.map((arm) => {
    const aliasNote = arm.track2_v2_arm_id && arm.track2_v2_arm_id !== arm.canonical_id
      ? ` (\`${arm.track2_v2_arm_id}\`)`
      : arm.legacy_aliases?.length
        ? ` (\`${arm.legacy_aliases[0]}\`)`
        : '';
    const designCol = `**${arm.canonical_id}**${aliasNote}`;
    const tierCol = tierLabel[arm.tier] ?? arm.tier;
    const cellCol = cellOriginLabel[arm.cell_origin] ?? arm.cell_origin;
    const harborsCol = arm.diploid_occupancy
      ? `${formatOccupancy(arm.diploid_occupancy)}; ${arm.safety_switch ?? 'OpenSwitch-2 (100% human)'}`
      : `${arm.editor_chassis ?? ''}; ${arm.safety_switch ?? ''}`;
    const backups = (arm.allowed_routes ?? []).filter((r) => r !== arm.home_route);
    const routesCol = `Home \`${arm.home_route}\`${backups.length ? ` (backups: ${backups.map((r) => `\`${r}\``).join(', ')})` : ''}${arm.route_policy === 'PRE_G48_08_ALLO_3_ROUTE_R4_HELD' ? '; allogeneic `R4-Open` held pending Gate 48' : ''}`;
    const rawGateNote = arm.licence_status ?? arm.gating_condition ?? '';
    const gateNote = rawGateNote
      .replace(/no Kyoto\/CiRA licence required;\s*pre-G48-08/i, 'no Kyoto/CiRA HLA-C licence expected; pending Gate 46 written counsel review; pre-G48-08')
      .replace(/no Kyoto\/CiRA licence required/i, 'no Kyoto/CiRA HLA-C licence expected; pending Gate 46 written counsel review');
    const oddsCol = `${formatHurdles(arm)}. ${gateNote}`;
    return `| ${[designCol, tierCol, cellCol, harborsCol, routesCol, oddsCol].map(escCell).join(' | ')} |`;
  });

  return [
    '| Design | Tier & status | Cell source & immune flags | Safe harbors & safety switch | Delivery routes | Home-route odds & gating boundary |',
    '| :-- | :-- | :-- | :-- | :-- | :-- |',
    ...rows,
    '',
    '*Table 2A. Open designs aiming to be patent-free: Track 2 v2 Tier-1 locked 3-arm core (`Open-S`, `Open-N`, `Open-C`), optional regional donor-bank fallback (`Open-M`), and segregated Tier-2 conditional staged follow-ons (`O-miR-Open`, `Arm-Z-Open-EP`). Compiled deterministically from `data/protocols/blueprint_spec_registry.json`.*',
  ].join('\n');
}

function renderRefCoreTable(registry) {
  const core = registry.design_catalog?.reference_track?.core_3;
  if (!Array.isArray(core) || core.length !== 3) {
    throw new Error('blueprint_spec_registry.json missing 3 core_3 reference designs');
  }
  const byId = Object.fromEntries(core.map((d) => [d.canonical_id, d]));
  const dA = byId.A;
  const dB = byId.B;
  const dX = byId.X;

  return [
    '| <span class="sr-only">Aspect</span> | **Design A** | **Design B** | **Design X** |',
    '| :-- | :-- | :-- | :-- |',
    `| Canonical product ID | \`${dA.product_id}\` (frozen v0.8.0 lead; \`${dA.v090_hygiene_candidate_id}\` versioned separately) | \`${dB.product_id}\` (Wave-6/Mega-Wave comparator; B1/B2 grid comparators) | \`${dX.product_id}\` (scored grid challenger + separate Stage-0 upgrades on paper) |`,
    `| Layer-1 grid rank & score | Rank #${dA.layer1_grid_rank} of {{designs}} (overall \`${dA.layer1_composite_score.toFixed(4)}\`; child \`${dA.layer1_child_score.toFixed(4)}\`) | Rank #${dB.layer1_grid_rank} of {{designs}} (overall \`${dB.layer1_composite_score.toFixed(4)}\`; child \`${dB.layer1_child_score.toFixed(4)}\`) | Rank #${dX.layer1_grid_rank} of {{designs}} (overall \`${dX.layer1_composite_score.toFixed(4)}\`; child \`${dX.layer1_child_score.toFixed(4)}\`) |`,
    `| ID flags & immune cloak | ${escCell(dA.hla_state)} | ${escCell(dB.hla_state)} (grid B1/B2 retain matched *HLA-C*) | ${escCell(dX.hla_state)} (grid scored X uses Design A cloak + *INS* base edit) |`,
    `| Bystander, complement & switch | *CXCL10*: reference SERPINB9–GSG-P2A–PD-L1 (compared in Stage 0 against scar-free (2A-free) SERPINB9 donors). *AAVS1*: single-layer \`iCasp9\`. Strictly drug-free (\`${Number(dA.standalone_pct).toFixed(4)}%\` standalone; \`${Number(dA.coated_route_leak_pp).toFixed(2)} pp\` coated-route leak) | ${escCell(dB.bystander_module)}; ${escCell(dB.safety_switch)}; paired in the four-hurdle model with the \`140 µm\` bead-free sheet comparator and active drug-free \`<= 3.5 µm\` linear zwitterionic polymer brush (\`INS-L82I\` & \`GATE-40\` pirfenidone retired) | ${escCell(dX.bystander_module)}; ${escCell(dX.safety_switch)}; scored grid adds *INS* base edit while separate Stage-0 proposal tests 20-construct *HLA-E*, \`Multi-miR(IL1R1 + FAS)\`, and ordered microwells with catalase barrier films (\`INS-L82I\` retired by \`IIP-0072\`) |`,
    `| Home & allowed routes | Home \`${dA.home_route}\` (allowed: ${dA.allowed_routes.map((r) => `\`${r}\``).join(', ')}) | Home \`${dB.home_route}\` (allowed: ${dB.allowed_routes.map((r) => `\`${r}\``).join(', ')}) | Home \`${dX.home_route}\` (allowed: ${dX.allowed_routes.map((r) => `\`${r}\``).join(', ')}) |`,
    `| Weakest test in Layer-1 model | Test {{weakestA}} | Test {{weakestB}} | Test {{weakestX}} |`,
    '',
    '*Table 2B. The three core Reference designs (Designs A, B and X). Figure 1 above switches across all six Reference designs.*',
  ].join('\n');
}

function renderRefStagedTable(registry) {
  const staged = registry.design_catalog?.reference_track?.staged_3;
  if (!Array.isArray(staged) || staged.length !== 3) {
    throw new Error('blueprint_spec_registry.json missing 3 staged_3 reference designs');
  }
  const byId = Object.fromEntries(staged.map((d) => [d.canonical_id, d]));
  const dY = byId.Y;
  const dD = byId.D;
  const dZ = byId.Z;

  const retiredNote = (d) =>
    d.retired_legacy_comparators?.length
      ? d.retired_legacy_comparators.join('; ')
      : 'INS-L82I retired by IIP-0072 / DEC-154';

  return [
    '| <span class="sr-only">Aspect</span> | **Design Y** *(active Wave-6/Mega-Wave)* | **Design D** *(active Wave-6/Mega-Wave)* | **Design Z · Arm Z-EnSC** *(staged Wave-6/Mega-Wave)* |',
    '| :-- | :-- | :-- | :-- |',
    `| Canonical product ID | \`${dY.product_id}\` | \`${dD.product_id}\` (distinct from Track 2 \`Open-S / D-Open-v2\`) | \`${dZ.product_id}\` (distinct from Track 2 \`Arm-Z-Open-EP\`) |`,
    `| Edited loci | ${dY.total_edited_locus_count} loci (${dY.knockin_locus_count} knock-ins): ${dY.loci.map((l) => `\`${l}\``).join(', ')} | ${dD.total_edited_locus_count} loci (${dD.knockin_locus_count} knock-ins, \`K=2, B=0\`): ${dD.loci.map((l) => `\`${l}\``).join(', ')} | ${dZ.total_edited_locus_count} single-pass multiplexed loci (\`<= 55.0 PD / P20\`): ${dZ.loci.map((l) => `\`${l}\``).join(', ')} |`,
    `| ID flags & immune cloak | ${escCell(dY.hla_state)} | ${escCell(dD.hla_state)} | ${escCell(dZ.hla_state)} |`,
    `| Complement & bystander shields | ${escCell(dY.complement_module)}; ${escCell(dY.bystander_module)} | ${escCell(dD.complement_module)}; ${escCell(dD.bystander_module)} | ${escCell(dZ.complement_module)}; ${escCell(dZ.bystander_module)} |`,
    `| Safety switch | ${escCell(dY.safety_switch)} | ${escCell(dD.safety_switch)} | ${escCell(dZ.safety_switch)} |`,
    `| Delivery & anti-FBR setting | Home \`${dY.home_route}\` (allowed: ${dY.allowed_routes.map((r) => `\`${r}\``).join(', ')}); ${escCell(dY.active_anti_fbr_coating)} | Home \`${dD.home_route}\` (allowed: ${dD.allowed_routes.map((r) => `\`${r}\``).join(', ')}); \`H2 = ${dD.h2_held_fixed_default.toFixed(2)}\` held fixed (\`${dD.h2_uncalibrated_conditional_sensitivity.toFixed(2)}\` uncalibrated sensitivity); drug-free \`<= 3.5 µm\` linear zwitterionic polymer brush on \`R3P\` | Home \`${dZ.home_route}\` (allowed: ${dZ.allowed_routes.map((r) => `\`${r}\``).join(', ')}); drug-free \`<= 3.5 µm\` linear zwitterionic polymer brush on \`R3P\` |`,
    `| Retired legacy comparators | ${escCell(retiredNote(dY))} | ${escCell(retiredNote(dD))} | ${escCell(retiredNote(dZ))} |`,
    '',
    '*Table 2C. The three staged Reference designs evaluated in the exact `2²⁴` Track 1 six-design odds model (outside the fixed `2,160`-design grid). Legacy `v0.8.0` `hTMPK-F105Y/AZT` FASTAs (`Design Y-FullStack v2`, `D1b-Auto-C v2`), `ACTB::huEGFRt`, `INS-L82I`, and `GATE-40` pirfenidone are explicitly retired/comparator-only.*',
  ].join('\n');
}

function renderDualTrackOddsTable(registry, iip0085Receipt = null) {
  const odds = registry.odds_snapshot;
  if (!odds?.track1 || !odds?.core_3design_baseline || !odds?.track2_v2_ws7_43_keys_2dp) {
    throw new Error('blueprint_spec_registry.json missing odds_snapshot sections');
  }
  const t1 = odds.track1;
  const c3 = odds.core_3design_baseline;
  const t2 = odds.track2_v2_ws7_43_keys_2dp;
  const lead85 = iip0085Receipt?.final_three_designs?.V4_Lead_A20_CLU;
  const reg85 = iip0085Receipt?.eligibility_aware_five_regime_comparison?.V4_Lead_A20_CLU;
  const r485 = iip0085Receipt?.round4_audit_refinements;
  const open85Row = lead85
    ? [
        `| **Open80 Class-0 Staged 6-Arm Open Headline** (\`IIP-0085\` / \`DEC-169\`, *zero-drug*) | Open (\`φ = 0.25\` central / \`0.50\` stricter) | **${pct2(lead85.phi_0p25.modular_pct)}** (central, ~83%) / **${pct2(lead85.phi_0p50.modular_pct)}** (stricter) | ${pct2(lead85.phi_0p25.six_home_lock_pct)} / ${pct2(lead85.phi_0p50.six_home_lock_pct)} (indep. 6-home) | Flexible \`WM-PW\` **${pct2(lead85.phi_0p50.wm_pw_exact_pct)}** vs fixed 6-home counterexample ${pct2(r485.pairwise_constrained_six_home_counterexamples.V4_Lead_A20_CLU.exact_pct)}; 5-arm without \`GY-036\`-held \`Auto-GINS-Open\`: 80.98% central / ${pct2(reg85.regime_1_gins_withheld_gy036_active.modular_pct)} stricter (${pct2(reg85.regime_1_gins_withheld_gy036_active.five_home_lock_pct)} locked); native \`CD59\` unedited (\`B = 0\`); \`+0.00 pp\` lab credit |`,
      ]
    : [];

  return [
    '| Portfolio / scenario | Track & coupling | Modular | Locked | Sensitivity / scope notes |',
    '| :-- | :-- | :-- | :-- | :-- |',
    ...open85Row,
    `| **Track 1 Staged 6-Arm Headline** *(Wave-7 benchmark)* | Reference (\`φ = 0.25\`) | **${pct2(t1.staged_6arm_modular_headline_pct)}** | ${pct2(t1.staged_6arm_locked_pct)} | Block-independent cap ceiling ${pct2(t1.staged_6arm_ceiling_pct)}; \`Gate 28-A\` \`H1\` locked at \`${t1.gate28a_h1_allo_locked_pct.toFixed(1)}%\` |`,
    `| **Track 1 Drug-Free-Pouch Simplified Primary** (\`IIP-0072\`) | Reference (\`φ = 0.25\`) | **${pct2(t1.drug_free_simplified_strict_gate28a_modular_pct)}–${pct2(t1.drug_free_simplified_arch1_modular_pct)}** | ${pct2(t1.drug_free_simplified_strict_gate28a_locked_exact_pct)}–${pct2(t1.drug_free_simplified_arch1_locked_exact_pct)} | Strict Gate 28-A to Arch-1; \`<= 3.5 µm\` linear zwitterionic pouch brush, \`INS-L82I\` & pirfenidone retired, \`Design D H2 = 0.92\` held fixed; zero chronic systemic immunosuppression (staged arms B/X/Y/D/Z retain chronic targeted Islet-SHIELD biologic & pre-transplant InvVax; Design A stays strictly drug- and SHIELD-free); post-\`Gate 28-A\` \`H1 88% -> 90%\`: ${pct2(t1.regulated_gate28a_88_to_90_modular_pct)} |`,
    `| **Core 3-Design Baseline** (\`A / B / X\`) | Reference (\`φ = 0.25\`) | **${pct2(c3.modular_pct)}** | ${pct2(c3.locked_pct)} | Common-shock ceiling ${pct2(c3.ceiling_pct)}; strictly invariant across staged waves |`,
    `| **Design A Standalone** (frozen lead) | Reference (single arm) | **${Number(t1.design_a_standalone_pct).toFixed(4)}%** | — | Strictly drug- and SHIELD-free; \`${Number(t1.design_a_coated_route_leak_pp).toFixed(2)} pp\` coated-route leak |`,
    `| **Track 2 v2 Tier-1 Locked 3-Arm Core · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2EarnedCore3ArmZeroDrugModularPct)}** (core) / **${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugModularPct)}** (Gate 28-A) | ${pct2(t2.track2V2EarnedCore3ArmZeroDrugLockedPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct)}; includes \`X-Open-v2\` (requires executed Kyoto/CiRA licence under \`Gate 46\`); zero pre-\`Gate 49\` editor credit |`,
    `| **Track 2 v2 Tier-1 Excludes Kyoto/CiRA (2-Arm No-X) · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugModularPct)}** | ${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct)}; \`D-Open-v2\` + \`O-Null-v2\` only, excluding Kyoto/CiRA completely |`,
    `| **Track 2 v2 Tier-2 Staged 5-Arm Follow-On · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2Staged5ArmZeroDrugModularPct)}** (core) / **${pct2(t2.track2V2StagedGate28A5ArmZeroDrugModularPct)}** (shared-gate Gate 28-A) | ${pct2(t2.track2V2Staged5ArmZeroDrugLockedPct)} / ${pct2(t2.track2V2StagedGate28A5ArmZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2Staged5ArmZeroDrugPhi025ModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct)} (4-arm No-X \`φ = 0.25\`: ${pct2(t2.track2V2Staged4ArmNoXZeroDrugPhi025ModularPct)}; \`φ = 0.50\`: ${pct2(t2.track2V2Staged4ArmNoXZeroDrugModularPct)}); segregated pending \`O-miR-Open\` donor & \`Arm-Z-Open-EP\` Gate 37/47 |`,
    `| **Track 2 v2 Optional 1-Day \`0.5 mg/kg\` Thymoglobuline (3-Arm Core)** | Open (\`φ = 0.50\`, *unvalidated*) | Nominal **${pct2(t2.track2V2EarnedCore3ArmMeldAtgModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgModularPct)}** | ${pct2(t2.track2V2EarnedCore3ArmMeldAtgLockedPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgLockedPct)} | AE downside (\`φ = 0.50\`): **${pct2(t2.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct)}**; \`φ = 0.25\` nom ${pct2(t2.track2V2EarnedCore3ArmMeldAtgPhi025ModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct)} vs AE downside ${pct2(t2.track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct)} |`,
    `| **Track 2 v2 Optional 1-Day \`0.5 mg/kg\` Thymoglobuline (5-Arm Staged)** | Open (\`φ = 0.50\`, *unvalidated*) | Nominal **${pct2(t2.track2V2Staged5ArmMeldAtgModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgModularPct)}** | ${pct2(t2.track2V2Staged5ArmMeldAtgLockedPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgLockedPct)} | AE downside (\`φ = 0.50\`): **${pct2(t2.track2V2Staged5ArmMeldAtgAeDownsideModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct)}**; \`φ = 0.25\` nom ${pct2(t2.track2V2Staged5ArmMeldAtgPhi025ModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct)} vs AE downside ${pct2(t2.track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct)} |`,
    '',
    `*Table 4. Dual-track computational odds snapshot compiled directly from \`data/protocols/blueprint_spec_registry.json\` (\`WS7 v${odds.track2_v2_ws7_version}\`). All numbers are conditional computational judgements assuming each staged design passes Stage-0 lab, biophysical, and legal checks; they are not clinical cure probabilities.*`,
    '',
    '> **Optional 1-day Thymoglobuline scenario scope.** Both the optional 1-day `0.5 mg/kg` Thymoglobuline nominal figures and the paired adverse-event downside sensitivity—which combines halved per-arm immune lift, a lower shared immune ceiling, and a coordinated `-1.5 pp` engraftment reduction across both shared engraftment gates and all four delivery-route ceilings and marginals—are unvalidated conditional graft-model scenarios in the modeled allogeneic/autologous islet-transplant setting, neither measured graft outcomes nor clinical trial confidence intervals, pending a clinical islet-transplant bridge. Separately, the cited MELD-ATG clinical trial ([Mathieu 2025](#ref-40976248)) studied Sanofi Thymoglobuline in ages 5–25 with recent-onset stage 3 type 1 diabetes and measured preservation of native beta-cell function (stimulated C-peptide)—with observed `32.4%` (`11/34`) serum sickness and `23.5%` (`8/34`) cytokine-release syndrome—not transplanted islet graft outcomes; ATG preparations are not bioequivalent, Design A is strictly excluded, and the cross-reactivity gate runs first.',
  ].join('\n');
}

function renderRetiredComponentsTable(registry) {
  const retired = registry.retired_components;
  if (!Array.isArray(retired) || !retired.length) {
    throw new Error('blueprint_spec_registry.json missing retired_components');
  }
  const rows = retired.map((item) => {
    const ruleRef = [item.retired_by_iip, item.decision_id, item.graveyard_id].filter(Boolean).join(' / ');
    return `| **${escCell(item.component_id)}** | \`${escCell(item.status)}\` | ${escCell(ruleRef)} | ${escCell(item.allowed_context)} |`;
  });
  return [
    '| Component | Disposition | Governing IIP / Rule | Allowed archival or comparator context |',
    '| :-- | :-- | :-- | :-- |',
    ...rows,
    '',
    '*Table 5. Permanently retired, blocked, and US-held components compiled directly from `data/protocols/blueprint_spec_registry.json`. None earns active headline odds credit.*',
  ].join('\n');
}

function renderSpecFromTemplate(template, registry, iip0085Receipt = null) {
  const generators = {
    open_designs_table: () => renderOpenDesignsTable(registry),
    ref_core_table: () => renderRefCoreTable(registry),
    ref_staged_table: () => renderRefStagedTable(registry),
    dual_track_odds_table: () => renderDualTrackOddsTable(registry, iip0085Receipt),
    retired_components_table: () => renderRetiredComponentsTable(registry),
  };
  const rendered = template.replace(/<!--gen:(\w+)-->/g, (match, id) => {
    if (!Object.hasOwn(generators, id)) {
      throw new Error(`Unknown spec-template placeholder ${match} in src/data/spec-template.md`);
    }
    return generators[id]();
  });
  const leftover = rendered.match(/<!--gen:[^>]*-->/);
  if (leftover) {
    throw new Error(`Unreplaced spec-template placeholder ${leftover[0]}`);
  }
  return rendered;
}

const stagedWrites = new Map();
let manifest;
function stageWrite(target, bytes) {
  if (stagedWrites.has(target)) throw new Error(`Sync target repeated: ${target}`);
  stagedWrites.set(target, Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, 'utf8'));
}
async function copyFrom(baseDir, from, to) {
  assertPublicDownload(manifest, from);
  const bytes = from === 'manifest.json' ? await readFile(join(baseDir, from)) : readPublicArtifact(baseDir, manifest, from);
  stageWrite(to, bytes);
  return bytes.length;
}

// ---- Export rights-aware public bundle (`<= 240` chars non-OA cap) & sync downloads ----

const syncLock = checkOnly ? null : await acquireSyncLock(root);
let syncWorkspace;
let publicBundleDir;
try {
  syncWorkspace = await mkdtemp(join(tmpdir(), 'openislet-website-sync-'));
  publicBundleDir = join(syncWorkspace, 'public');
  execFileSync(
    'python3',
    [join(repo, 'scripts/generate_release_manifest.py'), '--export-public-bundle', publicBundleDir],
    { stdio: 'inherit' },
  );
} catch (error) {
  // The science repository is edited all the time, and its own checks refuse to export while it is half-way through a change.
  // The dev server and the build (which run this with --soft) must not stop for that: they use the data already copied.
  try {
    if (syncWorkspace) await rm(syncWorkspace, { recursive: true, force: true });
  } finally {
    syncLock?.release();
  }
  if (!soft || checkOnly) throw error;
  console.warn(
    '\nThe science repository could not export its public files just now (see the message above), so the site is using the data it already has. ' +
      'The numbers may be out of date. Run "npm run sync-data" to see the full error and to refresh them when the repository is fixed.\n',
  );
  process.exit(0);
}

try {
manifest = verifyPublicExport(publicBundleDir);
const expandedPath = 'data/extracted/context_evidence_graph.json';
if (manifest.expanded_ceg?.path !== expandedPath) throw new Error('Expanded graph missing from manifest');
const expanded = JSON.parse(readPublicArtifact(publicBundleDir, manifest, expandedPath).toString('utf8'));
const coreDigest = manifest.artifacts['data/extracted/context_evidence_graph_v1.json'].sha256;
if (expanded.core_scope?.sha256 !== coreDigest) throw new Error('Expanded CEG uses a different computational input');
const libraryRows = expanded.literature.records;
const reports = libraryRows.filter(row => row.outcomes.length);
const reported = reports.flatMap(row => row.outcomes);
const measured = {
  studies: Object.keys(expanded.studies).length, arms: Object.keys(expanded.arms).length,
  outcomes: Object.keys(expanded.outcomes).length, edges: expanded.edges.length,
  publications: libraryRows.length, reports: reports.length,
  findings: reported.filter(row => row.text).length, restricted: reported.filter(row => !row.text).length
};
for (const [key, value] of Object.entries(measured)) {
  if (manifest.expanded_ceg[key] !== value) throw new Error('Expanded CEG count mismatch for ' + key);
}
stageWrite(join(root, 'public/ceg/library-data.js'), buildLibraryData(expanded));
const rankings = JSON.parse((await readPinnedSource(repo, manifest, 'data/extracted/islet1_candidate_stack_rankings.json')).toString('utf8'));
const paretoRel = 'data/extracted/islet1_combinatorial_pareto_and_ladder_v0.8.0.json';
const paretoSummary = existsSync(join(publicBundleDir, paretoRel))
  ? JSON.parse(readPublicArtifact(publicBundleDir, manifest, paretoRel).toString('utf8'))
  : {};
const registryRel = 'data/protocols/blueprint_spec_registry.json';
const registryBytes = readPublicArtifact(publicBundleDir, manifest, registryRel);
const registry = JSON.parse(registryBytes.toString('utf8'));
const sourceRegistrySha256 = createHash('sha256').update(registryBytes).digest('hex');

const pubmed14Rel = 'data/extracted/pubmed_14_verified_esummary.json';
const pubmed14Records = existsSync(join(publicBundleDir, pubmed14Rel))
  ? (JSON.parse(readPublicArtifact(publicBundleDir, manifest, pubmed14Rel).toString('utf8')).records ?? {})
  : {};

const blueprint = await readFile(join(publicBundleDir, 'ISLET-1-BLUEPRINT.md'), 'utf8');
await copyFrom(publicBundleDir, 'data/graveyard/idea_graveyard_v0.5.json', join(root, 'src/data/idea_graveyard_v0.5.json'));
console.log('staged the Idea Graveyard rules');

const assets = await readJson(join(root, 'src/data/assets.json'));
const extraConstructDownloads = (manifest.public_export_file_inventory ?? []).filter(
  (p) => p.startsWith('data/constructs/') && p.endsWith('.fasta'),
);
const extraLayerDownloads = [
  'data/constructs/islet1_scenario_a_constructs_v0.7.0.fasta',
  ...extraConstructDownloads,
  'data/extracted/layer1_context_evidence_graph_atlas.json',
  'data/extracted/layer2_regulatory_and_perturbation_atlas.json',
  'data/extracted/layer3_structural_verification_atlas.json',
  'data/extracted/layer4_tissue_and_metabolic_twin_atlas.json',
  'data/extracted/layer5_personalized_patient_and_crispr_atlas.json',
  'data/protocols/wave6_canonical_arm_manifest.json',
  'data/protocols/wave6_master_contract.json',
];
const allDownloadPaths = [...new Set([...assets.map((a) => a.path), ...extraLayerDownloads])];
// Large public artifacts delivered directly from Cloudflare R2 (`site-worker/files.js`) so static Pages assets stay well under 25 MiB.
// Their verified byte length is still recorded in src/data/downloads.json for /blueprint#data, and any old copy in public/downloads/ is removed.
const R2_ONLY_DOWNLOADS = new Set(['data/extracted/context_evidence_graph_v1.json']);
const sizes = {};
let r2OnlyCount = 0;
for (const relPath of allDownloadPaths) {
  if (!existsSync(join(publicBundleDir, relPath))) {
    throw new Error(
      `Public bundle export at ${publicBundleDir} is missing required download asset ${relPath} (a fallback to the raw repository is not allowed).`,
    );
  }
  if (R2_ONLY_DOWNLOADS.has(relPath)) {
    assertPublicDownload(manifest, relPath);
    const bytes = readPublicArtifact(publicBundleDir, manifest, relPath);
    sizes[relPath] = bytes.length;
    const oldStaticPath = join(root, 'public/downloads', relPath);
    if (existsSync(oldStaticPath)) stagedWrites.set(oldStaticPath, null);
    r2OnlyCount++;
  } else {
    sizes[relPath] = await copyFrom(publicBundleDir, relPath, join(root, 'public/downloads', relPath));
  }
}
await copyFrom(publicBundleDir, 'data/protocols/wetlab_endpoint_contract_v0.9.0.json', join(root, 'connector/src/core/wetlab-endpoint-contract.json'));
stageWrite(sizesPath, JSON.stringify(sizes, null, 2) + '\n');
console.log(`staged ${allDownloadPaths.length - r2OnlyCount} static downloads + ${r2OnlyCount} R2-backed download(s) (public-bundle redacted)`);


// ---- Release numbers: version, counts, design scores ----

// Use the verified export and its pinned ranking bytes throughout this transaction.

const version = manifest.schema_version.match(/v\d+\.\d+\.\d+/)?.[0];
const date = blueprint.match(/\*\*Date:\*\*\s*(\d{4}-\d{2}-\d{2})/)?.[1] ?? registry.versioning?.baseline_release_date;
if (!version || !date) throw new Error('Could not read the release version or date from the OpenIslet repository.');

// The blueprint calls the five tests "gates", and splits test 2 into 2A and 2B.
const testOf = (gate) => gate.split('_')[0].replace('Gate', '');
const designIds = {
  ISLET1_CHASSIS_A_UNIVERSAL_LEAN_4LOCUS: 'A',
  ISLET1_CHASSIS_B_HLA_C_RETAINED_6LOCUS_HYPOTHESIS: 'B',
  BENCHMARK_1_SANA_UP421_HU2024_HIP: 'UP421',
  BENCHMARK_2_CRISPR_VIACYTE_VCTX210: 'VCTX210',
  BENCHMARK_3_UNEDITED_MACROENCAPSULATED_VX264: 'VX264',
};

const designs = rankings.ranked_candidate_architectures
  .filter((a) => designIds[a.architecture_id])
  .map((a) => {
    const children = a.utility_pediatric_early_onset_t1d;
    const adults = a.utility_adult_onset_lada;
    return {
      id: designIds[a.architecture_id],
      rank: a.global_rank_among_all_combinations,
      edits: a.genomic_locus_edit_count_K,
      baseEdits: a.base_edit_count_B,
      composite: a.composite_series_system_utility,
      children: children.series_system_joint_survival_probability,
      adults: adults.series_system_joint_survival_probability,
      weakestTest: testOf(children.limiting_bottleneck_gate),
      tests: Object.fromEntries(Object.entries(children.gate_scores).map(([g, v]) => [testOf(g), v])),
    };
  });

// Design X is the grid challenger beside the two named architectures. It has no architecture entry of its own,
// so it is read from the champion-challenger portfolio and its matching entry in the evaluated stacks, and shown in rank order.
const xSlot = rankings.champion_challenger_portfolio?.slots?.X;
const xStack = xSlot && rankings.all_evaluated_combinatorial_stacks?.find((s) => s.combination_id === xSlot.matched_combinatorial_search_id);
if (xStack) {
  const children = xStack.utility_pediatric_early_onset_t1d;
  const adults = xStack.utility_adult_onset_lada;
  designs.push({
    id: 'X',
    rank: xStack.global_rank_among_all_combinations,
    edits: xStack.total_genomic_cuts_K,
    baseEdits: xStack.total_base_edits_B,
    composite: xStack.composite_series_system_utility,
    children: children.series_system_joint_survival_probability,
    adults: adults.series_system_joint_survival_probability,
    weakestTest: testOf(children.limiting_bottleneck_gate),
    tests: Object.fromEntries(Object.entries(children.gate_scores).map(([g, v]) => [testOf(g), v])),
  });
  designs.sort((x, y) => x.rank - y.rank);
}

const spread = rankings.direct_output_logit_sensitivity_and_variance_decomposition
  .uniform_grid_pooled_pediatric_gate_logit_variance_decomposition;
const total = round(spread.structural_share_of_total_variance * 100, 2);
const findings = round(spread.empirical_gene_signal_share_of_total_variance * 100, 2);

// The Stage-0 molecular spec carries tags from the review rounds that shaped it: a round tag at the end of a key name (for example
// `_xyz_r2`), and in text a decision or finding id (`[DEC-123]`, `R9-S1-L3A-01`) or a round tag on a status word. None means anything
// to a reader and nothing reads them by name, so the copy leaves them off. Two keys that become the same stop the sync.
const tidyText = (s) =>
  s
    .replace(/;\s*R\d+-S\d+-[A-Z0-9-]+(?:\s*\[DEC-\d+\])?/g, '') // "; R9-S1-L3A-01 [DEC-077]"
    .replace(/;\s*DEC-\d+(?=\))/g, '') // "; DEC-078)"
    .replace(/\s*\[DEC-\d+\]/g, '') // " [DEC-077]"
    .replace(/(?<=[A-Z])_[A-Z]+\d*_R\d+\b/g, ''); // "LIVE_EVALUATOR_DERIVED_XYZ31_R3"
const withoutReviewTags = (value, path = 'molecular spec') => {
  if (typeof value === 'string') return tidyText(value);
  if (Array.isArray(value)) return value.map((v, i) => withoutReviewTags(v, `${path}[${i}]`));
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, v] of Object.entries(value)) {
    const clean = key.replace(/_[a-z]+\d*_r\d+$/, '');
    if (Object.hasOwn(out, clean)) throw new Error(`Two keys in ${path} become "${clean}" once the review-round tag is dropped.`);
    out[clean] = withoutReviewTags(v, `${path}.${clean}`);
  }
  return out;
};

const artifacts = manifest.artifacts;
const release = {
  source_manifest_sha256: createHash('sha256').update(await readFile(join(publicBundleDir, 'manifest.json'))).digest('hex'),
  source_ranking_sha256: manifest.artifacts['data/extracted/islet1_candidate_stack_rankings.json'].sha256,
  source_ceg_sha256: manifest.artifacts['data/extracted/context_evidence_graph_v1.json']?.sha256 ?? null,
  source_expanded_ceg_sha256: manifest.artifacts[expandedPath].sha256,
  source_registry_sha256: sourceRegistrySha256,
  // Only the grid slots and the Stage-0 molecular spec are read (by this script and the connector). The rest of the portfolio, an
  // internal review registry, is not copied into the public repository.
  champion_challenger_portfolio: rankings.champion_challenger_portfolio
    ? {
        slots: withoutReviewTags(rankings.champion_challenger_portfolio.slots, 'slots'),
        blueprint_x_stage0_molecular_challenger_spec: withoutReviewTags(rankings.champion_challenger_portfolio.blueprint_x_stage0_molecular_challenger_spec),
      }
    : null,
  version,
  date,
  baselineSchemaVersion: registry.versioning.baseline_schema_version,
  draftRevision: registry.versioning.draft_revision,
  lastUpdated: registry.versioning.last_updated,
  latestIip: registry.versioning.latest_iip,
  latestDecision: registry.versioning.latest_decision,
  publishedDesignsTotal: registry.counts.published_designs_total,
  counts: {
    studies: manifest.counts.extracted_studies_total,
    arms: manifest.counts.extracted_arms_total,
    findings: manifest.counts.extracted_atomic_effects_total,
    cegRecords: measured.studies,
    cegContexts: measured.arms,
    cegEndpoints: measured.outcomes,
    cegEvidenceLinks: measured.edges,
    cegBibliography: measured.publications,
    cegDescriptiveReports: measured.reports,
    cegDescribed: measured.findings,
    cegDescriptiveSources: reports.filter(row => row.outcomes.some(item => item.text)).length,
    cegRestricted: measured.restricted,
    cegScreened: manifest.counts.ceg_screened_records_total,
    cegStudies: manifest.counts.ceg_studies_total,
    cegEmpiricalStudies: manifest.counts.ceg_empirical_primary_studies_total ?? manifest.counts.ceg_studies_total,
    cegNonEmpiricalStudies:
      manifest.counts.ceg_studies_total - (manifest.counts.ceg_empirical_primary_studies_total ?? manifest.counts.ceg_studies_total),
    cegArms: manifest.counts.ceg_arms_total,
    cegOutcomes: manifest.counts.ceg_outcomes_total,
    cegLinks: manifest.counts.ceg_blueprint_links_total,
    designs: rankings.total_valid_combinatorial_stacks_evaluated,
    feasible: rankings.total_feasible_unblocked_stacks,
    blocked: rankings.total_graveyard_blocked_stacks,
    graveyardRules: manifest.counts.graveyard_public_cards_total ?? manifest.counts.graveyard_entries_total,
    graveyardGridRules: manifest.counts.graveyard_entries_total,
    graveyardOffGridRules: manifest.counts.graveyard_offgrid_guardrails_total ?? 0,
    pinnedFiles: Array.isArray(artifacts) ? artifacts.length : Object.keys(artifacts).length,
    // Layers 2 to 5 of the blueprint.
    constructs: manifest.counts.layer2_construct_cassettes_total,
    dnaChanges: manifest.counts.layer2_alphagenome_avi_snvs_archived,
    experimentalStructures: manifest.counts.layer3_pdb_experimental_structures_verified,
    predictedStructures: manifest.counts.layer3_alphafold_structures_verified,
    proteinPairs: manifest.counts.layer3_immune_synapse_complexes_verified,
    guides: manifest.counts.layer5_crispr_guides_compiled,
    virtualPatients: manifest.counts.layer5_virtual_patients_simulated,
  },
  designs,
  steppingStones: (paretoSummary.controlled_stepping_stone_ladder ?? []).map((s) => ({
    id: s.step_id,
    label: s.label,
    whatChanged: s.what_changed,
    rank: s.rank,
    edits: s.K,
    baseEdits: s.B,
    unswitchedHold: s.unswitched_clinical_hold,
    composite: s.composite_score,
    children: s.child_score,
    adults: s.adult_score,
    weakestTest: s.weakest_test_child,
  })),
  paretoByEdits: (paretoSummary.pareto_frontier_by_edit_count_K ?? []).map((p) => ({
    edits: p.K,
    bestSwitchedRank: p.clinical_switched_best?.rank ?? null,
    bestSwitchedBaseEdits: p.clinical_switched_best?.B ?? null,
    bestSwitchedChildren: p.clinical_switched_best?.child_score ?? null,
    bestSwitchedComposite: p.clinical_switched_best?.composite_score ?? null,
    bestSwitchedWeakestTest: p.clinical_switched_best?.weakest_test_child ?? null,
    bestSwitchedId: p.clinical_switched_best?.combination_id ?? null,
    overallBestRank: p.overall_best.rank,
    overallBestComposite: p.overall_best.composite_score,
    overallBestUnswitchedHold: p.overall_best.unswitched_clinical_hold,
  })),
  priorSensitivity: paretoSummary.one_way_engineering_prior_sensitivity ?? {},
  // Share of the total spread in design scores, as percentages that add up to 100.
  variance: { assumptions: total, overlap: round(100 - total - findings, 2), findings },
};
stageWrite(join(root, 'src/data/release.json'), JSON.stringify(release, null, 2) + '\n');
console.log(`staged release.json (${version} / ${release.draftRevision}, ${release.counts.studies} studies, ${release.counts.designs} designs)`);

// ---- Deterministic unified specification from src/data/spec-template.md + blueprint_spec_registry.json ----

const specTemplatePath = join(root, 'src/data/spec-template.md');
const specPath = join(root, 'src/content/blueprint-spec.md');
let specText = null;
if (existsSync(specTemplatePath)) {
  const template = await readFile(specTemplatePath, 'utf8');
  let iip0085Receipt = null;
  const iip0085Rel = 'data/extracted/iip0085_open80_class0_six_arm_research_frontier_v0.9.1.json';
  if (manifest.artifacts?.[iip0085Rel]) {
    iip0085Receipt = JSON.parse(readPublicArtifact(publicBundleDir, manifest, iip0085Rel).toString('utf8'));
  }
  specText = renderSpecFromTemplate(template, registry, iip0085Receipt);
  stageWrite(specPath, specText);
  console.log(`staged src/content/blueprint-spec.md from spec-template.md (${specText.trim().split(/\s+/).length} words)`);
} else if (existsSync(specPath)) {
  specText = await readFile(specPath, 'utf8');
}

// After the open draft opens (1 November 2026), a new release needs a line in the changelog. Until then the changelog is empty on purpose:
// nothing done before release is reported (Kev, 26 October 2026), so there is no entry to compare with and no warning.
const changelogPath = join(root, 'src/data/changelog.json');
if (existsSync(changelogPath)) {
  const latest = (await readJson(changelogPath))[0]?.version;
  if (latest && latest !== version && !latest.includes(version)) {
    console.warn(
      `The changelog stops at ${latest}, but the repository is at ${version}. ` +
        `Add a line with: npm run changelog -- --version ${version} --title "..." --summary "..." --added "..."`,
    );
  }
}

// ---- Full citations for the blueprint specification ----
// Every paper cited in the specification is linked as [Author 2024](#ref-PMID). The details come from the
// repository's study records, src/data/references.extra.json, and pubmed_14_verified_esummary.json.

if (specText !== null) {
  const cited = [...new Set([...specText.matchAll(/#ref-(\d{5,9})/g)].map((m) => m[1]))];
  const extraPath = join(root, 'src/data/references.extra.json');
  const extra = existsSync(extraPath) ? await readJson(extraPath) : {};
  const references = {};
  for (const pmid of cited) {
    const record = join(repo, 'data/dossiers', `${pmid}.json`);
    if (existsSync(record)) {
      const d = JSON.parse((await readPinnedSource(repo, manifest, `data/dossiers/${pmid}.json`)).toString('utf8'));
      references[pmid] = {
        pmid,
        title: d.title,
        authors: d.authors?.length ? d.authors : extra[pmid]?.authors ?? [],
        journal: d.journal,
        year: d.pub_year,
        doi: d.doi,
      };
    } else if (extra[pmid]) {
      references[pmid] = { pmid, ...extra[pmid] };
    } else if (pubmed14Records[pmid]) {
      const r = pubmed14Records[pmid];
      const yearMatch = String(r.pubdate ?? '').match(/\d{4}/);
      references[pmid] = {
        pmid,
        title: r.title,
        authors: Array.isArray(r.authors) ? r.authors : [],
        journal: r.source ?? '',
        year: yearMatch ? Number(yearMatch[0]) : undefined,
        doi: '',
      };
    } else {
      console.warn(`No citation details for PMID ${pmid}. Add it to src/data/references.extra.json.`);
      references[pmid] = { pmid };
    }
  }
  stageWrite(join(root, 'src/data/references.json'), JSON.stringify(references, null, 2) + '\n');
  console.log(`staged references.json (${cited.length} papers)`);
}

// Retire only files that the previous generated download index owned.
if (existsSync(sizesPath)) {
  const priorDownloads = await readJson(sizesPath);
  for (const rel of Object.keys(priorDownloads)) {
    if (!Object.hasOwn(sizes, rel)) {
      assertPublicDownload({ public_export_file_inventory: [rel] }, rel);
      stagedWrites.set(join(root, 'public/downloads', rel), null);
    }
  }
}

if (checkOnly) {
  const drifted = [];
  for (const [target, expectedBytes] of stagedWrites) {
    const rel = relative(root, target);
    const onDisk = existsSync(target) ? await readFile(target) : null;
    if (expectedBytes === null) {
      if (onDisk !== null) drifted.push(`${rel} (should be removed)`);
    } else if (onDisk === null) {
      drifted.push(`${rel} (missing on disk)`);
    } else if (!onDisk.equals(expectedBytes)) {
      drifted.push(`${rel} (differs from synced output)`);
    }
  }
  if (drifted.length > 0) {
    console.error(`sync-data --check FAILED (${drifted.length} drifted file(s)):\n- ${drifted.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log(`sync-data --check OK (${stagedWrites.size} staged files match disk byte-for-byte)`);
  }
} else {
  await publishFiles(root, stagedWrites, { lock: syncLock });
  console.log(`published ${stagedWrites.size} files from one verified science export`);
}
} finally {
  try {
    if (syncWorkspace) await rm(syncWorkspace, { recursive: true, force: true });
  } finally {
    syncLock?.release();
  }
}
