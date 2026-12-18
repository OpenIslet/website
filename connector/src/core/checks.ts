// OpenIslet MCP connector — pure TypeScript view & formatter for /checks v1 (IIP-0084).
// The selected bundle pins its own /checks snapshot. Only the shape of
// the current file is imported here. A historical bundle never inherits it.
// Zero Worker-runtime dependencies; compiles cleanly under connector/tsconfig.json (module: ES2022)
// and is compatible with Cloudflare Workers, Node, esbuild, and Vitest.

import type defaultSnapshotRaw from '../../../src/data/checks_v1_public_snapshot.json';

export const CHECKS_SECTIONS = [
  'all',
  'unresolved',
  'missing_and_withheld',
  'where_models_miss',
  'designs',
  'exact_and_transport',
  'refusal_demos',
] as const;

export type ChecksSection = (typeof CHECKS_SECTIONS)[number];

export const CHECKS_EVIDENCE_TYPES = [
  'exact_assertion',
  'governance_rule',
  'conditional_model',
  'empirical_observation',
  'exploratory_prediction',
] as const;

export type ChecksEvidenceType = (typeof CHECKS_EVIDENCE_TYPES)[number];

export const PUBLISHED_ARM_IDS = [
  'Open-S',
  'Open-N',
  'Open-C',
  'Open-M',
  'O-miR-Open',
  'Arm-Z-Open-EP',
  'A',
  'B',
  'X',
  'Y',
  'D',
  'Z',
] as const;

export type PublishedArmId = (typeof PUBLISHED_ARM_IDS)[number];

// Exact alias parity with connector/src/core/blueprint.ts#resolvePublishedDesign.
const ARM_ALIASES: Record<string, PublishedArmId> = {
  'open-s': 'Open-S',
  'open s': 'Open-S',
  opens: 'Open-S',
  'open-self': 'Open-S',
  'open self': 'Open-S',
  openself: 'Open-S',
  'd-open': 'Open-S',
  dopen: 'Open-S',
  'd-open-v2': 'Open-S',
  dopenv2: 'Open-S',
  'd-open-v3': 'Open-S',
  dopenv3: 'Open-S',
  'open-m': 'Open-M',
  'open m': 'Open-M',
  openm: 'Open-M',
  'open-match': 'Open-M',
  'open match': 'Open-M',
  openmatch: 'Open-M',
  'o-haplo': 'Open-M',
  ohaplo: 'Open-M',
  'open-c': 'Open-C',
  'open c': 'Open-C',
  openc: 'Open-C',
  'open-hla-c': 'Open-C',
  'open hla-c': 'Open-C',
  'open hla c': 'Open-C',
  openhlac: 'Open-C',
  'x-open': 'Open-C',
  xopen: 'Open-C',
  'x-open-v2': 'Open-C',
  xopenv2: 'Open-C',
  'x-open-v3': 'Open-C',
  xopenv3: 'Open-C',
  'open-n': 'Open-N',
  'open n': 'Open-N',
  openn: 'Open-N',
  'open-null': 'Open-N',
  'open null': 'Open-N',
  opennull: 'Open-N',
  'o-null': 'Open-N',
  onull: 'Open-N',
  'o-null-v2': 'Open-N',
  onullv2: 'Open-N',
  'o-null-v3': 'Open-N',
  onullv3: 'Open-N',
  'open-r': 'O-miR-Open',
  'open r': 'O-miR-Open',
  openr: 'O-miR-Open',
  'o-mir-open': 'O-miR-Open',
  'o mir open': 'O-miR-Open',
  omiropen: 'O-miR-Open',
  'o-mir-open-v3': 'O-miR-Open',
  omiropenv3: 'O-miR-Open',
  'o-mir': 'O-miR-Open',
  'o mir': 'O-miR-Open',
  omir: 'O-miR-Open',
  'open-mir': 'O-miR-Open',
  'open mir': 'O-miR-Open',
  openmir: 'O-miR-Open',
  'arm-z-open-ep': 'Arm-Z-Open-EP',
  'arm z open ep': 'Arm-Z-Open-EP',
  armzopenep: 'Arm-Z-Open-EP',
  'arm-z-open-ep-v3': 'Arm-Z-Open-EP',
  armzopenepv3: 'Arm-Z-Open-EP',
  'arm-z-open': 'Arm-Z-Open-EP',
  'arm z open': 'Arm-Z-Open-EP',
  armzopen: 'Arm-Z-Open-EP',
  'arm-z-open-v3': 'Arm-Z-Open-EP',
  armzopenv3: 'Arm-Z-Open-EP',
  'open-z': 'Arm-Z-Open-EP',
  'open z': 'Arm-Z-Open-EP',
  openz: 'Arm-Z-Open-EP',
  a: 'A',
  b: 'B',
  b1: 'B',
  x: 'X',
  'islet-x': 'X',
  'blueprint x': 'X',
  y: 'Y',
  'y-v3': 'Y',
  islet1_design_y_v3: 'Y',
  d: 'D',
  d1: 'D',
  d1b: 'D',
  'd1b-lean-k2': 'D',
  islet1_design_d1b_lean_k2: 'D',
  z: 'Z',
  'arm z-ensc': 'Z',
  'z-ensc': 'Z',
  'z / arm z-ensc': 'Z',
  islet1_arm_z_ensc_v090: 'Z',
};

export function resolveChecksArmId(raw: unknown): PublishedArmId | null {
  if (typeof raw !== 'string') return null;
  if (raw.length > 60) return null;
  const cleaned = raw
    .normalize('NFKC')
    .replace(/[‐‑–—]/g, '-')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
  if (!cleaned) return null;
  if (ARM_ALIASES[cleaned]) return ARM_ALIASES[cleaned];
  const withoutPrefix = cleaned.replace(/^design\s+/, '');
  return ARM_ALIASES[withoutPrefix] ?? null;
}

export interface ChecksAnswer {
  summary: string;
  body: string;
  data: Record<string, unknown>;
  notes: string[];
  isError?: boolean;
}

export interface GetPreLabChecksOptions {
  section?: ChecksSection;
  claim_id?: string;
  design?: string;
  evidence_type?: ChecksEvidenceType;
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

export interface ClaimDisplayCard {
  claim_id: string;
  primary_section: string;
  is_refusal_boundary_probe: boolean;
  evidence_type: ChecksEvidenceType;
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
  state: {
    applicability: string;
    execution: string;
    finding: string;
    freshness: string;
    authority: string;
  };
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

export type ChecksSnapshotData = typeof defaultSnapshotRaw;

// Pure-TS synchronous SHA-256 + IEEE-754 canonicalizer (zero Node-only imports;
// matches Python checks_schema_v1.cross_runtime_canonical_sha256 bit-for-bit).
const _MCP_F64_BUF = new ArrayBuffer(8);
const _MCP_F64_VIEW = new DataView(_MCP_F64_BUF);
const _MCP_SHA256_K = new Uint32Array([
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
      const temp1 = (h + S1 + ch + _MCP_SHA256_K[i] + w[i]) >>> 0;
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
      throw new Error('Non-finite number disallowed in MCP /checks snapshot');
    }
    const norm = Object.is(val, -0) ? 0 : val;
    _MCP_F64_VIEW.setFloat64(0, norm, false);
    const hi = _MCP_F64_VIEW.getUint32(0, false).toString(16).padStart(8, '0');
    const lo = _MCP_F64_VIEW.getUint32(4, false).toString(16).padStart(8, '0');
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
  throw new Error(`Unsupported value type in MCP /checks snapshot: ${typeof val}`);
}

export function computeMcpSnapshotContentIntegritySha256(snap: ChecksSnapshotData): string {
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snap as unknown as Record<string, unknown>)) {
    if (k !== 'content_integrity_sha256' && k !== 'portable_payload_sha256') {
      stripped[k] = v;
    }
  }
  return sha256HexUtf8(crossRuntimeCanonicalJson(stripped));
}

export function computeMcpSnapshotPortablePayloadSha256(snap: ChecksSnapshotData): string {
  const stripped: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snap as unknown as Record<string, unknown>)) {
    if (k !== 'portable_payload_sha256') {
      stripped[k] = v;
    }
  }
  return sha256HexUtf8(crossRuntimeCanonicalJson(stripped));
}

export function assertMcpSnapshotInvariants(snap: ChecksSnapshotData): void {
  if (typeof snap.portable_payload_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(snap.portable_payload_sha256)) {
    throw new Error('Refusing MCP /checks payload: missing valid 64-hex portable_payload_sha256.');
  }
  const recIntegrity = (snap as unknown as Record<string, unknown>).content_integrity_sha256;
  if (typeof recIntegrity !== 'string' || !/^[0-9a-f]{64}$/.test(recIntegrity)) {
    throw new Error('Refusing MCP /checks payload: missing valid 64-hex content_integrity_sha256.');
  }
  const recomputedIntegrity = computeMcpSnapshotContentIntegritySha256(snap);
  if (recIntegrity !== recomputedIntegrity) {
    throw new Error(
      `Refusing tampered MCP /checks payload: content_integrity_sha256 mismatch (recorded ${recIntegrity.slice(0, 16)} != recomputed ${recomputedIntegrity.slice(0, 16)}).`,
    );
  }
  const recomputedPortable = computeMcpSnapshotPortablePayloadSha256(snap);
  if (snap.portable_payload_sha256 !== recomputedPortable) {
    throw new Error(
      `Refusing tampered MCP /checks payload: portable_payload_sha256 mismatch (recorded ${snap.portable_payload_sha256.slice(0, 16)} != recomputed ${recomputedPortable.slice(0, 16)}).`,
    );
  }
  if (snap.live_odds_delta_pp !== 0 || snap.odds_mutation_permitted !== false) {
    throw new Error('Refusing MCP /checks payload: live_odds_delta_pp must remain +0.00 pp and immutable.');
  }
  if (snap.release_authorizing !== false) {
    throw new Error('Refusing MCP /checks payload: release_authorizing must be false.');
  }
  if (snap.gpu_spend_usd !== 0) {
    throw new Error('Refusing MCP /checks payload: gpu_spend_usd must be 0.0.');
  }
  if (snap.projection.live_odds_delta_pp !== 0) {
    throw new Error('Refusing MCP /checks payload: projection.live_odds_delta_pp must be 0.');
  }
  const receipt = snap.odds_isolation_receipt;
  if (
    !receipt.odds_unchanged ||
    receipt.odds_snapshot_sha256_before !== receipt.odds_snapshot_sha256_after ||
    receipt.live_odds_delta_pp !== 0 ||
    receipt.release_authorizing !== false
  ) {
    throw new Error('Refusing MCP /checks payload: live odds isolation receipt invalid.');
  }
  if (snap.study_denominators.ring1_raw_studies === snap.study_denominators.ceg_studies) {
    throw new Error('Refusing MCP /checks payload: Ring-1 and CEG study counts conflated.');
  }
  const ui = snap.ui_policy_invariants;
  if (
    ui.green_clearance_badges_permitted ||
    ui.traffic_light_totals_permitted ||
    ui.rankings_or_leaderboards_permitted ||
    ui.percent_complete_bars_permitted ||
    ui.color_only_status_permitted
  ) {
    throw new Error('Refusing MCP /checks payload: forbidden UI policy invariant enabled.');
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
    throw new Error('Refusing MCP /checks payload: Rule C3 quarantine or uniqueness invariant broken.');
  }
  if (snap.display_sections.refusal_boundary_demonstrations.is_live_repository_discrepancy !== false) {
    throw new Error('Refusing MCP /checks payload: refusal-boundary probes cannot be live discrepancies.');
  }
  const retro = snap.display_sections.where_models_still_miss_and_retrospective_cases;
  // ASTRA-R04-02: Recompute retrospective summary tallies directly from retrospective_cases.
  const retroCases = retro.retrospective_cases;
  if (!Array.isArray(retroCases) || retroCases.length === 0) {
    throw new Error('Refusing MCP /checks payload: retrospective_cases must be non-empty.');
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
      throw new Error(`Refusing MCP /checks payload: missing or duplicate retrospective case_id ${String(rc.case_id)}.`);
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
      throw new Error(`Refusing MCP /checks payload: invalid original_misses_count on ${rc.case_id}.`);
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
      'Refusing MCP /checks payload: retrospective summary tallies disagree with worked retrospective_cases.',
    );
  }
  if (retro.eligible_quantitative_replays === 0 && retro.replay_banner !== 'No eligible quantitative replay yet') {
    throw new Error('Refusing MCP /checks payload: mandatory zero-replay banner missing.');
  }
  if (retro.pooled_hit_rate_permitted || retro.pooled_hit_rate_value !== null) {
    throw new Error('Refusing MCP /checks payload: pooled hit rate prohibited at 0 eligible replays.');
  }
  if (retro.prospective_lane.live_odds_delta_pp !== 0 || retro.prospective_lane.release_authorizing !== false) {
    throw new Error('Refusing MCP /checks payload: prospective_lane safety invariant broken.');
  }
  // ASTRA-R04-01 & ASTRA-R05-01: Verify exported BPR-15 counterexample & 170um discontinuity against contract
  const bpr15 = retro.transport_model_limitations_and_counterexample.bpr15_equal_half_time_counterexample as unknown as {
    shared_t50_min: number;
    nadir_threshold_mM: number;
    curves: Array<{ t50_min: number; t90_min: number; nadir_mM: number; passes_nadir_screen: boolean }>;
  };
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
    throw new Error('Refusing MCP /checks payload: BPR-15 counterexample operands contradict shared t50 or nadir threshold.');
  }
  const zcDisc = retro.transport_model_limitations_and_counterexample.piecewise_zc_default_discontinuity_at_170um;
  if (
    !Number.isFinite(zcDisc.h_169p9_um_t50_min) ||
    !Number.isFinite(zcDisc.h_170p0_um_t50_min) ||
    !Number.isFinite(zcDisc.jump_min) ||
    Math.abs(zcDisc.h_170p0_um_t50_min - zcDisc.h_169p9_um_t50_min - zcDisc.jump_min) > 1.5e-4
  ) {
    throw new Error('Refusing MCP /checks payload: 170um discontinuity jump_min disagrees with primary operands.');
  }
  if (
    !snap.section_reconciliation.primary_section_sum_equals_total ||
    !snap.section_reconciliation.projection_open_concerns_breakdown.sum_matches_projection_open_concerns
  ) {
    throw new Error('Refusing MCP /checks payload: section_reconciliation totals do not reconcile.');
  }
  const canon = snap.cross_surface_coherence.canonical_surface_view as unknown as Record<string, unknown>;
  if (
    canon.release_generation !== snap.release_generation ||
    canon.registry_sha256 !== snap.registry_sha256 ||
    canon.projection_sha256 !== snap.projection.projection_sha256 ||
    canon.odds_snapshot_sha256 !== receipt.odds_snapshot_sha256_after ||
    canon.live_odds_delta_pp !== 0 ||
    canon.release_authorizing !== false ||
    canon.studies === canon.ceg_studies
  ) {
    throw new Error('Refusing MCP /checks payload: canonical_surface_view disagrees with snapshot header/projection.');
  }
  if (!snap.cross_surface_coherence.bundle_validation.publication_accepted) {
    throw new Error('Refusing MCP /checks payload: export bundle validation was not accepted.');
  }
  if (snap.claim_records.length !== snap.projection.public_rows.length) {
    throw new Error('Refusing MCP /checks payload: claim_records and projection.public_rows length mismatch.');
  }
  const recById = new Map<string, Record<string, unknown>>();
  for (const rec of snap.claim_records) {
    const r = rec as unknown as Record<string, unknown>;
    if (r.live_odds_delta_pp !== 0 || r.odds_mutation_permitted !== false) {
      throw new Error(`Refusing MCP /checks payload: claim ${String(r.claim_id)} violates odds isolation.`);
    }
    const rState = r.state as Record<string, unknown>;
    const rEp = r.evidence_payload as Record<string, unknown>;
    const rInp = r.inputs as Record<string, unknown>;
    const rCfg = (rInp?.configuration ?? {}) as Record<string, unknown>;
    if (rState?.freshness === 'current' && rEp?.assessed_run_key !== r.run_key) {
      throw new Error(
        `Refusing MCP /checks payload: claim ${String(r.claim_id)} evidence_payload.assessed_run_key does not match run_key.`,
      );
    }
    if (
      r.claim_id === 'CLM-S4-EXACT-REG-PINS-001' &&
      rState?.finding === 'matches_spec' &&
      (rCfg.compare_manifest !== true || rCfg.compare_disk !== true)
    ) {
      throw new Error(
        'Refusing MCP /checks payload: CLM-S4-EXACT-REG-PINS-001 cannot claim matches_spec when compare_manifest or compare_disk is disabled.',
      );
    }
    recById.set(String(r.claim_id), r);
  }
  // ASTRA-R03-06: Reconcile Stage 5 transport verification summary & heading against canonical claim_record!
  const exactSec = snap.display_sections.exact_matches_and_verified_transport as unknown as Record<string, unknown>;
  const tvObj = exactSec.transport_verification_summary as Record<string, unknown>;
  const s5ClaimId = String(tvObj.claim_id);
  const s5Rec = recById.get(s5ClaimId);
  if (!s5Rec) {
    throw new Error(`Refusing MCP /checks payload: missing Stage 5 transport claim ${s5ClaimId}.`);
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
  const tc = (tvObj.threshold_contract ?? {}) as Record<string, unknown>;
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
    throw new Error('Refusing MCP /checks payload: Stage 5 threshold_contract version missing or mismatched.');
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
      throw new Error(`Refusing MCP /checks payload: Stage 5 threshold contract conflict on ${k}.`);
    }
  }
  const analyticTol = Number(tc.analytic_tol_min);
  const solverTol = Number(tc.solver_agreement_tol_min);
  const consTol = Number(tc.conservation_tol);
  const nadirMin = Number(tc.bpr15_glucose_nadir_min_mM);
  if (Math.abs(bpr15.nadir_threshold_mM - nadirMin) > 1e-12) {
    throw new Error('Refusing MCP /checks payload: BPR-15 nadir_threshold_mM disagrees with Stage 5 threshold_contract.');
  }
  const s5FailedFromVc = Object.keys(s5Vc)
    .filter((k) => s5Vc[k] !== true)
    .sort();
  const s5AllPassedFromVc = Object.keys(s5Vc).length > 0 && s5FailedFromVc.length === 0;
  const tvFailed = Array.isArray(tvObj.failed_verification_checks)
    ? (tvObj.failed_verification_checks as string[])
    : [];
  if (
    tvObj.all_verification_checks_passed !== s5AllPassedFromVc ||
    tvFailed.length !== s5FailedFromVc.length ||
    tvFailed.some((k, idx) => k !== s5FailedFromVc[idx])
  ) {
    throw new Error(
      'Refusing MCP /checks payload: transport_verification_summary flags disagree with claim verification_checks.',
    );
  }
  // ASTRA-R04-01 & ASTRA-R05-01: Recompute transport_verification_summary diffs and tolerances from active contract.
  const requiredAnalyticIds = [
    'dirichlet_clean_uniform_slab_H120um',
    'robin_10um_fibrin_uniform_slab_H120um',
    'unilateral_top_adiabatic_uniform_slab_H120um',
    'unilateral_top_adiabatic_robin_10um_fibrin_uniform_slab_H120um',
  ];
  const analyticLimits = tvObj.analytic_limits as Array<Record<string, unknown>>;
  if (
    !Array.isArray(analyticLimits) ||
    analyticLimits.length !== requiredAnalyticIds.length ||
    analyticLimits.some((lim, idx) => lim.case_id !== requiredAnalyticIds[idx])
  ) {
    throw new Error('Refusing MCP /checks payload: analytic_limits missing or reordered required cases.');
  }
  let analyticWithinCount = 0;
  for (const lim of analyticLimits) {
    const anT50 = lim.analytic_t50_min;
    const fvmT50 = lim.fvm_nz48_t50_min;
    const absErr = lim.abs_error_min;
    if (
      typeof anT50 !== 'number' ||
      typeof fvmT50 !== 'number' ||
      typeof absErr !== 'number' ||
      !Number.isFinite(anT50) ||
      !Number.isFinite(fvmT50) ||
      !Number.isFinite(absErr)
    ) {
      throw new Error(`Refusing MCP /checks payload: non-finite analytic_limits operand in ${String(lim.case_id)}.`);
    }
    const recompErr = Math.abs(fvmT50 - anT50);
    if (Math.abs(recompErr - absErr) > 1.5e-6 || lim.within_analytic_tol !== (recompErr < analyticTol)) {
      throw new Error(
        `Refusing MCP /checks payload: analytic_limits[${String(lim.case_id)}] error/flag contradicts primary operands or analytic_tol_min.`,
      );
    }
    if (lim.within_analytic_tol === true) {
      analyticWithinCount += 1;
    }
  }
  if (tvObj.analytic_fourier_limits_verified_count !== analyticWithinCount) {
    throw new Error('Refusing MCP /checks payload: analytic_fourier_limits_verified_count mismatch.');
  }
  const fastLim = (tvObj.reaction_limited_fast_diffusion_asymptote ?? {}) as Record<string, unknown>;
  if (
    typeof fastLim.exact_asymptote_t50_min !== 'number' ||
    typeof fastLim.fvm_t50_min !== 'number' ||
    typeof fastLim.abs_error_min !== 'number' ||
    !Number.isFinite(fastLim.exact_asymptote_t50_min) ||
    !Number.isFinite(fastLim.fvm_t50_min) ||
    !Number.isFinite(fastLim.abs_error_min)
  ) {
    throw new Error('Refusing MCP /checks payload: non-finite fast-diffusion asymptote operand.');
  }
  const fastRecompErr = Math.abs(fastLim.fvm_t50_min - fastLim.exact_asymptote_t50_min);
  if (
    Math.abs(fastRecompErr - fastLim.abs_error_min) > 1.5e-6 ||
    fastLim.within_analytic_tol !== (fastRecompErr < analyticTol)
  ) {
    throw new Error('Refusing MCP /checks payload: reaction_limited_fast_diffusion_asymptote contradicts primary operands.');
  }
  const asym = (tvObj.asymmetric_3d_bilayer_spectral_and_bdf2_crosscheck ?? {}) as Record<string, unknown>;
  if (
    typeof asym.openislet_fvm_t50_min !== 'number' ||
    typeof asym.independent_3d_spectral_t50_min !== 'number' ||
    typeof asym.independent_3d_bdf2_t50_min !== 'number' ||
    typeof asym.independent_3d_spectral_t90_min !== 'number' ||
    typeof asym.independent_3d_bdf2_t90_min !== 'number' ||
    typeof asym.t50_abs_diff_min !== 'number' ||
    typeof asym.bdf2_t50_abs_diff_min !== 'number' ||
    !Number.isFinite(asym.openislet_fvm_t50_min) ||
    !Number.isFinite(asym.independent_3d_spectral_t50_min) ||
    !Number.isFinite(asym.independent_3d_bdf2_t50_min) ||
    !Number.isFinite(asym.independent_3d_spectral_t90_min) ||
    !Number.isFinite(asym.independent_3d_bdf2_t90_min) ||
    !Number.isFinite(asym.t50_abs_diff_min) ||
    !Number.isFinite(asym.bdf2_t50_abs_diff_min)
  ) {
    throw new Error('Refusing MCP /checks payload: non-finite asymmetric 3D crosscheck operand.');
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
    throw new Error('Refusing MCP /checks payload: asymmetric 3D bilayer diff/flag contradicts primary operands.');
  }
  const meshConv = (tvObj.mesh_and_bdf2_convergence ?? {}) as Record<string, unknown>;
  if (
    typeof tvObj.max_uniform_spectral_diff_min !== 'number' ||
    typeof tvObj.max_uniform_bdf2_diff_min !== 'number' ||
    !Number.isFinite(tvObj.max_uniform_spectral_diff_min) ||
    !Number.isFinite(tvObj.max_uniform_bdf2_diff_min) ||
    typeof s5Cq.max_uniform_spectral_diff_min !== 'number' ||
    typeof s5Cq.max_uniform_bdf2_diff_min !== 'number' ||
    Math.abs(tvObj.max_uniform_spectral_diff_min - s5Cq.max_uniform_spectral_diff_min) > 1.5e-6 ||
    Math.abs(tvObj.max_uniform_bdf2_diff_min - s5Cq.max_uniform_bdf2_diff_min) > 1.5e-6 ||
    s5Vc.uniform_spectral_t50_agreement_passed !== (tvObj.max_uniform_spectral_diff_min < solverTol) ||
    (s5Vc.uniform_bdf2_t50_agreement_passed === true && !(tvObj.max_uniform_bdf2_diff_min < solverTol)) ||
    tvObj.valid_domain_crosschecks_count !== 6 ||
    meshConv.all_conservation_bounds_passed !== s5Vc.mass_flux_conservation_passed ||
    typeof meshConv.max_independent_bdf2_cum_rel_mbe !== 'number' ||
    !Number.isFinite(meshConv.max_independent_bdf2_cum_rel_mbe) ||
    (meshConv.all_conservation_bounds_passed === true && !(meshConv.max_independent_bdf2_cum_rel_mbe < consTol))
  ) {
    throw new Error('Refusing MCP /checks payload: uniform solver maxima or conservation flags disagree with claim.');
  }
  // ASTRA-R05-02: Reconcile Stage-6 retrospective consumed_fields vs observed_metrics & prose at runtime.
  const s6c1 = recById.get('CLM-STAGE6-RETRO-BETAAIR-NCT02064309');
  const s6c2 = recById.get('CLM-STAGE6-RETRO-PECDIRECT-NCT03163511');
  const s6c3 = recById.get('CLM-STAGE6-RETRO-VX264-NCT05791201');
  if (!s6c1 || !s6c2 || !s6c3) {
    throw new Error('Refusing MCP /checks payload: missing one or more Stage 6 retrospective claim records.');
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
    throw new Error('Refusing MCP /checks payload: Stage 6 Case 1 consumed_fields disagree with observed_metrics or statement.');
  }
  const s6c2Cf = ((s6c2.inputs as Record<string, unknown>)?.consumed_fields ?? {}) as Record<string, unknown>;
  const s6c2Ctx = (s6c2.context ?? {}) as Record<string, unknown>;
  if (
    s6c2Cf.evaluated_product_code !== 'VC-02' ||
    s6c2Cf.systemic_immunosuppression_required !== true ||
    !String(s6c2Ctx.immunosuppression_regimen ?? '').toLowerCase().includes('systemic')
  ) {
    throw new Error('Refusing MCP /checks payload: Stage 6 Case 2 product/regimen consumed_fields disagree with context.');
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
    throw new Error('Refusing MCP /checks payload: Stage 6 Case 3 endpoint/status consumed_fields disagree with observed_metrics or statement.');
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
      throw new Error(`Refusing MCP /checks payload: Stage 6 exposure search denominators invalid on ${String(s6Rec.claim_id)}.`);
    }
  }
  // ASTRA-R04-03: Reconcile public_bundle_latest_decision, release_generation, and CONTRA-01.
  const pubDec = snap.public_bundle_latest_decision;
  if (
    typeof pubDec !== 'string' ||
    !/^DEC-\d{3}$/.test(pubDec) ||
    !snap.release_generation.startsWith(`gen-post-audit-${pubDec.toLowerCase()}-`)
  ) {
    throw new Error('Refusing MCP /checks payload: public_bundle_latest_decision disagrees with release_generation.');
  }
  const c1Rec = recById.get('CLM-S4-CONTRA-01-DEC166-167');
  if (!c1Rec) {
    throw new Error('Refusing MCP /checks payload: missing CLM-S4-CONTRA-01-DEC166-167.');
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
      'Refusing MCP /checks payload: CLM-S4-CONTRA-01 decision reference disagrees with public_bundle_latest_decision.',
    );
  }
  const s5OpenAdv = Array.isArray(s5Rec.open_adverse_findings)
    ? (s5Rec.open_adverse_findings as Array<Record<string, unknown>>).filter((x) => x.status === 'OPEN')
    : [];
  // ASTRA-R06-03: Cross-check exported 240-step cap boolean against Stage-5 claim valid_domain disclosure
  const s5Vd = (s5Ep?.valid_domain ?? {}) as Record<string, unknown>;
  const stepCapNote = String(s5Vd.openislet_solver_step_cap_limitation ?? '');
  const exportedStepCap = retro.transport_model_limitations_and_counterexample.hardcoded_240_step_cap_triggered_at_dt_0p5s;
  const expectedStepCapSubstr = `verified triggered at dt_s=0.5s: ${exportedStepCap ? 'True' : 'False'}`;
  if (!stepCapNote.includes(expectedStepCapSubstr)) {
    throw new Error(
      `Refusing MCP /checks payload: exported hardcoded_240_step_cap_triggered_at_dt_0p5s=${String(exportedStepCap)} contradicts Stage 5 claim valid_domain step-cap disclosure.`,
    );
  }
  // ASTRA-R06-01: Reconcile exported open_prior_adverse_findings 1-to-1 with claim open_adverse_findings (OPEN)
  const exportedOpenAdv = Array.isArray(tvObj.open_prior_adverse_findings)
    ? (tvObj.open_prior_adverse_findings as Array<Record<string, unknown>>)
    : [];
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
      'Refusing MCP /checks payload: transport_verification_summary.open_prior_adverse_findings disagrees with Stage 5 claim open_adverse_findings.',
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
      'Refusing MCP /checks payload: Stage 5 claim fixed model, endpoint, unit, assumption, or ownership descriptor altered.',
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
        'Refusing MCP /checks payload: failing Stage 5 claim cannot carry passing prose or omit failed check identifiers.',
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
        'Refusing MCP /checks payload: passing Stage 5 claim cannot carry failing prose or contradict current check results.',
      );
    }
    if (s5OpenAdv.length > 0) {
      if (
        !s5Prose.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
        !s5Stmt.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
        s5OpenAdv.some((o) => !s5Prose.includes(String(o.finding_id)) || !s5Stmt.includes(String(o.finding_id)))
      ) {
        throw new Error(
          'Refusing MCP /checks payload: Stage 5 passing prose must disclose every undischarged earlier OPEN adverse finding.',
        );
      }
    } else if (
      s5Prose.includes('EARLIER ADVERSE CONCERNS STILL OPEN') ||
      s5Stmt.includes('EARLIER ADVERSE CONCERNS STILL OPEN')
    ) {
      throw new Error(
        'Refusing MCP /checks payload: clean Stage 5 claim with zero OPEN adverse findings cannot report earlier open concerns.',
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
  if (tvObj.verification_status !== expectedVerificationStatus) {
    throw new Error(
      `Refusing MCP /checks payload: transport verification_status=${String(tvObj.verification_status)} != expected ${expectedVerificationStatus}.`,
    );
  }
  if (!s5Verified) {
    const exactTitle = String(exactSec.section_title ?? '');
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
      exactSec.transport_failure_disclosure == null ||
      tvObj.transport_failure_disclosure == null
    ) {
      throw new Error(
        'Refusing MCP /checks payload: non-verified transport state cannot display a verified or contradictory heading or omit failure/open-concern disclosure.',
      );
    }
    if (
      (snap.display_sections.exact_matches_and_verified_transport.claims as unknown as ClaimDisplayCard[]).some(
        (c) => c.claim_id === s5ClaimId,
      )
    ) {
      throw new Error(
        'Refusing MCP /checks payload: failed or open-concern transport claim cannot remain in exact_matches_and_verified_transport.',
      );
    }
  } else if (exactSec.transport_failure_disclosure != null || tvObj.transport_failure_disclosure != null) {
    throw new Error('Refusing MCP /checks payload: verified transport state cannot carry a non-null failure disclosure.');
  }
  const allCards = collectAllDisplayCards(snap);
  if (allCards.length !== recById.size) {
    throw new Error('Refusing MCP /checks payload: display card count disagrees with claim_records.');
  }
  for (const card of allCards) {
    const rec = recById.get(card.claim_id);
    if (!rec) {
      throw new Error(`Refusing MCP /checks payload: display card ${card.claim_id} missing from claim_records.`);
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
      throw new Error(`Refusing MCP /checks payload: display card ${card.claim_id} disagrees with canonical claim_record.`);
    }
  }
  for (const uCard of snap.display_sections.unresolved_live_concerns.claims as unknown as ClaimDisplayCard[]) {
    if (
      (uCard.state.applicability === 'required_applicable' ||
        uCard.state.applicability === 'conditional_applicable' ||
        uCard.state.applicability === 'optional_applicable') &&
      (uCard.state.finding === 'matches_spec' || uCard.state.finding === 'inside_bound') &&
      uCard.state.execution === 'completed' &&
      uCard.state.freshness === 'current' &&
      uCard.open_adverse_count === 0
    ) {
      throw new Error(`Refusing MCP /checks payload: clean favourable card ${uCard.claim_id} inside unresolved_live_concerns.`);
    }
  }
  for (const eCard of snap.display_sections.exact_matches_and_verified_transport.claims as unknown as ClaimDisplayCard[]) {
    if (
      eCard.state.applicability !== 'required_applicable' &&
      eCard.state.applicability !== 'conditional_applicable' &&
      eCard.state.applicability !== 'optional_applicable'
    ) {
      throw new Error(
        `Refusing MCP /checks payload: non-applicable card ${eCard.claim_id} (${eCard.state.applicability}) inside exact_matches_and_verified_transport.`,
      );
    }
  }
}

export function buildConnectorCoherenceView(
  snap: ChecksSnapshotData,
): CoherenceSurfaceView {
  assertMcpSnapshotInvariants(snap);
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
      eligible_quantitative_replays:
        snap.display_sections.where_models_still_miss_and_retrospective_cases.eligible_quantitative_replays,
      original_misses_logged:
        snap.display_sections.where_models_still_miss_and_retrospective_cases.original_misses_logged,
      prospective_registered_predictions:
        snap.display_sections.where_models_still_miss_and_retrospective_cases.prospective_lane.registered_predictions_count,
      exact_and_transport_claims: snap.display_sections.exact_matches_and_verified_transport.claims.length,
      forbidden_arm_gate_pairs:
        snap.display_sections.missing_applicable_evidence_and_withheld.forbidden_arm_gate_pairs.count,
      unlisted_arm_gate_pairs:
        snap.display_sections.missing_applicable_evidence_and_withheld.unlisted_arm_gate_pairs.count,
      studies: snap.study_denominators.ring1_raw_studies,
      ring1_active_deduplicated: snap.study_denominators.ring1_active_deduplicated,
      ring1_active_empirical: snap.study_denominators.ring1_active_empirical,
      ring1_strict_peer_reviewed_empirical: snap.study_denominators.ring1_strict_peer_reviewed_empirical,
      ring1_excluding_flagged_non_empirical_active: Number(
        (snap.study_denominators as unknown as Record<string, unknown>).ring1_excluding_flagged_non_empirical_active ??
          snap.study_denominators.ring1_active_empirical,
      ),
      ring1_excluding_flagged_non_empirical_strict_peer_reviewed: Number(
        (snap.study_denominators as unknown as Record<string, unknown>)
          .ring1_excluding_flagged_non_empirical_strict_peer_reviewed ??
          snap.study_denominators.ring1_strict_peer_reviewed_empirical,
      ),
      ceg_studies: snap.study_denominators.ceg_studies,
      cegStudies: snap.study_denominators.ceg_studies,
    },
    exclusions: [...canon.exclusions],
  };
}

function collectAllDisplayCards(snap: ChecksSnapshotData): ClaimDisplayCard[] {
  const ds = snap.display_sections;
  return [
    ...(ds.unresolved_live_concerns.claims as ClaimDisplayCard[]),
    ...ds.where_models_still_miss_and_retrospective_cases.retrospective_cases.map(
      (rc) => rc.claim_card as ClaimDisplayCard,
    ),
    ...(ds.exact_matches_and_verified_transport.claims as ClaimDisplayCard[]),
    ...(ds.refusal_boundary_demonstrations.claims as ClaimDisplayCard[]),
  ];
}

function formatClaimBullet(card: ClaimDisplayCard): string {
  const s = card.state;
  return (
    `- **${card.claim_id}** [${s.finding} | ${card.evidence_type} | ${s.execution} | ${s.authority}] — ` +
    `${card.subject_id}: ${card.display_prose} (reviewer: ${card.named_reviewer}; odds: +${card.live_odds_delta_pp.toFixed(2)} pp)`
  );
}

function baseMetaBlock(snap: ChecksSnapshotData, view: CoherenceSurfaceView): Record<string, unknown> {
  return {
    schema_version: snap.schema_version,
    package_id: snap.package_id,
    package_slug: snap.package_slug,
    release_generation: view.release_generation,
    registry_sha256: view.registry_sha256,
    projection_sha256: view.projection_sha256,
    snapshot_portable_sha256: snap.portable_payload_sha256,
    odds_snapshot_sha256: snap.odds_isolation_receipt.odds_snapshot_sha256_after,
    odds_unchanged: snap.odds_isolation_receipt.odds_unchanged,
    live_odds_delta_pp: snap.live_odds_delta_pp,
    release_authorizing: snap.release_authorizing,
    gpu_spend_usd: snap.gpu_spend_usd,
    coverage_display: snap.projection.coverage_display,
    studies: view.studies,
    ceg_studies: view.ceg_studies,
    study_denominators: snap.study_denominators,
    counts: view.counts,
    exclusions: view.exclusions,
    replay_banner: snap.display_sections.where_models_still_miss_and_retrospective_cases.replay_banner,
    section_reconciliation: snap.section_reconciliation,
  };
}

function standardNotes(snap: ChecksSnapshotData): string[] {
  const sd = snap.study_denominators;
  const sdRec = sd as unknown as Record<string, unknown>;
  const nonEmp = (sdRec.non_empirical_scope_limit_reconciliation ?? null) as
    | {
        flagged_study_ids?: string[];
        excluding_flagged_non_empirical_active_count?: number;
        excluding_flagged_non_empirical_strict_peer_reviewed_count?: number;
      }
    | null;
  const flaggedIds = Array.isArray(nonEmp?.flagged_study_ids) ? nonEmp.flagged_study_ids : [];
  const exclActive =
    typeof nonEmp?.excluding_flagged_non_empirical_active_count === 'number'
      ? nonEmp.excluding_flagged_non_empirical_active_count
      : sd.ring1_active_empirical;
  const exclStrict =
    typeof nonEmp?.excluding_flagged_non_empirical_strict_peer_reviewed_count === 'number'
      ? nonEmp.excluding_flagged_non_empirical_strict_peer_reviewed_count
      : sd.ring1_strict_peer_reviewed_empirical;
  const nonEmpClause =
    flaggedIds.length > 0
      ? `; excluding ${flaggedIds.length} flagged non-empirical computational studies (${flaggedIds.join(', ')}) yields ${exclActive}/${exclStrict}, conditional on other exclusions without proving every remaining paper empirical`
      : '';
  return [
    `Odds isolation: +${snap.live_odds_delta_pp.toFixed(2)} pp live computational odds delta; release_authorizing = ${String(snap.release_authorizing)}; none of the candidate designs has been tested in a wet lab yet.`,
    `Separated denominators: Ring-1 corpus (${sd.ring1_raw_studies} raw / ${sd.ring1_active_deduplicated} active deduplicated / source-reported ${sd.ring1_active_empirical} active empirical & ${sd.ring1_strict_peer_reviewed_empirical} strict peer-reviewed${nonEmpClause}) is strictly separate from the historical Checks v1 snapshot of the CEG (${sd.ceg_studies} total / ${sd.ceg_empirical_primary_studies} empirical primary).`,
    `Pinned digests: snapshot ${snap.portable_payload_sha256.slice(0, 16)}, projection ${snap.projection.projection_sha256.slice(0, 16)}, registry ${snap.registry_sha256.slice(0, 16)}.`,
  ];
}

interface TransportFailureDisclosure {
  claim_id: string;
  finding: string;
  failed_verification_checks: string[];
  summary: string;
  claim_statement: string;
  anchor: string;
  primary_section: string;
}

function getTransportFailureDisclosure(snap: ChecksSnapshotData): TransportFailureDisclosure | null {
  const exactRec = snap.display_sections.exact_matches_and_verified_transport as unknown as Record<string, unknown>;
  const tvRec = exactRec.transport_verification_summary as Record<string, unknown>;
  const raw = (exactRec.transport_failure_disclosure ?? tvRec.transport_failure_disclosure ?? null) as
    | TransportFailureDisclosure
    | null;
  if (raw && typeof raw === 'object' && typeof raw.claim_id === 'string') {
    return raw;
  }
  return null;
}

/** Shared 4-state transport display distinction (ASTRA-R07-01): reserves 'current_failed'
 *  strictly for an actual failed comparison; passing comparisons with earlier OPEN findings
 *  render as 'open_prior_concerns' (never 'FAILED'). */
export type TransportDisplayMode = 'verified' | 'current_failed' | 'open_prior_concerns' | 'stale';

export function getTransportDisplayMode(snap: ChecksSnapshotData): TransportDisplayMode {
  const exact = snap.display_sections.exact_matches_and_verified_transport;
  const tv = exact.transport_verification_summary;
  const tvRec = tv as unknown as Record<string, unknown>;
  if (tvRec.verification_status === 'withheld_stale_reassessment') {
    return 'stale';
  }
  if (!tv.all_verification_checks_passed) {
    return 'current_failed';
  }
  const openPrior = Array.isArray(tvRec.open_prior_adverse_findings)
    ? (tvRec.open_prior_adverse_findings as unknown[])
    : [];
  if (openPrior.length > 0 || getTransportFailureDisclosure(snap) !== null) {
    return 'open_prior_concerns';
  }
  return 'verified';
}

function formatDesignsBreakdownPhrase(snap: ChecksSnapshotData): string {
  const dc = snap.design_catalog_summary;
  const publishedDesignsCount = dc.registry_open_core_public_families_count + dc.reference_family_count;
  return (
    `${publishedDesignsCount} published designs (` +
    `${dc.registry_open_core_public_families_count} public Open families, ` +
    `${dc.reference_family_count} Reference designs) + ` +
    `${dc.registry_open_staged_followons_count} conditional Tier-2 Open follow-on arms = ` +
    `${dc.total_arms} topology arms`
  );
}

function formatThresholdNumber(val: number, minDecimals = 2): string {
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

function formatTransportSummaryBlock(snap: ChecksSnapshotData): string {
  const exact = snap.display_sections.exact_matches_and_verified_transport;
  const tv = exact.transport_verification_summary;
  const tvRec = tv as unknown as Record<string, unknown>;
  const asym = tv.asymmetric_3d_bilayer_spectral_and_bdf2_crosscheck;
  const asymRec = asym as unknown as Record<string, unknown>;
  const fast = tv.reaction_limited_fast_diffusion_asymptote;
  const disclosure = getTransportFailureDisclosure(snap);
  const failedChecks = Array.isArray(tvRec.failed_verification_checks)
    ? (tvRec.failed_verification_checks as string[])
    : [];
  const openPrior = Array.isArray(tvRec.open_prior_adverse_findings)
    ? (tvRec.open_prior_adverse_findings as Array<{
        finding_id: string;
        origin_assessment_key: string;
        display_note: string;
      }>)
    : [];
  const tcRec = (tvRec.threshold_contract ?? {}) as Record<string, unknown>;
  const analyticTolDisp =
    typeof tcRec.analytic_tol_min === 'number' ? formatThresholdNumber(tcRec.analytic_tol_min, 2) : 'n/a';
  const solverTolDisp =
    typeof tcRec.solver_agreement_tol_min === 'number'
      ? formatThresholdNumber(tcRec.solver_agreement_tol_min, 2)
      : 'n/a';
  const tcVerDisp = typeof tcRec.contract_version === 'string' ? tcRec.contract_version : 'unknown';
  const transportMode = getTransportDisplayMode(snap);
  const currentChecksFailed = transportMode === 'current_failed';
  const hasOpenPriorConcerns = openPrior.length > 0;
  const isStale = transportMode === 'stale';
  const limitLines = (tv.analytic_limits as unknown as Array<{
    case_id: string;
    analytic_t50_min: number;
    fvm_nz48_t50_min: number;
    abs_error_min: number;
    within_analytic_tol: boolean;
  }>)
    .map(
      (l) =>
        `- \`${l.case_id}\`: analytic t50 = ${l.analytic_t50_min.toFixed(6)} min, FVM (nz=48) = ${l.fvm_nz48_t50_min.toFixed(4)} min, abs diff = ${l.abs_error_min.toFixed(6)} min (within ${analyticTolDisp} min tol: ${String(l.within_analytic_tol)})`,
    )
    .join('\n');
  const maxSpec =
    typeof tvRec.max_uniform_spectral_diff_min === 'number'
      ? tvRec.max_uniform_spectral_diff_min.toFixed(6)
      : 'n/a';
  const maxBdf2 =
    typeof tvRec.max_uniform_bdf2_diff_min === 'number'
      ? tvRec.max_uniform_bdf2_diff_min.toFixed(6)
      : 'n/a';
  const asymBdf2Diff =
    typeof asymRec.bdf2_t50_abs_diff_min === 'number'
      ? asymRec.bdf2_t50_abs_diff_min.toFixed(6)
      : 'n/a';
  const fastRec = fast as unknown as {
    exact_asymptote_t50_min: number;
    fvm_t50_min: number;
    abs_error_min: number;
    within_analytic_tol: boolean;
  };
  let heading: string;
  if (currentChecksFailed) {
    heading = `## Stage 5 synthetic transport verification — FAILED (${failedChecks.join(', ') || disclosure?.finding || 'adverse_concern'}; see unresolved ${disclosure?.claim_id ?? tv.claim_id})\n`;
  } else if (isStale) {
    heading = `## Stage 5 synthetic transport verification — STALE (${tv.claim_id}; see unresolved)\n`;
  } else if (hasOpenPriorConcerns) {
    heading = `## Stage 5 synthetic transport verification — CURRENT COMPARISON PASSED WITH ${openPrior.length} EARLIER OPEN ADVERSE CONCERN(S) (see unresolved ${tv.claim_id})\n`;
  } else {
    heading = `## Stage 5 synthetic transport verification (${tv.analytic_fourier_limits_verified_count} analytic limits + 3D spectral/BDF2; verified within ${tcVerDisp} tolerances)\n`;
  }
  const failureLine = currentChecksFailed
    ? `- **VERIFICATION FAILURE (${disclosure?.claim_id ?? tv.claim_id} [${disclosure?.finding ?? 'adverse_concern'}]):** ${disclosure?.summary ?? 'Independent transport verification failed.'} Failed checks: ${failedChecks.join(', ') || 'open_adverse_concern'}. Routed to section \`unresolved\` (${disclosure?.anchor ?? '#' + tv.claim_id.toLowerCase()}).\n`
    : '';
  const openPriorBlock = hasOpenPriorConcerns
    ? `### Open adverse findings (${openPrior.length}; explicit LinkedDisposition required)\n` +
      openPrior
        .map(
          (item) =>
            `- **${item.finding_id}** (origin assessment \`${item.origin_assessment_key.slice(0, 12)}\`): ${item.display_note}`,
        )
        .join('\n') +
      `\n- Routed to section \`unresolved\` (${disclosure?.anchor ?? '#' + tv.claim_id.toLowerCase()}).\n`
    : '';
  return (
    heading +
    failureLine +
    openPriorBlock +
    `- Current numerical comparison (${String(tv.all_verification_checks_passed ? 'all 18 checks passed' : 'FAILED')}) under active threshold contract \`${tcVerDisp}\` (analytic_tol=${analyticTolDisp} min, solver_tol=${solverTolDisp} min)\n` +
    `${limitLines}\n` +
    `- \`reaction_limited_fast_diffusion_asymptote_1000xD\`: exact = ${fastRec.exact_asymptote_t50_min.toFixed(6)} min, FVM = ${fastRec.fvm_t50_min.toFixed(4)} min, abs diff = ${fastRec.abs_error_min.toFixed(6)} min (within ${analyticTolDisp} min tol: ${String(fastRec.within_analytic_tol)})\n` +
    `- Uniform independent solver max diffs: spectral = ${maxSpec} min, BDF2 = ${maxBdf2} min (solver_tol=${solverTolDisp} min)\n` +
    `- Asymmetric 3D bilayer cross-check: FVM t50 = ${asym.openislet_fvm_t50_min.toFixed(4)} min, independent 3D spectral = ${asym.independent_3d_spectral_t50_min.toFixed(6)} min, independent 3D BDF2 = ${asym.independent_3d_bdf2_t50_min.toFixed(6)} min (spectral diff ${asym.t50_abs_diff_min.toFixed(6)} min, BDF2 diff ${asymBdf2Diff} min; steady-state rel MBE ${asym.ss_rel_mass_balance_error.toExponential(3)}).\n`
  );
}

function formatOriginalMissesBlock(snap: ChecksSnapshotData): string {
  const retro = snap.display_sections.where_models_still_miss_and_retrospective_cases;
  return (
    `## Logged original misses (${retro.original_misses_logged}; permanently retained)\n` +
    retro.original_misses
      .map(
        (m) =>
          `- **${m.miss_id}** (${m.programme_name}, ${m.linked_cohort_id}, \`${m.miss_category}\`): ${m.description} [source: ${m.source_locator}]`,
      )
      .join('\n')
  );
}

export function getPreLabChecks(
  opts: GetPreLabChecksOptions,
  snap: ChecksSnapshotData,
): ChecksAnswer {
  assertMcpSnapshotInvariants(snap);
  const view = buildConnectorCoherenceView(snap);
  const meta = baseMetaBlock(snap, view);
  const notes = standardNotes(snap);
  const ds = snap.display_sections;
  const allCards = collectAllDisplayCards(snap);
  const oddsStr = `+${snap.live_odds_delta_pp.toFixed(2)} pp`;

  if (opts.section !== undefined && !CHECKS_SECTIONS.includes(opts.section)) {
    return {
      summary: `Unknown /checks section "${String(opts.section)}".`,
      body: `Valid sections: ${CHECKS_SECTIONS.join(', ')}.`,
      data: { ...meta, problem: `Unknown section "${String(opts.section)}"` },
      notes,
      isError: true,
    };
  }

  if (opts.evidence_type !== undefined && !CHECKS_EVIDENCE_TYPES.includes(opts.evidence_type)) {
    return {
      summary: `Unknown evidence_type "${String(opts.evidence_type)}".`,
      body: `Valid evidence types: ${CHECKS_EVIDENCE_TYPES.join(', ')}.`,
      data: { ...meta, problem: `Unknown evidence_type "${String(opts.evidence_type)}"` },
      notes,
      isError: true,
    };
  }

  const allArms = [...snap.design_catalog_summary.open_family, ...snap.design_catalog_summary.reference_family];
  const unres = ds.unresolved_live_concerns;
  const miss = ds.missing_applicable_evidence_and_withheld;
  const retro = ds.where_models_still_miss_and_retrospective_cases;
  const exact = ds.exact_matches_and_verified_transport;
  const probes = ds.refusal_boundary_demonstrations;
  const c3 = miss.rule_c3_excluded_noncommercial_policy;

  const sectionCardPool = (sec: ChecksSection): ClaimDisplayCard[] | null => {
    switch (sec) {
      case 'all':
        return allCards;
      case 'unresolved':
        return unres.claims as unknown as ClaimDisplayCard[];
      case 'where_models_miss':
        return retro.retrospective_cases.map((rc) => rc.claim_card as unknown as ClaimDisplayCard);
      case 'exact_and_transport':
        return exact.claims as unknown as ClaimDisplayCard[];
      case 'refusal_demos':
        return probes.claims as unknown as ClaimDisplayCard[];
      case 'missing_and_withheld':
      case 'designs':
        return null;
    }
  };

  // Validate design upfront whenever supplied so invalid design NEVER gets silently ignored!
  let resolvedArm: (typeof allArms)[number] | null = null;
  if (opts.design !== undefined) {
    const resolved = resolveChecksArmId(opts.design);
    if (!resolved) {
      return {
        summary: `Unknown published design "${opts.design}".`,
        body: `Published arms (${PUBLISHED_ARM_IDS.length}): ${PUBLISHED_ARM_IDS.join(', ')}.`,
        data: { ...meta, problem: `Unknown design "${opts.design}"` },
        notes,
        isError: true,
      };
    }
    const foundArm = allArms.find((a) => a.canonical_id === resolved) ?? null;
    if (!foundArm) {
      return {
        summary: `Design "${resolved}" is missing from the snapshot design catalog.`,
        body: `Available arms: ${allArms.map((a) => a.canonical_id).join(', ')}.`,
        data: { ...meta, problem: `Missing design "${resolved}"` },
        notes,
        isError: true,
      };
    }
    resolvedArm = foundArm;
  }

  // ASTRA-R01-18: Single-claim lookup by claim_id applies ALL supplied filters jointly
  // (claim_id + design + section + evidence_type), failing closed on any incompatibility!
  if (opts.claim_id !== undefined) {
    if (typeof opts.claim_id !== 'string' || !opts.claim_id.trim()) {
      return {
        summary: `Invalid claim_id "${String(opts.claim_id)}".`,
        body: `Known claim_ids (${allCards.length}): ${allCards.map((c) => c.claim_id).join(', ')}.`,
        data: { ...meta, problem: `Invalid claim_id "${String(opts.claim_id)}"` },
        notes,
        isError: true,
      };
    }
    const wanted = opts.claim_id.trim();
    const match = allCards.find((c) => c.claim_id.toLowerCase() === wanted.toLowerCase());
    if (!match) {
      return {
        summary: `No /checks v1 claim record matches "${wanted}".`,
        body: `Known claim_ids (${allCards.length}): ${allCards.map((c) => c.claim_id).join(', ')}.`,
        data: { ...meta, problem: `Unknown claim_id "${wanted}"` },
        notes,
        isError: true,
      };
    }
    if (opts.section !== undefined && opts.section !== 'all') {
      const secPool = sectionCardPool(opts.section);
      if (secPool === null || !secPool.some((c) => c.claim_id === match.claim_id)) {
        return {
          summary: `Claim "${match.claim_id}" is not in section "${opts.section}" (it belongs to "${match.primary_section}").`,
          body: `Incompatible filter combination: claim_id="${match.claim_id}" does not match section="${opts.section}".`,
          data: {
            ...meta,
            problem: `Incompatible section "${opts.section}" for claim_id "${match.claim_id}"`,
            section: opts.section,
            claim_id: match.claim_id,
          },
          notes,
          isError: true,
        };
      }
    }
    if (resolvedArm !== null && !match.linked_canonical_arms.includes(resolvedArm.canonical_id)) {
      return {
        summary: `Claim "${match.claim_id}" is not bound to design "${resolvedArm.canonical_id}".`,
        body: `Incompatible filter combination: claim_id="${match.claim_id}" is linked to [${match.linked_canonical_arms.join(', ') || 'none'}], not "${resolvedArm.canonical_id}".`,
        data: {
          ...meta,
          problem: `Incompatible design "${resolvedArm.canonical_id}" for claim_id "${match.claim_id}"`,
          design: resolvedArm.canonical_id,
          claim_id: match.claim_id,
        },
        notes,
        isError: true,
      };
    }
    if (opts.evidence_type !== undefined && match.evidence_type !== opts.evidence_type) {
      return {
        summary: `Claim "${match.claim_id}" has evidence_type "${match.evidence_type}", not "${opts.evidence_type}".`,
        body: `Remove the conflicting evidence_type filter or query evidence_type="${match.evidence_type}".`,
        data: {
          ...meta,
          problem: `Conflicting evidence_type for ${match.claim_id}`,
          claim_id: match.claim_id,
          requested_evidence_type: opts.evidence_type,
          actual_evidence_type: match.evidence_type,
        },
        notes,
        isError: true,
      };
    }
    return {
      summary: `${match.claim_id} (${match.state.finding}; ${match.evidence_type}; section ${match.primary_section}): ${match.display_prose}`,
      body:
        `# ${match.claim_id}\n\n` +
        `**Subject:** ${match.subject_id} (${match.subject_type})\n` +
        `**Linked canonical arms:** ${match.linked_canonical_arms.length ? match.linked_canonical_arms.join(', ') : 'Repository/programme-scoped (not single-arm)'}\n` +
        `**Synthetic refusal probe:** ${String(match.is_refusal_boundary_probe)}\n` +
        `**State:** applicability=${match.state.applicability}, execution=${match.state.execution}, finding=${match.state.finding}, freshness=${match.state.freshness}, authority=${match.state.authority}\n` +
        `**Statement:** ${match.claim_statement}\n` +
        `**Owner / Reviewer:** ${match.owning_source} / ${match.named_reviewer}\n` +
        `**Decision it may change:** ${match.decision_it_may_change}\n` +
        `**Odds delta:** +${match.live_odds_delta_pp.toFixed(2)} pp (release_authorizing=${String(snap.release_authorizing)})\n`,
      data: {
        ...meta,
        ...(opts.section ? { section: opts.section } : {}),
        ...(resolvedArm ? { design: resolvedArm } : {}),
        ...(opts.evidence_type ? { evidence_type: opts.evidence_type } : {}),
        claim: match,
      },
      notes,
    };
  }

  // ASTRA-R01-18: Single-arm lookup applies design + section + evidence_type jointly!
  if (resolvedArm !== null) {
    const arm = resolvedArm;
    const reqSec: ChecksSection = opts.section ?? 'all';
    if (reqSec === 'missing_and_withheld') {
      return {
        summary: `Section "missing_and_withheld" is a repository-wide structural catalog and cannot be filtered by design "${arm.canonical_id}".`,
        body: `Combine design with section in: all, designs, unresolved, where_models_miss, exact_and_transport, or refusal_demos.`,
        data: {
          ...meta,
          section: reqSec,
          design: arm.canonical_id,
          problem: `Incompatible section "${reqSec}" with design "${arm.canonical_id}"`,
        },
        notes,
        isError: true,
      };
    }
    if (reqSec === 'designs' && opts.evidence_type !== undefined) {
      return {
        summary: `Section "designs" is a design-family catalog without per-claim evidence_type filtering.`,
        body: `Combine design + evidence_type with section in: all, unresolved, where_models_miss, exact_and_transport, or refusal_demos.`,
        data: {
          ...meta,
          section: reqSec,
          design: arm.canonical_id,
          evidence_type: opts.evidence_type,
          problem: `evidence_type not applicable to section "${reqSec}"`,
        },
        notes,
        isError: true,
      };
    }
    const basePool: ClaimDisplayCard[] =
      reqSec === 'all' || reqSec === 'designs' ? allCards : (sectionCardPool(reqSec) ?? []);
    const armBound = basePool.filter(
      (c) =>
        c.linked_canonical_arms.includes(arm.canonical_id) &&
        (opts.evidence_type === undefined || c.evidence_type === opts.evidence_type),
    );
    const relatedLive = armBound.filter((c) => !c.is_refusal_boundary_probe);
    const relatedProbes = armBound.filter((c) => c.is_refusal_boundary_probe);
    const filterTags: string[] = [];
    if (opts.section !== undefined && opts.section !== 'all') filterTags.push(`section=${opts.section}`);
    if (opts.evidence_type !== undefined) filterTags.push(`evidence_type=${opts.evidence_type}`);
    const filterSuffix = filterTags.length ? ` (filtered by ${filterTags.join(', ')})` : '';
    return {
      summary:
        `${arm.canonical_id} (${arm.tier_label}; active product ${arm.product_id}): allowed routes ${arm.allowed_routes.join(', ')} (home ${arm.home_route}); ` +
        `${arm.gate_counts_27.required_base} required base, ${arm.gate_counts_27.forbidden} forbidden, and ${arm.gate_counts_27.unclassified_in_arm_record} unlisted gates in the 27-gate Stage-0 matrix; ` +
        `${relatedLive.length} arm-bound live record(s) and ${relatedProbes.length} separated refusal-boundary probe(s)${filterSuffix}; ${oddsStr} odds impact.`,
      body:
        `# ${arm.canonical_id} · ${arm.tier_label}\n\n` +
        `- **Active product ID:** \`${arm.product_id}\`\n` +
        `- **Stage:** ${arm.stage_label}\n` +
        `- **Allowed routes:** ${arm.allowed_routes.join(', ')} (home: ${arm.home_route})\n` +
        `- **27-gate counts:** ${arm.gate_counts_27.required_base} required base, ${arm.gate_counts_27.forbidden} forbidden, ${arm.gate_counts_27.unclassified_in_arm_record} unlisted\n` +
        (arm.licence_status ? `- **Licence / policy note:** ${arm.licence_status}\n` : '') +
        (arm.gating_condition ? `- **Gating condition:** ${arm.gating_condition}\n` : '') +
        `\n## Arm-bound live /checks v1 records (${relatedLive.length})${filterSuffix}\n` +
        (relatedLive.length
          ? relatedLive.map(formatClaimBullet).join('\n')
          : '- No matching arm-bound live record in this filter scope.') +
        `\n\n## Separated refusal-boundary guard probes (${relatedProbes.length}; synthetic, not live discrepancies)\n` +
        (relatedProbes.length
          ? relatedProbes.map(formatClaimBullet).join('\n')
          : '- None in this filter scope.'),
      data: {
        ...meta,
        section: reqSec,
        design: arm,
        ...(opts.evidence_type ? { evidence_type: opts.evidence_type } : {}),
        claims: armBound,
        related_claims: relatedLive,
        related_live_claims: relatedLive,
        related_refusal_boundary_probes: relatedProbes,
      },
      notes,
    };
  }

  const section: ChecksSection = opts.section ?? 'all';

  // Combined section + evidence_type filtering (or standalone evidence_type across all claims)
  if (opts.evidence_type !== undefined) {
    if (section === 'missing_and_withheld' || section === 'designs') {
      return {
        summary: `Section "${section}" is a structural catalog without per-claim evidence_type filtering.`,
        body: `Combine evidence_type with one of: all, unresolved, where_models_miss, exact_and_transport, refusal_demos, or omit section.`,
        data: { ...meta, section, evidence_type: opts.evidence_type, problem: `evidence_type not applicable to section "${section}"` },
        notes,
        isError: true,
      };
    }
    const sectionPool: ClaimDisplayCard[] =
      section === 'all'
        ? allCards
        : section === 'unresolved'
          ? (unres.claims as ClaimDisplayCard[])
          : section === 'where_models_miss'
            ? retro.retrospective_cases.map((rc) => rc.claim_card as ClaimDisplayCard)
            : section === 'exact_and_transport'
              ? (exact.claims as ClaimDisplayCard[])
              : (probes.claims as ClaimDisplayCard[]);
    const filtered = sectionPool.filter((c) => c.evidence_type === opts.evidence_type);
    const scopeText = section === 'all' ? `${allCards.length} /checks v1 claim records` : `section "${section}" (${sectionPool.length} records)`;
    return {
      summary:
        `${filtered.length} of ${scopeText} have evidence_type "${opts.evidence_type}". ` +
        `Snapshot ${snap.portable_payload_sha256.slice(0, 12)} (${snap.projection.coverage_display}; ${oddsStr} odds impact).`,
      body:
        `# /checks v1 records (section=${section}, evidence_type=${opts.evidence_type})\n\n` +
        (filtered.length ? filtered.map(formatClaimBullet).join('\n') : '- No matching records in this scope.'),
      data: { ...meta, section, evidence_type: opts.evidence_type, claims: filtered },
      notes,
    };
  }

  if (section === 'unresolved') {
    return {
      summary:
        `${unres.claims_count} live unresolved /checks v1 records (${unres.subgroups.map((g) => `${g.subgroup_id}=${g.count}`).join(', ')}); ` +
        `${probes.claims_count} synthetic refusal-boundary probes are separated out. Odds impact: ${oddsStr}.`,
      body:
        `# ${unres.section_title}\n\n${unres.section_summary}\n\n` +
        unres.subgroups
          .map((g) => `## ${g.title} (${g.count})\n` + (g.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n'))
          .join('\n\n'),
      data: { ...meta, section, unresolved_live_concerns: unres },
      notes,
    };
  }

  if (section === 'missing_and_withheld') {
    return {
      summary:
        `${miss.forbidden_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} forbidden and ` +
        `${miss.unlisted_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} unlisted arm-gate pairs, ` +
        `${miss.fasta_registry_pins.pinned_in_blueprint_spec_registry_count}/${miss.fasta_registry_pins.tracked_fasta_count} FASTAs pinned in registry, ` +
        `CellGemma column withheld (${miss.withheld_cellgemma_column.linked_guardrail_id}), ` +
        `prior GPU runs archived unverified here, and Rule C3 non-commercial resources excluded with ` +
        `${c3.public_rows_emitted} public rows / ${c3.public_counts_emitted} counts.`,
      body:
        `# ${miss.section_title}\n\n${miss.section_summary}\n\n` +
        `- **Forbidden arm-gate pairs:** ${miss.forbidden_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} (${miss.forbidden_arm_gate_pairs.share_pct.toFixed(2)}%)\n` +
        `- **Unlisted arm-gate pairs:** ${miss.unlisted_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs}\n` +
        `- **FASTA registry pins:** ${miss.fasta_registry_pins.pinned_in_blueprint_spec_registry_count}/${miss.fasta_registry_pins.tracked_fasta_count}\n` +
        `- **Withheld CellGemma column:** ${miss.withheld_cellgemma_column.disposition}\n` +
        `- **Archived unverified GPU runs:** ${miss.archived_unverified_gpu_runs.explanation}\n` +
        `- **Rule C3 quarantine policy:** ${c3.public_rows_emitted} public rows, ${c3.public_counts_emitted} counts, ${c3.private_hashes_emitted} private hashes, ${c3.derived_statuses_emitted} derived statuses.\n`,
      data: { ...meta, section, missing_applicable_evidence_and_withheld: miss },
      notes,
    };
  }

  if (section === 'where_models_miss') {
    return {
      summary:
        `${retro.replay_banner} (${retro.eligible_quantitative_replays} eligible quantitative replays across ${retro.distinct_cohorts_represented} distinct clinical cohorts; ` +
        `${retro.original_misses_logged} original misses permanently logged; prospective lane has ${retro.prospective_lane.registered_predictions_count} registered predictions).`,
      body:
        `# ${retro.section_title}\n\n` +
        `**Banner:** ${retro.replay_banner}\n\n` +
        `## Worked retrospective cases (${retro.retrospective_cases.length})\n` +
        retro.retrospective_cases
          .map(
            (rc) =>
              `- **${rc.display_name}** (${rc.linked_cohort_id}): ${rc.eligibility_status}; ` +
              `quantitative_replay_eligible=${String(rc.quantitative_replay_eligible)}; ` +
              `misses=${rc.original_misses_count}`,
          )
          .join('\n') +
        `\n\n${formatOriginalMissesBlock(snap)}\n\n` +
        `## Stage 5 equal-half-time counterexample\n` +
        `${retro.transport_model_limitations_and_counterexample.bpr15_equal_half_time_counterexample.takeaway}\n` +
        `- 170 um z_c_um=None discontinuity: +${retro.transport_model_limitations_and_counterexample.piecewise_zc_default_discontinuity_at_170um.jump_min.toFixed(4)} min\n` +
        `\n## Prospective pre-commitment lane\n` +
        `Registered predictions: ${retro.prospective_lane.registered_predictions_count} (${retro.prospective_lane.registration_gate_status}).\n`,
      data: { ...meta, section, where_models_still_miss_and_retrospective_cases: retro },
      notes,
    };
  }

  if (section === 'designs') {
    const designsBreakdown = formatDesignsBreakdownPhrase(snap);
    return {
      summary:
        `${designsBreakdown}: Open track (${snap.design_catalog_summary.open_family.map((a) => a.canonical_id).join(', ')}) ` +
        `and Reference track (${snap.design_catalog_summary.reference_family.map((a) => a.canonical_id).join(', ')}), ` +
        `each with explicit tier/stage labels and zero rankings.`,
      body:
        `# Published designs & Stage-0 topology arms (${designsBreakdown})\n\n` +
        `## Open design family (${snap.design_catalog_summary.registry_open_core_public_families_count} public Open families + ${snap.design_catalog_summary.registry_open_staged_followons_count} conditional Tier-2 Open follow-on arms)\n` +
        snap.design_catalog_summary.open_family
          .map((a) => `- **${a.canonical_id}** (\`${a.product_id}\`) — ${a.tier_label} | ${a.stage_label}; routes: ${a.allowed_routes.join(', ')}`)
          .join('\n') +
        `\n\n## Reference design family (${snap.design_catalog_summary.reference_family_count} Reference designs)\n` +
        snap.design_catalog_summary.reference_family
          .map((a) => `- **${a.canonical_id}** (\`${a.product_id}\`) — ${a.tier_label} | ${a.stage_label}; routes: ${a.allowed_routes.join(', ')}`)
          .join('\n'),
      data: { ...meta, section, design_catalog_summary: snap.design_catalog_summary },
      notes,
    };
  }

  if (section === 'exact_and_transport') {
    const tv = exact.transport_verification_summary;
    const tvRec = tv as unknown as Record<string, unknown>;
    const disclosure = getTransportFailureDisclosure(snap);
    const failedChecks = Array.isArray(tvRec.failed_verification_checks)
      ? (tvRec.failed_verification_checks as string[])
      : [];
    const openPrior = Array.isArray(tvRec.open_prior_adverse_findings)
      ? (tvRec.open_prior_adverse_findings as Array<{
          finding_id: string;
          origin_assessment_key: string;
          display_note: string;
        }>)
      : [];
    const mode = getTransportDisplayMode(snap);
    const claimId = disclosure?.claim_id ?? tv.claim_id;
    const findingStr = disclosure?.finding ?? (mode === 'current_failed' ? 'adverse_concern' : 'unresolved');
    const anchorStr = disclosure?.anchor ?? `#${claimId.toLowerCase()}`;
    const summaryText =
      disclosure?.summary ??
      (mode === 'current_failed'
        ? 'Stage 5 independent transport verification failed.'
        : mode === 'stale'
          ? 'Stage 5 transport verification is stale pending reassessment.'
          : 'Current Stage 5 transport checks passed, with earlier OPEN adverse concerns still undischarged.');

    if (mode === 'current_failed') {
      const failedClause = failedChecks.length > 0 ? `, failed checks: ${failedChecks.join(', ')}` : '';
      const failedBullet = failedChecks.length > 0 ? `- **Failed verification checks:** ${failedChecks.join(', ')}\n` : '';
      return {
        summary:
          `${exact.claims.length} exact specification match record(s); Stage 5 transport verification FAILED ` +
          `(${claimId}, finding=${findingStr}${failedClause} — moved to section "unresolved" at ${anchorStr}). ` +
          `Strictly non-authorizing (synthetic_model_evidence=${String(exact.synthetic_model_evidence)}; ${oddsStr} odds impact).`,
        body:
          `# ${exact.section_title}\n\n` +
          `**TRANSPORT VERIFICATION FAILED (${claimId} · ${findingStr}):** ${summaryText}\n` +
          failedBullet +
          `- **Unresolved register link:** section \`unresolved\` (${anchorStr})\n\n` +
          `${exact.epistemic_scope_note}\n\n` +
          (exact.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n') +
          `\n\n${formatTransportSummaryBlock(snap)}`,
        data: {
          ...meta,
          section,
          transport_display_mode: mode,
          transport_verification_status: tvRec.verification_status ?? 'failed_independent_verification',
          transport_failure_disclosure: disclosure,
          exact_matches_and_verified_transport: exact,
        },
        notes,
      };
    }

    if (mode === 'stale') {
      const failedBullet = failedChecks.length > 0 ? `- **Failed verification checks:** ${failedChecks.join(', ')}\n` : '';
      return {
        summary:
          `${exact.claims.length} exact specification match record(s); Stage 5 transport verification STALE ` +
          `(${claimId}, finding=${findingStr} — moved to section "unresolved" at ${anchorStr} pending reassessment). ` +
          `Strictly non-authorizing (synthetic_model_evidence=${String(exact.synthetic_model_evidence)}; ${oddsStr} odds impact).`,
        body:
          `# ${exact.section_title}\n\n` +
          `**TRANSPORT VERIFICATION STALE (${claimId} · ${findingStr}):** ${summaryText}\n` +
          failedBullet +
          `- **Unresolved register link:** section \`unresolved\` (${anchorStr})\n\n` +
          `${exact.epistemic_scope_note}\n\n` +
          (exact.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n') +
          `\n\n${formatTransportSummaryBlock(snap)}`,
        data: {
          ...meta,
          section,
          transport_display_mode: mode,
          transport_verification_status: 'withheld_stale_reassessment',
          transport_failure_disclosure: disclosure,
          exact_matches_and_verified_transport: exact,
        },
        notes,
      };
    }

    if (mode === 'open_prior_concerns') {
      const openIdsStr = openPrior.map((item) => item.finding_id).join(', ');
      const openCountPhrase = `${openPrior.length} earlier OPEN adverse concern${openPrior.length === 1 ? '' : 's'}`;
      return {
        summary:
          `${exact.claims.length} exact specification match record(s); current Stage 5 transport checks passed (18/18), ` +
          `with ${openCountPhrase} still undischarged (${openIdsStr} — ${claimId} remains in section "unresolved" at ${anchorStr} pending explicit LinkedDisposition). ` +
          `Strictly non-authorizing (synthetic_model_evidence=${String(exact.synthetic_model_evidence)}; ${oddsStr} odds impact).`,
        body:
          `# ${exact.section_title}\n\n` +
          `**CURRENT TRANSPORT CHECKS PASSED WITH EARLIER OPEN ADVERSE CONCERNS (${claimId} · ${openCountPhrase}):** ${summaryText}\n` +
          `- **Open earlier adverse findings (${openPrior.length}):** ${openIdsStr}\n` +
          `- **Unresolved register link:** section \`unresolved\` (${anchorStr})\n\n` +
          `${exact.epistemic_scope_note}\n\n` +
          (exact.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n') +
          `\n\n${formatTransportSummaryBlock(snap)}`,
        data: {
          ...meta,
          section,
          transport_display_mode: mode,
          transport_verification_status: tvRec.verification_status ?? 'open_adverse_concern_unresolved',
          open_prior_adverse_findings: openPrior,
          transport_failure_disclosure: disclosure,
          exact_matches_and_verified_transport: exact,
        },
        notes,
      };
    }

    return {
      summary:
        `${exact.claims.length} exact specification & synthetic transport verification records (${tv.analytic_fourier_limits_verified_count} analytic Fourier limits + independent 3D spectral/BDF2 cross-checks). ` +
        `Strictly non-authorizing (synthetic_model_evidence=${String(exact.synthetic_model_evidence)}; ${oddsStr} odds impact).`,
      body:
        `# ${exact.section_title}\n\n${exact.epistemic_scope_note}\n\n` +
        (exact.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n') +
        `\n\n${formatTransportSummaryBlock(snap)}`,
      data: {
        ...meta,
        section,
        transport_display_mode: mode,
        transport_verification_status: tvRec.verification_status ?? 'verified_within_tolerance',
        exact_matches_and_verified_transport: exact,
      },
      notes,
    };
  }

  if (section === 'refusal_demos') {
    const probeIds = (probes.claims as ClaimDisplayCard[]).map((c) => c.claim_id).join(', ');
    return {
      summary:
        `${probes.claims_count} synthetic refusal-boundary demonstration records (${probeIds}), ` +
        `explicitly separated from live repository discrepancies (is_live_repository_discrepancy=${String(probes.is_live_repository_discrepancy)}).`,
      body:
        `# ${probes.section_title}\n\n${probes.section_summary}\n\n` +
        (probes.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n'),
      data: { ...meta, section, refusal_boundary_demonstrations: probes },
      notes,
    };
  }

  // Default: section === 'all' — adverse-first complete overview mirroring all 6 /checks page sections dynamically.
  const liveContradictionsCount =
    unres.subgroups.find((g) => g.subgroup_id === 'live_repository_contradictions')?.count ?? 0;
  const openHoldsCount =
    unres.subgroups.find((g) => g.subgroup_id === 'active_open_holds')?.count ?? 0;
  const designsBreakdown = formatDesignsBreakdownPhrase(snap);
  const transportDisclosureAll = getTransportFailureDisclosure(snap);
  const transportModeAll = getTransportDisplayMode(snap);
  const tvRecAll = exact.transport_verification_summary as unknown as Record<string, unknown>;
  const openPriorAll = Array.isArray(tvRecAll.open_prior_adverse_findings)
    ? (tvRecAll.open_prior_adverse_findings as Array<{ finding_id: string }>)
    : [];
  const transportClaimIdAll = transportDisclosureAll?.claim_id ?? exact.transport_verification_summary.claim_id;
  const transportStatusClause =
    transportModeAll === 'current_failed'
      ? `${exact.claims.length} exact match record(s) (Stage 5 transport verification FAILED — see unresolved ${transportClaimIdAll})`
      : transportModeAll === 'stale'
        ? `${exact.claims.length} exact match record(s) (Stage 5 transport verification STALE — see unresolved ${transportClaimIdAll})`
        : transportModeAll === 'open_prior_concerns'
          ? `${exact.claims.length} exact match record(s) (current Stage 5 transport checks passed; ${openPriorAll.length} earlier OPEN adverse concern${openPriorAll.length === 1 ? ' remains' : 's remain'} in unresolved ${transportClaimIdAll})`
          : `${exact.claims.length} exact/synthetic-transport records`;
  return {
    summary:
      `OpenIslet /checks v1 (${snap.release_generation}): ${unres.claims_count} live unresolved concerns (${openHoldsCount} open holds and ${liveContradictionsCount} live repository contradictions), ` +
      `${miss.forbidden_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} forbidden and ${miss.unlisted_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} unlisted arm-gate pairs, ` +
      `"${retro.replay_banner}" across ${retro.retrospective_cases.length} retrospective cases (${retro.original_misses_logged} logged misses; ${retro.prospective_lane.registered_predictions_count} prospective predictions), ` +
      `${designsBreakdown}, ` +
      `${transportStatusClause}, and ${probes.claims_count} separated refusal-boundary probes ` +
      `(${snap.claim_summary_counts.total_claims} validated claims total; ${snap.projection.coverage_display}; ${oddsStr} live odds impact; zero lab clearance).`,
    body:
      `# OpenIslet Pre-Lab Checks (${snap.package_slug} · ${snap.package_id})\n\n` +
      `${snap.epistemic_notice}\n\n` +
      `## 1. ${unres.section_title} (${unres.claims_count})\n` +
      unres.subgroups
        .map((g) => `### ${g.title} (${g.count})\n` + (g.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n'))
        .join('\n\n') +
      `\n\n## 2. ${miss.section_title}\n` +
      `- Forbidden arm-gate pairs: ${miss.forbidden_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs} (${miss.forbidden_arm_gate_pairs.share_pct.toFixed(2)}%)\n` +
      `- Unlisted arm-gate pairs: ${miss.unlisted_arm_gate_pairs.count}/${miss.arm_gate_matrix_total_pairs}\n` +
      `- Construct FASTA registry pins: ${miss.fasta_registry_pins.pinned_in_blueprint_spec_registry_count}/${miss.fasta_registry_pins.tracked_fasta_count}\n` +
      `- CellGemma column: withheld (${miss.withheld_cellgemma_column.linked_guardrail_id} WARN retained)\n` +
      `- Prior GPU runs (IIP-0074 WS5A): archived as reported raw, unverified here\n` +
      `- Rule C3 non-commercial quarantine: ${c3.public_rows_emitted} public rows, ${c3.public_counts_emitted} counts, ${c3.private_hashes_emitted} private hashes\n` +
      `\n## 3. ${retro.section_title}\n` +
      `**${retro.replay_banner}** — ${retro.retrospective_cases.length} retrospective cases, ${retro.original_misses_logged} logged original misses, ` +
      `BPR-15 equal-t50 (${retro.transport_model_limitations_and_counterexample.bpr15_equal_half_time_counterexample.shared_t50_min.toFixed(6)} min) counterexample, ` +
      `+${retro.transport_model_limitations_and_counterexample.piecewise_zc_default_discontinuity_at_170um.jump_min.toFixed(4)} min 170 um discontinuity, ` +
      `and ${retro.prospective_lane.registered_predictions_count} registered prospective predictions.\n\n` +
      retro.retrospective_cases
        .map((rc) => `- **${rc.display_name}** (${rc.linked_cohort_id}): ${rc.eligibility_status}; misses=${rc.original_misses_count}`)
        .join('\n') +
      `\n\n${formatOriginalMissesBlock(snap)}\n` +
      `\n## 4. Published designs & Stage-0 topology arms (${designsBreakdown})\n` +
      `- Open family (${snap.design_catalog_summary.registry_open_core_public_families_count} public Open families + ${snap.design_catalog_summary.registry_open_staged_followons_count} conditional Tier-2 follow-on arms): ${snap.design_catalog_summary.open_family.map((a) => `${a.canonical_id} [${a.tier_label}]`).join('; ')}\n` +
      `- Reference family (${snap.design_catalog_summary.reference_family_count} Reference designs): ${snap.design_catalog_summary.reference_family.map((a) => `${a.canonical_id} [${a.tier_label}]`).join('; ')}\n` +
      `\n## 5. ${exact.section_title} (${exact.claims.length})\n` +
      (exact.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n') +
      `\n\n## 6. ${probes.section_title} (${probes.claims_count})\n` +
      (probes.claims as ClaimDisplayCard[]).map(formatClaimBullet).join('\n'),
    data: {
      ...meta,
      section: 'all',
      transport_display_mode: transportModeAll,
      display_sections: ds,
      design_catalog_summary: snap.design_catalog_summary,
    },
    notes,
  };
}

export const CHECKS_MCP_TOOL_SPEC = {
  tool_name: 'get_prelab_checks',
  title: 'Read pre-lab checks (/checks v1)',
  read_only: true,
  live_odds_delta_pp: 0.0,
  release_authorizing: false,
  sections: [...CHECKS_SECTIONS],
  evidence_types: [...CHECKS_EVIDENCE_TYPES],
  published_designs: [...PUBLISHED_ARM_IDS],
} as const;
