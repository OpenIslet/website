// One study's record, and the findings for and against a gene.
import type { Bundle } from './bundle';
import { formatStudyId } from './render';
import { outcomeView } from './outcome-view.mjs';
import { type BriefFinding, briefFinding, isHumanTier, normalisePmid, resolveGene, searchStudies, tierPlain, tierRank } from './search';
import { clip, tidy } from './text';
import type { CrossTestCoverage, Direction, EdgeAttribution, EdgeQualification, Finding, Tradeoff } from './types';

export const directionWords: Record<Direction, string> = {
  protective: 'improved the outcome',
  deleterious: 'impaired the outcome',
  null: 'found no clear difference',
  mixed: 'mixed or context-dependent',
  unknown: 'direction unknown or unresolvable',
  descriptive: 'descriptive only',
  neutral: 'made no clear difference',
};

export interface FullFinding {
  evidence_use?: 'descriptive_only';
  source_arm_ids?: string[];
  comparison_role?: string;
  ranking?: false;
  pooling?: false;
  id: string;
  tests: string[];
  what_was_changed: string;
  compared_with: string;
  outcome: string;
  area: string;
  result: string;
  direction: Direction;
  evidence_level: string;
  outcome_tier: string;
  manuscript_tier: string;
  assay_model_class?: string | null;
  primary_edge_id?: string | null;
  applicability?: string | null;
  horizon?: string | null;
  transfer_limits?: string | null;
  evidence_scope_class?: string | null;
  cert_eligible: boolean;
  edge_qualifications?: EdgeQualification[];
  outcome_provenance: string;
  requires_figure_digitization: boolean;
  outcome_truncated: boolean;
  summary_fallback: boolean;
  quote: string | null;
  quote_withheld: boolean;
  quote_sha256: string | null;
  quote_digest_available: boolean;
  location_in_paper: string;
  statistics: Record<string, string | number>;
}

const MEAN_STAT_TYPES = new Set(['mean_sem', 'mean_sd', 'mean_unspecified_spread']);

function fullFinding(f: Finding, shard?: Record<string, unknown>): FullFinding {
  const view = outcomeView({
    evidence_use: f.evidence_use,
    outcome: typeof shard?.outcome === 'string' && shard.outcome.trim() ? shard.outcome : f.outcome,
    outcome_truncated: typeof shard?.outcome === 'string' && shard.outcome.trim() ? shard.outcome_truncated === true : f.outcome_truncated,
    requires_figure_digitization: f.requires_figure_digitization || shard?.requires_figure_digitization === true,
    summary_fallback: f.summary_fallback || shard?.summary_fallback === true,
  }, Infinity);
  const stats: Record<string, string | number> = {};
  const s = f.stat;
  if (s.type && f.evidence_use !== 'descriptive_only') stats.raw_statistic_type = s.type;
  if (s.status) stats.statistic_status = s.status;
  if (s.scope) stats.statistic_scope = s.scope;
  if (s.type && !['unspecified', 'qualitative_statement', 'qualitative_with_pvalue'].includes(s.type)) stats.statistic_type = tidy(s.type);
  if (s.unit && s.unit !== 'qualitative_statement') stats.unit = tidy(s.unit);
  if (MEAN_STAT_TYPES.has(s.type)) {
    if (s.treatment_mean != null) stats.treatment_mean = s.treatment_mean;
    if (s.control_mean != null) stats.control_mean = s.control_mean;
  }
  if (s.intervention_value != null) stats.intervention_value = s.intervention_value;
  if (s.comparator_value != null) stats.comparator_value = s.comparator_value;
  if (s.treatment_n != null) stats.treatment_n = s.treatment_n;
  if (s.control_n != null) stats.control_n = s.control_n;
  if (s.p != null) stats.p_value = s.p;
  if (s.p_relation != null && s.p_bound != null) {
    stats.p_value_relation = s.p_relation;
    stats.p_value_bound = s.p_bound;
  }
  if (s.p_text) stats.p_value_text = s.p_text;
  if (s.effect != null) stats.effect_size = s.effect;
  const effTier = f.outcome_tier ?? f.tier;
  const location = f.table && !f.span.includes(f.table) ? `${f.table}, ${f.span}` : f.span;
  return {
    id: f.id,
    tests: f.tests,
    what_was_changed: f.factor,
    compared_with: f.evidence_use === 'descriptive_only' ? 'see the observation in context' : f.comparator ?? 'see study arms',
    ...view,
    ...(f.evidence_use ? { source_arm_ids: f.source_arm_ids, comparison_role: f.comparison_role } : {}),
    area: tidy(f.domain),
    result: f.evidence_use === 'descriptive_only' ? 'descriptive only' : view.summary_fallback ? 'summary only, verify at source' : directionWords[f.direction] ?? directionWords.unknown,
    direction: f.direction,
    evidence_level: tierPlain(effTier),
    outcome_tier: effTier,
    manuscript_tier: f.manuscript_tier ?? f.tier,
    assay_model_class: f.assay_model_class ?? null,
    primary_edge_id: f.primary_edge_id ?? null,
    applicability: f.applicability ?? null,
    horizon: f.horizon ?? null,
    transfer_limits: f.transfer_limits ?? null,
    evidence_scope_class: f.evidence_scope_class ?? null,
    cert_eligible: Boolean(f.cert_eligible),
    edge_qualifications: f.edge_qualifications ?? [],
    outcome_provenance: f.outcome_provenance ?? 'empirical',
    quote: f.quote,
    quote_withheld: f.quote === null,
    quote_sha256: f.quote_sha256,
    quote_digest_available: Boolean(f.quote_sha256),
    location_in_paper: location,
    statistics: stats,
  };
}

/** Defence in depth: whatever the bundle holds, never show more than the per-paper ceiling of verbatim characters. */
export function applyQuoteCeiling(findings: FullFinding[], ceiling: number): FullFinding[] {
  const allowed = Number.isSafeInteger(ceiling) && ceiling >= 0 ? Math.min(ceiling, 240) : 0;
  let used = 0;
  return findings.map((f) => {
    if (f.quote === null) return f;
    if (used + f.quote.length <= allowed) {
      used += f.quote.length;
      return f;
    }
    return { ...f, quote: null, quote_withheld: true };
  });
}

export interface StudyAnswer {
  found: true;
  pmid: string;
  id_type: string;
  id_value: string;
  cite: string;
  title: string;
  authors: { first: string; senior: string };
  year: number;
  journal: string;
  doi: string | null;
  pmcid: string | null;
  url: string;
  kind: string;
  record_class?: string;
  source_text: string;
  source_text_type?: string;
  evidence_level: string;
  areas: string[];
  tests: string[];
  genes: string[];
  arms: {
    id: string;
    label: string;
    arm_role?: string | null;
    is_control: boolean;
    sample_size: string | null;
    cells: string;
    stage: string;
    edits: { gene: string; change: string; zygosity: string | null; purpose: string }[];
    interventions: string[];
    site: string | null;
  }[];
  findings: FullFinding[];
  mechanism: { from: string; relation: string; to: string }[];
  notes: string[];
}

export interface StudyNotFound {
  found: false;
  asked: string;
  suggestions: { pmid: string; id_type?: string; id_value?: string; cite: string; title: string }[];
}

// Control/no-op descriptors that must NEVER be mapped into genetic edits[].gene.
const CONTROL_OR_NOOP_INTERVENTION_RE =
  /^(?:none(?:\s*\([^)]*\))?|no\s+(?:edit|edits|genetic\s+(?:edit|edits|modification|modifications)|intervention|interventions|treatment|immunosuppression|transplant)s?|untreated(?:\s+control)?|unmodified(?:\s+control)?|unedited(?:\s+control)?|wild[- ]?type(?:\s+control)?|wt(?:\s+control)?|vehicle(?:\s+control)?|dmso\s+vehicle|pbs|saline|sham(?:\s+control)?|mock(?:\s+control)?|placebo(?:\s+control)?|controls?|isotype\s+control(?:\s+antibody)?|heat[- ]inactivated\s+serum|not\s+stated(?:\s+in\s+packet)?|n\/?a)$/i;
const LITERAL_NONE_RE = /^(?:none|not\s+stated(?:\s+in\s+packet)?|n\/?a)$/i;
// Positive signal for genetic edits vs non-genetic interventions (drugs, cytokines, recombinant proteins, surgical routes).
const GENETIC_EDIT_DESCRIPTOR_RE =
  /(?:\b(?:ko|knock[- ]?out|knock[- ]?in|ki|overexpress(?:ion|ed|ing)?|oe|crispr|cas9|cas12a?|talen|zfn|base[- ]?edit(?:ing|ed)?|prime[- ]?edit(?:ing|ed)?|sirna|shrna|mirna|transgenic|deletion|disruption|ablation|mutant|mutation|transduc(?:ed|tion)|lentivir(?:al|us)|aav\d?|retrovir(?:al|us)|rnp|s?grna|icasp[89]|car[- ]?t?|cd19\s+car|cassette|promoter|knockdown|silenc(?:ed|ing)|null|deficient|swap|hypoimmune)\b|-\/-|\+\/-)/i;

export async function getStudy(bundle: Bundle, input: string): Promise<StudyAnswer | StudyNotFound> {
  const normId = normalisePmid(input) ?? input.trim();
  const [byAny, meta] = await Promise.all([
    typeof bundle.studyByAnyId === 'function' ? bundle.studyByAnyId() : bundle.studyByPmid(),
    bundle.meta(),
  ]);
  const entry = normId ? (byAny.get(normId) ?? byAny.get(normId.toLowerCase())) : undefined;
  const pmid = entry?.pmid ?? null;
  const file = pmid ? await bundle.study(pmid) : null;
  if (!pmid || !entry || !file) {
    const isId = Boolean(normalisePmid(input));
    const hits = await searchStudies(bundle, { query: isId ? '' : input, limit: 3 });
    return {
      found: false,
      asked: input,
      suggestions: isId ? [] : hits.items.map((h) => ({ pmid: h.pmid, id_type: h.id_type, id_value: h.id_value, cite: h.cite, title: h.title })),
    };
  }
  const own = (await bundle.findingsByPmid()).get(pmid) ?? [];
  // Overlay full untruncated outcome wording already stored in studies/<shard>.json (avoids 260-char snippet truncation in detailed get_study responses).
  const fullOutcomeById = new Map<string, Record<string, unknown>>();
  for (const so of (file.outcomes ?? []) as Record<string, unknown>[]) {
    if (typeof so?.id === 'string') {
      fullOutcomeById.set(so.id, so);
    }
  }
  const findings = applyQuoteCeiling(
    own.map((f) => fullFinding(f, fullOutcomeById.get(f.id))),
    meta.quote_policy.per_paper_verbatim_ceiling_characters,
  );
  const arms = (file.arms ?? []).map((a: Record<string, any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const legacyEdits = (a.gate2_3_4_genetic_and_epitope_edits ?? []).map((e: Record<string, any>) => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
      gene: e.gene_symbol_hgnc,
      change: tidy(e.edit_modality ?? ''),
      zygosity: e.zygosity_or_allelic_state ? tidy(e.zygosity_or_allelic_state) : null,
      purpose: tidy(e.functional_gate ?? ''),
    }));
    const rawItems = !legacyEdits.length && Array.isArray(a.edits_or_interventions)
      ? a.edits_or_interventions.map((raw: unknown) => String(raw ?? '').trim()).filter(Boolean)
      : [];
    const cegEdits: { gene: string; change: string; zygosity: string | null; purpose: string }[] = [];
    const interventions: string[] = [];
    for (const item of rawItems) {
      if (CONTROL_OR_NOOP_INTERVENTION_RE.test(item)) {
        if (!LITERAL_NONE_RE.test(item)) interventions.push(item);
        continue;
      }
      if (!a.is_reference_control && GENETIC_EDIT_DESCRIPTOR_RE.test(item)) {
        cegEdits.push({
          gene: item,
          change: tidy(String(a.arm_role ?? 'genetic_edit')),
          zygosity: null,
          purpose: tidy(String(a.causal_isolation ?? '')),
        });
      } else {
        interventions.push(item);
      }
    }
    return {
      id: a.variable_id ?? a.arm_id,
      label: a.arm_label ?? a.label ?? a.arm_id,
      arm_role: a.arm_role ?? null,
      is_control: Boolean(a.is_reference_control),
      sample_size: a.n_donors_or_animals && a.n_donors_or_animals !== 'not stated'
        ? String(a.n_donors_or_animals)
        : (a.sample_size_n ? `${a.sample_size_n}${a.sample_size_unit ? ` ${tidy(a.sample_size_unit)}` : ''}` : null),
      cells: tidy(a.cell_system ?? a.gate1_substrate_and_differentiation?.cell_source_class ?? 'not stated'),
      stage: tidy(a.differentiation_stage ?? a.gate1_substrate_and_differentiation?.canonical_differentiation_stage_evaluated ?? 'not stated'),
      edits: legacyEdits.length ? legacyEdits : cegEdits,
      interventions,
      site: (a.transplant_site ?? a.gate5_engraftment_niche?.transplant_site)
        ? tidy(a.transplant_site ?? a.gate5_engraftment_niche.transplant_site)
        : null,
    };
  });
  const rawMech = (
    file.causal_mechanism_edges
    ?? file.cross_study_discovery_bridges?.causal_mechanism_edges
    ?? file.blueprint_links
    ?? []
  ) as Record<string, string>[];
  const mechanism = rawMech.slice(0, 12).map((e) => ({
    from: tidy(e.upstream_node ?? e.from ?? ''),
    relation: tidy(e.causal_relation ?? e.relationship ?? e.relation ?? ''),
    to: tidy(e.downstream_node ?? e.to ?? ''),
  }));
  const notes: string[] = [];
  if (findings.some((f) => f.evidence_use === 'descriptive_only')) notes.push('These observations provide context only. They are excluded from scoring, pooling and certification.');
  if (entry.kind === 'citation_only') {
    const subPmid = file.study_metadata?.subordinate_followup_to_pmid;
    const subClause = subPmid
      ? ` Subordinate follow-up to primary report PMID ${subPmid} (same trial and recipient; counted as one recipient, not an independent anchor).`
      : '';
    notes.push(
      `This is a published source indexed without an abstract in PubMed (citation only). No abstract or verbatim quote is stored, and it carries no quantitative weight in the Layer 1/2 evidence model unless full text is later extracted.${subClause}`,
    );
  }
  if (entry.kind === 'project_summary') notes.push("This record is the project's own summary, not a published study, and it carries no weight in the evidence.");
  if (entry.kind === 'superseded_preprint') notes.push('This is a preprint that was replaced by the published paper, and it carries no weight in the evidence.');
  if (entry.kind === 'review_or_commentary') {
    const classNote: Record<string, string> = {
      trial_registry_protocol: 'This is a clinical trial registry protocol (administrative trial record, not measured primary study outcomes).',
      regulatory_or_guidance_document: 'This is a regulatory or guidance document, retained for context rather than primary empirical evidence.',
      computational_model_or_simulation: 'This is a computational modeling or simulation record (modeled outputs, not primary empirical clinical measurements unless individually flagged).',
    };
    notes.push(
      (entry.record_class && classNote[entry.record_class]) ||
        'This is a review, commentary, or secondary summary. It is retained for context and carries no primary empirical evidence weight.',
    );
  }
  if (entry.kind === 'metadata_only' || entry.source_text_type === 'Metadata_Only') {
    notes.push(
      'Only title or citation metadata was available for this record (no abstract or full text was read). It is excluded from default measured-empirical search and carries no primary certification eligibility.',
    );
  }
  if (entry.source_text_type === 'Abstract_Only') notes.push('Only the abstract of this paper was read.');
  const withheldFindings = findings.filter((f) => f.quote_withheld);
  if (withheldFindings.length) {
    const withDigest = withheldFindings.filter((f) => f.quote_digest_available).length;
    const withoutDigest = withheldFindings.length - withDigest;
    const digestSentence =
      withoutDigest === 0
        ? 'Each keeps its location in the paper and a SHA-256 fingerprint of the sentence, so a quote can be checked against it.'
        : `${withDigest} of ${withheldFindings.length} keep a SHA-256 fingerprint of the primary sentence; ${withoutDigest} ${withoutDigest === 1 ? 'has' : 'have'} no primary-sentence SHA-256 digest available (verify directly at the source).`;
    notes.push(
      `${withheldFindings.length} of ${findings.length} exact sentences are not republished, to respect the publishers' copyright (at most ${meta.quote_policy.per_paper_verbatim_ceiling_characters} characters per paper are shown). ${digestSentence} Read the source at ${entry.url}.`,
    );
  }
  const idType = entry.id_type ?? file.study_metadata?.id_type ?? (/^\d+$/.test(pmid) ? 'PMID' : /^NCT\d+$/i.test(pmid) ? 'NCT' : 'CEG');
  const idValue = entry.id_value ?? file.study_metadata?.id_value ?? pmid;
  return {
    found: true,
    pmid,
    id_type: idType,
    id_value: idValue,
    cite: `${entry.first_author} ${entry.year}`,
    title: entry.title,
    authors: { first: entry.first_author, senior: entry.senior_author },
    year: entry.year,
    journal: entry.journal,
    doi: entry.doi,
    pmcid: entry.pmcid,
    url: entry.url,
    kind: entry.kind,
    ...(entry.record_class ? { record_class: entry.record_class } : {}),
    source_text: entry.source_text,
    source_text_type: entry.source_text_type,
    evidence_level: entry.tier_plain,
    areas: entry.areas,
    tests: entry.tests,
    genes: entry.genes,
    arms,
    findings,
    mechanism,
    notes,
  };
}

// ---------------------------------------------------------------------------------------------------------------

export interface EvidenceItem extends BriefFinding {
  pmid: string;
  cite: string;
  year: number;
  evidence_level: string;
  blueprint_polarity?: string | null;
  primary_certification_eligible?: boolean;
  attribution_scope?: string;
  target_gate_or_module?: string;
  edge_id?: string | null;
  applicability: string | null;
  horizon: string | null;
  transfer_limits: string | null;
  cert_eligible: boolean;
  manuscript_tier: string;
  assay_model_class: string | null;
  evidence_scope_class: string | null;
}

export interface ConflictAnswer {
  found: boolean;
  asked: string;
  gene: string | null;
  suggestions: string[];
  studies_in_graph: number;
  gates: string[];
  counts: {
    improved: number;
    impaired: number;
    qualifying: number;
    mixed: number;
    upgrade_only: number;
    noninformative: number;
    domain_limited_studies: number;
    ineligible_only_studies: number;
    no_clear_effect: number;
    total: number;
    studies: number;
  };
  improved: EvidenceItem[];
  impaired: EvidenceItem[];
  qualifying: EvidenceItem[];
  noninformative: EvidenceItem[];
  disagree: boolean;
  tradeoffs: Tradeoff[];
  cross_test_coverage: CrossTestCoverage[];
  shown_per_side: number;
}

const tierOf = (tier: string): number => tierRank(tier);
const NON_EMPIRICAL_PROVENANCE = new Set(['computational_in_silico', 'modeled', 'administrative', 'regulatory', 'secondary_summary', 'metadata_only']);

export async function conflictingEvidence(bundle: Bundle, geneInput: string, perSide = 6): Promise<ConflictAnswer> {
  const [genes, findings, byPmid, tradeoffs, crossCoverage] = await Promise.all([
    bundle.targetGenes(),
    bundle.findings(),
    bundle.studyByPmid(),
    bundle.tradeoffs(),
    typeof bundle.crossTestCoverage === 'function' ? bundle.crossTestCoverage() : Promise.resolve([]),
  ]);
  const gene = resolveGene(geneInput, genes);
  if (!gene) {
    const key = geneInput.trim().toUpperCase();
    const suggestions = genes.vocabulary.filter((g) => g.startsWith(key.slice(0, 2)) || g.includes(key)).slice(0, 8);
    return {
      found: false,
      asked: geneInput,
      gene: null,
      suggestions: suggestions.length ? suggestions : genes.vocabulary.slice(0, 12),
      studies_in_graph: 0,
      gates: [],
      counts: {
        improved: 0,
        impaired: 0,
        qualifying: 0,
        mixed: 0,
        upgrade_only: 0,
        noninformative: 0,
        domain_limited_studies: 0,
        ineligible_only_studies: 0,
        no_clear_effect: 0,
        total: 0,
        studies: 0,
      },
      improved: [],
      impaired: [],
      qualifying: [],
      noninformative: [],
      disagree: false,
      tradeoffs: [],
      cross_test_coverage: [],
      shown_per_side: perSide,
    };
  }
  // Primary empirical studies only; exclude superseded preprints, secondary summaries (e.g. PMID 42430558),
  // protocols, regulatory documents, computational models, and non-empirical outcomes.
  const isCegBundle = findings.some((f) => f.edge_attributions !== undefined || f.blueprint_polarity !== undefined || f.edge_genes !== undefined);
  const matchingAttrsFor = (f: Finding): EdgeAttribution[] => {
    if (Array.isArray(f.edge_attributions)) {
      return f.edge_attributions.filter((a) => a.genes.includes(gene));
    }
    if (f.edge_genes?.includes(gene) && f.blueprint_polarity) {
      return [{
        edge_id: f.edge_ids?.[0] ?? f.id,
        relation: f.blueprint_polarity,
        genes: [gene],
        scope: f.attribution_scope ?? 'direct_cited_outcome',
        target: f.target_gate_or_module,
      }];
    }
    return [];
  };
  const named = findings.filter((f) => {
    const st = byPmid.get(f.pmid);
    if (f.evidence_use === 'descriptive_only') return false;
    if (!st || st.kind !== 'study' || st.source_text_type === 'Metadata_Only') return false;
    if (st.record_class && st.record_class !== 'empirical_primary_study') return false;
    if (f.outcome_provenance && NON_EMPIRICAL_PROVENANCE.has(f.outcome_provenance)) return false;
    if (isCegBundle) {
      return matchingAttrsFor(f).length > 0;
    }
    return f.genes.includes(gene);
  });

  const order = (a: Finding, b: Finding) =>
    tierOf(a.outcome_tier ?? a.tier) - tierOf(b.outcome_tier ?? b.tier) ||
    (byPmid.get(b.pmid)?.year ?? 0) - (byPmid.get(a.pmid)?.year ?? 0) ||
    a.id.localeCompare(b.id);
  const orderPair = (a: { finding: Finding; attr: EdgeAttribution }, b: { finding: Finding; attr: EdgeAttribution }) =>
    Number(b.attr.primary_certification_eligible !== false) - Number(a.attr.primary_certification_eligible !== false) ||
    Number(a.attr.applicability === 'domain_mismatch') - Number(b.attr.applicability === 'domain_mismatch') ||
    order(a.finding, b.finding);
  const item = (f: Finding, matchedAttr?: EdgeAttribution): EvidenceItem => ({
    ...briefFinding(f),
    pmid: f.pmid,
    cite: f.cite,
    year: byPmid.get(f.pmid)?.year ?? 0,
    evidence_level: tierPlain(f.outcome_tier ?? f.tier),
    blueprint_polarity: matchedAttr !== undefined ? matchedAttr.relation : (f.blueprint_polarity ?? null),
    primary_certification_eligible: matchedAttr !== undefined ? Boolean(matchedAttr.primary_certification_eligible ?? matchedAttr.cert_eligible) : Boolean(f.cert_eligible),
    attribution_scope: matchedAttr !== undefined ? matchedAttr.scope : f.attribution_scope,
    target_gate_or_module: matchedAttr !== undefined ? matchedAttr.target : f.target_gate_or_module,
    edge_id: matchedAttr !== undefined ? matchedAttr.edge_id : (f.primary_edge_id ?? null),
    applicability: matchedAttr !== undefined ? (matchedAttr.applicability ?? null) : (f.applicability ?? null),
    horizon: matchedAttr !== undefined ? (matchedAttr.horizon ?? null) : (f.horizon ?? null),
    transfer_limits: matchedAttr !== undefined ? (matchedAttr.transfer_limits ?? null) : (f.transfer_limits ?? null),
    cert_eligible: matchedAttr !== undefined ? Boolean(matchedAttr.cert_eligible) : Boolean(f.cert_eligible),
    manuscript_tier: matchedAttr !== undefined ? (matchedAttr.manuscript_tier ?? f.manuscript_tier ?? f.tier) : (f.manuscript_tier ?? f.tier),
    assay_model_class: matchedAttr !== undefined ? (matchedAttr.assay_model_class ?? null) : (f.assay_model_class ?? null),
    evidence_scope_class: matchedAttr !== undefined ? (matchedAttr.evidence_scope_class ?? null) : (f.evidence_scope_class ?? null),
  });

  if (isCegBundle) {
    // Disjoint study-level polarity buckets using strictly gene-specific (edge, outcome, gene, relation) tuples!
    // Noninformative edges get their own bucket (NEVER counted as upgrade_only), and domain_mismatch / ineligible edges are tracked explicitly.
    const byStudy = new Map<string, { finding: Finding; attr: EdgeAttribution }[]>();
    for (const f of named) {
      for (const attr of matchingAttrsFor(f)) {
        const list = byStudy.get(f.pmid);
        if (list) list.push({ finding: f, attr });
        else byStudy.set(f.pmid, [{ finding: f, attr }]);
      }
    }
    const supStudies: { finding: Finding; attr: EdgeAttribution }[] = [];
    const conStudies: { finding: Finding; attr: EdgeAttribution }[] = [];
    const qualStudies: { finding: Finding; attr: EdgeAttribution }[] = [];
    const noninfStudies: { finding: Finding; attr: EdgeAttribution }[] = [];
    let mixedCount = 0;
    let upgradeOnlyCount = 0;
    let noninformativeCount = 0;
    let domainLimitedStudies = 0;
    let ineligibleOnlyStudies = 0;
    let supCount = 0;
    let conCount = 0;
    let qualCount = 0;

    for (const [, list] of byStudy) {
      const sorted = [...list].sort(orderPair);
      const pols = new Set(sorted.map((x) => x.attr.relation));
      const hasSup = pols.has('supports');
      const hasCon = pols.has('contradicts');
      const hasQual = pols.has('scoping_qualification');
      const hasUpg = pols.has('novel_upgrade_hypothesis');
      const hasNonInf = pols.has('noninformative');

      if (sorted.every((x) => x.attr.applicability === 'domain_mismatch')) domainLimitedStudies++;
      if (sorted.every((x) => x.attr.primary_certification_eligible === false)) ineligibleOnlyStudies++;

      if (hasSup) supStudies.push(sorted.find((x) => x.attr.relation === 'supports')!);
      if (hasCon) conStudies.push(sorted.find((x) => x.attr.relation === 'contradicts')!);
      if (hasQual) qualStudies.push(sorted.find((x) => x.attr.relation === 'scoping_qualification')!);

      if (Number(hasSup) + Number(hasCon) + Number(hasQual) >= 2) mixedCount++;
      else if (hasCon) conCount++;
      else if (hasSup) supCount++;
      else if (hasQual) qualCount++;
      else if (hasUpg) upgradeOnlyCount++;
      else if (hasNonInf) {
        noninformativeCount++;
        noninfStudies.push(sorted.find((x) => x.attr.relation === 'noninformative')!);
      } else {
        noninformativeCount++;
        noninfStudies.push(sorted[0]);
      }
    }
    supStudies.sort(orderPair);
    conStudies.sort(orderPair);
    qualStudies.sort(orderPair);
    noninfStudies.sort(orderPair);

    const atlas = genes.genes[gene];
    const studyIds = new Set([...byStudy.keys()]);
    const totalStudies = byStudy.size;
    return {
      found: true,
      asked: geneInput,
      gene,
      suggestions: [],
      studies_in_graph: atlas?.studies_count ?? totalStudies,
      gates: atlas?.gates ?? [],
      counts: {
        improved: supCount,
        impaired: conCount,
        qualifying: qualCount,
        mixed: mixedCount,
        upgrade_only: upgradeOnlyCount,
        noninformative: noninformativeCount,
        domain_limited_studies: domainLimitedStudies,
        ineligible_only_studies: ineligibleOnlyStudies,
        no_clear_effect: qualCount + mixedCount + upgradeOnlyCount + noninformativeCount,
        total: totalStudies,
        studies: totalStudies,
      },
      improved: supStudies.slice(0, perSide).map((x) => item(x.finding, x.attr)),
      impaired: conStudies.slice(0, perSide).map((x) => item(x.finding, x.attr)),
      qualifying: qualStudies.slice(0, perSide).map((x) => item(x.finding, x.attr)),
      noninformative: noninfStudies.slice(0, perSide).map((x) => item(x.finding, x.attr)),
      disagree: supStudies.length > 0 && (conStudies.length > 0 || qualStudies.length > 0),
      tradeoffs: tradeoffs.filter((t) => t.pmid && studyIds.has(t.pmid)),
      cross_test_coverage: crossCoverage.filter((c) => studyIds.has(c.pmid)),
      shown_per_side: perSide,
    };
  }

  // Legacy Ring-1 fallback path (strictly for historical frozen bundles).
  const improved = named.filter((f) => f.direction === 'protective').sort(order);
  const impaired = named.filter((f) => f.direction === 'deleterious').sort(order);
  const pmids = new Set(named.map((f) => f.pmid));
  const atlas = genes.genes[gene];
  const studyIds = new Set([...pmids, ...(atlas?.studies.map((s) => s.pmid).filter((p): p is string => Boolean(p)) ?? [])]);
  return {
    found: true,
    asked: geneInput,
    gene,
    suggestions: [],
    studies_in_graph: atlas?.studies_count ?? 0,
    gates: atlas?.gates ?? [],
    counts: {
      improved: improved.length,
      impaired: impaired.length,
      qualifying: 0,
      mixed: 0,
      upgrade_only: 0,
      noninformative: 0,
      domain_limited_studies: 0,
      ineligible_only_studies: 0,
      no_clear_effect: named.length - improved.length - impaired.length,
      total: named.length,
      studies: pmids.size,
    },
    improved: improved.slice(0, perSide).map((f) => item(f)),
    impaired: impaired.slice(0, perSide).map((f) => item(f)),
    qualifying: [],
    noninformative: [],
    disagree: improved.length > 0 && impaired.length > 0,
    tradeoffs: tradeoffs.filter((t) => t.pmid && studyIds.has(t.pmid)),
    cross_test_coverage: [],
    shown_per_side: perSide,
  };
}

export function oneLineStudy(s: { cite: string; title: string; pmid: string; id_type?: string; id_value?: string }): string {
  const fmt = formatStudyId(s);
  return `${s.cite}: ${clip(s.title, 110)} (${fmt.label})`;
}

export { isHumanTier };
