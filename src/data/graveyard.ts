// The Idea Graveyard: ideas that the evidence argues against, or that carry a risk that needs a check. These are checks on paper, not lab results.
//
// The plain-English text lives in graveyard.json. A new entry, whether typed by hand or added by the review
// pipeline, is one more object in that file. An entry with a `source` takes its status, papers and evidence
// label from idea_graveyard_v0.5.json, which `npm run sync-data` copies from the OpenIslet repository, so they
// cannot drift. An entry without a `source` carries its own `level`, `papers` and `confidence`.
import raw from './idea_graveyard_v0.5.json';
import entries from './graveyard.json';

export type Level = 'BLOCK' | 'WARN';

export interface Rule {
  id: string;
  title: string;
  /** "1" to "5", or "manufacturing". */
  tests: string[];
  idea: string;
  why: string;
  check: string;
  instead: string;
  added: string;
  version: string;
  contribution?: string;
  level: Level;
  papers: string[];
  /** How sure we are, in plain words. */
  confidence: string;
  /** What kind of evidence it rests on, in plain words. */
  basis: string;
  /** True for the 10 combinatorial-grid rules; false for off-grid Stage-0 guardrails. */
  gridRule?: boolean;
}

interface Source {
  graveyard_id: string;
  severity_level: Level;
  curation_status: string;
  evidence_basis_class: string;
  supporting_pmids: string[];
  gridRule: boolean;
}

interface OffGridGuardrailRaw {
  guardrail_id: string;
  severity_level: Level;
  curation_status: string;
  evidence_basis_class: string;
  pmids: string[];
}

const confidence = (s: string): string => {
  if (s === 'corroborated') return 'Backed by published work';
  if (s === 'contested_single_study') return 'One study, and it is disputed';
  if (s === 'provisional_stage0_computational_guardrail') return 'Provisional Stage-0 guardrail, pending lab checks';
  if (s.startsWith('precautionary')) return 'A precaution, not yet shown';
  if (s.startsWith('conservative_project_exclusion')) return 'A cautious project decision';
  return s.replace(/_/g, ' ');
};

const basis = (s: string): string => {
  if (s === 'direct_islet_empirical') return 'Shown directly in islet cells';
  if (s === 'direct_in_silico_sequence_structural_and_contract_falsification')
    return 'Checked in DNA sequences, 3D structures, and contract rules';
  if (s === 'direct_in_silico_3engine_structural_md_3dfvm_genomic_and_fto_falsification')
    return 'Checked in 3D structure/MD, 3D transport models, genomics, and FTO rules';
  if (s === 'direct_in_silico_genomic_sequence_structural_pdb_portfolio_audit_and_contract_falsification')
    return 'Checked in DNA sequences, PDB structures, portfolio audits, and contract rules';
  if (s === 'direct_in_silico_structural_sequence_clinical_and_contract_falsification')
    return 'Checked in DNA sequences, 3D structures, clinical records, and contract rules';
  if (s === 'direct_in_silico_pk_structural_genomic_and_clinical_registry_falsification')
    return 'Checked in PK models, 3D structures, genomics, and clinical records';
  if (s === 'direct_in_silico_3d_fvm_analytical_diffusion_clinical_audit_and_contract_falsification')
    return 'Checked in 3D diffusion/FVM models, clinical audits, and contract rules';
  if (s === 'direct_in_silico_hydraulics_clinical_safety_and_contract_falsification')
    return 'Checked in hydraulic models, clinical safety limits, and contract rules';
  if (s === 'direct_in_silico_mass_transfer_perfusion_hydraulics_and_portfolio_falsification')
    return 'Checked in mass-transfer/hydraulic models and portfolio audits';
  if (s === 'direct_in_silico_krogh_fick_transport_mass_balance_and_preliminary_fto_scoping')
    return 'Checked in Krogh-Fick transport/mass-balance models and preliminary FTO checks';
  if (s === 'direct_in_silico_pde_and_primary_literature_provenance_falsification')
    return 'Checked in PDE transport models and primary literature provenance';
  if (s === 'direct_in_silico_statistical_pde_and_contract_falsification')
    return 'Checked in statistical/PDE models and contract rules';
  if (s === 'direct_construct_translation_pdb_geometry_and_literature_kinase_audit')
    return 'Checked in construct translations, PDB geometry, and kinase literature';
  if (s === 'direct_in_vitro_and_contract_falsification')
    return 'Anchored in published in-vitro assays and contract rules';
  if (s === 'direct_primary_literature_oncogenic_and_glycan_remodeling_falsification')
    return 'Anchored in primary oncology and glycan-remodeling literature';
  if (s === 'literature_nk_missing_self_and_open_track_gate_topology_audit')
    return 'Anchored in NK missing-self literature and gate topology audit';
  if (s === 'literature_promoter_silencing_and_track2_v2_construct_inventory_audit')
    return 'Anchored in promoter-silencing literature and construct inventory audit';
  if (s === 'human_genetic_constraint_and_islet_physiology_synthesis')
    return 'Synthesized from human genetic constraint and islet physiology';
  if (s === 'mechanistic_pathway_synthesis_from_islet_components')
    return 'Synthesized from islet signaling pathway components';
  if (s === 'mechanistic_synthesis_across_hla_immunogenetics_and_islet_studies')
    return 'Synthesized from HLA immunogenetics and islet studies';
  if (s.startsWith('direct_in_silico_')) return 'Checked in computational models and contract rules';
  if (s.startsWith('literature_risk_anchored')) return 'Anchored in published risk reports and exploratory single-cell models';
  if (s.startsWith('mechanistic_precaution')) return 'Reasoned from how the biology works';
  if (s === 'project_policy_exclusion') return 'A project policy';
  return s.replace(/_/g, ' ');
};

type Entry = Omit<Rule, 'level' | 'papers' | 'confidence' | 'basis'> & {
  source?: string;
  level?: Level;
  papers?: string[];
  confidence?: string;
  basis?: string;
};

const gridSources: Source[] = (raw.graveyard_entries as Omit<Source, 'gridRule'>[]).map((g) => ({
  ...g,
  gridRule: true,
}));
const offGridRaw = (
  (raw as { off_grid_molecular_dead_end_guardrails?: { guardrails?: OffGridGuardrailRaw[] } }).off_grid_molecular_dead_end_guardrails?.guardrails ?? []
);
const offGridSources: Source[] = offGridRaw.map((g) => ({
  graveyard_id: g.guardrail_id,
  severity_level: g.severity_level,
  curation_status: g.curation_status,
  evidence_basis_class: g.evidence_basis_class,
  supporting_pmids: g.pmids,
  gridRule: false,
}));
const sources: Source[] = [...gridSources, ...offGridSources];

export const rules: Rule[] = (entries as Entry[])
  .map((e) => {
    if (!e.source) {
      if (!e.level || !e.papers) throw new Error(`Idea Graveyard entry ${e.id} needs either a "source" or its own "level" and "papers".`);
      return { ...e, level: e.level, papers: e.papers, confidence: e.confidence ?? 'Not yet rated', basis: e.basis ?? '', gridRule: false } as Rule;
    }
    const matches = sources.filter((x) => x.graveyard_id.startsWith(e.source as string));
    if (matches.length !== 1) throw new Error(`graveyard.json entry ${e.id} must resolve to exactly one source rule; ${e.source} matches ${matches.length}. Re-run npm run sync-data.`);
    const s = matches[0];
    return {
      ...e,
      level: s.severity_level,
      papers: s.supporting_pmids,
      confidence: confidence(s.curation_status),
      basis: basis(s.evidence_basis_class),
      gridRule: s.gridRule,
    } as Rule;
  })
  .sort((a, b) => b.added.localeCompare(a.added) || b.version.localeCompare(a.version) || b.id.localeCompare(a.id));

// Every rule and off-grid Stage-0 guardrail in the repository must have plain-English text on this site.
const covered = new Set((entries as Entry[]).map((e) => e.source).filter(Boolean) as string[]);
for (const s of sources) {
  if (![...covered].some((c) => s.graveyard_id.startsWith(c))) {
    throw new Error(`Idea Graveyard drift: ${s.graveyard_id} is in the repository but has no entry in graveyard.json.`);
  }
}

export const ruleById = (id: string): Rule => {
  const r = rules.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown Idea Graveyard entry ${id}`);
  return r;
};

export const levelLabel = (l: Level): string => (l === 'BLOCK' ? 'Dead end' : 'Risky');
export const levelClass = (l: Level): string => (l === 'BLOCK' ? 'chip chip--block' : 'chip chip--warn');
export const levelMeaning = (l: Level): string =>
  l === 'BLOCK'
    ? 'A design that includes this idea scores zero or is ruled out before lab testing.'
    : 'A design that includes this idea needs a check before anyone relies on it.';

export const blockCount = rules.filter((r) => r.level === 'BLOCK').length;
export const warnCount = rules.filter((r) => r.level === 'WARN').length;
export const gridRulesCount = rules.filter((r) => r.gridRule).length;
export const offGridRulesCount = rules.filter((r) => !r.gridRule).length;
export const gridBlockCount = rules.filter((r) => r.gridRule && r.level === 'BLOCK').length;
export const gridWarnCount = rules.filter((r) => r.gridRule && r.level === 'WARN').length;

export const testNames: Record<string, string> = {
  '1': 'Test 1 · Insulin response',
  '2': 'Test 2 · Rejection and autoimmunity',
  '3': 'Test 3 · Early immune attack',
  '4': 'Test 4 · Cell stress',
  '5': 'Test 5 · Oxygen and safety',
  manufacturing: 'Making the cells',
};
