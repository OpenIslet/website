// Copies data from the sibling OpenIslet repository into the website and works out the numbers the site shows.
//  - src/data/idea_graveyard_v0.5.json  (rule data behind the Idea Graveyard: severity and papers)
//  - public/downloads/<path>            (the files listed in src/data/assets.json)
//  - src/data/downloads.json            (their sizes, shown next to each download)
//  - src/data/release.json              (version, date, counts, registry metadata and design scores. Nothing is typed in by hand.)
//  - src/content/blueprint-spec.md      (deterministically generated from src/data/spec-template.md + blueprint_spec_registry.json)
//  - src/data/references.json           (full citations for the papers cited in src/content/blueprint-spec.md)
// The repository stays the source of truth. `npm run dev` and `npm run build` run this
// first with --soft. Public checkouts use the packaged data. Release checks always need the full source.
// Pass --check to verify every generated/synced file matches disk byte-for-byte without writing (exits 1 on drift).
// Override the location with OPENISLET_REPO=/path/to/OpenIslet.
import { buildLibraryData, scoringInGraph } from './build-ceg-library.mjs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { renderSpecFromTemplate } from './spec-render.mjs';
import { readSpecEvidence, validateCitationYears } from './spec-evidence.mjs';
import { createHash } from 'node:crypto';
import { readRegularFile } from '../connector/scripts/regular-files.mjs';
import { verifyPublicExport, readPublicArtifact } from '../connector/scripts/bundle-io.mjs';
import { readPinnedSource, assertPublicDownload, publishFiles, acquireSyncLock } from './sync-io.mjs';
import { verifyDownloadLinks } from './download-links.mjs';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const repo = process.env.OPENISLET_REPO ?? resolve(root, '..', 'OpenIslet');
const soft = process.argv.includes('--soft');
const checkOnly = process.argv.includes('--check');
const sizesPath = join(root, 'src/data/downloads.json');

if (!existsSync(repo)) {
  const msg = `OpenIslet repository not found at ${repo}. Set OPENISLET_REPO to its path.`;
  if (!soft || checkOnly) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(`${msg} Using the data already copied.`);
  if (!existsSync(sizesPath)) await writeFile(sizesPath, '{}\n');
  process.exit(0);
}

// A public checkout deliberately omits the ranking input. Never use its
// presence beside this site as permission to rebuild or verify the source data.
const rankingsPath = 'data/extracted/islet1_candidate_stack_rankings.json';
if (existsSync(join(repo, '.openislet_public_bundle')) && !existsSync(join(repo, rankingsPath))) {
  const marker = readRegularFile(repo, '.openislet_public_bundle').toString('utf8');
  if (!/^openislet_public_bundle_[A-Za-z0-9._-]+\n?$/.test(marker)) throw new Error('Invalid public bundle marker.');
  const message = 'The public OpenIslet bundle omits the ranking input. Data sync requires the full science repository.';
  if (!soft || checkOnly) throw new Error(message);
  for (const rel of ['src/data/downloads.json', 'src/data/release.json', 'src/content/blueprint-spec.md']) {
    if (!readRegularFile(root, rel).length) throw new Error('Missing packaged data for ' + rel);
  }
  console.warn(message + ' Using the website’s packaged data without refreshing it.');
  process.exit(0);
}

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
const round = (n, places) => Math.round(n * 10 ** places) / 10 ** places;
const stagedWrites = new Map();
let manifest;
function stageWrite(target, bytes) {
  if (stagedWrites.has(target)) throw new Error(`Sync target repeated: ${target}`);
  stagedWrites.set(target, Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, 'utf8'));
}
async function copyFrom(baseDir, from, to) {
  assertPublicDownload(manifest, from);
  const bytes = from === 'manifest.json' ? await readFile(join(baseDir, from)) : readPublicArtifact(baseDir, manifest, from);
  stageWrite(to, bytes);
  return bytes.length;
}

// ---- Export rights-aware public bundle (`<= 240` chars non-OA cap) & sync downloads ----

const syncLock = checkOnly ? null : await acquireSyncLock(root);
let syncWorkspace;
let publicBundleDir;
try {
  syncWorkspace = await mkdtemp(join(tmpdir(), 'openislet-website-sync-'));
  publicBundleDir = join(syncWorkspace, 'public');
  execFileSync(
    'python3',
    [join(repo, 'scripts/generate_release_manifest.py'), '--export-public-bundle', publicBundleDir],
    { stdio: 'inherit' },
  );
} catch (error) {
  // The science repository is edited all the time, and its own checks refuse to export while it is half-way through a change.
  // The dev server and the build (which run this with --soft) must not stop for that: they use the data already copied.
  try {
    if (syncWorkspace) await rm(syncWorkspace, { recursive: true, force: true });
  } finally {
    syncLock?.release();
  }
  if (!soft || checkOnly) throw error;
  console.warn(
    '\nThe science repository could not export its public files just now (see the message above), so the site is using the data it already has. ' +
      'The numbers may be out of date. Run "npm run sync-data" to see the full error and to refresh them when the repository is fixed.\n',
  );
  process.exit(0);
}

try {
manifest = verifyPublicExport(publicBundleDir);
const expandedPath = 'data/extracted/context_evidence_graph.json';
if (manifest.expanded_ceg?.path !== expandedPath) throw new Error('Expanded graph missing from manifest');
const expanded = JSON.parse(readPublicArtifact(publicBundleDir, manifest, expandedPath).toString('utf8'));
const coreDigest = manifest.artifacts['data/extracted/context_evidence_graph_v1.json'].sha256;
if (expanded.core_scope?.sha256 !== coreDigest) throw new Error('Expanded CEG uses a different computational input');
const libraryRows = expanded.literature.records;
const reports = libraryRows.filter(row => row.outcomes.length);
const reported = reports.flatMap(row => row.outcomes);
const measured = {
  studies: Object.keys(expanded.studies).length, arms: Object.keys(expanded.arms).length,
  outcomes: Object.keys(expanded.outcomes).length, edges: expanded.edges.length,
  publications: libraryRows.length, reports: reports.length,
  findings: reported.filter(row => row.text).length, restricted: reported.filter(row => !row.text).length
};
for (const [key, value] of Object.entries(measured)) {
  if (manifest.expanded_ceg[key] !== value) throw new Error('Expanded CEG count mismatch for ' + key);
}
stageWrite(join(root, 'public/ceg/library-data.js'), buildLibraryData(expanded));
const rankings = JSON.parse((await readPinnedSource(repo, manifest, rankingsPath)).toString('utf8'));
const paretoRel = 'data/extracted/islet1_combinatorial_pareto_and_ladder_v0.8.0.json';
const paretoSummary = existsSync(join(publicBundleDir, paretoRel))
  ? JSON.parse(readPublicArtifact(publicBundleDir, manifest, paretoRel).toString('utf8'))
  : {};
const registryRel = 'data/protocols/blueprint_spec_registry.json';
const registryBytes = readPublicArtifact(publicBundleDir, manifest, registryRel);
const registry = JSON.parse(registryBytes.toString('utf8'));
const sourceRegistrySha256 = createHash('sha256').update(registryBytes).digest('hex');

const evidence = readSpecEvidence(
  registry,
  path => readPublicArtifact(publicBundleDir, manifest, path),
  (await readJson(join(root, 'src/data/changelog.json')))[0],
  (await readJson(join(root, 'src/data/success-probability.json'))).portfolioScenarios,
);

const pubmed14Rel = 'data/extracted/pubmed_14_verified_esummary.json';
const pubmed14Records = existsSync(join(publicBundleDir, pubmed14Rel))
  ? (JSON.parse(readPublicArtifact(publicBundleDir, manifest, pubmed14Rel).toString('utf8')).records ?? {})
  : {};

const blueprint = await readFile(join(publicBundleDir, 'ISLET-1-BLUEPRINT.md'), 'utf8');
await copyFrom(publicBundleDir, 'data/graveyard/idea_graveyard_v0.5.json', join(root, 'src/data/idea_graveyard_v0.5.json'));
console.log('staged the Idea Graveyard rules');

const assets = await readJson(join(root, 'src/data/assets.json'));
const extraConstructDownloads = (manifest.public_export_file_inventory ?? []).filter(
  (p) => p.startsWith('data/constructs/') && p.endsWith('.fasta'),
);
const extraLayerDownloads = [
  'data/constructs/islet1_scenario_a_constructs_v0.7.0.fasta',
  ...extraConstructDownloads,
  'data/extracted/layer1_context_evidence_graph_atlas.json',
  'data/extracted/layer2_regulatory_and_perturbation_atlas.json',
  'data/extracted/layer3_structural_verification_atlas.json',
  'data/extracted/layer4_tissue_and_metabolic_twin_atlas.json',
  'data/extracted/layer5_personalized_patient_and_crispr_atlas.json',
  'data/protocols/wave6_canonical_arm_manifest.json',
  'data/protocols/wave6_master_contract.json',
];
const companions = JSON.parse(await readFile(join(root, 'src/data/download-dependencies.json'), 'utf8'));
for (const {path, license} of companions) {
  const expected = /^(scripts|schemas|tests)\//.test(path) ? 'Apache-2.0' : 'CC-BY-4.0';
  if (license !== expected || !/^(scripts|schemas|tests|docs|data)\//.test(path)) throw Error('Unreviewed companion ' + path);
  assertPublicDownload(manifest, path);
}
const allDownloadPaths = [...new Set([...assets.map((a) => a.path), ...extraLayerDownloads, ...companions.map(a => a.path)])];
// Large public artifacts delivered directly from Cloudflare R2 (`site-worker/files.js`) so static Pages assets stay well under 25 MiB.
// Their verified byte length is still recorded in src/data/downloads.json for /blueprint#data, and any old copy in public/downloads/ is removed.
const R2_ONLY_DOWNLOADS = new Set(['data/extracted/context_evidence_graph_v1.json']);
const sizes = {};
let r2OnlyCount = 0;
for (const relPath of allDownloadPaths) {
  if (!existsSync(join(publicBundleDir, relPath))) {
    throw new Error(
      `Public bundle export at ${publicBundleDir} is missing required download asset ${relPath} (a fallback to the raw repository is not allowed).`,
    );
  }
  if (R2_ONLY_DOWNLOADS.has(relPath)) {
    assertPublicDownload(manifest, relPath);
    const bytes = readPublicArtifact(publicBundleDir, manifest, relPath);
    sizes[relPath] = bytes.length;
    const oldStaticPath = join(root, 'public/downloads', relPath);
    if (existsSync(oldStaticPath)) stagedWrites.set(oldStaticPath, null);
    r2OnlyCount++;
  } else {
    sizes[relPath] = await copyFrom(publicBundleDir, relPath, join(root, 'public/downloads', relPath));
  }
}
await copyFrom(publicBundleDir, 'data/protocols/wetlab_endpoint_contract_v0.9.0.json', join(root, 'connector/src/core/wetlab-endpoint-contract.json'));
verifyDownloadLinks(new Map(allDownloadPaths.filter(p => !R2_ONLY_DOWNLOADS.has(p))
  .map(p => [p, stagedWrites.get(join(root, 'public/downloads', p))])));
stageWrite(sizesPath, JSON.stringify(sizes, null, 2) + '\n');
console.log(`staged ${allDownloadPaths.length - r2OnlyCount} static downloads + ${r2OnlyCount} R2-backed download(s) (public-bundle redacted)`);


// ---- Release numbers: version, counts, design scores ----

// Use the verified export and its pinned ranking bytes throughout this transaction.

const version = manifest.schema_version.match(/v\d+\.\d+\.\d+/)?.[0];
const date = blueprint.match(/\*\*Date:\*\*\s*(\d{4}-\d{2}-\d{2})/)?.[1] ?? registry.versioning?.baseline_release_date;
if (version !== evidence.draft.baseline_schema_version || date !== evidence.draft.baseline_release_date) {
  throw new Error('Science release version or date differs from the draft baseline.');
}

// The blueprint calls the five tests "gates", and splits test 2 into 2A and 2B.
const testOf = (gate) => gate.split('_')[0].replace('Gate', '');
const designIds = {
  ISLET1_CHASSIS_A_UNIVERSAL_LEAN_4LOCUS: 'A',
  ISLET1_CHASSIS_B_HLA_C_RETAINED_6LOCUS_HYPOTHESIS: 'B',
  BENCHMARK_1_SANA_UP421_HU2024_HIP: 'UP421',
  BENCHMARK_2_CRISPR_VIACYTE_VCTX210: 'BENCHMARK_2_PROXY',
  BENCHMARK_3_UNEDITED_MACROENCAPSULATED_VX264: 'VX264',
};

if (!Array.isArray(rankings.unscored_clinical_references) ||
    !['VCTX210', 'VCTX211'].every((product, i) =>
      rankings.unscored_clinical_references.some((r) => r.product === product && r.edits?.length === 4 + 2 * i &&
        !('score' in r || 'rank' in r)))) {
  throw new Error('Regenerate rankings with separate, unscored VCTX210 and VCTX211 records.');
}
// Bind the card scores to the same historical model rows as the table.
const historicalComparators = Object.fromEntries(
  registry.design_catalog.reference_track.core_3.map((row) => [row.canonical_id, row.historical_layer1_comparator]),
);
for (const id of ['B', 'X']) {
  const expected = historicalComparators[id];
  const slot = rankings.champion_challenger_portfolio?.slots?.[id];
  if (!expected?.combination_id || slot?.matched_combinatorial_search_id !== expected.combination_id) {
    throw new Error(`Wrong historical Layer 1 combination for ${id}`);
  }
}

const designs = rankings.ranked_candidate_architectures
  .filter((a) => designIds[a.architecture_id])
  .map((a) => {
    if (designIds[a.architecture_id] === 'B' &&
        a.matched_combinatorial_search_id !== historicalComparators.B.combination_id) {
      throw new Error('Historical B1 ranking identity mismatch');
    }
    const children = a.utility_pediatric_early_onset_t1d;
    const adults = a.utility_adult_onset_lada;
    return {
      id: designIds[a.architecture_id],
      rank: a.global_rank_among_all_combinations,
      edits: a.genomic_locus_edit_count_K,
      baseEdits: a.base_edit_count_B,
      composite: a.composite_series_system_utility,
      children: children.series_system_joint_survival_probability,
      adults: adults.series_system_joint_survival_probability,
      weakestTest: testOf(children.limiting_bottleneck_gate),
      tests: Object.fromEntries(Object.entries(children.gate_scores).map(([g, v]) => [testOf(g), v])),
    };
  });

// Design X is the grid challenger beside the two named architectures. It has no architecture entry of its own,
// so it is read from the champion-challenger portfolio and its matching entry in the evaluated stacks, and shown in rank order.
const xSlot = rankings.champion_challenger_portfolio?.slots?.X;
const xStack = xSlot && rankings.all_evaluated_combinatorial_stacks?.find((s) => s.combination_id === xSlot.matched_combinatorial_search_id);
if (xStack) {
  const children = xStack.utility_pediatric_early_onset_t1d;
  const adults = xStack.utility_adult_onset_lada;
  designs.push({
    id: 'X',
    rank: xStack.global_rank_among_all_combinations,
    edits: xStack.total_genomic_cuts_K,
    baseEdits: xStack.total_base_edits_B,
    composite: xStack.composite_series_system_utility,
    children: children.series_system_joint_survival_probability,
    adults: adults.series_system_joint_survival_probability,
    weakestTest: testOf(children.limiting_bottleneck_gate),
    tests: Object.fromEntries(Object.entries(children.gate_scores).map(([g, v]) => [testOf(g), v])),
  });
  designs.sort((x, y) => x.rank - y.rank);
}

for (const id of ['B', 'X']) {
  const source = historicalComparators[id];
  const row = designs.find((design) => design.id === id);
  if (!row || row.edits !== source.K || row.baseEdits !== source.B ||
      row.rank !== source.layer1_grid_rank || row.composite !== source.layer1_composite_score ||
      row.children !== source.layer1_child_score || row.adults !== source.layer1_adult_score) {
    throw new Error(`Historical Layer 1 scores disagree for ${id}`);
  }
}

const spread = rankings.direct_output_logit_sensitivity_and_variance_decomposition
  .uniform_grid_pooled_pediatric_gate_logit_variance_decomposition;
const total = round(spread.structural_share_of_total_variance * 100, 2);
const overlap = round(spread.twice_covariance_share_of_total_variance * 100, 2);
const findings = round(spread.empirical_gene_signal_share_of_total_variance * 100, 2);

// The Stage-0 molecular spec carries tags from the review rounds that shaped it: a round tag at the end of a key name (for example
// `_xyz_r2`), and in text a decision or finding id (`[DEC-123]`, `R9-S1-L3A-01`) or a round tag on a status word. None means anything
// to a reader and nothing reads them by name, so the copy leaves them off. Two keys that become the same stop the sync.
const tidyText = (s) =>
  s
    .replace(/;\s*R\d+-S\d+-[A-Z0-9-]+(?:\s*\[DEC-\d+\])?/g, '') // "; R9-S1-L3A-01 [DEC-077]"
    .replace(/;\s*DEC-\d+(?=\))/g, '') // "; DEC-078)"
    .replace(/\s*\[DEC-\d+\]/g, '') // " [DEC-077]"
    .replace(/(?<=[A-Z])_[A-Z]+\d*_R\d+\b/g, ''); // "LIVE_EVALUATOR_DERIVED_XYZ31_R3"
const withoutReviewTags = (value, path = 'molecular spec') => {
  if (typeof value === 'string') return tidyText(value);
  if (Array.isArray(value)) return value.map((v, i) => withoutReviewTags(v, `${path}[${i}]`));
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, v] of Object.entries(value)) {
    const clean = key.replace(/_[a-z]+\d*_r\d+$/, '');
    if (Object.hasOwn(out, clean)) throw new Error(`Two keys in ${path} become "${clean}" once the review-round tag is dropped.`);
    out[clean] = withoutReviewTags(v, `${path}.${clean}`);
  }
  return out;
};

const artifacts = manifest.artifacts;
const openTrackPath = join(root, 'src/data/openTrack.ts');
if (existsSync(openTrackPath)) {
  const { openRouteExample } = await import(pathToFileURL(openTrackPath).href);
  const receipt = evidence.receipt;
  if (openRouteExample.sourceHash !== evidence.receiptSha256) {
    throw new Error(`openRouteExample.sourceHash (${openRouteExample.sourceHash}) does not match pinned IIP-0085 receipt (${evidence.receiptSha256})`);
  }
  const byId = new Map((receipt.six_arms ?? []).map((arm) => [arm.arm_id, arm]));
  if (openRouteExample.rows.length !== 6 || byId.size !== 6) {
    throw new Error(`openRouteExample must join all 6 IIP-0085 arms by ID (got ${openRouteExample.rows.length} vs ${byId.size})`);
  }
  const ginsHeld = receipt.epistemic_locks?.active_gy036_gins_credit === 'HELD_PENDING_GATE_37_GINS';
  const seenIds = new Set();
  for (const row of openRouteExample.rows) {
    const arm = byId.get(row.id);
    if (!arm) throw new Error(`openRouteExample arm ${row.id} not found in IIP-0085 receipt`);
    if (seenIds.has(row.id)) throw new Error(`openRouteExample duplicate arm ID ${row.id}`);
    seenIds.add(row.id);
    if (row.home !== arm.six_home_route) {
      throw new Error(`openRouteExample assigned route for ${row.id} (${row.home}) differs from receipt (${arm.six_home_route})`);
    }
    const expectedHeld = row.id === 'Auto-GINS-Open' && ginsHeld;
    if (row.held !== expectedHeld) {
      throw new Error(`openRouteExample held flag for ${row.id} (${row.held}) differs from receipt (${expectedHeld})`);
    }
    const prod = row.factors.reduce((a, b) => a * b, 1) * 100;
    if (Math.abs(prod - row.singlePct) > 1e-9) {
      throw new Error(`openRouteExample singlePct for ${row.id} (${row.singlePct}) differs from factor product (${prod})`);
    }
  }
}
const release = {
  source_manifest_sha256: createHash('sha256').update(await readFile(join(publicBundleDir, 'manifest.json'))).digest('hex'),
  source_ranking_sha256: manifest.artifacts['data/extracted/islet1_candidate_stack_rankings.json'].sha256,
  source_ceg_sha256: manifest.artifacts['data/extracted/context_evidence_graph_v1.json']?.sha256 ?? null,
  source_expanded_ceg_sha256: manifest.artifacts[expandedPath].sha256,
  source_registry_sha256: sourceRegistrySha256,
  source_iip0085_sha256: evidence.receiptSha256,
  specRevision: evidence.draft,
  gate52Checks: evidence.gate52,
  open80HurdleUnionsPct: evidence.unions,
  // Only the grid slots and the Stage-0 molecular spec are read (by this script and the connector). The rest of the portfolio, an
  // internal review registry, is not copied into the public repository.
  champion_challenger_portfolio: rankings.champion_challenger_portfolio
    ? {
        slots: withoutReviewTags(rankings.champion_challenger_portfolio.slots, 'slots'),
        blueprint_x_stage0_molecular_challenger_spec: withoutReviewTags(rankings.champion_challenger_portfolio.blueprint_x_stage0_molecular_challenger_spec),
      }
    : null,
  version,
  date,
  baselineSchemaVersion: registry.versioning.baseline_schema_version,
  draftRevision: registry.versioning.draft_revision,
  lastUpdated: registry.versioning.last_updated,
  latestIip: registry.versioning.latest_iip,
  latestDecision: registry.versioning.latest_decision,
  publishedDesignsTotal: registry.counts.published_designs_total,
  counts: {
    studies: manifest.counts.extracted_studies_total,
    arms: manifest.counts.extracted_arms_total,
    findings: manifest.counts.extracted_atomic_effects_total,
    scoringInGraph: scoringInGraph(manifest.artifacts, manifest.counts.extracted_studies_total, libraryRows),
    cegRecords: measured.studies,
    cegContexts: measured.arms,
    cegEndpoints: measured.outcomes,
    cegEvidenceLinks: measured.edges,
    cegBibliography: measured.publications,
    cegDescriptiveReports: measured.reports,
    cegDescribed: measured.findings,
    cegDescriptiveSources: reports.filter(row => row.outcomes.some(item => item.text)).length,
    cegRestricted: measured.restricted,
    cegScreened: manifest.counts.ceg_screened_records_total,
    cegStudies: manifest.counts.ceg_studies_total,
    cegEmpiricalStudies: manifest.counts.ceg_empirical_primary_studies_total ?? manifest.counts.ceg_studies_total,
    cegNonEmpiricalStudies:
      manifest.counts.ceg_studies_total - (manifest.counts.ceg_empirical_primary_studies_total ?? manifest.counts.ceg_studies_total),
    cegArms: manifest.counts.ceg_arms_total,
    cegOutcomes: manifest.counts.ceg_outcomes_total,
    cegLinks: manifest.counts.ceg_blueprint_links_total,
    designs: rankings.total_valid_combinatorial_stacks_evaluated,
    feasible: rankings.total_feasible_unblocked_stacks,
    blocked: rankings.total_graveyard_blocked_stacks,
    graveyardRules: manifest.counts.graveyard_public_cards_total ?? manifest.counts.graveyard_entries_total,
    graveyardGridRules: manifest.counts.graveyard_entries_total,
    graveyardOffGridRules: manifest.counts.graveyard_offgrid_guardrails_total ?? 0,
    pinnedFiles: Array.isArray(artifacts) ? artifacts.length : Object.keys(artifacts).length,
    // Layers 2 to 5 of the blueprint.
    constructs: manifest.counts.layer2_construct_cassettes_total,
    dnaChanges: manifest.counts.layer2_alphagenome_avi_snvs_archived,
    experimentalStructures: manifest.counts.layer3_pdb_experimental_structures_verified,
    predictedStructures: manifest.counts.layer3_alphafold_structures_verified,
    proteinPairs: manifest.counts.layer3_immune_synapse_complexes_verified,
    guides: manifest.counts.layer5_crispr_guides_compiled,
    virtualPatients: manifest.counts.layer5_virtual_patients_simulated,
  },
  designs,
  unscoredClinicalReferences: rankings.unscored_clinical_references,
  steppingStones: (paretoSummary.controlled_stepping_stone_ladder ?? []).map((s) => ({
    id: s.step_id,
    label: s.label,
    whatChanged: s.what_changed,
    rank: s.rank,
    edits: s.K,
    baseEdits: s.B,
    unswitchedHold: s.unswitched_clinical_hold,
    composite: s.composite_score,
    children: s.child_score,
    adults: s.adult_score,
    weakestTest: s.weakest_test_child,
  })),
  paretoByEdits: (paretoSummary.pareto_frontier_by_edit_count_K ?? []).map((p) => ({
    edits: p.K,
    bestSwitchedRank: p.clinical_switched_best?.rank ?? null,
    bestSwitchedBaseEdits: p.clinical_switched_best?.B ?? null,
    bestSwitchedChildren: p.clinical_switched_best?.child_score ?? null,
    bestSwitchedComposite: p.clinical_switched_best?.composite_score ?? null,
    bestSwitchedWeakestTest: p.clinical_switched_best?.weakest_test_child ?? null,
    bestSwitchedId: p.clinical_switched_best?.combination_id ?? null,
    overallBestRank: p.overall_best.rank,
    overallBestComposite: p.overall_best.composite_score,
    overallBestUnswitchedHold: p.overall_best.unswitched_clinical_hold,
  })),
  priorSensitivity: paretoSummary.one_way_engineering_prior_sensitivity ?? {},
  // Share of variance across the 12,960 pooled paediatric gate-logit evaluations, rounded independently (sum may be 100.01%).
  variance: { assumptions: total, overlap, findings },
};
stageWrite(join(root, 'src/data/release.json'), JSON.stringify(release, null, 2) + '\n');
console.log(`staged release.json (${version} / ${release.draftRevision}, ${release.counts.studies} studies, ${release.counts.designs} designs)`);

// ---- Deterministic unified specification from src/data/spec-template.md + blueprint_spec_registry.json ----

const specTemplatePath = join(root, 'src/data/spec-template.md');
const specPath = join(root, 'src/content/blueprint-spec.md');
const specText = renderSpecFromTemplate(await readFile(specTemplatePath, 'utf8'), registry, { ...evidence, registrySha256: sourceRegistrySha256 });
stageWrite(specPath, specText);
console.log(`staged src/content/blueprint-spec.md from spec-template.md (${specText.trim().split(/\s+/).length} words)`);

// ---- Full citations for the blueprint specification ----
// Every paper cited in the specification is linked as [Author 2024](#ref-PMID). The details come from the
// repository's study records, src/data/references.extra.json, and pubmed_14_verified_esummary.json.

if (specText !== null) {
  const cited = [...new Set([...specText.matchAll(/#ref-(\d{5,9})/g)].map((m) => m[1]))];
  const extraPath = join(root, 'src/data/references.extra.json');
  const extra = existsSync(extraPath) ? await readJson(extraPath) : {};
  const references = {};
  for (const pmid of cited) {
    const record = join(repo, 'data/dossiers', `${pmid}.json`);
    if (existsSync(record)) {
      const d = JSON.parse((await readPinnedSource(repo, manifest, `data/dossiers/${pmid}.json`)).toString('utf8'));
      references[pmid] = {
        pmid,
        title: d.title,
        authors: d.authors?.length ? d.authors : extra[pmid]?.authors ?? [],
        journal: d.journal,
        year: d.pub_year,
        doi: d.doi,
      };
    } else if (extra[pmid]) {
      references[pmid] = { pmid, ...extra[pmid] };
    } else if (pubmed14Records[pmid]) {
      const r = pubmed14Records[pmid];
      const yearMatch = String(r.pubdate ?? '').match(/\d{4}/);
      references[pmid] = {
        pmid,
        title: r.title,
        authors: Array.isArray(r.authors) ? r.authors : [],
        journal: r.source ?? '',
        year: yearMatch ? Number(yearMatch[0]) : undefined,
        doi: '',
      };
    } else {
      console.warn(`No citation details for PMID ${pmid}. Add it to src/data/references.extra.json.`);
      references[pmid] = { pmid };
    }
  }
  validateCitationYears(specText, references);
  stageWrite(join(root, 'src/data/references.json'), JSON.stringify(references, null, 2) + '\n');
  console.log(`staged references.json (${cited.length} papers)`);
}

// Retire only files that the previous generated download index owned.
if (existsSync(sizesPath)) {
  const priorDownloads = await readJson(sizesPath);
  for (const rel of Object.keys(priorDownloads)) {
    if (!Object.hasOwn(sizes, rel)) {
      assertPublicDownload({ public_export_file_inventory: [rel] }, rel);
      stagedWrites.set(join(root, 'public/downloads', rel), null);
    }
  }
}

if (checkOnly) {
  const drifted = [];
  for (const [target, expectedBytes] of stagedWrites) {
    const rel = relative(root, target);
    const onDisk = existsSync(target) ? await readFile(target) : null;
    if (expectedBytes === null) {
      if (onDisk !== null) drifted.push(`${rel} (should be removed)`);
    } else if (onDisk === null) {
      drifted.push(`${rel} (missing on disk)`);
    } else if (!onDisk.equals(expectedBytes)) {
      drifted.push(`${rel} (differs from synced output)`);
    }
  }
  if (drifted.length > 0) {
    console.error(`sync-data --check FAILED (${drifted.length} drifted file(s)):\n- ${drifted.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    console.log(`sync-data --check OK (${stagedWrites.size} staged files match disk byte-for-byte)`);
  }
} else {
  await publishFiles(root, stagedWrites, { lock: syncLock });
  console.log(`published ${stagedWrites.size} files from one verified science export`);
}
} finally {
  try {
    if (syncWorkspace) await rm(syncWorkspace, { recursive: true, force: true });
  } finally {
    syncLock?.release();
  }
}
