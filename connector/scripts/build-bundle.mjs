#!/usr/bin/env node
// Builds the typed evidence tools and the separate publication browser from the public CEG export.
//
//   npm run export    science repo  -> connector/export   (the public files only; read-only on the science repo)
//   npm run bundle    export + website content -> connector/bundle/<id>/
//
// The compatibility graph supplies the structured evidence tools. The expanded graph supplies
// search_literature. Legacy Ring-1 files (ring1_atomic_effects_v0.5.jsonl,
// data/extracted/[0-9]*.json, cross_study_discovery_graph.json) are NEVER read by this builder.
//
// Options: --id islet-1-draft  --name "Islet-1 open draft"  --export <dir>  --out <dir>  --frozen  --doi <doi>
import { validateDestination, verifyPublicExport, readPublicArtifact, writeBundleAtomically } from './bundle-io.mjs';
import { buildLiterature, graphPath } from './build-literature.mjs';
import { buildRepoCatalog } from './repo-catalog.mjs';
import { build } from 'esbuild';
import { acquireSyncLock } from '../../scripts/sync-io.mjs';
import { readRegularFile } from './regular-files.mjs';
import MiniSearch from 'minisearch';
import { FIGURE_WARNING, outcomeView } from '../src/core/outcome-view.mjs';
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
// Read the compatibility graph (zero Ring-1 reads) and the expanded literature projection separately
// ---------------------------------------------------------------------------------------------------------------
const ceg = readJson('data/extracted/context_evidence_graph_v1.json');
// Audit R6-01, R7-01 & R8-01: Unconditional canonical ID parity, global edge uniqueness, non-map-key trigger,
// exact cardinality, full study digest (INCLUDING dec124_certification_status), AND phase-specific governed
// approval receipt verification (identity, authority, phase, approved_wave6_graph_digest) BEFORE granting
// any publication certification authority or writing any bundle/summary export!
const WAVE6_PINNED_QIDS = new Set(["PMID:1334978", "PMID:17130499", "PMID:17503968", "PMID:21912932", "PMID:22315720", "PMID:23572523", "PMID:23616575", "PMID:23935835", "PMID:30449685", "PMID:32433410", "PMID:33722583", "PMID:34033222", "PMID:35046043", "PMID:35725270", "PMID:36560629", "PMID:37106062", "PMID:37306457", "PMID:37679570", "PMID:38135691", "PMID:38768856", "PMID:38848367", "PMID:39647511", "PMID:40066448", "PMID:41118637", "PMID:8384206"]);
const WAVE6_PINNED_PMIDS = new Set(["1334978", "17130499", "17503968", "21912932", "22315720", "23572523", "23616575", "23935835", "30449685", "32433410", "33722583", "34033222", "35046043", "35725270", "36560629", "37106062", "37306457", "37679570", "38135691", "38768856", "38848367", "39647511", "40066448", "41118637", "8384206"]);
const WAVE6_ACTIVE_CERTIFICATION_PHASE = "STAGED_PRE_FOLDIN";
const WAVE6_EXPECTED_STUDY_CERT_STATUS = "STAGED_TYPED_DELTA_PENDING_FULL_GRAPH_REBUILD";
const WAVE6_EXPECTED_APPROVED_CERT_EDGE_IDS = [];
const WAVE6_APPROVAL_SCHEMA_VERSION = "wave6_certification_approval_receipt_v1";
const WAVE6_APPROVAL_AUTHORITY_ID = "OPENISLET_DEC124_RELEASE_GOVERNANCE_V1";
const WAVE6_PINNED_APPROVAL_RECEIPTS = {"W6-DEC124-APPROVAL-STAGED-PRE-FOLDIN-MAT-V1": {"approval_authority_id": "OPENISLET_DEC124_RELEASE_GOVERNANCE_V1", "approval_receipt_id": "W6-DEC124-APPROVAL-STAGED-PRE-FOLDIN-MAT-V1", "approved_cert_eligible_edge_ids": [], "approved_certification_phase": "STAGED_PRE_FOLDIN", "approved_wave6_graph_digest": "693f33c2342b555d8b10b06117c30dcd581182855ea3ba373ddb9cee84866a0d", "expected_study_certification_status": "STAGED_TYPED_DELTA_PENDING_FULL_GRAPH_REBUILD", "graph_representation": "materialized", "publication_certification_granted": false, "receipt_sha256": "fb9206912ddc219a0f7fe8ad98889510c9c6482070d7b716db448201a356f610", "schema_version": "wave6_certification_approval_receipt_v1"}, "W6-DEC124-APPROVAL-STAGED-PRE-FOLDIN-RAW-V1": {"approval_authority_id": "OPENISLET_DEC124_RELEASE_GOVERNANCE_V1", "approval_receipt_id": "W6-DEC124-APPROVAL-STAGED-PRE-FOLDIN-RAW-V1", "approved_cert_eligible_edge_ids": [], "approved_certification_phase": "STAGED_PRE_FOLDIN", "approved_wave6_graph_digest": "76ce65551d935b306908746fdf1182b9dc09c630e60e09afe80eb25fa2103b1e", "expected_study_certification_status": "STAGED_TYPED_DELTA_PENDING_FULL_GRAPH_REBUILD", "graph_representation": "raw", "publication_certification_granted": false, "receipt_sha256": "928817167f0974b41e99dcd541a5ea9e168aaa6e9f715ce597fb97bf1043a130", "schema_version": "wave6_certification_approval_receipt_v1"}};
const WAVE6_PINNED_STUDY_SEMANTIC_DIGESTS = {"PMID:1334978": {"materialized_sha256": "9c1066e254716db374627dfa342602167d799b31a485c4cf13e2406f1dab63ce", "raw_sha256": "d02fb0248e2daa1c20c2b17b14cfe7586d0e3d8fd22e23f1eff2d97540586376"}, "PMID:17130499": {"materialized_sha256": "ccc6ac81dc03142c626a0852a323a346f3ad4b7a93fafd2d9398c703f4c8ef2b", "raw_sha256": "66ddeb50ff8c18baaaac2547ac3612c3938b960139acb3efe17765843768b8db"}, "PMID:17503968": {"materialized_sha256": "f385f65aa34d7c54c66165c5d95fd4ec6a20986c83dab93f2e19d7116a84aa22", "raw_sha256": "7c93b6dfd612874e87d91567f5a09f1af9364641996eb6360e34d8f83ca642ef"}, "PMID:21912932": {"materialized_sha256": "630a192680ac2ec2af50b6f18fac728749773444392625374adfbccff6a75ccf", "raw_sha256": "901e5c58e388d52056d0247502cbfe390fb443e707f904c1ec5c17cb55bc9132"}, "PMID:22315720": {"materialized_sha256": "ce2f1aceffc58ebdbfb795444783d2413b4ad1a22c233d12777a0bf8dc88215c", "raw_sha256": "e79513940edc1459151a7363f9b460d342feeef899feb9308680a3cc6e379807"}, "PMID:23572523": {"materialized_sha256": "1b2adf8f6f315f93ffe5a478cc9d04c9bdc0efd874a0479373af764812f4fb4f", "raw_sha256": "7cf423deb2f49c233e8d4b8d9203813a0876cec0a6ba9073067169f5def31d2b"}, "PMID:23616575": {"materialized_sha256": "205d5fd43aca3066b1af6fc4bddda27874fab28415db23aa75df9e8f6fced544", "raw_sha256": "0c3d40ac4aa4fb862c4ab132af4ba5905a265acc98ba3d2d0b258027a6f7b95f"}, "PMID:23935835": {"materialized_sha256": "272e32dc8601c31468f39dfbfa760b411604f2e464cce580ec5b12a0b8cb1716", "raw_sha256": "25ed11de01f56ec5a99363926437f2efbf69b76cceaaa03c1dce98aa371a6878"}, "PMID:30449685": {"materialized_sha256": "251e1a567213b9f46580671a6b9c3671cd568d2e802079748c3cd6dd673f3a1d", "raw_sha256": "3cf011e1f9c625daf086ddc01d9e5e611ac6c3335ac1b21e85d7ed148abe2390"}, "PMID:32433410": {"materialized_sha256": "aed5630abe0a315f2df2f36740c17ce97a9f6b1b959ac6cc0682c8d753a7870f", "raw_sha256": "0b468b0f2ec3b623af633c8853d1353fcc7b9f732b22ec94fc622add8a5584df"}, "PMID:33722583": {"materialized_sha256": "b3758d3fc560296b8796940021bac289723662413d6eaf72f39f1b07bdee20ee", "raw_sha256": "ce6c6c998b07064367637593ec6d29c8a782b283f3e65db533dc54696d816486"}, "PMID:34033222": {"materialized_sha256": "652a728d8ac3357b11216e8dd6f5493e96813a97a524212691c51facf7c7aa6b", "raw_sha256": "162cba7a1d36d56f9fee83e3ee4ba9c2b6278ffaa104ec82ab9441e6c0ae4014"}, "PMID:35046043": {"materialized_sha256": "d90d2e562452ee1d24ae05b48cdcaf4abdba1ffe96280ebcfcdee580ad8fd2e7", "raw_sha256": "928537acfa8170c7cb9d50562f448fc4c2b547facf5b91c66f8f464b00cfddae"}, "PMID:35725270": {"materialized_sha256": "154bc5a6ecd30fbcdabfb1ca53dde823e0a3a20504128b8d8ec0f5ea08306d6e", "raw_sha256": "5231b4e1cbca39f502aa4c37357b84fca27a6c47ece3a5d40f19d97c898a6a86"}, "PMID:36560629": {"materialized_sha256": "b30f3a6294869abfcb8ad666384df0b4c9f763a90f3a9ba13c89edaf403cc192", "raw_sha256": "f0c697c561a8c352a8317e7f165f24a11540b9b441b4db3dc60d90eb03b43bd3"}, "PMID:37106062": {"materialized_sha256": "e27694b11e637fa82a4531581cc07a122c41c8d5e4a5e90e5c9146e978170e61", "raw_sha256": "6c5719d46e0d5eec5692aa36f31e10124234f0fecf96b2668becc0966ce3cf3a"}, "PMID:37306457": {"materialized_sha256": "703180d5b13d2a4e982492c1485cd7a7bd2af5770abd223c1a6da322cf6fe2f0", "raw_sha256": "53868b678d640fee0275782b7e7000308b79b4c916d556e69d06c132ea2c3c11"}, "PMID:37679570": {"materialized_sha256": "41ed9b5c9812dd865be0246ed85b9e8c929f8d946002f2641eca74385ae845f9", "raw_sha256": "aa9cf320bc4b671f7fb9e4778f7f61e44f7dbc6ad21d11af53f7aacb52b1caa8"}, "PMID:38135691": {"materialized_sha256": "0495775d19227826b70d203b25a3ac6d8fe49f3d48f939a2c977da6bb5c5edb4", "raw_sha256": "b1cb648fe33ae6351d25b4a1003210984fdea79939a541e1ed8febf730dc601e"}, "PMID:38768856": {"materialized_sha256": "d1a08c16bfe2772ae3262ae4a9ec27b0dc571f3acd0d1480c8e1173dbd2d518c", "raw_sha256": "70458024db33cbfd0dc4c5963fa87f6b74e04d55877d95bd1240d9ffc135714a"}, "PMID:38848367": {"materialized_sha256": "98708904395a67a2351c46572eb71b671542a3fb7aa0c0ba52d8e35c94066905", "raw_sha256": "ad9b05db87ebef742ed9f652875cf09d5a1ac45a801591df4da062aee11978e6"}, "PMID:39647511": {"materialized_sha256": "df8e0d89de3eb7496dadcbdff0fc25d45e207d1cfb331376fc4f175b760a9769", "raw_sha256": "2368cceb3875601cb9c3cc85765760ec75c6a636bff420ddf93ae6195132a515"}, "PMID:40066448": {"materialized_sha256": "1b6b2e6c5e21a8a028100482cd2933be43d2506284943e7debc02bcf418224bd", "raw_sha256": "74f0c3c0c5840d287ba6cb8ed2386c2cd13201a73a0f4b57c45aed1879e40a9f"}, "PMID:41118637": {"materialized_sha256": "7418decd56df55b92995351e488b8e1c65601837527b15282207922c048b3a7e", "raw_sha256": "ef4902e04ac86fbb74b695493366c79360ba67fe390e03341ff3f5427af1cf5b"}, "PMID:8384206": {"materialized_sha256": "5ff77691f6e6dc4afe863e0fbc582fcbec3c0ef39ff2fc593018503c0c74c5bb", "raw_sha256": "13c14db277d1af6f14da16e592f7cbd54f21404514fc72aa085fd14040124b04"}};
const WAVE6_PINNED_ARM_SEMANTIC_DIGESTS = {"VAR:PMID:1334978:A0_thbd_wt_oxidants": {"materialized_sha256": "d4a212b5350042657098e12e630e24388e4e9b1eed093a606ea0a2c58177f14d", "raw_sha256": "d4a212b5350042657098e12e630e24388e4e9b1eed093a606ea0a2c58177f14d"}, "VAR:PMID:1334978:A1_thbd_met388_mutant_oxidants": {"materialized_sha256": "7b37a22982419af9cd3c99b50920a84c928ba8a146ed418f36d78c0eeb19b3b2", "raw_sha256": "7b37a22982419af9cd3c99b50920a84c928ba8a146ed418f36d78c0eeb19b3b2"}, "VAR:PMID:17130499:A0_rat_islets_glucose_20mM_ctrl": {"materialized_sha256": "59c5f0ac90a014d7b121a5ce002acfbdb61cce80d7e3f3d918fe2b9f12b16027", "raw_sha256": "59c5f0ac90a014d7b121a5ce002acfbdb61cce80d7e3f3d918fe2b9f12b16027"}, "VAR:PMID:17130499:A1_rat_islets_ca_blockers": {"materialized_sha256": "714074aaee774f69d1abf3afaa95995bfaa071995ea85d08049de4cb678bcc9f", "raw_sha256": "714074aaee774f69d1abf3afaa95995bfaa071995ea85d08049de4cb678bcc9f"}, "VAR:PMID:17503968:A0_human_islets_glucose_ctrl": {"materialized_sha256": "910022b03a3e268f49dc042908b8833e66daa42c3de6ceb2d2be6a9c5e5cc409", "raw_sha256": "910022b03a3e268f49dc042908b8833e66daa42c3de6ceb2d2be6a9c5e5cc409"}, "VAR:PMID:17503968:A1_human_islets_dz_secretion_fig5": {"materialized_sha256": "1fb8bf5f84bcd2f792ed46ae0c6d2a0597d46ec349bccaa59ed31d4f02e6ffc8", "raw_sha256": "1fb8bf5f84bcd2f792ed46ae0c6d2a0597d46ec349bccaa59ed31d4f02e6ffc8"}, "VAR:PMID:17503968:A2_human_islets_dz_ca2_fig6": {"materialized_sha256": "22e186a70c23ea989e826206f26134bb8e50d9e3f932562783e3d97b4e898a68", "raw_sha256": "22e186a70c23ea989e826206f26134bb8e50d9e3f932562783e3d97b4e898a68"}, "VAR:PMID:17503968:A3_rodent_islets_channel_blockers": {"materialized_sha256": "6670bb04022c43d827b2c4f5e07e796417b5172d6fb27706b03e8b0166e08cf5", "raw_sha256": "6670bb04022c43d827b2c4f5e07e796417b5172d6fb27706b03e8b0166e08cf5"}, "VAR:PMID:21912932:A1_human_t1d_hla_epidemiology_review": {"materialized_sha256": "f45ad666ca6cc01d3373971c4704405f1d7e51f3d1a23e74645016aaac26910c", "raw_sha256": "f45ad666ca6cc01d3373971c4704405f1d7e51f3d1a23e74645016aaac26910c"}, "VAR:PMID:22315720:A1_human_t1d_gwas_review": {"materialized_sha256": "258ad081188eb66cec4b1efdf5dd3089f81d5c2e02008edb4c2f2128b976978e", "raw_sha256": "258ad081188eb66cec4b1efdf5dd3089f81d5c2e02008edb4c2f2128b976978e"}, "VAR:PMID:23572523:A0_wt_casp9_apaf1": {"materialized_sha256": "dd727daa03d6edc7191621725e64b2861ef02be6e7f84ef6065ca94a6c2a2405", "raw_sha256": "dd727daa03d6edc7191621725e64b2861ef02be6e7f84ef6065ca94a6c2a2405"}, "VAR:PMID:23572523:A1_casp9_tm_apaf1": {"materialized_sha256": "dfb49dd74fd8782c086d1f44c664e7d89c05e0de7e67e608b09d19737be6e79b", "raw_sha256": "dfb49dd74fd8782c086d1f44c664e7d89c05e0de7e67e608b09d19737be6e79b"}, "VAR:PMID:23616575:A0_full_length_fh_ctrl": {"materialized_sha256": "3034397fb72b7c97703ff989fef87156eafbf7f09a054791305c4cb2f30f6274", "raw_sha256": "3034397fb72b7c97703ff989fef87156eafbf7f09a054791305c4cb2f30f6274"}, "VAR:PMID:23616575:A1_soluble_minifh_ap_elisa": {"materialized_sha256": "2a51282c7b0284f06308f6192fc79dabc0f34c4be731c1acbd6063cf2c32fc66", "raw_sha256": "2a51282c7b0284f06308f6192fc79dabc0f34c4be731c1acbd6063cf2c32fc66"}, "VAR:PMID:23616575:A2_soluble_minifh_pnh_rbc": {"materialized_sha256": "d2c6e211e920e8ccb0a6ac2a4d7d2c40383ce2783772dfe0e53a207bc5e84049", "raw_sha256": "d2c6e211e920e8ccb0a6ac2a4d7d2c40383ce2783772dfe0e53a207bc5e84049"}, "VAR:PMID:23935835:A0_rat_vehicle_ctrl": {"materialized_sha256": "78a19d7acb686ef9fe92e77a0e69a905caab15080bc566ce69b4ed8abe82bd9d", "raw_sha256": "78a19d7acb686ef9fe92e77a0e69a905caab15080bc566ce69b4ed8abe82bd9d"}, "VAR:PMID:23935835:A1_rat_22h_dz_325uM": {"materialized_sha256": "f7d7656c56b4305c0621f0a3e78d12804732939f846e3ae1d2a7807c20eb5326", "raw_sha256": "f7d7656c56b4305c0621f0a3e78d12804732939f846e3ae1d2a7807c20eb5326"}, "VAR:PMID:23935835:A2_human_pilot_22h_dz_325uM": {"materialized_sha256": "abb9c560d49ce2a73f0f129ff1eed41c882abed5e2caae0e8bca13f22f7b3eda", "raw_sha256": "abb9c560d49ce2a73f0f129ff1eed41c882abed5e2caae0e8bca13f22f7b3eda"}, "VAR:PMID:23935835:A3_human_pilot_vehicle_ctrl": {"materialized_sha256": "8bf6c2505eb85f3b2b0b2cf0cfbb20b22817d28ed04d255425f7ba82ba34a5ab", "raw_sha256": "8bf6c2505eb85f3b2b0b2cf0cfbb20b22817d28ed04d255425f7ba82ba34a5ab"}, "VAR:PMID:23935835:A4_human_48h_dz_325uM_xenograft": {"materialized_sha256": "11543b292527145bc56471ea8ba4042a4badf62898917c37162a86638c191e05", "raw_sha256": "11543b292527145bc56471ea8ba4042a4badf62898917c37162a86638c191e05"}, "VAR:PMID:23935835:A5_human_48h_naoh_ctrl_xenograft": {"materialized_sha256": "e93741ad7da9037fda720adca538deae46aec13e49dc9cbc31242d968dee3319", "raw_sha256": "e93741ad7da9037fda720adca538deae46aec13e49dc9cbc31242d968dee3319"}, "VAR:PMID:30449685:A1_human_adult_islets_ntpdase3": {"materialized_sha256": "8ddf3f8d4e674c85d9762ca69a01f3fde555e2dc0b616fd028ff80cda5f3961b", "raw_sha256": "8ddf3f8d4e674c85d9762ca69a01f3fde555e2dc0b616fd028ff80cda5f3961b"}, "VAR:PMID:30449685:A2_human_islets_mouse_imaging": {"materialized_sha256": "f940eca4503947bfa7ce639aa1d82d84831412daca77aeb505117576e40cfd77", "raw_sha256": "f940eca4503947bfa7ce639aa1d82d84831412daca77aeb505117576e40cfd77"}, "VAR:PMID:32433410:A0_nhp_pancreas_uw_ctrl_8h": {"materialized_sha256": "3c32401aa7405caa6c864035f2dfa3336a460ac118d80c19631ff03aec64aed7", "raw_sha256": "3c32401aa7405caa6c864035f2dfa3336a460ac118d80c19631ff03aec64aed7"}, "VAR:PMID:32433410:A1_nhp_pancreas_uw_150uM_dz_8h": {"materialized_sha256": "f053c48cf6d459bdd7e7f5b0a1f15e52ef1d418f571e0b9be8d2de621f1d101a", "raw_sha256": "f053c48cf6d459bdd7e7f5b0a1f15e52ef1d418f571e0b9be8d2de621f1d101a"}, "VAR:PMID:32433410:A2_diabetic_mouse_dz_nhp_graft": {"materialized_sha256": "fb53596ef9048296d90ad1047f857efd59c7b44e6b99a19e25299f5471f35f8c", "raw_sha256": "fb53596ef9048296d90ad1047f857efd59c7b44e6b99a19e25299f5471f35f8c"}, "VAR:PMID:32433410:A3_diabetic_mouse_uw_ctrl_graft": {"materialized_sha256": "83154b534a5df0947dca4d45ef17c0a8c5ae7d92390ae377830a685978952bf5", "raw_sha256": "83154b534a5df0947dca4d45ef17c0a8c5ae7d92390ae377830a685978952bf5"}, "VAR:PMID:33722583:A0_celiac_placebo_iv": {"materialized_sha256": "f11c7e8f592d77b1bffa2c3d56cb336003805aa09aba0fcae7a9afe93d149d74", "raw_sha256": "f11c7e8f592d77b1bffa2c3d56cb336003805aa09aba0fcae7a9afe93d149d74"}, "VAR:PMID:33722583:A1_celiac_tak101_iv": {"materialized_sha256": "3e3c1e2dd01bf585dd485e712b9b7ae3f7b4e0cee2c0e7e481134be9c1076d20", "raw_sha256": "3e3c1e2dd01bf585dd485e712b9b7ae3f7b4e0cee2c0e7e481134be9c1076d20"}, "VAR:PMID:34033222:A0_tpiat_placebo_7d": {"materialized_sha256": "d5fc9530050e5eb8f97a02462fc00545cbe873a23d5da4fc3663afd316566ca1", "raw_sha256": "d5fc9530050e5eb8f97a02462fc00545cbe873a23d5da4fc3663afd316566ca1"}, "VAR:PMID:34033222:A1_tpiat_reparixin_7d": {"materialized_sha256": "56e39764a9538d1d26137823b30508fbb4a3f0472b879daa1c705f9990578cfd", "raw_sha256": "56e39764a9538d1d26137823b30508fbb4a3f0472b879daa1c705f9990578cfd"}, "VAR:PMID:35046043:A0_cvb3_cd55_nonbinding_isolates": {"materialized_sha256": "60470cf5d8bb2f58bb51c5b963aa775f4ec8801010ea3eeb565720ddde9b0c20", "raw_sha256": "60470cf5d8bb2f58bb51c5b963aa775f4ec8801010ea3eeb565720ddde9b0c20"}, "VAR:PMID:35046043:A1_cvb3_cd55_binding_isolates": {"materialized_sha256": "fba29413bcc9f66c741d88799cad45d8efc7fc94853c25f5d1bb5c87c4b2d924", "raw_sha256": "fba29413bcc9f66c741d88799cad45d8efc7fc94853c25f5d1bb5c87c4b2d924"}, "VAR:PMID:35725270:A0_nod_single_antigen_cnp": {"materialized_sha256": "25f56b82e8d3b47fa025dd6ba3cde1f89942303532ab8f2e08a1bae1adc7c08d", "raw_sha256": "25f56b82e8d3b47fa025dd6ba3cde1f89942303532ab8f2e08a1bae1adc7c08d"}, "VAR:PMID:35725270:A1_nod_cnp_t1d_3protein": {"materialized_sha256": "cbb093f58c36135215dd3153c82316eebe03a01f8c8a2dc500700e4d58af03a7", "raw_sha256": "cbb093f58c36135215dd3153c82316eebe03a01f8c8a2dc500700e4d58af03a7"}, "VAR:PMID:36560629:A0_e6_cd55_pose_comparator": {"materialized_sha256": "5e57b1c1a242bed3867685529bfd42c179b34f0442f34d4a7eed59071c82bfa3", "raw_sha256": "5e57b1c1a242bed3867685529bfd42c179b34f0442f34d4a7eed59071c82bfa3"}, "VAR:PMID:36560629:A1_e11_cd55_scr1_4": {"materialized_sha256": "7edc400b6398fe8a615ef71e981017fd3b113d7201a586cc84df62ab2c16f44a", "raw_sha256": "7edc400b6398fe8a615ef71e981017fd3b113d7201a586cc84df62ab2c16f44a"}, "VAR:PMID:37106062:A1_human_gastric_gins_in_vitro": {"materialized_sha256": "96dcf1b9f114cf4dec8638deb2cae467b09557f01291196131d6b96aa13eccaf", "raw_sha256": "96dcf1b9f114cf4dec8638deb2cae467b09557f01291196131d6b96aa13eccaf"}, "VAR:PMID:37106062:A2_gins_diabetic_mouse_xenograft": {"materialized_sha256": "029bd6d285597a81245147a00a2d9fd1e2d6355898b1dcb0c56f2c2a81f73840", "raw_sha256": "029bd6d285597a81245147a00a2d9fd1e2d6355898b1dcb0c56f2c2a81f73840"}, "VAR:PMID:37306457:A0_mouse_lip_c3_cd11b_dko": {"materialized_sha256": "ac4fe0a0bc41554eb0b91df7a9771e47680aab469572b45ae85f10053e0e9f37", "raw_sha256": "ac4fe0a0bc41554eb0b91df7a9771e47680aab469572b45ae85f10053e0e9f37"}, "VAR:PMID:37306457:A1_mouse_lip_minifh_or_fh19_20": {"materialized_sha256": "3092f61f38406182c510f59ff028d6b25e221c5320535939979a3792f888fcd1", "raw_sha256": "3092f61f38406182c510f59ff028d6b25e221c5320535939979a3792f888fcd1"}, "VAR:PMID:37679570:A1_nhp_pgal_siv_vax": {"materialized_sha256": "9269a8254406dabb07a835b3e185ac44684f364f3947a998e5e2d4d79f84d98b", "raw_sha256": "9269a8254406dabb07a835b3e185ac44684f364f3947a998e5e2d4d79f84d98b"}, "VAR:PMID:37679570:A2_mouse_eae_pgal": {"materialized_sha256": "a08297bfa19c9ab5963968a07b1126684a8f24124492f2b84a8d1bd0b3f6a8db", "raw_sha256": "a08297bfa19c9ab5963968a07b1126684a8f24124492f2b84a8d1bd0b3f6a8db"}, "VAR:PMID:38135691:A1_donq52_gluten_phla_in_vitro": {"materialized_sha256": "73acb4075d031eb866e4db0b13ab6ff0632f0b943825d09ff17095ad38d84baf", "raw_sha256": "73acb4075d031eb866e4db0b13ab6ff0632f0b943825d09ff17095ad38d84baf"}, "VAR:PMID:38135691:A2_dq25_tg_mouse_donq52_sc": {"materialized_sha256": "97dc671068b1385511290d9b4753042488c5bf983c54041faaf175f15e384b6f", "raw_sha256": "97dc671068b1385511290d9b4753042488c5bf983c54041faaf175f15e384b6f"}, "VAR:PMID:38768856:A0_celiac_pbmc_spvl3_ctrl": {"materialized_sha256": "7b52c7133ef92b805debd0908764522d118ccb3db8fa404f08bd17d6601f1bed", "raw_sha256": "7b52c7133ef92b805debd0908764522d118ccb3db8fa404f08bd17d6601f1bed"}, "VAR:PMID:38768856:A1_celiac_pbmc_donq52": {"materialized_sha256": "e47ba69a517b381d4b5f6450c227f547728d461732fd71f140082b0f78da88b5", "raw_sha256": "e47ba69a517b381d4b5f6450c227f547728d461732fd71f140082b0f78da88b5"}, "VAR:PMID:38848367:A0_oxidative_islets_plasma_thrombin": {"materialized_sha256": "85c6e011e1b63386eb63cae888df042432e440295e55d0a8f8628a8b5afcd0e9", "raw_sha256": "85c6e011e1b63386eb63cae888df042432e440295e55d0a8f8628a8b5afcd0e9"}, "VAR:PMID:38848367:A1_nhp_omentum_ppcn_autograft": {"materialized_sha256": "b78b535202b119a177e0dd2d888b5cb07f32452fe60a02cd82823bc287ca2e8e", "raw_sha256": "b78b535202b119a177e0dd2d888b5cb07f32452fe60a02cd82823bc287ca2e8e"}, "VAR:PMID:38848367:A2_nhp_omentum_ppcn_scaffold_only": {"materialized_sha256": "df3ca53de5d3074e3578c559fe2b6be57221c88a2fd84b10ceb04a2f12d37036", "raw_sha256": "df3ca53de5d3074e3578c559fe2b6be57221c88a2fd84b10ceb04a2f12d37036"}, "VAR:PMID:38848367:A3_oxidative_islets_ppcn": {"materialized_sha256": "2d1c859baacc6e31afa25e60fa80b7b79b77fe51eaa5defe21e2588bf504a56f", "raw_sha256": "2d1c859baacc6e31afa25e60fa80b7b79b77fe51eaa5defe21e2588bf504a56f"}, "VAR:PMID:39647511:A1_nhp_csl040_iv_500mgkg": {"materialized_sha256": "7a0da171a9e3722d2af1529a11cd9eaebf94815f90c0812ca59ea837d5ac1fa5", "raw_sha256": "7a0da171a9e3722d2af1529a11cd9eaebf94815f90c0812ca59ea837d5ac1fa5"}, "VAR:PMID:39647511:A2_rat_csl040_iv_500mgkg": {"materialized_sha256": "67610edec7431e9ff4e03002d925e48f94e4650c034a8691034e06bbbd05f7d5", "raw_sha256": "67610edec7431e9ff4e03002d925e48f94e4650c034a8691034e06bbbd05f7d5"}, "VAR:PMID:39647511:A3_human_in_vitro_cra": {"materialized_sha256": "ba9967508b50e3a427188ce71d04ec2bd6f1d8fabd23d9c78cd117a65ac3ac19", "raw_sha256": "ba9967508b50e3a427188ce71d04ec2bd6f1d8fabd23d9c78cd117a65ac3ac19"}, "VAR:PMID:40066448:A0_mouse_cns_blimp1_il10_ko": {"materialized_sha256": "975d2d54b28df0c1fb86c1e61bc224c19438b0eed8de133cb9f55431b1743ba2", "raw_sha256": "975d2d54b28df0c1fb86c1e61bc224c19438b0eed8de133cb9f55431b1743ba2"}, "VAR:PMID:40066448:A1_mouse_cns_pmhcii_np_withdrawal": {"materialized_sha256": "5b9c144a76b5d66eb9bc76aedb47da9101aab312deae4e5d991aab34bc6aadeb", "raw_sha256": "5b9c144a76b5d66eb9bc76aedb47da9101aab312deae4e5d991aab34bc6aadeb"}, "VAR:PMID:41118637:A0_nod_wt_ctrl": {"materialized_sha256": "78ec8e76b7ed942fc82e68f91769b3d944f5752920727fb42e579c356f718166", "raw_sha256": "78ec8e76b7ed942fc82e68f91769b3d944f5752920727fb42e579c356f718166"}, "VAR:PMID:41118637:A1_human_cpep_l_to_i_catd": {"materialized_sha256": "217071acd2819c8009acd4ee9667fa31b2e4fcd70003d238dd4db1b53016c094", "raw_sha256": "217071acd2819c8009acd4ee9667fa31b2e4fcd70003d238dd4db1b53016c094"}, "VAR:PMID:41118637:A2_nod_ins2_i_i_ki": {"materialized_sha256": "be536993e18dbc360d78a5001ba88973cb8f584dee50a42f4ef8578f540f4afd", "raw_sha256": "be536993e18dbc360d78a5001ba88973cb8f584dee50a42f4ef8578f540f4afd"}, "VAR:PMID:8384206:A0_thbd_wt_and_other_loop_mutants": {"materialized_sha256": "fc1d70f1efd9e3566acacc20b4733e3bbbebb61c191706a9be4159a172b38eea", "raw_sha256": "fc1d70f1efd9e3566acacc20b4733e3bbbebb61c191706a9be4159a172b38eea"}, "VAR:PMID:8384206:A1_thbd_met388leu_kinetics": {"materialized_sha256": "97cf59edb3d6d23f6be88b7b3addc5b1c09e9c8535b0348aa1308ccf82bbdc5b", "raw_sha256": "97cf59edb3d6d23f6be88b7b3addc5b1c09e9c8535b0348aa1308ccf82bbdc5b"}};
const WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS = {"PMID:1334978:O1": "50258124a15586f79e1aad13f17b0cdeb018057669b74b8825a3227d4542dadc", "PMID:17130499:O1": "8d7897b49299710834d5c4c71c1ec4db5f7763f0d9f4c0e009ba1855c19a368c", "PMID:17503968:O1": "d903c886f1f388e5ca5d03a413a7f021b0bec257ef27a7e45cb4ed2f774fb4a9", "PMID:17503968:O2": "28b506bef183a1de3037b09bb23536ca9c4b857a37b78160c8e16bb2c4468db6", "PMID:17503968:O3": "b112d29e02e4864044316f121f28bc754a07b86ddf78a386d42bf98fcc07479a", "PMID:21912932:O1": "bd90353ba8f242efebfb694081ab7c7c16c8b8057768b9b5181637587b5444e9", "PMID:22315720:O1": "b3e808d870cd8dc2e2fcd8ad3de53a83ea3b1ea2c9d58e6494e39c75e3f2c2fc", "PMID:23572523:O1": "115fa79e0db8ce9ce423bb5bf949e7096fd4266410191697021761b917ecb0a1", "PMID:23572523:O2": "7944f79f5e3d2d9a9c5ffa0ac2bd3d66d1a18a200fdc73c1d4d0b410b4351907", "PMID:23616575:O1": "46fa3d3d2e7d4c36e5e539d46075fb5b3ca05bdfea6567def87b0e438c6db4f6", "PMID:23616575:O2": "245e2eca149b0cf7c9fac3e7e0fab2250b96be10fdc4edbb81163acc21d8b1ce", "PMID:23935835:O1": "3053b67397bc47bbe1e05402c13e3f3d594deb483badbf8173c9aba767d8f796", "PMID:23935835:O2": "616b3c769624cfe2a759de35bca058e420d026b5b9796a5e9c670f17186f9d60", "PMID:23935835:O3": "248e52bce9c45278edf43ce633295d2f4f33c6ecd769e4ebead9dcb09991b73a", "PMID:23935835:O4": "e46cbc853ef6be48df212412448806d6560c2bc6accde78c1df9846c6309114c", "PMID:30449685:O1": "f19fa437d88f4b624a117bc9bc61c0312e8b07bed5fd5907f1855c546e0ae0c4", "PMID:30449685:O2": "e0f962557e974a95a1e930d6512c1f1c180f7b2f054b7ba01e3a3ec76ef9cbd5", "PMID:32433410:O1": "3e2e22387535dccf9cfd04c14fc7e772b933b966e502e6fdaac082cc80dba3c5", "PMID:32433410:O2": "7b1c52e138446987d60e85c1b97681a76e5c1f72a8dbc53bbd8316b731d9a02c", "PMID:33722583:O1": "9447e1c1282559ea75b8f7226160ef42a9e85655a12133cf92dec83d7b09cee2", "PMID:33722583:O2": "ca0450fddf7eb36e98718bdc3301f63866b4a989df46a926e1f62412aec50afe", "PMID:33722583:O3": "60f4c0b3a9627f159504e92959a3a3f6e227ebf31b44033af39ac556717a0ede", "PMID:34033222:O1": "6183496d289f9703b6f9df65986f861122b655eb2eb07509659b4682953b9de8", "PMID:34033222:O2": "7bf098f8a8e09bc92417d490b99637cdad34104c469842002bef18bc11d34c6f", "PMID:35046043:O1": "d3cbfa6cacbb4a6fe19b704280044105bd6f5358f8f1e4b3ea5cea478512c9da", "PMID:35725270:O1": "c9052c6cf3e1f329fe9313c388aab7e3bf3b3af62d47f9686f82a34af1a57233", "PMID:36560629:O1": "419775f153bb06a412dad66664e301af77c22195d71c7b427ac0246d94cfd478", "PMID:37106062:O1": "91e430c714e2a86d56d0bb1f3c0f4336fffa8af9e8e46c958d8e8ea52d00097f", "PMID:37106062:O2": "691eefac1b799179da10575992f9b2241fc1641b324b643f4145ec8fca178f82", "PMID:37306457:O1": "38468a1bf5450da2b07b3969adf5d3a0b1cd0da405824ed83567a5460b222bb2", "PMID:37679570:O1": "401f5d1a840892ea1652cf738f25f2ec30118d457e6e8e020eb5e46b73660dfd", "PMID:37679570:O2": "656632d68f9aaeda11aecced771c80ca6356c4a10fd34e81f8c60777e6262749", "PMID:38135691:O1": "e91606bfaf839c53a3a9f240a49055e574b33cc50b8ba57bf2f07da0b440bad7", "PMID:38135691:O2": "f5f5f75b065bac96fa5f2c4fc8c6c2e0a8a90ca9582b3563930a3b8eb9ef0c9d", "PMID:38768856:O1": "ff98ac86a9b8d7da7de13bd4fddc85eac09367a64d907e97e80daf1c210eca76", "PMID:38848367:O1": "984524b01b61d921eacc924d5e05003bd6c5330eb32815f1a929127052b9c408", "PMID:38848367:O2": "301f1a9effcfda7b40a41e1f3bf7c12f5e9fa4de237a4acf8e3dcc13b84078f2", "PMID:38848367:O3": "8a80f8e6e1344f3314a20e7909b4256b159554c22d93a9cab1a9971171997415", "PMID:38848367:O4": "007d5c29bcde85baf31016e3b1c140a11b3aba8fe0852cc363300374c3197ceb", "PMID:39647511:O1": "2c27acdeb12e6c64b0e600f7524e14208bb651004b73899999fb55ed0d24a2f6", "PMID:39647511:O2": "9f19df651c6835bee6febf71a9f13a87f40d92e8b031357a130c55d38d905540", "PMID:39647511:O3": "e82657d242917d05b60df0589ff6c25bc1f4c87d80ab14bfd7470b5176ed08be", "PMID:40066448:O1": "b166cae46ab0b32dc23ba413742badb564bc21de8e0289b11a0708b164dd2ab4", "PMID:41118637:O1": "387349620a0fd29e55b6b8ebcaf43844e397cf64f82afc9fc4bf7c68a75545db", "PMID:41118637:O2": "0623840c8ebda6cad2060f393183b4e88333e7a6a17ba3f65ea1b2e7274ac0dc", "PMID:8384206:O1": "b5a90581225ca1a62fd400b4af5dbb3d6a15ff2b07052ca97a37a5a65b67dd42"};
const WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS = {"PMID:1334978:L1": {"materialized_sha256": "ba77d6f37e4a05cee55b9f2dd59522a20fe1fb5a99d7d31f2c50aaaa6daa1bbc", "raw_sha256": "ba77d6f37e4a05cee55b9f2dd59522a20fe1fb5a99d7d31f2c50aaaa6daa1bbc"}, "PMID:17130499:L1": {"materialized_sha256": "6d820248e8c32be2de16d7312bd27505a3de39b6a6606a77b6245ffbbc3000ab", "raw_sha256": "779a421ad8cf4d8d4173552f79ff961ab8fef18e9e7b74a7633630d811d66adf"}, "PMID:17503968:L1": {"materialized_sha256": "71b5a6af2719204956f130472537140869ba06f46429200ddd576718f4582b51", "raw_sha256": "8016c349b967307cad81ae4549c996433d8e58b1c5ac232fc581ac1c4ffbf857"}, "PMID:17503968:L2": {"materialized_sha256": "cb2fbae0d28c550cfcedf79953fba5cb20e15d795d2340ac6e46329ab5c85e8a", "raw_sha256": "91d4dbf1ed20da61b7ae95c3fa9fc801c4c51f517926bbf2fb7edc62a8fdb1a7"}, "PMID:21912932:L1": {"materialized_sha256": "f784160dfa3973e767d86aaa62d9c7f31bc1bd65b4b6d4ff93367b199c6c22e7", "raw_sha256": "f784160dfa3973e767d86aaa62d9c7f31bc1bd65b4b6d4ff93367b199c6c22e7"}, "PMID:22315720:L1": {"materialized_sha256": "60c8c96cfe3aec7a77a76b0548e139eb3a87cbe282113082b2e1fdde7a41b086", "raw_sha256": "60c8c96cfe3aec7a77a76b0548e139eb3a87cbe282113082b2e1fdde7a41b086"}, "PMID:23572523:L1": {"materialized_sha256": "b0a41c25703bc1b76cb9c76ac4a582e005c929f9f1929cb21ff69ca94dc69328", "raw_sha256": "7a99c46ba28bf621d3164bb7d1fded582ac822d84c479aa538d73361c0123fc0"}, "PMID:23616575:L1": {"materialized_sha256": "e931c6d0bd386f6f61e75da432e41bd52c2c496591b14143edd5a437539d15ee", "raw_sha256": "e931c6d0bd386f6f61e75da432e41bd52c2c496591b14143edd5a437539d15ee"}, "PMID:23935835:L1": {"materialized_sha256": "adbcdaef4fff2a8fd900d3c833a351a7fa6f359199ee3584f8853277112e4aee", "raw_sha256": "412d7cc788e66ad3f9d69bec4b971977b109b67b2aa07baee4168171790f87a6"}, "PMID:23935835:L2": {"materialized_sha256": "865a20ad23cdac5fc5e3e63c5d8b063130f822647d030ff73503f8b4663972bd", "raw_sha256": "1ba0a2a6dab5f9119b92290da249795d6f0bc55d6edfc343a639bc5e0ea1100b"}, "PMID:23935835:L3": {"materialized_sha256": "082261bdd48106bdaf8b05ab38329636c5dd9841282d6d9def919f1be0aa2888", "raw_sha256": "86b4e4d3767ccdc339665904ff68b3680c76c0ba2c07e14fddec2557ab73c576"}, "PMID:30449685:L1": {"materialized_sha256": "efeb6e6182278053485d5cde341839a166dd6e3fc6f2ff91abeaa2a5406517d2", "raw_sha256": "b3810d3666fff295357ed7f19ccbd9d47614360425b2840792fb5b5e02e618f4"}, "PMID:30449685:L2": {"materialized_sha256": "5dcf9e33ead3eef4ca9e9a8c62e7d86321f7e874bd757d16d91e63dbaabacc28", "raw_sha256": "d33298e470b1b913c5d989bca91d09c43b82fbe913e131d637473f4f72df27be"}, "PMID:32433410:L1": {"materialized_sha256": "43dad4fab3d945c692df887a014ec596ef5ecb85b66e60c98b2f65e1fdfebcf1", "raw_sha256": "d78d4dccfb1cdf897aa8d930685821c577fef1cf0f8abd723b2dce0a0516d06b"}, "PMID:32433410:L2": {"materialized_sha256": "26ff2ebb89c67698939b96671b890d57520b253446d31bab836d33188e60e4b3", "raw_sha256": "f32ea72ffbf2a94192c683b8fe8db972ad9242b3536c1c7397dcb13c4a69a5db"}, "PMID:33722583:L1": {"materialized_sha256": "53b3bd13d72e58b145b59dc9525a4a4bb5bfaebeddad37be0ca8a90d96b0b630", "raw_sha256": "8bbfc245edfe1cf6b84a142c0fd2e2a6b1a7c19cb1ce90f9c86272deeb0f7b25"}, "PMID:34033222:L1": {"materialized_sha256": "0f5a17eba40844fd9414258b62d582538c63ea74f83147b29393e759ac67ca59", "raw_sha256": "0f5a17eba40844fd9414258b62d582538c63ea74f83147b29393e759ac67ca59"}, "PMID:35046043:L1": {"materialized_sha256": "00c821b7fa5943149930a6d0c7e8a5a972cd235308b9500178c63207bd6365a7", "raw_sha256": "d06dc3ec9674271f0fbba3a312b7e506263429efae2ed8cf80ab51ff85b95d4f"}, "PMID:35725270:L1": {"materialized_sha256": "54434bd52ca0c2e3269f67c6fa9ff615be4cf42eb2a9deb5ecf889a001a25a38", "raw_sha256": "86d6af540f2f89dd0c62ac407aadae599d32e6ddaf9f16f75eff495c66e4b09b"}, "PMID:36560629:L1": {"materialized_sha256": "4269671d03a3fe6e83873f1545bf112008f84d9c05c38b6c7bdd97fe7838fdde", "raw_sha256": "15596dfe8cf862ad01244ac8bad32e6971255db4e10fc5fbc2bae249968aa3f6"}, "PMID:37106062:L1": {"materialized_sha256": "145f3d4d677c30a68d6ae9e200372fb43d301c61ca476ff035ba3674d55a74d2", "raw_sha256": "145f3d4d677c30a68d6ae9e200372fb43d301c61ca476ff035ba3674d55a74d2"}, "PMID:37306457:L1": {"materialized_sha256": "bc5dfd9228074c74fc7cffa362697039a20bf8ac064f2e0449a353b3facfa73d", "raw_sha256": "c8997755f4cc1f0766e6d5ce3b93d53226ae234bf62c24d9b38a3e76427dc176"}, "PMID:37679570:L1": {"materialized_sha256": "282cca550f14c1763059835a36140af73129bf27ef47d266ceb446d4becf3917", "raw_sha256": "a89335d1df01f46aa28eb6789b1d77fea7a29b0de18422ce5800ae25ff9f3b4b"}, "PMID:38135691:L1": {"materialized_sha256": "a28d22fc0bf38ee8b95c8368afcab2ea2526b650d45dd089abfc7541a5660d67", "raw_sha256": "77c6b3d37b026d503ab7b9869d89b647fc38104ea771c05793511245cf603aa0"}, "PMID:38768856:L1": {"materialized_sha256": "9c99bc55d156c5767421210d8f5ea3ad2fb0172ffc79c62f8b8449d26990b66b", "raw_sha256": "e68834f53ab8fbf14b909eed56cc7e814a871c34bd6b6efbb955bcfce9820f71"}, "PMID:38848367:L1": {"materialized_sha256": "fd8694fa06853a72c1be59d9a6cdfebc5ff631de781b61c471922b143e1ba33b", "raw_sha256": "e3ab0170c3a2fd77eb53ab43eabee48b01fd561b6913629ec5995b441d8f6bc2"}, "PMID:38848367:L2": {"materialized_sha256": "008c69f2505b58caed948141e40200d5ee96f0669010fdb342cf90a8e083969d", "raw_sha256": "11f8ad3d44d3f8d53c1901a18b8895dd0865553ab90156ee945505e93b0ecdff"}, "PMID:38848367:L3": {"materialized_sha256": "0788b3f52156e62b1449d5fa06c78fab1d9c4ae3143a46367af58cef107c60f7", "raw_sha256": "efd580c8d5abe05e61595f3b1e7ff370f4a69a1492d7c4aca31605026a2f9e0f"}, "PMID:39647511:L1": {"materialized_sha256": "c8d1948ebc063ca1ebea8621fd5d001ea91ab57278f7c2238c0a4e2141a00697", "raw_sha256": "f926a6ab75ec2584dabd4e2710ba6c95a67fea0ac0557ac5138b8fbcdcb9523a"}, "PMID:40066448:L1": {"materialized_sha256": "8c2ae4f12c5b2350d79af2542a6b8fb74dd91beafde8dd0c257d7f2ea9fa440d", "raw_sha256": "bb2f7a96c9c446c844bcfdc0c891b5155e9a9056ee4969b89e936bb3d9a5fe17"}, "PMID:41118637:L1": {"materialized_sha256": "518f092d3544a7e2fa518d4d2e625f1242edec63f3f5a0fe82dc3a75509524ee", "raw_sha256": "b418227f0dd48b65c27807d0a9e60603313bb55f6e4c5bc706eb7ea458ecdc75"}, "PMID:8384206:L1": {"materialized_sha256": "ec0d04afd80e71cf2771363126bcc8e5bf7db8b770a01ceb5d90d975a71df315", "raw_sha256": "ec0d04afd80e71cf2771363126bcc8e5bf7db8b770a01ceb5d90d975a71df315"}};
function canonicalJsonWave6(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(canonicalJsonWave6).join(',') + ']';
  const keys = Object.keys(val).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJsonWave6(val[k])).join(',') + '}';
}
function studyPmidWave6(st) {
  if (!st || typeof st !== 'object') return '';
  const direct = String(st.pmid ?? '').trim();
  if (direct) return direct;
  if (String(st.id_type ?? '').trim().toUpperCase() === 'PMID') return String(st.id_value ?? '').trim();
  return '';
}
function verifyWave6SemanticClaimIntegrity(cegObj) {
  if (!cegObj || typeof cegObj !== 'object') throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid CEG root');
  const stMap = cegObj.studies;
  const armMap = cegObj.arms;
  const outMap = cegObj.outcomes;
  const edgeArr = cegObj.edges;
  if (!stMap || typeof stMap !== 'object' || Array.isArray(stMap)) throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid studies map');
  if (!armMap || typeof armMap !== 'object' || Array.isArray(armMap)) throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid arms map');
  if (!outMap || typeof outMap !== 'object' || Array.isArray(outMap)) throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid outcomes map');
  if (!Array.isArray(edgeArr)) throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid edges array');
  let hasWave6 = false;
  const seenAllStudyIds = new Set();
  const seenAllPmids = new Set();
  for (const [mk, s] of Object.entries(stMap)) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: non-object study at key ${mk}`);
    const embQid = s.queue_id;
    if (typeof embQid !== 'string' || !embQid.trim() || embQid !== mk) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: study map key ${mk} disagrees with embedded queue_id ${String(embQid)}`);
    }
    if (s.study_id !== undefined && s.study_id !== null && s.study_id !== mk) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: study map key ${mk} disagrees with embedded study_id ${String(s.study_id)}`);
    }
    if (seenAllStudyIds.has(embQid)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate study queue_id ${embQid}`);
    seenAllStudyIds.add(embQid);
    const pm = studyPmidWave6(s);
    if (pm) {
      if (seenAllPmids.has(pm)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate study PMID ${pm}`);
      seenAllPmids.add(pm);
    }
    if (WAVE6_PINNED_QIDS.has(mk) || WAVE6_PINNED_QIDS.has(embQid) || WAVE6_PINNED_PMIDS.has(pm)) hasWave6 = true;
  }
  const seenAllArmIds = new Set();
  for (const [mk, a] of Object.entries(armMap)) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: non-object arm at key ${mk}`);
    const embVid = a.variable_id;
    if (typeof embVid !== 'string' || !embVid.trim() || embVid !== mk) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: arm map key ${mk} disagrees with embedded variable_id ${String(embVid)}`);
    }
    if (seenAllArmIds.has(embVid)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate arm variable_id ${embVid}`);
    seenAllArmIds.add(embVid);
    if (Object.prototype.hasOwnProperty.call(WAVE6_PINNED_ARM_SEMANTIC_DIGESTS, mk) || WAVE6_PINNED_QIDS.has(a.queue_id)) hasWave6 = true;
  }
  const seenAllOutcomeIds = new Set();
  for (const [mk, o] of Object.entries(outMap)) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: non-object outcome at key ${mk}`);
    const embOid = o.outcome_node_id;
    const expectedKey = `${String(o.queue_id ?? '')}:${String(o.outcome_id ?? '')}`;
    if (typeof embOid !== 'string' || !embOid.trim() || embOid !== mk || expectedKey !== mk) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: outcome map key ${mk} disagrees with embedded outcome_node_id=${String(embOid)} / ${expectedKey}`);
    }
    if (seenAllOutcomeIds.has(embOid)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate outcome_node_id ${embOid}`);
    seenAllOutcomeIds.add(embOid);
    if (Object.prototype.hasOwnProperty.call(WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS, mk) || WAVE6_PINNED_QIDS.has(o.queue_id)) hasWave6 = true;
  }
  const seenAllEdgeIds = new Set();
  for (const e of edgeArr) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: non-object edge entry');
    const eid = e.edge_id;
    if (typeof eid !== 'string' || !eid.trim()) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: invalid edge_id ${String(eid)}`);
    if (seenAllEdgeIds.has(eid)) throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate edge_id ${eid} rejected`);
    seenAllEdgeIds.add(eid);
    if (Object.prototype.hasOwnProperty.call(WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS, eid) || WAVE6_PINNED_QIDS.has(e.queue_id)) hasWave6 = true;
  }
  if (!hasWave6) return { hasWave6: false, verified: false, phase: null, publicationGranted: false, approvedCertEdgeIds: new Set() };
  // Audit R8-01: Verify phase-specific governed approval receipt identity, authority, phase, and pinned digest!
  const rec = cegObj.wave6_certification_approval_receipt;
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
    throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: missing required wave6_certification_approval_receipt');
  }
  const recId = rec.approval_receipt_id;
  if (typeof recId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{5,95}$/.test(recId)) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: invalid approval_receipt_id ${String(recId)}`);
  }
  if (rec.schema_version !== WAVE6_APPROVAL_SCHEMA_VERSION) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: unexpected schema_version ${String(rec.schema_version)}`);
  }
  if (rec.approval_authority_id !== WAVE6_APPROVAL_AUTHORITY_ID) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: untrusted approval_authority_id ${String(rec.approval_authority_id)}`);
  }
  if (rec.approved_certification_phase !== WAVE6_ACTIVE_CERTIFICATION_PHASE) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: receipt phase ${String(rec.approved_certification_phase)} mismatches connector active phase ${WAVE6_ACTIVE_CERTIFICATION_PHASE}`);
  }
  if (rec.expected_study_certification_status !== WAVE6_EXPECTED_STUDY_CERT_STATUS) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: expected_study_certification_status mismatch`);
  }
  const expPubGranted = WAVE6_ACTIVE_CERTIFICATION_PHASE === 'GOVERNED_FOLDED_IN_RELEASE';
  if (rec.publication_certification_granted !== expPubGranted) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: publication_certification_granted mismatch`);
  }
  if (canonicalJsonWave6(rec.approved_cert_eligible_edge_ids) !== canonicalJsonWave6(WAVE6_EXPECTED_APPROVED_CERT_EDGE_IDS)) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: approved_cert_eligible_edge_ids mismatch`);
  }
  const recBody = { ...rec };
  delete recBody.receipt_sha256;
  const recRecomp = sha256(Buffer.from(canonicalJsonWave6(recBody), 'utf8'));
  if (rec.receipt_sha256 !== recRecomp) {
    throw new Error('WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: approval receipt self-digest mismatch');
  }
  const pinnedRec = Object.prototype.hasOwnProperty.call(WAVE6_PINNED_APPROVAL_RECEIPTS, recId) ? WAVE6_PINNED_APPROVAL_RECEIPTS[recId] : null;
  if (!pinnedRec || canonicalJsonWave6(rec) !== canonicalJsonWave6(pinnedRec)) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: approval receipt ${recId} unpinned or tampered`);
  }
  // Exact full-graph cardinality + exact Wave-6 cardinality (25 studies, 61 arms, 46 outcomes, 32 edges)!
  if (seenAllStudyIds.size !== 1289 || seenAllArmIds.size !== 8023 || seenAllOutcomeIds.size !== 14458 || edgeArr.length !== 2632) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: unexpected Wave-6 merged CEG cardinality studies=${seenAllStudyIds.size} arms=${seenAllArmIds.size} outcomes=${seenAllOutcomeIds.size} edges=${edgeArr.length}`);
  }
  const seenStudies = new Set();
  const actualStudyDigests = {};
  const actualStudyPhases = {};
  for (const [qid, s] of Object.entries(stMap)) {
    const pm = studyPmidWave6(s);
    if (!WAVE6_PINNED_QIDS.has(qid) && !WAVE6_PINNED_PMIDS.has(pm)) continue;
    if (!Object.prototype.hasOwnProperty.call(WAVE6_PINNED_STUDY_SEMANTIC_DIGESTS, qid)) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: unexpected unpinned Wave-6 study ${qid}`);
    }
    if (s.dec124_certification_status !== WAVE6_EXPECTED_STUDY_CERT_STATUS) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: study ${qid} dec124_certification_status ${String(s.dec124_certification_status)} mismatches active phase status ${WAVE6_EXPECTED_STUDY_CERT_STATUS}`);
    }
    // Audit R8-01: Hash FULL study object INCLUDING dec124_certification_status and all phase fields!
    const gotSha = sha256(Buffer.from(canonicalJsonWave6(s), 'utf8'));
    const pair = WAVE6_PINNED_STUDY_SEMANTIC_DIGESTS[qid];
    if (gotSha !== pair.raw_sha256 && gotSha !== pair.materialized_sha256) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: study ${qid} full semantic/phase digest ${gotSha} mismatches pinned digests`);
    }
    actualStudyDigests[qid] = gotSha;
    actualStudyPhases[qid] = s.dec124_certification_status;
    seenStudies.add(qid);
  }
  if (seenStudies.size !== Object.keys(WAVE6_PINNED_STUDY_SEMANTIC_DIGESTS).length || seenStudies.size !== 25) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: verified ${seenStudies.size}/25 Wave-6 studies`);
  }
  const seenArms = new Set();
  const actualArmDigests = {};
  for (const [vid, a] of Object.entries(armMap)) {
    if (!WAVE6_PINNED_QIDS.has(a.queue_id) && !Object.prototype.hasOwnProperty.call(WAVE6_PINNED_ARM_SEMANTIC_DIGESTS, vid)) continue;
    if (!Object.prototype.hasOwnProperty.call(WAVE6_PINNED_ARM_SEMANTIC_DIGESTS, vid)) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: unexpected unpinned Wave-6 arm ${vid}`);
    }
    const gotSha = sha256(Buffer.from(canonicalJsonWave6(a), 'utf8'));
    const pair = WAVE6_PINNED_ARM_SEMANTIC_DIGESTS[vid];
    if (gotSha !== pair.raw_sha256 && gotSha !== pair.materialized_sha256) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: arm ${vid} semantic digest ${gotSha} mismatches pinned digests`);
    }
    actualArmDigests[vid] = gotSha;
    seenArms.add(vid);
  }
  if (seenArms.size !== Object.keys(WAVE6_PINNED_ARM_SEMANTIC_DIGESTS).length || seenArms.size !== 61) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: verified ${seenArms.size}/61 Wave-6 arms`);
  }
  const seenOuts = new Set();
  const actualOutDigests = {};
  for (const [oid, o] of Object.entries(outMap)) {
    if (!WAVE6_PINNED_QIDS.has(o.queue_id) && !Object.prototype.hasOwnProperty.call(WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS, oid)) continue;
    if (!Object.prototype.hasOwnProperty.call(WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS, oid)) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: unexpected unpinned Wave-6 outcome ${oid}`);
    }
    const body = { ...o };
    delete body.cited_by_edge_ids;
    const gotSha = sha256(Buffer.from(canonicalJsonWave6(body), 'utf8'));
    const expSha = WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS[oid];
    if (gotSha !== expSha) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: outcome ${oid} semantic digest ${gotSha} != pinned ${expSha}`);
    }
    actualOutDigests[oid] = gotSha;
    seenOuts.add(oid);
  }
  if (seenOuts.size !== Object.keys(WAVE6_PINNED_OUTCOME_SEMANTIC_DIGESTS).length || seenOuts.size !== 46) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: verified ${seenOuts.size}/46 Wave-6 outcomes`);
  }
  const seenEdges = new Set();
  const actualEdgeDigests = {};
  for (const e of edgeArr) {
    const eid = String(e.edge_id ?? '');
    if (!WAVE6_PINNED_QIDS.has(e.queue_id) && !Object.prototype.hasOwnProperty.call(WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS, eid)) continue;
    if (!Object.prototype.hasOwnProperty.call(WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS, eid)) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: unexpected unpinned Wave-6 edge ${eid}`);
    }
    if (seenEdges.has(eid)) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: duplicate Wave-6 edge ${eid}`);
    }
    const gotSha = sha256(Buffer.from(canonicalJsonWave6(e), 'utf8'));
    const pair = WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS[eid];
    if (gotSha !== pair.raw_sha256 && gotSha !== pair.materialized_sha256) {
      throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: edge ${eid} semantic/authority digest ${gotSha} mismatches pinned digests`);
    }
    actualEdgeDigests[eid] = gotSha;
    seenEdges.add(eid);
  }
  if (seenEdges.size !== Object.keys(WAVE6_PINNED_EDGE_SEMANTIC_DIGESTS).length || seenEdges.size !== 32) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH: verified ${seenEdges.size}/32 Wave-6 edges`);
  }
  const actualGraphDigest = sha256(Buffer.from(canonicalJsonWave6({
    study_digests: actualStudyDigests,
    arm_digests: actualArmDigests,
    outcome_digests: actualOutDigests,
    edge_digests: actualEdgeDigests,
    study_certification_statuses: actualStudyPhases,
  }), 'utf8'));
  if (actualGraphDigest !== rec.approved_wave6_graph_digest) {
    throw new Error(`WAVE6_SEMANTIC_CLAIM_INTEGRITY_MISMATCH / WAVE6_CERTIFICATION_APPROVAL_MISMATCH: actual Wave-6 graph digest ${actualGraphDigest} != approved_wave6_graph_digest ${String(rec.approved_wave6_graph_digest)}`);
  }
  return {
    hasWave6: true,
    verified: true,
    phase: rec.approved_certification_phase,
    receiptId: rec.approval_receipt_id,
    publicationGranted: Boolean(rec.publication_certification_granted),
    approvedCertEdgeIds: new Set(rec.approved_cert_eligible_edge_ids),
  };
}
const wave6ApprovalState = verifyWave6SemanticClaimIntegrity(ceg);
function loadLiterature() {
  const expanded = readJson(graphPath);
  if (expanded.core_scope?.sha256 !== release.source_ceg_sha256 ||
      verifiedManifest.artifacts[graphPath].sha256 !== release.source_expanded_ceg_sha256) {
    throw new Error('Website, core graph and expanded graph fingerprints do not agree.');
  }
  return buildLiterature(expanded, ceg, verifiedManifest.expanded_ceg, put);
}
const literature = loadLiterature();
// The supplement conveys observations only. All four source layers must agree.
const descriptive = (r) => r.evidence_use === 'descriptive_only';
const supplement = new Set(Object.values(ceg.studies).filter(descriptive).map((s) => s.queue_id));
for (const map of [ceg.studies, ceg.arms, ceg.outcomes, ceg.edges]) {
  for (const r of Object.values(map).filter(descriptive)) {
    if (r.ranking_eligible !== false || r.pooling_eligible !== false || r.primary_certification_eligible !== false) {
      throw new Error('Incomplete exclusion flags for a descriptive record');
    }
  }
}
if (supplement.size !== 30) throw new Error('Unexpected descriptive study count');
for (const [rows, expected] of [[Object.values(ceg.arms), 48], [Object.values(ceg.outcomes), 61], [ceg.edges, 30]]) {
  if (rows.filter(descriptive).length !== expected || rows.some((r) => supplement.has(r.queue_id) !== descriptive(r))) {
    throw new Error('Inconsistent descriptive scope across CEG layers');
  }
}
for (const e of ceg.edges.filter(descriptive)) {
  if (e.primary_certification_eligible !== false || e.cert_eligible !== false || e.relation !== 'scoping_qualification') {
    throw new Error('Descriptive observations cannot support a decision');
  }
}
function isWave6EdgeApprovalAuthorized(studyObj, edgeObj) {
  const sqid = String(studyObj?.queue_id ?? '');
  if (!WAVE6_PINNED_QIDS.has(sqid)) return true;
  return Boolean(
    wave6ApprovalState.verified
    && wave6ApprovalState.phase === 'GOVERNED_FOLDED_IN_RELEASE'
    && wave6ApprovalState.publicationGranted === true
    && studyObj.dec124_certification_status === 'WAVE6_ATOMIC_FOLDIN_CERTIFIED'
    && wave6ApprovalState.approvedCertEdgeIds.has(String(edgeObj?.edge_id ?? ''))
  );
}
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

const SIM_OUTCOME_RE = /\b(in silico|simulat(?:ed|ion)|finite[- ]element|computational model|ODE model|mathematical model|FEM|COMSOL|Cas-OFFinder|CRISTA|predicted off-target)\b/i;
// Case-sensitive Elevation CRISPR off-target tool guard (never match ordinary clinical prose like "glucose/mRNA elevation").
const ELEVATION_TOOL_RE = /\bElevation\b(?=.*(?:off[- ]?target|CRISPR|Cas-OFFinder|CRISTA|gRNA|sgRNA|score))|(?:off[- ]?target|CRISPR|Cas-OFFinder|CRISTA|gRNA|sgRNA)\b[^.;]*\bElevation\b/;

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
  if (String(o.source_pin?.source_type ?? '') === 'title_or_citation_metadata_only') return 'metadata_only';
  const simCtx = `${epClean} ${compClean}`;
  if (outcomeTier === 'T6_Biophysical_Model_or_Regulatory' && (SIM_OUTCOME_RE.test(simCtx) || ELEVATION_TOOL_RE.test(simCtx))) return 'modeled';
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
  if (descriptive(o)) {
    // Keep units, n, p and caveats together. Do not parse a free-text statistic.
    const fields = [o.endpoint_name, o.timepoint, o.quantitative_summary];
    if (!o.quantitative_summary || !o.endpoint_name || fields.some((v) => v != null && (typeof v !== 'string' || isRedacted(v)))) {
      throw new Error('Descriptive outcome missing public wording');
    }
    if (o.direction !== 'descriptive_or_neutral' || !o.comparison_role || !Array.isArray(o.source_arm_ids)
        || !o.source_arm_ids.length || o.source_arm_ids.some((id) => ceg.arms[id]?.queue_id !== o.queue_id)) {
      throw new Error('Missing or invalid descriptive arm context');
    }
    const text = ['Descriptive only', ...fields.filter(Boolean)].join(' — ');
    return { renderedOutcome: text + (o.requires_figure_digitization ? ' ' + FIGURE_WARNING : ''), summaryFallback: false };
  }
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
    const hasReportedP = Boolean(o.p_value_or_ci && !isStructuredStub(o.p_value_or_ci) && !UNASSIGNED_P_RE.test(String(o.p_value_or_ci)));
    const statTag =
      o.stat_type === 'qualitative_with_pvalue' && !hasReportedP
        ? 'qualitative (p-value not reported)'
        : (o.stat_type && o.stat_type !== 'unspecified' ? tidy(o.stat_type) : '');
    const labelParts = [topics[0] || gateTag || 'Recorded study outcome', statTag, pinSpan !== 'see source' ? pinSpan : ''].filter(Boolean);
    bits.push(`${labelParts.join(' · ')} (paper wording withheld; verify at source)`);
  }

  const numBits = [];
  if (o.intervention_value && !isStructuredStub(o.intervention_value)) numBits.push(`intervention: ${o.intervention_value}`);
  if (o.comparator_value && !isStructuredStub(o.comparator_value)) numBits.push(`comparator: ${o.comparator_value}`);
  if (o.p_value_or_ci && !isStructuredStub(o.p_value_or_ci)) numBits.push(`stat: ${o.p_value_or_ci}`);
  if (o.n_summary && !isStructuredStub(o.n_summary)) numBits.push(`n: ${o.n_summary}`);
  const summaryFallback = !numBits.length && Boolean(qsClean && qsClean !== epClean);
  if (numBits.length) bits.push(`[${numBits.join('; ')}]`);
  else if (summaryFallback) bits.push(qsClean);
  else if (compClean && !epClean) bits.push(`arms: ${compClean}`);

  if (o.requires_figure_digitization) bits.push(FIGURE_WARNING);
  return { renderedOutcome: tidy(bits.join(' — ')), summaryFallback };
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
const indexOutcomes = new Map();
const studyIndex = [];
const studyRecordsByKey = new Map();
const usedShardKeys = new Set();

// Per-gene tracking for graph/target-genes.json, measured graph/tradeoffs.json, and non-causal graph/cross-test-coverage.json
const targetGeneStudies = new Map(); // gene -> { studies: Map<canonKey, cite>, gates: Set<string> }
const tradeoffs = [];
const crossTestCoverage = [];
let missingPrimaryDigestCount = 0;
const distinctQuoteDigests = new Set();

function normalizeIdType(raw) {
  const up = String(raw ?? 'PMID').trim().toUpperCase();
  if (up === 'PMID') return 'PMID';
  if (up === 'DOI') return 'DOI';
  if (up === 'NCT') return 'NCT';
  if (up === 'URL') return 'URL';
  if (up.includes('SPL')) return 'SPL_SET_ID';
  if (up.includes('PATENT')) return 'PATENT';
  return up || 'CEG';
}

// Single authoritative effective-eligibility evaluator used uniformly across cross-test-coverage, findings, and study blueprint_links.
function evaluateEdgeCertEligibility(studyObj, edgeObj, recClass) {
  const sourceCegEligible = Boolean(edgeObj.primary_certification_eligible === true);
  const stagedHold = studyObj.dec124_certification_status === 'STAGED_TYPED_DELTA_PENDING_FULL_GRAPH_REBUILD';
  const wave6Authorized = isWave6EdgeApprovalAuthorized(studyObj, edgeObj);
  const reasons = [];
  if (descriptive(studyObj) || descriptive(edgeObj)) reasons.push('descriptive_only');
  if (recClass !== 'empirical_primary_study') reasons.push(`non_empirical_record_class:${recClass}`);
  if (!sourceCegEligible) reasons.push('source_ceg_ineligible');
  if (edgeObj.cert_eligible === false) reasons.push('edge_cert_eligible_false');
  if (edgeObj.applicability === 'domain_mismatch') reasons.push('domain_mismatch');
  if (edgeObj.applicability === 'unvalidated_transfer') reasons.push('unvalidated_transfer');
  if (stagedHold) reasons.push('staged_certification_hold');
  if (!wave6Authorized) reasons.push('wave6_approval_not_granted');
  const effective = reasons.length === 0;
  return {
    effective_cert_eligible: effective,
    raw_edge_cert_eligible_before_transfer_filter: sourceCegEligible,
    source_ceg_primary_certification_eligible: sourceCegEligible,
    staged_certification_hold: stagedHold,
    exclusion_reason: effective ? null : reasons.join('; '),
  };
}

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

  const scopeOnly = descriptive(s);
  const scopeFields = scopeOnly ? { evidence_use: 'descriptive_only', ranking: false, pooling: false } : {};
  const qArms = armsByQ.get(qid) ?? [];
  const qOuts = outcomesByQ.get(qid) ?? [];
  const qEdges = edgesByQ.get(qid) ?? [];
  const isMetadataOnly =
    qOuts.length > 0 &&
    qOuts.every((o) => String(o.source_pin?.source_type ?? '') === 'title_or_citation_metadata_only');
  const isCitationOnly = recordClass === 'correspondence_or_secondary_summary' && isMetadataOnly;
  const kind = isCitationOnly
    ? 'citation_only'
    : isMetadataOnly && recordClass === 'empirical_primary_study'
      ? 'metadata_only'
      : (RECORD_CLASS_KIND[recordClass] ?? 'study');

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

    if (!scopeOnly && recordClass === 'empirical_primary_study') {
      // Do NOT synthesize causal "synergy" or "trade-off" claims from co-occurring blueprint tags.
      // Record multi-gate references honestly as non-causal topic coverage cross-references instead.
      const eGates = parseGatesToTests(e.target_gate_or_module ?? '');
      if (eGates.length >= 2) {
        const elig = evaluateEdgeCertEligibility(s, e, recordClass);
        crossTestCoverage.push({
          pmid: canonKey,
          cite,
          edge_id: e.edge_id,
          tests: eGates.map((g) => `Test ${g}`),
          relation: e.relation,
          applicability: String(e.applicability ?? 'unspecified'),
          primary_certification_eligible: elig.effective_cert_eligible,
          effective_cert_eligible: elig.effective_cert_eligible,
          cert_eligible: elig.effective_cert_eligible,
          raw_edge_cert_eligible_before_transfer_filter: elig.raw_edge_cert_eligible_before_transfer_filter,
          source_ceg_primary_certification_eligible: elig.source_ceg_primary_certification_eligible,
          exclusion_reason: elig.exclusion_reason,
          note: 'Co-occurring blueprint gate tags (topic coverage cross-reference only; not a measured causal synergy or trade-off).',
        });
      }
    }
  }

  const ownFindings = [];
  const studyGenes = new Set(curated?.genes ?? []);
  if (!scopeOnly) genesIn(title).forEach((g) => studyGenes.add(g));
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
    const outGenes = scopeOnly ? new Set() : new Set([...(curated?.genes ?? []), ...genesIn(epClean, compClean, qsClean, armCtx)]);
    outGenes.forEach((g) => studyGenes.add(g));

    // Per-(outcome, edge) gene-specific polarity tuples (prevents cross-edge polarity bleed and sibling-outcome gene bleed!).
    const edgeGenes = new Set();
    const edgeAttributions = [];
    let attributionScope = curated?.scope ?? 'direct_cited_outcome';
    const manuscriptTier = o.manuscript_tier ?? studyTier;
    const assayModelClass = o.assay_model_class ?? (oco && typeof oco === 'object' ? oco.assay_model_class : null) ?? s.assay_model_class ?? null;
    const edgeIds = [];
    const edgeQualifications = [];
    let primaryEdgeId = null;
    let primaryPolarity = null;
    let primaryTarget = '';
    let primaryApplicability = null;
    let primaryHorizon = null;
    let primaryTransferLimits = null;
    let primaryEvidenceScopeClass = null;
    let primaryCertEligible = false;
    const polPriority = { contradicts: 1, scoping_qualification: 2, supports: 3, novel_upgrade_hypothesis: 4, noninformative: 5 };
    for (const e of citingEdges) {
      edgeIds.push(e.edge_id);
      const rawTgt = String(e.target_gate_or_module ?? '');
      const cleanTgt = isStructuredStub(rawTgt) ? (tests.length ? `Test ${tests.join('/')}` : 'Blueprint gate target') : plainTests(rawTgt);
      const elig = evaluateEdgeCertEligibility(s, e, recordClass);
      const edgeCertEligible = elig.effective_cert_eligible;
      const edgeApplicability = e.applicability ?? null;
      const edgeHorizon = e.wave_horizon_scope ?? e.horizon ?? null;
      const edgeTransferLimits = e.transfer_limits ?? null;
      const edgeEvidenceScopeClass = e.evidence_scope_class ?? null;
      edgeQualifications.push({
        edge_id: e.edge_id,
        relation: e.relation,
        target: cleanTgt,
        applicability: edgeApplicability,
        horizon: edgeHorizon,
        transfer_limits: edgeTransferLimits,
        cert_eligible: edgeCertEligible,
        effective_cert_eligible: edgeCertEligible,
        ...(elig.exclusion_reason ? { exclusion_reason: elig.exclusion_reason } : {}),
        manuscript_tier: manuscriptTier,
        assay_model_class: assayModelClass,
        evidence_scope_class: edgeEvidenceScopeClass,
      });
      if (!scopeOnly && !isNonEmpiricalOutcome) {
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
            primary_certification_eligible: edgeCertEligible,
            effective_cert_eligible: edgeCertEligible,
            ...(elig.exclusion_reason ? { exclusion_reason: elig.exclusion_reason } : {}),
            genes: pairGenes,
            scope: pairScope,
            target: cleanTgt,
            applicability: edgeApplicability,
            horizon: edgeHorizon,
            transfer_limits: edgeTransferLimits,
            cert_eligible: edgeCertEligible,
            manuscript_tier: manuscriptTier,
            assay_model_class: assayModelClass,
            evidence_scope_class: edgeEvidenceScopeClass,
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
        primaryEdgeId = e.edge_id;
        primaryPolarity = e.relation;
        primaryTarget = cleanTgt;
        primaryApplicability = edgeApplicability;
        primaryHorizon = edgeHorizon;
        primaryTransferLimits = edgeTransferLimits;
        primaryEvidenceScopeClass = edgeEvidenceScopeClass;
        primaryCertEligible = edgeCertEligible;
      }
    }

    const qHash = typeof o.quote_sha256 === 'string' && /^[0-9a-f]{64}$/.test(o.quote_sha256) ? o.quote_sha256 : null;
    if (qHash) distinctQuoteDigests.add(qHash);
    else missingPrimaryDigestCount++;

    const factorText = scopeOnly ? epClean : compClean ? compClean.split(/\s+vs\.?\s+|\s+versus\s+/i)[0].trim() : (o.focal_arm_id ?? tidy(o.outcome_id));
    const comparatorText = !scopeOnly && compClean && /\s+vs\.?\s+|\s+versus\s+/i.test(compClean)
      ? compClean.split(/\s+vs\.?\s+|\s+versus\s+/i).slice(1).join(' vs ').trim()
      : 'see study arms';
    const domain = (o.candidate_effector_topics?.[0] ?? (tests[0] ? `Test_${tests[0]}_Evidence` : 'General_Evidence')).replace(/^EFF:/, '');
    studyAreas.add(tidy(domain));

    const { renderedOutcome, summaryFallback } = renderOutcomeText(o, span, tests);
    const compact = outcomeView({
      ...scopeFields, outcome: renderedOutcome, requires_figure_digitization: Boolean(o.requires_figure_digitization),
      summary_fallback: summaryFallback, outcome_truncated: false,
    }, 260);
    if (scopeOnly && [o.n_summary, o.p_value_or_ci, o.intervention_value, o.comparator_value].some((v) => v != null && v !== '')) {
      throw new Error('Detached statistic in a descriptive observation');
    }
    const pv = parsePValue(o.p_value_or_ci);
    const statType = o.stat_type ?? 'unspecified';
    const compactStat = { type: statType, p: pv.p };
    const isMeanStat = MEAN_STAT_TYPES.has(statType);
    const tmVal = parseNumber(o.intervention_value);
    const cmVal = parseNumber(o.comparator_value);
    // n_summary alone does not identify a treatment arm. Keep it in the display only.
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
      ...scopeFields,
      ...(scopeOnly ? { source_arm_ids: o.source_arm_ids, comparison_role: o.comparison_role } : {}),
      outcome: compact.outcome,
      ...(compact.outcome_truncated ? { outcome_truncated: true } : {}),
      ...(summaryFallback ? { summary_fallback: true } : {}),
      domain,
      tests,
      direction: scopeOnly ? 'descriptive' : DIRECTION_MAP[o.direction] ?? 'unknown',
      ...(o.direction === 'unfavorable_or_toxic' ? { penalty: true } : {}),
      quote: null,
      quote_sha256: qHash,
      span,
      ...(table ? { table } : {}),
      stat: scopeOnly ? { type: 'descriptive', p: null } : compactStat,
      tier: studyTier,
      manuscript_tier: manuscriptTier,
      ...(assayModelClass ? { assay_model_class: assayModelClass } : {}),
      ...(primaryEdgeId ? { primary_edge_id: primaryEdgeId } : {}),
      ...(primaryApplicability ? { applicability: primaryApplicability } : {}),
      ...(primaryHorizon ? { horizon: primaryHorizon } : {}),
      ...(primaryTransferLimits ? { transfer_limits: primaryTransferLimits } : {}),
      ...(primaryEvidenceScopeClass ? { evidence_scope_class: primaryEvidenceScopeClass } : {}),
      cert_eligible: primaryCertEligible,
      ...(outcomeTier !== studyTier ? { outcome_tier: outcomeTier } : {}),
      ...(provenanceVal !== 'empirical' ? { outcome_provenance: provenanceVal } : {}),
      ...(compact.requires_figure_digitization ? { requires_figure_digitization: true } : {}),
      ...(primaryPolarity ? { blueprint_polarity: primaryPolarity } : {}),
      ...(edgeIds.length ? { edge_ids: edgeIds } : {}),
      ...(edgeQualifications.length ? { edge_qualifications: edgeQualifications } : {}),
      ...(sortedEdgeGenes.length ? { edge_genes: sortedEdgeGenes } : {}),
      ...(edgeAttributions.length ? { edge_attributions: edgeAttributions } : {}),
      ...(attributionScope !== 'direct_cited_outcome' ? { attribution_scope: attributionScope } : {}),
      ...(primaryTarget ? { target_gate_or_module: primaryTarget } : {}),
      genes: [...outGenes].sort(),
    };
    findings.push(fObj);
    // Preserve the previous indexing input. Display-only changes must not re-rank retrieval.
    indexOutcomes.set(fObj.id, renderedOutcome.length > 260 ? renderedOutcome.slice(0, 257).trimEnd() + '…' : renderedOutcome);
    // Keep full self-describing shape inside per-study shard files (loaded one study at a time)
    ownFindings.push({
      ...fObj,
      comparator: comparatorVal,
      penalty: o.direction === 'unfavorable_or_toxic',
      table,
      outcome_tier: outcomeTier,
      manuscript_tier: manuscriptTier,
      assay_model_class: assayModelClass,
      primary_edge_id: primaryEdgeId,
      applicability: primaryApplicability,
      horizon: primaryHorizon,
      transfer_limits: primaryTransferLimits,
      evidence_scope_class: primaryEvidenceScopeClass,
      cert_eligible: primaryCertEligible,
      edge_qualifications: edgeQualifications,
      outcome_provenance: provenanceVal,
      requires_figure_digitization: compact.requires_figure_digitization,
      outcome_truncated: false,
      outcome: renderedOutcome,
    });
  }

  // Determine true access scope (Metadata_Only vs Abstract_Only vs Full_Text vs Registry/Regulatory) from outcome source pins & metadata
  const hasFullTextPin = qOuts.some((o) =>
    /(?:^|_)(?:fulltext|results|figure|table|methods|discussion|supplement|main_text|body)(?:$|_)/i.test(String(o.source_pin?.source_type ?? '')),
  );
  const accessScope = isCitationOnly
    ? 'Citation_Only_No_Abstract_Indexed'
    : isMetadataOnly
      ? 'Metadata_Only'
      : recordClass === 'trial_registry_protocol'
        ? 'Registry_Protocol'
        : recordClass === 'regulatory_or_guidance_document'
          ? 'Regulatory_Document'
          : s.source_access_scope === 'abstract_only' || (!hasFullTextPin && qOuts.length > 0)
            ? 'Abstract_Only'
            : 'Full_Text';
  const accessLabel = isCitationOnly
    ? 'Citation only — no abstract indexed'
    : accessScope === 'Metadata_Only'
      ? 'Title or citation metadata only — no abstract or full text read (Context-Evidence Graph v1)'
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
      ...(scopeOnly ? { variable_id: a.variable_id } : {}),
      arm_id: a.arm_id ?? String(a.variable_id ?? '').split(':').pop() ?? '',
      arm_label: rawLabel,
      label: rawLabel,
      arm_role: a.arm_role ?? null,
      causal_isolation: a.causal_isolation ?? null,
      ...scopeFields,
      is_reference_control: scopeOnly ? a.is_reference_control === true : classifyControlArm(a, qArms.length, rawLabel),
      sample_size_n: a.sample_size_n ?? null,
      n_donors_or_animals: !(scopeOnly && a.n_donors_or_animals === 'not reported') && !isRedacted(a.n_donors_or_animals) && a.n_donors_or_animals ? String(a.n_donors_or_animals) : null,
      cell_system: !isRedacted(s.species_and_model) && s.species_and_model
        ? String(s.species_and_model)
        : (!isRedacted(s.biological_model) && s.biological_model ? String(s.biological_model) : (TIERS[studyTier] ?? tidy(studyTier))),
      differentiation_stage: a.stage ?? 'see study',
      edits_or_interventions: rawEdits,
      gate2_3_4_genetic_and_epitope_edits: [],
      transplant_site: null,
    };
  });
  const outcomesByIdForMech = new Map(qOuts.map((o) => [o.outcome_id, o]));
  const sanitizedMechanisms = qEdges.map((e) => {
    const rawTgt = String(e.target_gate_or_module ?? '');
    const cleanTgt = isStructuredStub(rawTgt) ? 'Blueprint gate target' : plainTests(rawTgt);
    const elig = evaluateEdgeCertEligibility(s, e, recordClass);
    const firstCited = (e.cited_outcome_ids ?? []).map((cid) => outcomesByIdForMech.get(cid)).find(Boolean);
    const mechTier = firstCited?.manuscript_tier ?? studyTier;
    const mechAssayClass = firstCited?.assay_model_class ?? firstCited?.outcome_context_override?.assay_model_class ?? s.assay_model_class ?? null;
    return {
      ...scopeFields,
      from: e.edge_id,
      relation: e.relation,
      to: cleanTgt,
      primary_certification_eligible: elig.effective_cert_eligible,
      effective_cert_eligible: elig.effective_cert_eligible,
      cert_eligible: elig.effective_cert_eligible,
      raw_edge_cert_eligible_before_transfer_filter: elig.raw_edge_cert_eligible_before_transfer_filter,
      source_ceg_primary_certification_eligible: elig.source_ceg_primary_certification_eligible,
      staged_certification_hold: elig.staged_certification_hold,
      exclusion_reason: elig.exclusion_reason,
      applicability: e.applicability ?? null,
      horizon: e.wave_horizon_scope ?? e.horizon ?? null,
      transfer_limits: e.transfer_limits ?? null,
      manuscript_tier: mechTier,
      assay_model_class: mechAssayClass,
      evidence_scope_class: e.evidence_scope_class ?? null,
      cited_outcomes: e.cited_outcome_ids ?? [],
      summary: isStructuredStub(e.claim_summary)
        ? `${tidy(e.relation)} (${cleanTgt}; outcomes ${(e.cited_outcome_ids ?? []).join(', ')})`
        : String(e.claim_summary ?? ''),
    };
  });

  const normalizedIdType = normalizeIdType(s.id_type);
  const hasHumanOutcomes = ownFindings.some((f) => HUMAN_TIERS.has(f.outcome_tier ?? f.tier));
  const studyRecord = {
    schema: 'openislet-ceg-study/1',
    study_metadata: {
      ...scopeFields,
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
      ...scopeFields,
      ...(scopeOnly ? { source_arm_ids: f.source_arm_ids, comparison_role: f.comparison_role } : {}),
      outcome: f.outcome,
      factor: f.factor,
      comparator: f.comparator,
      direction: f.direction,
      outcome_tier: f.outcome_tier,
      outcome_tier_plain: TIERS[f.outcome_tier] ?? tidy(f.outcome_tier),
      manuscript_tier: f.manuscript_tier,
      assay_model_class: f.assay_model_class ?? null,
      primary_edge_id: f.primary_edge_id ?? null,
      applicability: f.applicability ?? null,
      horizon: f.horizon ?? null,
      transfer_limits: f.transfer_limits ?? null,
      evidence_scope_class: f.evidence_scope_class ?? null,
      cert_eligible: Boolean(f.cert_eligible),
      edge_qualifications: f.edge_qualifications ?? [],
      outcome_provenance: f.outcome_provenance,
      requires_figure_digitization: f.requires_figure_digitization,
      ...(f.summary_fallback ? { summary_fallback: true } : {}),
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
    ...scopeFields,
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
    outcome: cleanForSearch(indexOutcomes.get(f.id), 160),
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
  `These scores are model estimates on a 0 to 1 scale, not predictions and not chances of success. Across the ${(release.counts.designs * 6).toLocaleString('en-GB')} underlying pediatric gate-logit evaluations (six gates across ${release.counts.designs.toLocaleString('en-GB')} designs—describing the latent pediatric gate-logit scale, not the 0 to 1 composite index directly), ${specTokens.assumptions}% of the logit variance comes from starting assumptions, ${specTokens.overlap}% from twice the covariance between assumptions and empirical gene signals, and ${specTokens.findingsShare}% from empirical gene signals (published literature and omics). ` +
  'They are Prior-Anchored Scenario Outputs: a structured way to compare designs and to see where the weak points are. Nothing in the blueprint has been tested in the lab yet.';
const specRegistry = exists('data/protocols/blueprint_spec_registry.json') ? readJson('data/protocols/blueprint_spec_registry.json') : null;
const draftRevision = specRegistry?.versioning?.draft_revision ?? release.draftRevision ?? null;
const registryLastUpdated = specRegistry?.versioning?.last_updated ?? release.lastUpdated ?? release.date;
const latestIip = specRegistry?.versioning?.latest_iip ?? release.latestIip ?? null;
const latestDecision = specRegistry?.versioning?.latest_decision ?? release.latestDecision ?? null;

const openArmById = new Map(site.openTrackArmOdds.map((a) => [a.id, a]));
const openDetailById = new Map(site.openTrackDesignDetails.map((d) => [d.id, d]));
const designs = {};
for (const od of site.openTrackDesigns) {
  const arm = openArmById.get(od.id);
  const detail = openDetailById.get(od.id);
  const hurdles = arm ? arm.hurdles : null;
  designs[od.code] = {
    id: od.code,
    slug: od.id,
    name: od.code,
    subtitle: od.subtitle,
    family: 'open',
    tier: 'open',
    role: od.role,
    status: `${od.role} (unmeasured Stage-0 open design; not scored on the 2,160-design grid)`,
    scored_on_grid: false,
    legacy_aliases: od.aliases,
    distinct_from: od.distinctFrom,
    headline: detail?.headline ?? `${od.code}: ${od.subtitle.toLowerCase()}`,
    summary: od.summary,
    how_it_works: od.how,
    for_whom: detail?.aim ?? od.summary,
    main_risk: detail?.risk ?? od.status,
    ...(detail?.stagedNotice ? { staged_notice: detail.stagedNotice } : {}),
    delivery: od.delivery,
    switch_site: od.switchSite,
    safety_switch: od.safetySwitch,
    hurdles: hurdles
      ? {
          h1_pct: hurdles[0],
          h2_pct: hurdles[1],
          h3_pct: hurdles[2],
          h4_pct: hurdles[3],
          combined_pct: site.wholePercent(site.combine(hurdles)),
          route: arm.sub,
        }
      : null,
    edits: detail ? detail.rows.map((r) => ({ what: r.name, how: r.sub, ...marksToTests(r.marks) })) : [],
    loci: detail ? detail.loci.map((l) => ({ id: l.id, title: l.title, action: l.action, tests: l.gates, notes: l.notes, pmids: l.pmids })) : [],
    sources: {
      website: `https://openislet.org/blueprint#${od.id}`,
      dossier_path: 'docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md',
      gate_path: 'docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md',
      iip: 'IIP-0069 / IIP-0073–IIP-0076',
      gate: 'GATE-46–GATE-50',
      data_path: 'data/extracted/ws7_open80_receipt.json',
    },
  };
}
const openStagedMeta = {
  'open-mir': {
    aliases: ['O-miR', 'o-mir', 'open-mir', 'O-miR-Open', 'o-mir-open'],
    distinctFrom: null,
    delivery: 'Pre-vascularised passive sheet (R2-Open primary); omental fold held until dual-switch Gate 48 passes',
    dossierPath: 'docs/IIP_0076_TRACK2_V2_EARNED_PORTFOLIO_SIDE_BY_SIDE_AND_GY041.md',
    iip: 'IIP-0074 / IIP-0076',
    gate: 'GATE-46 / GATE-48 / GATE-50',
  },
  'open-z': {
    aliases: ['Open-Z', 'open-z', 'Arm-Z-Open', 'arm-z-open', 'Arm-Z-Open-EP', 'arm-z-open-ep'],
    distinctFrom: 'Design Z (Arm Z-EnSC)',
    delivery: 'Passive pouches/sheet primary plus optional non-pumped silicone gas chamber (4A-OpenV3, awaiting Gate 47 bench tests; never replacing passive pouches under GY-039)',
    dossierPath: 'docs/IIP_0073_TRACK2_V2_4A_OPENV3_ACTIVE_O2_AND_2026_FTO.md',
    iip: 'IIP-0073 / IIP-0076',
    gate: 'GATE-46 / GATE-47 / GATE-50',
  },
};
for (const sf of site.openTrackStagedFollowOns) {
  const arm = openArmById.get(sf.id);
  const detail = openDetailById.get(sf.id);
  const metaSf = openStagedMeta[sf.id];
  const hurdles = arm ? arm.hurdles : null;
  designs[sf.code] = {
    id: sf.code,
    slug: sf.id,
    name: sf.name,
    subtitle: sf.subtitle,
    family: 'open',
    tier: 'open_staged',
    role: sf.role,
    status: sf.status,
    scored_on_grid: false,
    legacy_aliases: metaSf.aliases,
    distinct_from: metaSf.distinctFrom,
    headline: detail?.headline ?? `${sf.code}: ${sf.subtitle.toLowerCase()}`,
    summary: sf.summary,
    how_it_works: sf.how,
    for_whom: detail?.aim ?? sf.summary,
    main_risk: detail?.risk ?? sf.status,
    staged_notice: detail?.stagedNotice ?? sf.status,
    delivery: metaSf.delivery,
    switch_site: 'OSH-1 / OSH-2 open safe sites',
    safety_switch: '100% human OpenSwitch-2',
    hurdles: hurdles
      ? {
          h1_pct: hurdles[0],
          h2_pct: hurdles[1],
          h3_pct: hurdles[2],
          h4_pct: hurdles[3],
          combined_pct: site.wholePercent(site.combine(hurdles)),
          route: arm.sub,
        }
      : null,
    edits: detail ? detail.rows.map((r) => ({ what: r.name, how: r.sub, ...marksToTests(r.marks) })) : [],
    loci: detail ? detail.loci.map((l) => ({ id: l.id, title: l.title, action: l.action, tests: l.gates, notes: l.notes, pmids: l.pmids })) : [],
    sources: {
      website: `https://openislet.org/blueprint#${detail?.specAnchor ?? sf.id}`,
      dossier_path: metaSf.dossierPath,
      gate_path: 'docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md',
      iip: metaSf.iip,
      gate: metaSf.gate,
      data_path: 'data/extracted/ws7_open80_receipt.json',
    },
  };
}
const refCoreMeta = {
  A: {
    subtitle: 'Design A (core reference lead)',
    status: 'Core reference lead (scored on the 2,160-design grid; unmeasured)',
    legacy_aliases: ['Design A'],
    distinct_from: null,
    hurdles_pct: site.wholePercent(site.oddsDesignA),
  },
  B: {
    subtitle: 'Design B (core HLA-C comparison)',
    status: 'Core reference comparison (scored on the 2,160-design grid; unmeasured)',
    legacy_aliases: ['Design B', 'B1', 'B2'],
    distinct_from: null,
    hurdles_pct: site.wholePercent(site.oddsDesignB),
  },
  X: {
    subtitle: 'Design X / Islet-X (core challenger)',
    status: 'Core reference challenger (scored grid edit plus separate unmeasured Stage-0 proposals)',
    legacy_aliases: ['Design X', 'Islet-X'],
    distinct_from: 'Open-C (IIP-0069 X-Open)',
    hurdles_pct: site.wholePercent(site.oddsDesignX),
  },
};
for (const sc of site.scenarios) {
  const score = site.designScore(sc.id);
  const metaRef = refCoreMeta[sc.id];
  designs[sc.id] = {
    id: sc.id,
    website_selector: sc.id,
    name: sc.name,
    subtitle: metaRef.subtitle,
    family: 'reference',
    tier: 'core',
    status: metaRef.status,
    scored_on_grid: true,
    legacy_aliases: metaRef.legacy_aliases,
    distinct_from: metaRef.distinct_from,
    headline: sc.headline,
    summary: sc.summary,
    for_whom: sc.aim,
    main_risk: sc.risk,
    ...(sc.proposals ? { still_on_paper: sc.proposals.map((p) => ({ title: p.title, text: p.text })) } : {}),
    gene_edits: score.edits,
    base_edits: score.baseEdits,
    hurdles_pct: metaRef.hurdles_pct,
    edits: sc.rows.map((r) => ({ what: r.name, how: r.sub, ...marksToTests(r.marks) })),
    loci: sc.loci.map((l) => ({ id: l.id, title: l.title, action: l.action, tests: l.gates, notes: l.notes, pmids: l.pmids })),
    sources: {
      website: 'https://openislet.org/blueprint/reference#designs',
      blueprint_path: 'ISLET-1-BLUEPRINT.md',
    },
  };
}
// Active Wave-6 central uncoated all-pass single-arm marginals (verified in scripts/verify_iip0058_armz_ensc_isletsort_v2_and_2p24_portfolio.py:2510-2545):
//   Design Y (ISLET1_DESIGN_Y_V3):      0.88 * 0.85 * 0.85 * 0.72 = 45.7776% -> 45.78%
//   Design D (ISLET1_DESIGN_D1B_LEAN_K2): 0.78 * 0.92 * 0.78 * 0.80 = 44.77824% -> 44.78%
const WAVE6_ACTIVE_DESIGN_Y_PCT = 45.78;
const WAVE6_ACTIVE_DESIGN_D1_PCT = 44.78;
const refStagedMeta = {
  Y: {
    id: 'Y',
    subtitle: 'Design Y / ISLET1_DESIGN_Y_V3 (active Wave-6/Mega-Wave universal concept; SafeCell-2.0 & mini-FH)',
    legacy_aliases: ['Design Y', 'ISLET1_DESIGN_Y_V3', 'Design Y-FullStack v2 (legacy v0.8.0 comparator)'],
    distinct_from: null,
    hurdles_pct: WAVE6_ACTIVE_DESIGN_Y_PCT,
    hurdles_scope: 'Active Wave-6 central uncoated all-pass single-arm marginal (88% × 85% × 85% × 72% = 45.78%); legacy W_U3 Route 3P baseline (pre-Foundry v2.0 / pre-Route 4): ~43% (88% × 84% × 80% × 72%)',
    legacy_w_u3_route3p_hurdles_pct: site.wholePercent(site.oddsDesignY),
    sources: {
      website: 'https://openislet.org/blueprint/reference#designs',
      blueprint_path: 'ISLET-1-BLUEPRINT.md',
      iip: 'IIP-0055 / IIP-0072',
      gate: 'GATE-34',
      data_path: 'data/protocols/blueprint_spec_registry.json',
      construct_path: 'data/constructs/islet1_v090_repaired_safecell_minifh_d1bk2_v0.9.0.fasta',
    },
  },
  D1: {
    id: 'D',
    subtitle: 'Design D / ISLET1_DESIGN_D1B_LEAN_K2 (active Wave-6/Mega-Wave patient-derived concept; K=2, B=0; selector D1)',
    legacy_aliases: ['Design D', 'D1', 'ISLET1_DESIGN_D1B_LEAN_K2', 'D1b-Auto-C (legacy v0.8.0 comparator)'],
    distinct_from: 'Open-S (IIP-0069 D-Open / Track 2 v2 D-Open-v2)',
    hurdles_pct: WAVE6_ACTIVE_DESIGN_D1_PCT,
    hurdles_scope: 'Active Wave-6 central uncoated all-pass single-arm marginal (78% × 92% × 78% × 80% = 44.78%); legacy W_U3 Route 3P baseline (pre-Foundry v2.0 / pre-Route 4, screened p1 = 62%): ~28% (62% × 92% × 70% × 70%)',
    legacy_w_u3_route3p_hurdles_pct: site.wholePercent(site.oddsDesignD1),
    sources: {
      website: 'https://openislet.org/blueprint/reference#designs',
      blueprint_path: 'ISLET-1-BLUEPRINT.md',
      iip: 'IIP-0055 / IIP-0072',
      gate: 'GATE-34 / GATE-35',
      data_path: 'data/protocols/blueprint_spec_registry.json',
      construct_path: 'data/constructs/islet1_v090_repaired_safecell_minifh_d1bk2_v0.9.0.fasta',
    },
  },
  Z: {
    id: 'Z',
    subtitle: 'Design Z / Arm Z-EnSC (staged endoderm stem-cell universal concept)',
    legacy_aliases: ['Design Z', 'Arm Z-EnSC', 'Z-EnSC'],
    distinct_from: null,
    hurdles_pct: site.wholePercent(site.oddsDesignZ),
    hurdles_scope: 'Wave-6 Route 3P baseline before Foundry v2.0 / Route 4 (84% × 83% × 76% × 72% = 38.15%)',
    sources: {
      website: 'https://openislet.org/blueprint/reference#designs',
      blueprint_path: 'ISLET-1-BLUEPRINT.md',
      iip: 'IIP-0058',
      gate: 'GATE-37',
      data_path: 'data/extracted/iip0058_armz_ensc_isletsort_v2_and_2p24_portfolio_v0.9.0.json',
    },
  },
};
for (const sc of site.stagedScenarios) {
  const metaRef = refStagedMeta[sc.id];
  designs[metaRef.id] = {
    id: metaRef.id,
    website_selector: sc.id,
    name: sc.name,
    subtitle: metaRef.subtitle,
    family: 'reference',
    tier: 'staged',
    status: 'Staged research concept (unmeasured; not scored on the 2,160-design grid; evaluated in six-design odds)',
    staged_notice: sc.stagedNotice,
    scored_on_grid: false,
    legacy_aliases: metaRef.legacy_aliases,
    distinct_from: metaRef.distinct_from,
    headline: sc.headline,
    summary: sc.summary,
    for_whom: sc.aim,
    main_risk: sc.risk,
    gene_edits: null,
    base_edits: null,
    hurdles_pct: metaRef.hurdles_pct,
    ...(metaRef.hurdles_scope ? { hurdles_scope: metaRef.hurdles_scope } : {}),
    ...(metaRef.legacy_w_u3_route3p_hurdles_pct !== undefined ? { legacy_w_u3_route3p_hurdles_pct: metaRef.legacy_w_u3_route3p_hurdles_pct } : {}),
    edits: sc.rows.map((r) => ({ what: r.name, how: r.sub, ...marksToTests(r.marks) })),
    loci: sc.loci.map((l) => ({ id: l.id, title: l.title, action: l.action, tests: l.gates, notes: l.notes, pmids: l.pmids })),
    sources: metaRef.sources,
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
  spread: {
    scale: 'pooled_pediatric_gate_logits',
    n_observations: release.counts.designs * 6,
    starting_assumptions_pct: release.variance.assumptions,
    twice_covariance_pct: release.variance.overlap,
    overlap_pct: release.variance.overlap,
    empirical_gene_signal_pct: release.variance.findings,
    published_findings_pct: release.variance.findings,
    note: 'Variance decomposition applies strictly to the 12,960 pooled pediatric gate-logit evaluations (not the 0 to 1 composite index directly); empirical delta includes both literature and omics signals.',
  },
});
put('blueprint/overview.json', {
  title: 'Islet-1: an open blueprint for a personalised, drug-free cell therapy for type 1 diabetes',
  in_one_sentence:
    'Islet-1 is an open research blueprint for stem-cell-derived islets, with gene edits intended to reduce immune attack, proposed oxygen support and a safety switch requiring qualification. Nothing in it has been tested in the lab yet.',
  goal: {
    year: null,
    text: `Our goal is to accelerate research into a cure for type 1 diabetes by combining AI, robotics and a co-ordinated global effort. The project is open: anyone can take the blueprint up, test it or adapt it, and we ask only that the OpenIslet community is credited. The aim is to accelerate development while requiring evidence and safety checks before each clinical step.`,
  },
  release: {
    version: release.version,
    date: release.date,
    draft_revision: draftRevision,
    last_updated: registryLastUpdated,
    latest_iip: latestIip,
    latest_decision: latestDecision,
  },
  counts: {
    ...release.counts,
    studies: release.counts.studies,
    arms: release.counts.arms,
    findings: release.counts.findings,
    expandedCEG: literature,
    cegStudies: studyIndex.length,
    cegArms: studyIndex.reduce((n, s) => n + s.arms, 0),
    cegOutcomes: findings.length,
    ceg_studies: studyIndex.length,
    ceg_arms: studyIndex.reduce((n, s) => n + s.arms, 0),
    ceg_outcomes: findings.length,
  },
  odds: {
    last_updated: site.oddsLastUpdated,
    launch_baseline: { single_design_pct: site.oddsLaunchSingle, three_designs_pct: site.oddsLaunchThree },
    design_a_pct: site.wholePercent(site.oddsDesignA),
    design_b_pct: site.wholePercent(site.oddsDesignB),
    design_x_pct: site.wholePercent(site.oddsDesignX),
    design_y_pct: site.wholePercent(site.oddsDesignY),
    design_y_pct_scope: 'Legacy W_U3 Route 3P baseline (pre-Foundry v2.0 / pre-Route 4); active Wave-6 central uncoated all-pass single-arm marginal is 45.78% (design_y_wave6_active_pct)',
    design_y_wave6_active_pct: WAVE6_ACTIVE_DESIGN_Y_PCT,
    design_d1_pct: site.wholePercent(site.oddsDesignD1),
    design_d1_pct_scope: 'Legacy W_U3 Route 3P baseline (pre-Foundry v2.0 / pre-Route 4, screened p1 = 62%); active Wave-6 central uncoated all-pass single-arm marginal is 44.78% (design_d1_wave6_active_pct)',
    design_d1_wave6_active_pct: WAVE6_ACTIVE_DESIGN_D1_PCT,
    design_z_pct: site.wholePercent(site.oddsDesignZ),
    core_three_designs_modular_pct: site.oddsPortfolioScenarios.sharedAxModularPct,
    core_three_designs_locked_pct: site.oddsPortfolioScenarios.sharedAxLockedPct,
    legacy_three_slot_approx_pct: site.wholePercent(site.oddsThree),
    three_designs_pct: site.wholePercent(site.oddsThree),
    three_designs_pct_note: 'Deprecated alias of legacy_three_slot_approx_pct. Use core_three_designs_modular_pct and core_three_designs_locked_pct for the two-route baseline.',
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
      wave6_five_arm_cons_locked_pct: site.oddsPortfolioScenarios.wave6FiveArmConsLockedPct,
      wave6_five_arm_cons_modular_pct: site.oddsPortfolioScenarios.wave6FiveArmConsModularPct,
      wave6_five_arm_central_locked_pct: site.oddsPortfolioScenarios.wave6FiveArmCentralLockedPct,
      wave6_five_arm_central_modular_pct: site.oddsPortfolioScenarios.wave6FiveArmCentralModularPct,
      wave6_five_arm_central_ceiling_pct: site.oddsPortfolioScenarios.wave6FiveArmCentralCeilingPct,
      wave6_six_arm_cons_locked_pct: site.oddsPortfolioScenarios.wave6SixArmConsLockedPct,
      wave6_six_arm_cons_modular_pct: site.oddsPortfolioScenarios.wave6SixArmConsModularPct,
      wave6_six_arm_central_locked_pct: site.oddsPortfolioScenarios.wave6SixArmCentralLockedPct,
      wave6_six_arm_central_modular_pct: site.oddsPortfolioScenarios.wave6SixArmCentralModularPct,
      wave6_six_arm_central_ceiling_pct: site.oddsPortfolioScenarios.wave6SixArmCentralCeilingPct,
      wave6_six_arm_central_strassen_low_pct: site.oddsPortfolioScenarios.wave6SixArmCentralStrassenLowPct,
      wave6_six_arm_central_strassen_high_pct: site.oddsPortfolioScenarios.wave6SixArmCentralStrassenHighPct,
      wave6_scenario_avg_24_central_locked_pct: site.oddsPortfolioScenarios.wave6ScenarioAvg24CentralLockedPct,
      wave6_scenario_avg_24_central_modular_pct: site.oddsPortfolioScenarios.wave6ScenarioAvg24CentralModularPct,
      wave6_scenario_avg_24_central_lp_low_pct: site.oddsPortfolioScenarios.wave6ScenarioAvg24CentralLpLowPct,
      wave6_scenario_avg_24_central_lp_high_pct: site.oddsPortfolioScenarios.wave6ScenarioAvg24CentralLpHighPct,
      wave7_standalone_pirfenidone_modular_pct: site.oddsPortfolioScenarios.wave7StandalonePirfenidoneModularPct,
      wave7_standalone_deucravacitinib_modular_pct: site.oddsPortfolioScenarios.wave7StandaloneDeucravacitinibModularPct,
      wave7_standalone_channel_c_modular_pct: site.oddsPortfolioScenarios.wave7StandaloneChannelCModularPct,
      wave7_six_arm_central_locked_pct: site.oddsPortfolioScenarios.wave7SixArmCentralLockedPct,
      wave7_six_arm_central_modular_pct: site.oddsPortfolioScenarios.wave7SixArmCentralModularPct,
      wave7_six_arm_central_ceiling_pct: site.oddsPortfolioScenarios.wave7SixArmCentralCeilingPct,
      wave7_six_arm_ceil_lift_low_pct: site.oddsPortfolioScenarios.wave7SixArmCeilLiftLowPct,
      wave7_six_arm_ceil_lift_high_pct: site.oddsPortfolioScenarios.wave7SixArmCeilLiftHighPct,
      wave7_six_arm_zero_h2_lift_modular_pct: site.oddsPortfolioScenarios.wave7SixArmZeroH2LiftModularPct,
      wave7_six_arm_fixed_ceil_low_pct: site.oddsPortfolioScenarios.wave7SixArmFixedCeilLowPct,
      wave7_six_arm_fixed_ceil_high_pct: site.oddsPortfolioScenarios.wave7SixArmFixedCeilHighPct,
      wave7_scenario_avg_192_central_modular_pct: site.oddsPortfolioScenarios.wave7ScenarioAvg192CentralModularPct,
      wave7_scenario_avg_192_foundry_cond_low_pct: site.oddsPortfolioScenarios.wave7ScenarioAvg192FoundryCondLowPct,
      wave7_scenario_avg_192_foundry_cond_high_pct: site.oddsPortfolioScenarios.wave7ScenarioAvg192FoundryCondHighPct,
      mega_wave_booking_a_headline_modular_pct: site.oddsPortfolioScenarios.megaWaveBookingAHeadlineModularPct,
      mega_wave_booking_a_headline_locked_pct: site.oddsPortfolioScenarios.megaWaveBookingAHeadlineLockedPct,
      mega_wave_booking_a_headline_ceiling_pct: site.oddsPortfolioScenarios.megaWaveBookingAHeadlineCeilingPct,
      mega_wave_primary_drug_free_strict_g28a_modular_pct: site.oddsPortfolioScenarios.megaWavePrimaryDrugFreeStrictG28AModularPct,
      mega_wave_primary_drug_free_arch1_modular_pct: site.oddsPortfolioScenarios.megaWavePrimaryDrugFreeArch1ModularPct,
      mega_wave_uncalibrated_cond_d_h2_093_strict_g28a_modular_pct: site.oddsPortfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensStrictG28AModularPct,
      mega_wave_uncalibrated_cond_d_h2_093_arch1_modular_pct: site.oddsPortfolioScenarios.megaWaveUncalibratedCondDesignDH2093SensArch1ModularPct,
      mega_wave_tristate_phold_1_no_fallback_strict_g28a_modular_pct: site.oddsPortfolioScenarios.megaWaveTristatePhold1NoFallbackStrictG28AModularPct,
      mega_wave_tristate_phold_0_upper_sens_arch1_modular_pct: site.oddsPortfolioScenarios.megaWaveTristatePhold0UpperSensArch1ModularPct,
      mega_wave_live_gate28a_regulated_90_only_modular_pct: site.oddsPortfolioScenarios.megaWaveLiveGate28ARegulated90OnlyModularPct,
      track2_v2_baseline_e0_modular_pct: site.oddsPortfolioScenarios.track2V2BaselineE0ModularPct,
      track2_v2_baseline_e0_locked_pct: site.oddsPortfolioScenarios.track2V2BaselineE0LockedPct,
      track2_v2_counterfactual_no_pdl1_pre_g48_modular_pct: site.oddsPortfolioScenarios.track2V2CounterfactualNoPdl1PreG48ModularPct,
      track2_v2_hardware_plus_r2_modular_pct: site.oddsPortfolioScenarios.track2V2HardwarePlusR2ModularPct,
      track2_v2_hardware_plus_4a_modular_pct: site.oddsPortfolioScenarios.track2V2HardwarePlus4AModularPct,
      track2_v2_earned_core_3arm_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugModularPct,
      track2_v2_earned_core_3arm_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugLockedPct,
      track2_v2_earned_core_3arm_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct,
      track2_v2_earned_core_2arm_no_x_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugModularPct,
      track2_v2_earned_core_2arm_no_x_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugLockedPct,
      track2_v2_earned_core_2arm_no_x_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct,
      track2_v2_earned_core_3arm_meld_atg_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgModularPct,
      track2_v2_earned_core_3arm_meld_atg_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgLockedPct,
      track2_v2_earned_core_3arm_meld_atg_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgPhi025ModularPct,
      track2_v2_earned_core_3arm_meld_atg_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct,
      track2_v2_earned_core_3arm_meld_atg_ae_downside_phi025_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsidePhi025Pct,
      track2_v2_earned_gate28a_3arm_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugModularPct,
      track2_v2_earned_gate28a_3arm_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugLockedPct,
      track2_v2_earned_gate28a_3arm_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugPhi025ModularPct,
      track2_v2_earned_gate28a_3arm_meld_atg_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgModularPct,
      track2_v2_earned_gate28a_3arm_meld_atg_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgLockedPct,
      track2_v2_earned_gate28a_3arm_meld_atg_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgPhi025ModularPct,
      track2_v2_earned_gate28a_3arm_meld_atg_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct,
      track2_v2_earned_gate28a_3arm_meld_atg_ae_downside_phi025_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsidePhi025Pct,
      track2_v2_staged_5arm_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugModularPct,
      track2_v2_staged_5arm_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugLockedPct,
      track2_v2_staged_5arm_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugPhi025ModularPct,
      track2_v2_staged_4arm_no_x_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2Staged4ArmNoXZeroDrugModularPct,
      track2_v2_staged_4arm_no_x_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2Staged4ArmNoXZeroDrugLockedPct,
      track2_v2_staged_4arm_no_x_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2Staged4ArmNoXZeroDrugPhi025ModularPct,
      track2_v2_staged_5arm_meld_atg_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgModularPct,
      track2_v2_staged_5arm_meld_atg_locked_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgLockedPct,
      track2_v2_staged_5arm_meld_atg_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgPhi025ModularPct,
      track2_v2_staged_5arm_meld_atg_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgAeDownsideModularPct,
      track2_v2_staged_5arm_meld_atg_ae_downside_phi025_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgAeDownsidePhi025Pct,
      track2_v2_staged_gate28a_5arm_zero_drug_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmZeroDrugModularPct,
      track2_v2_staged_gate28a_5arm_zero_drug_locked_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmZeroDrugLockedPct,
      track2_v2_staged_gate28a_5arm_zero_drug_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmZeroDrugPhi025ModularPct,
      track2_v2_staged_gate28a_5arm_meld_atg_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgModularPct,
      track2_v2_staged_gate28a_5arm_meld_atg_locked_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgLockedPct,
      track2_v2_staged_gate28a_5arm_meld_atg_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgPhi025ModularPct,
      track2_v2_staged_gate28a_5arm_meld_atg_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct,
      track2_v2_staged_gate28a_5arm_meld_atg_ae_downside_phi025_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgAeDownsidePhi025Pct,
    },
    open_designs: {
      version: 'Track 2 v2 (IIP-0073–IIP-0076 / WS7 v2.14.0)',
      headline_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugModularPct,
      headline_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugLockedPct,
      headline_gate28a_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugModularPct,
      headline_gate28a_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmZeroDrugLockedPct,
      headline_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct,
      without_open_c_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugModularPct,
      without_open_c_locked_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugLockedPct,
      without_open_c_phi025_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore2ArmNoXZeroDrugPhi025ModularPct,
      staged_5arm_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugModularPct,
      staged_5arm_locked_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugLockedPct,
      staged_5arm_gate28a_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmZeroDrugModularPct,
      staged_5arm_gate28a_locked_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmZeroDrugLockedPct,
      staged_4arm_no_x_modular_pct: site.oddsPortfolioScenarios.track2V2Staged4ArmNoXZeroDrugModularPct,
      upper_conditional_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugModularPct,
      upper_conditional_locked_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmZeroDrugLockedPct,
      optional_thymoglobuline: {
        core_3arm_nominal_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgModularPct,
        core_3arm_gate28a_nominal_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgModularPct,
        core_3arm_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedCore3ArmMeldAtgAeDownsideModularPct,
        core_3arm_gate28a_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2EarnedGate28A3ArmMeldAtgAeDownsideModularPct,
        staged_5arm_nominal_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgModularPct,
        staged_5arm_gate28a_nominal_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgModularPct,
        staged_5arm_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2Staged5ArmMeldAtgAeDownsideModularPct,
        staged_5arm_gate28a_ae_downside_modular_pct: site.oddsPortfolioScenarios.track2V2StagedGate28A5ArmMeldAtgAeDownsideModularPct,
        meld_atg_pmid: '40976248',
      },
      mega_wave_track2_v1_baseline: {
        x_eligible_modular_pct: site.oddsPortfolioScenarios.megaWaveTrack2NoFto13XEligiblePct,
        x_eligible_locked_pct: site.oddsPortfolioScenarios.megaWaveTrack2NoFto13XEligibleLockedPct,
        no_x_modular_pct: site.oddsPortfolioScenarios.megaWaveTrack2NoFto13NoXPct,
        no_x_locked_pct: site.oddsPortfolioScenarios.megaWaveTrack2NoFto13NoXLockedPct,
        open_s_only_modular_pct: site.oddsPortfolioScenarios.megaWaveTrack2CondLowPct,
        open_s_only_locked_pct: site.oddsPortfolioScenarios.megaWaveTrack2CondLowLockedPct,
        cond_high_modular_pct: site.oddsPortfolioScenarios.megaWaveTrack2CondHighPct,
        cond_high_locked_pct: site.oddsPortfolioScenarios.megaWaveTrack2CondHighLockedPct,
      },
      track2_v2: Object.fromEntries(
        Object.entries(site.oddsPortfolioScenarios).filter(([k]) => k.startsWith('track2V2')),
      ),
      arms: Object.fromEntries(
        site.openTrackArmOdds.map((a) => [
          a.code,
          {
            combined_pct: site.wholePercent(site.combine(a.hurdles)),
            hurdles_pct: a.hurdles,
            route: a.sub,
            group: a.group,
          },
        ]),
      ),
    },
    hurdles: site.oddsGates,
  },
  tests: site.gates.map((g) => ({ id: g.id, number: g.n, short: g.short, name: g.name, question: g.ask, explanation: g.explain, parts: g.parts ?? null })),
  design_families: {
    open: site.openTrackDesigns.map((d) => d.code),
    open_staged: site.openTrackStagedFollowOns.map((d) => d.code),
    reference_core: site.scenarios.map((s) => s.id),
    reference_staged: site.stagedScenarios.map((s) => (s.id === 'D1' ? 'D' : s.id)),
  },
  designs,
  open_track_swaps: site.openTrackSwaps,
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
  questionIds: new Set(openQuestions.map((q) => q.id)),
  ruleIds: new Set(publicRules.filter((r) => r.graveyard_id).map((r) => r.id)),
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
  if (!fs.existsSync(path.join(repo, '.git'))) return null;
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

const primaryDigestsAvailable = findings.length - missingPrimaryDigestCount;
const quotePolicyNote =
  missingPrimaryDigestCount === 0
    ? `Zero verbatim third-party quotes are shipped. All ${findings.length.toLocaleString('en-GB')} outcomes preserve a SHA-256 source-quote digest, paper location pin, and source URL (source-text overlap verification runs upstream in the science-repo _SourceGuard pipeline; bundle builder source_texts_checked = ${rights.source_texts_checked}).`
    : `Zero verbatim third-party quotes are shipped. ${primaryDigestsAvailable.toLocaleString('en-GB')} of ${findings.length.toLocaleString('en-GB')} outcomes preserve a SHA-256 source-quote digest (${missingPrimaryDigestCount} missing a primary digest — verify directly at source), alongside paper location pins and source URLs (source-text overlap verification runs upstream in the science-repo _SourceGuard pipeline; bundle builder source_texts_checked = ${rights.source_texts_checked}).`;

const meta = {
  schema: 'openislet-bundle/1',
  id: opts.id,
  generation,
  name: opts.name ?? (opts.id === V.draft.id ? V.draft.name : opts.id),
  family: V.family,
  frozen: opts.frozen,
  doi: opts.doi,
  blueprint_release: release.version,
  draft_revision: draftRevision,
  last_updated: registryLastUpdated,
  latest_iip: latestIip,
  latest_decision: latestDecision,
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
    summary: 'Project-authored data and text: CC BY 4.0. Code: Apache-2.0. Zero third-party verbatim quotes are shipped in the Context-Evidence Graph v1 live bundle; primary quote provenance is indexed via SHA-256 digests (verified upstream in the science-repo _SourceGuard pipeline).',
    credit: 'Credit the OpenIslet community (https://openislet.org).',
  },
  quote_policy: {
    per_paper_verbatim_ceiling_characters: 0,
    withheld_quotes: findings.length,
    shown_quotes: 0,
    note: quotePolicyNote,
    quote_index: {
      indexed_outcomes: findings.length,
      distinct_quote_digests: distinctQuoteDigests.size,
      primary_digests_available: primaryDigestsAvailable,
      matchable_quote_spans: primaryDigestsAvailable,
      missing_primary_digest: missingPrimaryDigestCount,
      source_text_verification_status: rights.verified_against_source_texts ? 'verified_in_bundle_builder' : 'digest_presence_only_verified_upstream_in_science_repo',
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
    expanded_ceg: { ...literature, path: graphPath, sha256: verifiedManifest.artifacts[graphPath].sha256 },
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
console.log(`  ${literature.publications} publications, ${literature.studies} CEG records, ${literature.findings} descriptive findings and ${literature.restricted} restricted outcomes`);
console.log(`  ${meta.counts.studies} core CEG records, ${meta.counts.findings} outcomes (${meta.quote_policy.quote_index.matchable_quote_spans} matchable SHA-256 spans, ${meta.quote_policy.quote_index.distinct_quote_digests} distinct digests, 0 inline quotes), ${meta.counts.genes} genes`);
console.log(`  ${meta.counts.graveyard_rules} Idea Graveyard rules, ${meta.counts.open_questions} open questions, written to ${path.relative(process.cwd(), outDir) || '.'}`);
if (optionalMissing.length) console.log(`  not in the public export yet: ${optionalMissing.join(', ')}`);

} finally { buildLock.release(); }
