import assetList from './assets.json';
import { release } from './site';
import { fillTokens } from './specTokens';

// Islet-1 design content, in plain English, from the OpenIslet blueprint.
// The "helps" marks in the overview table are editorial and should be checked by a scientist.

export type Kind = 'cds' | 'reg' | 'link' | 'ins' | 'ko' | 'keep' | 'edit';

export interface Elem {
  label: string;
  sub?: string;
  kind: Kind;
  grow: number;
}

export interface Locus {
  id: string;
  label: string;
  title: string;
  gates: string;
  action: string;
  elems: Elem[];
  notes: string[];
  pmids: string[];
}

/** One mark per test in the order 1, 2A, 2B, 3, 4, 5. p = main job, s = helps, n = not involved. */
export interface Row {
  name: string;
  sub: string;
  marks: string;
}

/** An upgrade that is proposed for a design but not built, measured or scored. */
export interface Proposal {
  title: string;
  text: string;
  /** Which small picture to show (src/components/designs/ProposalArt.astro). */
  art: 'signals' | 'line' | 'gel';
}

/** Design X only: the two separate ideas that share its name, so a visitor can tell the scored one from the proposal. */
export interface TwoIdeas {
  title: string;
  scored: { title: string; text: string };
  proposal: { title: string; text: string };
}

export interface Scenario {
  id: 'A' | 'B' | 'X';
  name: string;
  summary: string;
  headline: string;
  aim: string;
  aimWithoutScores?: string;
  risk: string;
  rows: Row[];
  loci: Locus[];
  /** Design X only: upgrades that are still on paper. */
  proposals?: Proposal[];
  /** Design X only: what the name covers. */
  twoIdeas?: TwoIdeas;
  /** Optional status banner for staged Mode-B comparators. */
  stagedNotice?: string;
}

export interface StagedScenario extends Omit<Scenario, 'id'> {
  id: 'Y' | 'D1' | 'Z';
  stagedNotice: string;
}

export type BlueprintDesign = Scenario | StagedScenario;

export const gateColumns = [
  { code: '1', name: 'Insulin' },
  { code: '2A', name: 'Rejection' },
  { code: '2B', name: 'Autoimmune' },
  { code: '3', name: 'Early attack' },
  { code: '4', name: 'Stress' },
  { code: '5', name: 'Oxygen, safety' },
];

const aavs1: Locus = {
  id: 'aavs1',
  label: 'AAVS1',
  title: 'AAVS1 reference insertion location',
  gates: 'Test 5',
  action: 'Insert the safety switch on both copies',
  elems: [
    { label: 'cHS4-derived variant', sub: 'insulation unmeasured', kind: 'ins', grow: 1.4 },
    { label: '455 bp HNRNPA2B1-proximal candidate', sub: 'anti-silencing unmeasured', kind: 'ins', grow: 2.4 },
    { label: 'EEF1A1-core', sub: '230 bp promoter', kind: 'reg', grow: 2 },
    { label: 'iCasp9', sub: 'drug-triggered switch', kind: 'cds', grow: 2 },
  ],
  notes: [
    'Intended on both copies of AAVS1; expression and AP1903 killing in every graft lineage remain unmeasured.',
    'The proposed target is fewer than 1 escape per 100 million cells capable of regrowth, not an observed kill rate.',
    'The inserted HNRNPA2B1-proximal candidate is chr7:26200580-26201034; the legacy CBX3 label does not establish published-fragment identity or function.',
    'Stage-0 tests compare four anti-silencing and orientation arms plus matched two-strand splice-cleaned comparators alongside the untouched reference donor (leaving out intron-blocking stop signals inside PPP1R12C), checking host-gene splicing, calibrated UMI RNA junctions, double-stranded RNA stress and DNA methylation beside local 3D checks across three crystal structures (PDB 1BL4, 1JXQ and 1NW9).',
    'Whole-graft Gate 0V (IIP-0043, rule GY-030) enforces a dual-evaluator composite release check pairing 3-pathogen (CVB4-E2, CVB3, HCMV) × 5-lineage (beta, alpha, delta, PLVAP+ iEC, pericyte) viral safety screening with 5-regime stressed AP1903 safety-switch erasure (resting, inflammatory, hypoxic, infected and combined-stress arms).',
  ],
  pmids: ['23307570', '28860464', '26455413', '22696657', '11242052', '35795779', '27626039', '11024144'],
};

const ciita: Locus = {
  id: 'ciita',
  label: 'CIITA',
  title: 'CIITA gene',
  gates: 'Test 2A',
  action: 'Switch off both copies of CIITA',
  elems: [
    { label: 'CIITA copy 1', sub: 'off', kind: 'ko', grow: 1 },
    { label: 'CIITA copy 2', sub: 'off', kind: 'ko', grow: 1 },
  ],
  notes: [
    'Removes HLA class II, which helps T cells recognise foreign cells.',
    'Stage-0 RNA checks verify that switching CIITA off leaves no unintended exon-skipping splice forms across all 8 RefSeq transcripts.',
    'An 8-construct non-executable Locus-2 CIITA Mode-B research-comparator FASTA (CFH–STP–GPI, CD200/MANF and miR(CD276 + PVR), referencing soluble 2WII/5O32 complement structures) stays on Rule S11 attribution hold pending phased splicing, 16p13.13 cis-sentinel and control checks (IIP-0031, GY-025).',
    'IIP-0041 additionally stages a 6-construct Core A/B/X CIITA Exon 5 Mode-B FASTA (<= 4,390 bp nominal packaged, with no added edit sites): Wave-5 Go scope tests CD64t[1-313] + IL1RN alongside single-gene controls while keeping CD46 comparators on hold behind Gate 0V viral checks, holding Siglec-7/-9 (LQS8%) as an unfunded research comparator, and permanently banning ectopic ST6GAL1 glycan remodeling (rule GY-029).',
    'Does not stop the patient’s own cells passing on cell debris (rule GY-010); Wave-5 pairs this with the Track-A 2-component Islet-SHIELD protein cocktail (IIP-0042 / IIP-0044) targeting host HLA-DQ2.5/DQ8-trans/DQ8 outside the graft.',
  ],
  pmids: ['34407395', '28615073', '31492834', '19503104', '28671664', '30032427', '37643018', '42875686'],
};

const b1Row = release.designs.find((d) => d.id === 'B');
const b1Aim = 'The B1 result does not apply to B2 or Wave-6 B. Patient eligibility remains unproven.';
const b1ScoreWords = b1Row
  ? `The historical B1 model ranked #${b1Row.rank} with a score of ${b1Row.composite.toFixed(4)}. `
  : '';

const named: Scenario[] = [
  {
    id: 'A',
    name: 'Design A',
    summary: '4-locus reference family; two layouts',
    headline: 'Design A: four gene edits and a protective setting',
    aim: 'A broadly usable donor-cell hypothesis; patient protection and eligibility are unestablished.',
    risk: 'Too little HLA-E or CD47 on the cell surface in the first hours (rule GY-009), and attack through the patient’s own immune cells (GY-010).',
    rows: [
      { name: 'B2M gene', sub: 'Add CD47 and HLA-E', marks: 'xpspnn' },
      { name: 'CIITA gene', sub: 'Switch off', marks: 'npsnnn' },
      { name: 'CXCL10 gene', sub: 'Add SERPINB9 and PD-L1', marks: 'nnsnpn' },
      { name: 'AAVS1 location', sub: 'Add safety switch', marks: 'nnnnnp' },
      { name: 'Setting', sub: 'Small clusters, vessels, oxygen', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'b2m',
        label: 'B2M',
        title: 'B2M gene',
        gates: 'Tests 2A and 3',
        action: 'Insert CD47 and HLA-E at the B2M gene',
        elems: [
          { label: 'CD47-IgV-GPI ←', sub: 'antisense CDS', kind: 'cds', grow: 2 },
          { label: 'EEF1A1-core ←', sub: 'constitutive CD47 promoter', kind: 'reg', grow: 2.4 },
          { label: '5xISRE →', sub: 'inducible HLA-E promoter', kind: 'reg', grow: 2.4 },
          { label: 'HLA-E*01:03 →', sub: 'VMAPRTLVL SCT', kind: 'cds', grow: 2.2 },
        ],
        notes: [
          'Removes the HLA proteins T cells use to spot foreign cells.',
          'Pictured: Arm 1B, with separate opposing promoters. Arm 1A instead encodes HLA-E first, then one 22-aa GSG-P2A element and CD47.',
          'Full-length CD47 can slow insulin release and endogenous CD47/TSP-1 rises under hypoxia (Ghimire 2023; Kale 2025); the surface-anchored form was tested in non-islet immune, blood-stem-cell and endothelial models (Xu 2024) while retaining mature Ser64/Ser79 glycosaminoglycan sites (Kaur 2011), so insulin secretion, ER stress/UPR, deconvolved surface density (baseline floor-only under IIP-0047, with a conditional Gate 38 ceiling of ≤ 385,784 molecules/cell unless hypoxic TSP-1/UPR safety is verified) and macrophage protection in stem-cell islets are compared side by side under normoxia and low oxygen ± TSP-1.',
          'The HLA-E peptide is a candidate immune signal: on soluble HLA-E*01:03 none of the six human leader peptides in Lin 2023 reaches a fourfold NKG2C-over-NKG2A affinity gap on its own (kept separate from older HLA-E*01:01 monomer assays), and VMAPRTLFL acts as an activating NKG2C control.',
          'Stage-0 checks measure resting (0 h) surface density across every cell type (rule GY-009, rescoped to the active EEF1A1-core and 5xISRE promoters), track promoter methylation and start sites across maturation (OQ-019), and gate any HLA-E upgrade on the 20-construct splice-cleaned HLA-E panel across resting and interferon-stimulated NK and T-cell subsets.',
        ],
        pmids: ['38508139', '37156915', '37820008', '40133488', '21343308', '30778232', '28504668', '37264229', '26382247', '10428963'],
      },
      ciita,
      {
        id: 'cxcl10',
        label: 'CXCL10',
        title: 'CXCL10 gene',
        gates: 'Tests 4 and 2B',
        action: 'Insert protective genes at the CXCL10 gene',
        elems: [
          { label: 'CXCL10 ISRE / NF-κB', sub: 'original switches', kind: 'reg', grow: 3 },
          { label: 'SERPINB9', sub: 'made inside the cell', kind: 'cds', grow: 2.4 },
          { label: 'GSG-P2A', sub: 'single 22-aa element', kind: 'link', grow: 1.3 },
          { label: 'PD-L1 (CD274)', sub: 'on the cell surface', kind: 'cds', grow: 2.4 },
        ],
        notes: [
          'The proposed inflammation-responsive protection retains STAT1; switching STAT1 off would conflict with this trigger.',
          'SERPINB9 is made first, then PD-L1; Stage-0 lab tests compare this reference GSG-P2A cassette against scar-free (2A-free) dual-promoter SERPINB9 comparators and the reverse gene order while keeping the template inside one AAV6 virus.',
          'Stage-0 tests check that nearby inflammatory genes (CXCL9 and CXCL11) and opposite-strand ART3 transcripts stay undisturbed—comparing one-change-at-a-time silent PD-L1 variants, a 3′-end cleavage check and an optional single-sided 80-bp boundary element alongside the untouched reference donor without adding hairpin repeats to the AAV6 virus—and test whether PD-L1 shed into cell-free liquid around the cells calms a separate immune response on its own.',
          'Of the top 200 Open Targets records for MONDO_0005147, 121 exceeded the raw 0.05 threshold and 112 distinct germline-associated genes were retained. A separate 34-entry expert rubric ranked FAS first and IL1R1 second. Neither is in the retained set. Only 11 entries overlap, including 7 of 16 exclusions by judgement. The proposed challengers remain on hold pending lab checks (IIP-0046, GY-025).',
        ],
        pmids: ['28526819', '30952982', '28813417', '28462820', '29345283', '35880017', '24332856', '22426547', '21368762', '15538371', '28092375', '34127860', '34012112', '24949970', '30478640', '24608439', '24982147', '25888699', '20042454', '26758067', '32668238', '41886504'],
      },
      aavs1,
    ],
  },
  {
    id: 'B',
    name: 'Design B',
    summary: 'Historical B1 (K6/B1) and staged B2. Wave-6 B (K4/B0) is separate.',
    headline: 'Historical B1 and staged B2',
    aim: b1ScoreWords + b1Aim,
    aimWithoutScores: b1Aim,
    risk: 'One HLA-C gene may not calm natural killer cells (GY-005). Editing HLA-A and HLA-B together can delete the DNA between them, so they have to be edited one after the other. More edits also make manufacturing harder.',
    rows: [
      { name: 'HLA-A and HLA-B genes', sub: 'Switch off, keep one HLA-C', marks: 'npnpnn' },
      { name: 'CIITA gene', sub: 'Switch off', marks: 'npnnnn' },
      { name: 'TYK2 gene', sub: 'B1: switch off; B2: keep or P1104A variant', marks: 'xsssnn' },
      { name: 'CXCL10 gene', sub: 'Add SERPINB9 and PD-L1', marks: 'nnsnpn' },
      { name: 'AAVS1 location', sub: 'Add safety switch', marks: 'nnnnnp' },
      { name: 'INS gene', sub: 'One base edit (B1)', marks: 'nnpnnn' },
      { name: 'Setting', sub: 'Small clusters, vessels, oxygen (or 140 µm bead-free sheet)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'hla',
        label: 'HLA-A / HLA-B',
        title: 'HLA-A and HLA-B genes',
        gates: 'Tests 2A and 3',
        action: 'Switch off HLA-A and HLA-B, keep one HLA-C',
        elems: [
          { label: 'HLA-A', sub: 'both copies off', kind: 'ko', grow: 2 },
          { label: 'HLA-B', sub: 'both copies off', kind: 'ko', grow: 2 },
          { label: 'HLA-C', sub: 'one matched copy kept', kind: 'keep', grow: 2.4 },
        ],
        notes: [
          'Tests whether retained, matched HLA-C can engage inhibitory NK receptors; this is not established protection.',
          'Risk: one HLA-C gene may not give enough leader peptide (tracked per SP-1C, SP-2C and SP-3C leader class, kept distinct from HLA-B −21M/−21T) to calm natural killer cells (GY-005).',
          'Risk: cutting HLA-A and HLA-B at the same time can delete or flip the stretch of DNA between them (about 1.4 million letters), including HLA-E and the HLA-C copy that Design B keeps, while antibody clone DT9 cross-reacts with HLA-E (Corrah 2011). Across 17 coordinate-preserved HLA-C records (11 HLA-A and 6 HLA-B Exon 2–3 guides < 0.05 WT-CFD), Design B therefore requires separated passes, phased donor HLA-A/B/C/E clearance and a matched HLA-E-only (HLA-C-null) DT9 specificity control (rule GY-021).',
          'Stage-0 lab checks also cross Design A against staged Design B2 (ISLET1_B2_5LOCUS_BASE, execution_supported = false) across >= 2 banks and typed NK/CD8 donors (n = 24–29 exact McNemar + 2×2 concordance tables for phi_AB) alongside paired intact-serum and IgG-depleted CD16+ ADCC limits (both U95_t <= 5.0%; rule GY-023).',
          'This has to be measured in the lab.',
        ],
        pmids: ['30853558', '37264229', '29302013', '34407395', '21248048', '26780180', '27787618', '24804568'],
      },
      ciita,
      {
        id: 'tyk2',
        label: 'TYK2',
        title: 'TYK2 gene',
        gates: 'Tests 2A, 2B and 3 (costs Test 1)',
        action: 'B1 only: disrupt TYK2; B2 preserves it or proposes P1104A prime editing',
        elems: [
          { label: 'TYK2 copy 1', sub: 'off', kind: 'ko', grow: 1 },
          { label: 'TYK2 copy 2', sub: 'off', kind: 'ko', grow: 1 },
        ],
        notes: [
          'In the model it helps against donor-cell rejection, autoimmune attack and early immune attack.',
          'Differentiation penalties for switching off TYK2 are literature-anchored priors, not measured yields of this multi-edit product.',
          'If Design B2 installs TYK2 P1104A alongside kept HLA-C, the resulting SAPTKFLEL peptide gains a favoured HLA-C anchor and could look foreign to recipients carrying wild-type TYK2, so Stage-0 checks enforce a fail-closed hold across separate G/G, G/C and C/C recipient groups on both islet and blood-vessel cells, keeping PE2max as lead prime editor and holding PE4max behind distinct microsatellite-instability and clonal repeat-indel gates (rule GY-021).',
        ],
        pmids: ['36289205', '27807284', '30578352', '32711842', '25311805', '34653350', '35140211'],
      },
      {
        id: 'cxcl10',
        label: 'CXCL10',
        title: 'Staged 2A-free protective comparator (on research hold)',
        gates: 'Tests 4 and 2B',
        action: 'Staged 6-construct 2A-free comparator FASTA bound at State 3 (execution_supported = false)',
        elems: [
          { label: 'CXCL10 ISRE / NF-κB', sub: 'original switches', kind: 'reg', grow: 2.6 },
          { label: 'hPGK-min', kind: 'reg', grow: 1.4 },
          { label: 'SERPINB9', kind: 'cds', grow: 1.8 },
          { label: '5xISRE or human CD274', sub: 'internal promoter', kind: 'reg', grow: 2.6 },
          { label: 'PD-L1 (SYN6)', kind: 'cds', grow: 1.8 },
        ],
        notes: [
          'Stages six 2A-free research comparators (islet1_design_b_complete_constructs_v0.8.0.fasta, State-3 hold; execution_supported = false), requiring 0 h and 24 h promoter start-site 5′-RACE checks alongside reference-unmatched peptide audits; expression and antigen presentation remain unmeasured.',
          'Inserting an EIF4G2-driven bicistronic cassette into the 73-nt INS 3′-UTR (OQ-011) is permanently retired (rule GY-022: 48.6% non-beta graft cells unshielded, 37.1x 3′-UTR expansion and 8/15 guides hitting PTBP1 ins-PRS). In the four-hurdle assessment, Design B pairs B2 (TYK2 P1104A) with the 140 µm bead-free pre-vascularized sheet comparator as an independent chemical-free route.',
        ],
        pmids: ['12370285', '22618870', '12951775', '31914802', '11696543', '21029861', '27667365'],
      },
      {
        ...aavs1,
        title: 'AAVS1 in B1 and B2',
        action: 'B1 has a proposed safety switch. Both B2 variants list the staged c5 component.',
        elems: [
          { label: 'iCasp9', sub: 'proposed safety switch', kind: 'cds', grow: 2 },
          { label: 'CD47-IgV-GPI', sub: 'B2 only', kind: 'cds', grow: 2 },
        ],
        notes: [
          'B1 has only its own CD47. The B2 base and TYK2 prime-edit variants both need CD47 and TSP-1 review.',
          'Both B2 variants remain on research hold. Their performance is unmeasured.',
        ],
      },
      {
        id: 'ins',
        label: 'INS',
        title: 'B1 INS edit hypothesis',
        gates: 'Test 2B',
        action: 'B1 proposes an INS edit; it is not part of the B2 base product (and INS 3′-UTR knock-ins are retired, GY-022)',
        elems: [{ label: 'INS leader sequence', sub: 'base edit', kind: 'edit', grow: 1 }],
        notes: [
          'Tests an insulin-epitope alteration in scored B1 (kept distinct from permanently retired INS 3′-UTR EIF4G2 transgene knock-ins, rule GY-022); reduced autoimmune recognition and preserved insulin function are unmeasured.',
          'Editing penalties are declared model assumptions; they are not measured rearrangement rates or manufacturing yields (GY-006).',
        ],
        pmids: ['39529170', '11696543', '21029861'],
      },
    ],
  },
];

// Design X is the challenger: Design A plus one INS base edit (the scored grid challenger), with three
// upgrades that are only proposals. Its loci are Design A's, so a change to Design A shows up here too.
const designA = named.find((d) => d.id === 'A')!;

const insX: Locus = {
  id: 'ins',
  label: 'INS',
  title: 'Historical X and the INS locus',
  gates: 'Test 2B',
  action: 'The model counts one INS locus. The exact allele is unresolved.',
  elems: [
    { label: 'INS signal sequence', sub: 'base edit', kind: 'edit', grow: 2 },
    { label: 'Hidden start signal', sub: 'effect unresolved', kind: 'edit', grow: 2 },
  ],
  notes: [
    'Designed to make the graft’s own insulin a harder target for the autoimmune attack. A base edit changes DNA letters without cutting both strands.',
    'Historical X follows the B2M branch. Its INS option may affect the signal sequence, a hidden start signal or both. Neither effect is established.',
    'It cannot hide the other proteins the attack is known to target (GAD65, IA-2 and ZnT8), or stop the patient’s own immune cells passing on cell debris (rule GY-010), so that warning stays on.',
    'Whether it helps, and whether insulin works normally afterwards, is unmeasured. It is one more edit to manufacture, and the model charges a small penalty for it.',
  ],
  pmids: ['28263308'],
};

// The scores come from the same data as the rest of the site, so these words cannot go stale. If the data has no Design X row the numbers are left out.
const xRow = release.designs.find((d) => d.id === 'X');
const xScoreWords = xRow
  ? `The historical Layer 1 model scores X (K4/B1) ${xRow.children.toFixed(4)} for children (${xRow.composite.toFixed(4)} overall), ranked ${xRow.rank} of ${release.counts.designs.toLocaleString('en-US')}, tied with another design. `
  : '';

const designX: Scenario = {
  id: 'X',
  name: 'Design X',
  summary: 'Historical X (K4/B1) adds an INS edit to A. Wave-6 X (K5/B0) is separate and unscored here.',
  headline: 'Historical X adds one insulin-gene edit to Design A',
  aim: 'A challenger that tests whether making the graft’s own insulin harder to target helps against the autoimmune attack. A hypothesis for the lab, not an established benefit.',
  risk: 'An insulin-only edit cannot hide the other targets of the attack, or stop the patient’s own immune cells passing on debris (GY-010). It adds one more edit to manufacture. The proposed upgrades are not built or measured.',
  rows: [
    ...designA.rows.filter((r) => r.name !== 'Setting'),
    { name: 'INS gene', sub: 'One base edit', marks: 'nnpnnn' },
    ...designA.rows.filter((r) => r.name === 'Setting'),
  ],
  loci: [...designA.loci, insX],
  twoIdeas: {
    title: 'Two separate ideas share the name Design X',
    scored: {
      title: 'The scored comparison',
      text: `Design A plus one small insulin-gene edit, evaluated on the shared baseline 119 µm oxygen layer. ${xScoreWords}The edit is meant to make the graft’s own insulin a harder target for the immune system. It cannot hide the other targets of the attack, and its effects are unmeasured.`,
    },
    proposal: {
      title: 'The molecular proposal',
      text: 'A separate Stage-0 version with proposed upgrades: a 20-variant HLA-E and CD47 shield screened against activating NKG2C NK cells, a CXCL10 Multi-miR(IL1R1 + FAS) bystander shield, a protective starting cell line, ordered microwells with wet-sieved CaO2 beads (≤ 50 µm) and ≥ 20 µm planar human catalase barrier films (Gate 31), and outer-ring Fas-ligand or streptavidin-free cuff comparators. It does not include the insulin-gene edit, keeps ZnT8 intact, and stays unmeasured outside the fixed grid score (full Stage-0 contracts in #spec and #data).',
    },
  },
  proposals: [
    {
      art: 'signals',
      title: 'Redesigned “don’t attack me” and receptor shields',
      text: 'A new DNA switch, a cysteine-cleaned CD47 protein and a 20-construct splice-cleaned HLA-E panel screened to avoid triggering activating NKG2C natural killer cells while keeping NKG2A protection (plus an optional D227K/T228A control against viral-reactive killer T cells), paired at CXCL10 with a 6-arm synthetic-intron Multi-miR(IL1R1 + FAS) shield intended to reduce the cell’s IL-1 and Fas death receptors. The effect remains unmeasured. Held behind Stage-0 lab pass gates; not in the fixed grid score.',
    },
    {
      art: 'line',
      title: 'A protective stem-cell line and base-edit comparators',
      text: `Start from a stem-cell line that already carries a natural variant of the insulin gene linked to a lower risk of type 1 diabetes, alongside testing how a naturally protective TYK2 variant behaves across the ${release.counts.virtualPatients.toLocaleString('en-US')}-patient simulation and comparing seven standalone zero-bystander FAS and IL1R1 base-editor stop alleles. Choosing a starting line is not an edit, and any protection is unproven.`,
    },
    {
      art: 'gel',
      title: 'Ordered microwells, planar human catalase barrier and streptavidin-free cuff comparator',
      text: 'Pairs ordered microwells (80–100 µm clusters), wet-sieved CaO2 beads (≤ 50 µm) and ≥ 20 µm planar human catalase (P04040) barrier films around a 100 µm oxygen core (Gate 31 / GY-031), with Fas-ligand gel particles kept strictly in an outer ring away from beta cells alongside a streptavidin-free human cuff comparator. Stage-0 checks verify peroxide clearance, anti-PEG/anti-streptavidin sera and immune rebound after washout.',
    },
  ],
};

export const scenarios: Scenario[] = [...named, designX];

const designYStaged: StagedScenario = {
  id: 'Y',
  name: 'Design Y',
  summary: 'Active Wave-6/Mega-Wave universal build (ISLET1_DESIGN_Y_V3): 5 edited loci, SafeCell-2.0 dual switches, mini-FH complement shield and Route 3P',
  headline: 'Design Y: hardened universal build and removable drug-free pouch',
  stagedNotice:
    'Design Y (ISLET1_DESIGN_Y_V3) is an unmeasured Wave-6/Mega-Wave Stage-0 research concept evaluated in the exact 2²⁴ six-design odds below rather than the 2,160-design grid. The archived v0.8.0 Design Y-FullStack v2 (hTMPK) FASTA under Get the data is a legacy comparator only (hTMPK retired on Wave-6+ arms by IIP-0055 / GY-033).',
  aim: 'An off-the-shelf universal concept pairing HLA-E/CD47 and prospective viral-entry-sparing mini-FH/CD59 complement shields with SafeCell-2.0 dual safety switches on separate chromosomes and a drug-free linear polymer-brush Route 3P pouch (or Route 4).',
  risk: 'Five edited loci (four knock-ins) remain unmeasured in stem-cell islets, prospective TM-mini-FH-mono-v2 + CD59 viral-entry safety awaits Gate 0V qualification, and Route 3P/4 vascularization and ≤ 3.5 µm linear polymer-brush durability remain unmeasured.',
  rows: [
    { name: 'B2M (chr15)', sub: 'Target native HLA-A, -B and -C. Add HLA-E and CD47', marks: 'xpspnn' },
    { name: 'CIITA (chr16)', sub: 'Switch off class II with RNP editing', marks: 'npsnnn' },
    { name: 'CLYBL (chr13)', sub: 'Add TM-mini-FH-mono-v2, CD59 and CXCL10::SERPINB9 + PD-L1', marks: 'nnsppn' },
    { name: 'TBP (chr6)', sub: 'Add SafeCell-2.0 primary pan-lineage switch (iCasp9)', marks: 'nnnnnp' },
    { name: 'CDK1 (chr10)', sub: 'Add SafeCell-2.0 dividing-cell backup switch (HSV-TK)', marks: 'nnnnnp' },
    { name: 'Route 3P / Route 4', sub: 'Removable 65 µm bilayer pouch with drug-free ≤ 3.5 µm linear polymer brush (or Route 4)', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'y-b2m',
      label: 'B2M',
      title: 'B2M gene (chr15) · HLA-E and CD47',
      gates: 'Tests 2A and 3',
      action: 'Aim to remove endogenous classical HLA class I (HLA-A, -B and -C) and insert HLA-E and CD47 at the B2M locus',
      elems: [
        { label: 'B2M', sub: 'knockout', kind: 'ko', grow: 1.3 },
        { label: 'HLA-E', sub: 'NK shield', kind: 'cds', grow: 2.1 },
        { label: 'CD47', sub: 'macrophage shield', kind: 'cds', grow: 2.1 },
      ],
      notes: [
        'Active Wave-6/Mega-Wave Design Y (ISLET1_DESIGN_Y_V3) replaces the earlier v0.8.0 11-unit B2M landing-pad comparator (archived legacy comparator only) with five consolidated loci across separate chromosomes.',
        'The aim is to remove endogenous classical HLA class I. Parent 2021 retained HLA-A2 in one strategy. Some non-classical proteins such as CD1d can persist in other tissues. Surface levels here remain unverified (Gate 38 and GY-009).',
      ],
      pmids: ['38508139', '37156915', '28504668', '37264229', '34407395'],
    },
    {
      id: 'y-ciita',
      label: 'CIITA',
      title: 'CIITA gene (chr16) · RNP knockout',
      gates: 'Test 2A',
      action: 'Switch off both copies of CIITA with ribonucleoprotein editing to remove HLA class II flags',
      elems: [
        { label: 'CIITA copy 1', sub: 'RNP off', kind: 'ko', grow: 1 },
        { label: 'CIITA copy 2', sub: 'RNP off', kind: 'ko', grow: 1 },
      ],
      notes: [
        'Removes donor HLA class II flags via RNP editing without adding extra integration burden on chromosome 16.',
        'Indirect host-APC debris presentation (GY-010) is addressed via staged Foundry v2.0 biologics gated on live Gate 32 whole-debris recall.',
      ],
      pmids: ['34407395'],
    },
    {
      id: 'y-clybl',
      label: 'CLYBL',
      title: 'CLYBL safe harbour (chr13) · complement and bystander shields',
      gates: 'Tests 2B, 3 and 4',
      action: 'Insert prospective viral-entry-sparing TM-mini-FH-mono-v2, CD59 and inflammation-driven SERPINB9 + PD-L1 at CLYBL',
      elems: [
        { label: 'TM-mini-FH-mono-v2', sub: 'complement block', kind: 'cds', grow: 2.3 },
        { label: 'CD59', sub: 'MAC block', kind: 'cds', grow: 1.4 },
        { label: 'CXCL10 switch', sub: 'inducible', kind: 'reg', grow: 1.5 },
        { label: 'SERPINB9 + PD-L1', sub: 'killer & T-cell block', kind: 'cds', grow: 2.4 },
      ],
      notes: [
        'Prospective viral-entry-sparing dual-axis complement shield (TM-mini-FH-mono-v2 + CD59; zero CD46_WT/CD55 overexpression; Gate 34 / IIP-0055) stays unqualified pending Stage-0 Gate 0V viral and functional assays.',
        'Active Mega-Wave Design Y retires INS-L82I and GATE-40 local pirfenidone (IIP-0072 / DEC-154 / GY-040), pairing Route 3P instead with the drug-free ≤ 3.5 µm non-crosslinked linear zwitterionic polymer brush.',
      ],
      pmids: ['19503104', '23616575', '37306457', '35666870', '17490628', '32923626'],
    },
    {
      id: 'y-tbp',
      label: 'TBP · iCasp9',
      title: 'TBP locus (chr6) · SafeCell-2.0 primary pan-lineage switch',
      gates: 'Test 5',
      action: 'Insert the primary AP1903-triggered iCasp9 safety switch linked to housekeeping TBP on chromosome 6',
      elems: [
        { label: 'TBP', sub: 'ubiquitous promoter', kind: 'reg', grow: 1.8 },
        { label: 'iCasp9', sub: 'pan-lineage switch #1 (AP1903)', kind: 'cds', grow: 2.6 },
      ],
      notes: [
        'Anchors pan-lineage AP1903 erasability to essential housekeeping TBP on chromosome 6 across all five graft lineages (GY-030 Gate 0V whole-graft qualification).',
        'Required alongside CDK1::HSV-TK as Dual-FailSafe SafeCell-2.0 to meet the OQ-012 clonogenic escape bound (U95 ≤ 1e-8).',
      ],
      pmids: ['35795779', '27626039'],
    },
    {
      id: 'y-cdk1',
      label: 'CDK1 · HSV-TK',
      title: 'CDK1 locus (chr10) · SafeCell-2.0 dividing-cell backup switch',
      gates: 'Test 5',
      action: 'Insert a dividing-cell HSV-TK backup switch at CDK1 on chromosome 10, independent of chr6',
      elems: [
        { label: 'CDK1', sub: 'dividing-cell locus', kind: 'reg', grow: 1.8 },
        { label: 'HSV-TK', sub: 'backup switch #2 (ganciclovir)', kind: 'cds', grow: 2.6 },
      ],
      notes: [
        'Places an orthogonal dividing-cell backup switch (B2M−/− CDK1::HSV-TK) on chromosome 10, physically separate from TBP::iCasp9 on chromosome 6.',
        'Replaces legacy v0.8.0 CLYBL hTMPK-F105Y/AZT (explicitly retired as a LEGACY_V080_COMPARATOR_ONLY archived comparator by IIP-0055 / GY-033 and forbidden on Wave-6+ arms).',
      ],
      pmids: ['30429614', '39696686'],
    },
  ],
};

const designD1Staged: StagedScenario = {
  id: 'D1',
  name: 'Design D',
  summary: 'Active Wave-6/Mega-Wave patient-derived build (ISLET1_DESIGN_D1B_LEAN_K2): native self-HLA kept, 2 edited loci (K=2, B=0) and Route 4 / Route 3P',
  headline: 'Design D: patient-derived cells with minimal edits and omental or pouch delivery',
  stagedNotice:
    'Design D (ISLET1_DESIGN_D1B_LEAN_K2, distinct from open-track Open-S) is an unmeasured Wave-6/Mega-Wave Stage-0 research concept evaluated in the exact 2²⁴ six-design odds below rather than the 2,160-design grid. The archived v0.8.0 Autologous D1b-Auto-C v2 (hTMPK) FASTA under Get the data is a legacy comparator only (hTMPK, ACTB::huEGFRt and INS-L82I retired).',
  aim: 'Patients with strong pre-existing donor antibodies who could reject universal donor cells: starting from the patient’s own cells preserves native self-HLA intact (K=2, B=0) while adding inflammation-triggered autoimmune shields and a single-layer safety switch.',
  risk: 'Making personalized cells for each patient is slower and harder to standardize than one off-the-shelf bank; autologous cells still face autoimmune attack without added shields, and Route 4 omental fold-back / Route 3P linear polymer-brush delivery remain unmeasured (H2 = 0.92 held fixed).',
  rows: [
    { name: 'Native self-HLA', sub: 'Kept intact (patient’s own class I and class II; K=2, B=0)', marks: 'npnpnn' },
    { name: 'CXCL10 (chr4)', sub: 'Add inflammation-driven SERPINB9 and PD-L1[SYN6+]', marks: 'nnsnpn' },
    { name: 'ACTB (chr7)', sub: 'Add single-layer ACTB::iCasp8 safety switch (hTMPK & huEGFRt retired)', marks: 'nnnnnp' },
    { name: 'Route 4 / Route 3P', sub: 'Home laparoscopic omental fold-back or backup drug-free ≤ 3.5 µm linear polymer-brush pouch', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'd1-self-hla',
      label: 'Self HLA',
      title: 'Native autologous HLA (kept intact; K=2, B=0)',
      gates: 'Tests 2A and 3',
      action: 'Preserve the patient’s own native HLA class I and class II genes intact without donor-rejection edits',
      elems: [
        { label: 'Self HLA-I', sub: 'patient copies kept', kind: 'keep', grow: 2.2 },
        { label: 'Self HLA-II', sub: 'patient copies kept', kind: 'keep', grow: 2.2 },
      ],
      notes: [
        'Active Wave-6/Mega-Wave Design D (ISLET1_DESIGN_D1B_LEAN_K2) slims the autologous build to just two knock-in loci (K=2, B=0), keeping native self-HLA and autologous complement homeostasis intact rather than editing HLA-A/B/CIITA.',
        'Starting stem cells are screened by whole-genome and mitochondrial sequencing before editing, and INS-L82I is retired from active Track 1 paths under IIP-0072 / DEC-154.',
      ],
      pmids: ['35953586', '31427818', '41999746'],
    },
    {
      id: 'd1-cxcl10',
      label: 'CXCL10',
      title: 'CXCL10 gene (chr4) · inflammation-triggered autoimmune shield',
      gates: 'Tests 2B and 4',
      action: 'Insert SERPINB9 and PD-L1[SYN6+] under inflammation-responsive switches at CXCL10',
      elems: [
        { label: 'CXCL10 switch', sub: 'native promoter', kind: 'reg', grow: 1.6 },
        { label: 'SERPINB9', sub: 'killer-cell block', kind: 'cds', grow: 2 },
        { label: 'PD-L1[SYN6+]', sub: 'T-cell brake', kind: 'cds', grow: 2 },
      ],
      notes: [
        'Activates SERPINB9 and PD-L1[SYN6+] locally during autoimmune inflammation while avoiding unnecessary constitutive cargo.',
        'Delivered on home Route 4 laparoscopic omental fold-back or backup Route 3P with the drug-free ≤ 3.5 µm linear zwitterionic polymer brush (H2 = 0.92 held fixed; 2-arm Design-D IBMIR/O₂ screen added under IIP-0072).',
      ],
      pmids: ['41764741', '2642862', '20086230', '41765034'],
    },
    {
      id: 'd1-actb',
      label: 'ACTB · iCasp8',
      title: 'ACTB locus (chr7) · single-layer pan-lineage safety switch',
      gates: 'Test 5',
      action: 'Insert a single-layer AP1903-triggered ACTB::iCasp8 safety switch on chromosome 7',
      elems: [
        { label: 'ACTB', sub: 'housekeeping locus', kind: 'reg', grow: 1.8 },
        { label: 'iCasp8', sub: 'single-layer switch (AP1903)', kind: 'cds', grow: 2.6 },
      ],
      notes: [
        'Uses a single-layer ACTB::iCasp8 safety switch (not dual-switch) subject to whole-graft 5-lineage Gate 0V qualification (GY-030) and the OQ-012 safety bound.',
        'Replaces the retired legacy v0.8.0 Autologous D1b-Auto-C v2 architecture (hTMPK-F105Y/AZT and ACTB::huEGFRt both retired on Wave-6+ arms by IIP-0055 / GY-033; v0.8.0 FASTA archived as legacy comparator only).',
      ],
      pmids: ['12031968', '22047558'],
    },
  ],
};

const designZStaged: StagedScenario = {
  id: 'Z',
  name: 'Design Z',
  summary: 'Staged endoderm stem-cell design (Arm Z-EnSC) with 5 edited loci and Dual-FailSafe switches. Home Route 4, backup Route 3P.',
  headline: 'Design Z: endoderm stem-cell universal build (Arm Z-EnSC)',
  stagedNotice:
    'Design Z (Arm Z-EnSC, ISLET1_ARM_Z_ENSC_V090) is an unmeasured Wave-6 Stage-0 research concept evaluated in the exact 2²⁴ six-design odds below rather than the 2,160-design grid (IIP-0058 / Gate 37). Its protocol and Wave-6 crosswalk are available under Get the data.',
  aim: 'Design Z would use endoderm stem cells derived from either reprogrammed fat cells or clinical-grade embryonic stem cells. Route 4 is the home route and Route 3P is the backup.',
  risk: 'These cells have no demonstrated intrinsic autoimmune protection, so the model assigns zero credit for it. The 55-division limit (P20), insulin and glucagon responses and five-lineage viral safety still need lab checks.',
  rows: [
    { name: 'B2M (chr15)', sub: 'Target native HLA-A, -B and -C. Add HLA-E and CD47', marks: 'xpspnn' },
    { name: 'CIITA (chr16)', sub: 'Switch off class II with RNP editing', marks: 'npsnnn' },
    { name: 'CLYBL (chr13)', sub: 'Add TM-mini-FH-mono-v2, CD59 and CXCL10::SERPINB9 + PD-L1', marks: 'nnsppn' },
    { name: 'TBP (chr6)', sub: 'Add primary pan-lineage safety switch (iCasp9)', marks: 'nnnnnp' },
    { name: 'CDK1 (chr10)', sub: 'Add dividing-cell backup safety switch (HSV-TK)', marks: 'nnnnnp' },
    { name: 'Route 4 / Route 3P', sub: 'Home omental fold-back or backup removable 65 µm pouch', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'z-b2m',
      label: 'B2M',
      title: 'B2M gene (chr15) · HLA-E and CD47',
      gates: 'Tests 2A and 3',
      action: 'Aim to remove endogenous classical HLA class I (HLA-A, -B and -C) and insert HLA-E and CD47 within one multiplexed editing pass',
      elems: [
        { label: 'B2M', sub: 'knockout', kind: 'ko', grow: 1.3 },
        { label: 'HLA-E', sub: 'NK shield', kind: 'cds', grow: 2.1 },
        { label: 'CD47', sub: 'macrophage shield', kind: 'cds', grow: 2.1 },
      ],
      notes: [
        'Gate 37 allows reprogrammed fat cells or clinical-grade embryonic stem cells. Neither source is blood-derived. Arm Z-EnSC is distinct from the earlier unscored 140 µm bead-free Design Z pouch.',
        'Single-pass multiplexed editing stays at ~53.3 population doublings (~P19.1), inside the unrounded <= 55.0 PD / P20 ceiling (dual sequential clonal picks reach ~76.6 PD / P27.4 and fail Gate 37).',
        'Wu 2024 concerned type 2 diabetes. Secondary reporting on Shi 2026 (three people with type 1) describes loss of C-peptide after stopping immunosuppression. Case details await full-text review. Neither study validates this edited bank.',
      ],
      pmids: ['38684699', '41765034', '35953586', '38508139', '37156915'],
    },
    {
      id: 'z-ciita',
      label: 'CIITA',
      title: 'CIITA gene (chr16) · RNP knockout',
      gates: 'Test 2A',
      action: 'Switch off both copies of CIITA with ribonucleoprotein editing to remove HLA class II flags',
      elems: [
        { label: 'CIITA copy 1', sub: 'RNP off', kind: 'ko', grow: 1 },
        { label: 'CIITA copy 2', sub: 'RNP off', kind: 'ko', grow: 1 },
      ],
      notes: [
        'Removes donor HLA class II while avoiding extra plasmid or viral integration at chromosome 16.',
        'Because removing HLA class II does not stop indirect host-APC debris presentation (GY-010), Arm Z-EnSC pairs with Wave-6 Foundry v2.0 biologics (SHIELD-Fc gated on live Gate 32 debris recall) rather than claiming intrinsic H3 immunity.',
      ],
      pmids: ['34407395'],
    },
    {
      id: 'z-clybl',
      label: 'CLYBL',
      title: 'CLYBL safe harbour (chr13) · complement and stress shields',
      gates: 'Tests 2B, 3 and 4',
      action: 'Insert membrane-tethered mini-FH, CD59 and inflammation-driven SERPINB9 + PD-L1 at CLYBL',
      elems: [
        { label: 'TM-mini-FH-mono-v2', sub: 'complement block', kind: 'cds', grow: 2.3 },
        { label: 'CD59', sub: 'MAC block', kind: 'cds', grow: 1.4 },
        { label: 'CXCL10 switch', sub: 'inducible', kind: 'reg', grow: 1.5 },
        { label: 'SERPINB9 + PD-L1', sub: 'killer & T-cell block', kind: 'cds', grow: 2.4 },
      ],
      notes: [
        'Combines membrane-tethered alternative-pathway complement blockade (TM-mini-FH-mono-v2; Gate 34 / IIP-0055) and membrane attack complex protection (CD59) with inflammation-triggered SERPINB9 and PD-L1.',
        'Stage-0 maturation enforces class-wide terminal ALK5i exclusion (GY-024, including Wu Stage-4 A83-01), prospective dynamic two-pulse perifusion (published EnSC data are static GSIS only), and monohormonal alpha-cell yield checks (>= 20% target vs 1.0% monohormonal GCG+ in Wu 2024).',
      ],
      pmids: ['19503104', '23616575', '37306457', '35666870', '17490628', '32923626'],
    },
    {
      id: 'z-tbp',
      label: 'TBP · iCasp9',
      title: 'TBP locus (chr6) · primary pan-lineage safety switch',
      gates: 'Test 5',
      action: 'Insert the primary AP1903-triggered iCasp9 safety switch linked to housekeeping TBP on chromosome 6',
      elems: [
        { label: 'TBP', sub: 'ubiquitous promoter', kind: 'reg', grow: 1.8 },
        { label: 'iCasp9', sub: 'pan-lineage switch #1 (AP1903)', kind: 'cds', grow: 2.6 },
      ],
      notes: [
        'Anchors pan-lineage AP1903 erasability to essential housekeeping TBP on chromosome 6 to resist silencing across mature endocrine and vascular lineages.',
        'Subject to the same OQ-012 clonogenic escape bound (U95 <= 1e-8) and GY-030 5-lineage whole-graft Gate 0V viral + stressed-AP1903 qualification as every other canonical arm (bank qualification never authorizes clinical lot release on its own).',
      ],
      pmids: ['35795779', '27626039'],
    },
    {
      id: 'z-cdk1',
      label: 'CDK1 · HSV-TK',
      title: 'CDK1 locus (chr10) · dividing-cell backup safety switch',
      gates: 'Test 5',
      action: 'Insert a dividing-cell HSV-TK backup switch at CDK1 on chromosome 10, independent of chr6',
      elems: [
        { label: 'CDK1', sub: 'dividing-cell locus', kind: 'reg', grow: 1.8 },
        { label: 'HSV-TK', sub: 'backup switch #2 (ganciclovir)', kind: 'cds', grow: 2.6 },
      ],
      notes: [
        'Places an orthogonal dividing-cell backup switch (CDK1::HSV-TK) on chromosome 10, physically separate from TBP::iCasp9 on chromosome 6.',
        'Bounded strictly as dividing-escape containment alongside pan-lineage TBP::iCasp9—never a post-mitotic whole-graft substitute (rule GY-002)—because published 0/20 EnSC mouse teratoma absence still carries an exact one-sided 95% upper bound of 13.91%.',
      ],
      pmids: ['30429614', '39696686'],
    },
  ],
};

export const stagedScenarios: StagedScenario[] = [designYStaged, designD1Staged, designZStaged];
export const allBlueprintDesigns: BlueprintDesign[] = [...scenarios, ...stagedScenarios];

export const niche = [
  { k: 'Cell mix', v: '60% beta, 30% alpha, 10% delta by default, matured under ALK5i-free Stage-7 culture (rule GY-024) and gated on two-pulse glucose perifusion with adult-islet controls; higher-beta mixes (70:20:10) are allowed only if oxygen demand, shut-off and glucagon retention all pass.' },
  { k: 'Cluster size', v: '≤ 120 µm in the scored baseline (≤ 100 µm in thinner-core Stage-0 designs with ordered microwells, rule GY-020), plus a 65 µm staggered-bilayer specification (Gate Bilayer-1, GY-028) for Route 3P and Route 4.' },
  { k: 'Blood vessels', v: 'Proposed stem-cell-derived blood-vessel fragments (iECs and pericytes, verified free of residual Stage-7 kinase inhibitor under GY-024), tested in models across delayed and zero-vessel bounds; unmeasured in a graft.' },
  { k: 'Early oxygen support', v: 'Route 1 (Designs A & X): CaO2 oxygen layer paired strictly with wet-sieved beads (≤ 50 µm) and ≥ 20 µm planar human catalase (P04040) barrier films (coupled Gates 31 & 44). Route 2 (Design B): 140 µm bead-free pre-vascularized sheet. Y defaults to Route 3P (peroxide-free 65 µm pouch). D and Z default to Route 4 (omental fold, 18–24 h ex vivo rest, Gate 35). Both routes are options for all three. The ≥ 15.0 mmHg floor is modelled only.' },
  { k: 'Layer thickness', v: '350 µm total in the scored baseline (119 µm oxygen core; thinned to 100 µm in Stage-0 proposals), 140 µm for bead-free Route 2, 180–200 µm ribbon slots for removable Route 3P, and folded 65 µm bilayer geometry for Route 4.' },
  { k: 'Gel particles & biologics', v: 'Protective proteins and outer-ring clotting barriers (Islet-GUARD, Islet-SHIELD and Cuff-v2) are staged alongside the cells to calm early clotting and immune attack, with full details on the Therapeutics page. For scarring around the pouch, a thin drug-free polymer coating now leads the main track (replacing earlier pirfenidone drug coatings, with a backup kept in cold storage and Design A kept strictly drug-free).' },
];

export const assets = assetList.map((a) => ({
  ...a,
  title: fillTokens(a.title),
  what: fillTokens(a.what),
}));

export const reproduce = `# in a clone of https://github.com/openislet/openislet (needs Python 3.10 or newer)
python3 -m venv ../openislet-venv
../openislet-venv/bin/pip install -r requirements.txt

# check every public file against its checksum
../openislet-venv/bin/python -B scripts/generate_release_manifest.py --verify-public-bundle

# run the tests and the acceptance suite
../openislet-venv/bin/python -B -m pytest -p no:cacheprovider
../openislet-venv/bin/python -B tests/test_adversarial_acceptance.py`;
