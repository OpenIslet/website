import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import MiniSearch from 'minisearch';
import searchConfig from '../src/core/search-config.json';
import { Bundle } from '../src/core/bundle';
import { FsStore } from '../src/node/fs-store';
import { searchStudies } from '../src/core/search';
import { conflictingEvidence, getStudy } from '../src/core/studies';
import { checkDraft } from '../src/core/draft';
import { createConnectorServer } from '../src/server';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const sha256 = (s: string) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

function makeSyntheticCegBundle() {
  const longQuote = 'A'.repeat(280) + ' measured primary human islet glucose-stimulated insulin secretion with "quoted reagent" control ' + 'B'.repeat(260); // > 600 chars with embedded straight quotes!
  const sharedQuote = 'Protocol status active and recruiting participants in multicenter clinical cohort without published results.';
  const longHash = sha256(longQuote);
  const sharedHash = sha256(sharedQuote);

  const studyIndex = [
    {
      pmid: '40757665',
      queue_id: 'R1_0334',
      id_type: 'PMID',
      id_value: '40757665',
      shard_key: '40757665',
      record_class: 'empirical_primary_study',
      has_human_outcomes: true,
      title: 'Survival of Transplanted Allogeneic Beta Cells with No Immunosuppression',
      first_author: 'Carlsson',
      senior_author: 'Schrepfer',
      year: 2025,
      journal: 'NEJM',
      doi: '10.1056/NEJMoa2503822',
      pmcid: null,
      kind: 'study',
      source_text: 'Primary empirical study (Context-Evidence Graph v1)',
      source_text_type: 'empirical_primary_study',
      tier: 'T1_Human_Clinical',
      tier_plain: 'Human, in the body',
      areas: ['Immune Evasion'],
      arms: 1,
      findings: 1,
      tests: ['2A', '3'],
      genes: ['B2M', 'CD47', 'CIITA'],
      directions: { protective: 1, deleterious: 0, neutral: 0 },
      url: 'https://pubmed.ncbi.nlm.nih.gov/40757665/',
    },
    {
      pmid: '37820008',
      queue_id: 'R1_0255',
      id_type: 'PMID',
      id_value: '37820008',
      shard_key: '37820008',
      record_class: 'empirical_primary_study',
      has_human_outcomes: true,
      title: 'CD47 blockade enhances insulin secretion',
      first_author: 'Ghimire',
      senior_author: 'Roberts',
      year: 2023,
      journal: 'Diabetes',
      doi: null,
      pmcid: null,
      kind: 'study',
      source_text: 'Primary empirical study (Context-Evidence Graph v1)',
      source_text_type: 'empirical_primary_study',
      tier: 'T4_Human_Islet_or_SC_Islet_InVitro',
      tier_plain: 'Human islets, in the dish',
      areas: ['Beta Cell Function'],
      arms: 2,
      findings: 1,
      tests: ['1'],
      genes: ['CD47'],
      directions: { protective: 1, deleterious: 0, neutral: 0 },
      url: 'https://pubmed.ncbi.nlm.nih.gov/37820008/',
    },
    {
      pmid: '18420489',
      queue_id: 'M0043',
      id_type: 'PMID',
      id_value: '18420489',
      shard_key: '18420489',
      record_class: 'empirical_primary_study',
      has_human_outcomes: false,
      title: 'Beta-cell PD-L1 overexpression delays autoimmune diabetes',
      first_author: 'Wang',
      senior_author: 'Chen',
      year: 2008,
      journal: 'Diabetes',
      doi: null,
      pmcid: null,
      kind: 'study',
      source_text: 'Primary empirical study (Context-Evidence Graph v1)',
      source_text_type: 'empirical_primary_study',
      tier: 'T5_Rodent_or_Xenogeneic_Only',
      tier_plain: 'Rodent or animal model',
      areas: ['Autoimmune Evasion'],
      arms: 2,
      findings: 1,
      tests: ['2B'],
      genes: ['CD274'],
      directions: { protective: 1, deleterious: 0, neutral: 0 },
      url: 'https://pubmed.ncbi.nlm.nih.gov/18420489/',
    },
    {
      pmid: '12554695',
      queue_id: 'M0319',
      id_type: 'PMID',
      id_value: '12554695',
      shard_key: '12554695',
      record_class: 'empirical_primary_study',
      has_human_outcomes: false,
      title: 'B7-H1 overexpression accelerates islet rejection',
      first_author: 'Subudhi',
      senior_author: 'Fu',
      year: 2004,
      journal: 'JCI',
      doi: null,
      pmcid: null,
      kind: 'study',
      source_text: 'Primary empirical study (Context-Evidence Graph v1)',
      source_text_type: 'empirical_primary_study',
      tier: 'T5_Rodent_or_Xenogeneic_Only',
      tier_plain: 'Rodent or animal model',
      areas: ['Autoimmune Evasion'],
      arms: 2,
      findings: 1,
      tests: ['2B'],
      genes: ['CD274'],
      directions: { protective: 0, deleterious: 1, neutral: 0 },
      url: 'https://pubmed.ncbi.nlm.nih.gov/12554695/',
    },
    {
      pmid: '40769155',
      queue_id: 'PMID:40769155',
      id_type: 'PMID',
      id_value: '40769155',
      shard_key: '40769155',
      record_class: 'empirical_primary_study',
      has_human_outcomes: true,
      title: 'PE7-SB2 MLH1 small binder enhances prime editing in human and mouse cells',
      first_author: 'Park',
      senior_author: 'Kim',
      year: 2025,
      journal: 'Nat Biotechnol',
      doi: null,
      pmcid: null,
      kind: 'study',
      source_text: 'Primary empirical study (Context-Evidence Graph v1)',
      source_text_type: 'empirical_primary_study',
      tier: 'T4B_Human_CellLine_InVitro',
      tier_plain: 'Human cell line, in the dish',
      areas: ['Genome Editing'],
      arms: 3,
      findings: 2,
      tests: ['5'],
      genes: [],
      directions: { protective: 2, deleterious: 0, neutral: 0 },
      url: 'https://pubmed.ncbi.nlm.nih.gov/40769155/',
    },
    {
      pmid: 'NCT05210530',
      queue_id: 'M0199',
      id_type: 'NCT',
      id_value: 'NCT05210530',
      shard_key: 'NCT05210530',
      record_class: 'trial_registry_protocol',
      has_human_outcomes: true,
      title: 'VCTX210A Clinical Trial Protocol',
      first_author: 'NCT05210530',
      senior_author: '',
      year: 2022,
      journal: 'ClinicalTrials.gov',
      doi: null,
      pmcid: null,
      kind: 'review_or_commentary',
      source_text: 'Clinical trial registry protocol',
      source_text_type: 'trial_registry_protocol',
      tier: 'T1_Human_Clinical',
      tier_plain: 'Human, in the body',
      areas: ['Clinical Protocol'],
      arms: 1,
      findings: 1,
      tests: ['1'],
      genes: [],
      directions: { protective: 0, deleterious: 0, neutral: 1 },
      url: 'https://clinicaltrials.gov/study/NCT05210530',
    },
    {
      pmid: 'M0335',
      queue_id: 'M0335',
      id_type: 'SPL set id',
      id_value: '24610d9f-0c5a-4f55-93b3-d456300bfd5d',
      shard_key: 'M0335',
      record_class: 'regulatory_or_guidance_document',
      has_human_outcomes: false,
      title: 'LANTIDRA Prescribing Information (SPL)',
      first_author: 'FDA',
      senior_author: '',
      year: 2026,
      journal: 'DailyMed',
      doi: null,
      pmcid: null,
      kind: 'review_or_commentary',
      source_text: 'Regulatory or guidance document',
      source_text_type: 'regulatory_or_guidance_document',
      tier: 'T6_Biophysical_Model_or_Regulatory',
      tier_plain: 'Model, bacterial/cell-free, or regulatory document',
      areas: ['Regulatory'],
      arms: 0,
      findings: 0,
      tests: ['5'],
      genes: [],
      directions: { protective: 0, deleterious: 0, neutral: 0 },
      url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=24610d9f-0c5a-4f55-93b3-d456300bfd5d',
    },
  ];

  const findings = [
    {
      id: 'R1_0334:O1', pmid: '40757665', queue_id: 'R1_0334', cite: 'Carlsson 2025', factor: 'UP421 edited islets', comparator: 'baseline',
      outcome: '12-week graft survival without immunosuppression', domain: 'Allo_T_Cell_or_DSA_Survival', tests: ['2A', '3'],
      direction: 'protective', penalty: false, quote: null, quote_sha256: longHash, span: 'abstract', table: null,
      stat: { type: 'descriptive', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: 1, control_n: null },
      tier: 'T1_Human_Clinical', outcome_tier: 'T1_Human_Clinical', outcome_provenance: 'empirical',
      blueprint_polarity: 'supports', edge_ids: ['R1_0334:L1'], edge_genes: ['B2M', 'CD47', 'CIITA'], attribution_scope: 'combined_multigene_product',
      genes: ['B2M', 'CD47', 'CIITA'],
    },
    {
      id: 'R1_0255:O1', pmid: '37820008', queue_id: 'R1_0255', cite: 'Ghimire 2023', factor: 'CD47 blockade', comparator: 'CD47 intact',
      outcome: 'CD47 blockade raised GSIS in human islets', domain: 'Metabolic_and_Biphasic_GSIS_Maturation', tests: ['1'],
      direction: 'protective', penalty: false, quote: null, quote_sha256: sha256('ghimire quote'), span: 'abstract', table: null,
      stat: { type: 'qualitative', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T4_Human_Islet_or_SC_Islet_InVitro', outcome_tier: 'T4_Human_Islet_or_SC_Islet_InVitro', outcome_provenance: 'empirical',
      blueprint_polarity: 'scoping_qualification', edge_ids: ['R1_0255:L1'], edge_genes: ['CD47'], attribution_scope: 'direct_cited_outcome',
      genes: ['CD47'],
    },
    {
      id: 'M0043:O3', pmid: '18420489', queue_id: 'M0043', cite: 'Wang 2008', factor: 'PD-L1 transgenic', comparator: 'WT NOD',
      outcome: 'Reduced spontaneous diabetes in NOD mice', domain: 'Autoimmune_TCR_or_AutoAb_Evasion', tests: ['2B'],
      direction: 'protective', penalty: false, quote: null, quote_sha256: sha256('wang pdl1 quote'), span: 'results', table: null,
      stat: { type: 'qualitative', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T5_Rodent_or_Xenogeneic_Only', outcome_tier: 'T5_Rodent_or_Xenogeneic_Only', outcome_provenance: 'empirical',
      blueprint_polarity: 'supports', edge_ids: ['M0043:L1'], edge_genes: ['CD274'], attribution_scope: 'direct_cited_outcome',
      genes: ['CD274'],
    },
    {
      id: 'M0319:O1', pmid: '12554695', queue_id: 'M0319', cite: 'Subudhi 2004', factor: 'B7-H1 transgenic islets', comparator: 'WT islets',
      outcome: 'Accelerated allogeneic islet rejection under B7-H1 expression', domain: 'Autoimmune_TCR_or_AutoAb_Evasion', tests: ['2B'],
      direction: 'deleterious', penalty: true, quote: null, quote_sha256: sha256('subudhi b7h1 quote'), span: 'abstract', table: null,
      stat: { type: 'qualitative', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T5_Rodent_or_Xenogeneic_Only', outcome_tier: 'T5_Rodent_or_Xenogeneic_Only', outcome_provenance: 'empirical',
      blueprint_polarity: 'contradicts', edge_ids: ['M0319:L1'], edge_genes: ['CD274'], attribution_scope: 'direct_cited_outcome',
      genes: ['CD274'],
    },
    {
      id: 'PMID:40769155:O1', pmid: '40769155', queue_id: 'PMID:40769155', cite: 'Park 2025', factor: 'PE7-SB2 in HeLa', comparator: 'PE7',
      outcome: '2.5-fold prime-editing gain in human HeLa cells', domain: 'Somatic_Mutation_and_Genomic_Stability', tests: ['5'],
      direction: 'protective', penalty: false, quote: null, quote_sha256: sha256('hela quote'), span: 'abstract', table: null,
      stat: { type: 'ratio', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T4B_Human_CellLine_InVitro', outcome_tier: 'T4B_Human_CellLine_InVitro', outcome_provenance: 'empirical',
      blueprint_polarity: 'novel_upgrade_hypothesis', edge_ids: ['PMID:40769155:L1'], edge_genes: [], genes: [],
    },
    {
      id: 'PMID:40769155:O3', pmid: '40769155', queue_id: 'PMID:40769155', cite: 'Park 2025', factor: 'PE7-SB2 in mice', comparator: 'PE7',
      outcome: '18.8-fold prime-editing gain in mouse Neuro2a cells', domain: 'Somatic_Mutation_and_Genomic_Stability', tests: ['5'],
      direction: 'protective', penalty: false, quote: null, quote_sha256: sha256('mouse n2a quote'), span: 'abstract', table: null,
      stat: { type: 'ratio', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T4B_Human_CellLine_InVitro', outcome_tier: 'T5_Rodent_or_Xenogeneic_Only', outcome_provenance: 'empirical',
      blueprint_polarity: 'novel_upgrade_hypothesis', edge_ids: ['PMID:40769155:L1'], edge_genes: [], genes: [],
    },
    {
      id: 'M0199:O4', pmid: 'NCT05210530', queue_id: 'M0199', cite: 'NCT05210530 2022', factor: 'Protocol', comparator: 'none',
      outcome: 'Protocol enrollment status', domain: 'InVivo_Glycemic_Cure_and_Graft_Longevity', tests: ['1'],
      direction: 'neutral', penalty: false, quote: null, quote_sha256: sharedHash, span: 'registry', table: null,
      stat: { type: 'descriptive', unit: null, p: null, effect: null, treatment_mean: null, control_mean: null, treatment_n: null, control_n: null },
      tier: 'T1_Human_Clinical', outcome_tier: 'T1_Human_Clinical', outcome_provenance: 'empirical',
      blueprint_polarity: null, edge_ids: [], edge_genes: [], genes: [],
    },
  ];

  const fileMap = new Map<string, string>();
  const addJson = (p: string, v: unknown) => fileMap.set(p, JSON.stringify(v));
  addJson('studies/index.json', studyIndex);
  fileMap.set('findings.jsonl', findings.map((f) => JSON.stringify(f)).join('\n') + '\n');
  for (const s of studyIndex) {
    addJson(`studies/${s.shard_key}.json`, {
      study_metadata: { pmid: s.pmid, queue_id: s.queue_id, title: s.title, first_author: s.first_author, senior_author: s.senior_author, pub_year: s.year, journal: s.journal, doi: s.doi, pmcid: s.pmcid, url: s.url },
      arms: [],
      outcomes: findings.filter((f) => f.pmid === s.pmid),
      cross_study_discovery_bridges: { causal_mechanism_edges: [] },
    });
  }
  addJson('graph/target-genes.json', {
    genes: {
      CD47: { studies_count: 2, gates: ['Test 1', 'Test 3'], studies: [{ pmid: '40757665', cite: 'Carlsson 2025' }, { pmid: '37820008', cite: 'Ghimire 2023' }] },
      CD274: { studies_count: 2, gates: ['Test 2B'], studies: [{ pmid: '18420489', cite: 'Wang 2008' }, { pmid: '12554695', cite: 'Subudhi 2004' }] },
      SERPINB9: { studies_count: 0, gates: ['Test 2B'], studies: [] },
      B2M: { studies_count: 1, gates: ['Test 2A'], studies: [{ pmid: '40757665', cite: 'Carlsson 2025' }] },
    },
    vocabulary: ['B2M', 'CD47', 'CD274', 'CIITA', 'SERPINB9'],
    aliases: { 'PD-L1': 'CD274', 'B7-H1': 'CD274' },
  });
  addJson('graph/tradeoffs.json', []);
  const mini = new MiniSearch({ fields: searchConfig.fields, idField: searchConfig.idField });
  mini.addAll(studyIndex.map((s) => ({ id: `S:${s.pmid}`, title: s.title, authors: s.first_author, journal: s.journal, genes: s.genes.join(' '), tests: s.tests.join(' ') })));
  fileMap.set('search/index.json', JSON.stringify(mini) + '\n');
  addJson('graveyard/rules.json', []);
  addJson('graveyard/entries.json', []);
  addJson('graveyard/modules.json', { axes: {}, modules: {} });
  addJson('questions/open-questions.json', []);
  addJson('contributions/ledger.json', { outcomes: [], records: [] });
  addJson('prompts/structure.json', {
    draft: { title: 'Short title', fields: [{ name: 'Type', options: ['Improvement'] }, { name: 'Claim in one sentence', options: null }, { name: 'In plain English', options: null }, { name: 'Affects test', options: null }, { name: 'Affects design', options: null }], headings: ['Evidence', 'What I propose changing', 'How this could be wrong', 'Cheapest way to check it', 'AI tools used'] },
    review: { title: 'Review', fields: [{ name: 'Claim reviewed', options: null }, { name: 'Verdict', options: ['Supported', 'Partly supported', 'Not supported', 'Cannot tell'] }, { name: 'Confidence', options: ['Low', 'Medium', 'High'] }, { name: 'Submit to OpenIslet?', options: ['Yes', 'No'] }, { name: 'In plain English', options: null }], headings: ['What I checked', 'Evidence for', 'Evidence against', 'Idea Graveyard check', 'Other ways it could fail', 'Cheapest way to settle it', 'AI tools used'] },
    consent: 'CC BY 4.0',
    accepted_review_verdicts: ['Supported', 'Partly supported'],
  });
  addJson('versions/versions.json', { family: 'islet-1', explainer: '', cadence: '', draft: { id: 'islet-1-draft', name: 'Draft', status: 'open draft', frozen: false, doi: null, opens: '2026-10-25', release_when_it_opens: 'v0.8.0', blueprint_release_in_this_bundle: 'v0.8.0' }, locked: [], planned: [], history: [] });

  const files = [...fileMap.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([p, txt]) => ({ path: p, bytes: Buffer.byteLength(txt, 'utf8'), sha256: sha256(txt) }));
  const fingerprint = sha256(files.map((f) => `${f.path}\t${f.sha256}`).join('\n'));
  const generation = `gen-${fingerprint.slice(0, 16)}`;
  const meta = {
    schema: 'openislet-bundle/1',
    id: 'islet-1-draft',
    generation,
    name: 'Synthetic CEG Draft',
    family: 'islet-1',
    frozen: false,
    doi: null,
    blueprint_release: 'v0.8.0',
    release_date: '2026-11-30',
    fingerprint,
    counts: { studies: studyIndex.length, arms: 10, findings: findings.length, designs: 2160, feasible: 100, blocked: 2060, graveyard_rules: 0, open_questions: 0, genes: 5 },
    licence: { summary: 'CC BY 4.0', credit: 'OpenIslet' },
    quote_policy: { per_paper_verbatim_ceiling_characters: 0, withheld_quotes: findings.length, shown_quotes: 0, note: '', guard: { description: '', withheld: { outcome_wording: 0, modifier_conditions: 0, variant_descriptions: 0, residual_wording: 0 }, verified_against_source_texts: true, source_texts_checked: studyIndex.length } },
    mapping: { tests_from_outcome_domain: { Clinical_Pharmacodynamics_or_Target_Depletion: ['5'] }, tiers: {}, note: '' },
    source: { evidence_database: 'context_evidence_graph_v1.json' },
    optional_missing: [],
    files,
  };
  const store = {
    async read(_bundleId: string, rel: string) {
      if (rel === 'meta.json') return JSON.stringify(meta);
      const prefix = `generations/${generation}/`;
      if (rel.startsWith(prefix)) return fileMap.get(rel.slice(prefix.length)) ?? null;
      return null;
    },
  };
  return { bundle: new Bundle(store, 'islet-1-draft'), store, longQuote, sharedQuote };
}

describe('CEG v1 cutover contracts (polarity, outcome-level human_only, typed IDs, canonical quotes)', () => {
  it('enforces strict edge-cited-outcome polarity: separates CD47 scope caveat from CD274 hard contradiction and blocks SERPINB9 false positive', async () => {
    const { bundle } = makeSyntheticCegBundle();

    const cd47 = await conflictingEvidence(bundle, 'CD47');
    expect(cd47.counts.improved).toBe(1);
    expect(cd47.counts.impaired).toBe(0); // Ghimire is scope_qualification, NOT hard contradiction!
    expect(cd47.counts.qualifying).toBe(1);
    expect(cd47.counts.improved + cd47.counts.impaired + cd47.counts.qualifying + cd47.counts.mixed + cd47.counts.upgrade_only).toBe(cd47.counts.studies);
    expect(cd47.improved[0].pmid).toBe('40757665');
    expect(cd47.improved[0].evidence_level).toBe('Human, in the body');
    expect(cd47.improved[0].attribution_scope).toBe('combined_multigene_product');
    expect(cd47.qualifying[0].pmid).toBe('37820008');

    const cd274 = await conflictingEvidence(bundle, 'PD-L1');
    expect(cd274.gene).toBe('CD274');
    expect(cd274.counts.improved).toBe(1);
    expect(cd274.counts.impaired).toBe(1); // Hard contradiction M0319 preserved!
    expect(cd274.impaired[0].pmid).toBe('12554695');

    const sb9 = await conflictingEvidence(bundle, 'SERPINB9');
    expect(sb9.counts.studies).toBe(0); // Negative control: M0043 PD-L1 NEVER leaks into SERPINB9!
  });

  it('enforces outcome-level human_only filtering inside mixed human+mouse T4B studies', async () => {
    const { bundle } = makeSyntheticCegBundle();
    const res = await searchStudies(bundle, { human_only: true, test: '5' });
    expect(res.items).toHaveLength(1);
    expect(res.items[0].pmid).toBe('40769155');
    // O1 (HeLa T4B) is returned; O3 (mouse Neuro2a T5X) is strictly excluded!
    expect(res.items[0].matching_findings.map((f) => f.id)).toEqual(['PMID:40769155:O1']);
  });

  it('round-trips non-PMID identifiers (NCT, SPL UUID, queue_id) through get_study and openislet://study/{id}', async () => {
    const { bundle, store } = makeSyntheticCegBundle();
    const nct = await getStudy(bundle, 'NCT05210530');
    expect(nct.found).toBe(true);
    if (nct.found) expect(nct.url).toBe('https://clinicaltrials.gov/study/NCT05210530');

    const spl = await getStudy(bundle, '24610d9f-0c5a-4f55-93b3-d456300bfd5d');
    expect(spl.found).toBe(true);
    if (spl.found) expect(spl.pmid).toBe('M0335');

    // Verify openislet://study/{id} MCP resource serves non-PMID study cleanly
    const server = createConnectorServer({
      store,
      config: { activeBundle: 'islet-1-draft', submissionsOpen: false, simulatedSurvival: false, scenarioScores: true },
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    const client = new Client({ name: 'test', version: '1.0' });
    await client.connect(clientTransport);
    const r = await client.readResource({ uri: 'openislet://study/NCT05210530' });
    const parsed = JSON.parse((r.contents[0] as { text: string }).text);
    expect(parsed.study_metadata.pmid).toBe('NCT05210530');
    await client.close();
  });

  it('verifies >500-char quotes with embedded straight quotes and rejects wrong NCT citations in check_draft', async () => {
    const { bundle, longQuote, sharedQuote } = makeSyntheticCegBundle();
    const draft = [
      '# Test long quote and NCT citation guard',
      '**Type:** Improvement',
      '**Claim in one sentence:** Verifies long quotes and non-PMID citation binding.',
      '**In plain English:** Checks that long quotes match and wrong trial numbers fail.',
      '**Affects test:** 1',
      '**Affects design:** Design A',
      '## Evidence',
      `> ${longQuote}`,
      `- Correct PMID 40757665: “${longQuote}”`,
      `- Wrong NCT99999999 citation on shared digest: “${sharedQuote}”`,
      `- Correct NCT05210530 citation on shared digest: “${sharedQuote}”`,
      '## What I propose changing',
      'Test change.',
      '## How this could be wrong',
      'Test caveat.',
      '## Cheapest way to check it',
      'Run unit test.',
      '## AI tools used',
      'Test suite.',
    ].join('\n');
    const review = [
      '# Review: Test',
      '**Claim reviewed:** Checks long quote and NCT binding.',
      '**Verdict:** Supported',
      '**Confidence:** High',
      '**Submit to OpenIslet?** Yes',
      '**In plain English:** All checks passed.',
      '## What I checked',
      'Checked.',
      '## Evidence for',
      'Matched.',
      '## Evidence against',
      'None.',
      '## Idea Graveyard check',
      'None.',
      '## Other ways it could fail',
      'None.',
      '## Cheapest way to settle it',
      'Test.',
      '## AI tools used',
      'Test.',
    ].join('\n');
    const cfg = { activeBundle: 'islet-1-draft', submissionsOpen: false, simulatedSurvival: false, scenarioScores: true };
    const ans = await checkDraft(bundle, cfg, { draft, review });
    const quotes = ans.data.quotes as { checked: number; matched: number; wrong_paper: number };
    // Quote 1 (blockquote >600 chars, uncited) -> matches; Quote 2 (PMID 40757665 >600 chars with embedded quotes) -> matches;
    // Quote 3 (wrong NCT99999999!) -> wrong_paper; Quote 4 (correct NCT05210530!) -> matches!
    expect(quotes.checked).toBe(4);
    expect(quotes.matched).toBe(3);
    expect(quotes.wrong_paper).toBe(1);
  });

  it('rejects wrong-paper citations with Unicode NBSP (PMID\\u00A099999999) and bare wrong DOIs in check_draft', async () => {
    const { bundle, longQuote } = makeSyntheticCegBundle();
    const draft = [
      '# Test NBSP and bare DOI citation guard',
      '**Type:** Improvement',
      '**Claim in one sentence:** Rejects nonbreaking-space wrong PMIDs and bare wrong DOIs.',
      '**In plain English:** Catches wrong citations even with nonbreaking spaces or bare DOIs.',
      '**Affects test:** 1',
      '**Affects design:** Design A',
      '## Evidence',
      `- Wrong NBSP PMID\u00A099999999: “${longQuote}”`,
      `- Bare wrong DOI 10.1038/s41586-024-99999-z: “${longQuote}”`,
      `- Bare correct DOI 10.1056/NEJMoa2503822: “${longQuote}”`,
      '## What I propose changing',
      'Test.',
      '## How this could be wrong',
      'Test.',
      '## Cheapest way to check it',
      'Test.',
      '## AI tools used',
      'Test.',
    ].join('\n');
    const review = [
      '# Review: Test',
      '**Claim reviewed:** Rejects NBSP wrong PMIDs and bare wrong DOIs.',
      '**Verdict:** Supported',
      '**Confidence:** High',
      '**Submit to OpenIslet?** Yes',
      '**In plain English:** Verified.',
      '## What I checked',
      'Checked.',
      '## Evidence for',
      'Matched.',
      '## Evidence against',
      'None.',
      '## Idea Graveyard check',
      'None.',
      '## Other ways it could fail',
      'None.',
      '## Cheapest way to settle it',
      'Test.',
      '## AI tools used',
      'Test.',
    ].join('\n');
    const cfg = { activeBundle: 'islet-1-draft', submissionsOpen: false, simulatedSurvival: false, scenarioScores: true };
    const ans = await checkDraft(bundle, cfg, { draft, review });
    const quotes = ans.data.quotes as { checked: number; matched: number; wrong_paper: number };
    expect(quotes.checked).toBe(3);
    expect(quotes.matched).toBe(1);
    expect(quotes.wrong_paper).toBe(2);
  });

  it('prevents cross-edge polarity bleed and sibling-outcome gene bleed on real CEG bundle shards (R1_0013, M3217, CD46/MCP-1, 38401844, 40769155)', async () => {
    const store = new FsStore('./bundle');
    const bundle = new Bundle(store, 'islet-1-draft');

    // 1. R1_0013 (PMID 12107727): CTLA4 must NOT borrow "supports" from L1 (PD-L1 target); stays upgrade_only via L2!
    const ctla4 = await conflictingEvidence(bundle, 'CTLA4', 100);
    expect(ctla4.improved.some((x) => x.pmid === '12107727')).toBe(false);
    expect(ctla4.impaired.some((x) => x.pmid === '12107727')).toBe(false);

    // 2. M3217:O1 (PMID 10480601): must NOT acquire FAS from sibling outcome M3217:O2!
    const byId = await bundle.findingsById();
    const m3217o1 = byId.get('M3217:O1');
    const m3217o2 = byId.get('M3217:O2');
    expect(m3217o1).toBeDefined();
    expect(m3217o2).toBeDefined();
    expect(m3217o1!.genes).not.toContain('FAS');
    expect(m3217o1!.edge_genes ?? []).not.toContain('FAS');
    expect(m3217o2!.genes).toContain('FAS');

    // 3. CD46 must NOT match chemokine MCP-1 / CCL2!
    const allFindings = await bundle.findings();
    const mcp1Only = allFindings.filter(
      (f) => /\bMCP-?1\b/i.test(`${f.factor} ${f.outcome}`) && !/\b(?:CD46|membrane cofactor protein)\b/i.test(`${f.factor} ${f.outcome}`),
    );
    for (const f of mcp1Only) {
      expect(f.genes, `MCP-1 finding ${f.id} falsely tagged CD46`).not.toContain('CD46');
    }

    // 4. getStudy projection on real CEG shard 38401844 preserves CEG arms, non-edit interventions, mechanisms, and outcome tiers/provenance + Test 2B!
    const s384 = await getStudy(bundle, '38401844');
    expect(s384.found).toBe(true);
    if (s384.found) {
      expect(s384.arms.length).toBeGreaterThan(0);
      expect(s384.arms.some((a) => a.interventions.length > 0)).toBe(true);
      expect(s384.arms.every((a) => !a.edits.some((e) => /^(?:none|vehicle|placebo|control|pbs)$/i.test(e.gene)))).toBe(true);
      expect(s384.mechanism.length).toBeGreaterThan(0);
      expect(s384.tests).toContain('2B');
      expect(s384.tests).toContain('3');
      const o5 = s384.findings.find((f) => f.id === 'PMID:38401844:O5');
      expect(o5?.outcome_tier).toBe('T5_Rodent_or_Xenogeneic_Only');
      expect(o5?.outcome_provenance).toBe('empirical');
    }

    // 5. getStudy on abstract-only CEG study 40769155 surfaces the abstract-only notice!
    const s407 = await getStudy(bundle, '40769155');
    expect(s407.found).toBe(true);
    if (s407.found) {
      expect(s407.notes.some((n) => /Only the abstract of this paper was read/i.test(n))).toBe(true);
    }

    // 6. IIP-0046 (DEC-126) CEG v1 record repairs:
    //    (a) M2831:O4 (PMID 24024120 TOSO downregulation) flipped to deleterious & FCMR/FAIM3/TOSO aliased
    const m2831o4 = byId.get('M2831:O4');
    expect(m2831o4?.direction).toBe('deleterious');
    const fcmr = await conflictingEvidence(bundle, 'FAIM3', 20);
    expect(fcmr.found).toBe(true);
    expect(fcmr.gene).toBe('FCMR');
    const toso = await conflictingEvidence(bundle, 'TOSO', 20);
    expect(toso.found).toBe(true);
    expect(toso.gene).toBe('FCMR');
    //    (b) M0116:O2 (PMID 26758067 FADD siRNA protective) + M0116:L1 (supports) surface on BOTH FAS & FADD
    const fas = await conflictingEvidence(bundle, 'FAS', 20);
    expect(fas.found).toBe(true);
    expect(fas.improved.some((x) => x.pmid === '26758067')).toBe(true);
    //    (c) M0032 (Leite 2020 PMID 32668238, sole Full_Text FAS study) surfaces on FAS target-gene roster
    expect(fas.improved.some((x) => x.pmid === '32668238')).toBe(true);
    const fadd = await conflictingEvidence(bundle, 'FADD', 20);
    expect(fadd.found).toBe(true);
    expect(fadd.improved.some((x) => x.pmid === '26758067')).toBe(true);
  });
});
