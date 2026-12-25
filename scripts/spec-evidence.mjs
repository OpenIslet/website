// The release and the dated draft have different identities. Check every source
// before sync stages the diagram, text, odds and provenance for publication.
import { createHash } from 'node:crypto';

export const receipt85Path = 'data/extracted/iip0085_open80_class0_six_arm_research_frontier_v0.9.1.json';
export const receipt87Path = 'data/extracted/iip0086_0087_open_track_two_pathway_frontier_v0.9.1.json';
export const receipt81Path = 'data/extracted/iip0081_onull_innate_gate_and_h2_sensitivity_v0.9.1.json';
export const graveyardPath = 'data/graveyard/idea_graveyard_v0.5.json';

function requireThat(condition, detail) {
  if (!condition) throw new Error(`Invalid blueprint evidence: ${detail}`);
}

export function percentage(value) {
  requireThat(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100, 'expected a finite percentage in [0,100]');
  return value;
}

export const pct2 = value => `${percentage(value).toFixed(2)}%`;

// Round once from the source probability for *each* precision. Neither a
// floating-point quotient nor the six-place cross-check drives the display.
export function fixedHomeWitness(row) {
  const { exact_num_str: n, exact_den_str: d, six_home_pw_feasible_pct: reported } = row;
  requireThat([n, d].every(s => typeof s === 'string' && /^(?:0|[1-9]\d*)$/.test(s)), 'expected unsigned decimal integers');
  const num = BigInt(n), den = BigInt(d);
  requireThat(den > 0n && num <= den, 'invalid witness fraction');
  const rounded = scale => Number((num * 200n * scale + den) / (den * 2n)) / Number(scale);
  requireThat(percentage(reported) === rounded(1000000n), 'six-home decimal differs from exact witness');
  return rounded(100n);
}

export function gate52Count(receipt) {
  const t = receipt.gate52_shadow_evaluator_self_tests;
  requireThat(receipt.contribution_id === 'IIP-0081' && t?.all_passed === true &&
    Number.isSafeInteger(t.total) && t.total >= 56 && t.passed === t.total &&
    Array.isArray(t.failed_cases) && t.failed_cases.length === 0, 'Gate 52 check total or failures');
  return `${t.passed}/${t.total}`;
}

export function readSpecEvidence(registry, readBytes, latest, scenarios) {
  function load(path) {
    const bytes = readBytes(path);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    requireThat(registry.source_sha256[path] === sha256, `stale source ${path}`);
    return { sha256, data: JSON.parse(bytes.toString('utf8')) };
  }
  const { sha256: receiptSha256, data: receipt } = load(receipt85Path);
  const { data: receipt87 } = load(receipt87Path);
  const { data: gyDoc } = load(graveyardPath);
  const gy010 = gyDoc.graveyard_entries?.find((g) => g.graveyard_id === 'GRAVEYARD_010_MHC_NULL_INDIRECT_APC_BYSTANDER_BLINDSPOT');
  const gy043 = gyDoc.off_grid_molecular_dead_end_guardrails?.guardrails?.find((g) => g.graveyard_card_id === 'GY-043');
  const gate52 = gate52Count(load(receipt81Path).data);
  const draft = registry.versioning;
  const { latest_iip: iip, latest_decision: decision, last_updated: date } = draft;
  requireThat(iip === 'IIP-0093' && decision === 'DEC-176' && date === '2026-12-25' &&
    draft.baseline_schema_version === 'v0.8.0' && draft.baseline_release_date === '2026-11-01' &&
    draft.draft_revision === 'v0.8.0-iip0093' &&
    receipt.contribution_id === 'IIP-0085' && receipt.decision_id === 'DEC-169' &&
    receipt87.contribution_id === 'IIP-0087' && receipt87.decision_id === 'DEC-171' && receipt87.date_utc === '2026-12-18' &&
    receipt87.amended_by_contribution_id === 'IIP-0089' && receipt87.amended_by_decision_id === 'DEC-173' && receipt87.amended_date_utc === '2026-12-19' &&
    gy043?.amended_by_contribution_id === 'IIP-0091' && gy043?.amended_by_decision_id === 'DEC-174' && gy043?.amended_date_utc === '2026-12-21' &&
    gy010?.amended_by_contribution_id === 'IIP-0093' && gy010?.amended_by_decision_id === 'DEC-176' && gy010?.amended_date_utc === '2026-12-25' &&
    latest.version === draft.baseline_schema_version && latest.date === date &&
    latest.title.match(/\bIIP-\d+\b/)?.[0] === iip &&
    latest.changes[0].text.match(/\bDEC-\d+\b/)?.[0] === decision, 'draft identity disagrees with the changelog or receipt');
  const primary = receipt87.staged_two_pathway_computational_scenarios;
  requireThat(
    percentage(scenarios.primaryOpenPathwayZeroLifelongIsPct) === primary.primary_open_pathway_zero_lifelong_is_headline_2dp &&
    percentage(scenarios.primaryOpenPathwayZeroLifelongIsZeroBackupPct) === primary.primary_open_pathway_zero_lifelong_is_zero_backup_pct &&
    percentage(scenarios.primaryOpenPathwayZeroLifelongIsFloorAdjustedPct) === primary.primary_open_pathway_zero_lifelong_is_floor_adjusted_pct &&
    percentage(scenarios.primaryOpenPathwayExOpenGPct) === primary.primary_open_pathway_ex_open_g_2dp &&
    scenarios.primaryOpenPathwayExOpenGPct === Number(percentage(primary.primary_open_pathway_ex_open_g_pct).toFixed(2)) &&
    percentage(scenarios.zeroDrugFoundationFourDesignUnchangedIip85Pct) === receipt87.unchanged_iip0085_projections.central_phi_0p25.four_arm_16_passive_edges_2dp,
    'stale IIP-0086/0087 two-pathway scenario percentages',
  );

  const core = registry.odds_snapshot.core_3design_baseline;
  requireThat(core.residual_phi === 0 && core.residual_phi_scope === 'H2/H3_within_shared_ceilings_fixed_AX_route', 'Core-3 coupling scope');
  const lead = receipt.final_three_designs.V4_Lead_A20_CLU;
  const withheld = receipt.eligibility_aware_five_regime_comparison.V4_Lead_A20_CLU.regime_1_gins_withheld_gy036_active;
  const fixedHomePct = fixedHomeWitness(receipt.round4_audit_refinements.pairwise_constrained_six_home_counterexamples.V4_Lead_A20_CLU);
  const figures = {
    SixArmCentralModularPct: lead.phi_0p25.modular_pct,
    SixArmCentralLockedPct: lead.phi_0p25.six_home_lock_pct,
    SixArmCentralFlexWmPwPct: lead.phi_0p25.wm_pw_lower_pct,
    SixArmStrictModularPct: lead.phi_0p50.modular_pct,
    SixArmIndepSixHomeLockPct: lead.phi_0p50.six_home_lock_pct,
    SixArmFlexWmPwPct: lead.phi_0p50.wm_pw_exact_pct,
    SixArmSixHomePwCounterexamplePct: fixedHomePct,
    FiveArmGinsWithheldCentralModularPct: withheld.phi_0p25_central.modular_pct,
    FiveArmGinsWithheldModularPct: withheld.modular_pct,
    FiveArmGinsWithheldLockedPct: withheld.five_home_lock_pct,
  };
  for (const [suffix, value] of Object.entries(figures)) {
    const key = `open80Class0${suffix}`;
    requireThat(percentage(scenarios[key]) === Number(percentage(value).toFixed(2)), `stale ${key}`);
  }
  const unions = lead.phi_0p25.any_arm_by_hurdle_pct;
  requireThat(Array.isArray(unions) && unions.length === 4 &&
    unions.every((v, i) => Math.round(percentage(v)) === [96,97,94,95][i]), 'any-arm hurdle data');
  return { receipt, receiptSha256, gate52, draft, fixedHomePct, unions };
}

export function renderStageHomes(receipt) {
  const map = receipt.authoritative_stage_home_map;
  const { T5_through_W4_4route: t5, W5_5route: w5, W6_6route: w6, live_ws7_omir_r2_comparator: ws7 } = map;
  const ids = ['D-Open', 'X-Open', 'O-Null', 'O-miR-Open', 'Arm-Z-Open', 'Auto-GINS-Open'];
  requireThat(receipt.six_arms.length === 6 && [t5,w5,w6,ws7].every(s => s.length === 6) &&
    new Set(w6).size === 6 && ws7[3] === 'R2-Open' && t5[3] === 'R3P-Open' && w6[3] === 'R5-VascBed-Open', 'stage homes');
  const rows = receipt.six_arms.map((arm, i) => {
    const oldRoutes = arm.pre_clearance_routes_ws7, newRoutes = arm.post_clearance_routes_6x6;
    requireThat(arm.arm_index === i && arm.arm_id === ids[i] && arm.incumbent_4route_home === t5[i] && arm.six_home_route === w6[i] &&
      newRoutes.length === 6 && w6.every(r => newRoutes.includes(r)) &&
      [ws7[i], t5[i], w5[i], ...oldRoutes].every(r => newRoutes.includes(r)) &&
      oldRoutes.includes(ws7[i]), `inconsistent home for ${ids[i]}`);
    const backups = (routes, home) => routes.filter(r => r !== home).join(', ');
    return `| ${arm.arm_id} | ${i === 5 ? 'Excluded' : ws7[i]} | ${i === 5 ? '—' : backups(oldRoutes, ws7[i])} | ${t5[i]} | ${w5[i]} | ${w6[i]} | ${backups(newRoutes, w6[i])} |`;
  });
  return [
    '| Arm | Earlier 5-design home | Earlier 5-design alternatives | T5–W4 home | W5 home | W6 home | W6 alternatives if all pairings clear |',
    '| :-- | :-- | :-- | :-- | :-- | :-- | :-- |',
    ...rows,
    '',
    '*IIP-0085 stage home map and route lists. Alternatives are modelling assumptions only. Open-G (`Auto-GINS-Open`) remains on hold under GY-036. Open-M is outside both scenarios.*',
  ].join('\n');
}

export function validateCitationYears(spec, catalog) {
  // Check occurrences, not unique IDs. A correct link must not hide a later stale one.
  const links = [...spec.matchAll(/\[([^\]\n]+)\]\(#ref-(\d+)\)/g)];
  requireThat(links.length === (spec.match(/#ref-\d/g) ?? []).length, 'malformed reference link');
  for (const [, label, id] of links) {
    const year = label.match(/\b(?:19|20)\d{2}\b/)?.[0];
    requireThat(year && Object.hasOwn(catalog, id) && String(catalog[id]?.year) === year, `${label} / PMID ${id} missing or year mismatch`);
  }
}
