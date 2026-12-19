// Pure rendering functions shared by sync-data and the evidence regression tests.
import { pct2, percentage, renderStageHomes, receipt85Path } from './spec-evidence.mjs';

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
    allogeneic_hiPSC: 'Universal allogeneic hiPSC (`B2M−/− CIITA−/−`, no immune-cloaking fusion transgenes, retains engineered safety-switch fusions and separate listed edits)',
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
    const identity = arm.inherited_identity;
    if (arm.track2_v2_arm_id && (identity?.model !== 'WS7_TRACK2_V2' ||
        identity.product_id !== arm.track2_v2_arm_id ||
        identity.companion_regimen !== 'OPEN_WEIGHTS_RELEASE_V1_3')) {
      throw new Error('Missing or conflicting Open product identity');
    }
    let cellCol = cellOriginLabel[arm.cell_origin] ?? arm.cell_origin;
    if (arm.canonical_id === 'Open-C') {
      if (arm.declared_constructs?.length !== 8 ||
          identity?.inherited_edits?.join(',') !== 'HLA_A_KO,HLA_B_KO,CIITA_KO') {
        throw new Error('Open-C inherited identity mismatch');
      }
      cellCol += '. The model lists HLA-A, HLA-B and CIITA knockouts separately from its eight declared components.';
    }
    const harborsCol = arm.diploid_occupancy
      ? `${formatOccupancy(arm.diploid_occupancy)}; ${arm.safety_switch ?? 'Switch details unavailable'}`
      : `${arm.editor_chassis ?? ''}; ${arm.safety_switch ?? ''}`;
    const backups = (arm.allowed_routes ?? []).filter((r) => r !== arm.home_route);
    const routesCol = `Home \`${arm.home_route}\`${backups.length ? ` (backups: ${backups.map((r) => `\`${r}\``).join(', ')})` : ''}${arm.route_policy === 'PRE_G48_08_ALLO_3_ROUTE_R4_HELD' ? '; allogeneic `R4-Open` held pending Gate 48' : ''}`;
    const rawGateNote = arm.licence_status ?? arm.gating_condition ?? '';
    const sourceReview = 'Kyoto/CiRA reprogramming and source-line review (FTO-07) stays open pending Gate 46 written counsel review';
    const gateNote = rawGateNote
      .replace(/no Kyoto\/CiRA licence (?:required|expected)(?:,\s*Gate 46 legal review pending)?/i, `no Kyoto/CiRA HLA-C licence expected (FTO-14). ${sourceReview}`)
      .replace(/2-arm fallback excluding X-Open-v2 is tracked separately/i, `2-arm fallback excluding X-Open-v2 omits the Open-C HLA-C licence assumption (FTO-14). ${sourceReview}`);
    const oddsCol = `${formatHurdles(arm)}. ${gateNote}`;
    return `| ${[designCol, tierCol, cellCol, harborsCol, routesCol, oddsCol].map(escCell).join(' | ')} |`;
  });

  return [
    '| Design | Tier & status | Cell source & immune flags | Safe harbors & safety switch | Delivery routes | Home-route odds & gating boundary |',
    '| :-- | :-- | :-- | :-- | :-- | :-- |',
    ...rows,
    '',
    '*Table 2A. Original Open registry. Open-C is now Reference Design C. The registry lists three core designs (`Open-S`, `Open-N`, `Open-C`), regional donor-bank fallback (`Open-M`), and two conditional staged follow-ons (`Open-R` / `O-miR-Open`, `Open-Z` / `Arm-Z-Open-EP`). Compiled deterministically from `data/protocols/blueprint_spec_registry.json`.*',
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
  const historicalB1 = dB.historical_layer1_comparator;
  const historicalX = dX.historical_layer1_comparator;
  if (historicalB1?.step_id !== 'DESIGN_B1_HLAC_COMPARATOR' ||
      historicalX?.step_id !== 'DESIGN_X_GRID_CHALLENGER') {
    throw new Error('Missing historical Layer 1 comparator identities');
  }

  return [
    '| <span class="sr-only">Aspect</span> | **Design A** | **Design B** | **Design X** |',
    '| :-- | :-- | :-- | :-- |',
    `| Canonical product ID | \`${dA.product_id}\` (frozen v0.8.0 lead; \`${dA.v090_hygiene_candidate_id}\` versioned separately) | \`${dB.product_id}\` (Wave-6 B, K4/B0) | \`${dX.product_id}\` (Wave-6 X, K5/B0) |`,
    `| Layer-1 grid rank & score | Rank #${dA.layer1_grid_rank} of {{designs}} (overall \`${dA.layer1_composite_score.toFixed(4)}\`; child \`${dA.layer1_child_score.toFixed(4)}\`) | Historical B1 only (K6/B1), rank #${historicalB1.layer1_grid_rank} of {{designs}} (overall \`${historicalB1.layer1_composite_score.toFixed(4)}\`; child \`${historicalB1.layer1_child_score.toFixed(4)}\`) | Historical X only (K4/B1), rank #${historicalX.layer1_grid_rank} of {{designs}} (overall \`${historicalX.layer1_composite_score.toFixed(4)}\`; child \`${historicalX.layer1_child_score.toFixed(4)}\`) |`,
    `| ID flags & immune cloak | ${escCell(dA.hla_state)} | ${escCell(dB.hla_state)} (grid B1/B2 retain matched *HLA-C*) | ${escCell(dX.hla_state)} (grid scored X uses Design A cloak + *INS* base edit) |`,
    `| Bystander, complement & switch | *CXCL10*: reference SERPINB9–GSG-P2A–PD-L1 (compared in Stage 0 against scar-free (2A-free) SERPINB9 donors). *AAVS1*: single-layer \`iCasp9\`. Strictly drug-free (\`${percentage(dA.standalone_pct).toFixed(4)}%\` standalone; \`${percentage(dA.coated_route_leak_pp).toFixed(2)} pp\` coated-route leak) | ${escCell(dB.bystander_module)}; ${escCell(dB.safety_switch)}; paired in the four-hurdle model with the \`140 µm\` bead-free sheet comparator and active drug-free \`<= 3.5 µm\` linear zwitterionic polymer brush (\`INS-L82I\` & \`GATE-40\` pirfenidone retired) | ${escCell(dX.bystander_module)}; ${escCell(dX.safety_switch)}; scored grid adds *INS* base edit while separate Stage-0 proposal tests 20-construct *HLA-E*, \`Multi-miR(IL1R1 + FAS)\`, and ordered microwells with catalase barrier films (\`INS-L82I\` retired by \`IIP-0072\`) |`,
    `| Home & allowed routes | Home \`${dA.home_route}\` (allowed: ${dA.allowed_routes.map((r) => `\`${r}\``).join(', ')}) | Home \`${dB.home_route}\` (allowed: ${dB.allowed_routes.map((r) => `\`${r}\``).join(', ')}) | Home \`${dX.home_route}\` (allowed: ${dX.allowed_routes.map((r) => `\`${r}\``).join(', ')}) |`,
    `| Weakest test in Layer-1 model | Test {{weakestA}} | Historical B1 only, test {{weakestB}} | Historical X only, test {{weakestX}} |`,
    '',
    '*Table 2B. The three core Reference designs (Designs A, B and X). The historical scores do not apply to Wave-6 B or Wave-6 X. Figure 1 above switches across all six Reference designs.*',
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
    '| <span class="sr-only">Aspect</span> | **Design Y** *(staged Reference proposal)* | **Design D** *(staged Reference proposal)* | **Design Z · Arm Z-EnSC** *(staged Reference proposal)* |',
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

function renderDualTrackOddsTable(registry, evidence) {
  const { receipt: iip0085Receipt, receiptSha256, fixedHomePct } = evidence;
  const odds = registry.odds_snapshot;
  if (!odds?.track1 || !odds?.core_3design_baseline || !odds?.track2_v2_ws7_43_keys_2dp) {
    throw new Error('blueprint_spec_registry.json missing odds_snapshot sections');
  }
  const t1 = odds.track1;
  const c3 = odds.core_3design_baseline;
  const t2 = odds.track2_v2_ws7_43_keys_2dp;
  const lead85 = iip0085Receipt.final_three_designs.V4_Lead_A20_CLU;
  const reg85 = iip0085Receipt.eligibility_aware_five_regime_comparison.V4_Lead_A20_CLU;
  const open85Row = [
    `| **Six-design Open model comparison** (\`IIP-0085\` / \`DEC-169\`, *zero-drug*) | Open (\`φ = 0.25\` central / \`0.50\` stricter) | **${pct2(lead85.phi_0p25.modular_pct)}** (central, ~83%) / **${pct2(lead85.phi_0p50.modular_pct)}** (stricter) | ${pct2(lead85.phi_0p25.six_home_lock_pct)} / ${pct2(lead85.phi_0p50.six_home_lock_pct)} (indep. 6-home) | Flexible full 6×6 routing with whole-mask product pairs (\`WM-PW\`) **${pct2(lead85.phi_0p50.wm_pw_exact_pct)}** vs feasible fixed 6-home counterexample ${pct2(fixedHomePct)} (no global minimum claimed); 5-design without \`GY-036\`-held \`Auto-GINS-Open\`: ${pct2(reg85.regime_1_gins_withheld_gy036_active.phi_0p25_central.modular_pct)} central / ${pct2(reg85.regime_1_gins_withheld_gy036_active.modular_pct)} stricter (${pct2(reg85.regime_1_gins_withheld_gy036_active.five_home_lock_pct)} fixed); native \`CD59\` unedited (\`B = 0\`); \`+0.00 pp\` lab evidence |`,
  ];
  return [
    '| Portfolio / scenario | Track & coupling | Modular | Locked | Sensitivity / scope notes |',
    '| :-- | :-- | :-- | :-- | :-- |',
    ...open85Row,
    `| **Track 1 Staged 6-Arm Headline** *(Wave-7 benchmark)* | Reference (\`φ = 0.25\`) | **${pct2(t1.staged_6arm_modular_headline_pct)}** | ${pct2(t1.staged_6arm_locked_pct)} | Block-independent cap ceiling ${pct2(t1.staged_6arm_ceiling_pct)}; \`Gate 28-A\` \`H1\` locked at \`${percentage(t1.gate28a_h1_allo_locked_pct).toFixed(1)}%\` |`,
    `| **Track 1 Drug-Free-Pouch Simplified Primary** (\`IIP-0072\`) | Reference (\`φ = 0.25\`) | **${pct2(t1.drug_free_simplified_strict_gate28a_modular_pct)}–${pct2(t1.drug_free_simplified_arch1_modular_pct)}** | ${pct2(t1.drug_free_simplified_strict_gate28a_locked_exact_pct)}–${pct2(t1.drug_free_simplified_arch1_locked_exact_pct)} | Strict Gate 28-A to Arch-1; \`<= 3.5 µm\` linear zwitterionic pouch brush, \`INS-L82I\` & pirfenidone retired, \`Design D H2 = 0.92\` held fixed; zero chronic systemic immunosuppression (staged arms B/X/Y/D/Z retain chronic targeted Islet-SHIELD biologic & pre-transplant InvVax; Design A stays strictly drug- and SHIELD-free); post-\`Gate 28-A\` \`H1 88% -> 90%\`: ${pct2(t1.regulated_gate28a_88_to_90_modular_pct)} |`,
    `| **Core 3-Design Baseline** (\`A / B / X\`) | Reference (residual H2/H3 \`φ = ${c3.residual_phi.toFixed(2)}\` within shared hurdle ceilings, shared A/X route) | **${pct2(c3.modular_pct)}** | ${pct2(c3.locked_pct)} | Common-shock ceiling ${pct2(c3.ceiling_pct)}; strictly invariant across staged waves |`,
    `| **Design A Standalone** (frozen lead) | Reference (single arm) | **${percentage(t1.design_a_standalone_pct).toFixed(4)}%** | — | Strictly drug- and SHIELD-free; \`${percentage(t1.design_a_coated_route_leak_pp).toFixed(2)} pp\` coated-route leak |`,
    `| **Track 2 v2 Tier-1 Locked 3-Arm Core · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2EarnedCore3ArmZeroDrugModularPct)}** (core) / **${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugModularPct)}** (Gate 28-A) | ${pct2(t2.track2V2EarnedCore3ArmZeroDrugLockedPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct)}; includes \`X-Open-v2\` (requires an executed Kyoto/CiRA HLA-C licence (FTO-14), with separate FTO-07 review under \`Gate 46\`); zero pre-\`Gate 49\` editor credit |`,
    `| **Track 2 v2 Tier-1 No Open-C HLA-C licence assumption (FTO-14, 2-Arm No-X) · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugModularPct)}** | ${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct)}; \`D-Open-v2\` + \`O-Null-v2\` only, excluding the Open-C HLA-C licence assumption (FTO-14). Kyoto/CiRA reprogramming and source-line review (FTO-07) stays open under Gate 46 |`,
    `| **Track 2 v2 Tier-2 Staged 5-Arm Follow-On · Zero-Drug** | Open (\`φ = 0.50\`) | **${pct2(t2.track2V2Staged5ArmZeroDrugModularPct)}** (core) / **${pct2(t2.track2V2StagedGate28A5ArmZeroDrugModularPct)}** (shared-gate Gate 28-A) | ${pct2(t2.track2V2Staged5ArmZeroDrugLockedPct)} / ${pct2(t2.track2V2StagedGate28A5ArmZeroDrugLockedPct)} | \`φ = 0.25\`: ${pct2(t2.track2V2Staged5ArmZeroDrugPhi025ModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct)} (4-arm No-X \`φ = 0.25\`: ${pct2(t2.track2V2Staged4ArmNoXZeroDrugPhi025ModularPct)}; \`φ = 0.50\`: ${pct2(t2.track2V2Staged4ArmNoXZeroDrugModularPct)}); segregated pending \`O-miR-Open\` donor & \`Arm-Z-Open-EP\` Gate 37/47 |`,
    `| **Track 2 v2 Optional 1-Day \`0.5 mg/kg\` Thymoglobuline (3-Arm Core)** | Open (\`φ = 0.50\`, *unvalidated*) | Nominal **${pct2(t2.track2V2EarnedCore3ArmMeldAtgModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgModularPct)}** | ${pct2(t2.track2V2EarnedCore3ArmMeldAtgLockedPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgLockedPct)} | AE downside (\`φ = 0.50\`): **${pct2(t2.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct)}**; \`φ = 0.25\` nom ${pct2(t2.track2V2EarnedCore3ArmMeldAtgPhi025ModularPct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct)} vs AE downside ${pct2(t2.track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct)} / ${pct2(t2.track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct)} |`,
    `| **Track 2 v2 Optional 1-Day \`0.5 mg/kg\` Thymoglobuline (5-Arm Staged)** | Open (\`φ = 0.50\`, *unvalidated*) | Nominal **${pct2(t2.track2V2Staged5ArmMeldAtgModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgModularPct)}** | ${pct2(t2.track2V2Staged5ArmMeldAtgLockedPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgLockedPct)} | AE downside (\`φ = 0.50\`): **${pct2(t2.track2V2Staged5ArmMeldAtgAeDownsideModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct)}**; \`φ = 0.25\` nom ${pct2(t2.track2V2Staged5ArmMeldAtgPhi025ModularPct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct)} vs AE downside ${pct2(t2.track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct)} / ${pct2(t2.track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct)} |`,
    '',
    `*Table 4. The six-design Open comparison row uses \`${receipt85Path}\` (SHA-256 \`${receiptSha256}\`), Lead, central φ = 0.25 and stricter φ = 0.50. Its five-design figures exclude Auto-GINS under Regime 1 at both settings. All other rows use \`data/protocols/blueprint_spec_registry.json\` (SHA-256 \`${evidence.registrySha256}\`). The two six-design Reference rows and Design A use odds_snapshot.track1, the Core 3 row uses core_3design_baseline and the five earlier Open rows use track2_v2_ws7_43_keys_2dp (v${odds.track2_v2_ws7_version}). Labels and scope notes are editorial summaries. The zero-drug model excludes induction, peri-transplant and chronic immunosuppression, graft-directed drugs and exogenous non-insulin biologics or enzymes; it retains background insulin with an uncalibrated 90-day automated insulin delivery (AID) taper, and stress tests removing extra model credit still allow pump support. All numbers are conditional computational judgements assuming each proposed design passes Stage-0 lab, biophysical, and legal checks; they are not clinical cure probabilities.*`,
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
    return `| **${escCell(item.component_id === 'OpenFokI-Het-v2 [US-held]' ? item.label + ' [both US-held]' : item.component_id)}** | \`${escCell(item.status)}\` | ${escCell(ruleRef)} | ${escCell(item.allowed_context)} |`;
  });
  return [
    '| Component | Disposition | Governing IIP / Rule | Allowed archival or comparator context |',
    '| :-- | :-- | :-- | :-- |',
    ...rows,
    '',
    '*Table 5. Permanently retired, blocked, and US-held components compiled directly from `data/protocols/blueprint_spec_registry.json`. None earns active headline odds credit.*',
  ].join('\n');
}

export function renderSpecFromTemplate(template, registry, evidence) {
  const generators = {
    open_designs_table: () => renderOpenDesignsTable(registry),
    ref_core_table: () => renderRefCoreTable(registry),
    ref_staged_table: () => renderRefStagedTable(registry),
    dual_track_odds_table: () => renderDualTrackOddsTable(registry, evidence),
    stage_homes: () => renderStageHomes(evidence.receipt),
    gate52_checks: () => evidence.gate52,
    gins_withheld_central: () => pct2(evidence.receipt.eligibility_aware_five_regime_comparison.V4_Lead_A20_CLU.regime_1_gins_withheld_gy036_active.phi_0p25_central.modular_pct),
    retired_components_table: () => renderRetiredComponentsTable(registry),
  };
  const rendered = template.replace(/<!--gen:(\w+)-->/g, (match, id) => {
    if (!Object.hasOwn(generators, id)) {
      throw new Error(`Unknown spec-template placeholder ${match} in src/data/spec-template.md`);
    }
    return generators[id]();
  });
  const leftover = rendered.match(/<!--gen:[^>]*-->/);
  if (/\b(?:NaN|Infinity)%/.test(rendered)) throw new Error("Invalid percentage in generated specification");
  if (leftover) {
    throw new Error(`Unreplaced spec-template placeholder ${leftover[0]}`);
  }
  return rendered;
}
