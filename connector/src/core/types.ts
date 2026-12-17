// The shapes of the files in a data bundle (see scripts/build-bundle.mjs, which writes them).

export interface BundleFile {
  path: string;
  bytes: number;
  sha256: string;
}

export type RepoAccessMode = 'openislet_source' | 'study_record_via_ceg' | 'binary_structure';

export interface RepoCatalogEntry {
  slug: string;
  path: string;
  kind: string;
  access_mode: RepoAccessMode;
  shipped_in_r2: boolean;
  searchable: boolean;
  title: string;
  bytes: number;
  sha256: string;
  chunk_count: number;
  locators_preview: string[];
  iip_ids: string[];
  primary_iip_ids?: string[];
  oq_ids: string[];
  gate_ids: string[];
  gy_ids: string[];
}

export interface RepoCatalogFile {
  schema: string;
  blueprint_release: string;
  inventory_count: number;
  total_catalog_entries: number;
  openislet_source_count: number;
  r2_file_count: number;
  indexed_chunks: number;
  indexed_script_chunks: number;
  max_chunk_bytes: number;
  entries: RepoCatalogEntry[];
}

export interface RepoChunkSummary {
  index: number;
  locator: string;
  locator_label?: string;
  slice_keys?: string[];
  array_range?: [number, number];
  part?: number;
  total_parts?: number;
  title: string;
  start_line: number | null;
  end_line: number | null;
  bytes: number;
  sha256: string;
}

export interface RepoChunkManifest {
  schema: string;
  slug: string;
  path: string;
  kind: string;
  title: string;
  bytes: number;
  sha256: string;
  total_chunks: number;
  chunks: RepoChunkSummary[];
}

export interface Meta {
  schema: string;
  id: string;
  generation?: string;
  name: string;
  family: string;
  frozen: boolean;
  doi: string | null;
  blueprint_release: string;
  draft_revision?: string | null;
  last_updated?: string | null;
  latest_iip?: string | null;
  latest_decision?: string | null;
  release_date: string;
  fingerprint: string;
  counts: {
    studies: number;
    arms: number;
    findings: number;
    designs: number;
    feasible: number;
    blocked: number;
    graveyard_rules: number;
    open_questions: number;
    genes: number;
  };
  licence: { summary: string; credit: string };
  quote_policy: {
    per_paper_verbatim_ceiling_characters: number;
    withheld_quotes: number;
    citation_only_no_quote?: number;
    shown_quotes: number;
    note: string;
    quote_index?: {
      indexed_outcomes: number;
      distinct_quote_digests: number;
      primary_digests_available?: number;
      matchable_quote_spans: number;
      missing_primary_digest: number;
      source_text_verification_status?: string;
    };
    guard: {
      description: string;
      withheld: { outcome_wording: number; modifier_conditions: number; variant_descriptions: number; residual_wording: number };
      verified_against_source_texts: boolean;
      source_texts_checked: number;
    };
  };
  mapping: { tests_from_outcome_domain: Record<string, string[]>; tiers: Record<string, string>; note: string };
  source: Record<string, unknown>;
  optional_missing: string[];
  files: BundleFile[];
}

export type Direction = 'protective' | 'deleterious' | 'null' | 'mixed' | 'unknown' | 'descriptive' | 'neutral';

export interface StudyIndexRecord {
  pmid: string;
  queue_id?: string;
  id_type?: string;
  id_value?: string;
  shard_key?: string;
  record_class?: string;
  has_human_outcomes?: boolean;
  title: string;
  first_author: string;
  senior_author: string;
  year: number;
  journal: string;
  doi: string | null;
  pmcid: string | null;
  kind: 'study' | 'metadata_only' | 'superseded_preprint' | 'project_summary' | 'citation_only' | 'review_or_commentary';
  source_text: string;
  source_text_type: string;
  tier: string;
  tier_plain: string;
  areas: string[];
  arms: number;
  findings: number;
  tests: string[];
  genes: string[];
  directions: Partial<Record<Direction, number>>;
  url: string;
}

export interface EdgeQualification {
  edge_id: string;
  relation: 'supports' | 'contradicts' | 'scoping_qualification' | 'novel_upgrade_hypothesis' | 'noninformative';
  target?: string;
  applicability: string | null;
  horizon: string | null;
  transfer_limits: string | null;
  cert_eligible: boolean;
  effective_cert_eligible?: boolean;
  exclusion_reason?: string | null;
  manuscript_tier: string;
  assay_model_class: string | null;
  evidence_scope_class: string | null;
}

export interface EdgeAttribution {
  edge_id: string;
  relation: 'supports' | 'contradicts' | 'scoping_qualification' | 'novel_upgrade_hypothesis' | 'noninformative';
  applicability?: string | null;
  primary_certification_eligible?: boolean;
  effective_cert_eligible?: boolean;
  exclusion_reason?: string | null;
  genes: string[];
  scope: string;
  target?: string;
  horizon?: string | null;
  transfer_limits?: string | null;
  cert_eligible?: boolean;
  manuscript_tier?: string;
  assay_model_class?: string | null;
  evidence_scope_class?: string | null;
}

export interface Finding {
  evidence_use?: 'descriptive_only';
  source_arm_ids?: string[];
  comparison_role?: string;
  ranking?: false;
  pooling?: false;
  id: string;
  pmid: string;
  queue_id?: string;
  cite: string;
  factor: string;
  comparator?: string;
  outcome: string;
  domain: string;
  tests: string[];
  direction: Direction;
  penalty?: boolean;
  /** The exact sentence, only where the bundle may show it. Otherwise null. */
  quote: string | null;
  /** SHA-256 of the original sentence, kept where the quote is withheld. */
  quote_sha256: string | null;
  span: string;
  table?: string | null;
  stat: {
    type: string;
    unit?: string | null;
    p?: number | null;
    p_relation?: string | null;
    p_bound?: number | null;
    p_text?: string | null;
    status?: string;
    scope?: string;
    effect?: number | null;
    treatment_mean?: number | null;
    control_mean?: number | null;
    intervention_value?: string | number | null;
    comparator_value?: string | number | null;
    treatment_n?: number | null;
    control_n?: number | null;
  };
  tier: string;
  manuscript_tier?: string;
  assay_model_class?: string | null;
  primary_edge_id?: string | null;
  applicability?: string | null;
  horizon?: string | null;
  transfer_limits?: string | null;
  evidence_scope_class?: string | null;
  cert_eligible?: boolean;
  edge_qualifications?: EdgeQualification[];
  outcome_tier?: string;
  outcome_provenance?: string;
  requires_figure_digitization?: boolean;
  outcome_truncated?: boolean;
  summary_fallback?: boolean;
  blueprint_polarity?: 'supports' | 'contradicts' | 'scoping_qualification' | 'novel_upgrade_hypothesis' | 'noninformative' | null;
  edge_ids?: string[];
  edge_genes?: string[];
  edge_attributions?: EdgeAttribution[];
  attribution_scope?: string;
  target_gate_or_module?: string;
  genes: string[];
}

export interface TargetGenes {
  genes: Record<string, { studies_count: number; gates: string[]; studies: { pmid: string | null; cite: string | null }[] }>;
  vocabulary: string[];
  aliases: Record<string, string>;
}

export interface Tradeoff {
  pmid: string | null;
  cite: string | null;
  primary: string;
  secondary: string;
  kind: 'trade-off' | 'synergy';
  observation: string | null;
  observation_sha256: string | null;
}

export interface CrossTestCoverage {
  pmid: string;
  cite: string;
  edge_id: string;
  tests: string[];
  relation: string;
  applicability: string;
  primary_certification_eligible: boolean;
  effective_cert_eligible?: boolean;
  cert_eligible?: boolean;
  raw_edge_cert_eligible_before_transfer_filter?: boolean;
  source_ceg_primary_certification_eligible?: boolean;
  exclusion_reason?: string | null;
  note: string;
}

export type Level = 'BLOCK' | 'WARN';

export interface GraveyardRule {
  id: string;
  graveyard_id: string | null;
  title: string;
  level: Level;
  level_plain: string;
  tests: string[];
  idea: string;
  why: string;
  check: string;
  instead: string;
  confidence: string;
  basis: string;
  papers: string[];
  added: string;
  version: string;
  contribution: string | null;
  grid_rule?: boolean;
  trigger_modules: string[];
  trigger_condition: string | null;
  cheapest_falsification_assay: string | null;
}

export interface GraveyardEntry {
  graveyard_id: string;
  severity_level: Level;
  curation_status: string;
  trigger_pattern?: { requires_any_module?: string[]; condition?: string };
  [key: string]: unknown;
}

export interface ModuleSpec {
  axis: string;
  label: string;
  cuts: number;
  base_edits: number;
  genes: string[];
  description: string;
}

export interface ModulesFile {
  axes: Record<string, { name: string; modules: string[] }>;
  modules: Record<string, ModuleSpec>;
}

export interface OpenQuestion {
  id: string;
  title: string;
  plain: string;
  detail: string;
  tests: string[];
  designs: string[];
  rules: string[];
  pmids: string[];
  settle: string;
  source: string;
  status: string;
  added: string;
  since: string;
}

export interface LedgerRecord {
  id: string;
  issue: { number: number; url: string };
  title: string;
  summary?: string;
  type: string;
  status: string;
  submitted_at: string;
  decided_at: string | null;
  target_version: string;
  landed_in: string | null;
  founding?: boolean;
  contributor: {
    handle: string;
    kind: 'person' | 'lab';
    github: string | null;
    orcid: string | null;
    verified: { github: boolean; orcid: boolean };
  };
  ai_tools?: { draft?: string; review?: string };
  models?: string[];
  /** What a person decided the IIP did, in words. Null until then. There are no scores. */
  outcome?: {
    kind: string;
    note: string;
    where?: string | null;
    with?: string[];
    same_as?: string | null;
    key_change?: boolean;
  } | null;
  follow_ups?: { date: string | null; note: string; ref?: string | null }[];
}

export interface LedgerFile {
  /** The outcomes in plain words, from the website (src/data/contributions.ts). Older bundles do not have it. */
  outcomes?: Record<string, { label: string; meaning: string; credited: boolean; why: string }>;
  records: LedgerRecord[];
}

export interface VersionsFile {
  family: string;
  explainer: Record<'family' | 'draft' | 'lock' | 'patch' | 'next', string>;
  /** Why a new version every three months: the plan is not set in stone. */
  cadence: string;
  draft: {
    id: string;
    name: string;
    status: string;
    frozen: boolean;
    doi: string | null;
    opens: string;
    release_when_it_opens: string;
    blueprint_release_in_this_bundle: string;
  };
  locked: { id: string; name: string; lock_date: string; frozen: true; doi: string | null; summary?: string }[];
  planned: { id: string; name: string; status: string; freeze_from: string; lock_date: string; frozen: false; doi: null }[];
  history: { version: string; date: string; title: string; summary: string; contribution: string | null; changes: { kind: string; text: string }[] }[];
}

export interface PromptStructure {
  draft: { title: string; fields: { name: string; options: string[] | null }[]; headings: string[] };
  review: { title: string; fields: { name: string; options: string[] | null }[]; headings: string[] };
  consent: string;
  accepted_review_verdicts: string[];
}
