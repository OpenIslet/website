#!/usr/bin/env node
// Builds a versioned, immutable data bundle for the connector strictly from Context-Evidence Graph v1.
//
//   npm run export    science repo  -> connector/export   (the public files only; read-only on the science repo)
//   npm run bundle    export + website content -> connector/bundle/<id>/
//
// CEG v1 cutover: Context-Evidence Graph v1 (data/extracted/context_evidence_graph_v1.json) is the sole
// live evidence database for the MCP connector. Legacy Ring-1 files (ring1_atomic_effects_v0.5.jsonl,
// data/extracted/[0-9]*.json, cross_study_discovery_graph.json) are NEVER read by this builder.
//
// Options: --id islet-1-draft  --name "Islet-1 open draft"  --export <dir>  --out <dir>  --frozen  --doi <doi>
import { validateDestination, verifyPublicExport, readPublicArtifact, writeBundleAtomically } from './bundle-io.mjs';
import { buildRepoCatalog } from './repo-catalog.mjs';
import { build } from 'esbuild';
import { acquireSyncLock } from '../../scripts/sync-io.mjs';
import { readRegularFile } from './regular-files.mjs';
import MiniSearch from 'minisearch';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const connector = path.resolve(here, '..');
const website = path.resolve(connector, '..');

// ---------------------------------------------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------------------------------------------
const opts = { id: 'islet-1-draft', name: null, export: path.join(connector, 'export'), out: null, frozen: false, doi: null };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--frozen') opts.frozen = true;
  else if (a === '--id') opts.id = process.argv[++i];
  else if (a === '--name') opts.name = process.argv[++i];
  else if (a === '--export') opts.export = path.resolve(process.argv[++i]);
  else if (a === '--out') opts.out = path.resolve(process.argv[++i]);
  else if (a === '--doi') opts.doi = process.argv[++i];
  else throw new Error(`Unknown option ${a}`);
}
const outDir = opts.out ?? path.join(connector, 'bundle', opts.id);
const buildLock = await acquireSyncLock(website);
try {
validateDestination(outDir, opts.id, [website, opts.export]);
const verifiedManifest = verifyPublicExport(opts.export);
const verifiedManifestBytes = readRegularFile(opts.export, 'manifest.json');
await import('./sync-tool-schemas.mjs');

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const readExport = rel => rel === 'manifest.json' ? verifiedManifestBytes : readPublicArtifact(opts.export, verifiedManifest, rel);
const readJson = rel => JSON.parse(readExport(rel).toString('utf8'));
const exists = (rel) => fs.existsSync(path.join(opts.export, rel));

/** Every file in the bundle: path -> Buffer. Written in one go at the end. */
const files = new Map();
function put(rel, data, { pretty = true } = {}) {
  let buf;
  if (Buffer.isBuffer(data)) buf = data;
  else if (typeof data === 'string') buf = Buffer.from(data, 'utf8');
  else buf = Buffer.from((pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data)) + '\n', 'utf8');
  if (files.has(rel)) throw new Error(`Bundle file written twice: ${rel}`);
  files.set(rel, buf);
}

if (!fs.existsSync(path.join(opts.export, 'manifest.json'))) {
  throw new Error(`No public export at ${opts.export}. Run "npm run export" first.`);
}

// ---------------------------------------------------------------------------------------------------------------
// The website's own content, compiled in memory
// ---------------------------------------------------------------------------------------------------------------
async function loadSite() {
  const result = await build({
    entryPoints: [path.join(here, 'site-entry.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    loader: { '.json': 'json' },
    define: {
      'import.meta.env': '{}',
      'import.meta.env.PUBLIC_SHOW_SAMPLE_LEADERBOARDS': '"false"',
      'import.meta.env.PUBLIC_CONNECTOR_STATUS': '"planned"',
      'import.meta.env.PUBLIC_HERO_BACKGROUND': '"photo"',
      'import.meta.env.PUBLIC_SHOW_SCENARIO_INDICES': '"true"',
      'import.meta.env.PUBLIC_SUBMISSIONS_OPEN': '"false"',
    },
    logLevel: 'silent',
  });
  const code = result.outputFiles[0].text;
  try {
    return await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  } catch (error) {
    const message = String(error?.stack ?? error).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g, '<website content>');
    throw new Error(`Could not load the website's content (src/data). ${message.split('\n').slice(0, 6).join('\n')}`);
  }
}
const site = await loadSite();
const { release, fillTokens, specTokens } = site;
if (release.source_manifest_sha256 !== sha256(verifiedManifestBytes)
  || release.source_ranking_sha256 !== verifiedManifest.artifacts['data/extracted/islet1_candidate_stack_rankings.json']?.sha256) {
  throw new Error("Website numbers do not belong to this public export: this website copy and the blueprint repository are from different releases. Use the blueprint release this website was built from (src/data/release.json names its version and date). If you maintain both, run npm run sync-data and export again.");
}

// ---------------------------------------------------------------------------------------------------------------
// Plain-English labels for CEG v1 fidelity tiers, record classes, and tests
// ---------------------------------------------------------------------------------------------------------------
const TIERS = {
  T1_Human_Clinical: 'Human, in the body',
  T2_NHP: 'Non-human primate',
  T3_Humanized_Mouse: 'Human cells in mice',
  T4_Human_Islet_or_SC_Islet_InVitro: 'Human islets, in the dish',
  T4B_Human_CellLine_InVitro: 'Human cell line, in the dish',
  T5_Rodent_or_Xenogeneic_Only: 'Rodent or animal model',
  T6_Biophysical_Model_or_Regulatory: 'Model, bacterial/cell-free mechanism, or regulatory document',
  T5U_Unresolved_Species_or_Model: 'Species or model not stated in source',
};
const HUMAN_TIERS = new Set([
  'T1_Human_Clinical',
  'T3_Humanized_Mouse',
  'T4_Human_Islet_or_SC_Islet_InVitro',
  'T4B_Human_CellLine_InVitro',
]);
const RECORD_CLASS_KIND = {
  empirical_primary_study: 'study',
  superseded_preprint_duplicate: 'superseded_preprint',
  correspondence_or_secondary_summary: 'review_or_commentary',
  trial_registry_protocol: 'review_or_commentary',
  regulatory_or_guidance_document: 'review_or_commentary',
  computational_model_or_simulation: 'review_or_commentary',
};
const RECORD_CLASS_LABEL = {
  empirical_primary_study: 'Primary empirical study (Context-Evidence Graph v1)',
  superseded_preprint_duplicate: 'Preprint, replaced by the published paper',
  correspondence_or_secondary_summary: 'Secondary summary or correspondence (non-primary)',
  trial_registry_protocol: 'Clinical trial registry protocol',
  regulatory_or_guidance_document: 'Regulatory or guidance document',
  computational_model_or_simulation: 'Computational model or simulation',
};
const DIRECTION_MAP = {
  favorable_to_intervention: 'protective',
  unfavorable_or_toxic: 'deleterious',
  null_or_no_difference: 'null',
  context_dependent_or_mixed: 'mixed',
  descriptive_or_neutral: 'descriptive',
  unknown_or_unresolvable: 'unknown',
};
const MEAN_STAT_TYPES = new Set(['mean_sem', 'mean_sd', 'mean_unspecified_spread']);
const NON_HUMAN_OUTCOME_RE = /\b(murine\s+model|mouse\s+model|mouse\s+lupus|mouse\s+ibd|rat\s+model|nod\s+mice|c57bl\/?6|balb\/?c|stz[- ]diabetic\s+mice|streptozotocin[- ]diabetic\s+mice|syngeneic\s+mice|allogeneic\s+mice|murine\s+islet|mouse\s+islet|rat\s+islet|porcine\s+islet|cynomolgus|rhesus\s+macaque|non[- ]?human\s+primate)\b/i;
const HUMAN_OUTCOME_RE = /\b(human|patient|clinical|phase\s*[1-3i]|hpsc|hesc|hipsc|sc[- ]?islet|humanized|pbMC|healthy\s+volunteer)\b/i;
const DOMAIN_TESTS = {
  Differentiation_Yield_and_Lineage_Purity: ['1'],
  Metabolic_and_Biphasic_GSIS_Maturation: ['1'],
  Alpha_Delta_Paracrine_CounterRegulation: ['1'],
  Allo_T_Cell_or_DSA_Survival: ['2A'],
  Surface_HLA_or_Transgene_Expression_Level: ['2A', '3'],
  Autoimmune_TCR_or_AutoAb_Evasion: ['2B'],
  NK_or_Macrophage_Innate_Survival: ['3'],
  Complement_or_IBMIR_Coagulation_Block: ['2B', '3'],
  Cytokine_IFN_NFkB_or_ER_Stress_Survival: ['4'],
  Granzyme_or_Fas_Apoptosis_Resistance: ['4'],
  Amyloid_hIAPP_or_Enterovirus_Protection: ['4'],
  Hypoxia_72h_or_Vascular_Inosculation: ['5'],
  Somatic_Mutation_and_Genomic_Stability: ['5'],
  Clinical_Pharmacodynamics_or_Target_Depletion: ['5'],
  InVivo_Glycemic_Cure_and_Graft_Longevity: [],
};
const AXIS_NAMES = {
  allo: 'Immune cloak (hiding from donor-cell rejection)',
  autoantigen: 'Autoimmune targets',
  cytokine: 'Protection from inflammation and killer-cell toxins',
  er_stress: 'Cell stress and amyloid',
  niche: 'Graft environment (blood supply and oxygen)',
  safety: 'Safety switch',
};
const tidy = (s) => String(s ?? '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
const plainTests = (s) => String(s ?? '').replace(/\bGate\s?(\d[AB]?)/gi, 'Test $1');
const isStructuredStub = (s) => typeof s === 'string' && /^\[Structured\s+/i.test(s.trim());
const isRedacted = (s) => typeof s === 'string' && (s.startsWith('[REDACTED_') || isStructuredStub(s));

// ---------------------------------------------------------------------------------------------------------------
// Read Context-Evidence Graph v1 (SOLE live evidence source — zero Ring-1 reads!)
// ---------------------------------------------------------------------------------------------------------------
const ceg = readJson('data/extracted/context_evidence_graph_v1.json');
const graveyardRaw = readJson('data/graveyard/idea_graveyard_v0.5.json');
const exportManifest = readJson('manifest.json');
const refsMap = exists('data/extracted/references.json') ? readJson('data/extracted/references.json') : {};

const modulesDump = JSON.parse(
  execFileSync('python3', ['-B', path.join(here, 'golden-graveyard.py'), '--repo', opts.export, '--modules-only'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
  }),
);

// ---------------------------------------------------------------------------------------------------------------
// Gene vocabulary & strict edge-cited-outcome attribution rules (NO Blueprint target substring leakage!)
// ---------------------------------------------------------------------------------------------------------------
const GENE_ALIASES = {
  'PD-L1': 'CD274',
  PDL1: 'CD274',
  'B7-H1': 'CD274',
  B7H1: 'CD274',
  A20: 'TNFAIP3',
  ICASP9: 'CASP9',
  'ICASP-9': 'CASP9',
  IC9: 'CASP9',
  'HLA-E*01:03': 'HLA-E',
  CD155: 'PVR',
  CD39: 'ENTPD1',
  IL1RACP: 'IL1RAP',
  DAF: 'CD55',
  'PI-9': 'SERPINB9',
  PI9: 'SERPINB9',
  SB9: 'SERPINB9',
  'IL-1RA': 'IL1RN',
  ANAKINRA: 'IL1RN',
  'TC-PTP': 'PTPN2',
  FAIM3: 'FCMR',
  TOSO: 'FCMR',
};
const DESIGN_GENES = [
  'B2M', 'CIITA', 'CD47', 'HLA-E', 'HLA-A', 'HLA-B', 'HLA-C', 'HLA-G', 'TYK2', 'CXCL10', 'SERPINB9', 'CD274', 'CASP9', 'INS', 'IAPP', 'CXADR',
  'GAD2', 'G6PC2', 'SLC30A8', 'PTPN2', 'TNFAIP3', 'STAT1', 'JAK1', 'JAK2', 'RNLS', 'TXNIP', 'FAS', 'FASLG', 'FCMR', 'IL1R1', 'IL1R2', 'IL1RAP', 'IL1RN', 'NLRC5', 'PDX1', 'NKX6-1', 'MAFA',
  'CTLA4', 'SLC18A1', 'GCG', 'SST', 'CD46', 'CD55', 'CD59', 'TYMS', 'THBD', 'CFH', 'ADIPOQ', 'CAT', 'NQO1', 'ART3', 'PPP1R12C', 'DEXI', 'CLEC16A', 'BACH2', 'CTSH', 'SOCS1', 'GLIS3', 'DLK1',
  'ERBB3', 'IFNGR1', 'IRF1', 'CASP8', 'FADD', 'TNFRSF1A', 'IFIH1', 'PVR', 'CD226', 'TIGIT', 'CD96', 'LILRB1', 'RIPK1', 'RIPK3', 'MLKL', 'ADORA1', 'ADORA2A', 'CD200', 'ENTPD1',
];
const vocab = new Set(DESIGN_GENES);
const splitSymbols = (s) => String(s).split('_').filter((p) => /^[A-Z][A-Z0-9-]+$/.test(p) && !/^[A-Z]\d+[A-Z]$/.test(p));
for (const m of Object.values(modulesDump.modules)) m.genes.forEach((g) => vocab.add(g));
if (exists('data/extracted/layer2_regulatory_and_perturbation_atlas.json')) {
  const l2ForGenes = readJson('data/extracted/layer2_regulatory_and_perturbation_atlas.json');
  const bcrankRows = l2ForGenes?.stage0_locus3_multimir_and_cbe_needle_manifest_iip_0018?.bcrank_t1d_heuristic_stage0_rubric?.cc_by_4_clean_ranked_34 ?? [];
  for (const row of bcrankRows) if (row?.gene_symbol) splitSymbols(row.gene_symbol).forEach((g) => vocab.add(g));
}
const geneList = [...vocab].sort();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const STRICT_GENE_PATTERNS = {
  B2M: /\b(B2M|β2M|beta-?2-?microglobulin|MHC[- ]?I\s*(?:KO|knockout|deficien|delet|null|ablat)|HLA[- ]?I\s*(?:KO|knockout|deficien|delet|null))\b/i,
  CIITA: /\b(CIITA|MHC[- ]?II\s*(?:KO|knockout|deficien|delet|null|ablat)|HLA[- ]?II\s*(?:KO|knockout|deficien|delet|null))\b/i,
  CD47: /\b(CD47|SIRP\s*α|SIRPa|SIRPalpha|integrin[- ]associated protein)\b/i,
  'HLA-E': /\b(HLA[- ]?E|B2M[- ]HLA[- ]E|Qa-1)\b/i,
  'HLA-C': /\b(HLA[- ]?C)\b/i,
  TYK2: /\b(TYK2|tyrosine kinase 2)\b/i,
  CXCL10: /\b(CXCL10|IP-?10)\b/i,
  SERPINB9: /\b(SERPINB9|Serpin\s*B9|PI-?9|SPI-?6|Sb9)\b/i,
  CD274: /\b(CD274|PD-?L1|B7-?H1)\b/i,
  CASP9: /\b(CASP9|iCasp9|iC9|inducible caspase[- ]?9|caspase[- ]?9)\b/i,
  INS: /\b(INS\b|preproinsulin|proinsulin|insulin\s+gene|INS[- ]?locus)/i,
  FAS: /\b(FAS\b|CD95|FasR|TNFRSF6)/,
  IL1R1: /\b(IL1R1|IL-?1R1|IL-?1\s*receptor)\b/i,
  IL1RN: /\b(IL1RN|IL-?1Ra|anakinra)\b/i,
  CD55: /\b(CD55|DAF|decay[- ]accelerating factor)\b/i,
  CD46: /(?<![A-Za-z0-9-])(?:CD46|membrane cofactor protein|MCP(?![-\s]?\d)(?!\s*(?:chemokine|CCL2)))(?![A-Za-z0-9-])/i,
  PTPN2: /\b(PTPN2|TC-?PTP)\b/i,
  TNFAIP3: /\b(TNFAIP3|A20)\b/i,
};
const geneMatchers = [
  ...geneList.map((g) => ({
    gene: g,
    re: STRICT_GENE_PATTERNS[g] ?? new RegExp(`(?<![A-Za-z0-9])${escapeRe(g)}(?![A-Za-z0-9-])`, g.length >= 4 ? 'i' : ''),
  })),
  ...Object.entries(GENE_ALIASES).map(([alias, g]) => ({
    gene: g,
    re: new RegExp(`(?<![A-Za-z0-9])${escapeRe(alias)}(?![A-Za-z0-9-])`, 'i'),
  })),
];
function genesIn(...texts) {
  const found = new Set();
  const joined = texts.filter((t) => t && !isRedacted(t)).join(' | ');
  if (joined) for (const { gene, re } of geneMatchers) if (re.test(joined)) found.add(gene);
  return found;
}

const SIM_OUTCOME_RE = /\b(in silico|simulat(?:ed|ion)|finite[- ]element|computational model|ODE model|mathematical model|FEM|COMSOL|Cas-OFFinder|CRISTA|Elevation|predicted off-target)\b/i;

// Curated multi-gene product attributions where the abstract omits explicit gene symbols
const CURATED_PRODUCT_GENES = {
  R1_0334: {
    genes: ['B2M', 'CIITA', 'CD47'],
    scope: 'combined_multigene_product',
    note: 'Carlsson et al. 2025 (NEJM, UP421): 1-recipient clinical case of B2M-/- CIITA-/- CD47+ edited islets; in-body survival reflects the combined 3-edit product (Fig. 2 reports separate ex-vivo assays).',
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Join CEG studies, arms, outcomes, and edges by queue_id
// ---------------------------------------------------------------------------------------------------------------
const armsByQ = new Map();
const armLookupByQ = new Map();
for (const [vid, arm] of Object.entries(ceg.arms ?? {})) {
  const qid = arm.queue_id;
  if (!armsByQ.has(qid)) { armsByQ.set(qid, []); armLookupByQ.set(qid, new Map()); }
  armsByQ.get(qid).push(arm);
  const short = String(vid).split(':').pop() ?? '';
  armLookupByQ.get(qid).set(short, arm);
  const m = /^(A\d+)/.exec(short);
  if (m && !armLookupByQ.get(qid).has(m[1])) armLookupByQ.get(qid).set(m[1], arm);
}
const outcomesByQ = new Map();
for (const [oid, out] of Object.entries(ceg.outcomes ?? {})) {
  const qid = out.queue_id;
  if (!outcomesByQ.has(qid)) outcomesByQ.set(qid, []);
  outcomesByQ.get(qid).push({ ...out, _key: oid });
}
const edgesByQ = new Map();
for (const e of ceg.edges ?? []) {
  const qid = e.queue_id;
  if (!edgesByQ.has(qid)) edgesByQ.set(qid, []);
  edgesByQ.get(qid).push(e);
}

const pubmedUrl = (pmid) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
function studyCanonicalKey(s) {
  const idType = String(s.id_type ?? '').toUpperCase();
  const idVal = String(s.id_value ?? '').trim();
  if (idType === 'PMID' && /^\d+$/.test(idVal)) return idVal;
  if (idType === 'NCT' && /^NCT\d+$/i.test(idVal)) return idVal.toUpperCase();
  return s.queue_id;
}
function safeShardKey(key) {
  return String(key).replace(/[^A-Za-z0-9._-]+/g, '_');
}
function studyUrl(s, canonKey) {
  const idType = String(s.id_type ?? '').toUpperCase();
  const idVal = String(s.id_value ?? '').trim();
  if (idType === 'PMID' && /^\d+$/.test(idVal)) return pubmedUrl(idVal);
  if (idType === 'NCT' && /^NCT\d+$/i.test(idVal)) return `https://clinicaltrials.gov/study/${idVal.toUpperCase()}`;
  if (idType === 'DOI' && idVal) return `https://doi.org/${idVal}`;
  if (idType.includes('SPL') && idVal) return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${idVal}`;
  if (idType === 'URL' && /^https?:\/\//i.test(idVal)) return idVal;
  return `https://openislet.org/ceg#${encodeURIComponent(canonKey)}`;
}
const EFFECTOR_TESTS = {
  'EFF:BetaCell_Maturation_Identity_TF_Network': ['1'],
  'EFF:Glycolysis_Mitochondria_KATP_Ca2_Exocytosis': ['1'],
  'EFF:OffTarget_Enterochromaffin_Hepatic_Ductal_Contamination': ['1'],
  'EFF:CD8_CTL_AlloAuto': ['2A', '2B'],
  'EFF:CD4_Th_Treg_Axis': ['2A', '2B'],
  'EFF:Neoantigen_Alternative_Splicing_CrypticExon': ['2B'],
  'EFF:JAK_STAT_IFN_IRF1_MHC_Upregulation': ['2A', '4'],
  'EFF:Macrophage_Myeloid_SIRPa_Phagocytosis': ['3'],
  'EFF:NK_Receptor_Balance_NKG2A_DNAM1_TIGIT_NKG2D': ['3'],
  'EFF:Humoral_DSA_FcR_ADCC_Complement_CDC': ['2B', '3'],
  'EFF:Apoptosis_Caspase_ERStress_UPR': ['4'],
  'EFF:NFkB_Canonical_vs_NonCanonical_BCL10_MALT1': ['4'],
  'EFF:Chemokine_SASP_Recruitment_CXCL10_CCL2': ['4'],
  'EFF:Calcineurin_NFAT_MAPK_p38_JNK_ERK': ['4'],
  'EFF:Leukocyte_Endothelial_Adhesion_ICAM1_LFA1': ['4', '5'],
  'EFF:Oxygen_ReactionDiffusion_Hypoxia_HIF1a_Necrosis': ['5'],
  'EFF:Microvascular_Inosculation_Angiogenesis_IBMIR': ['3', '5'],
  'EFF:Mutagenicity_Genotoxicity_Ames_DNA_Damage': ['5'],
  'EFF:Teratoma_Residual_Pluripotency_Clonogenic_Escape': ['5'],
  'EFF:Epigenetic_CpG_Methylation_Promoter_Silencing': ['5'],
};
function parseGatesToTests(...texts) {
  const out = new Set();
  for (const t of texts) {
    if (typeof t === 'string' && EFFECTOR_TESTS[t]) EFFECTOR_TESTS[t].forEach((g) => out.add(g));
  }
  const joined = texts.filter(Boolean).join(' ');
  for (const m of joined.matchAll(/\bGate\s*([1-5][AB]?)\b/gi)) {
    const g = m[1].toUpperCase();
    if (g === '2') { out.add('2A'); out.add('2B'); }
    else out.add(g);
  }
  for (const m of joined.matchAll(/\bTest\s*([1-5][AB]?)\b/gi)) {
    const g = m[1].toUpperCase();
    if (g === '2') { out.add('2A'); out.add('2B'); }
    else out.add(g);
  }
  if (/pharmacodynamic|target_depletion|safety.?switch|iCasp9|genomic.?integrity|teratoma|Locus\s*1/i.test(joined)) out.add('5');
  if (/Locus\s*2|complement|CD47|NK[- ]cell/i.test(joined)) out.add('3');
  if (/Locus\s*3|SERPINB9|PD-?L1|cytokine/i.test(joined)) out.add('4');
  return [...out].sort();
}
const UNASSIGNED_P_RE = /\b(not\s+(?:unambiguously\s+)?(?:assigned|attributed|reported|stated)|cannot\s+be\s+assigned|not\s+applicable|generic|legend|adjacent|retained\s+only\s+as\s+sentence\s+context|for\s+another\s+contrast|not\s+for\s+this\s+contrast|not\s+assigned\s+to\s+this\s+contrast|no\s+exact\b[^.;]*\bp[- ]?value)\b/i;
const NONSIG_P_RE = /\b(non[- ]?significant|nonsignificant|no\s+significant\s+difference|not\s+significantly\s+different|ns\b)\b/i;
const P_EXPR_RE = /\bp\s*(<=|>=|<|>|≤|≥|=)\s*(0?\.\d+(?:[eE][-+]?\d+)?|\d+(?:\.\d+)?[eE][-+]?\d+|1(?:\.0+)?)\b/gi;
const P_SCI_RE = /\bp\s*(?:<=|>=|<|>|≤|≥|=)\s*\d+(?:\.\d+)?\s*[×x]\s*10/gi;

function parsePValue(raw) {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 1) return { p: raw, p_relation: '=', p_bound: null };
  if (typeof raw !== 'string') return { p: null, p_relation: null, p_bound: null };
  const text = raw.trim();
  if (!text || UNASSIGNED_P_RE.test(text)) return { p: null, p_relation: null, p_bound: null };
  // Reject multi-expression or mixed scientific-notation p strings rather than picking an arbitrary p-value
  const matches = [...text.matchAll(P_EXPR_RE)];
  const sciMatches = [...text.matchAll(P_SCI_RE)];
  if (matches.length + sciMatches.length > 1) return { p: null, p_relation: null, p_bound: null };
  if (matches.length === 1) {
    const rawRel = matches[0][1];
    const rel = rawRel === '≤' ? '<=' : rawRel === '≥' ? '>=' : rawRel;
    const num = Number(matches[0][2]);
    if (!Number.isFinite(num) || num < 0 || num > 1) return { p: null, p_relation: null, p_bound: null };
    // Never emit significant structured p <= 0.05 when the same text states non-significance
    if ((rel === '=' || rel === '<' || rel === '<=') && num <= 0.05 && NONSIG_P_RE.test(text)) {
      return { p: null, p_relation: null, p_bound: null };
    }
    if (rel === '=') return { p: num, p_relation: '=', p_bound: null };
    return { p: null, p_relation: rel, p_bound: num };
  }
  const bare = parseNumber(text);
  if (bare !== null && bare >= 0 && bare <= 1) return { p: bare, p_relation: '=', p_bound: null };
  return { p: null, p_relation: null, p_bound: null };
}
function formatPin(pin) {
  if (!pin || typeof pin !== 'object') return { span: 'see source', table: null };
  const parts = [];
  if (pin.source_type) parts.push(tidy(pin.source_type));
  if (pin.section) parts.push(String(pin.section));
  if (pin.fulltext_section) parts.push(String(pin.fulltext_section));
  if (pin.figure_id) parts.push(String(pin.figure_id));
  if (pin.panel) parts.push(String(pin.panel));
  if (pin.table_id) parts.push(String(pin.table_id));
  if (pin.row_id) parts.push(`row ${pin.row_id}`);
  if (pin.col_id) parts.push(`col ${pin.col_id}`);
  if (pin.span) parts.push(String(pin.span));
  else if (pin.methods_span) parts.push(String(pin.methods_span));
  else if (pin.dossier_span) parts.push(String(pin.dossier_span));
  if (pin.locator_note) parts.push(String(pin.locator_note));
  return {
    span: parts.join(', ') || 'see source',
    table: pin.table_id ? String(pin.table_id) : (pin.figure_id ? String(pin.figure_id) : null),
  };
}
function classifyControlArm(arm, studyArmCount, rawLabel) {
  const role = String(arm.arm_role ?? '').trim();
  if (role) {
    if (/(?:^|_)((?:comparator|reference)_)?control(?:$|_)|placebo|sham|vehicle|untreated/i.test(role) && !/active|intervention|single_arm|experimental/i.test(role)) {
      return true;
    }
    if (/active|intervention|single_arm|experimental|treatment|cohort/i.test(role)) return false;
  }
  // A single-arm study cannot have an internal reference control arm.
  if (studyArmCount <= 1) return false;
  const iso = String(arm.causal_isolation ?? '');
  const nText = String(arm.n_donors_or_animals ?? '');
  const fullCtx = `${rawLabel} ${iso} ${nText}`;
  if (/\b(single[- ]arm|uncontrolled|0\s*placebo|historical\s+controls?|vs\.?\s+(?:network\s+)?placebo|versus\s+[^\n;,.]{0,40}\bcontrols?)\b/i.test(fullCtx)) {
    return false;
  }
  // Strip known non-comparator occurrences of "control" or "wt" before checking token-delimited comparator terms.
  const cleaned = `${String(arm.variable_id ?? '')} ${rawLabel}`
    .replace(/\b(uncontrolled|controlled|glyc[ae]mic\s+control|glucose\s+control|metabolic\s+control|diabet(?:es|ic)\s+control|tight\s+control|poor\s+control|quality\s+control|birth\s+control|weight\s+control|growth|network\s+placebo|historical\s+controls?)\b/gi, ' ')
    .replace(/\b(?:vs\.?|versus)\s+[^,;)]+/gi, ' ');
  return /(?:^|[\s_\-/(),;:])(control|controls|ctl|ctrl|placebo|wt|wild[-_ ]?type|untreated|parental|sham|mock|vehicle|unmodified|unedited)(?=$|[\s_\-/(),;:])/i.test(cleaned);
}
function inferOutcomeProvenance(o, recordClass, outcomeTier, epClean, compClean) {
  const ep = String(o.evidence_provenance ?? '').trim();
  if (ep === 'measured_empirical') return 'empirical';
  if (ep === 'computational_model_or_simulation') return 'modeled';
  if (ep === 'mixed_empirical_and_computational' || ep === 'mixed_measured_and_simulated_model') return 'mixed_empirical_and_modeled';
  if (ep === 'administrative_registry_record') return 'administrative';
  if (ep === 'regulatory_or_guidance') return 'regulatory';
  if (o.outcome_provenance === 'computational_in_silico') return 'modeled';
  if (recordClass === 'trial_registry_protocol') return 'administrative';
  if (recordClass === 'regulatory_or_guidance_document') return 'regulatory';
  if (recordClass === 'computational_model_or_simulation') return 'modeled';
  if (recordClass === 'correspondence_or_secondary_summary') return 'secondary_summary';
  if (outcomeTier === 'T6_Biophysical_Model_or_Regulatory' && SIM_OUTCOME_RE.test(`${epClean} ${compClean}`)) return 'modeled';
  if (SIM_OUTCOME_RE.test(`${epClean} ${compClean}`)) return 'modeled';
  return 'empirical';
}
function parseNumber(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val !== 'string') return null;
  const m = /^-?\d+(?:\.\d+)?$/.exec(val.trim());
  return m ? Number(m[0]) : null;
}

// Render human-readable, copyright-safe outcome wording with ZERO exposed [Structured ...] stubs
function renderOutcomeText(o, pinSpan, gates) {
  const epRaw = String(o.endpoint_name ?? '').trim();
  const qsRaw = String(o.quantitative_summary ?? '').trim();
  const compRaw = String(o.comparison_arms ?? '').trim();
  const epClean = isStructuredStub(epRaw) ? '' : epRaw;
  const qsClean = isStructuredStub(qsRaw) ? '' : qsRaw;
  const compClean = isStructuredStub(compRaw) ? '' : compRaw;

  const bits = [];
  if (epClean) bits.push(epClean);
  else {
    const topics = (o.candidate_effector_topics ?? []).map((t) => tidy(String(t).replace(/^EFF:/, ''))).filter(Boolean);
    const gateTag = gates.length ? `Test ${gates.join('/')}` : '';
    const statTag = o.stat_type && o.stat_type !== 'unspecified' ? tidy(o.stat_type) : '';
    const labelParts = [topics[0] || gateTag || 'Recorded study outcome', statTag, pinSpan !== 'see source' ? pinSpan : ''].filter(Boolean);
    bits.push(`${labelParts.join(' · ')} (paper wording withheld; verify at source)`);
  }

  const numBits = [];
  if (o.intervention_value && !isStructuredStub(o.intervention_value)) numBits.push(`intervention: ${o.intervention_value}`);
  if (o.comparator_value && !isStructuredStub(o.comparator_value)) numBits.push(`comparator: ${o.comparator_value}`);
  if (o.p_value_or_ci && !isStructuredStub(o.p_value_or_ci)) numBits.push(`stat: ${o.p_value_or_ci}`);
  if (o.n_summary && !isStructuredStub(o.n_summary)) numBits.push(`n: ${o.n_summary}`);
  if (numBits.length) bits.push(`[${numBits.join('; ')}]`);
  else if (qsClean && qsClean !== epClean) bits.push(qsClean);
  else if (compClean && !epClean) bits.push(`arms: ${compClean}`);

  if (o.requires_figure_digitization) bits.push('(figure-only readout; requires digitization)');
  return tidy(bits.join(' — '));
}

function resolveArmContextText(qid, o) {
  const parts = [];
  const lookup = armLookupByQ.get(qid) ?? new Map();
  const comp = String(o.comparison_arms ?? '');
  if (comp && !isStructuredStub(comp)) parts.push(comp);
  for (const tok of new Set(comp.match(/\bA\d+[A-Za-z0-9_]*\b/g) ?? [])) {
    const a = lookup.get(tok) ?? lookup.get((/^A\d+/.exec(tok) ?? [''])[0]);
    if (a) {
      parts.push(a.variable_id ?? '');
      for (const k of ['intervention_or_condition', 'label', 'description', 'agent_or_edit']) {
        if (typeof a[k] === 'string' && !isRedacted(a[k])) parts.push(a[k]);
      }
    }
  }
  for (const ak of ['intervention_arm_id', 'comparator_arm_id', 'focal_arm_id']) {
    const aid = o[ak];
    if (aid && ceg.arms?.[aid]) {
      const a = ceg.arms[aid];
      parts.push(a.variable_id ?? '');
      for (const k of ['intervention_or_condition', 'label', 'description', 'agent_or_edit']) {
        if (typeof a[k] === 'string' && !isRedacted(a[k])) parts.push(a[k]);
      }
    }
  }
  return parts.join(' ');
}

// ---------------------------------------------------------------------------------------------------------------
// Materialize findings, study index, sanitized study shards, and CEG-native graph artifacts
// ---------------------------------------------------------------------------------------------------------------
const guardStats = { outcome_wording: 0, modifier_conditions: 0, variant_descriptions: 0, residual_wording: 0 };
const findings = [];
const studyIndex = [];
const studyRecordsByKey = new Map();
const usedShardKeys = new Set();

// Per-gene tracking for graph/target-genes.json, measured graph/tradeoffs.json, and non-causal graph/cross-test-coverage.json
const targetGeneStudies = new Map(); // gene -> { studies: Map<canonKey, cite>, gates: Set<string> }
const tradeoffs = [];
const crossTestCoverage = [];
let missingPrimaryDigestCount = 0;
const distinctQuoteDigests = new Set();

const sortedStudies = Object.values(ceg.studies ?? {}).sort((a, b) =>
  studyCanonicalKey(a).localeCompare(studyCanonicalKey(b), 'en', { numeric: true }),
);

for (const s of sortedStudies) {
  const qid = s.queue_id;
  const canonKey = studyCanonicalKey(s);
  let shard = safeShardKey(canonKey);
  if (usedShardKeys.has(shard)) shard = safeShardKey(qid);
  usedShardKeys.add(shard);

  const ref = refsMap[canonKey] ?? refsMap[`PMID:${canonKey}`] ?? {};
  const title = s.title || ref.title || `${canonKey} (${tidy(s.record_class ?? 'study')})`;
  const firstAuthor = s.first_author || ref.first_author || (String(s.id_type ?? '').toUpperCase() === 'PMID' ? `PMID ${canonKey}` : canonKey);
  const seniorAuthor = s.senior_author || ref.senior_author || '';
  const year = Number(s.pub_year ?? ref.year ?? 0) || 0;
  const journal = s.journal || ref.journal || (String(s.id_type ?? '').toUpperCase() === 'NCT' ? 'ClinicalTrials.gov' : String(s.id_type ?? '').toUpperCase());
  const doi = s.doi || (String(s.id_type ?? '').toUpperCase() === 'DOI' ? String(s.id_value) : null) || ref.doi || null;
  const pmcid = s.pmcid || ref.pmcid || null;
  const cite = year ? `${firstAuthor} ${year}` : firstAuthor;
  const recordClass = s.record_class ?? 'empirical_primary_study';
  const studyTier = s.fidelity_tier ?? 'T5U_Unresolved_Species_or_Model';
  const url = studyUrl(s, canonKey);

  const qArms = armsByQ.get(qid) ?? [];
  const qOuts = outcomesByQ.get(qid) ?? [];
  const qEdges = edgesByQ.get(qid) ?? [];
  const isCitationOnly =
    recordClass === 'correspondence_or_secondary_summary' &&
    qOuts.length > 0 &&
    qOuts.every((o) => String(o.source_pin?.source_type ?? '') === 'title_or_citation_metadata_only');
  const kind = isCitationOnly ? 'citation_only' : (RECORD_CLASS_KIND[recordClass] ?? 'study');

  // Map each outcome_id -> citing edges; target-gene attribution is computed STRICTLY per (outcome, edge) tuple!
  const outToEdges = new Map();
  const edgeTargetGeneMap = new Map(); // edge_id -> Set of explicit target-module genes (empty if generic gate)
  const curated = CURATED_PRODUCT_GENES[qid] ?? (s.curated_gene_tags ? { genes: s.curated_gene_tags, scope: s.curated_gene_scope ?? 'combined_multigene_product' } : null);

  for (const e of qEdges) {
    const citedOids = e.cited_outcome_ids ?? [];
    for (const oid of citedOids) {
      if (!outToEdges.has(oid)) outToEdges.set(oid, []);
      outToEdges.get(oid).push(e);
    }
    const rawTgt = isStructuredStub(e.target_gate_or_module) ? '' : String(e.target_gate_or_module ?? '');
    const tgtGenes = curated ? new Set(curated.genes) : genesIn(rawTgt);
    edgeTargetGeneMap.set(e.edge_id, tgtGenes);

    if (recordClass === 'empirical_primary_study') {
      // Do NOT synthesize causal "synergy" or "trade-off" claims from co-occurring blueprint tags.
      // Record multi-gate references honestly as non-causal topic coverage cross-references instead.
      const eGates = parseGatesToTests(e.target_gate_or_module ?? '');
      if (eGates.length >= 2) {
        crossTestCoverage.push({
          pmid: canonKey,
          cite,
          edge_id: e.edge_id,
          tests: eGates.map((g) => `Test ${g}`),
          relation: e.relation,
          applicability: String(e.applicability ?? 'unspecified'),
          primary_certification_eligible: Boolean(e.primary_certification_eligible),
          note: 'Co-occurring blueprint gate tags (topic coverage cross-reference only; not a measured causal synergy or trade-off).',
        });
      }
    }
  }

  const ownFindings = [];
  const studyGenes = new Set(curated?.genes ?? []);
  genesIn(title).forEach((g) => studyGenes.add(g));
  const studyTests = new Set();
  const studyAreas = new Set();

  for (const o of qOuts) {
    const oid = o.outcome_id;
    const citingEdges = outToEdges.get(oid) ?? [];
    const { span, table } = formatPin(o.source_pin);
    const gateTexts = [
      ...citingEdges.map((e) => e.target_gate_or_module ?? ''),
      ...(o.candidate_effector_topics ?? []),
    ];
    const tests = parseGatesToTests(...gateTexts);
    tests.forEach((t) => studyTests.add(t));

    const oco = o.outcome_context_override;
    const verifiedOcoTier =
      oco && typeof oco === 'object' && oco.override_provenance !== 'UNREVIEWED_LEXICAL_HEURISTIC' && TIERS[oco.outcome_effective_assay_tier]
        ? oco.outcome_effective_assay_tier
        : null;
    const epClean = isStructuredStub(o.endpoint_name) ? '' : String(o.endpoint_name ?? '');
    const compClean = isStructuredStub(o.comparison_arms) ? '' : String(o.comparison_arms ?? '');
    const qsClean = isStructuredStub(o.quantitative_summary) ? '' : String(o.quantitative_summary ?? '');
    if (isStructuredStub(o.endpoint_name) || isStructuredStub(o.quantitative_summary)) guardStats.outcome_wording++;
    const armCtx = resolveArmContextText(qid, o);

    let outcomeTier = verifiedOcoTier ?? o.manuscript_tier ?? studyTier;
    // Defensive guard against mixed-species human papers leaking un-overridden animal-model outcomes into human_only searches.
    if (!verifiedOcoTier && HUMAN_TIERS.has(outcomeTier)) {
      const outcomeSpeciesText = `${epClean} ${compClean} ${armCtx}`;
      if (NON_HUMAN_OUTCOME_RE.test(outcomeSpeciesText) && !HUMAN_OUTCOME_RE.test(outcomeSpeciesText)) {
        outcomeTier = /\b(cynomolgus|rhesus\s+macaque|non[- ]?human\s+primate)\b/i.test(outcomeSpeciesText)
          ? 'T2_NHP'
          : 'T5_Rodent_or_Xenogeneic_Only';
      }
    }

    const provenanceVal = inferOutcomeProvenance(o, recordClass, outcomeTier, epClean, compClean);
    const isNonEmpiricalOutcome = provenanceVal !== 'empirical';
    // Strictly THIS outcome's own tested/measured genes (NEVER unioned from sibling outcomes!).
    const outGenes = new Set([...(curated?.genes ?? []), ...genesIn(epClean, compClean, qsClean, armCtx)]);
    outGenes.forEach((g) => studyGenes.add(g));

    // Per-(outcome, edge) gene-specific polarity tuples (prevents cross-edge polarity bleed and sibling-outcome gene bleed!).
    const edgeGenes = new Set();
    const edgeAttributions = [];
    let attributionScope = curated?.scope ?? 'direct_cited_outcome';
    const edgeIds = [];
    let primaryPolarity = null;
    let primaryTarget = '';
    const polPriority = { contradicts: 1, scoping_qualification: 2, supports: 3, novel_upgrade_hypothesis: 4, noninformative: 5 };
    for (const e of citingEdges) {
      edgeIds.push(e.edge_id);
      const rawTgt = String(e.target_gate_or_module ?? '');
      const cleanTgt = isStructuredStub(rawTgt) ? (tests.length ? `Test ${tests.join('/')}` : 'Blueprint gate target') : plainTests(rawTgt);
      if (!isNonEmpiricalOutcome) {
        const tgtGenes = edgeTargetGeneMap.get(e.edge_id) ?? new Set();
        let pairGenes;
        let pairScope;
        if (curated) {
          pairGenes = [...curated.genes].sort();
          pairScope = curated.scope;
        } else if (tgtGenes.size > 0) {
          // Strict intersection: outcome's OWN tested genes ∩ edge's target-module genes!
          pairGenes = [...outGenes].filter((g) => tgtGenes.has(g)).sort();
          pairScope = 'direct_cited_outcome';
        } else {
          // Generic gate target (no explicit gene symbol in target_gate_or_module): use THIS outcome's own tested genes only.
          pairGenes = [...outGenes].sort();
          pairScope = 'direct_cited_outcome';
        }
        if (pairGenes.length > 0) {
          pairGenes.forEach((g) => edgeGenes.add(g));
          if (pairScope !== 'direct_cited_outcome') attributionScope = pairScope;
          edgeAttributions.push({
            edge_id: e.edge_id,
            relation: e.relation,
            applicability: String(e.applicability ?? 'unspecified'),
            primary_certification_eligible: Boolean(e.primary_certification_eligible),
            genes: pairGenes,
            scope: pairScope,
            target: cleanTgt,
          });
          if (recordClass === 'empirical_primary_study' && e.relation !== 'noninformative') {
            const eGates = parseGatesToTests(e.target_gate_or_module ?? '');
            for (const g of pairGenes) {
              if (!targetGeneStudies.has(g)) targetGeneStudies.set(g, { studies: new Map(), gates: new Set() });
              const slot = targetGeneStudies.get(g);
              slot.studies.set(canonKey, cite);
              for (const gt of eGates) slot.gates.add(`Test ${gt}`);
            }
          }
        }
      }
      if (!primaryPolarity || (polPriority[e.relation] ?? 9) < (polPriority[primaryPolarity] ?? 9)) {
        primaryPolarity = e.relation;
        primaryTarget = cleanTgt;
      }
    }

    const qHash = typeof o.quote_sha256 === 'string' && /^[0-9a-f]{64}$/.test(o.quote_sha256) ? o.quote_sha256 : null;
    if (qHash) distinctQuoteDigests.add(qHash);
    else missingPrimaryDigestCount++;

    const factorText = compClean ? compClean.split(/\s+vs\.?\s+|\s+versus\s+/i)[0].trim() : (o.focal_arm_id ?? tidy(o.outcome_id));
    const comparatorText = compClean && /\s+vs\.?\s+|\s+versus\s+/i.test(compClean)
      ? compClean.split(/\s+vs\.?\s+|\s+versus\s+/i).slice(1).join(' vs ').trim()
      : 'see study arms';
    const domain = (o.candidate_effector_topics?.[0] ?? (tests[0] ? `Test_${tests[0]}_Evidence` : 'General_Evidence')).replace(/^EFF:/, '');
    studyAreas.add(tidy(domain));

    const renderedOutcome = renderOutcomeText(o, span, tests);
    const pv = parsePValue(o.p_value_or_ci);
    const statType = o.stat_type ?? 'unspecified';
    const compactStat = { type: statType, p: pv.p };
    const isMeanStat = MEAN_STAT_TYPES.has(statType);
    const tmVal = parseNumber(o.intervention_value);
    const cmVal = parseNumber(o.comparator_value);
    const tnVal = parseNumber(o.n_summary);
    if (pv.p_relation && pv.p_relation !== '=' && pv.p_bound !== null) {
      compactStat.p_relation = pv.p_relation;
      compactStat.p_bound = pv.p_bound;
    }
    const rawPText = typeof o.p_value_or_ci === 'string' && !isRedacted(o.p_value_or_ci) ? o.p_value_or_ci.trim() : '';
    if (rawPText && pv.p === null && pv.p_bound === null) {
      compactStat.p_text = rawPText.slice(0, 240);
    }
    if (isMeanStat && tmVal !== null) compactStat.treatment_mean = tmVal;
    if (isMeanStat && cmVal !== null) compactStat.control_mean = cmVal;
    const rawIv = o.intervention_value != null && !isRedacted(String(o.intervention_value)) ? String(o.intervention_value).trim() : '';
    const rawCv = o.comparator_value != null && !isRedacted(String(o.comparator_value)) ? String(o.comparator_value).trim() : '';
    if (rawIv && (!isMeanStat || tmVal === null)) compactStat.intervention_value = rawIv.slice(0, 120);
    if (rawCv && (!isMeanStat || cmVal === null)) compactStat.comparator_value = rawCv.slice(0, 120);
    if (tnVal !== null) compactStat.treatment_n = tnVal;
    const comparatorVal = plainTests(tidy(comparatorText)).slice(0, 120);
    const sortedEdgeGenes = [...edgeGenes].sort();
    // Compact findings.jsonl entry (omits null/false/empty/default keys to minimize Worker V8 heap!)
    const fObj = {
      id: `${qid}:${oid}`,
      pmid: canonKey,
      queue_id: qid,
      cite,
      factor: plainTests(tidy(factorText)).slice(0, 140) || oid,
      ...(comparatorVal && comparatorVal !== 'see study arms' ? { comparator: comparatorVal } : {}),
      outcome: renderedOutcome.length > 260 ? renderedOutcome.slice(0, 257).trimEnd() + '…' : renderedOutcome,
      domain,
      tests,
      direction: DIRECTION_MAP[o.direction] ?? 'unknown',
      ...(o.direction === 'unfavorable_or_toxic' ? { penalty: true } : {}),
      quote: null,
      quote_sha256: qHash,
      span,
      ...(table ? { table } : {}),
      stat: compactStat,
      tier: studyTier,
      ...(outcomeTier !== studyTier ? { outcome_tier: outcomeTier } : {}),
      ...(provenanceVal !== 'empirical' ? { outcome_provenance: provenanceVal } : {}),
      ...(o.requires_figure_digitization ? { requires_figure_digitization: true } : {}),
      ...(primaryPolarity ? { blueprint_polarity: primaryPolarity } : {}),
      ...(edgeIds.length ? { edge_ids: edgeIds } : {}),
      ...(sortedEdgeGenes.length ? { edge_genes: sortedEdgeGenes } : {}),
      ...(edgeAttributions.length ? { edge_attributions: edgeAttributions } : {}),
      ...(attributionScope !== 'direct_cited_outcome' ? { attribution_scope: attributionScope } : {}),
      ...(primaryTarget ? { target_gate_or_module: primaryTarget } : {}),
      genes: [...outGenes].sort(),
    };
    findings.push(fObj);
    // Keep full self-describing shape inside per-study shard files (loaded one study at a time)
    ownFindings.push({
      ...fObj,
      comparator: comparatorVal,
      penalty: o.direction === 'unfavorable_or_toxic',
      table,
      outcome_tier: outcomeTier,
      outcome_provenance: provenanceVal,
      requires_figure_digitization: Boolean(o.requires_figure_digitization),
      outcome: renderedOutcome,
    });
  }

  // Determine true access scope (Abstract_Only vs Full_Text vs Registry/Regulatory) from outcome source pins & metadata
  const hasFullTextPin = qOuts.some((o) =>
    /^(?:fulltext|results|figure|table|methods|discussion|supplement|main_text|body)/i.test(String(o.source_pin?.source_type ?? '')),
  );
  const accessScope = isCitationOnly
    ? 'Citation_Only_No_Abstract_Indexed'
    : recordClass === 'trial_registry_protocol'
      ? 'Registry_Protocol'
      : recordClass === 'regulatory_or_guidance_document'
        ? 'Regulatory_Document'
        : s.source_access_scope === 'abstract_only' || (!hasFullTextPin && qOuts.length > 0)
          ? 'Abstract_Only'
          : 'Full_Text';
  const accessLabel = isCitationOnly
    ? 'Citation only — no abstract indexed'
    : accessScope === 'Abstract_Only'
      ? 'Abstract only (Context-Evidence Graph v1)'
      : accessScope === 'Registry_Protocol'
        ? 'Clinical trial registry protocol (Context-Evidence Graph v1)'
        : accessScope === 'Regulatory_Document'
          ? 'Regulatory or guidance document (Context-Evidence Graph v1)'
          : (RECORD_CLASS_LABEL[recordClass] ?? tidy(recordClass));

  // Synthesize sanitized, human-readable study shard (safe for BOTH get_study and openislet://study/{id}!)
  const sanitizedArms = qArms.map((a) => {
    const rawLabel = !isRedacted(a.label) && a.label
      ? String(a.label)
      : (!isRedacted(a.intervention_or_condition) && a.intervention_or_condition
          ? String(a.intervention_or_condition)
          : tidy(String(a.variable_id ?? '').split(':').pop() ?? 'Arm'));
    const rawEdits = Array.isArray(a.edits_or_interventions)
      ? a.edits_or_interventions.filter((x) => x && !isRedacted(String(x))).map((x) => String(x))
      : [];
    return {
      arm_id: a.arm_id ?? String(a.variable_id ?? '').split(':').pop() ?? '',
      arm_label: rawLabel,
      label: rawLabel,
      arm_role: a.arm_role ?? null,
      causal_isolation: a.causal_isolation ?? null,
      is_reference_control: classifyControlArm(a, qArms.length, rawLabel),
      sample_size_n: a.sample_size_n ?? null,
      n_donors_or_animals: !isRedacted(a.n_donors_or_animals) && a.n_donors_or_animals ? String(a.n_donors_or_animals) : null,
      cell_system: !isRedacted(s.species_and_model) && s.species_and_model
        ? String(s.species_and_model)
        : (!isRedacted(s.biological_model) && s.biological_model ? String(s.biological_model) : (TIERS[studyTier] ?? tidy(studyTier))),
      differentiation_stage: a.stage ?? 'see study',
      edits_or_interventions: rawEdits,
      gate2_3_4_genetic_and_epitope_edits: [],
      transplant_site: null,
    };
  });
  const sanitizedMechanisms = qEdges.map((e) => {
    const rawTgt = String(e.target_gate_or_module ?? '');
    const cleanTgt = isStructuredStub(rawTgt) ? 'Blueprint gate target' : plainTests(rawTgt);
    return {
      from: e.edge_id,
      relation: e.relation,
      to: cleanTgt,
      primary_certification_eligible: Boolean(e.primary_certification_eligible),
      cited_outcomes: e.cited_outcome_ids ?? [],
      summary: isStructuredStub(e.claim_summary)
        ? `${tidy(e.relation)} (${cleanTgt}; outcomes ${(e.cited_outcome_ids ?? []).join(', ')})`
        : String(e.claim_summary ?? ''),
    };
  });

  const normalizedIdType = String(s.id_type ?? 'PMID').toUpperCase() === 'PMID' ? 'PMID' : String(s.id_type ?? 'CEG');
  const hasHumanOutcomes = ownFindings.some((f) => HUMAN_TIERS.has(f.outcome_tier ?? f.tier));
  const studyRecord = {
    schema: 'openislet-ceg-study/1',
    study_metadata: {
      pmid: canonKey,
      queue_id: qid,
      id_type: normalizedIdType,
      id_value: s.id_value ?? canonKey,
      title,
      first_author: firstAuthor,
      senior_author: seniorAuthor,
      pub_year: year,
      journal,
      ...(s.same_patient_followup_of_queue_id && ceg.studies?.[s.same_patient_followup_of_queue_id]?.pmid
        ? { subordinate_followup_to_pmid: String(ceg.studies[s.same_patient_followup_of_queue_id].pmid) }
        : {}),
      doi,
      pmcid,
      record_class: recordClass,
      source_text_type: accessScope,
      source_text: accessLabel,
      max_biological_fidelity_tier: studyTier,
      tier_plain: TIERS[studyTier] ?? tidy(studyTier),
      url,
      curated_attribution_note: curated?.note ?? null,
    },
    arms: sanitizedArms,
    outcomes: ownFindings.map((f) => ({
      id: f.id,
      outcome: f.outcome,
      factor: f.factor,
      comparator: f.comparator,
      direction: f.direction,
      outcome_tier: f.outcome_tier,
      outcome_tier_plain: TIERS[f.outcome_tier] ?? tidy(f.outcome_tier),
      outcome_provenance: f.outcome_provenance,
      requires_figure_digitization: f.requires_figure_digitization,
      blueprint_polarity: f.blueprint_polarity,
      edge_ids: f.edge_ids,
      ...(f.edge_attributions ? { edge_attributions: f.edge_attributions } : {}),
      tests: f.tests,
      genes: f.genes,
      quote: null,
      quote_sha256: f.quote_sha256,
      quote_digest_available: Boolean(f.quote_sha256),
      stat_type: f.stat.type,
      p_value_relation: f.stat.p_relation ?? null,
      p_value_bound: f.stat.p_bound ?? null,
      ...(f.stat.p_text ? { p_value_text: f.stat.p_text } : {}),
      ...(f.stat.intervention_value !== undefined ? { intervention_value: f.stat.intervention_value } : {}),
      ...(f.stat.comparator_value !== undefined ? { comparator_value: f.stat.comparator_value } : {}),
      location_in_paper: f.table && !f.span.includes(f.table) ? `${f.table}, ${f.span}` : f.span,
    })),
    cross_study_discovery_bridges: {
      causal_mechanism_edges: sanitizedMechanisms.map((m) => ({
        upstream_node: m.from,
        relationship: m.relation,
        downstream_node: m.to,
      })),
    },
    blueprint_links: sanitizedMechanisms,
  };
  studyRecordsByKey.set(shard, studyRecord);

  studyIndex.push({
    pmid: canonKey,
    queue_id: qid,
    id_type: normalizedIdType,
    id_value: String(s.id_value ?? canonKey),
    shard_key: shard,
    record_class: recordClass,
    has_human_outcomes: hasHumanOutcomes,
    title,
    first_author: firstAuthor,
    senior_author: seniorAuthor,
    year,
    journal,
    doi,
    pmcid,
    kind,
    source_text: accessLabel,
    source_text_type: accessScope,
    tier: studyTier,
    tier_plain: TIERS[studyTier] ?? tidy(studyTier),
    areas: [...studyAreas].slice(0, 6),
    arms: sanitizedArms.length,
    findings: ownFindings.length,
    tests: [...studyTests].sort(),
    genes: [...studyGenes].sort(),
    directions: Object.fromEntries(['protective', 'deleterious', 'null', 'mixed', 'unknown', 'descriptive'].map((d) => [d, ownFindings.filter((f) => f.direction === d).length])),
    url,
  });
}

findings.sort((a, b) => a.pmid.localeCompare(b.pmid, 'en', { numeric: true }) || a.id.localeCompare(b.id, 'en', { numeric: true }));
for (const [shard, rec] of studyRecordsByKey) put(`studies/${shard}.json`, rec, { pretty: false });
put('studies/index.json', studyIndex, { pretty: false });
put('findings.jsonl', findings.map((f) => JSON.stringify(f)).join('\n') + '\n');

// ---------------------------------------------------------------------------------------------------------------
// Search index (MiniSearch) — strip boilerplate/stopwords from finding text to keep Worker RAM compact & relevance crisp
// ---------------------------------------------------------------------------------------------------------------
const SEARCH_STOP = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'were', 'was', 'are', 'not', 'but', 'have', 'had', 'has',
  'into', 'than', 'over', 'after', 'before', 'between', 'during', 'under', 'without', 'versus', 'see', 'study',
  'arms', 'paper', 'wording', 'withheld', 'verify', 'source', 'recorded', 'outcome', 'intervention', 'comparator',
  'stat', 'results', 'abstract', 'figure', 'table', 'panel', 'only', 'also', 'both', 'each', 'all', 'other',
]);
const cleanForSearch = (s, maxLen = 160) => {
  const trimmed = String(s ?? '')
    .replace(/\(paper wording withheld; verify at source\)/gi, ' ')
    .replace(/\(figure-only readout; requires digitization\)/gi, ' ')
    .replace(/\bsee study arms\b/gi, ' ')
    .replace(/\[(?:intervention|comparator|stat|n):[^\]]*\]/gi, ' ')
    .slice(0, maxLen);
  return trimmed
    .split(/[^A-Za-z0-9-]+/)
    .filter((w) => w.length >= 2 && !SEARCH_STOP.has(w.toLowerCase()) && !/^\d+$/.test(w))
    .join(' ');
};
const searchConfig = JSON.parse(fs.readFileSync(path.join(connector, 'src', 'core', 'search-config.json'), 'utf8'));
const mini = new MiniSearch({ fields: searchConfig.fields, idField: searchConfig.idField });
mini.addAll([
  ...studyIndex.map((s) => ({
    id: `S:${s.pmid}`,
    title: s.title,
    authors: `${s.first_author} ${s.senior_author}`.trim(),
    journal: s.journal,
    genes: s.genes.join(' '),
    tests: s.tests.join(' '),
  })),
  ...findings.map((f) => ({
    id: `F:${f.id}`,
    factor: cleanForSearch(f.factor, 100),
    comparator: cleanForSearch(f.comparator, 80),
    outcome: cleanForSearch(f.outcome, 160),
    quote: '',
    genes: f.genes.join(' '),
    tests: f.tests.join(' '),
    domain: tidy(f.domain),
  })),
]);
put('search/index.json', JSON.stringify(mini) + '\n');

// ---------------------------------------------------------------------------------------------------------------
// CEG-native graph files (ZERO cross_study_discovery_graph.json dependency!)
// ---------------------------------------------------------------------------------------------------------------
const targetGenes = {};
for (const [gene, info] of [...targetGeneStudies.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  targetGenes[gene] = {
    studies_count: info.studies.size,
    gates: [...info.gates].sort(),
    studies: [...info.studies.entries()].map(([pmid, cite]) => ({ pmid, cite })),
  };
}
put('graph/target-genes.json', { genes: targetGenes, vocabulary: geneList, aliases: GENE_ALIASES });
put('graph/tradeoffs.json', tradeoffs);
put('graph/cross-test-coverage.json', crossTestCoverage);
put('graph/summary.json', {
  source: 'context_evidence_graph_v1.json',
  studies: studyIndex.length,
  empirical_studies: studyIndex.filter((s) => s.record_class === 'empirical_primary_study').length,
  arms: studyIndex.reduce((n, s) => n + s.arms, 0),
  findings: findings.length,
  causal_edges: (ceg.edges ?? []).length,
  screening_funnel: ceg.screening_funnel ?? {},
  record_class_counts: ceg.counts?.record_class_counts ?? {},
  thresholds: [],
});

// ---------------------------------------------------------------------------------------------------------------
// Idea Graveyard
// ---------------------------------------------------------------------------------------------------------------
const sourceEntries = graveyardRaw.graveyard_entries;
const offGridGuardrails = (graveyardRaw.off_grid_molecular_dead_end_guardrails?.guardrails ?? []).map((g) => ({
  graveyard_id: g.guardrail_id,
  cheapest_falsification_assay: g.cheapest_falsification_assay ?? null,
  trigger_pattern: { requires_any_module: [], condition: g.status ?? null },
}));
const allRuleSources = [...sourceEntries, ...offGridGuardrails];
const publicRules = site.rules.map((r) => {
  const src = r.source ? allRuleSources.find((e) => e.graveyard_id.startsWith(r.source)) : null;
  return {
    id: r.id,
    graveyard_id: src?.graveyard_id ?? null,
    title: r.title,
    level: r.level,
    level_plain:
      r.level === 'BLOCK'
        ? 'Dead end: a design that includes this idea scores zero or is ruled out before lab testing'
        : 'Risky: a design that includes this idea needs a check before anyone relies on it',
    tests: r.tests,
    idea: r.idea,
    why: r.why,
    check: r.check,
    instead: r.instead,
    confidence: r.confidence,
    basis: r.basis,
    papers: r.papers,
    added: r.added,
    version: r.version,
    contribution: r.contribution ?? null,
    grid_rule: Boolean(r.gridRule),
    trigger_modules: src?.trigger_pattern?.requires_any_module ?? [],
    trigger_condition: src?.trigger_pattern?.condition ?? null,
    cheapest_falsification_assay: src?.cheapest_falsification_assay ?? null,
  };
});
put('graveyard/rules.json', publicRules);
put('graveyard/entries.json', sourceEntries);
put('graveyard/modules.json', {
  axes: Object.fromEntries(Object.entries(modulesDump.axes).map(([axis, ids]) => [axis, { name: AXIS_NAMES[axis], modules: ids }])),
  modules: modulesDump.modules,
});

// ---------------------------------------------------------------------------------------------------------------
// Five layers (atlases) and construct sequences
// ---------------------------------------------------------------------------------------------------------------
const layerFiles = {
  evidence: 'layer1_context_evidence_graph_atlas.json',
  dna: 'layer2_regulatory_and_perturbation_atlas.json',
  proteins: 'layer3_structural_verification_atlas.json',
  tissue: 'layer4_tissue_and_metabolic_twin_atlas.json',
  patient: 'layer5_personalized_patient_and_crispr_atlas.json',
};
for (const [layer, file] of Object.entries(layerFiles)) put(`layers/${layer}.json`, readJson(`data/extracted/${file}`), { pretty: false });
const fastaFiles = fs
  .readdirSync(path.join(opts.export, 'data', 'constructs'))
  .filter((f) => f.endsWith('.fasta'))
  .sort();
const fastaName = fastaFiles.find((f) => f.includes('scenario_a_constructs')) ?? fastaFiles[0];
if (fastaName) put('constructs/constructs.fasta', readExport(`data/constructs/${fastaName}`));
for (const f of fastaFiles) put(`constructs/${f}`, readExport(`data/constructs/${f}`));

// ---------------------------------------------------------------------------------------------------------------
// Blueprint, scores, overview, versions, questions, ledger, prompts
// ---------------------------------------------------------------------------------------------------------------
const specRaw = fs.readFileSync(path.join(website, 'src', 'content', 'blueprint-spec.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const specTitle = /^title:\s*'(.*)'/m.exec(fs.readFileSync(path.join(website, 'src', 'content', 'blueprint-spec.md'), 'utf8'))?.[1] ?? 'Islet-1';
const publicLinks = (md) =>
  md
    .replace(/<!--figure:scores-->/, () => site.scoresTableMarkdown())
    .replace(/<!--figure:\w+-->\n?/g, '')
    .replace(/<a id="[^"]*"><\/a>\n*/g, '')
    .replace(/\]\(#ref-(\d+)\)/g, (_, id) => `](${pubmedUrl(id)})`)
    .replace(/\]\(\/(\w*)\)/g, (_, p) => `](https://openislet.org/${p})`);
const specFilled = publicLinks(fillTokens(specRaw)).replace(/\n{3,}/g, '\n\n').trim() + '\n';
const sections = [];
{
  const parts = specFilled.split(/^## /m);
  const lead = parts.shift();
  for (const part of parts) {
    const title = part.split('\n', 1)[0].trim();
    sections.push({ id: slug(title), title, markdown: `## ${part}`.trim() + '\n' });
  }
  if (lead.trim()) sections.unshift({ id: 'intro', title: 'Introduction', markdown: lead.trim() + '\n' });
}
function slug(s) {
  return s.toLowerCase().replace(/^\d+\.\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
put('blueprint/spec.md', specFilled);
put('blueprint/sections.json', { title: specTitle, sections });

const gateCodes = site.gateColumns.map((g) => g.code);
const marksToTests = (marks) => {
  const out = { main_job: [], helps: [], costs: [] };
  [...marks].forEach((c, i) => {
    if (c === 'p') out.main_job.push(gateCodes[i]);
    else if (c === 's') out.helps.push(gateCodes[i]);
    else if (c === 'x') out.costs.push(gateCodes[i]);
  });
  return out;
};
const scoreCaveat =
  `These scores are model estimates on a 0 to 1 scale, not predictions and not chances of success. ${specTokens.assumptions}% of the spread comes from the team's starting assumptions and only ${specTokens.findingsShare}% from published findings. ` +
  'They are Prior-Anchored Scenario Outputs: a structured way to compare designs and to see where the weak points are. Nothing in the blueprint has been tested in the lab yet.';
const designs = {};
for (const sc of site.scenarios) {
  const score = site.designScore(sc.id);
  designs[sc.id] = {
    id: sc.id,
    name: sc.name,
    headline: sc.headline,
    summary: sc.summary,
    for_whom: sc.aim,
    main_risk: sc.risk,
    ...(sc.proposals ? { still_on_paper: sc.proposals.map((p) => ({ title: p.title, text: p.text })) } : {}),
    gene_edits: score.edits,
    base_edits: score.baseEdits,
    edits: sc.rows.map((r) => ({ what: r.name, how: r.sub, ...marksToTests(r.marks) })),
    loci: sc.loci.map((l) => ({ id: l.id, title: l.title, action: l.action, tests: l.gates, notes: l.notes, pmids: l.pmids })),
  };
}
put('blueprint/scores.json', {
  caveat: scoreCaveat,
  scale: '0 to 1; a higher number is a better modelled outcome',
  designs: release.designs.map((d) => ({
    id: d.id,
    gene_edits: d.edits,
    base_edits: d.baseEdits,
    rank_in_model: d.rank,
    of: release.counts.designs,
    score_children: d.children,
    score_adults: d.adults,
    score_overall: d.composite,
    weakest_test: d.weakestTest,
    test_scores: d.tests,
  })),
  stepping_stones: site.steppingStones ?? [],
  pareto_by_edits: site.paretoByEdits ?? [],
  stepping_stones_note: site.steppingStonesNote ?? '',
  prior_sensitivity: release.priorSensitivity ?? {},
  spread: { starting_assumptions_pct: release.variance.assumptions, overlap_pct: release.variance.overlap, published_findings_pct: release.variance.findings },
});
put('blueprint/overview.json', {
  title: 'Islet-1: an open blueprint for a personalised, drug-free cell therapy for type 1 diabetes',
  in_one_sentence:
    'Islet-1 is an open research blueprint for stem-cell-derived islets, with gene edits intended to reduce immune attack, proposed oxygen support and a safety switch requiring qualification. Nothing in it has been tested in the lab yet.',
  goal: {
    year: site.goal.year,
    text: `Our goal is to cure the first person with type 1 diabetes by ${site.goal.year}, by combining AI, robotics and a co-ordinated global effort. The project is open: anyone can take the blueprint up, test it or adapt it, and we ask only that the OpenIslet community is credited. The aim is to accelerate development while requiring evidence and safety checks before each clinical step.`,
  },
  release: { version: release.version, date: release.date },
  counts: { ...release.counts, studies: studyIndex.length, arms: studyIndex.reduce((n, s) => n + s.arms, 0), findings: findings.length },
  odds: {
    last_updated: site.oddsLastUpdated,
    launch_baseline: { single_design_pct: site.oddsLaunchSingle, three_designs_pct: site.oddsLaunchThree },
    design_a_pct: site.wholePercent(site.oddsDesignA),
    design_b_pct: site.wholePercent(site.oddsDesignB),
    design_x_pct: site.wholePercent(site.oddsDesignX),
    design_y_pct: site.wholePercent(site.oddsDesignY),
    design_d1_pct: site.wholePercent(site.oddsDesignD1),
    three_designs_pct: site.wholePercent(site.oddsThree),
    portfolio_scenarios: {
      shared_ax_two_route_locked_pct: site.oddsPortfolioScenarios.sharedAxLockedPct,
      shared_ax_two_route_modular_pct: site.oddsPortfolioScenarios.sharedAxModularPct,
      legacy_three_slot_locked_pct: site.oddsPortfolioScenarios.legacyThreeSlotLockedPct,
      legacy_three_slot_modular_pct: site.oddsPortfolioScenarios.legacyThreeSlotModularPct,
      common_shock_ceiling_pct: site.oddsPortfolioScenarios.commonShockCeilingPct,
      five_arm_staged_locked_pct: site.oddsPortfolioScenarios.fiveArmStagedLockedPct,
      five_arm_staged_modular_pct: site.oddsPortfolioScenarios.fiveArmStagedModularPct,
      five_arm_staged_ceiling_pct: site.oddsPortfolioScenarios.fiveArmStagedCeilingPct,
      five_arm_nested_locked_pct: site.oddsPortfolioScenarios.fiveArmNestedLockedPct,
      five_arm_nested_modular_pct: site.oddsPortfolioScenarios.fiveArmNestedModularPct,
      wave5_comp1_zero_drug_locked_pct: site.oddsPortfolioScenarios.wave5Comp1ZeroDrugLockedPct,
      wave5_comp1_zero_drug_modular_pct: site.oddsPortfolioScenarios.wave5Comp1ZeroDrugModularPct,
      wave5_zero_drug_locked_pct: site.oddsPortfolioScenarios.wave5ZeroDrugLockedPct,
      wave5_zero_drug_modular_pct: site.oddsPortfolioScenarios.wave5ZeroDrugModularPct,
      wave5_zero_drug_ceiling_pct: site.oddsPortfolioScenarios.wave5ZeroDrugCeilingPct,
      wave5_with_reset_locked_pct: site.oddsPortfolioScenarios.wave5WithResetLockedPct,
      wave5_with_reset_modular_pct: site.oddsPortfolioScenarios.wave5WithResetModularPct,
      wave5_with_reset_ceiling_pct: site.oddsPortfolioScenarios.wave5WithResetCeilingPct,
    },
    hurdles: site.oddsGates,
  },
  tests: site.gates.map((g) => ({ id: g.id, number: g.n, short: g.short, name: g.name, question: g.ask, explanation: g.explain, parts: g.parts ?? null })),
  designs,
  champion_challenger_portfolio: release.champion_challenger_portfolio ?? null,
  environment: site.niche.map((n) => ({ what: n.k, detail: n.v })),
  roadmap: site.stages.map((s) => ({
    id: s.id,
    name: s.name,
    state: s.state,
    summary: s.summary,
    why: s.why,
    carried_out_by: s.who === 'project' ? 'The OpenIslet project, in the open, with its contributors' : 'A partner organisation, or any organisation that takes the open blueprint',
    ...(s.who === 'project'
      ? {
          points: s.points,
          a_pass_looks_like: s.pass,
          we_stop_or_change_the_plan_if: s.stop,
          not_known_yet: s.unknown,
          where_it_stands: s.gate,
          for_scientists: s.science,
        }
      : {}),
    when: s.timing ?? null,
  })),
  after_the_blueprint: {
    heading: site.afterBlueprint.heading,
    summary: site.afterBlueprint.oneLine,
    ways: site.afterBlueprint.ways.map((w) => ({ title: w.title, text: w.text })),
    note: site.afterBlueprint.note,
  },
  how_to_help: {
    steps: site.helpPaths.find((p) => p.id === 'ai').steps,
    guide: 'https://openislet.org/start',
    contact: { email: site.contact.email, x: site.social.x.handle },
    note: 'IIPs are published openly under CC BY 4.0. Software checks each one straight away (format, Idea Graveyard rules, SHA-256 quote fingerprints against the Context-Evidence Graph). In the weekend review a person looks the papers up on PubMed, reviews the science and decides. Everything is public, including the reasons.',
  },
});

const changelog = JSON.parse(fs.readFileSync(path.join(website, 'src', 'data', 'changelog.json'), 'utf8'));
const V = site.versions;
put('versions/versions.json', {
  family: V.family,
  explainer: V.explainer,
  cadence: V.cadence.long,
  draft: {
    id: V.draft.id,
    name: V.draft.name,
    status: 'open draft',
    frozen: false,
    doi: null,
    opens: V.draft.opens,
    release_when_it_opens: V.draft.release,
    blueprint_release_in_this_bundle: release.version,
  },
  locked: [],
  planned: V.planned.map((p) => ({ id: p.id, name: p.name, status: 'planned', freeze_from: p.freezeFrom, lock_date: p.lock, frozen: false, doi: null })),
  history: changelog.map((c) => ({ version: c.version, date: c.date, title: c.title, summary: c.summary, contribution: c.contribution ?? null, changes: c.changes })),
});
const openQuestions = JSON.parse(fs.readFileSync(path.join(connector, 'data', 'open-questions.json'), 'utf8')).map((q) => ({
  ...q,
  plain: fillTokens(q.plain),
  detail: fillTokens(q.detail),
}));
put('questions/open-questions.json', openQuestions);

const siteLedger = JSON.parse(fs.readFileSync(path.join(website, 'src', 'data', 'contributions.json'), 'utf8'));
const issueNumber = (id) => Number.parseInt(id.replace(/^IIP-/, ''), 10);
const ledger = siteLedger.map((c) => ({
  id: c.id,
  issue: { number: issueNumber(c.id), url: `${site.repo.url}/issues/${issueNumber(c.id)}` },
  title: c.title,
  summary: fillTokens(c.summary),
  type: c.type,
  status: c.status,
  submitted_at: c.date,
  decided_at: c.decided ?? (c.outcome || c.status === 'merged' || c.status === 'declined' ? c.date : null),
  target_version: V.draft.id,
  landed_in: c.landed_in ?? null,
  founding: Boolean(c.founding),
  contributor: {
    handle: c.contributor.handle,
    kind: c.contributor.kind,
    github: c.contributor.github ?? null,
    orcid: null,
    verified: c.contributor.verified,
  },
  models: c.models,
  outcome: c.outcome ?? null,
  ...(c.follow_ups?.length ? { follow_ups: c.follow_ups } : {}),
}));
{
  const { default: Ajv } = await import('ajv/dist/2020.js');
  const { default: addFormats } = await import('ajv-formats');
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(JSON.parse(fs.readFileSync(path.join(website, 'docs', 'connector', 'contribution-ledger.schema.json'), 'utf8')));
  for (const rec of ledger) if (!validate(rec)) throw new Error(`Ledger record ${rec.id} does not match contribution-ledger.schema.json: ${ajv.errorsText(validate.errors)}`);
}
put('contributions/ledger.json', { outcomes: site.outcomes, records: ledger });

function between(text, startMarker, endMarker) {
  const a = text.indexOf(startMarker);
  const b = text.indexOf(endMarker, a + startMarker.length);
  if (a < 0 || b < 0) throw new Error(`Cannot find "${startMarker}" … "${endMarker}" in the prompt text.`);
  return text.slice(a, b);
}
function parseStructure(block) {
  const out = { title: null, fields: [], headings: [] };
  for (const line of block.split('\n')) {
    let m;
    if ((m = /^# (.+)$/.exec(line))) out.title = m[1].replace(/\[.*?\]/g, '').trim().replace(/:$/, '');
    else if ((m = /^## (.+)$/.exec(line))) out.headings.push(m[1].trim());
    else if ((m = /^\*\*(.+?)([:?])\*\*\s*(.*)$/.exec(line))) {
      const bracket = /^\[(.*)\]$/.exec(m[3].trim())?.[1] ?? '';
      let options = null;
      if (bracket.includes(' | ')) options = bracket.split(' | ').map((o) => o.split(',')[0].trim());
      out.fields.push({ name: m[1].trim() + (m[2] === '?' ? '?' : ''), options });
    }
  }
  return out;
}
const draftStructure = parseStructure(between(`${site.draftPrompt}\n`, '# [Short title]', '\n[Your model name'));
const reviewStructure = parseStructure(between(site.reviewTemplate, '# Review: [short title]', '\n\nBe strict'));
if (!draftStructure.fields.length || !reviewStructure.fields.length) throw new Error('The prompt structure could not be read.');
put('prompts/structure.json', {
  draft: { ...draftStructure, title: 'Short title' },
  review: { ...reviewStructure, title: 'Review' },
  consent: 'CC BY 4.0',
  accepted_review_verdicts: ['Supported', 'Partly supported'],
});
put('prompts/draft.md', site.draftPrompt + '\n');
put('prompts/review-template.md', site.reviewTemplate + '\n');
put('prompts/submit.md', site.submitPrompt + '\n');
put('prompts/explore.json', site.explorePrompts);
put('roadmap/stages.json', site.stages);
put('release.json', release);

const optionalMissing = [];
if (exists('ISLET-1-BLUEPRINT.md')) put('blueprint/full.md', readExport('ISLET-1-BLUEPRINT.md'));
else optionalMissing.push('ISLET-1-BLUEPRINT.md');

// Build the verified shared release catalog (`repo/catalog.json`), exact public raw files (`repo/files/*`),
// precomputed bounded chunks (`<= 24 KiB`), and zero-inline-quote MiniSearch index (`repo/search-index.json`).
const repoCatalogBuilt = buildRepoCatalog({
  exportDir: opts.export,
  manifest: verifiedManifest,
  manifestBytes: verifiedManifestBytes,
  releaseVersion: release.version,
});
for (const [rel, buf] of repoCatalogBuilt.extraFiles) {
  put(rel, buf);
}

// ---------------------------------------------------------------------------------------------------------------
// End-of-build rights & stub-exposure check (scans studies/, findings.jsonl, search/index.json, and graph/)
// ---------------------------------------------------------------------------------------------------------------
function verifyRightsAndStubs() {
  const problems = [];
  for (const f of findings) {
    if (f.quote !== null) problems.push(`${f.id}: non-null inline quote shipped under zero-quote CEG policy`);
    if (isStructuredStub(f.outcome) || /\[Structured\s+(?:outcome|endpoint|blueprint link)/i.test(f.outcome)) {
      problems.push(`${f.id}: raw scrubbed stub leaked into rendered outcome: ${f.outcome.slice(0, 80)}`);
    }
  }
  const searchStr = files.get('search/index.json').toString('utf8');
  if (/\[Structured\s+(?:outcome|endpoint|blueprint link)/i.test(searchStr)) {
    problems.push('search/index.json: raw [Structured ...] stub leaked into search index');
  }
  for (const [rel, buf] of files) {
    if (rel.startsWith('studies/') && rel !== 'studies/index.json') {
      const sTxt = buf.toString('utf8');
      if (/\[Structured\s+(?:outcome|endpoint|blueprint link)/i.test(sTxt)) {
        problems.push(`${rel}: raw [Structured ...] stub leaked into raw study resource`);
        break;
      }
    }
  }
  return { checked_stubs_and_zero_quotes: true, verified_against_source_texts: false, source_texts_checked: 0, problems, sources: studyIndex.length };
}
const rights = verifyRightsAndStubs();
if (rights.problems.length) {
  throw new Error(`The rights/stub guard failed (${rights.problems.length} problems):\n  ${rights.problems.slice(0, 12).join('\n  ')}`);
}

// ---------------------------------------------------------------------------------------------------------------
// meta.json with deterministic generation ID and explicit quote_index metrics
// ---------------------------------------------------------------------------------------------------------------
function git(args) {
  const repo = process.env.OPENISLET_REPO ?? path.resolve(website, '..', 'OpenIslet');
  try { return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}
const exportFiles = [...verifiedManifest.public_export_file_inventory].sort()
  .map(rel => `${rel}:${verifiedManifest.artifacts[rel].sha256}`);
exportFiles.push(`manifest.json:${sha256(verifiedManifestBytes)}`);

const list = [...files.entries()]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(([p, buf]) => ({ path: p, bytes: buf.length, sha256: sha256(buf) }));
const fingerprint = sha256(list.map((f) => `${f.path}\t${f.sha256}`).join('\n'));
const generation = `gen-${fingerprint.slice(0, 16)}`;
const dirtyLines = git(['status', '--porcelain']);

const meta = {
  schema: 'openislet-bundle/1',
  id: opts.id,
  generation,
  name: opts.name ?? (opts.id === V.draft.id ? V.draft.name : opts.id),
  family: V.family,
  frozen: opts.frozen,
  doi: opts.doi,
  blueprint_release: release.version,
  release_date: release.date,
  fingerprint,
  counts: {
    studies: studyIndex.length,
    arms: studyIndex.reduce((n, s) => n + s.arms, 0),
    findings: findings.length,
    designs: release.counts.designs,
    feasible: release.counts.feasible,
    blocked: release.counts.blocked,
    graveyard_rules: publicRules.length,
    open_questions: openQuestions.length,
    genes: geneList.length,
  },
  licence: {
    summary: 'Project-authored data and text: CC BY 4.0. Code: Apache-2.0. Zero third-party verbatim quotes are shipped in the Context-Evidence Graph v1 live bundle; quote provenance is verified via SHA-256 fingerprints.',
    credit: 'Credit the OpenIslet community (https://openislet.org).',
  },
  quote_policy: {
    per_paper_verbatim_ceiling_characters: 0,
    withheld_quotes: findings.length,
    shown_quotes: 0,
    note: 'Zero verbatim third-party quotes are shipped. Each outcome preserves its SHA-256 source-quote fingerprint, paper location pin, and source URL so contributors can verify quotes deterministically.',
    quote_index: {
      indexed_outcomes: findings.length,
      distinct_quote_digests: distinctQuoteDigests.size,
      matchable_quote_spans: findings.length - missingPrimaryDigestCount,
      missing_primary_digest: missingPrimaryDigestCount,
    },
    guard: {
      description: 'CEG v1 enforces zero inline verbatim quotes and replaces copyright-scrubbed stubs with structured numeric/source-pin descriptors across studies, findings, and search. Full source-text overlap verification runs in the science-repo _SourceGuard pipeline.',
      withheld: guardStats,
      stub_and_zero_quote_guard_passed: rights.checked_stubs_and_zero_quotes,
      verified_against_source_texts: rights.verified_against_source_texts,
      source_texts_checked: rights.source_texts_checked,
    },
  },
  mapping: {
    tests_from_outcome_domain: DOMAIN_TESTS,
    tiers: TIERS,
    note: 'Evidence tiers and test groupings are derived from Context-Evidence Graph v1.',
  },
  source: {
    evidence_database: 'context_evidence_graph_v1.json',
    ceg_sha256: verifiedManifest.artifacts['data/extracted/context_evidence_graph_v1.json']?.sha256 ?? null,
    export_files: exportFiles.length,
    export_fingerprint: sha256(exportFiles.join('\n')),
    export_release: exportManifest.release_stage ?? null,
    science_repo_commit: git(['rev-parse', 'HEAD']),
    science_repo_uncommitted_changes: dirtyLines === null ? null : dirtyLines.split('\n').filter(Boolean).length,
    website_release: release.version,
  },
  optional_missing: optionalMissing,
  files: list,
};
put('meta.json', meta);

if (!readRegularFile(opts.export, 'manifest.json').equals(verifiedManifestBytes)) throw new Error('Public manifest changed during connector build.');
verifyPublicExport(opts.export);
writeBundleAtomically(outDir, opts.id, files, [website, opts.export]);
const total = [...files.values()].reduce((n, b) => n + b.length, 0);
console.log(`Bundle ${opts.id} (${generation}): ${files.size} files, ${(total / 1048576).toFixed(1)} MB, fingerprint ${fingerprint.slice(0, 16)}…`);
console.log(`  ${meta.counts.studies} CEG studies, ${meta.counts.findings} outcomes (${meta.quote_policy.quote_index.matchable_quote_spans} matchable SHA-256 spans, ${meta.quote_policy.quote_index.distinct_quote_digests} distinct digests, 0 inline quotes), ${meta.counts.genes} genes`);
console.log(`  ${meta.counts.graveyard_rules} Idea Graveyard rules, ${meta.counts.open_questions} open questions, written to ${path.relative(process.cwd(), outDir) || '.'}`);
if (optionalMissing.length) console.log(`  not in the public export yet: ${optionalMissing.join(', ')}`);

} finally { buildLock.release(); }
