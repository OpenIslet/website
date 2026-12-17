// Structured data for /therapeutics and the embedded OpenIslet Foundry 3D explorer.
// Every quantitative metric, gate verdict, MD readout, Component 2 audit, Boltz-2.1 check,
// file size, and SHA-256 digest is derived directly from src/data/foundry-v1.3-snapshot.json,
// generated from the locked, SHA-256-verified clean-room v1.3 release bundle (public/therapeutics/v1.3/).
import snapshot from './foundry-v1.3-snapshot.json';

export type VerdictTone = 'pass' | 'warn' | 'block';

export interface RegisteredGateRow {
  gate: string;
  plainLabel: string;
  threshold: string;
  observed: string;
  result: string;
  tone: VerdictTone;
}

export interface MdRunRow {
  id: string;
  label: string;
  program: string;
  cohort: string;
  openmmVersion: string;
  seed: string;
  rmsdA: number;
  vsInputRmsdA: number | null;
  maxRmsdA: number;
  pepRetentionPct: number | null;
  livePepContacts: number;
  strippedHeterogens: string[];
  passed: boolean;
  tone: VerdictTone;
  verdictLabel: string;
  note: string;
  traceHref: string;
}

export interface ViewerMetricPill {
  k: string;
  v: string;
  status: 'good' | 'warn' | 'fail';
}

export interface ViewerStructure {
  id: string;
  tabLabel: string;
  shortLabel: string;
  program: string;
  title: string;
  subtitle: string;
  binderSeq: string;
  cifUrl: string;
  metrics: ViewerMetricPill[];
  chains: Array<{ chain: string; color: string; name: string }>;
  surfaceChains: string[];
  hasGlycans?: boolean;
  hasMagnesium?: boolean;
  focusSpec: {
    sticks: Array<{ chain: string; resi: number[]; color: string }>;
    labels: Array<{ chain: string; resi: number; text: string; bg: string }>;
    zoomSel: Record<string, unknown>;
  };
  notes: string;
}

export interface CocktailComponent {
  id: string;
  label: string;
  leadCode: string;
  target: string;
  tabId: string;
  gateSummary: string;
  sequence: string;
  developability: Array<{ label: string; value: string }>;
  note: string;
}

export interface ProgramProfile {
  id: 'shield' | 'sort' | 'guard';
  name: string;
  nickname: string;
  leadCode: string;
  tabId: string;
  stageBadge: string;
  blueprintHurdle: string;
  labOutlookLabel: string;
  statusLabel: string;
  statusTone: VerdictTone;
  plainSummary: string;
  labChances: string;
  whatItDoes: string;
  positives: string[];
  negatives: string[];
  whatThisMeansForIslet1: {
    ifItWorks: string;
    gapsToAddress: string;
    wetLabNext: string;
  };
  cocktailComponents?: CocktailComponent[];
  sequence: string;
  developability: Array<{ label: string; value: string }>;
  citations: Array<{ label: string; pmid: string }>;
  wetLabProtocol: {
    goal: string;
    firstAssay: string;
    decisiveControls: string;
    goNoGo: string;
  };
}

export interface DownloadItem {
  name: string;
  what: string;
  path: string;
  href: string;
  sizeLabel: string;
  format: string;
  externalView?: boolean;
}

export interface DownloadGroup {
  id: string;
  title: string;
  lead: string;
  items: DownloadItem[];
}

const BUNDLE_BASE = '/therapeutics/v1.3';

const devMap = Object.fromEntries(snapshot.developability.map((d) => [d.name, d]));
const mdMap = Object.fromEntries(snapshot.mdSummary.map((m) => [m.name, m]));
const gateMap = Object.fromEntries(snapshot.registeredGates.map((g) => [g.gate, g]));
const fs = snapshot.fourSeed as Record<string, any>;
const sortKs = snapshot.sortKillshot;
const collCohorts = snapshot.overlays.collagen_2m32_full_heavy_atom_audit.cohorts;
const thbd1dx5 = snapshot.overlays.thbd_1dx5_4copy_exact;
const comp2 = snapshot.comp2V13;

function verdictTone(verdict: string): VerdictTone {
  const v = verdict.toUpperCase();
  if (v.startsWith('PASS')) return 'pass';
  if (v.startsWith('FAIL')) return 'block';
  return 'warn';
}

function pillStatus(verdict: string): 'good' | 'warn' | 'fail' {
  const v = verdict.toUpperCase();
  if (v.startsWith('PASS')) return 'good';
  if (v.startsWith('FAIL')) return 'fail';
  return 'warn';
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(2)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function fileSizeOf(relPath: string): string {
  const sizes = snapshot.fileSizes as Record<string, number>;
  const n = sizes[relPath];
  if (typeof n !== 'number') {
    throw new Error(`Missing file size in foundry-v1.3-snapshot.json for ${relPath}`);
  }
  return formatBytes(n);
}

function mdPill(name: string, directionalNeg = false): { text: string; status: 'good' | 'warn' | 'fail' } {
  const row = mdMap[name];
  const passed = Boolean(row.pass_md_gate);
  const tag = passed ? 'PASS' : 'FAIL';
  if (directionalNeg) {
    const pct = row.pep_retention !== null ? (row.pep_retention * 100).toFixed(1) : '?';
    return {
      text: `${tag} (n=1) · ${row.binder_rmsd_A.toFixed(2)} Å · ${pct}% native (${row.final_live_pep_atom_contacts} live)`,
      status: 'warn',
    };
  }
  if (row.pep_retention !== null) {
    return {
      text: `${tag} (n=1) · ${row.binder_rmsd_A.toFixed(2)} Å · ${(row.pep_retention * 100).toFixed(1)}% pep`,
      status: passed ? 'good' : 'fail',
    };
  }
  return {
    text: `${tag} (n=1) · ${row.binder_rmsd_A.toFixed(2)} Å (gate <=3.5 Å)`,
    status: passed ? 'good' : 'fail',
  };
}

export const releaseMeta = {
  version: snapshot.version,
  releaseDate: snapshot.releaseDate,
  manifestSha256: snapshot.manifestSha256,
  fileCount: snapshot.fileCount,
  panelCounts: snapshot.panelCounts,
  boltz21ComplexCount: snapshot.boltz21V12.n_complexes,
  boltz21ModelCount: snapshot.boltz21V12.n_models,
  protenixCheckpointSha256: snapshot.provenance.runtime_lineage.protenix.checkpoint_sha256_verified_r2_and_v1_3,
  boltzVersion: snapshot.provenance.runtime_lineage.boltz2.verified_r2_qf09_pi2_version,
  openfold3Version: '0.5.1 (OpenBind-0)',
  openmmVersion: snapshot.provenance.runtime_lineage.openmm_md.openmm_version_r2_and_v1_3,
  bundleBase: BUNDLE_BASE,
  standaloneViewerHref: '/therapeutics/viewer.html',
  noticesHref: `${BUNDLE_BASE}/THIRD_PARTY_NOTICES.txt`,
  licenseHref: `${BUNDLE_BASE}/LICENSE.txt`,
  manifestHref: `${BUNDLE_BASE}/SHA256SUMS.txt`,
  redteamLogHref: `${BUNDLE_BASE}/REDTEAM_RESPONSE_LOG_V1_3.md`,
  v12RedteamLogHref: `${BUNDLE_BASE}/REDTEAM_RESPONSE_LOG_V1_2.md`,
  v11RedteamLogHref: `${BUNDLE_BASE}/REDTEAM_RESPONSE_LOG.md`,
} as const;

export interface Boltz21AuditRow {
  id: string;
  program: string;
  label: string;
  role: string;
  keyScore: string;
  interfaceReadout: string;
  caveat: string;
  tone: VerdictTone;
}

const b21Jobs = snapshot.boltz21V12.jobs as Record<string, any>;
const b21Range = (samples: any[], key: string, digits = 2, suffix = ''): string => {
  const vals = samples.map((s) => s[key]).filter((v) => typeof v === 'number');
  if (!vals.length) return 'n/a';
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const fmt = (n: number) => (digits === 0 ? String(Math.round(n)) : n.toFixed(digits));
  return lo === hi ? `${fmt(lo)}${suffix}` : `${fmt(lo)}–${fmt(hi)}${suffix}`;
};

export const boltz21AuditRows: Boltz21AuditRow[] = [
  {
    id: 'V12_02_SHIELD_DQ8trans_HIP11',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'DQ8-trans + HIP11 (on-target)',
    role: 'Primary on-target',
    keyScore: `bind ${b21Jobs.V12_02_SHIELD_DQ8trans_HIP11.binding_confidence.toFixed(3)} · pLDDT ${b21Range(b21Jobs.V12_02_SHIELD_DQ8trans_HIP11.samples, 'binder_plddt', 1)}`,
    interfaceReadout: `${b21Range(b21Jobs.V12_02_SHIELD_DQ8trans_HIP11.samples, 'pep_contacts', 0)} pep contacts (${b21Range(b21Jobs.V12_02_SHIELD_DQ8trans_HIP11.samples, 'pep_share_pct', 1, '%')}) · iPAE ${b21Range(b21Jobs.V12_02_SHIELD_DQ8trans_HIP11.samples, 'ipae_D_pep', 2, ' Å')} · 0/3 clashes`,
    caveat: '2-residue peptide register flip vs v1.1 Protenix (6.33–6.64 Å pep RMSD; 4.90–5.26 Å binder RMSD)',
    tone: 'warn',
  },
  {
    id: 'V12_01_SHIELD_DQ25_HIP11',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'DQ2.5 + HIP11 (on-target)',
    role: 'Primary on-target',
    keyScore: `bind ${b21Jobs.V12_01_SHIELD_DQ25_HIP11.binding_confidence.toFixed(4)} · pLDDT ${b21Range(b21Jobs.V12_01_SHIELD_DQ25_HIP11.samples, 'binder_plddt', 1)}`,
    interfaceReadout: `${b21Range(b21Jobs.V12_01_SHIELD_DQ25_HIP11.samples, 'pep_contacts', 0)} pep contacts (${b21Range(b21Jobs.V12_01_SHIELD_DQ25_HIP11.samples, 'pep_share_pct', 1, '%')}) · H1 1–20 agrees 1.04–1.82 Å vs Protenix · 0/3 clashes`,
    caveat: 'Absolute non-binding classifier call (2.6%); full binder still tilts 7.60–8.59 Å vs Protenix',
    tone: 'warn',
  },
  {
    id: 'V12_03_SHIELD_DQ25_gluteninL1',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'DQ2.5 + glutenin_L1 (v1.1 off-target)',
    role: 'Flagged off-target',
    keyScore: `bind ${b21Jobs.V12_03_SHIELD_DQ25_gluteninL1.binding_confidence.toFixed(5)}`,
    interfaceReadout: `0 pep contacts (0.0%) · iPAE(D↔pep) ${b21Range(b21Jobs.V12_03_SHIELD_DQ25_gluteninL1.samples, 'ipae_D_pep', 2, ' Å')}`,
    caveat: 'Confounded by +1 peptide register shift vs Protenix — bench test still required',
    tone: 'warn',
  },
  {
    id: 'V12_04_SHIELD_DQ25_SelfIGKV2',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'DQ2.5 + Self_IGKV2_EAED (v1.1 off-target)',
    role: 'Flagged off-target',
    keyScore: `bind ${b21Jobs.V12_04_SHIELD_DQ25_SelfIGKV2.binding_confidence.toFixed(5)}`,
    interfaceReadout: `0 pep contacts (0.0%) · iPAE(D↔pep) ${b21Range(b21Jobs.V12_04_SHIELD_DQ25_SelfIGKV2.samples, 'ipae_D_pep', 2, ' Å')}`,
    caveat: 'Confounded by −1 register shift moving EAED out of frame — does not clear EAED cross-reactivity',
    tone: 'warn',
  },
  {
    id: 'V12_05_SHIELD_DQ8trans_Cpep',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'DQ8-trans + C-peptide N-term (v1.1 off-target)',
    role: 'Flagged off-target',
    keyScore: `bind ${b21Jobs.V12_05_SHIELD_DQ8trans_Cpep.binding_confidence.toFixed(5)}`,
    interfaceReadout: `0 pep contacts (0.0%) · MHC-stalk iPAE ${b21Range(b21Jobs.V12_05_SHIELD_DQ8trans_Cpep.samples, 'ipae_D_DQb', 2, ' Å')}`,
    caveat: 'Reveals v1.1 Protenix 0.580 hit was an N→C backwards peptide pose; Boltz-2.1 parks on DQβ stalk',
    tone: 'warn',
  },
  {
    id: 'V12_06_SHIELD_DQ25_CLIP1_neg',
    program: 'Islet-SHIELD (Comp. 1)',
    label: 'Controls: CLIP1 · Scrambled NULL · Folded AAA',
    role: '3 negative controls (9 models)',
    keyScore: `bind ${Math.min(b21Jobs.V12_06_SHIELD_DQ25_CLIP1_neg.binding_confidence, b21Jobs.V12_07_SHIELD_NULL_DQ25_HIP11.binding_confidence, b21Jobs.V12_12_SHIELD_AAA_DQ25_HIP11.binding_confidence).toFixed(5)}–${Math.max(b21Jobs.V12_06_SHIELD_DQ25_CLIP1_neg.binding_confidence, b21Jobs.V12_07_SHIELD_NULL_DQ25_HIP11.binding_confidence, b21Jobs.V12_12_SHIELD_AAA_DQ25_HIP11.binding_confidence).toFixed(5)}`,
    interfaceReadout: '0% pep contacts on CLIP1 & AAA (0–1.7% on NULL)',
    caveat: 'Calibration warning: unfolded NULL (pLDDT 32.5–36.5) still hits MHC iPAE 1.91–2.01 Å and pep iPAE 4.47–4.72 Å',
    tone: 'warn',
  },
  {
    id: 'V12_08_SORT_ITGA1_3xMan3_Mg',
    program: 'Islet-SORT',
    label: 'WT ITGA1 + 3×Man3GlcNAc2 + Mg²⁺ + t003_seq10',
    role: 'On-target + N317Q',
    keyScore: `prot iPTM ${b21Range(b21Jobs.V12_08_SORT_ITGA1_3xMan3_Mg.samples, 'protein_iptm', 3)} (N317Q ${b21Range(b21Jobs.V12_13_SORT_N317Q_2xMan3_Mg.samples, 'protein_iptm', 3)})`,
    interfaceReadout: `0/3 prot · 0/3 glycan clashes (min ${b21Range(b21Jobs.V12_08_SORT_ITGA1_3xMan3_Mg.samples, 'min_gly_dist_A', 2, ' Å')}) · iPAE ${b21Range(b21Jobs.V12_08_SORT_ITGA1_3xMan3_Mg.samples, 'ipae_A_B', 2, ' Å')}`,
    caveat: 'N317Q improves Boltz-2.1 confidence (opposite to Protenix); Cα RMSD 3.70–4.32 Å vs Protenix; binding_confidence unavailable for ion/glycan inputs',
    tone: 'warn',
  },
  {
    id: 'V12_09_SORT_ITGA2_1xMan3_Mg',
    program: 'Islet-SORT',
    label: 'Paralog ITGA2 & t003_seq3-matched NULL',
    role: 'Specificity controls (6 models)',
    keyScore: `ITGA2 ${b21Range(b21Jobs.V12_09_SORT_ITGA2_1xMan3_Mg.samples, 'protein_iptm', 3)} · NULL ${b21Range(b21Jobs.V12_10_SORT_NULL_ITGA1_3xMan3_Mg.samples, 'protein_iptm', 3)}`,
    interfaceReadout: `ITGA2 iPAE ${b21Range(b21Jobs.V12_09_SORT_ITGA2_1xMan3_Mg.samples, 'ipae_A_B', 2, ' Å')} · NULL iPAE ${b21Range(b21Jobs.V12_10_SORT_NULL_ITGA1_3xMan3_Mg.samples, 'ipae_A_B', 2, ' Å')}`,
    caveat: 'ITGA2 sample 0 outscores all 3 WT ITGA1 samples on iptm/iPAE/iPDE/pLDDT via Glu71–Mg²⁺ (2.54 Å) — confirms small-batch bench screening',
    tone: 'block',
  },
  {
    id: 'V12_11_GUARD_THBD_M406L_Thrombin_Ca_2xNAG',
    program: 'Islet-GUARD',
    label: 'THBD M406L / WT / M406I (+Ca²⁺) & M406L (−Ca²⁺)',
    role: '4-arm triad + ablation (12 models)',
    keyScore: `12/12 native Exosite-I · M406L +Ca²⁺ EGF5 ${b21Range(b21Jobs.V12_11_GUARD_THBD_M406L_Thrombin_Ca_2xNAG.samples, 'egf5_rmsd_1dx5_MI_A', 2, ' Å')}`,
    interfaceReadout: `M406L −Ca²⁺ also 3/3 native (EGF5 ${b21Range(b21Jobs.V12_16_GUARD_THBD_M406L_Thrombin_noCa_2xNAG.samples, 'egf5_rmsd_1dx5_MI_A', 2, ' Å')}) · 0/12 clashes · Pos 44 ${b21Range(b21Jobs.V12_11_GUARD_THBD_M406L_Thrombin_Ca_2xNAG.samples, 'pos44_min_to_thrombin_A', 2, ' Å')} from thrombin`,
    caveat: 'Minus-Ca²⁺ ablation proves 3/3 native convergence is mainly a Boltz-2.1 engine effect; Ca²⁺ modestly tightens full-chain RMSD (4.47–4.92 vs 4.45–6.37 Å)',
    tone: 'pass',
  },
];

const gatePlainLabels: Record<string, string> = {
  'Boltz-2 iPTM (>=0.60)': 'What score did Boltz-2 give the interaction?',
  'Protenix iPTM (>=0.60)': 'How often did Protenix meet the score cutoff across the three HLA-DQ types?',
  'Cross-Engine Dock RMSD (<=3.5 A)': 'How closely do the two programs agree on the position of the whole binder?',
  'Peptide-Contact Share (>=35%)': 'What share of contacts involve the HIP11 peptide?',
  'DQ-Beta Contact Share (<=90%)': 'What share of contacts involve the HLA-DQ beta wall?',
  'Seed Convergence (<=2.5 A CL)': 'How closely do the positions agree across independent runs?',
  'Off-Target Ceiling (<=0.25)': 'Did all tested self and decoy peptides meet the off-target ceiling?',
  'Celiac 6/6 Rejected (<=0.25)': 'Did all six gluten peptides meet the ceiling?',
  'Scrambled NULL & Folded AAA': 'How did the scrambled sequence and alanine controls score?',
  'Explicit 10 ns MD (HIP11, n=1)': 'How much contact remained during the 10 ns water simulation?',
};

export const registeredGates: RegisteredGateRow[] = snapshot.registeredGates.map((g) => ({
  gate: g.gate,
  plainLabel: gatePlainLabels[g.gate] ?? g.gate,
  threshold: g.threshold,
  observed: g.observed,
  result: g.result,
  tone: verdictTone(g.result),
}));

export const gateCounts = {
  total: registeredGates.length,
  pass: registeredGates.filter((g) => g.tone === 'pass').length,
  partial: registeredGates.filter((g) => g.tone === 'warn').length,
  fail: registeredGates.filter((g) => g.tone === 'block').length,
};

const comp2PlainLabels: Record<string, string> = {
  'Protenix-v1 4-Seed Native WT15 (>=0.60)': 'How many WT15 samples met the Protenix score cutoff?',
  '4-Seed Pose Convergence (<=2.5 A CL)': 'How closely do predicted positions agree across four seeds?',
  '6DFX T1D3 TCR Steric Overlap (>=70%)': 'How much does the model overlap the T1D3 receptor in 6DFX (a geometric proxy only)?',
  'DQ-Beta Wall Share (<=90%)': 'What share of contacts involve the HLA-DQ8 beta wall?',
  'Register-3 vs Equilibrium Register-2 Frame': 'Which peptide position does the model favour, Register-2 or Register-3?',
  'Peptide-Contact Share (>=35%)': 'What share of contacts involve InsB:9–23?',
  'HLA-DQ8 14-Peptide Off-Target Ceiling (<=0.25)': 'How many of 14 off-target peptides met the score ceiling?',
  'Negative Binder Controls (NULL & AAA8 <=0.25)': 'Did the scrambled and eight-alanine controls both meet the ceiling?',
  'Cross-Engine Pose Consensus (<=3.5 A)': 'How closely do Boltz-2 and OpenFold3 agree with the reference position and selectivity?',
  'Cocktail Compatibility (T006 + QF09_pI2 & Monomer)': 'Do the models predict pairing with itself or Component 1?',
  'Explicit-Solvent 10 ns OpenMM 8.6.1 MD (n=1)': 'How did contact retention compare for WT15 and CLIP1 in the 10 ns simulations?',
};

export const comp2RegisteredGates: RegisteredGateRow[] = comp2.registered_gates.map((g: any) => ({
  gate: g.gate,
  plainLabel: comp2PlainLabels[g.gate] ?? g.gate,
  threshold: g.threshold,
  observed: g.observed,
  result: g.result,
  tone: verdictTone(g.result),
}));

export const comp2GateCounts = {
  total: comp2RegisteredGates.length,
  pass: comp2RegisteredGates.filter((g) => g.tone === 'pass').length,
  partial: comp2RegisteredGates.filter((g) => g.tone === 'warn').length,
  fail: comp2RegisteredGates.filter((g) => g.tone === 'block').length,
};

export const mdRuns: MdRunRow[] = [
  {
    id: 'MD10ns_IsletSHIELD_DQ25_HIP11_QF09pI2',
    label: 'Islet-SHIELD Comp. 1 (QF09_pI2) + DQ2.5/HIP11 (on-target)',
    program: 'Islet-SHIELD',
    verdictLabel: 'PASS (n=1)',
    tone: 'pass',
    note: 'Single trajectory (n=1). Stayed docked with 68 live peptide-atom contacts at 10 ns (last-quarter range 51–78; 2.496 Å vs input).',
  },
  {
    id: 'MD10ns_IsletSHIELD_DQ25_CLIP1_QF09pI2_NEG',
    label: 'Islet-SHIELD Comp. 1 (QF09_pI2) + DQ2.5/CLIP1 (matched-start control)',
    program: 'Islet-SHIELD',
    verdictLabel: 'FAIL (n=1, directional)',
    tone: 'warn',
    note: 'Directionally supportive single trajectory: drifted 3.813 Å (4.048 Å vs input) and lost 99.2% of initial native residue pairs while keeping 21 live replacement contacts at 10 ns.',
  },
  {
    id: 'MD10ns_IsletSHIELD_Comp2_DQ8_InsB_WT15_T006',
    label: 'Islet-SHIELD Comp. 2 (T006) + DQ8/WT InsB:9–23 (on-target)',
    program: 'Islet-SHIELD',
    verdictLabel: 'FAIL (n=1 · 2.8 percentage points below cutoff)',
    tone: 'block',
    note: 'Backbone drift passed (2.748 Å after equilibration, 2.592 Å from input). WT15 mean contact retention over the last 25 frames was 67.2%, 2.8 percentage points (4.0% relative) below the 70.0% cutoff. The final frame was 70.0%. Matched CLIP1 averaged 72.56%.',
  },
  {
    id: 'MD10ns_IsletSHIELD_Comp2_DQ8_CLIP1_T006_NEG',
    label: 'Islet-SHIELD Comp. 2 (T006) + DQ8/CLIP1 (matched-start control)',
    program: 'Islet-SHIELD',
    verdictLabel: 'FAIL-CTRL (trapped · pass_md_gate: true)',
    tone: 'block',
    note: 'Did NOT separate from on-target over 10 ns: outperformed WT15 post-eq (2.527 Å, 72.56% retention over the last 25 frames, 131 live contacts, pass_md_gate: true) after a 30-clash grafted-start bounce (3.423 Å vs input) left it kinetically trapped.',
  },
  {
    id: 'MD10ns_IsletSHIELD_DQ25_HIP11_QF07',
    label: 'Islet-SHIELD QF07 + DQ2.5/HIP11 (superseded comparator)',
    program: 'Islet-SHIELD',
    verdictLabel: 'FAIL (R1)',
    tone: 'block',
    note: 'Failed the >=70% native peptide-contact retention gate (55.2% retained; 35 live contacts at 10 ns).',
  },
  {
    id: 'MD10ns_IsletSORT_CD49a_t003_s3',
    label: 'Islet-SORT t003_seq3 + ITGA1 (superseded sibling)',
    program: 'Islet-SORT',
    verdictLabel: 'FAIL (R1)',
    tone: 'block',
    note: 'Failed <=3.5 Å drift gate (4.442 Å). Round-1 setup stripped NAG, BMA and Mg²⁺ before solvation.',
  },
  {
    id: 'MD10ns_IsletGUARD_THBD_M406L',
    label: 'Islet-GUARD THBD M406L + Thrombin (benchmark)',
    program: 'Islet-GUARD',
    verdictLabel: 'FAIL (R1)',
    tone: 'block',
    note: 'Failed <=3.5 Å full-chain drift gate (5.487 Å; 2 NAG stripped, 0 Ca²⁺ modeled), though the final frame moved closer to crystal 1DX5 (EGF5 1.44–1.45 Å).',
  },
].map((meta) => {
  const row = mdMap[meta.id];
  return {
    id: meta.id,
    label: meta.label,
    program: meta.program,
    cohort: row.cohort,
    openmmVersion: String(row.openmm_version),
    seed: String(row.seed),
    rmsdA: row.binder_rmsd_A,
    vsInputRmsdA: row.binder_vs_input_rmsd_A,
    maxRmsdA: row.trace_max_binder_rmsd_A,
    pepRetentionPct: row.pep_retention !== null ? Math.round(row.pep_retention * 1000) / 10 : null,
    livePepContacts: row.final_live_pep_atom_contacts,
    strippedHeterogens: row.stripped_heterogens,
    passed: Boolean(row.pass_md_gate),
    tone: meta.tone,
    verdictLabel: meta.verdictLabel,
    note: meta.note,
    traceHref: `${BUNDLE_BASE}/${row.trace_file}`,
  };
});

// Precompute 1DX5 EGF5 and full-chain min/max directly from locked overlays JSON
const e5R1 = thbd1dx5.M406L_Protenix_R1_s101_s0.map((x) => x.egf5_rmsd_A);
const e5B2 = thbd1dx5.M406L_Boltz2_m1.map((x) => x.egf5_rmsd_A);
const e5Md = thbd1dx5.M406L_OpenMM_10ns_final.map((x) => x.egf5_rmsd_A);
const fMd = thbd1dx5.M406L_OpenMM_10ns_final.map((x) => x.full_rmsd_A);
const minMax = (arr: number[]) => `${Math.min(...arr).toFixed(2)}–${Math.max(...arr).toFixed(2)} Å`;

const devPi2 = devMap.IsletSHIELD_QF09_pI2;
const devT006 = devMap.IsletSHIELD_Comp2_T006;
const devS10 = devMap.IsletSORT_CD49a_t003_s10;
const devGuard = devMap.IsletGUARD_THBD_M406L;

export const programs: ProgramProfile[] = [
  {
    id: 'shield',
    name: 'Islet-SHIELD',
    nickname: 'The 2-component molecular blindfold',
    leadCode: '2-component cocktail · QF09_pI2 (58 aa) + T006 (56 aa)',
    tabId: 'qf09_pi2_dq25',
    stageBadge: 'Unvalidated combination · sustained use retired (GY-035)',
    blueprintHurdle: 'Blueprint Hurdle 3 — Autoimmune attack',
    labOutlookLabel: 'Lab outlook: Testable 2-protein cocktail · verify look-alikes & dimerization',
    statusLabel: `Computational hypothesis · Comp. 1 fails ${gateCounts.fail}/${gateCounts.total} · Comp. 2 fails ${comp2GateCounts.fail}/${comp2GateCounts.total}`,
    statusTone: 'warn',
    plainSummary:
      'A 2-protein co-formulated cocktail targeting both major T1D HLA-DQ windows — HIP11 on DQ2.5/DQ8-trans (Component 1) and native InsB:9–23 on DQ8 (Component 2); ancestry-stratified patient coverage requires an independently verified cohort denominator.',
    whatItDoes:
      'In type 1 diabetes, rogue T cells recognize beta-cell insulin fragments displayed on two main genetic HLA-DQ windows: HLA-DQ2.5/DQ8-trans presenting Hybrid Insulin Peptides (HIP11) and HLA-DQ8 presenting native Insulin B:9–23. Because one tiny binder cannot cleanly cap both without becoming sticky, Islet-SHIELD pairs two neutral-pI, cysteine-free miniproteins (QF09_pI2 + IsletSHIELD_Comp2_T006) in one cocktail to physically cover both TCR docking faces without shutting down the wider immune system.',
    labChances:
      'Both components are tiny (58 aa and 56 aa), cysteine-free, and inexpensive to synthesize together in E. coli — so a lab can test each half and the 1:1 mix in one plate. Component 1 (QF09_pI2) has stronger dual-engine support and passing 10 ns water MD, while Component 2 (T006) is a newer Protenix-v1 lead (12/12 met the score cutoff but only 9/12 were clash-free, 13/14 DQ8 off-targets below the ceiling) whose parent still disagrees on Boltz-2 and OpenFold3 and carries a homodimer flag. Including 5 shipped Component 2 polish/Register-3 comparators alongside QF09_pI2 gives a high-information first bench screen.',
    positives: [
      'Dual HLA-DQ window targeting: pairing Component 1 (DQ2.5 / DQ8-trans / DQ2.2 + HIP11) with Component 2 (DQ8 + native WT InsB:9–23) addresses both major T1D HLA-DQ presentation grooves (Erlich 2008; Noble & Valdes 2011; Noble & Erlich 2012; quantitative ancestry-stratified patient coverage withheld pending a defined cohort denominator).',
      'Component 1 (QF09_pI2) clears C-peptide on DQ2.5 (0.162), CD43 (0.169), IGKV3 (0.154), 3/3 viral controls, 5/6 celiac peptides, Boltz-2 0.957–0.974 (H1 1–20 agrees 1.41–1.44 Å), and 10 ns OpenMM MD (2.87 Å, 85.3% retention vs CLIP1 3.81 Å / 0.8%).',
      'Component 2 (T006) met the score criterion alone in 12/12 Protenix-v1 samples on native InsB:9–23 (0.871–0.887, best-3-seed CL 0.88 Å, 83–85% 6DFX T1D3 TCR overlap) and met the ceiling for 13/14 HLA-DQ8 off-targets (CLIP1 12/12 0.11–0.23, 5/5 MS-eluted human self 0.13–0.23, 3/3 viral, InsA, C-pep and two gluten peptides). A separate scrambled control scored 0.207 (NULL).',
      'Cocktail cross-pairing check (T006 + QF09_pI2): OpenFold3 0.5.1 (Apache-2.0) scores 3/3 clean non-heterodimerizing (0.193–0.203) and local Boltz-2 scores 2/3 <=0.20 (0.171 / 0.195 / 0.378); both components are 0 Cys and 0 NG/NS/DG/DS.',
    ],
    negatives: [
      'Component 1 open risks: 3 flagged look-alikes above 0.25 (glutenin_L1 0.823, Self_IGKV2_EAED 0.709, DQ8-trans + C-pep 0.580), whole-binder Boltz-2 tilt (5.88–7.90 Å), 31.1% (<35%) peptide share, and 1/4 detached DQ2.5 seed.',
      'Component 2 cross-engine disagreement: on parent T006, local Boltz-2 flips 180° (23.4 Å, CLIP1 0.938, DQ8-trans 0.983) and OpenFold3 0.5.1 ejects InsB while ranking CLIP1 (0.411–0.423) and glia-γ1a (sample 3 only, 0.325 and 2.32 Å binder RMSD vs Protenix T006 seed 303) higher; loop-repacked polish comparators (SH2_MP08 1.01–1.53 Å 5/5; SHIELD2_QQ 2.52–3.72 Å) recover the Boltz-2 pose at a cost to off-target selectivity or 4-seed convergence.',
      'Component 2 specificity, register & stability flags: 1/14 off-target miss (celiac DQ8-glia-γ1a 0.529), <35% peptide share (21.2–32.0%), 3/12 WT15 samples with 1–4 clashes, 5 Met / 3 Trp oxidation watch, Protenix homodimer signal (0.669; untested on Boltz-2/OpenFold3), Register-2 vs Register-3 Type-B/T1D3 risk (R3_shv2_stk1 shipped as comparator), and 10 ns MD retention miss (last 25 frames 67.2% vs 70.0% cutoff, with matched CLIP1 at 72.56%).',
    ],
    whatThisMeansForIslet1: {
      ifItWorks:
        'Even when beta cells knock out their own HLA Class II flags, host scavenger cells still display insulin fragments on host HLA-DQ2.5, DQ8-trans, and DQ8 (Idea Graveyard GY-010). Turning Islet-SHIELD into a 2-component cocktail addresses both HLA-DQ2.5/DQ8-trans and HLA-DQ8 presentation windows (ancestry-stratified patient coverage denominator pending independent verification) and hits both HIP11 and native InsB:9–23 outside the graft — easing Hurdle 3’s shared indirect autoimmunity ceiling without extra DNA edits.',
      gapsToAddress:
        'Verify that T006 stays monomeric alone and mixed with QF09_pI2 (SEC-MALS), settle the flagged look-alike peptides (Comp. 1: 3 peptides; Comp. 2: DQ8-glia-γ1a) and secondary-engine disagreement by SPR/BLI, and test native WT InsB:9–23 vs stabilized Register-3 mimotope binding.',
      wetLabNext:
        'Synthesize QF09_pI2 + IsletSHIELD_Comp2_T006 (plus the 5 shipped Component 2 polish/Register-3 comparators) in E. coli for Gate 30-SHIELD-SPR (IIP-0042 / IIP-0044): per-mixture SEC-MALS/DLS monomer and 1:1 co-formulation check, full SPR/BLI off-target selectivity panel, and rostered T1D donor blockade ahead of any optional Track-B low-dose ATG contingency.',
    },
    cocktailComponents: [
      {
        id: 'comp1',
        label: 'Component 1 · HLA-DQ2.5 / DQ8-trans / DQ2.2 + HIP11',
        leadCode: 'IsletSHIELD_QF09_pI2 · 58 aa',
        target: 'HLA-DQ2.5 & DQ8-trans + Hybrid Insulin Peptide 11 (HIP11)',
        tabId: 'qf09_pi2_dq25',
        gateSummary: `${gateCounts.pass} PASS · ${gateCounts.partial} PARTIAL · ${gateCounts.fail} FAIL (of ${gateCounts.total})`,
        sequence: devPi2.seq,
        developability: [
          { label: 'Length / MW', value: `${devPi2.len} aa · ${devPi2.mw_kda.toFixed(2)} kDa` },
          { label: 'Isoelectric point', value: `${devPi2.pI.toFixed(2)} local-pKa (EMBOSS 7.55)` },
          { label: 'Net charge (pH 7.4)', value: `${devPi2.net_charge_pH74.toFixed(2)}` },
          { label: 'Liabilities', value: `${devPi2.Cys} Cys · 0 NG/NS/DG/DS · ${devPi2.Met_positions.length} Met · 0 Trp` },
        ],
        note: 'Component 1 has 31 jobs and 186 distinct Protenix-v1 job/sample pairs. Other comparisons include local Boltz-2 and 10 ns OpenMM MD (PASS on HIP11 vs FAIL on CLIP1), and v1.2 Boltz-2.1.',
      },
      {
        id: 'comp2',
        label: 'Component 2 · HLA-DQ8 + native WT InsB:9–23',
        leadCode: 'IsletSHIELD_Comp2_T006 · 56 aa',
        target: 'HLA-DQ8 (DQA1*03:01/DQB1*03:02) + native human InsB:9–23 (SHLVEALYLVCGERG)',
        tabId: 'shield_comp2_t006',
        gateSummary: `${comp2GateCounts.pass} PASS · ${comp2GateCounts.partial} PARTIAL · ${comp2GateCounts.fail} FAIL (of ${comp2GateCounts.total})`,
        sequence: devT006.seq,
        developability: [
          { label: 'Length / MW', value: `${devT006.len} aa · ${devT006.mw_kda.toFixed(2)} kDa` },
          { label: 'Isoelectric point', value: `${devT006.pI.toFixed(2)} (identical on v1.1 & v1.3 pKa)` },
          { label: 'Net charge (pH 7.4)', value: `${devT006.net_charge_pH74.toFixed(2)}` },
          { label: 'Liabilities', value: `${devT006.Cys} Cys · 0 NG/NS/DG/DS · ${devT006.Met_positions.length} Met · ${devT006.Trp_positions.length} Trp` },
        ],
        note: '100% Tier-1 open-weights (BindCraft-V2, SolubleMPNN, Protenix-v1, local Boltz-2, OpenFold3 0.5.1, OpenMM 8.6.1). Ships with 5 comparators (SH2_MP01/06/08, SHIELD2_QQ, R3_shv2_stk1).',
      },
    ],
    sequence: devPi2.seq,
    developability: [
      { label: 'Cocktail format', value: '1:1 co-formulated mix · 58 aa (6.77 kDa) + 56 aa (6.49 kDa)' },
      { label: 'Isoelectric points', value: `Comp. 1: ${devPi2.pI.toFixed(2)} · Comp. 2: ${devT006.pI.toFixed(2)} (both near-neutral)` },
      { label: 'Heterodimer check', value: 'OpenFold3 3/3 PASS (0.193–0.203) · Boltz-2 2/3 <=0.20 · PTX 0.503' },
      { label: 'Monomer / oxidation watch', value: '0 Cys · 0 NG/NS/DG/DS · Comp. 2 PTX homodimer 0.669 · 5 Met / 3 Trp' },
    ],
    citations: [
      { label: 'Wiles et al., Front. Immunol. 2021 (HIP11)', pmid: '34113344' },
      { label: 'Bergseng et al., Immunogenetics 2015 (DQ self-peptides)', pmid: '25502872' },
      { label: 'Erlich et al., Diabetes 2008 (HLA-DQ8/DQ2 T1D risk)', pmid: '18252895' },
      { label: 'Noble & Valdes, Curr. Diab. Rep. 2011 — Genetics of the HLA region in the prediction of type 1 diabetes', pmid: '21912932' },
      { label: 'Noble & Erlich, Cold Spring Harb. Perspect. Med. 2012 — Genetics of type 1 diabetes', pmid: '22315720' },
    ],
    wetLabProtocol: {
      goal: 'Verify monomeric folding, non-aggregation in a 1:1 mix, and selective recombinant pMHC binding for both cocktail legs (DQ2.5/HIP11 and DQ8/native InsB:9–23).',
      firstAssay: 'Recombinant E. coli expression of QF09_pI2, IsletSHIELD_Comp2_T006, and the 5 Component 2 comparators -> SEC-MALS / DLS monomer & 1:1 cocktail check -> SPR/BLI titration on soluble DQ2.5/HIP11, DQ8-trans/HIP11, and DQ8/InsB:9–23.',
      decisiveControls: 'Comp. 1: Self_IGKV2_EAED, glutenin_L1, DQ8-trans/C-pep, CLIP1, folded AAA. Comp. 2: DQ8/CLIP1, DQ8-glia-γ1a, 6DFX p8E9E Register-3 mimotope (+ R3_shv2_stk1 comparator), NULL scramble, and folded AAA8.',
      goNoGo: 'Proceed to primary autoreactive CD4+ T-cell blockade only if SEC-MALS confirms clean monomers alone and mixed 1:1, and each leg hits sub-micromolar KD with >=100-fold selectivity over its flagged look-alikes and CLIP1.',
    },
  },
  {
    id: 'sort',
    name: 'Islet-SORT',
    nickname: 'The beta-cell magnet',
    leadCode: 't003_seq10 · 72 aa miniprotein',
    tabId: 'cd49a_t003_s10',
    stageBadge: 'Before transplant (manufacturing)',
    blueprintHurdle: 'Blueprint Hurdles 1 & 4 — Cell quality & oxygen load',
    labOutlookLabel: 'Lab outlook: Testable, higher risk · screen in a small batch',
    statusLabel: 'Isolated I-domain hypothesis · PARTIAL (2 seeds; sorting unmeasured)',
    statusTone: 'warn',
    plainSummary:
      'Small, animal-free affinity handle designed to grab CD49a on mature lab-grown beta cells so batches can be purified cleanly before transplant.',
    whatItDoes:
      'Differentiating stem cells into islets produces a mix of mature beta cells and immature passenger cells. Surface integrin CD49a (ITGA1) marks mature insulin-producing cells; Islet-SORT is a 72-aa cysteine-free binder built to clear CD49a’s three bulky native sugar trees for bead or column sorting.',
    labChances:
      'Testable, but higher risk — best screened as part of a small batch. Clearing all three 5-sugar trees on CD49a with 6/6 positive models shows t003_seq10 could bind, but elevated scores on the scrambled dummy control and close cousin ITGA2 (where v1.2 Boltz-2.1 sample 0 actually outscored WT ITGA1 via Glu71–Mg²⁺) mean specificity is not clean yet. A lab should synthesize 5–10 sibling variants (including t003_seq10) in one inexpensive binding screen.',
    positives: [
      'Removed the NG65 deamidation weak spot present in sibling t003_seq3, leaving a clean 72-aa cysteine-free scaffold with zero NG/NS/DG/DS liabilities.',
      'Cleared all three bulky 5-sugar native N-glycan trees (Man3GlcNAc2) on wild-type human CD49a with 0/6 glycan clashes on Protenix-v1 (min 2.53 Å) and 0/3 on Boltz-2.1.',
      'Cleared the 0.60 binding threshold on 6/6 Protenix-v1 models (mean iPTM 0.739, range 0.652–0.790) with 1/6 protein clashes.',
    ],
    negatives: [
      'Pose convergence is unproved: only 2 seeds were run, and seed 202 shifts 5.2–5.6 Å (2/6) and 16.9 Å (1/6, Cα RMSD 19.8 Å) from seed 101; Boltz-2.1 differs by 3.70–4.32 Å.',
      'Conflicting sugar dependence: removing Asn317 (N317Q) lowers Protenix-v1 (0.739 → 0.589) but raises Boltz-2.1, flagging a mandatory +/- PNGase-F check.',
      'Inconclusive specificity: cousin ITGA2 (0.526 Protenix; Boltz-2.1 sample 0 beats WT ITGA1 via Glu71–Mg²⁺ at 2.54 Å) and seq3-matched NULL (0.533) exceed 0.25, and NULL overlaps 2M32 collagen (34.9–55.7%).',
      'Modeled on the isolated I-domain only — full α1β1 receptor access on intact cells and live sorting are unmeasured.',
    ],
    whatThisMeansForIslet1: {
      ifItWorks:
        'Donor stem-cell arms (Designs A, B, X, and Y) already sit near the 88% clinical baseline on Hurdle 1, so sorting purity helps patient-derived autologous Design D (currently 62% on Hurdle 1) most. Across all five Blueprint arms, leaving oxygen-wasting non-beta passenger cells behind also eases Hurdle 4 oxygen demand inside crowded grafts without full antibodies.',
      gapsToAddress:
        'Prove selectivity over cousin CD49b (ITGA2), test whether binding depends on the Asn317 sugar tree, and confirm access on full α1β1 on live beta cells.',
      wetLabNext:
        'Screen a small 5–10 candidate batch (including t003_seq10) by BLI/SPR against mammalian-glycosylated ITGA1 vs ITGA2 (+/- PNGase-F) before live SC-islet sorting.',
    },
    sequence: devS10.seq,
    developability: [
      { label: 'Length / MW', value: `${devS10.len} aa · ${devS10.mw_kda.toFixed(2)} kDa` },
      { label: 'Isoelectric point', value: `${devS10.pI.toFixed(2)} (local-pKa)` },
      { label: 'Net charge (pH 7.4)', value: `+${devS10.net_charge_pH74.toFixed(2)}` },
      { label: 'Liabilities', value: `${devS10.Cys} Cys · 0 NG/NS · 0 DG/DS · ${devS10.Met_positions.length} Met` },
    ],
    citations: [],
    wetLabProtocol: {
      goal: 'Determine whether t003_seq10 binds intact human CD49a/α1β1 integrin selectively over CD49b (ITGA2) and tolerates mammalian glycosylation.',
      firstAssay: 'BLI/SPR of E. coli-expressed t003_seq10 (ideally in a 5–10 sibling panel) against mammalian-expressed human ITGA1 I-domain and full α1β1 ectodomain in Mg²⁺ buffer.',
      decisiveControls: 'Side-by-side +/- PNGase-F deglycosylated ITGA1 (to test Asn317 glycan dependence), recombinant human ITGA2/α2β1, EDTA chelation control, and scrambled NULL.',
      goNoGo: 'Proceed to live SC-islet FACS/MACS sorting only if a lead binds glycosylated α1β1 with >=20-fold selectivity over α2β1 and does not disrupt glucose-stimulated insulin secretion.',
    },
  },
  {
    id: 'guard',
    name: 'Islet-GUARD',
    nickname: 'The rust-proof anti-clot shield',
    leadCode: 'THBD EGF4–6 M406L · 118 aa benchmark',
    tabId: 'thbd_m406l',
    stageBadge: 'Day 1 of transplant (IBMIR shock)',
    blueprintHurdle: 'Blueprint Hurdle 3 & engraftment — All-human THBD cuff',
    labOutlookLabel: 'Lab outlook: High confidence · mutation already lab-proven',
    statusLabel: 'Qualified retrospective local Exosite-I geometry benchmark',
    statusTone: 'warn',
    plainSummary:
      'Clean-room structural check of an oxidation-resistant human thrombomodulin fragment (M406L) built to keep anti-clot cuffs active during Day-1 transplant shock.',
    whatItDoes:
      'Clotting enzymes like thrombin trigger an instant inflammatory wave (IBMIR) when islets meet blood or enter a fresh graft. Human thrombomodulin (THBD) flips thrombin to an anti-inflammatory state, but peroxide and inflammatory oxidants disable Met406 (mature Met388); replacing it with leucine (M388L) resists oxidation.',
    labChances:
      'High confidence of working in a wet lab — this exact oxidation-resistant mutation was already proven experimentally in 1992–93 (Glaser et al. PMID 1334978; Clarke et al. PMID 8384206). Our quick Round-1 10 ns water simulation drifted mainly because it stripped surface sugars and omitted a stabilizing Ca²⁺ ion, not because the protein is broken. A lab can express this clean-room sequence in mammalian or insect cells with high confidence.',
    positives: [
      'Protenix (0.94–1.02 Å), open Boltz-2 (1.23–1.27 Å), and v1.2 Boltz-2.1 (12/12 native across WT/M406L/M406I +/- Ca²⁺) tightly reproduce the real experimental 1DX5 crystal geometry across EGF5 (residues 44–80; MD final 1.44–1.45 Å).',
      'Anchored verbatim to UniProtKB human THBD (CC-BY-4.0, differing at 1/118 residues: M406L) and wwPDB 1DX5 α-thrombin (CC0 1.0), giving labs an open reference sequence.',
      'Backed by classic experimental biochemistry (Glaser 1992 JCI; Clarke 1993 JBC) showing M388L resists oxidative inactivation.',
    ],
    negatives: [
      'Docking cannot prove cofactor enzyme activity or oxidation resistance — those must be re-confirmed in our expressed construct.',
      'Strict matched-MSA 4-seed Protenix folding (7,448 rows) revealed bimodal docking between native Exosite-I and an off-site face: WT 2/4 seeds, M406L 1/4, M406I 0/4 (M406 sits 8.37–8.46 Å protein-only from thrombin in 1DX5).',
      'Round-1 10 ns water MD failed the <=3.5 Å full-chain drift gate (5.487 Å) after 2 NAG sugars were stripped and EGF6 Ca²⁺ was omitted.',
      'Carries 18 cysteines (9 disulfide bonds) and 2 N-glycan sites, requiring mammalian or insect expression rather than simple E. coli.',
    ],
    whatThisMeansForIslet1: {
      ifItWorks:
        'A targeted durability upgrade without double-counting: registered under IIP-0044 strictly for Route 1 CaO₂ arms (Designs A and X only; peroxide-free Designs B, Y and D exclude it), swapping in oxidation-resistant M406L keeps the all-human THBD cuff active under CaO₂ peroxide and Day-1 ROS — a real engineering gain, though a smaller incremental shift on portfolio odds than cracking Hurdle 3’s indirect autoimmune ceiling with Islet-SHIELD.',
      gapsToAddress:
        'Confirm oxidized protein C cofactor activity in-house on mammalian-folded EGF4–6 M406L in physiological Ca²⁺ buffer.',
      wetLabNext:
        'Express folded, glycosylated THBD EGF4–6 M406L vs wild-type THBD in mammalian/insect cells and test protein C activation after oxidative challenge before islet cuff tethering.',
    },
    sequence: devGuard.seq,
    developability: [
      { label: 'Length / MW', value: `${devGuard.len} aa · ${devGuard.mw_kda.toFixed(2)} kDa` },
      { label: 'Isoelectric point', value: `${devGuard.pI.toFixed(2)} (acidic EGF4–6)` },
      { label: 'Net charge (pH 7.4)', value: `${devGuard.net_charge_pH74.toFixed(2)}` },
      { label: 'Disulfides / Glycans', value: `${devGuard.Cys} Cys (9 disulfides) · 2 N-glyc sites (N382, N409) · 0 Met` },
    ],
    citations: [
      { label: 'Glaser et al., J. Clin. Invest. 1992 (M388 oxidation)', pmid: '1334978' },
      { label: 'Clarke et al., J. Biol. Chem. 1993 (M388L & M388I)', pmid: '8384206' },
    ],
    wetLabProtocol: {
      goal: 'Confirm recombinant mammalian-folded THBD EGF4–6 M406L retains protein C activation after oxidative challenge and suppresses thrombin-driven clot formation around islets.',
      firstAssay: 'Mammalian/insect expression (required for 9 disulfide bonds and N-glycans) + chromogenic protein C activation assay with human α-thrombin +/- chloramine-T / H2O2 oxidation.',
      decisiveControls: 'Wild-type THBD EGF4–6 (oxidation-sensitive control), M406I comparator, and Ca²⁺-replete physiological buffer.',
      goNoGo: 'Advance to islet surface tethering / IBMIR whole-blood loop testing only if oxidized M406L retains >=80% of unoxidized cofactor activity while WT loses activity.',
    },
  },
];

// Programmatic 3D viewer structure metadata matching release_v1_3_cleanroom/viewer/ verbatim (7 Tier-1 complexes).
const pi2Md = mdPill('MD10ns_IsletSHIELD_DQ25_HIP11_QF09pI2');
const pi2NegMd = mdPill('MD10ns_IsletSHIELD_DQ25_CLIP1_QF09pI2_NEG', true);
const q7Md = mdPill('MD10ns_IsletSHIELD_DQ25_HIP11_QF07');
const s3Md = mdPill('MD10ns_IsletSORT_CD49a_t003_s3');
const gMd = mdPill('MD10ns_IsletGUARD_THBD_M406L');
const c2WtMd = mdMap.MD10ns_IsletSHIELD_Comp2_DQ8_InsB_WT15_T006;
const c2ClMd = mdMap.MD10ns_IsletSHIELD_Comp2_DQ8_CLIP1_T006_NEG;

const q7Dq25 = fs.QF07__DQ25_HIP11;
const q7Dq8t = fs.QF07__DQ8trans_HIP11;
const q9Dq25 = fs.QF09__DQ25_HIP11;
const s10Wt = sortKs.R2SO_s10__ITGA1_3xMan3_Mg;
const s10N317 = sortKs.R2SO_s10__ITGA1_N317Q_2xMan3_Mg;
const s10A2 = sortKs.R2SO_s10__ITGA2_full200_1xMan3_Mg;
const sNull = sortKs.R2SO_NULL__ITGA1_3xMan3_Mg;
const cS10 = collCohorts.R2SO_s10__ITGA1_3xMan3_Mg;
const cNull = collCohorts.R2SO_NULL__ITGA1_3xMan3_Mg;
const s3Four = fs.CD49a_t003_s3__ITGA1_3xTri_Mg;
const s3Man3 = sortKs.R2SO_s3__ITGA1_3xMan3_Mg;
const s3A2 = sortKs.R2SO_s3__ITGA2_full200_1xMan3_Mg;
const gWt = fs.GUARD_THBD_MatchedMSA_WT__Thrombin;
const gL = fs.GUARD_THBD_MatchedMSA_M406L__Thrombin;
const gI = fs.GUARD_THBD_MatchedMSA_M406I__Thrombin;
const c2Fs = fs.IsletSHIELD_Comp2_T006__DQ8_InsB_WT15;

export const viewerStructures: ViewerStructure[] = [
  {
    id: 'qf09_pi2_dq25',
    tabLabel: 'Islet-SHIELD Comp. 1 · QF09_pI2 (DQ2.5 + HIP11)',
    shortLabel: 'SHIELD Comp. 1 · QF09_pI2',
    program: 'Islet-SHIELD (Component 1)',
    title: 'Component 1: QF09_pI2 (58 aa Neutral-pI Hypothesis) on HLA-DQ2.5 + HIP11',
    subtitle: 'Tier-1 CC-BY-4.0 · Distal K43Q/R51E/K56E on QF09 (local-pKa pI 7.02; EMBOSS iep 7.55; q7.4 = −0.16)',
    binderSeq: devPi2.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s101.cif`,
    metrics: [
      { k: 'Protenix 4-Seed DQ2.5/DQ8t', v: gateMap['Protenix iPTM (>=0.60)'].observed, status: pillStatus(gateMap['Protenix iPTM (>=0.60)'].result) },
      { k: 'Boltz-2 (2.2.1) Pair iPTM', v: gateMap['Boltz-2 iPTM (>=0.60)'].observed, status: pillStatus(gateMap['Boltz-2 iPTM (>=0.60)'].result) },
      { k: 'Cross-Engine Dock (<=3.5 Å)', v: `${gateMap['Cross-Engine Dock RMSD (<=3.5 A)'].result} · ${gateMap['Cross-Engine Dock RMSD (<=3.5 A)'].observed}`, status: pillStatus(gateMap['Cross-Engine Dock RMSD (<=3.5 A)'].result) },
      { k: 'Peptide Share (>=35% gate)', v: `${gateMap['Peptide-Contact Share (>=35%)'].result} · ${gateMap['Peptide-Contact Share (>=35%)'].observed}`, status: pillStatus(gateMap['Peptide-Contact Share (>=35%)'].result) },
      { k: 'DQ-Beta Share (<=90% gate)', v: `${gateMap['DQ-Beta Contact Share (<=90%)'].result} · ${gateMap['DQ-Beta Contact Share (<=90%)'].observed}`, status: pillStatus(gateMap['DQ-Beta Contact Share (<=90%)'].result) },
      { k: 'Seed Convergence (<=2.5 Å)', v: `${gateMap['Seed Convergence (<=2.5 A CL)'].result} · ${gateMap['Seed Convergence (<=2.5 A CL)'].observed}`, status: pillStatus(gateMap['Seed Convergence (<=2.5 A CL)'].result) },
      { k: 'Off-Target Ceiling (<=0.25)', v: `${gateMap['Off-Target Ceiling (<=0.25)'].result} · ${gateMap['Off-Target Ceiling (<=0.25)'].observed}`, status: pillStatus(gateMap['Off-Target Ceiling (<=0.25)'].result) },
      { k: 'Celiac Panel (6/6 <=0.25)', v: `${gateMap['Celiac 6/6 Rejected (<=0.25)'].result} · ${gateMap['Celiac 6/6 Rejected (<=0.25)'].observed}`, status: pillStatus(gateMap['Celiac 6/6 Rejected (<=0.25)'].result) },
      { k: 'Negative Binder Controls', v: gateMap['Scrambled NULL & Folded AAA'].observed, status: pillStatus(gateMap['Scrambled NULL & Folded AAA'].result) },
      { k: '10 ns OpenMM 8.6.1 (HIP11)', v: pi2Md.text, status: pi2Md.status },
      { k: '10 ns Neg-Ctrl (CLIP1)', v: pi2NegMd.text, status: pi2NegMd.status },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'HLA-DQA1*05:01 (UniProt P01909[24..206])' },
      { chain: 'B', color: '#475569', name: 'HLA-DQB1*02:01 (UniProt Q5Y7D3[33..224])' },
      { chain: 'C', color: '#ef4444', name: 'HIP11 (SLQPLALEAEDLQVG; Wiles et al. PMID 34113344)' },
      { chain: 'D', color: '#10b981', name: 'Islet-SHIELD Comp. 1 · QF09_pI2 (58 aa, local-pKa pI 7.02)' },
    ],
    surfaceChains: ['A', 'B'],
    focusSpec: {
      sticks: [
        { chain: 'D', resi: [21, 24, 28, 32], color: '#f59e0b' },
        { chain: 'D', resi: [43, 51, 56], color: '#38bdf8' },
        { chain: 'C', resi: [8, 10, 11], color: '#ff4d6d' },
      ],
      labels: [
        { chain: 'D', resi: 28, text: 'R28 (AAA: 0% pep)', bg: '#b45309' },
        { chain: 'D', resi: 21, text: 'R21 / R24', bg: '#b45309' },
        { chain: 'D', resi: 56, text: 'K56E / R51E (pI 7.0)', bg: '#0369a1' },
        { chain: 'C', resi: 8, text: 'HIP11 E8-E10-D11 crest', bg: '#991b1b' },
      ],
      zoomSel: { or: [{ chain: 'C' }, { chain: 'D', resi: [21, 24, 28, 32] }] },
    },
    notes:
      'Cocktail Component 1 (awaiting wet-lab testing). Fails 5 of 10 registered gates: whole-binder Boltz-2 dock RMSD (5.88–7.90 Å > 3.5 Å; local helix 1–20 = 1.41–1.44 Å), peptide share (0/12 >=35%, max 31.1%), 3-of-4 seed convergence across both allotypes (DQ2.5 passes at 1.205 Å; DQ8-trans fails at 3.395 Å), off-target <=0.25 (Self_IGKV2_EAED 0.709, glutenin_L1 0.823, DQ8t+Cpep 0.580), and celiac 6/6 (5/6). Passes single-trajectory 10.0 ns explicit OpenMM 8.6.1 MD on HIP11 (2.87 Å, 85.3% retention; matched CLIP1 fails at 3.81 Å, 0.8% native retention).',
  },
  {
    id: 'shield_comp2_t006',
    tabLabel: 'Islet-SHIELD Comp. 2 · T006 (DQ8 + InsB:9–23)',
    shortLabel: 'SHIELD Comp. 2 · T006',
    program: 'Islet-SHIELD (Component 2)',
    title: 'Component 2: IsletSHIELD_Comp2_T006 (56 aa) on HLA-DQ8 + native WT InsB:9–23',
    subtitle: 'Tier-1 CC-BY-4.0 · 100% open-weights (Protenix-v1 seed 303 s1 · pI 7.17 · 5 Met / 3 Trp)',
    binderSeq: devT006.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_protenix_s303.cif`,
    metrics: [
      {
        k: 'Protenix 4-Seed WT15 (n=12)',
        v: `PASS · b_pep >= 0.60 only · 12/12 (${c2Fs.all12_min_b_pep.toFixed(4)}–${c2Fs.all12_max_b_pep.toFixed(4)}; CL ${c2Fs.best3_seed_cl_A.toFixed(2)} Å; ${c2Fs.n_clash_free_of_12}/12 clash-free, 1/1 selected best clash-free). Unscored max_clashes_lt_2A=0. Three samples had 1, 4 and 1 clashes.`,
        status: 'good',
      },
      {
        k: '6DFX T1D3 TCR geometric overlap (>=70%)',
        v: `PASS · ${c2Fs.t1d3_overlap_range_pct[0].toFixed(1)}–${c2Fs.t1d3_overlap_range_pct[1].toFixed(1)}% (84.4% s303)`,
        status: 'good',
      },
      {
        k: 'DQ8 14-Peptide Sweep (<=0.25)',
        v: 'FAIL · 13/14 PASS (CLIP1 0.11–0.23; 1 miss glia-γ1a 0.529)',
        status: 'fail',
      },
      {
        k: 'Peptide Share (>=35% gate)',
        v: 'FAIL · 21.2–32.0% across 12/12 (21.5% s303)',
        status: 'fail',
      },
      {
        k: 'Cross-Engine Boltz-2 & OF3',
        v: 'FAIL · Boltz-2 flip (23.4 Å, CLIP1 0.938); OF3 ejects WT15 & ranks CLIP1/glia-γ1a higher',
        status: 'fail',
      },
      {
        k: 'Cocktail + Homodimer Audit',
        v: `PARTIAL · Het OF3 3/3 PASS (0.193–0.203), B2 2/3<=0.20, PTX 0.503; PTX homodimer ${comp2.cocktail_compatibility.protenix_homodimer.max_iptm.toFixed(3)}`,
        status: 'warn',
      },
      {
        k: '10 ns OpenMM 8.6.1 (WT15)',
        v: `FAIL · 2.8 percentage points (4.0% relative) below 70.0% over last 25 frames · ${c2WtMd.binder_rmsd_A.toFixed(2)} Å post-eq (${c2WtMd.binder_vs_input_rmsd_A.toFixed(2)} vs-in) · ${(c2WtMd.pep_retention * 100).toFixed(1)}% pep`,
        status: 'fail',
      },
      {
        k: '10 ns Neg-Ctrl (CLIP1)',
        v: `FAIL-CTRL (pass_md_gate: true) · ${c2ClMd.binder_rmsd_A.toFixed(2)} Å post-eq · ${(c2ClMd.pep_retention * 100).toFixed(1)}% (${c2ClMd.final_live_pep_atom_contacts} live; trapped)`,
        status: 'fail',
      },
      {
        k: 'Negative Ctrls (NULL / AAA8)',
        v: 'PARTIAL · NULL 0.207 PASS; AAA8 mean 0.215 (2/3 <=0.25)',
        status: 'warn',
      },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'HLA-DQA1*03:01 (UniProt L8E864[24..207])' },
      { chain: 'B', color: '#475569', name: 'HLA-DQB1*03:02 (UniProt U3PYM0[33..224])' },
      { chain: 'C', color: '#f59e0b', name: 'Native WT human InsB:9–23 (SHLVEALYLVCGERG, R2 1JK8 frame)' },
      { chain: 'D', color: '#22d3ee', name: 'Islet-SHIELD Comp. 2 · IsletSHIELD_Comp2_T006 (56 aa, pI 7.17)' },
    ],
    surfaceChains: ['A', 'B'],
    focusSpec: {
      sticks: [
        { chain: 'C', resi: [4, 7, 9, 11, 14], color: '#fbbf24' },
        { chain: 'D', resi: [2, 5, 9, 13, 16, 19, 20], color: '#22d3ee' },
      ],
      labels: [
        { chain: 'C', resi: 9, text: 'InsB Leu17 (crest)', bg: '#b45309' },
        { chain: 'C', resi: 14, text: 'InsB Arg22 (4.6 Å s303)', bg: '#b45309' },
        { chain: 'D', resi: 9, text: 'T006 Tyr9 (Helix 1)', bg: '#0e7490' },
        { chain: 'D', resi: 16, text: 'T006 Gln16 (Helix 1)', bg: '#0e7490' },
      ],
      zoomSel: { or: [{ chain: 'C' }, { chain: 'D', resi: [2, 5, 9, 13, 16, 19, 20] }] },
    },
    notes:
      'Cocktail Component 2 (4 PASS / 3 PARTIAL / 4 FAIL of 11 registered gates). Native WT InsB:9–23 folds 3/3 in equilibrium Register-2 (1JK8 EALYLVCGE; note Type-B/T1D3 clones recognize Register-3, so R3_shv2_stk1 is shipped alongside for bench comparison). Open risks: DQ8-glia-γ1a (0.529), <35% peptide share (21.2–32.0%), 3/12 WT15 samples with 1–4 clashes, Protenix homodimer signal (0.669; untested on Boltz-2/OF3), parent Boltz-2 flip (23.4 Å; CLIP1 0.938; DQ8-trans 0.983) and OpenFold3 WT15 ejection + CLIP1/glia-γ1a inversion, plus 10 ns contact retention below the cutoff (67.2% over the last 25 frames vs 72.56% for CLIP1). Loop-polished SH2_MP08 (1.01–1.53 Å Boltz-2 lock) and SHIELD2_QQ recover the Boltz-2 pose at a cost to off-target or convergence margins.',
  },
  {
    id: 'qf07_dq25',
    tabLabel: 'Islet-SHIELD · QF07 (Comparator)',
    shortLabel: 'SHIELD · QF07',
    program: 'Islet-SHIELD',
    title: 'QF07 (58 aa Historical Comparator, pI 10.56) on HLA-DQ2.5 + HIP11',
    subtitle: 'Tier-1 CC-BY-4.0 · Superseded by QF09_pI2 (E21R / E24R / D28K / E29Q)',
    binderSeq: devMap.IsletSHIELD_QF07.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSHIELD_QF07__DQ25_HIP11_protenix_s101.cif`,
    metrics: [
      { k: '4-Seed DQ2.5 (>=0.60)', v: `FAIL · ${q7Dq25.n_ge_060}/12 (mean ${q7Dq25.all12_mean_iptm.toFixed(3)}; ${q7Dq25.n_detached_pep0}/12 off-pep)`, status: 'fail' },
      { k: '4-Seed DQ8-trans (>=0.60)', v: `PASS · ${q7Dq8t.n_ge_060}/12 (${q7Dq8t.all12_mean_iptm.toFixed(3)}; CL ${q7Dq8t.dock_rmsd_complete_link_A.toFixed(2)} Å)`, status: 'warn' },
      { k: 'Boltz-2 (R1; ver unlogged)', v: 'FAIL · 0/3 bound (23–32 Å min / 41–52 Å ctr)', status: 'fail' },
      { k: '10 ns OpenMM MD (R1)', v: q7Md.text, status: q7Md.status },
      { k: 'Self_CD43_EEE (<=0.25)', v: 'FAIL · 3/6 >=0.60 (4/6 pep contact; max 0.768)', status: 'fail' },
      { k: 'Peptide Share (>=35% gate)', v: `FAIL · ${q7Dq25.n_pep_share_ge35pct}/12 (max 33.3%)`, status: 'fail' },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'HLA-DQA1*05:01 (UniProt P01909)' },
      { chain: 'B', color: '#475569', name: 'HLA-DQB1*02:01 (UniProt Q5Y7D3)' },
      { chain: 'C', color: '#ef4444', name: 'HIP11 (SLQPLALEAEDLQVG)' },
      { chain: 'D', color: '#10b981', name: 'Islet-SHIELD QF07 (58 aa, pI 10.56)' },
    ],
    surfaceChains: ['A', 'B'],
    focusSpec: {
      sticks: [
        { chain: 'D', resi: [21, 24, 28, 29], color: '#f59e0b' },
        { chain: 'C', resi: [8, 10, 11], color: '#ff4d6d' },
      ],
      labels: [
        { chain: 'D', resi: 28, text: 'QF07 K28', bg: '#b45309' },
        { chain: 'D', resi: 24, text: 'QF07 R24', bg: '#b45309' },
        { chain: 'D', resi: 21, text: 'QF07 R21', bg: '#b45309' },
        { chain: 'C', resi: 8, text: 'HIP11 E8', bg: '#991b1b' },
      ],
      zoomSel: { or: [{ chain: 'C' }, { chain: 'D', resi: [20, 21, 24, 28, 29] }] },
    },
    notes:
      'Historical comparator superseded by QF09_pI2. Fails DQ2.5 4-seed convergence (3/12 >=0.60, 6/12 off-peptide), Boltz-2 cross-engine (0/3 bound, 23–32 Å min / 41–52 Å centroid), peptide share (0/12 >=35%), 10 ns MD peptide retention (55.2% < 70%), and Self_CD43_EEE (3/6 >=0.60, max 0.768).',
  },
  {
    id: 'qf09_dq25',
    tabLabel: 'Islet-SHIELD · QF09 (Parent)',
    shortLabel: 'SHIELD · QF09',
    program: 'Islet-SHIELD',
    title: 'QF09 (58 aa Falsified Parent, pI 10.71) on HLA-DQ2.5 + HIP11',
    subtitle: 'Tier-1 CC-BY-4.0 · Parent of QF09_pI2 (E21R / E24R / D28R / D32Q)',
    binderSeq: devMap.IsletSHIELD_QF09.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSHIELD_QF09__DQ25_HIP11_protenix_s303.cif`,
    metrics: [
      { k: '4-Seed DQ2.5 (>=0.60)', v: `FAIL · ${q9Dq25.n_ge_060}/12 (mean ${q9Dq25.all12_mean_iptm.toFixed(3)}; ${q9Dq25.n_off_peptide_pep0}/12 off-pep)`, status: 'fail' },
      { k: 'Boltz-2 (R1; ver unlogged)', v: 'PARTIAL · 2/3 groove (m2 28.9 Å off-pep)', status: 'warn' },
      { k: 'Human Self-Peptide Panel', v: 'FAIL · C-pep 0.70 · CD43 0.82 · IGKV3 0.64', status: 'fail' },
      { k: 'Celiac Panel (6/6 <=0.25)', v: 'FAIL · gamma1 0.72 · glut-L1 0.80', status: 'fail' },
      { k: 'Net Charge / Local pKa pI', v: `+${devMap.IsletSHIELD_QF09.net_charge_pH74.toFixed(2)} / pI ${devMap.IsletSHIELD_QF09.pI.toFixed(2)} (cationic)`, status: 'warn' },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'HLA-DQA1*05:01 (UniProt P01909)' },
      { chain: 'B', color: '#475569', name: 'HLA-DQB1*02:01 (UniProt Q5Y7D3)' },
      { chain: 'C', color: '#ef4444', name: 'HIP11 (SLQPLALEAEDLQVG)' },
      { chain: 'D', color: '#22c55e', name: 'Islet-SHIELD QF09 (58 aa parent, pI 10.71)' },
    ],
    surfaceChains: ['A', 'B'],
    focusSpec: {
      sticks: [
        { chain: 'D', resi: [21, 24, 28, 32], color: '#f59e0b' },
        { chain: 'C', resi: [8, 10, 11], color: '#ff4d6d' },
      ],
      labels: [
        { chain: 'D', resi: 28, text: 'QF09 R28', bg: '#b45309' },
        { chain: 'D', resi: 24, text: 'QF09 R24', bg: '#b45309' },
        { chain: 'D', resi: 32, text: 'QF09 Q32', bg: '#15803d' },
        { chain: 'C', resi: 8, text: 'HIP11 E8', bg: '#991b1b' },
      ],
      zoomSel: { or: [{ chain: 'C' }, { chain: 'D', resi: [21, 24, 28, 32] }] },
    },
    notes:
      'Falsified cationic parent construct of QF09_pI2 (+4.84, pI 10.71). Only 3/12 Protenix DQ2.5 samples exceed 0.60 (s101_s2 off-peptide), Boltz-2 (R1) places 2/3 models on peptide (m2 is 28.94 Å off-peptide), and Round-2 human self-peptide testing exposed broad acidic sticking (C-pep 0.697, CD43_EEE 0.822, IGKV3 0.643).',
  },
  {
    id: 'cd49a_t003_s10',
    tabLabel: 'Islet-SORT · t003_s10 (3×Man3)',
    shortLabel: 'SORT · t003_s10',
    program: 'Islet-SORT',
    title: 't003_seq10 (72 aa Zero-NG Hypothesis) on WT CD49a + 3× Man3GlcNAc2',
    subtitle: 'WT Human ITGA1 I-Domain (P56199[161..360]) + 3× Branched 5-Sugar Man3GlcNAc2 + Mg²⁺',
    binderSeq: devS10.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSORT_CD49a_t003_s10__ITGA1_3xMan3_Mg_protenix_s101.cif`,
    metrics: [
      { k: 'WT 3×Man3GlcNAc2 (2 seeds)', v: `PARTIAL · ${s10Wt.n_ge_060}/6 >=0.60 (${s10Wt.mean_iptm.toFixed(3)}; 1/6 alt-pose 16.9 Å)`, status: 'warn' },
      { k: '5-Sugar Glycan Clearance', v: `0/6 glycan clash (min ${s10Wt.min_gly_d.toFixed(2)} Å; ${s10Wt.n_clash_lt20}/6 prot clash)`, status: 'good' },
      { k: 'Asn317Q Control (2×Man3)', v: `WARN · ${s10N317.mean_iptm.toFixed(3)} (${s10N317.n_ge_060}/6; test +/- PNGase-F)`, status: 'warn' },
      { k: 'ITGA2_full200 vs seq3-NULL', v: `Descriptive · ITGA2 ${s10A2.mean_iptm.toFixed(3)} (0/6) vs NULL ${sNull.mean_iptm.toFixed(3)} (0/6)`, status: 'warn' },
      { k: '2M32 Collagen Overlap', v: `Non-selective · ${cS10.min_pct_lt35A.toFixed(1)}–${cS10.max_pct_lt35A.toFixed(1)}% (NULL ${cNull.min_pct_lt35A.toFixed(1)}–${cNull.max_pct_lt35A.toFixed(1)}%)`, status: 'warn' },
      { k: 'Developability (Cys/NG/DS)', v: `${devS10.Cys} Cys · ${devS10.deamidation_NG_NS.length} NG · ${devS10.isomerization_DG_DS.length} DS · ${devS10.Met_positions.length} Met`, status: 'good' },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'WT Human CD49a (ITGA1, P56199[161..360])' },
      { chain: 'B', color: '#06b6d4', name: 'Islet-SORT t003_seq10 (72 aa, zero-NG)' },
    ],
    surfaceChains: ['A'],
    hasGlycans: true,
    hasMagnesium: true,
    focusSpec: {
      sticks: [{ chain: 'A', resi: [57, 157, 181], color: '#f59e0b' }],
      labels: [
        { chain: 'A', resi: 57, text: 'Asn217 (Man3GlcNAc2)', bg: '#b45309' },
        { chain: 'A', resi: 157, text: 'Asn317 (Man3GlcNAc2)', bg: '#b45309' },
        { chain: 'A', resi: 181, text: 'Asn341 (Man3GlcNAc2)', bg: '#b45309' },
        { chain: 'B', resi: 36, text: 't003_seq10', bg: '#0e7490' },
      ],
      zoomSel: { or: [{ chain: 'B' }, { chain: 'A', resi: [152, 155, 157, 158, 159] }] },
    },
    notes:
      'Isolated I-domain computational hypothesis (cell-sorting unmeasured; only 2 seeds run). Scores 6/6 >=0.60 on iPTM (mean 0.739, 0/6 glycan clash, 1/6 prot clash), but seed 202 shifts 5.2–5.6 Å (2/6) and 16.9 Å (1/6, Cα RMSD 19.8 Å) by centroid from seed 101. N317Q drops to 0.589 (3/6; opposite to Boltz-2.1). Both full 200-aa ITGA2 (0.526) and seq3-matched NULL (0.533) exceed 0.25.',
  },
  {
    id: 'cd49a_t003',
    tabLabel: 'Islet-SORT · t003_s3 (4-Seed)',
    shortLabel: 'SORT · t003_s3',
    program: 'Islet-SORT',
    title: 't003_seq3 (72 aa 4-Seed Sibling, NG65) on WT CD49a + 3× Glycans',
    subtitle: 'WT Human ITGA1 I-Domain + 3× NAG-NAG-BMA Core Trisaccharides + Mg²⁺',
    binderSeq: devMap.IsletSORT_CD49a_t003_s3.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletSORT_CD49a_t003_s3__ITGA1_3xTri_Mg_protenix_s101.cif`,
    metrics: [
      { k: '4-Seed 3×Tri (unrounded)', v: `PARTIAL · ${s3Four.n_ge_060}/12 >=0.60 (${s3Four.all12_mean_iptm.toFixed(3)}; ${s3Four.n_clash_lt20_all12}/12 clash)`, status: 'warn' },
      { k: '3×Man3GlcNAc2 (2 seeds)', v: `PARTIAL · ${s3Man3.n_ge_060}/6 >=0.60 (${s3Man3.mean_iptm.toFixed(3)}; ${s3Man3.n_clash_lt20}/6 clash)`, status: 'warn' },
      { k: 'Boltz-2 (R1; ver unlogged)', v: 'FAIL · m0=0.526 (<0.60; 0.83 Å to overlaid N317 glycan)', status: 'fail' },
      { k: '10 ns OpenMM MD (R1)', v: s3Md.text, status: s3Md.status },
      { k: 'ITGA2_full200 (all >0.25)', v: `Descriptive · 0/6 >=0.60 (${s3A2.mean_iptm.toFixed(3)}; NULL ${sNull.mean_iptm.toFixed(3)})`, status: 'warn' },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'WT Human CD49a (ITGA1, P56199[161..360])' },
      { chain: 'B', color: '#06b6d4', name: 'Islet-SORT t003_seq3 (72 aa, NG65)' },
    ],
    surfaceChains: ['A'],
    hasGlycans: true,
    hasMagnesium: true,
    focusSpec: {
      sticks: [{ chain: 'A', resi: [57, 157, 181], color: '#f59e0b' }],
      labels: [
        { chain: 'A', resi: 57, text: 'Asn217 Glycan', bg: '#b45309' },
        { chain: 'A', resi: 157, text: 'Asn317 Glycan', bg: '#b45309' },
        { chain: 'A', resi: 181, text: 'Asn341 Glycan', bg: '#b45309' },
        { chain: 'B', resi: 36, text: 't003_seq3', bg: '#0e7490' },
      ],
      zoomSel: { or: [{ chain: 'B' }, { chain: 'A', resi: [152, 155, 157, 158, 159] }] },
    },
    notes:
      '4-seed sibling of t003_seq10 carrying an NG65 deamidation motif. In 4-seed 3×Tri runs, 7/12 samples meet exact unrounded >=0.60 (s101_s2 = 0.5999963), 2/12 occupy alternate poses (29–32 Å), and 7/12 contain >=1 clash <2.0 Å. Fails Boltz-2 (R1 m0 = 0.526) and fails 10 ns OpenMM MD (4.44 Å > 3.5 Å; NAG/BMA/MG stripped).',
  },
  {
    id: 'thbd_m406l',
    tabLabel: 'Islet-GUARD · THBD Benchmark',
    shortLabel: 'GUARD · THBD M406L',
    program: 'Islet-GUARD',
    title: 'THBD EGF4–6 M406L + α-Thrombin (Local Exosite-I Geometry Benchmark)',
    subtitle: 'UniProt P07204[363..480] M406L (117/118 WT) + 1DX5 Thrombin + 2× NAG · Glaser 1992 JCI / Clarke 1993 JBC',
    binderSeq: devGuard.seq,
    cifUrl: `${BUNDLE_BASE}/structures/IsletGUARD_THBD_M406L__Thrombin_2xNAG_protenix_s101.cif`,
    metrics: [
      { k: '1DX5 EGF5 (res 44–80) Fit', v: `R1 ${minMax(e5R1)} · Boltz(R1) ${minMax(e5B2)}`, status: 'good' },
      { k: 'Matched-MSA 4-Seed (n=4)', v: `BIMODAL · WT ${gWt.n_native_1dx5_egf5_lt3A}/12 · L ${gL.n_native_1dx5_egf5_lt3A}/12 · I ${gI.n_native_1dx5_egf5_lt3A}/12`, status: 'warn' },
      { k: '10 ns OpenMM MD (R1)', v: gMd.text, status: gMd.status },
      { k: 'MD Final vs 1DX5 (failed MD)', v: `Full ${minMax(fMd)} · EGF5 ${minMax(e5Md)} (NAG stripped)`, status: 'warn' },
      { k: 'Cofactor / Oxidation Proof', v: 'Literature only (Glaser 1992 JCI / Clarke 1993 JBC)', status: 'warn' },
    ],
    chains: [
      { chain: 'A', color: '#64748b', name: 'Human α-Thrombin heavy chain (wwPDB 1DX5, CC0 1.0)' },
      { chain: 'B', color: '#a855f7', name: 'THBD EGF4–6 M406L (P07204[363..480] M406L)' },
    ],
    surfaceChains: ['A'],
    hasGlycans: true,
    focusSpec: {
      sticks: [
        { chain: 'B', resi: [44], color: '#22c55e' },
        { chain: 'B', resi: [20, 47], color: '#f59e0b' },
      ],
      labels: [
        { chain: 'B', resi: 44, text: 'M406L (M388L; 7.1–9.9 Å from Thr)', bg: '#15803d' },
        { chain: 'B', resi: 20, text: 'Asn382 NAG', bg: '#b45309' },
        { chain: 'B', resi: 47, text: 'Asn409 NAG', bg: '#b45309' },
      ],
      zoomSel: { chain: 'B' },
    },
    notes:
      'Qualified retrospective local Exosite-I geometry benchmark (does NOT prove cofactor activity or oxidation resistance; Clarke 1993 JBC tested M388L and M388I experimentally). Matched-MSA 4-seed runs (7,448 rows) expose bimodal Protenix docking (WT 2/4, M406L 1/4, M406I 0/4 native). R1 10 ns MD FAILS <=3.5 Å (5.49 Å; 2 NAG stripped, 0 Ca²⁺ in input).',
  },
];

export const foundryEngines = [
  {
    name: 'BindCraft-V2 + SolubleMPNN',
    role: 'De novo protein generator & interface-locked polisher',
    license: 'MIT · Beer-Ware Rev 42 · AF2 CC-BY-4.0',
    plain: 'Sketches brand-new miniprotein backbones from scratch through AlphaFold2-Multimer (CC-BY-4.0) and repacks non-interface turns/scaffolds with SolubleMPNN (384 polish variants in v1.3).',
  },
  {
    name: 'Protenix-v1',
    role: 'Primary open AlphaFold 3–class structure & glycan engine',
    license: 'Apache-2.0',
    plain: 'Folds protein complexes across independent random seeds — including covalent 5-sugar N-glycan trees and Mg²⁺ ions — to test pose convergence and multi-peptide off-target specificity.',
  },
  {
    name: 'Boltz-2 (v2.2.1)',
    role: 'Independent Tier-1 open-weights cross-engine verifier',
    license: 'MIT',
    plain: 'Self-hosted open-weights structure engine used to test whether a predicted binding pose and cocktail pairing hold up across an independent model family.',
  },
  {
    name: 'OpenFold3 (v0.5.1 · OpenBind-0)',
    role: 'Third independent Tier-1 AF3-class verifier (added in v1.3)',
    license: 'Apache-2.0 (code + weights)',
    plain: 'Open-weights third tie-breaker used in v1.3 to audit Islet-SHIELD Component 1 + Component 2 cocktail compatibility (3/3 non-binding) and surface cross-engine off-target inversions.',
  },
  {
    name: 'OpenMM (v8.6.1)',
    role: 'Explicit-solvent GPU molecular dynamics',
    license: 'MIT / LGPL',
    plain: 'Drops each docked complex into a virtual box of water and salt at pH 7.4 (AMBER14 / TIP3P-FB) for 10 ns of atomic motion across 7 archived trajectories.',
  },
  {
    name: 'RFantibody',
    role: 'Nanobody / CDR design track (Tier 1)',
    license: 'MIT / BSD',
    plain: 'Maintained inside the Foundry stack for antibody-loop grafting and comparative design benchmarks alongside miniprotein scaffolds.',
  },
  {
    name: 'Boltz API (boltz-2.1)',
    role: 'Inherited v1.2 Tier-2 hosted verification (16 complexes / 48 models)',
    license: 'Boltz PBC ToS §4.3 · Carved out of CC-BY-4.0',
    plain: 'Commercial-friendly hosted API used strictly in v1.2 (zero new runs in v1.3) to cross-check Component 1, Islet-SORT, and Islet-GUARD (+/- Ca²⁺). Carved out in LICENSE.txt §3.',
  },
];

export const downloadGroups: DownloadGroup[] = [
  {
    id: 'core',
    title: 'Dossiers, red-team ledgers & sequences',
    lead: 'Start here: the v1.3 Islet-SHIELD 2-component cocktail report, itemized red-team closure logs, pre-registered targets, and all Tier-1 CC-BY-4.0 FASTA sequences.',
    items: [
      {
        name: 'Clean-Room Release v1.3 Dossier (Islet-SHIELD 2-Component Cocktail)',
        what: 'Complete Tier-1 open-weights audit of Component 2 (HLA-DQ8 + native InsB:9–23), 14-peptide DQ8 sweep, OpenFold3 inversion, SolubleMPNN polish frontier, and 2×10 ns OpenMM MD.',
        path: 'CLEANROOM_RELEASE_V1_3.md',
        href: `${BUNDLE_BASE}/CLEANROOM_RELEASE_V1_3.md`,
        sizeLabel: fileSizeOf('CLEANROOM_RELEASE_V1_3.md'),
        format: 'Markdown',
      },
      {
        name: 'v1.3 Independent Red-Team Closure Log (Verdict: GO)',
        what: 'All 4 P0, 5 P1, and 5 P2 findings caught during Round-1 adversarial review and verified closed in Round 2 (0 P0 / 0 P1 remaining).',
        path: 'REDTEAM_RESPONSE_LOG_V1_3.md',
        href: `${BUNDLE_BASE}/REDTEAM_RESPONSE_LOG_V1_3.md`,
        sizeLabel: fileSizeOf('REDTEAM_RESPONSE_LOG_V1_3.md'),
        format: 'Markdown',
      },
      {
        name: 'All Seven Lead & Parent Sequences (v1.3 Multi-FASTA)',
        what: 'Multi-FASTA containing Islet-SHIELD Comp. 1 (QF09_pI2) + Comp. 2 (T006), QF07, QF09, Islet-SORT (t003_s10/s3), and Islet-GUARD (THBD M406L) (100% Tier-1 CC-BY-4.0).',
        path: 'fasta/openislet_cleanroom_v1_3_all_leads.fasta',
        href: `${BUNDLE_BASE}/fasta/openislet_cleanroom_v1_3_all_leads.fasta`,
        sizeLabel: fileSizeOf('fasta/openislet_cleanroom_v1_3_all_leads.fasta'),
        format: 'FASTA',
      },
      {
        name: 'Islet-SHIELD Component 2 Comparators (5 Polish & Register-3 Sequences)',
        what: 'SHIELD2_QQ, R3_shv2_stk1, SH2_MP01, SH2_MP06, and SH2_MP08 packaged for parallel low-cost E. coli synthesis alongside T006 (Tier-1 CC-BY-4.0).',
        path: 'fasta/IsletSHIELD_Comp2_comparators.fasta',
        href: `${BUNDLE_BASE}/fasta/IsletSHIELD_Comp2_comparators.fasta`,
        sizeLabel: fileSizeOf('fasta/IsletSHIELD_Comp2_comparators.fasta'),
        format: 'FASTA',
      },
      {
        name: 'Inherited v1.2 Boltz-2.1 Verification & v1.1 Baseline Dossiers',
        what: 'Clean-Room Release v1.2 report (16-complex / 48-model Boltz-2.1 audit + minus-Ca²⁺ ablation); v1.1 baseline also ships in CLEANROOM_RELEASE_V1.md.',
        path: 'CLEANROOM_RELEASE_V1_2.md',
        href: `${BUNDLE_BASE}/CLEANROOM_RELEASE_V1_2.md`,
        sizeLabel: fileSizeOf('CLEANROOM_RELEASE_V1_2.md'),
        format: 'Markdown',
      },
      {
        name: 'Pre-Registered Targets, Panels & Gate Thresholds',
        what: 'Machine-readable UniProt sequences, both HLA-DQ2.5 and HLA-DQ8 peptide panels, and exact pass/fail thresholds (Tier-1 scoped).',
        path: 'configs/t1d_cleanroom_targets.json',
        href: `${BUNDLE_BASE}/configs/t1d_cleanroom_targets.json`,
        sizeLabel: fileSizeOf('configs/t1d_cleanroom_targets.json'),
        format: 'JSON',
      },
      {
        name: 'Two-Tier Provenance & Runtime Lineage (v1.3)',
        what: 'Upstream UniProtKB CC-BY-4.0 / wwPDB CC0 1.0 records, Protenix SHA-256, OpenFold3 0.5.1, SolubleMPNN, and inherited v1.2 Boltz-2.1 prediction IDs.',
        path: 'PROVENANCE.json',
        href: `${BUNDLE_BASE}/PROVENANCE.json`,
        sizeLabel: fileSizeOf('PROVENANCE.json'),
        format: 'JSON',
      },
    ],
  },
  {
    id: 'metrics',
    title: 'Raw audit JSONs & 100-frame MD traces',
    lead: 'Component 1 has 31 jobs and 186 distinct job/sample pairs. Component 2 has 8 selected per-seed summaries (4 of 12 each for WT15 and CLIP1, with the best entry repeated), group totals and partial clash counts. Assuming the 51-sample sweep includes the same 12 CLIP1 samples, this gives 63 distinct stated samples.',
    items: [
      {
        name: 'v1.3 Islet-SHIELD Component 2 Audit JSON (Tier-1 CC-BY-4.0)',
        what: 'All 11 pre-registered Component 2 gates, 14-peptide DQ8 sweep, selected seed summaries, OpenFold3 0.5.1 inversion, homodimer audit, and 12-candidate SolubleMPNN polish results.',
        path: 'metrics/islet_shield_comp2_v1_3_audit.json',
        href: `${BUNDLE_BASE}/metrics/islet_shield_comp2_v1_3_audit.json`,
        sizeLabel: fileSizeOf('metrics/islet_shield_comp2_v1_3_audit.json'),
        format: 'JSON',
      },
      {
        name: 'Explicit 10 ns OpenMM MD Summary (All 7 Runs)',
        what: 'Summary drift, native contact retention, start-graft clashes, stripped heterogens, and pass/fail flags for all 7 trajectories (5 v1.1 + 2 v1.3 Comp. 2; CC-BY-4.0).',
        path: 'metrics/openmm_10ns_summary.json',
        href: `${BUNDLE_BASE}/metrics/openmm_10ns_summary.json`,
        sizeLabel: fileSizeOf('metrics/openmm_10ns_summary.json'),
        format: 'JSON',
      },
      {
        name: 'Four-Seed Consensus & Convergence Summary (v1.1 + v1.3)',
        what: 'Seed-cluster RMSDs, clash-free counts, best-3-seed complete-link calculations, and matched-MSA GUARD counts (CC-BY-4.0).',
        path: 'metrics/four_seed_consensus_summary.json',
        href: `${BUNDLE_BASE}/metrics/four_seed_consensus_summary.json`,
        sizeLabel: fileSizeOf('metrics/four_seed_consensus_summary.json'),
        format: 'JSON',
      },
      {
        name: 'Tier-1 Sample-Level Gate Audit (v1.1/v1.2 · 31 jobs and 186 Comp. 1 models + SORT/GUARD)',
        what: 'Per-sample Protenix-v1 iPTM, GPDE, clashes, peptide share, and the programmatic 10-row QF09_pI2 gate table (CC-BY-4.0).',
        path: 'metrics/sample_level_gate_audit.json',
        href: `${BUNDLE_BASE}/metrics/sample_level_gate_audit.json`,
        sizeLabel: fileSizeOf('metrics/sample_level_gate_audit.json'),
        format: 'JSON',
      },
      {
        name: 'v1.2 Inherited Boltz-2.1 Cross-Engine Audit (16 Complexes / 48 Models)',
        what: 'Tier-2 Boltz PBC ToS §4.3 (carved out of CC-BY-4.0): all 48 v1.2 models, PAE matrices, peptide register shifts, Glu71–Mg²⁺ contacts, and minus-Ca²⁺ ablation.',
        path: 'metrics/boltz21_v1_2_verification_audit.json',
        href: `${BUNDLE_BASE}/metrics/boltz21_v1_2_verification_audit.json`,
        sizeLabel: fileSizeOf('metrics/boltz21_v1_2_verification_audit.json'),
        format: 'Tier-2 JSON',
      },
      {
        name: 'Developability & Sequence Liability Audit (All 7 Leads/Parents)',
        what: 'MW, local-pKa pI (with explicit v1.1 vs v1.3 pKa scale cross-reference), net charge, GRAVY, Cys, and NG/NS/DG/DS/Met/Trp positions (CC-BY-4.0).',
        path: 'metrics/cleanroom_developability_audit.json',
        href: `${BUNDLE_BASE}/metrics/cleanroom_developability_audit.json`,
        sizeLabel: fileSizeOf('metrics/cleanroom_developability_audit.json'),
        format: 'JSON',
      },
    ],
  },
  {
    id: 'structures',
    title: 'Primary 3D coordinates & failure counterexamples',
    lead: 'Open in ChimeraX, PyMOL, Mol*, or the embedded viewer above. All v1.1 & v1.3 open-weights coordinates are CC-BY-4.0; the 4 inherited v1.2 Boltz-2.1 CIFs carry Boltz PBC ToS §4.3.',
    items: [
      {
        name: 'Islet-SHIELD Comp. 1 · QF09_pI2 + DQ2.5/HIP11 (Protenix s101)',
        what: 'Primary Tier-1 Component 1 docked complex (0 clashes, best 3-seed cluster, CC-BY-4.0).',
        path: 'structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s101.cif',
        href: `${BUNDLE_BASE}/structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s101.cif`,
        sizeLabel: fileSizeOf('structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s101.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Islet-SHIELD Comp. 2 · T006 + DQ8/WT InsB:9–23 (Protenix s303)',
        what: 'Primary Tier-1 Component 2 docked complex (b_pep 0.8865, 0 clashes, 84.4% 6DFX T1D3 overlap, CC-BY-4.0).',
        path: 'structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_protenix_s303.cif',
        href: `${BUNDLE_BASE}/structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_protenix_s303.cif`,
        sizeLabel: fileSizeOf('structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_protenix_s303.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Islet-SHIELD Comp. 2 · T006 Flipped Counterexample (Boltz-2 m0)',
        what: 'Shipped Tier-1 cross-engine failure mode: 180° flipped pose (23.4 Å vs Protenix s303, CC-BY-4.0).',
        path: 'structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_boltz2_m0_flipped_counterexample.cif',
        href: `${BUNDLE_BASE}/structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_boltz2_m0_flipped_counterexample.cif`,
        sizeLabel: fileSizeOf('structures/IsletSHIELD_Comp2_T006__DQ8_InsB_WT15_boltz2_m0_flipped_counterexample.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Islet-SHIELD Comp. 2 · SH2_MP08 Polish Lock (Boltz-2 m0) & R3_shv2_stk1',
        what: 'SolubleMPNN polish comparator showing 5/5 local Boltz-2 pose agreement (1.01–1.53 Å vs Protenix-v1; distinct from parent T006, which flips 180° in Boltz-2; R3_shv2_stk1 Register-3 specialist also in structures/, CC-BY-4.0).',
        path: 'structures/IsletSHIELD_Comp2_MP08__DQ8_InsB_WT15_boltz2_m0.cif',
        href: `${BUNDLE_BASE}/structures/IsletSHIELD_Comp2_MP08__DQ8_InsB_WT15_boltz2_m0.cif`,
        sizeLabel: fileSizeOf('structures/IsletSHIELD_Comp2_MP08__DQ8_InsB_WT15_boltz2_m0.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Islet-SORT t003_seq10 + ITGA1 + 3×Man3GlcNAc2 + Mg²⁺ (Protenix s101)',
        what: 'Primary Tier-1 glycosylated isolated I-domain model (0/6 glycan clashes, CC-BY-4.0).',
        path: 'structures/IsletSORT_CD49a_t003_s10__ITGA1_3xMan3_Mg_protenix_s101.cif',
        href: `${BUNDLE_BASE}/structures/IsletSORT_CD49a_t003_s10__ITGA1_3xMan3_Mg_protenix_s101.cif`,
        sizeLabel: fileSizeOf('structures/IsletSORT_CD49a_t003_s10__ITGA1_3xMan3_Mg_protenix_s101.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Islet-GUARD THBD M406L + Thrombin (Protenix Native s202)',
        what: 'Tier-1 matched-MSA native pose (CC-BY-4.0); inherited Tier-2 Boltz-2.1 +Ca²⁺ + 2×NAG pose also ships in structures/.',
        path: 'structures/IsletGUARD_THBD_M406L__Thrombin_matchedMSA_s202_native.cif',
        href: `${BUNDLE_BASE}/structures/IsletGUARD_THBD_M406L__Thrombin_matchedMSA_s202_native.cif`,
        sizeLabel: fileSizeOf('structures/IsletGUARD_THBD_M406L__Thrombin_matchedMSA_s202_native.cif'),
        format: 'mmCIF',
      },
      {
        name: 'Offline 3D viewer · seven Tier-1 models',
        what: 'Save the HTML file and 3Dmol-min.js in the same folder, then open the HTML file. It contains all seven CC BY 4.0 models and runs locally with 3Dmol.js v3.0.0.',
        path: 'viewer/openislet_foundry_3d_viewer.html',
        href: `${BUNDLE_BASE}/viewer/openislet_foundry_3d_viewer.html`,
        sizeLabel: fileSizeOf('viewer/openislet_foundry_3d_viewer.html'),
        format: 'HTML',
        externalView: true,
      },
    ],
  },
  {
    id: 'verification',
    title: 'Verification, licenses & third-party notices',
    lead: 'Every file in this release is cryptographically checksummed and carries explicit two-tier licensing and upstream attribution.',
    items: [
      {
        name: `SHA256SUMS.txt (All ${snapshot.fileCount} Clean-Room Files)`,
        what: `Complete v1.3 release manifest (manifest SHA-256: ${snapshot.manifestSha256.slice(0, 12)}…${snapshot.manifestSha256.slice(-8)}).`,
        path: 'SHA256SUMS.txt',
        href: `${BUNDLE_BASE}/SHA256SUMS.txt`,
        sizeLabel: fileSizeOf('SHA256SUMS.txt'),
        format: 'TXT',
      },
      {
        name: 'LICENSE.txt (Two-Tier: CC-BY-4.0 / MIT + §3 Boltz PBC §4.3)',
        what: 'Tier-1 OpenIslet sequences/data incl. all v1.3 Comp. 2 files (CC-BY-4.0), scripts/viewer wrapper (MIT), and explicit Section 3 carve-out for the 5 inherited v1.2 Boltz-2.1 files.',
        path: 'LICENSE.txt',
        href: `${BUNDLE_BASE}/LICENSE.txt`,
        sizeLabel: fileSizeOf('LICENSE.txt'),
        format: 'TXT',
      },
      {
        name: 'THIRD_PARTY_NOTICES.txt',
        what: 'Complete notices for 3Dmol.js v3.0.0, OpenFold3 0.5.1 (Apache-2.0), UniProt/IEDB datasets, and inherited Boltz PBC API ToS §4.3.',
        path: 'THIRD_PARTY_NOTICES.txt',
        href: `${BUNDLE_BASE}/THIRD_PARTY_NOTICES.txt`,
        sizeLabel: fileSizeOf('THIRD_PARTY_NOTICES.txt'),
        format: 'TXT',
      },
      {
        name: 'ERRATUM_CITATION_22229122.md (Governed v1.3 Companion Erratum)',
        what: 'Governed companion erratum superseding the legacy misattributed HLA genetics citation (replaced by PMID 21912932 & PMID 22315720) and unsupported ancestry coverage estimates while keeping locked v1.3 SHA256SUMS.txt intact.',
        path: 'ERRATUM_CITATION_22229122.md',
        href: `${BUNDLE_BASE}/ERRATUM_CITATION_22229122.md`,
        sizeLabel: formatBytes(2068),
        format: 'MD',
      },
    ],
  },
];

export interface ManifestDownloadFile {
  path: string;
  href: string;
  sizeLabel: string;
  format: string;
}

function formatOf(relPath: string): string {
  const ext = relPath.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'cif') return 'mmCIF';
  if (ext === 'fasta' || ext === 'fa') return 'FASTA';
  if (ext === 'json') return 'JSON';
  if (ext === 'csv') return 'CSV';
  if (ext === 'md') return 'MD';
  if (ext === 'html') return 'HTML';
  if (ext === 'py') return 'PY';
  if (ext === 'txt') return 'TXT';
  return ext.toUpperCase() || 'FILE';
}

export const manifestDownloadFiles: ManifestDownloadFile[] = Object.entries(
  snapshot.fileSizes as Record<string, number>,
)
  .filter(([relPath]) => relPath !== 'SHA256SUMS.txt')
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([relPath, bytes]) => ({
    path: relPath,
    href: `${BUNDLE_BASE}/${relPath}`,
    sizeLabel: formatBytes(bytes),
    format: formatOf(relPath),
  }));
