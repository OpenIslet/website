// OpenIslet /checks v1 — Typed data loader for the static /checks page (IIP-0084).
// Reads strictly from checks_v1_public_snapshot.json with zero hand-typed counts,
// zero fabricated pass rates, strict +0.00 pp odds isolation, and text-alongside-color
// status formatting (zero green clearance badges, zero traffic-light totals, zero ranks).

import rawSnapshot from './checks_v1_public_snapshot.json';

export type EvidenceType =
  | 'exact_assertion'
  | 'governance_rule'
  | 'conditional_model'
  | 'empirical_observation'
  | 'exploratory_prediction';

export type ApplicabilityState =
  | 'required_applicable'
  | 'conditional_applicable'
  | 'optional_applicable'
  | 'forbidden_out_of_scope'
  | 'inapplicable'
  | 'unknown_applicability';

export type ExecutionState =
  | 'completed'
  | 'not_run'
  | 'error'
  | 'invalid_input'
  | 'unassessable'
  | 'censored'
  | 'undefined_reference'
  | 'reported_raw_unverified'
  | 'synthetic_fixture_only';

export type FindingState =
  | 'matches_spec'
  | 'contradicts_spec'
  | 'warning'
  | 'hold'
  | 'adverse_concern'
  | 'inside_bound'
  | 'outside_bound'
  | 'unresolved'
  | 'failed_benchmark'
  | 'no_measurable_outcome'
  | 'no_verdict_refused';

export type FreshnessState =
  | 'current'
  | 'stale_input_changed'
  | 'stale_threshold_changed'
  | 'stale_assessment_changed'
  | 'stale_reference_changed'
  | 'stale_rights_changed'
  | 'superseded';

export type AuthorityState =
  | 'non_authorizing_record'
  | 'shadow_diagnostic_only'
  | 'requires_independent_iip_review'
  | 'requires_legal_counsel_gate46'
  | 'requires_stage0_wetlab'
  | 'disposition_locked';

export interface ClaimState {
  applicability: ApplicabilityState;
  execution: ExecutionState;
  finding: FindingState;
  freshness: FreshnessState;
  authority: AuthorityState;
}

export interface ClaimDisplayCard {
  claim_id: string;
  primary_section: string;
  is_refusal_boundary_probe: boolean;
  evidence_type: EvidenceType;
  subject_type: string;
  subject_id: string;
  subject_product_id: string | null;
  subject_product_revision: string | null;
  subject_gate_id: string | null;
  subject_route_id: string | null;
  linked_canonical_arms: string[];
  claim_statement: string;
  display_prose: string;
  context_scope: string;
  context_horizon: string;
  as_of_date: string;
  public_source_locators: string[];
  state: ClaimState;
  open_adverse_count: number;
  open_adverse_finding_ids: string[];
  owning_source: string;
  decision_it_may_change: string;
  named_reviewer: string;
  exclusions: string[];
  run_key: string;
  assessment_key: string;
  live_odds_delta_pp: number;
  odds_mutation_permitted: boolean;
}

export interface UnresolvedSubgroup {
  subgroup_id: string;
  title: string;
  count: number;
  claim_ids: string[];
  claims: ClaimDisplayCard[];
}

export interface OriginalMissEntry {
  case_id: string;
  programme_name: string;
  linked_cohort_id: string;
  miss_id: string;
  miss_category: string;
  description: string;
  source_locator: string;
  retained_permanently: boolean;
}

export interface RetrospectiveCaseCard {
  case_id: string;
  claim_id: string;
  programme_name: string;
  display_name: string;
  linked_cohort_id: string;
  case_role: string;
  eligibility_status: string;
  quantitative_replay_eligible: boolean;
  independent_win_permitted: boolean;
  adjudication_classifications: string[];
  primary_adjudication_classification: string;
  original_misses_count: number;
  original_miss_ids: string[];
  claim_card: ClaimDisplayCard;
}

export interface Bpr15CurveEntry {
  curve_id: string;
  t50_min: number;
  t90_min: number;
  nadir_mM: number;
  passes_nadir_screen: boolean;
}

export interface AnalyticLimitEntry {
  case_id: string;
  analytic_t50_min: number;
  fvm_nz48_t50_min: number;
  abs_error_min: number;
  within_analytic_tol: boolean;
}

export interface Stage5ThresholdContract {
  contract_version: string;
  t50_screen_max_min: number;
  dec134_t50_max_min: number;
  dec134_mean_transit_max_min: number;
  dec134_t90_max_min: number;
  bpr15_glucose_nadir_min_mM: number;
  analytic_tol_min: number;
  solver_agreement_tol_min: number;
  dt_finest_tol_min: number;
  conservation_tol: number;
  holdup_identity_tol_min: number;
  bpr15_nadir_agreement_tol_mM: number;
  buckingham_fvm_tol_min: number;
  buckingham_spectral_tol_min: number;
  time_scale_fvm_tol_min: number;
  time_scale_spectral_tol_min: number;
}

export interface DesignArmSummary {
  canonical_id: string;
  track: string;
  tier: string;
  tier_label: string;
  stage_label: string;
  product_id: string;
  track2_v2_arm_id: string | null;
  track2_v2_arm_id_is_null: boolean | null;
  archival_non_interchangeable_product_id: string | null;
  v090_hygiene_candidate_id: string | null;
  home_route: string;
  allowed_routes: string[];
  route_policy: string | null;
  licence_status: string | null;
  gating_condition: string | null;
  gate_counts_27: {
    required_base: number;
    route_conditional_only: number;
    optional_module_only: number;
    route_conditional_and_optional_module: number;
    v090_candidate_extra_only: number;
    forbidden: number;
    unclassified_in_arm_record: number;
  };
}

export interface CoherenceSurfaceView {
  release_generation: string;
  registry_sha256: string;
  projection_sha256: string;
  odds_snapshot_sha256: string;
  live_odds_delta_pp: number;
  release_authorizing: boolean;
  studies: number;
  ceg_studies: number;
  counts: Record<string, number>;
  exclusions: string[];
}

export interface ChecksV1PublicSnapshot {
  schema_version: string;
  claim_schema_version: string;
  public_export_schema_version: string;
  package_id: string;
  package_slug: string;
  iip_number_status: string;
  authority_scope: string;
  release_generation: string;
  registry_sha256: string;
  registry_versioning: {
    baseline_release_date: string;
    baseline_schema_version: string;
    draft_revision: string;
    last_updated: string;
    latest_decision: string;
    latest_iip: string;
  };
  public_bundle_latest_decision: string;
  live_odds_delta_pp: number;
  odds_mutation_permitted: boolean;
  release_authorizing: boolean;
  gpu_spend_usd: number;
  epistemic_notice: string;
  ui_policy_invariants: {
    green_clearance_badges_permitted: boolean;
    traffic_light_totals_permitted: boolean;
    rankings_or_leaderboards_permitted: boolean;
    percent_complete_bars_permitted: boolean;
    color_only_status_permitted: boolean;
    adverse_first_ordering_required: boolean;
    text_alongside_color_required: boolean;
    replay_banner_required: string;
  };
  upstream_freshness_and_pins: {
    public_reproducible_stage1_payload_sha256: string;
    stage1_public_source_files_verified: number;
    stage1_live_fasta_files_verified: number;
    stage1_live_source_drift_count: number;
    registry_disk_sha256: string;
    registry_source_pins_verified: number;
    stage4_public_projection_sha256: string;
    stage4_public_claims_sha256: string;
    stage5_portable_sha256: string;
    stage5_live_scripts_verified: number;
    stage6_public_portable_payload_sha256: string;
  };
  odds_isolation_receipt: {
    source_path: string;
    odds_snapshot_sha256_before: string;
    odds_snapshot_sha256_after: string;
    odds_unchanged: boolean;
    live_odds_delta_pp: number;
    release_authorizing: boolean;
  };
  study_denominators: {
    ring1_raw_studies: number;
    ring1_non_superseded_studies: number;
    ring1_active_deduplicated: number;
    ring1_active_empirical: number;
    ring1_strict_peer_reviewed_empirical: number;
    ring1_excluding_flagged_non_empirical_active: number;
    ring1_excluding_flagged_non_empirical_strict_peer_reviewed: number;
    non_empirical_scope_limit_reconciliation: {
      flagged_study_ids: string[];
      flagged_count: number;
      source_reported_active_empirical_label: number;
      source_reported_strict_peer_reviewed_empirical_label: number;
      excluding_flagged_non_empirical_active_count: number;
      excluding_flagged_non_empirical_strict_peer_reviewed_count: number;
      conditional_on_other_exclusions: boolean;
      proves_all_remaining_papers_empirical: boolean;
      reconciliation_note: string;
    };
    ceg_studies: number;
    ceg_empirical_primary_studies: number;
    ceg_non_empirical_or_duplicate_records: number;
    ring1_strictly_separate_from_ceg: boolean;
    non_conflation_rule: string;
  };
  design_catalog_summary: {
    total_arms: number;
    open_family_count: number;
    reference_family_count: number;
    registry_open_core_public_families_count: number;
    registry_open_staged_followons_count: number;
    registry_reference_core_count: number;
    registry_reference_staged_count: number;
    open_family: DesignArmSummary[];
    reference_family: DesignArmSummary[];
    non_interchangeable_identity_boundaries: Array<Record<string, unknown>>;
  };
  claim_summary_counts: {
    total_claims: number;
    stage4_claims: number;
    stage5_claims: number;
    stage6_claims: number;
    by_evidence_type: Record<string, number>;
    by_finding: Record<string, number>;
    by_execution: Record<string, number>;
    all_strict_draft202012_valid: boolean;
    all_publication_permitted: boolean;
    rule_c3_leaks_detected: number;
    duplicate_claim_ids_detected: number;
  };
  section_reconciliation: {
    total_unified_claims: number;
    primary_section_counts: Record<string, number>;
    primary_section_sum_equals_total: boolean;
    projection_open_concerns_total: number;
    projection_open_concerns_breakdown: {
      live_adverse_findings: number;
      refusal_boundary_probe_adverse_findings: number;
      sum_matches_projection_open_concerns: boolean;
    };
    projection_what_is_still_unresolved_total: number;
    matches_spec_exact_claims_count: number;
  };
  display_sections: {
    unresolved_live_concerns: {
      section_title: string;
      section_summary: string;
      stage1_tracked_open_holds_total: number;
      claims_count: number;
      subgroups: UnresolvedSubgroup[];
      claims: ClaimDisplayCard[];
    };
    missing_applicable_evidence_and_withheld: {
      section_title: string;
      section_summary: string;
      arm_gate_matrix_total_pairs: number;
      forbidden_arm_gate_pairs: {
        count: number;
        denominator: number;
        share_pct: number;
        applicability_state: string;
        explanation: string;
      };
      unlisted_arm_gate_pairs: {
        count: number;
        denominator: number;
        classification: string;
        by_gate: Record<string, string[]>;
        explanation: string;
      };
      arm_gate_exclusive_partition_324: Record<string, number>;
      fasta_registry_pins: {
        pinned_in_blueprint_spec_registry_count: number;
        tracked_fasta_count: number;
        all_fastas_in_manifest_with_matching_sha256: boolean;
        mapping_state_counts: Record<string, number>;
        explanation: string;
      };
      withheld_cellgemma_column: {
        withheld: boolean;
        linked_claim_id: string;
        linked_guardrail_id: string;
        model_id: string;
        track1_status: string;
        track2_status: string;
        step0_cap_hits: number;
        step0_total_runs: number;
        disposition: string;
      };
      archived_unverified_gpu_runs: {
        linked_claim_id: string;
        source_doc: string;
        prediction_engine_ids: string[];
        public_verifier_path: string;
        public_verifier_passes_ws5a_none: boolean;
        raw_run_verified_here: boolean;
        execution_state: string;
        reported_md_scope: string;
        explanation: string;
      };
      rule_c3_excluded_noncommercial_policy: {
        policy_id: string;
        public_rows_emitted: number;
        public_counts_emitted: number;
        private_hashes_emitted: number;
        derived_statuses_emitted: number;
        excluded_categories: string[];
        text_lint_clean: boolean;
      };
    };
    where_models_still_miss_and_retrospective_cases: {
      section_title: string;
      replay_banner: string;
      eligible_quantitative_replays: number;
      pooled_hit_rate_permitted: boolean;
      pooled_hit_rate_value: number | null;
      distinct_cohorts_represented: number;
      distinct_cohort_ids: string[];
      in_sample_regression_only_count: number;
      ineligible_count: number;
      overlapping_cohort_linked_count: number;
      original_misses_logged: number;
      abstentions_silently_dropped: number;
      retrospective_cases: RetrospectiveCaseCard[];
      original_misses: OriginalMissEntry[];
      transport_model_limitations_and_counterexample: {
        bpr15_equal_half_time_counterexample: {
          shared_t50_min: number;
          nadir_threshold_mM: number;
          max_nadir_diff_at_dt0p25_mM: number;
          curves: Bpr15CurveEntry[];
          takeaway: string;
        };
        piecewise_zc_default_discontinuity_at_170um: {
          h_169p9_um_t50_min: number;
          h_170p0_um_t50_min: number;
          jump_min: number;
          note: string;
        };
        hardcoded_240_step_cap_triggered_at_dt_0p5s: boolean;
        stops_at_t50_omits_t90_and_tail: boolean;
      };
      prospective_lane: {
        schema_version: string;
        registration_gate_status: string;
        registered_predictions: unknown[];
        registered_predictions_count: number;
        pre_outcome_lock_required: boolean;
        independent_timestamp_rfc3161_required: boolean;
        rfc3161_standard_reference: string;
        named_company_failure_leaderboard_prohibited: boolean;
        named_programmes_restricted_to_retrospective_notes_only: boolean;
        abandoned_predictions_must_be_preserved: boolean;
        amendments_and_all_dispositions_must_be_published: boolean;
        entry_criteria_for_first_registration: string;
        required_precommitment_fields_count: number;
        live_odds_delta_pp: number;
        release_authorizing: boolean;
      };
    };
    exact_matches_and_verified_transport: {
      section_title: string;
      epistemic_scope_note: string;
      synthetic_model_evidence: boolean;
      new_coupled_multiphysics_rewrite_deferred: boolean;
      transport_failure_disclosure: {
        claim_id: string;
        finding: string;
        verification_status?: string;
        current_numerical_checks_passed?: boolean;
        failed_verification_checks: string[];
        open_adverse_finding_ids?: string[];
        open_prior_adverse_findings?: Array<{
          finding_id: string;
          finding: string;
          origin_run_key: string;
          origin_assessment_key: string;
          status: string;
          display_note: string;
        }>;
        summary: string;
        claim_statement: string;
        anchor: string;
        primary_section: string;
      } | null;
      claims: ClaimDisplayCard[];
      transport_verification_summary: {
        claim_id: string;
        synthetic_model_evidence: boolean;
        threshold_contract: Stage5ThresholdContract;
        all_verification_checks_passed: boolean;
        verification_status: string;
        failed_verification_checks: string[];
        open_prior_adverse_findings: Array<{
          finding_id: string;
          finding: string;
          origin_run_key: string;
          origin_assessment_key: string;
          status: string;
          display_note: string;
        }>;
        transport_failure_disclosure: {
          claim_id: string;
          finding: string;
          verification_status?: string;
          current_numerical_checks_passed?: boolean;
          failed_verification_checks: string[];
          open_adverse_finding_ids?: string[];
          open_prior_adverse_findings?: Array<{
            finding_id: string;
            finding: string;
            origin_run_key: string;
            origin_assessment_key: string;
            status: string;
            display_note: string;
          }>;
          summary: string;
          claim_statement: string;
          anchor: string;
          primary_section: string;
        } | null;
        max_uniform_spectral_diff_min: number;
        max_uniform_bdf2_diff_min: number;
        analytic_fourier_limits_verified_count: number;
        analytic_limits: AnalyticLimitEntry[];
        reaction_limited_fast_diffusion_asymptote: {
          exact_asymptote_t50_min: number;
          fvm_t50_min: number;
          abs_error_min: number;
          within_analytic_tol: boolean;
        };
        asymmetric_3d_bilayer_spectral_and_bdf2_crosscheck: {
          openislet_fvm_t50_min: number;
          independent_3d_spectral_t50_min: number;
          independent_3d_bdf2_t50_min: number;
          independent_3d_spectral_t90_min: number;
          independent_3d_bdf2_t90_min: number;
          t50_abs_diff_min: number;
          bdf2_t50_abs_diff_min: number;
          within_solver_tol: boolean;
          ss_rel_mass_balance_error: number;
        };
        mesh_and_bdf2_convergence: {
          case: string;
          spatial_t50_spread_min: number;
          spatial_t90_spread_min: number;
          all_conservation_bounds_passed: boolean;
          max_independent_bdf2_cum_rel_mbe: number;
        };
        valid_domain_crosschecks_count: number;
      };
    };
    refusal_boundary_demonstrations: {
      section_title: string;
      section_summary: string;
      is_live_repository_discrepancy: boolean;
      claims_count: number;
      claims: ClaimDisplayCard[];
    };
  };
  projection: {
    schema_version: string;
    release_generation: string;
    registry_sha256: string;
    live_odds_delta_pp: number;
    required_applicable_denominator: number;
    unknown_applicability_count: number;
    coverage_display: string;
    coverage_counts: {
      current: number;
      missing: number;
      stale: number;
      invalid: number;
      unassessable: number;
      open_concerns: number;
    };
    coverage_reasons: Record<string, Record<string, number>>;
    what_is_still_unresolved: unknown[];
    public_rows: unknown[];
    projection_sha256: string;
  };
  cross_surface_coherence: {
    canonical_surface_view: CoherenceSurfaceView;
    bundle_validation: {
      publication_accepted: boolean;
      active_generation: string;
      retained_previous_coherent_view: boolean;
      reasons: string[];
    };
  };
  claim_records: Array<Record<string, unknown>>;
  content_integrity_sha256: string;
  portable_payload_sha256: string;
}

// Pure-TS synchronous SHA-256 + IEEE-754 canonicalizer (zero Node-only imports;
// matches Python checks_schema_v1.cross_runtime_canonical_sha256 bit-for-bit).
const _F64_BUF = new ArrayBuffer(8);
const _F64_VIEW = new DataView(_F64_BUF);
const _SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8EncodeBytes(text: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    let cp = text.charCodeAt(i);
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp < 0x800) {
      out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp >= 0xd800 && cp <= 0xdbff) {
      if (i + 1 < text.length) {
        const lo = text.charCodeAt(i + 1);
        if (lo >= 0xdc00 && lo <= 0xdfff) {
          cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
          i += 1;
          out.push(
            0xf0 | (cp >> 18),
            0x80 | ((cp >> 12) & 0x3f),
            0x80 | ((cp >> 6) & 0x3f),
            0x80 | (cp & 0x3f),
          );
          continue;
        }
      }
      out.push(0xef, 0xbf, 0xbd);
    } else if (cp >= 0xdc00 && cp <= 0xdfff) {
      out.push(0xef, 0xbf, 0xbd);
    } else {
      out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    }
  }
  return new Uint8Array(out);
}

function sha256HexUtf8(text: string): string {
  const bytes = utf8EncodeBytes(text);
  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000);
  const bitLenLo = (bytes.length * 8) >>> 0;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = dv.getUint32(off + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + _SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((x) => x.toString(16).padStart(8, '0')).join('');
}

function compareCodePoints(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const ca = a.codePointAt(i) ?? 0;
    const cb = b.codePointAt(j) ?? 0;
    if (ca !== cb) return ca < cb ? -1 : 1;
    i += ca > 0xffff ? 2 : 1;
    j += cb > 0xffff ? 2 : 1;
  }
  return a.length - b.length;
}

function crossRuntimeCanonicalJson(val: unknown): string {
  if (val === null) return 'null';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) {
      throw new Error('Non-finite number disallowed in /checks snapshot');
    }
    const norm = Object.is(val, -0) ? 0 : val;
    _F64_VIEW.setFloat64(0, norm, false);
    const hi = _F64_VIEW.getUint32(0, false).toString(16).padStart(8, '0');
    const lo = _F64_VIEW.getUint32(4, false).toString(16).padStart(8, '0');
    return `F:${hi}${lo}`;
  }
  if (Array.isArray(val)) {
    return '[' + val.map((x) => crossRuntimeCanonicalJson(x)).join(',') + ']';
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const keys = Object.keys(obj).sort(compareCodePoints);
    return '{' + keys.map((k) => `${JSON.stringify(k)}:${crossRuntimeCanonicalJson(obj[k])}`).join(',') + '}';
  }
  throw new Error(`Unsupported value type in /checks snapshot: ${typeof val}`);
}

export function computeSnapshotContentIntegritySha256(snap: ChecksV1PublicSnapshot): string {
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snap as unknown as Record<string, unknown>)) {
    if (k !== 'content_integrity_sha256' && k !== 'portable_payload_sha256') {
      stripped[k] = v;
    }
  }
  return sha256HexUtf8(crossRuntimeCanonicalJson(stripped));
}

export function computeSnapshotPortablePayloadSha256(snap: ChecksV1PublicSnapshot): string {
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snap as unknown as Record<string, unknown>)) {
    if (k !== 'portable_payload_sha256') {
      stripped[k] = v;
    }
  }
  return sha256HexUtf8(crossRuntimeCanonicalJson(stripped));
}

export function validateChecksSnapshotInvariants(snap: ChecksV1PublicSnapshot): void {
  if (typeof snap.portable_payload_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(snap.portable_payload_sha256)) {
    throw new Error('Checks v1 integrity violation: missing valid 64-hex portable_payload_sha256.');
  }
  if (typeof snap.content_integrity_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(snap.content_integrity_sha256)) {
    throw new Error('Checks v1 integrity violation: missing valid 64-hex content_integrity_sha256.');
  }
  const recomputedIntegrity = computeSnapshotContentIntegritySha256(snap);
  if (snap.content_integrity_sha256 !== recomputedIntegrity) {
    throw new Error(
      `Checks v1 integrity violation: snapshot content tampered (recorded ${snap.content_integrity_sha256.slice(0, 16)} != recomputed ${recomputedIntegrity.slice(0, 16)}).`,
    );
  }
  const recomputedPortable = computeSnapshotPortablePayloadSha256(snap);
  if (snap.portable_payload_sha256 !== recomputedPortable) {
    throw new Error(
      `Checks v1 integrity violation: portable_payload_sha256 mismatch (recorded ${snap.portable_payload_sha256.slice(0, 16)} != recomputed ${recomputedPortable.slice(0, 16)}).`,
    );
  }
  if (snap.live_odds_delta_pp !== 0 || snap.odds_mutation_permitted !== false) {
    throw new Error('Checks v1 invariant violation: live_odds_delta_pp must be +0.00 pp and immutable.');
  }
  if (snap.release_authorizing !== false) {
    throw new Error('Checks v1 invariant violation: release_authorizing must be false.');
  }
  if (snap.gpu_spend_usd !== 0) {
    throw new Error('Checks v1 invariant violation: gpu_spend_usd must be 0.0.');
  }
  if (snap.projection.live_odds_delta_pp !== 0) {
    throw new Error('Checks v1 invariant violation: projection.live_odds_delta_pp must be 0.');
  }
  const receipt = snap.odds_isolation_receipt;
  if (
    !receipt.odds_unchanged ||
    receipt.odds_snapshot_sha256_before !== receipt.odds_snapshot_sha256_after ||
    receipt.live_odds_delta_pp !== 0 ||
    receipt.release_authorizing !== false
  ) {
    throw new Error('Checks v1 invariant violation: live odds_snapshot isolation receipt invalid.');
  }
  if (snap.study_denominators.ring1_raw_studies === snap.study_denominators.ceg_studies) {
    throw new Error('Checks v1 invariant violation: Ring-1 study count conflated with CEG total.');
  }
  const ui = snap.ui_policy_invariants;
  if (
    ui.green_clearance_badges_permitted ||
    ui.traffic_light_totals_permitted ||
    ui.rankings_or_leaderboards_permitted ||
    ui.percent_complete_bars_permitted ||
    ui.color_only_status_permitted
  ) {
    throw new Error('Checks v1 UI policy invariant violation: forbidden UI pattern enabled.');
  }
  const c3 = snap.display_sections.missing_applicable_evidence_and_withheld.rule_c3_excluded_noncommercial_policy;
  if (
    c3.public_rows_emitted !== 0 ||
    c3.public_counts_emitted !== 0 ||
    c3.private_hashes_emitted !== 0 ||
    c3.derived_statuses_emitted !== 0 ||
    !c3.text_lint_clean ||
    snap.claim_summary_counts.rule_c3_leaks_detected !== 0 ||
    snap.claim_summary_counts.duplicate_claim_ids_detected !== 0
  ) {
    throw new Error('Checks v1 invariant violation: Rule C3 quarantine or uniqueness invariant broken.');
  }
  if (snap.display_sections.refusal_boundary_demonstrations.is_live_repository_discrepancy !== false) {
    throw new Error('Checks v1 invariant violation: refusal-boundary probes must not be marked as live discrepancies.');
  }
  const retro = snap.display_sections.where_models_still_miss_and_retrospective_cases;
  // ASTRA-R04-02: Recompute retrospective summary tallies directly from retrospective_cases.
  const retroCases = retro.retrospective_cases;
  if (!Array.isArray(retroCases) || retroCases.length === 0) {
    throw new Error('Checks v1 invariant violation: retrospective_cases must be non-empty.');
  }
  const seenRetroCaseIds = new Set<string>();
  let recompEligible = 0;
  let recompInSample = 0;
  let recompIneligible = 0;
  let recompOverlapping = 0;
  let recompMisses = 0;
  const recompCohortSet = new Set<string>();
  for (const rc of retroCases) {
    if (typeof rc.case_id !== 'string' || !rc.case_id || seenRetroCaseIds.has(rc.case_id)) {
      throw new Error(`Checks v1 invariant violation: missing or duplicate retrospective case_id ${String(rc.case_id)}.`);
    }
    seenRetroCaseIds.add(rc.case_id);
    const isElig = rc.quantitative_replay_eligible === true && rc.independent_win_permitted === true;
    if (isElig) {
      recompEligible += 1;
    } else if (rc.eligibility_status === 'in_sample_or_exposed_regression_only') {
      recompInSample += 1;
    } else {
      recompIneligible += 1;
    }
    if (
      Array.isArray(rc.adjudication_classifications) &&
      rc.adjudication_classifications.includes('LINKED_OVERLAPPING_COHORT_OR_LONGITUDINAL_REPORT')
    ) {
      recompOverlapping += 1;
    }
    if (
      !Number.isInteger(rc.original_misses_count) ||
      rc.original_misses_count < 0 ||
      !Array.isArray(rc.original_miss_ids) ||
      rc.original_miss_ids.length !== rc.original_misses_count
    ) {
      throw new Error(`Checks v1 invariant violation: invalid original_misses_count on ${rc.case_id}.`);
    }
    recompMisses += rc.original_misses_count;
    recompCohortSet.add(rc.linked_cohort_id);
  }
  const recompCohortsSorted = Array.from(recompCohortSet).sort();
  const retroCohortsSorted = Array.isArray(retro.distinct_cohort_ids)
    ? [...retro.distinct_cohort_ids].sort()
    : [];
  if (
    !Number.isInteger(retro.eligible_quantitative_replays) ||
    !Number.isInteger(retro.in_sample_regression_only_count) ||
    !Number.isInteger(retro.ineligible_count) ||
    !Number.isInteger(retro.overlapping_cohort_linked_count) ||
    !Number.isInteger(retro.distinct_cohorts_represented) ||
    !Number.isInteger(retro.original_misses_logged) ||
    !Number.isInteger(retro.abstentions_silently_dropped) ||
    retro.eligible_quantitative_replays !== recompEligible ||
    retro.in_sample_regression_only_count !== recompInSample ||
    retro.ineligible_count !== recompIneligible ||
    retro.eligible_quantitative_replays + retro.in_sample_regression_only_count + retro.ineligible_count !==
      retroCases.length ||
    retro.overlapping_cohort_linked_count !== recompOverlapping ||
    retro.distinct_cohorts_represented !== recompCohortsSorted.length ||
    retroCohortsSorted.length !== recompCohortsSorted.length ||
    retroCohortsSorted.some((cid, idx) => cid !== recompCohortsSorted[idx]) ||
    retro.original_misses_logged !== recompMisses ||
    !Array.isArray(retro.original_misses) ||
    retro.original_misses.length !== recompMisses ||
    retro.abstentions_silently_dropped !== 0
  ) {
    throw new Error(
      'Checks v1 invariant violation: retrospective summary tallies disagree with worked retrospective_cases.',
    );
  }
  if (retro.eligible_quantitative_replays === 0 && retro.replay_banner !== 'No eligible quantitative replay yet') {
    throw new Error('Checks v1 invariant violation: mandatory zero-replay banner missing.');
  }
  if (retro.pooled_hit_rate_permitted || retro.pooled_hit_rate_value !== null) {
    throw new Error('Checks v1 invariant violation: pooled hit rate is prohibited with 0 eligible replays.');
  }
  if (retro.prospective_lane.live_odds_delta_pp !== 0 || retro.prospective_lane.release_authorizing !== false) {
    throw new Error('Checks v1 invariant violation: prospective_lane odds/release safety invariant broken.');
  }
  // ASTRA-R04-01 & ASTRA-R05-01: Verify exported BPR-15 counterexample & 170um discontinuity against contract
  const bpr15 = retro.transport_model_limitations_and_counterexample.bpr15_equal_half_time_counterexample;
  if (
    !Number.isFinite(bpr15.shared_t50_min) ||
    !Number.isFinite(bpr15.nadir_threshold_mM) ||
    bpr15.nadir_threshold_mM <= 0 ||
    !Array.isArray(bpr15.curves) ||
    bpr15.curves.length !== 3 ||
    bpr15.curves.some(
      (c) =>
        !Number.isFinite(c.t50_min) ||
        !Number.isFinite(c.t90_min) ||
        !Number.isFinite(c.nadir_mM) ||
        Math.abs(c.t50_min - bpr15.shared_t50_min) > 1e-5 ||
        c.passes_nadir_screen !== (c.nadir_mM >= bpr15.nadir_threshold_mM),
    )
  ) {
    throw new Error('Checks v1 invariant violation: BPR-15 counterexample operands contradict shared t50 or nadir threshold.');
  }
  const zcDisc = retro.transport_model_limitations_and_counterexample.piecewise_zc_default_discontinuity_at_170um;
  if (
    !Number.isFinite(zcDisc.h_169p9_um_t50_min) ||
    !Number.isFinite(zcDisc.h_170p0_um_t50_min) ||
    !Number.isFinite(zcDisc.jump_min) ||
    Math.abs(zcDisc.h_170p0_um_t50_min - zcDisc.h_169p9_um_t50_min - zcDisc.jump_min) > 1.5e-4
  ) {
    throw new Error('Checks v1 invariant violation: 170um discontinuity jump_min disagrees with primary operands.');
  }
  if (
    !snap.section_reconciliation.primary_section_sum_equals_total ||
    !snap.section_reconciliation.projection_open_concerns_breakdown.sum_matches_projection_open_concerns
  ) {
    throw new Error('Checks v1 invariant violation: section_reconciliation totals do not reconcile.');
  }
  const canon = snap.cross_surface_coherence.canonical_surface_view;
  if (
    canon.release_generation !== snap.release_generation ||
    canon.registry_sha256 !== snap.registry_sha256 ||
    canon.projection_sha256 !== snap.projection.projection_sha256 ||
    canon.odds_snapshot_sha256 !== receipt.odds_snapshot_sha256_after ||
    canon.live_odds_delta_pp !== 0 ||
    canon.release_authorizing !== false ||
    canon.studies === canon.ceg_studies
  ) {
    throw new Error('Checks v1 invariant violation: canonical_surface_view disagrees with snapshot header/projection.');
  }
  if (!snap.cross_surface_coherence.bundle_validation.publication_accepted) {
    throw new Error('Checks v1 invariant violation: snapshot failed export bundle validation.');
  }
  if (snap.claim_records.length !== snap.projection.public_rows.length) {
    throw new Error('Checks v1 invariant violation: claim_records and projection.public_rows length mismatch.');
  }
  const recById = new Map<string, Record<string, unknown>>();
  for (const rec of snap.claim_records) {
    if (rec.live_odds_delta_pp !== 0 || rec.odds_mutation_permitted !== false) {
      throw new Error(`Checks v1 invariant violation in claim ${String(rec.claim_id)}: odds mutation forbidden.`);
    }
    const rState = rec.state as Record<string, unknown>;
    const rEp = rec.evidence_payload as Record<string, unknown>;
    const rInp = rec.inputs as Record<string, unknown>;
    const rCfg = (rInp?.configuration ?? {}) as Record<string, unknown>;
    if (rState?.freshness === 'current' && rEp?.assessed_run_key !== rec.run_key) {
      throw new Error(
        `Checks v1 invariant violation in claim ${String(rec.claim_id)}: evidence_payload.assessed_run_key does not match run_key.`,
      );
    }
    if (
      rec.claim_id === 'CLM-S4-EXACT-REG-PINS-001' &&
      rState?.finding === 'matches_spec' &&
      (rCfg.compare_manifest !== true || rCfg.compare_disk !== true)
    ) {
      throw new Error(
        'Checks v1 invariant violation: CLM-S4-EXACT-REG-PINS-001 cannot claim matches_spec when compare_manifest or compare_disk is disabled.',
      );
    }
    recById.set(String(rec.claim_id), rec);
  }
  const ds = snap.display_sections;
  // ASTRA-R03-06: Reconcile Stage 5 transport verification summary & heading against canonical claim_record!
  const tv = ds.exact_matches_and_verified_transport.transport_verification_summary;
  const s5Rec = recById.get(tv.claim_id);
  if (!s5Rec) {
    throw new Error(`Checks v1 invariant violation: missing Stage 5 transport claim ${tv.claim_id}.`);
  }
  const s5Ep = s5Rec.evidence_payload as Record<string, unknown>;
  const s5State = (s5Rec.state ?? {}) as Record<string, unknown>;
  const s5Aspec = (s5Rec.assessment_spec ?? {}) as Record<string, unknown>;
  const s5Tspec = (s5Aspec.threshold_spec ?? {}) as Record<string, unknown>;
  const s5Bspec = (s5Ep?.bound_spec ?? {}) as Record<string, unknown>;
  const s5DecB = (s5Bspec.dec134_full_washout_bounds_min ?? {}) as Record<string, unknown>;
  const s5Vc = (s5Ep?.verification_checks ?? {}) as Record<string, unknown>;
  const s5Cq = (s5Ep?.computed_quantities ?? {}) as Record<string, unknown>;
  // ASTRA-R05-01: Enforce single versioned threshold contract across summary, threshold_spec, and bound_spec!
  const tc = (tv.threshold_contract ?? {}) as unknown as Record<string, unknown>;
  const reqTcKeys = [
    't50_screen_max_min',
    'dec134_t50_max_min',
    'dec134_mean_transit_max_min',
    'dec134_t90_max_min',
    'bpr15_glucose_nadir_min_mM',
    'analytic_tol_min',
    'solver_agreement_tol_min',
    'dt_finest_tol_min',
    'conservation_tol',
    'holdup_identity_tol_min',
    'bpr15_nadir_agreement_tol_mM',
    'buckingham_fvm_tol_min',
    'buckingham_spectral_tol_min',
    'time_scale_fvm_tol_min',
    'time_scale_spectral_tol_min',
  ];
  if (
    tc.contract_version !== 'stage5-thresholds-v1' ||
    s5Tspec.contract_version !== 'stage5-thresholds-v1' ||
    s5Bspec.contract_version !== 'stage5-thresholds-v1'
  ) {
    throw new Error('Checks v1 invariant violation: Stage 5 threshold_contract version missing or mismatched.');
  }
  for (const k of reqTcKeys) {
    const tvVal = tc[k];
    const tsVal = s5Tspec[k];
    const bsVal =
      k === 'bpr15_glucose_nadir_min_mM'
        ? s5Bspec.bpr15_exercise_nadir_min_mM
        : k === 'dec134_t50_max_min'
          ? s5DecB.t50_max
          : k === 'dec134_mean_transit_max_min'
            ? s5DecB.mean_transit_max
            : k === 'dec134_t90_max_min'
              ? s5DecB.t90_max
              : s5Bspec[k];
    if (
      typeof tvVal !== 'number' ||
      typeof tsVal !== 'number' ||
      typeof bsVal !== 'number' ||
      !Number.isFinite(tvVal) ||
      !Number.isFinite(tsVal) ||
      !Number.isFinite(bsVal) ||
      tvVal <= 0 ||
      Math.abs(tvVal - tsVal) > 1e-12 ||
      Math.abs(tvVal - bsVal) > 1e-12
    ) {
      throw new Error(`Checks v1 invariant violation: Stage 5 threshold contract conflict on ${k}.`);
    }
  }
  const analyticTol = Number(tc.analytic_tol_min);
  const solverTol = Number(tc.solver_agreement_tol_min);
  const consTol = Number(tc.conservation_tol);
  const nadirMin = Number(tc.bpr15_glucose_nadir_min_mM);
  if (Math.abs(bpr15.nadir_threshold_mM - nadirMin) > 1e-12) {
    throw new Error('Checks v1 invariant violation: BPR-15 nadir_threshold_mM disagrees with Stage 5 threshold_contract.');
  }
  const s5FailedFromVc = Object.keys(s5Vc)
    .filter((k) => s5Vc[k] !== true)
    .sort();
  const s5AllPassedFromVc = Object.keys(s5Vc).length > 0 && s5FailedFromVc.length === 0;
  if (
    tv.all_verification_checks_passed !== s5AllPassedFromVc ||
    tv.failed_verification_checks.length !== s5FailedFromVc.length ||
    tv.failed_verification_checks.some((k, idx) => k !== s5FailedFromVc[idx])
  ) {
    throw new Error('Checks v1 invariant violation: transport_verification_summary flags disagree with claim verification_checks.');
  }
  // ASTRA-R04-01 & ASTRA-R05-01: Recompute transport_verification_summary diffs and tolerances from active contract.
  const requiredAnalyticIds = [
    'dirichlet_clean_uniform_slab_H120um',
    'robin_10um_fibrin_uniform_slab_H120um',
    'unilateral_top_adiabatic_uniform_slab_H120um',
    'unilateral_top_adiabatic_robin_10um_fibrin_uniform_slab_H120um',
  ];
  if (
    !Array.isArray(tv.analytic_limits) ||
    tv.analytic_limits.length !== requiredAnalyticIds.length ||
    tv.analytic_limits.some((lim, idx) => lim.case_id !== requiredAnalyticIds[idx])
  ) {
    throw new Error('Checks v1 invariant violation: analytic_limits missing or reordered required cases.');
  }
  let analyticWithinCount = 0;
  for (const lim of tv.analytic_limits) {
    if (
      !Number.isFinite(lim.analytic_t50_min) ||
      !Number.isFinite(lim.fvm_nz48_t50_min) ||
      !Number.isFinite(lim.abs_error_min)
    ) {
      throw new Error(`Checks v1 invariant violation: non-finite analytic_limits operand in ${lim.case_id}.`);
    }
    const recompErr = Math.abs(lim.fvm_nz48_t50_min - lim.analytic_t50_min);
    if (Math.abs(recompErr - lim.abs_error_min) > 1.5e-6 || lim.within_analytic_tol !== (recompErr < analyticTol)) {
      throw new Error(
        `Checks v1 invariant violation: analytic_limits[${lim.case_id}] error/flag contradicts primary operands or analytic_tol_min.`,
      );
    }
    if (lim.within_analytic_tol) {
      analyticWithinCount += 1;
    }
  }
  if (tv.analytic_fourier_limits_verified_count !== analyticWithinCount) {
    throw new Error('Checks v1 invariant violation: analytic_fourier_limits_verified_count mismatch.');
  }
  const fastLim = tv.reaction_limited_fast_diffusion_asymptote;
  if (
    !Number.isFinite(fastLim.exact_asymptote_t50_min) ||
    !Number.isFinite(fastLim.fvm_t50_min) ||
    !Number.isFinite(fastLim.abs_error_min)
  ) {
    throw new Error('Checks v1 invariant violation: non-finite fast-diffusion asymptote operand.');
  }
  const fastRecompErr = Math.abs(fastLim.fvm_t50_min - fastLim.exact_asymptote_t50_min);
  if (
    Math.abs(fastRecompErr - fastLim.abs_error_min) > 1.5e-6 ||
    fastLim.within_analytic_tol !== (fastRecompErr < analyticTol)
  ) {
    throw new Error('Checks v1 invariant violation: reaction_limited_fast_diffusion_asymptote contradicts primary operands.');
  }
  const asym = tv.asymmetric_3d_bilayer_spectral_and_bdf2_crosscheck;
  if (
    !Number.isFinite(asym.openislet_fvm_t50_min) ||
    !Number.isFinite(asym.independent_3d_spectral_t50_min) ||
    !Number.isFinite(asym.independent_3d_bdf2_t50_min) ||
    !Number.isFinite(asym.independent_3d_spectral_t90_min) ||
    !Number.isFinite(asym.independent_3d_bdf2_t90_min) ||
    !Number.isFinite(asym.t50_abs_diff_min) ||
    !Number.isFinite(asym.bdf2_t50_abs_diff_min)
  ) {
    throw new Error('Checks v1 invariant violation: non-finite asymmetric 3D crosscheck operand.');
  }
  const asymSpecDiff = Math.abs(asym.openislet_fvm_t50_min - asym.independent_3d_spectral_t50_min);
  const asymBdf2Diff = Math.abs(asym.openislet_fvm_t50_min - asym.independent_3d_bdf2_t50_min);
  const asymT90Diff = Math.abs(asym.independent_3d_spectral_t90_min - asym.independent_3d_bdf2_t90_min);
  const expAsymTol = asymSpecDiff < solverTol && asymBdf2Diff < solverTol && asymT90Diff < solverTol;
  if (
    Math.abs(asymSpecDiff - asym.t50_abs_diff_min) > 1.5e-6 ||
    Math.abs(asymBdf2Diff - asym.bdf2_t50_abs_diff_min) > 1.5e-6 ||
    asym.within_solver_tol !== expAsymTol
  ) {
    throw new Error('Checks v1 invariant violation: asymmetric 3D bilayer diff/flag contradicts primary operands.');
  }
  if (
    !Number.isFinite(tv.max_uniform_spectral_diff_min) ||
    !Number.isFinite(tv.max_uniform_bdf2_diff_min) ||
    typeof s5Cq.max_uniform_spectral_diff_min !== 'number' ||
    typeof s5Cq.max_uniform_bdf2_diff_min !== 'number' ||
    Math.abs(tv.max_uniform_spectral_diff_min - s5Cq.max_uniform_spectral_diff_min) > 1.5e-6 ||
    Math.abs(tv.max_uniform_bdf2_diff_min - s5Cq.max_uniform_bdf2_diff_min) > 1.5e-6 ||
    s5Vc.uniform_spectral_t50_agreement_passed !== (tv.max_uniform_spectral_diff_min < solverTol) ||
    (s5Vc.uniform_bdf2_t50_agreement_passed === true && !(tv.max_uniform_bdf2_diff_min < solverTol)) ||
    tv.valid_domain_crosschecks_count !== 6 ||
    tv.mesh_and_bdf2_convergence.all_conservation_bounds_passed !== s5Vc.mass_flux_conservation_passed ||
    !Number.isFinite(tv.mesh_and_bdf2_convergence.max_independent_bdf2_cum_rel_mbe) ||
    (tv.mesh_and_bdf2_convergence.all_conservation_bounds_passed === true &&
      !(tv.mesh_and_bdf2_convergence.max_independent_bdf2_cum_rel_mbe < consTol))
  ) {
    throw new Error('Checks v1 invariant violation: uniform solver maxima or conservation flags disagree with claim.');
  }
  // ASTRA-R05-02: Reconcile Stage-6 retrospective consumed_fields vs observed_metrics & prose at runtime.
  const s6c1 = recById.get('CLM-STAGE6-RETRO-BETAAIR-NCT02064309');
  const s6c2 = recById.get('CLM-STAGE6-RETRO-PECDIRECT-NCT03163511');
  const s6c3 = recById.get('CLM-STAGE6-RETRO-VX264-NCT05791201');
  if (!s6c1 || !s6c2 || !s6c3) {
    throw new Error('Checks v1 invariant violation: missing one or more Stage 6 retrospective claim records.');
  }
  const s6c1Cf = ((s6c1.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
  const s6c1Obs = ((s6c1.evidence_payload as Record<string, unknown>)?.observed_metrics ?? {}) as Record<string, unknown>;
  const s6c1Stmt = String(s6c1.claim_statement ?? '');
  if (
    typeof s6c1Cf.pmid !== 'string' ||
    !s6c1Stmt.includes(`PMID:${s6c1Cf.pmid}`) ||
    typeof s6c1Cf.narrative_c_peptide_window !== 'string' ||
    typeof s6c1Obs.narrative_c_peptide_window !== 'string' ||
    !s6c1Cf.narrative_c_peptide_window.startsWith(s6c1Obs.narrative_c_peptide_window) ||
    typeof s6c1Cf.figure2a_legend_fasting_c_peptide_window !== 'string' ||
    typeof s6c1Obs.figure2a_legend_c_peptide_window !== 'string' ||
    !s6c1Obs.figure2a_legend_c_peptide_window.startsWith(s6c1Cf.figure2a_legend_fasting_c_peptide_window)
  ) {
    throw new Error('Checks v1 invariant violation: Stage 6 Case 1 consumed_fields disagree with observed_metrics or statement.');
  }
  const s6c2Cf = ((s6c2.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
  const s6c2Ctx = (s6c2.context ?? {}) as Record<string, unknown>;
  if (
    s6c2Cf.evaluated_product_code !== 'VC-02' ||
    s6c2Cf.systemic_immunosuppression_required !== true ||
    !String(s6c2Ctx.immunosuppression_regimen ?? '').toLowerCase().includes('systemic')
  ) {
    throw new Error('Checks v1 invariant violation: Stage 6 Case 2 product/regimen consumed_fields disagree with context.');
  }
  const s6c3Cf = ((s6c3.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
  const s6c3Obs = ((s6c3.evidence_payload as Record<string, unknown>)?.observed_metrics ?? {}) as Record<string, unknown>;
  const s6c3Stmt = String(s6c3.claim_statement ?? '');
  if (
    s6c3Cf.day90_primary_c_peptide_endpoint_met !== false ||
    s6c3Obs.day90_primary_c_peptide_endpoint_met !== false ||
    typeof s6c3Cf.registry_status !== 'string' ||
    s6c3Cf.registry_status !== s6c3Obs.registry_status ||
    !s6c3Stmt.includes(s6c3Cf.registry_status) ||
    !s6c3Stmt.toLowerCase().includes('missed its day-90')
  ) {
    throw new Error('Checks v1 invariant violation: Stage 6 Case 3 endpoint/status consumed_fields disagree with observed_metrics or statement.');
  }
  for (const s6Rec of [s6c1, s6c2, s6c3]) {
    const cf = ((s6Rec.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
    const obs = ((s6Rec.evidence_payload as Record<string, unknown>)?.observed_metrics ?? {}) as Record<string, unknown>;
    const allowN = cf.public_bundle_allowlist_file_count;
    const scanN = cf.public_bundle_scannable_files_checked;
    const hitsN = cf.public_bundle_scan_file_hits;
    if (
      !Number.isInteger(allowN) ||
      !Number.isInteger(scanN) ||
      !Number.isInteger(hitsN) ||
      (scanN as number) <= 0 ||
      (scanN as number) > (allowN as number) ||
      (hitsN as number) > (scanN as number) ||
      obs.public_bundle_scan_file_hits !== hitsN
    ) {
      throw new Error(`Checks v1 invariant violation: Stage 6 exposure search denominators invalid on ${String(s6Rec.claim_id)}.`);
    }
  }
  // ASTRA-R04-03: Reconcile public_bundle_latest_decision, release_generation, and CONTRA-01.
  const pubDec = snap.public_bundle_latest_decision;
  if (
    typeof pubDec !== 'string' ||
    !/^DEC-\d{3}$/.test(pubDec) ||
    !snap.release_generation.startsWith(`gen-post-audit-${pubDec.toLowerCase()}-`)
  ) {
    throw new Error('Checks v1 invariant violation: public_bundle_latest_decision disagrees with release_generation.');
  }
  const c1Rec = recById.get('CLM-S4-CONTRA-01-DEC166-167');
  if (!c1Rec) {
    throw new Error('Checks v1 invariant violation: missing CLM-S4-CONTRA-01-DEC166-167.');
  }
  const c1Cf = ((c1Rec.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
  const c1Ep = (c1Rec.evidence_payload ?? {}) as Record<string, unknown>;
  const c1ExpSum = (c1Ep.expected_summary ?? {}) as Record<string, unknown>;
  const c1Subj = (c1Rec.subject ?? {}) as Record<string, unknown>;
  if (
    c1Cf.authoritative_public_latest !== pubDec ||
    c1ExpSum.all_public_surfaces_latest_decision !== pubDec ||
    c1Subj.product_revision !== pubDec
  ) {
    throw new Error(
      'Checks v1 invariant violation: CLM-S4-CONTRA-01 decision reference disagrees with public_bundle_latest_decision.',
    );
  }
  const s5OpenAdv = Array.isArray(s5Rec.open_adverse_findings)
    ? (s5Rec.open_adverse_findings as Array<Record<string, unknown>>).filter((x) => x.status === 'OPEN')
    : [];
  // ASTRA-R06-03: Cross-check the legacy cap flag (239 updates plus the initial state) against Stage-5 claim valid_domain disclosure
  const s5Vd = (s5Ep?.valid_domain ?? {}) as Record<string, unknown>;
  const stepCapNote = String(s5Vd.openislet_solver_step_cap_limitation ?? '');
  const exportedStepCap = retro.transport_model_limitations_and_counterexample.hardcoded_240_step_cap_triggered_at_dt_0p5s;
  const expectedStepCapSubstr = `verified triggered at dt_s=0.5s: ${exportedStepCap ? 'True' : 'False'}`;
  if (!stepCapNote.includes(expectedStepCapSubstr)) {
    throw new Error(
      `Checks v1 invariant violation: exported hardcoded_240_step_cap_triggered_at_dt_0p5s=${String(exportedStepCap)} contradicts Stage 5 claim valid_domain step-cap disclosure.`,
    );
  }
  // ASTRA-R06-01: Reconcile exported open_prior_adverse_findings 1-to-1 with claim open_adverse_findings (OPEN)
  const exportedOpenAdv = Array.isArray(tv.open_prior_adverse_findings) ? tv.open_prior_adverse_findings : [];
  if (
    exportedOpenAdv.length !== s5OpenAdv.length ||
    !exportedOpenAdv.every(
      (item, idx) =>
        item.finding_id === s5OpenAdv[idx].finding_id &&
        item.origin_run_key === s5OpenAdv[idx].origin_run_key &&
        item.origin_assessment_key === s5OpenAdv[idx].origin_assessment_key &&
        item.status === 'OPEN',
    )
  ) {
    throw new Error(
      'Checks v1 invariant violation: transport_verification_summary.open_prior_adverse_findings disagrees with Stage 5 claim open_adverse_findings.',
    );
  }
  // ASTRA-R07-02: Bind Stage-5 semantic descriptors (model, endpoint, units, ownership) and
  // pass/fail/open-concern prose coherence at runtime so stale pass/fail text or swapped units fail closed.
  const s5Endpt = (s5Rec.endpoint ?? {}) as Record<string, unknown>;
  const s5Own = (s5Rec.ownership ?? {}) as Record<string, unknown>;
  const s5Assump = Array.isArray(s5Ep?.assumptions) ? (s5Ep.assumptions as unknown[]) : [];
  if (
    s5Ep?.model_id !== 'verify_iip0056.compute_3d_fvm_insulin_shutoff_t50' ||
    s5Endpt.endpoint_id !== 'ENDPT-STAGE5-INSULIN-SHUTOFF-VERIFICATION' ||
    s5Endpt.metric_name !== 't50_t90_mean_transit_and_bpr15_nadir' ||
    s5Endpt.unit !== 'min_and_mM' ||
    s5Own.owning_source !== 'scripts/verify_iip0056_route4_omentum_and_exvivo_rest.py' ||
    s5Assump.length !== 4 ||
    typeof s5Ep?.new_solver_deferral_reason !== 'string' ||
    !String(s5Ep.new_solver_deferral_reason).includes('DEC-134')
  ) {
    throw new Error(
      'Checks v1 invariant violation: Stage 5 claim fixed model, endpoint, unit, assumption, or ownership descriptor altered.',
    );
  }
  const s5Stmt = String(s5Rec.claim_statement ?? '');
  const s5Prose = String(s5Rec.display_prose ?? '');
  if (!s5AllPassedFromVc) {
    if (
      !s5Prose.includes('ADVERSE SOLVER VERIFICATION FAILURE') ||
      s5Prose.toLowerCase().includes('verified numerically') ||
      !s5Stmt.includes('SOLVER VERIFICATION FAILED') ||
      s5Stmt.toLowerCase().includes('all 18 numerical verification checks passed') ||
      s5FailedFromVc.some((chk) => !s5Prose.includes(chk) || !s5Stmt.includes(chk))
    ) {
      throw new Error(
        'Checks v1 invariant violation: failing Stage 5 claim cannot carry passing prose or omit failed check identifiers.',
      );
    }
  } else {
    if (
      !s5Prose.includes('verified numerically against exact analytic limits') ||
      s5Prose.includes('VERIFICATION FAILURE') ||
      !s5Stmt.includes('all 18 numerical verification checks passed') ||
      s5Stmt.includes('SOLVER VERIFICATION FAILED')
    ) {
      throw new Error(
        'Checks v1 invariant violation: passing Stage 5 claim cannot carry failing prose or contradict current check results.',
      );
    }
    if (s5OpenAdv.length > 0) {
      if (
        !s5Prose.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
        !s5Stmt.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
        s5OpenAdv.some((o) => !s5Prose.includes(String(o.finding_id)) || !s5Stmt.includes(String(o.finding_id)))
      ) {
        throw new Error(
          'Checks v1 invariant violation: Stage 5 passing prose must disclose every undischarged earlier OPEN adverse finding.',
        );
      }
    } else if (
      s5Prose.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
      s5Stmt.includes('EARLIER ADVERSE CONCERNS STILL OPEN')
    ) {
      throw new Error(
        'Checks v1 invariant violation: clean Stage 5 claim with zero OPEN adverse findings cannot report earlier open concerns.',
      );
    }
  }
  const s5Verified = s5AllPassedFromVc && s5OpenAdv.length === 0 && s5State.freshness === 'current';
  const expectedVerificationStatus =
    s5State.freshness !== 'current'
      ? 'withheld_stale_reassessment'
      : !s5AllPassedFromVc
        ? 'failed_independent_verification'
        : s5OpenAdv.length > 0
          ? 'open_adverse_concern_unresolved'
          : 'verified_within_tolerance';
  if (tv.verification_status !== expectedVerificationStatus) {
    throw new Error(
      `Checks v1 invariant violation: transport verification_status=${String(tv.verification_status)} != expected ${expectedVerificationStatus}.`,
    );
  }
  if (!s5Verified) {
    const exactTitle = ds.exact_matches_and_verified_transport.section_title;
    const expectedStatusToken =
      s5State.freshness !== 'current'
        ? 'STALE'
        : !s5AllPassedFromVc
          ? 'FAILED'
          : 'OPEN earlier adverse concerns';
    if (
      exactTitle.toLowerCase().includes('verified existing transport calculation') ||
      !exactTitle.includes(expectedStatusToken) ||
      (expectedVerificationStatus === 'open_adverse_concern_unresolved' && exactTitle.includes('FAILED')) ||
      ds.exact_matches_and_verified_transport.transport_failure_disclosure === null ||
      tv.transport_failure_disclosure === null
    ) {
      throw new Error('Checks v1 invariant violation: non-verified transport state cannot display a verified or contradictory heading or omit failure/open-concern disclosure.');
    }
    if (ds.exact_matches_and_verified_transport.claims.some((c) => c.claim_id === tv.claim_id)) {
      throw new Error('Checks v1 invariant violation: failed or open-concern transport claim cannot remain in exact_matches_and_verified_transport.');
    }
  } else if (
    ds.exact_matches_and_verified_transport.transport_failure_disclosure !== null ||
    tv.transport_failure_disclosure !== null
  ) {
    throw new Error('Checks v1 invariant violation: verified transport state cannot carry a non-null failure disclosure.');
  }
  const allCards: ClaimDisplayCard[] = [
    ...ds.unresolved_live_concerns.claims,
    ...ds.where_models_still_miss_and_retrospective_cases.retrospective_cases.map((rc) => rc.claim_card),
    ...ds.exact_matches_and_verified_transport.claims,
    ...ds.refusal_boundary_demonstrations.claims,
  ];
  if (allCards.length !== recById.size) {
    throw new Error('Checks v1 invariant violation: display card count disagrees with claim_records.');
  }
  for (const card of allCards) {
    const rec = recById.get(card.claim_id);
    if (!rec) {
      throw new Error(`Checks v1 invariant violation: display card ${card.claim_id} missing from claim_records.`);
    }
    const rState = rec.state as Record<string, unknown>;
    const rSubj = rec.subject as Record<string, unknown>;
    const rCtx = rec.context as Record<string, unknown>;
    const rExcls = Array.isArray(rCtx?.exclusions) ? (rCtx.exclusions as unknown[]) : [];
    const rProse = (typeof rec.display_prose === 'string' && rec.display_prose) || String(rec.claim_statement);
    const exclsMatch =
      card.exclusions.length === rExcls.length &&
      card.exclusions.every((ex, idx) => ex === rExcls[idx]);
    if (
      card.claim_statement !== rec.claim_statement ||
      card.display_prose !== rProse ||
      card.evidence_type !== rec.evidence_type ||
      card.subject_id !== rSubj.subject_id ||
      card.subject_type !== rSubj.subject_type ||
      card.subject_product_revision !== (rSubj.product_revision ?? null) ||
      card.subject_route_id !== (rSubj.route_id ?? null) ||
      !exclsMatch ||
      card.run_key !== rec.run_key ||
      card.assessment_key !== rec.assessment_key ||
      card.state.applicability !== rState.applicability ||
      card.state.execution !== rState.execution ||
      card.state.finding !== rState.finding ||
      card.state.freshness !== rState.freshness ||
      card.state.authority !== rState.authority
    ) {
      throw new Error(`Checks v1 invariant violation: display card ${card.claim_id} disagrees with canonical claim_record.`);
    }
  }
  for (const uCard of ds.unresolved_live_concerns.claims) {
    if (
      (uCard.state.applicability === 'required_applicable' ||
        uCard.state.applicability === 'conditional_applicable' ||
        uCard.state.applicability === 'optional_applicable') &&
      (uCard.state.finding === 'matches_spec' || uCard.state.finding === 'inside_bound') &&
      uCard.state.execution === 'completed' &&
      uCard.state.freshness === 'current' &&
      uCard.open_adverse_count === 0
    ) {
      throw new Error(`Checks v1 invariant violation: clean favourable card ${uCard.claim_id} placed in unresolved_live_concerns.`);
    }
  }
  for (const eCard of ds.exact_matches_and_verified_transport.claims) {
    if (
      eCard.state.applicability !== 'required_applicable' &&
      eCard.state.applicability !== 'conditional_applicable' &&
      eCard.state.applicability !== 'optional_applicable'
    ) {
      throw new Error(
        `Checks v1 invariant violation: non-applicable card ${eCard.claim_id} (${eCard.state.applicability}) placed in exact_matches_and_verified_transport.`,
      );
    }
  }
}

export function loadChecksSnapshot(raw: unknown = rawSnapshot): ChecksV1PublicSnapshot {
  const snap = raw as ChecksV1PublicSnapshot;
  validateChecksSnapshotInvariants(snap);
  return snap;
}

export const checksSnapshot: ChecksV1PublicSnapshot = loadChecksSnapshot(rawSnapshot);

export const unresolvedLiveConcerns = checksSnapshot.display_sections.unresolved_live_concerns;
export const missingAndWithheld = checksSnapshot.display_sections.missing_applicable_evidence_and_withheld;
export const whereModelsMiss = checksSnapshot.display_sections.where_models_still_miss_and_retrospective_cases;
export const exactAndTransport = checksSnapshot.display_sections.exact_matches_and_verified_transport;
export const refusalBoundaryDemos = checksSnapshot.display_sections.refusal_boundary_demonstrations;
export const designCatalog = checksSnapshot.design_catalog_summary;
export const studyDenominators = checksSnapshot.study_denominators;
export const projection = checksSnapshot.projection;

export function buildPageCoherenceView(snap: ChecksV1PublicSnapshot = checksSnapshot): CoherenceSurfaceView {
  validateChecksSnapshotInvariants(snap);
  const canon = snap.cross_surface_coherence.canonical_surface_view;
  return {
    release_generation: snap.release_generation,
    registry_sha256: snap.registry_sha256,
    projection_sha256: snap.projection.projection_sha256,
    odds_snapshot_sha256: snap.odds_isolation_receipt.odds_snapshot_sha256_after,
    live_odds_delta_pp: snap.live_odds_delta_pp,
    release_authorizing: snap.release_authorizing,
    studies: snap.study_denominators.ring1_raw_studies,
    ceg_studies: snap.study_denominators.ceg_studies,
    counts: {
      total_claims: snap.claim_summary_counts.total_claims,
      required_applicable_denominator: snap.projection.required_applicable_denominator,
      coverage_current: snap.projection.coverage_counts.current,
      projection_open_concerns: snap.projection.coverage_counts.open_concerns,
      projection_what_is_still_unresolved: snap.projection.what_is_still_unresolved.length,
      unresolved_live_concerns: snap.display_sections.unresolved_live_concerns.claims_count,
      refusal_boundary_demonstrations: snap.display_sections.refusal_boundary_demonstrations.claims_count,
      retrospective_cases: snap.display_sections.where_models_still_miss_and_retrospective_cases.retrospective_cases.length,
      eligible_quantitative_replays: snap.display_sections.where_models_still_miss_and_retrospective_cases.eligible_quantitative_replays,
      original_misses_logged: snap.display_sections.where_models_still_miss_and_retrospective_cases.original_misses_logged,
      prospective_registered_predictions:
        snap.display_sections.where_models_still_miss_and_retrospective_cases.prospective_lane.registered_predictions_count,
      exact_and_transport_claims: snap.display_sections.exact_matches_and_verified_transport.claims.length,
      forbidden_arm_gate_pairs: snap.display_sections.missing_applicable_evidence_and_withheld.forbidden_arm_gate_pairs.count,
      unlisted_arm_gate_pairs: snap.display_sections.missing_applicable_evidence_and_withheld.unlisted_arm_gate_pairs.count,
      studies: snap.study_denominators.ring1_raw_studies,
      ring1_active_deduplicated: snap.study_denominators.ring1_active_deduplicated,
      ring1_active_empirical: snap.study_denominators.ring1_active_empirical,
      ring1_strict_peer_reviewed_empirical: snap.study_denominators.ring1_strict_peer_reviewed_empirical,
      ring1_excluding_flagged_non_empirical_active:
        snap.study_denominators.ring1_excluding_flagged_non_empirical_active,
      ring1_excluding_flagged_non_empirical_strict_peer_reviewed:
        snap.study_denominators.ring1_excluding_flagged_non_empirical_strict_peer_reviewed,
      ceg_studies: snap.study_denominators.ceg_studies,
      cegStudies: snap.study_denominators.ceg_studies,
    },
    exclusions: [...canon.exclusions],
  };
}

export const pageCoherenceView: CoherenceSurfaceView = buildPageCoherenceView(checksSnapshot);

// Plain-English, text-alongside-color status labels.
// Deliberately NEVER returns green clearance classes.
export interface StatusBadge {
  text: string;
  chipClass: 'chip chip--block' | 'chip chip--warn' | 'chip chip--quiet' | 'chip chip--ink';
}

export function findingBadge(finding: FindingState, isRefusalProbe = false): StatusBadge {
  if (isRefusalProbe) {
    return { text: 'Boundary refusal probe (synthetic)', chipClass: 'chip chip--quiet' };
  }
  switch (finding) {
    case 'hold':
      return { text: 'Open hold', chipClass: 'chip chip--block' };
    case 'contradicts_spec':
      return { text: 'Contradicts spec', chipClass: 'chip chip--block' };
    case 'failed_benchmark':
      return { text: 'Failed benchmark', chipClass: 'chip chip--block' };
    case 'adverse_concern':
    case 'outside_bound':
      return { text: 'Adverse concern', chipClass: 'chip chip--block' };
    case 'warning':
      return { text: 'Governed warning', chipClass: 'chip chip--warn' };
    case 'unresolved':
      return { text: 'Unresolved', chipClass: 'chip chip--warn' };
    case 'no_verdict_refused':
      return { text: 'No verdict (refused)', chipClass: 'chip chip--quiet' };
    case 'no_measurable_outcome':
      return { text: 'No measurable outcome', chipClass: 'chip chip--quiet' };
    case 'matches_spec':
      return { text: 'Exact spec match (non-authorizing)', chipClass: 'chip chip--quiet' };
    case 'inside_bound':
      return { text: 'Inside model bound (non-authorizing)', chipClass: 'chip chip--quiet' };
  }
}

export function evidenceTypeLabel(ev: EvidenceType): string {
  switch (ev) {
    case 'exact_assertion':
      return 'Exact assertion';
    case 'governance_rule':
      return 'Governance rule';
    case 'conditional_model':
      return 'Conditional model (synthetic)';
    case 'empirical_observation':
      return 'Empirical observation';
    case 'exploratory_prediction':
      return 'Exploratory prediction';
  }
}

export function executionLabel(exe: ExecutionState): string {
  switch (exe) {
    case 'completed':
      return 'Executed';
    case 'not_run':
      return 'Not run';
    case 'error':
      return 'Run error';
    case 'invalid_input':
      return 'Invalid input';
    case 'unassessable':
      return 'Unassessable';
    case 'censored':
      return 'Right-censored';
    case 'undefined_reference':
      return 'Undefined reference';
    case 'reported_raw_unverified':
      return 'Reported raw (unverified here)';
    case 'synthetic_fixture_only':
      return 'Synthetic fixture only';
  }
}

export function applicabilityLabel(app: ApplicabilityState): string {
  switch (app) {
    case 'required_applicable':
      return 'Required applicable';
    case 'conditional_applicable':
      return 'Conditional applicable';
    case 'optional_applicable':
      return 'Optional applicable';
    case 'forbidden_out_of_scope':
      return 'Forbidden out-of-scope';
    case 'inapplicable':
      return 'Inapplicable';
    case 'unknown_applicability':
      return 'Unknown applicability';
  }
}

export function authorityLabel(auth: AuthorityState): string {
  switch (auth) {
    case 'non_authorizing_record':
      return 'Non-authorizing record';
    case 'shadow_diagnostic_only':
      return 'Shadow diagnostic only';
    case 'requires_independent_iip_review':
      return 'Requires independent IIP review';
    case 'requires_legal_counsel_gate46':
      return 'Requires legal counsel (GATE-46)';
    case 'requires_stage0_wetlab':
      return 'Requires Stage-0 wet-lab evidence';
    case 'disposition_locked':
      return 'Disposition locked';
  }
}

export function freshnessLabel(frsh: FreshnessState): string {
  switch (frsh) {
    case 'current':
      return 'Current vs pinned registry';
    case 'stale_input_changed':
      return 'Stale (input changed)';
    case 'stale_threshold_changed':
      return 'Stale (threshold changed)';
    case 'stale_assessment_changed':
      return 'Stale (assessment changed)';
    case 'stale_reference_changed':
      return 'Stale (reference changed)';
    case 'stale_rights_changed':
      return 'Stale (rights changed)';
    case 'superseded':
      return 'Superseded';
  }
}

export function shortSha(sha: string): string {
  return sha.slice(0, 12);
}

/** Shared 4-state transport display distinction (ASTRA-R07-01): reserves 'current_failed'
 *  strictly for an actual failed comparison; passing comparisons with earlier OPEN findings
 *  render as 'open_prior_concerns' (never 'FAILED'). */
export type TransportDisplayMode = 'verified' | 'current_failed' | 'open_prior_concerns' | 'stale';

export function getTransportDisplayMode(snap: ChecksV1PublicSnapshot): TransportDisplayMode {
  const exact = snap.display_sections.exact_matches_and_verified_transport;
  const tv = exact.transport_verification_summary;
  if (tv.verification_status === 'withheld_stale_reassessment') {
    return 'stale';
  }
  if (!tv.all_verification_checks_passed) {
    return 'current_failed';
  }
  const openPrior = tv.open_prior_adverse_findings ?? [];
  if (openPrior.length > 0 || exact.transport_failure_disclosure !== null || tv.transport_failure_disclosure !== null) {
    return 'open_prior_concerns';
  }
  return 'verified';
}

/** Precision-preserving threshold formatter (ASTRA-R06-04): keeps >= minDecimals places
 *  without rounding away fine threshold digits (e.g. 3.5 -> '3.50', 3.5006 -> '3.5006'). */
export function formatThresholdNumber(val: number, minDecimals = 2): string {
  if (!Number.isFinite(val)) {
    return 'n/a';
  }
  if (val !== 0 && Math.abs(val) < 1e-4) {
    return String(Number(val.toPrecision(12)));
  }
  let raw = val.toFixed(8).replace(/0+$/, '');
  if (!raw.includes('.')) {
    raw += '.';
  }
  const [intPart, fracRaw] = raw.split('.');
  const fracPart = fracRaw.length < minDecimals ? fracRaw.padEnd(minDecimals, '0') : fracRaw;
  return fracPart.length > 0 ? `${intPart}.${fracPart}` : intPart;
}
