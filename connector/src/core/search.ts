// Searching the studies and findings: by words, by gene, by test, by what happened, and by year.
import type { Bundle } from './bundle';
import { searchOptions } from './bundle';
import { tidy } from './text';
import { outcomeView } from './outcome-view.mjs';
import type { Direction, Finding, StudyIndexRecord, TargetGenes } from './types';

export type SourceScope = 'empirical' | 'contextual' | 'protocols' | 'regulatory' | 'models' | 'reviews' | 'all';

export interface SearchParams {
  source_scope?: SourceScope;
  query?: string;
  gene?: string;
  test?: string;
  direction?: Direction;
  year_from?: number;
  year_to?: number;
  human_only?: boolean;
  limit?: number;
  offset?: number;
}

export interface BriefFinding {
  evidence_use?: 'descriptive_only';
  source_arm_ids?: string[];
  comparison_role?: string;
  ranking?: false;
  pooling?: false;
  id: string;
  tests: string[];
  area: string;
  what_was_changed: string;
  outcome: string;
  outcome_truncated: boolean;
  requires_figure_digitization: boolean;
  summary_fallback: boolean;
  direction: Direction;
  evidence_level: string;
  outcome_tier: string;
  outcome_provenance: string;
  genes: string[];
  quote: string | null;
  quote_withheld: boolean;
  span: string;
}

export interface StudyHit {
  pmid: string;
  id_type: string;
  id_value: string;
  cite: string;
  title: string;
  year: number;
  journal: string;
  url: string;
  kind: StudyIndexRecord['kind'];
  record_class?: string;
  source_text: string;
  source_text_type?: string;
  evidence_level: string;
  tests: string[];
  genes: string[];
  findings_total: number;
  matching_findings: BriefFinding[];
}

export interface SearchResult {
  total: number;
  offset: number;
  limit: number;
  next_offset: number | null;
  items: StudyHit[];
  interpretation: string[];
  warnings: string[];
}

export const TESTS = ['1', '2A', '2B', '3', '4', '5'] as const;

/** Best evidence first: a human study in the body counts for more than a rodent study. */
const TIER_ORDER: Record<string, number> = {
  T1_Human_Clinical: 1,
  T2_NHP: 2,
  T3_Humanized_Mouse: 3,
  T4_Human_Islet_or_SC_Islet_InVitro: 4,
  T4B_Human_CellLine_InVitro: 5,
  T5_Rodent_or_Xenogeneic_Only: 6,
  T6_Biophysical_Model_or_Regulatory: 7,
  T5U_Unresolved_Species_or_Model: 8,
  // Legacy Ring-1 tiers retained strictly for historical frozen bundles:
  Tier_1_Human_Clinical: 1,
  Tier_2_Humanized_Mouse: 2,
  Tier_2A_Human_InVitro_Primary_Islets: 3,
  Tier_2B_Human_InVitro_SC_Islets_or_CellLines: 3,
  Tier_2C_NHP_Allogeneic_or_Autologous_NonIslet: 4,
  Tier_3_Human_InVitro: 3,
  Tier_4_Rodent_InVivo: 6,
  Tier_5_Rodent_InVitro: 6,
};
export const TIER_PLAIN: Record<string, string> = {
  T1_Human_Clinical: 'Human, in the body',
  T2_NHP: 'Non-human primate',
  T3_Humanized_Mouse: 'Human cells in mice',
  T4_Human_Islet_or_SC_Islet_InVitro: 'Human islets, in the dish',
  T4B_Human_CellLine_InVitro: 'Human cell line, in the dish',
  T5_Rodent_or_Xenogeneic_Only: 'Rodent or animal model',
  T6_Biophysical_Model_or_Regulatory: 'Model, bacterial/cell-free mechanism, or regulatory document',
  T5U_Unresolved_Species_or_Model: 'Species or model not stated in source',
  Tier_1_Human_Clinical: 'Human, in the body',
  Tier_2_Humanized_Mouse: 'Human cells in mice',
  Tier_2A_Human_InVitro_Primary_Islets: 'Human islets, in the dish',
  Tier_2B_Human_InVitro_SC_Islets_or_CellLines: 'Human cell line, in the dish',
  Tier_2C_NHP_Allogeneic_or_Autologous_NonIslet: 'Non-human primate',
  Tier_3_Human_InVitro: 'Human cells, in the dish',
  Tier_4_Rodent_InVivo: 'Rodent or animal model',
  Tier_5_Rodent_InVitro: 'Rodent or animal model',
};
export const tierPlain = (tier: string): string => TIER_PLAIN[tier] ?? tidy(tier);
export const tierRank = (tier: string): number =>
  TIER_ORDER[tier] ?? Number.parseInt(/^Tier_(\d)/.exec(tier)?.[1] ?? '9', 10);
export const isHumanTier = (tier: string): boolean => {
  if (tier === 'T1_Human_Clinical' || tier === 'T3_Humanized_Mouse' || tier === 'T4_Human_Islet_or_SC_Islet_InVitro' || tier === 'T4B_Human_CellLine_InVitro') {
    return true;
  }
  if (tier.startsWith('T2_') || tier.startsWith('T5_') || tier.startsWith('T5U_') || tier.startsWith('T6_')) return false;
  if (tier.startsWith('Tier_2C_')) return false;
  return tierRank(tier) <= 3;
};

export function briefFinding(f: Finding): BriefFinding {
  const effTier = f.outcome_tier ?? f.tier;
  return {
    id: f.id,
    tests: f.tests,
    area: tidy(f.domain),
    what_was_changed: f.factor,
    ...outcomeView(f, f.evidence_use ? 200 : Infinity),
    ...(f.evidence_use ? { source_arm_ids: f.source_arm_ids, comparison_role: f.comparison_role } : {}),
    direction: f.direction,
    evidence_level: tierPlain(effTier),
    outcome_tier: effTier,
    outcome_provenance: f.outcome_provenance ?? 'empirical',
    genes: f.genes,
    quote: f.quote,
    quote_withheld: f.quote === null,
    span: f.span,
  };
}

export function resolveGene(input: string, genes: TargetGenes): string | null {
  const key = input.trim().toUpperCase().replace(/\s+/g, '');
  if (!key) return null;
  const alias = Object.entries(genes.aliases).find(([a]) => a.toUpperCase() === key);
  const wanted = alias ? alias[1] : key;
  return genes.vocabulary.find((g) => g.toUpperCase() === wanted.toUpperCase()) ?? null;
}

/** Accepts a PubMed ID, PubMed URL, NCT ID, DOI, DOI URL, SPL set UUID, or CEG queue_id (e.g., M0335). */
export function normalisePmid(input: string): string | null {
  const text = input.replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ').trim();
  const direct = /^(?:pmid\s*[:#]?\s*)?(\d{1,9})$/i.exec(text);
  if (direct) return direct[1];
  const nct = /^(?:nct\s*[:#]?\s*)?(NCT\d{8})$/i.exec(text);
  if (nct) return nct[1].toUpperCase();
  const doi = /^(?:doi\s*[:#]?\s*|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/\S+)$/i.exec(text);
  if (doi) return doi[1].replace(/[.,;:]+$/, '');
  const spl = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(text);
  if (spl) return spl[1].toLowerCase();
  const qid = /^((?:M\d{4}|R1_\d{4}))$/.exec(text);
  if (qid) return qid[1];
  try {
    const url = new URL(text);
    if (['https:', 'http:'].includes(url.protocol) && url.hostname === 'pubmed.ncbi.nlm.nih.gov' && !url.username && !url.password && !url.port) {
      return /^\/(\d{1,9})\/?$/.exec(url.pathname)?.[1] ?? null;
    }
    if (['https:', 'http:'].includes(url.protocol) && url.hostname === 'clinicaltrials.gov') {
      const m = /\/study\/(NCT\d{8})/i.exec(url.pathname);
      if (m) return m[1].toUpperCase();
      return text;
    }
    if (['https:', 'http:'].includes(url.protocol) && (url.hostname === 'www.fda.gov' || url.hostname === 'www.federalregister.gov')) {
      return text;
    }
    return null;
  } catch { return null; }
}

export async function searchStudies(bundle: Bundle, p: SearchParams): Promise<SearchResult> {
  // Load MiniSearch BEFORE findings.jsonl when full-text search is requested so MiniSearch's transient
  // JSON.parse peak finishes on a clean heap before the 14,350 finding rows are materialized.
  const [index, genes] = await Promise.all([bundle.studyIndex(), bundle.targetGenes()]);
  const limit = Math.min(Math.max(p.limit ?? 10, 1), 25);
  const offset = Math.max(p.offset ?? 0, 0);
  const warnings: string[] = [];
  const interpretation: string[] = [];

  let text = (p.query ?? '').trim();
  let gene: string | null = null;
  if (p.gene?.trim()) {
    gene = resolveGene(p.gene, genes);
    if (gene) interpretation.push(`Only findings that name ${gene}.`);
    else {
      text = `${text} ${p.gene}`.trim();
      warnings.push(`"${p.gene}" is not one of the ${genes.vocabulary.length} genes the project tags, so it was searched for as ordinary text.`);
    }
  }
  const search = text ? await bundle.search() : null;
  const byPmid = await bundle.findingsByPmid();
  const directionFilter = p.direction === 'neutral' ? 'null' : p.direction;
  if (p.test) interpretation.push(`Only findings that bear on Test ${p.test}.`);
  if (p.direction) {
    const dirPhrase: Record<Direction, string> = {
      protective: 'improved the outcome',
      deleterious: 'impaired the outcome',
      null: 'found no clear difference (source-coded null outcomes only)',
      mixed: 'had mixed or context-dependent effects',
      unknown: 'had an unknown or unresolvable direction',
      descriptive: 'reported descriptive outcomes only',
      neutral: 'found no clear difference (legacy alias for "null"; mixed, unknown, and descriptive outcomes are now separate directions)',
    };
    interpretation.push(`Only findings where the change ${dirPhrase[p.direction]}.`);
  }
  if (p.human_only) interpretation.push('Only outcomes evaluated in human cells, human islets, humanized mice, or people (classified at outcome level).');
  if (p.year_from || p.year_to) interpretation.push(`Published ${p.year_from ?? 'any year'} to ${p.year_to ?? 'now'}.`);

  const findingFilters = Boolean(gene || p.test || directionFilter || p.human_only);
  const matchesDirection = (d: Direction) => {
    if (!directionFilter) return true;
    if (directionFilter === 'null') return d === 'null' || d === 'neutral';
    return d === directionFilter;
  };
  const findingOk = (f: Finding) =>
    (!gene || f.genes.includes(gene)) &&
    (!p.test || f.tests.includes(p.test)) &&
    matchesDirection(f.direction) &&
    (!p.human_only || isHumanTier(f.outcome_tier ?? f.tier));
  const scope: SourceScope = p.source_scope ?? 'empirical';
  const scopeDesc: Record<SourceScope, string> = {
    empirical: 'Primary empirical studies with abstract or full-text evidence only; metadata-only citations, protocols, regulatory guidance, computational models, secondary summaries, and superseded preprints are excluded.',
    contextual: 'Non-empirical contextual records only (trial registry protocols, regulatory guidance, computational models, and secondary summaries/correspondence — not primary empirical evidence).',
    reviews: 'Non-empirical contextual records only (legacy alias for "contextual": includes trial registry protocols, regulatory guidance, computational models, and correspondence/secondary summaries — not primary empirical studies).',
    protocols: 'Clinical trial registry protocols only (administrative protocol records, not measured study outcomes).',
    regulatory: 'Regulatory and guidance documents only (non-empirical context).',
    models: 'Computational modeling and simulation records only (non-empirical primary class).',
    all: 'All bibliographic source classes (including metadata-only citations, protocols, guidance, models, secondary summaries, and superseded preprints, which carry no primary empirical certification weight).',
  };
  interpretation.push(scopeDesc[scope]);
  const matchesScope = (s: StudyIndexRecord) => {
    if (scope === 'all') return true;
    if (scope === 'empirical') return s.kind === 'study' && s.source_text_type !== 'Metadata_Only';
    if (scope === 'protocols') return s.record_class === 'trial_registry_protocol';
    if (scope === 'regulatory') return s.record_class === 'regulatory_or_guidance_document';
    if (scope === 'models') return s.record_class === 'computational_model_or_simulation';
    return s.kind === 'review_or_commentary';
  };
  const studyOk = (s: StudyIndexRecord) =>
    matchesScope(s) &&
    (p.year_from === undefined || s.year >= p.year_from) &&
    (p.year_to === undefined || s.year <= p.year_to) &&
    (!p.human_only || isHumanTier(s.tier) || Boolean(s.has_human_outcomes));

  const studyMap = await bundle.studyByPmid();
  const findingById = await bundle.findingsById();
  const scores = new Map<string, { study: number; findings: { id: string; score: number }[] }>();
  const slot = (pmid: string) => scores.get(pmid) ?? scores.set(pmid, { study: 0, findings: [] }).get(pmid)!;

  if (text && search) {
    interpretation.unshift(`Matched the words "${text}".`);
    let hits = search.search(text, { ...searchOptions, combineWith: 'AND' });
    if (hits.length < 5) {
      const loose = search.search(text, { ...searchOptions, combineWith: 'OR' });
      if (loose.length > hits.length) {
        hits = loose;
        interpretation.push('Few studies matched every word, so studies matching some of the words are included, best matches first.');
      }
    }
    // Every hit counts (there are at most a few thousand), so the total and the later pages are right.
    for (const h of hits) {
      const id = String(h.id);
      if (id.startsWith('S:')) slot(id.slice(2)).study = h.score;
      else {
        // The study comes from the finding itself: not every finding id starts with its PubMed ID.
        const pmid = findingById.get(id.slice(2))?.pmid;
        if (pmid) slot(pmid).findings.push({ id: id.slice(2), score: h.score });
      }
    }
  } else {
    for (const s of index) slot(s.pmid);
  }
  const ranked: { pmid: string; score: number; matches: Finding[] }[] = [];
  for (const [pmid, s] of scores) {
    const study = studyMap.get(pmid);
    if (!study || !studyOk(study)) continue;
    const own = byPmid.get(pmid) ?? [];
    let matches: Finding[];
    if (text) {
      const hitFindings = s.findings
        .sort((a, b) => b.score - a.score)
        .map((h) => findingById.get(h.id))
        .filter((f): f is Finding => Boolean(f) && findingOk(f as Finding));
      matches = hitFindings;
      if (!matches.length && s.study > 0) matches = own.filter(findingOk);
      if (findingFilters && !matches.length) continue;
      if (!matches.length && s.study === 0) continue;
    } else {
      matches = own.filter(findingOk);
      if (findingFilters && !matches.length) continue;
    }
    const top = s.findings.length ? Math.max(...s.findings.map((f) => f.score)) : 0;
    const extra = s.findings
      .map((f) => f.score)
      .sort((a, b) => b - a)
      .slice(1, 3)
      .reduce((n, v) => n + v, 0);
    const score = text ? Math.max(s.study, top) + 0.3 * extra : matches.length;
    ranked.push({ pmid, score, matches });
  }
  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ta = tierRank(studyMap.get(a.pmid)!.tier);
    const tb = tierRank(studyMap.get(b.pmid)!.tier);
    return ta - tb || studyMap.get(b.pmid)!.year - studyMap.get(a.pmid)!.year || a.pmid.localeCompare(b.pmid, undefined, { numeric: true });
  });

  const page = ranked.slice(offset, offset + limit);
  const items: StudyHit[] = page.map(({ pmid, matches }) => {
    const s = studyMap.get(pmid)!;
    const isDirectional = (d: Direction) => d === 'protective' || d === 'deleterious';
    const informative = [...matches].sort((a, b) => Number(isDirectional(b.direction)) - Number(isDirectional(a.direction)));
    const shownFindings = informative.slice(0, 3).map(briefFinding);
    // Reflect outcome-level evidence setting on the hit header so non-clinical or mixed-setting outcomes are never mislabeled under a study-level clinical heading.
    const matchedTiers = [...new Set(shownFindings.map((f) => f.outcome_tier))];
    const effectiveLevel =
      matchedTiers.length === 1 && matchedTiers[0] !== s.tier
        ? `${tierPlain(matchedTiers[0])} (manuscript-level: ${s.tier_plain})`
        : matchedTiers.length > 1
          ? `Mixed settings (${matchedTiers.map(tierPlain).join('; ')})`
          : s.tier_plain;
    return {
      pmid,
      id_type: s.id_type ?? (/^\d+$/.test(pmid) ? 'PMID' : /^NCT\d+$/i.test(pmid) ? 'NCT' : 'CEG'),
      id_value: s.id_value ?? pmid,
      cite: `${s.first_author} ${s.year}`,
      title: s.title,
      year: s.year,
      journal: s.journal,
      url: s.url,
      kind: s.kind,
      ...(s.record_class ? { record_class: s.record_class } : {}),
      source_text: s.source_text,
      source_text_type: s.source_text_type,
      evidence_level: effectiveLevel,
      tests: s.tests,
      genes: s.genes,
      findings_total: s.findings,
      matching_findings: shownFindings,
    };
  });
  const next = offset + limit < ranked.length ? offset + limit : null;
  return { total: ranked.length, offset, limit, next_offset: next, items, interpretation, warnings };
}
