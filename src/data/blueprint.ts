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
  id: 'Y' | 'D1';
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
  ],
  pmids: ['23307570', '28860464', '26455413', '22696657', '11242052', '35795779', '27626039'],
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
    'Does not stop the patient’s own cells passing on cell debris (rule GY-010).',
  ],
  pmids: ['34407395', '28615073', '31492834', '19503104', '28671664', '30032427'],
};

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
          'Full-length CD47 can slow insulin release; the surface-anchored form was tested in non-islet immune, blood-stem-cell and endothelial models, so insulin secretion and macrophage protection in stem-cell islets are compared side by side.',
          'The HLA-E peptide is a candidate immune signal: on soluble HLA-E*01:03 none of the six human leader peptides in Lin 2023 reaches a fourfold NKG2C-over-NKG2A affinity gap on its own (kept separate from older HLA-E*01:01 monomer assays), and VMAPRTLFL acts as an activating NKG2C control.',
          'Stage-0 checks measure surface density across every cell type, track promoter DNA methylation in Arm 1B across maturation, confirm nearby genes remain undisturbed, and compare a 20-construct two-strand splice-cleaned HLA-E panel (peptides, linkers, an optional D227K/T228A CD8-blocking control and the silent B2M exon-2 stop-signal adjustment) alongside the untouched reference donor across paired resting and interferon-stimulated NK subsets, UL40-reactive killer T cells and regulatory CD8+ T cells.',
        ],
        pmids: ['38508139', '37156915', '37820008', '30778232', '28504668', '37264229', '26382247', '10428963'],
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
          'Screening 112 germline type 1 diabetes genetic regions (from the top 200 OpenTargets entries after stripping drug-target, MODY, type 2 diabetes and exocrine confounders) converged on shared host-immune IL-1β and Fas-ligand bystander killing while ruling out 16 misleading gene targets we must not switch off—including the 16p13 nearest-gene mitophagy regulator CLEC16A (where risk variants loop to inflammatory DEXI instead), protective beta-cell survival brakes (PTPN2, TNFAIP3, BACH2, CTSH, SOCS1, GLIS3, DLK1 and INS), necroptosis brakes (CASP8 and FADD), and CXCL10 switch regulators (JAK1, STAT1, IFNGR1, IRF1 and TNFRSF1A). Stage-0 tests therefore evaluate a held 6-arm Multi-miR(IL1R1 + FAS) synthetic-intron challenger panel (4,398-bp donor / 4,688 bp single-AAV6, zero added foreign peptides in primary ARM5) and seven standalone zero-bystander FAS/IL1R1 base-editor stop comparators, gated on UMI splicing, miR-375 AGO2 retention, postprandial IL-1β insulin release and >= 99.99% iCasp9 kill (while retiring soluble endothelial IL1R2 decoys).',
        ],
        pmids: ['28526819', '30952982', '28813417', '28462820', '29345283', '35880017', '24332856', '22426547', '21368762', '15538371', '28092375', '34127860', '34012112', '24949970', '30478640', '24608439', '24982147'],
      },
      aavs1,
    ],
  },
  {
    id: 'B',
    name: 'Design B',
    summary: 'B1: 6 loci + INS edit; B2: 5 loci ± TYK2 prime edit',
    headline: 'Design B family: HLA-C-retaining hypotheses',
    aim: 'Test matched HLA-C retention; no exact B product benefit or patient eligibility is established.',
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
          'Stages six 2A-free research comparators (c1..c6 in islet1_design_b_complete_constructs_v0.8.0.fasta, binding primary CXCL10 c1 and divergent AAVS1 CD47 + iCasp9 c5 at State 3 with execution_supported = false), reconciling complete +CD47 Design B reference-unmatched 8–11-amino-acid stretches at 108 mature / 109 precursor in B2 and 146 / 147 in B2 + TYK2 P1104A while requiring resting (0 h) and interferon-stimulated (24 h) promoter-of-origin 5′-RACE (N_UMI_eff >= 3,689, insert-matched controls, and omitted/null c1/c2 PD-L1 start-site holds) plus conditional AAV-ITR RNA-origin checks; actual expression and antigen presentation remain unmeasured.',
          'Inserting an EIF4G2-driven bicistronic cassette into the 73-nt INS 3′-UTR (OQ-011) is permanently retired (rule GY-022: 48.6% non-beta graft cells unshielded, 37.1x 3′-UTR expansion and 8/15 guides hitting PTBP1 ins-PRS). In the four-hurdle assessment, Design B pairs B2 (TYK2 P1104A) with the 140 µm bead-free pre-vascularized sheet comparator as an independent chemical-free route.',
        ],
        pmids: ['12370285', '22618870', '12951775', '31914802', '11696543', '21029861', '27667365'],
      },
      aavs1,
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
  title: 'INS gene: one base edit',
  gates: 'Test 2B',
  action: 'Make one base edit in the insulin gene',
  elems: [
    { label: 'INS signal sequence', sub: 'base edit', kind: 'edit', grow: 2 },
    { label: 'Hidden start signal', sub: 'removed, insulin unchanged', kind: 'edit', grow: 2 },
  ],
  notes: [
    'Designed to make the graft’s own insulin a harder target for the autoimmune attack. A base edit changes DNA letters without cutting both strands.',
    'It also removes a hidden start signal in the insulin gene. That signal can make a faulty insulin-like fragment, which T cells in people with type 1 diabetes have been reported to attack.',
    'It cannot hide the other proteins the attack is known to target (GAD65, IA-2 and ZnT8), or stop the patient’s own immune cells passing on cell debris (rule GY-010), so that warning stays on.',
    'Whether it helps, and whether insulin works normally afterwards, is unmeasured. It is one more edit to manufacture, and the model charges a small penalty for it.',
  ],
  pmids: ['28263308'],
};

// The scores come from the same data as the rest of the site, so these words cannot go stale. If the data has no Design X row the numbers are left out.
const xRow = release.designs.find((d) => d.id === 'X');
const xScoreWords = xRow
  ? `The computer model scores it ${xRow.children.toFixed(4)} for children (${xRow.composite.toFixed(4)} overall), ranked ${xRow.rank} of ${release.counts.designs.toLocaleString('en-US')}, tied with another design. `
  : '';

const designX: Scenario = {
  id: 'X',
  name: 'Design X',
  summary: 'Design A plus one INS base edit (scored); a separate unscored proposal with upgrades, none built',
  headline: 'Design X: Design A plus one small insulin-gene edit',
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
      text: 'A separate Stage-0 version with proposed upgrades: a new switch for the HLA-E and CD47 “don’t attack me” signals paired with a 20-variant HLA-E panel to avoid triggering activating NKG2C natural killer cells, a 6-arm CXCL10 synthetic-intron Multi-miR(IL1R1 + FAS) bystander-receptor shield (plus standalone zero-bystander FAS/IL1R1 base-editor stop comparators), a protective starting cell line, and an outer-ring Fas-ligand gel (tested alongside a streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers across anti-PEG and anti-streptavidin human sera, plus segregated Arm 1/2/3 post-depletion Gate 0d and paired intact-plus-increment CD16+ ADCC limits) paired with ordered microwells, wet-sieved calcium-peroxide beads of 50 µm or less and recombinant human catalase (P04040) barrier films at least 20 µm thick around a 100 µm central oxygen layer. It does not include the insulin-gene edit. Across all designs, the zinc transporter SLC30A8 (ZnT8) is kept intact, four extra candidate edits (TYMS, NLRC5, endogenous CD274 and TXNIP) stay held outside core designs behind written lab pass rules (alongside Stage 0’s separate <= 20% wildcard allocation testing the non-executable 140 µm bead-free Design Z product entry ISLET1_Z_X_MOL_140UM_ZERO_CAO2 and the virus-free eePASSIGE B2M attP landing-pad Design Y comparator FASTA with held >= 63,000 / >= 90,000 GE pseudo-attP/attB ddPCR checks, the staged 6-construct 2A-free Design B research-comparator FASTA on State-3 hold, and the archival NM_021999.5 ITM2B reserve FASTA held at 0% active weight behind 72-h/Day-28/Day-84 dual-modality IAPP checks; rule GY-023), and every batch readout binds to immutable bank, lot and assembled-device provenance scopes with 69-key gnomAD v4.1 + donor WGS target verification, per-locus phased BAF checks, and donor-blocked Student-t and 6 + 6 two-seedline Welch equivalence gates. None of this has been tested in the lab or added to the fixed grid score.',
    },
  },
  proposals: [
    {
      art: 'signals',
      title: 'Redesigned “don’t attack me” and receptor shields',
      text: 'A new DNA switch, a cysteine-cleaned CD47 protein and a 20-construct splice-cleaned HLA-E panel screened to avoid triggering activating NKG2C natural killer cells while keeping NKG2A protection (plus an optional D227K/T228A control against viral-reactive killer T cells), paired at CXCL10 with a 6-arm synthetic-intron Multi-miR(IL1R1 + FAS) shield that dials down the cell’s own IL-1 and Fas bystander death receptors inside one AAV6 virus. Held behind Stage-0 lab pass gates; not in the fixed grid score.',
    },
    {
      art: 'line',
      title: 'A protective stem-cell line and base-edit comparators',
      text: `Start from a stem-cell line that already carries a natural variant of the insulin gene linked to a lower risk of type 1 diabetes, alongside testing how a naturally protective TYK2 variant behaves across the ${release.counts.virtualPatients.toLocaleString('en-US')}-patient simulation and comparing seven standalone zero-bystander FAS and IL1R1 base-editor stop alleles. Choosing a starting line is not an edit, and any protection is unproven.`,
    },
    {
      art: 'gel',
      title: 'Ordered microwells, human catalase barrier and streptavidin-free cuff comparator',
      text: 'Pairs ordered microwells (capping clusters at 80 to 100 µm against 3D crowding), wet-sieved calcium-peroxide beads of 50 µm or less and recombinant human catalase (P04040) barrier films at least 20 µm thick around a thinner 100 µm central oxygen layer, while keeping Fas-ligand gel particles strictly in an outer boundary ring away from the beta cells. Stage-0 tests check peroxide clearance, pre-existing anti-PEG and Day-28 anti-streptavidin human serum neutralization alongside a held streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers (with 72-hour human hepatocyte safety), immune rebound once the gel washes out, and an optional CD55 complement shield with intact endogenous CD59.',
    },
  ],
};

export const scenarios: Scenario[] = [...named, designX];

const designYStaged: StagedScenario = {
  id: 'Y',
  name: 'Design Y-FullStack v2',
  summary: 'Staged allogeneic Mode-B comparator: sequential Bxb1 11-TU B2M docking + independent chr13 CLYBL hTMPK switch + Route 3P planar envelope',
  headline: 'Design Y-FullStack v2: staged allogeneic 11-TU landing pad on Route 3P',
  stagedNotice:
    'Staged Mode-B comparator (IIP-0034, DEC-113; execution_supported: false). Not scored on the fixed 2,160-combination grid; evaluated in the exact 2^20 five-arm computational portfolio alongside Designs A, B, X and D1b-Auto-C v2. Six donor sequences are published in islet1_design_y_fullstack_v2_v0.8.0.fasta; assembly and function remain unmeasured.',
  aim: 'An off-the-shelf allogeneic architecture designed to consolidate humoral (CD64t), complement (CD46_WT), autoimmune (IL1RN, VTCN1, FSP1, SERPINB9, PD-L1) and vascular (CD200) shields into two sequential Bxb1 docking steps paired with a second, independent-chromosome safety switch and a removable peroxide-free Route 3P planar envelope.',
  risk: 'Sequential two-step large-cargo integration (10.5 kb + 6.9 kb = 17.2 kb, 11 transcription units) has not yet been demonstrated in hiPSC islets, 11-TU chromatin insulation and Day-28 retention are unmeasured, and Route 3P requires clean pre-vascularized host beds (>= 30–35 mmHg) with < 10 µm fibrin standoff.',
  rows: [
    { name: 'B2M · Step 1 (Half-A)', sub: '7 TUs via Bxb1 attB-GT (HLA-E, CD47, CD64t, CD46_WT, SERPINB9, PD-L1, CD200)', marks: 'spppps' },
    { name: 'B2M · Step 2 (Half-B)', sub: '4 TUs via Bxb1 attB-CA (IL1RN, VTCN1, FSP1, iCasp9 switch #1)', marks: 'nnsppp' },
    { name: 'CLYBL (chr13 switch #2)', sub: 'CDK1_300::hTMPK-F105Y (azidothymidine dividing-cell switch)', marks: 'nnnnnp' },
    { name: 'CIITA & CXCL10', sub: 'DSB-free TadCBEd cytosine base-edit knockouts', marks: 'npnsnn' },
    { name: 'Route 3P planar envelope', sub: 'Removable dual-ribbon pouch (SubARS-300 / Hybrid-333, 65 µm bilayer, no CaO2)', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'y-b2m-a',
      label: 'B2M Half-A',
      title: 'B2M Step-1 landing donor (Half-A, 10,450 bp, 7 TUs)',
      gates: 'Tests 2A, 2B, 3, 4',
      action: 'Disrupt B2M via eePASSIGE attP-GT and dock 7 insulated immune-shield units plus an embedded attP-CA landing site',
      elems: [
        { label: 'HLA-E + CD47', sub: 'NK & macrophage shield', kind: 'cds', grow: 2 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'CD64t + CD46_WT', sub: 'ADCC & complement', kind: 'cds', grow: 2.2 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'SERPINB9 + PD-L1', sub: 'granzyme & T-cell', kind: 'cds', grow: 2.2 },
        { label: 'hCDH5::CD200', sub: 'vascular shield', kind: 'cds', grow: 1.8 },
        { label: 'attP-CA', sub: 'Step-2 dock', kind: 'reg', grow: 1 },
      ],
      notes: [
        'B2M Step-1 donor (DESIGN_Y_FULLSTACK_v2_B2M_HALF_A_ATTB_GT, 10,450 bp, 0x 2A, 1 ectopic GPI client) docks into a 52-bp attP-GT site in B2M exon 1 without double-strand breaks.',
        'Embeds an orthogonal 48-bp attP-CA site at the Barrier3_HOXA_CTCF_C5 chromatin seam for sequential Step-2 docking.',
        'CD46_WT is primary (11-TU); a 12-TU CD55 + CFH comparator stays on hold pending a dedicated Step-2 donor and PIGK GPI-competition checks (Y-05, Y-06).',
      ],
      pmids: ['38858586', '42749803', '41543848', '35297680', '42020736'],
    },
    {
      id: 'y-b2m-b',
      label: 'B2M Half-B',
      title: 'B2M Step-2 landing donor (Half-B, 6,909 bp, 4 TUs)',
      gates: 'Tests 2B, 4, 5',
      action: 'Dock 4 sterile-resilience and safety-switch units into Half-A’s embedded attP-CA site to complete the 17,237-bp 11-TU payload',
      elems: [
        { label: 'attB-CA', sub: 'docking seam', kind: 'reg', grow: 1 },
        { label: 'IL1RN', sub: 'IL-1Ra decoy', kind: 'cds', grow: 1.6 },
        { label: 'VTCN1', sub: 'T-cell brake', kind: 'cds', grow: 1.6 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'FSP1 / AIFM2', sub: 'ferroptosis shield', kind: 'cds', grow: 1.8 },
        { label: 'UCOE + iCasp9', sub: 'Switch #1 (AP1903)', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Completes the 17,237-bp 11-TU 0x-2A reference payload (5 unique CTCF insulators separating 6 chromatin blocks; junction QC and Day-28 >= 80% retention pending under Y-05).',
        'IL1RN requires 10–100x molar excess over IL-1beta with < 5% basal leak and conjunctive two-pulse GSIS non-inferiority against CTRL_EQUAL_SPACING and donor-matched controls (Y-07).',
        'iCasp9 (Switch #1) enforces the exact 1e-8 clonogenic escape bound (U95 <= 1e-8, N_eff >= 299,573,228) alongside independent chr13 Switch #2.',
      ],
      pmids: ['21813778', '24848066', '26773144', '35795779', '42056515'],
    },
    {
      id: 'y-clybl',
      label: 'CLYBL Switch',
      title: 'CLYBL Intron-2 independent-chromosome safety switch (2,297 bp)',
      gates: 'Test 5',
      action: 'Insert a double-insulated dividing-cell azidothymidine switch (CDK1p::hTMPK-F105Y) on chr13q32.3, separate from chr15 B2M',
      elems: [
        { label: 'cHS4 (C72T/C73A)', sub: '250-bp insulator', kind: 'ins', grow: 1.5 },
        { label: 'CDK1_300', sub: 'dividing-cell promoter', kind: 'reg', grow: 1.8 },
        { label: 'hTMPK-F105Y', sub: 'AZT prodrug switch #2', kind: 'cds', grow: 2.4 },
        { label: 'DM1 CTCF', sub: '80-bp insulator', kind: 'ins', grow: 1.2 },
      ],
      notes: [
        'Placed on chr13q32.3 CLYBL Intron 2 so loss of chr15 (carrying B2M::iCasp9) cannot simultaneously delete Switch #2 (DEC-053).',
        'Gate Y-09 requires <= 0.1% quiescent G0 beta-cell leak, >= 4-log10 dividing-cell AZT kill after forced chr15 loss, and verified ZM447439 <= 0.005 µM washout (GY-024).',
        'Sato 2007 observed hTMPK activity in both dividing and non-dividing cells, so quiescent beta-cell selectivity remains a mandatory Stage-0 gate.',
      ],
      pmids: ['17375075', '39696686', '41690310'],
    },
    {
      id: 'y-cbe',
      label: 'CIITA & CXCL10',
      title: 'DSB-free TadCBEd knockouts at CIITA and CXCL10',
      gates: 'Tests 2A, 2B',
      action: 'Switch off HLA class II (CIITA) and CXCL10 chemokine initiation (M1I) using cytosine base editing without double-strand cuts',
      elems: [
        { label: 'CIITA', sub: 'TadCBEd LOF', kind: 'edit', grow: 2 },
        { label: 'CXCL10', sub: 'TadCBEd M1I off', kind: 'edit', grow: 2 },
      ],
      notes: [
        'Avoids multiplex Cas9 double-strand breaks (which drive chromosomal rearrangements and AAV fragment capture) while eliminating HLA class II and pro-inflammatory CXCL10 secretion.',
        'Requires full C>T + A>G + indel haplotype sequencing across reconciled CIITA isoforms with off-target U95 <= 0.10% (Y-01) and CAST-Seq < 1e-5.',
      ],
      pmids: ['36357719', '31570731', '9184229'],
    },
  ],
};

const designD1Staged: StagedScenario = {
  id: 'D1',
  name: 'Design D (Autologous D1b-Auto-C v2)',
  summary: 'Staged autologous Mode-B rescue arm: patient-derived CiPSC + phased HLA-A/B CBE keeping self HLA-C + 5 single-AAV6 donors + Route 3P',
  headline: 'Design D (Autologous D1b-Auto-C v2): patient-derived N=1 rescue arm on Route 3P',
  stagedNotice:
    'Staged Mode-B comparator (IIP-0035, DEC-114; execution_supported: false). Not scored on the fixed 2,160-combination grid; modeled in the exact 2^20 five-arm portfolio as an orthogonal high-cPRA (> 80%) / allo-refractory rescue arm alongside universal off-the-shelf Designs A, B, X and Design Y-FullStack v2. Five single-AAV6 donor sequences are published in islet1_d1b_auto_v2_v0.8.0.fasta; assembly and function remain unmeasured.',
  aim: 'A patient-specific autologous CiPSC comparator designed to diversify the allogeneic rejection hurdle (H2) for high-cPRA (> 80%) or allo-refractory recipients, keeping the patient’s own HLA-C while adding an autoimmune shield and dual independent-chromosome safety switches inside single-AAV6 caps (<= 4,700 bp).',
  risk: 'N=1 GMP reprogramming and 6-locus editing turnaround (modeled 29–41 weeks, screened p1 = 62% / 55% ITT) creates manufacturing attrition; autologous origin alone does not stop autoimmune recurrence (Sutherland 1989; Shi 2026); standalone 4-arm D1b misses 57.92% locked at p1 = 62% (56.71–57.36%); and SP-3C/SP-4C HLA-C homozygotes are routed out under D1-01.',
  rows: [
    { name: 'HLA-A & HLA-B (keep self HLA-C)', sub: 'N=1 phased-WGS CBE knockouts; retain patient’s own HLA-C', marks: 'npnpnn' },
    { name: 'CIITA (L1A / L1B)', sub: 'Single-AAV6: CD64t + IL1RN (L1A) or CD46_WT comparator (L1B)', marks: 'npppsn' },
    { name: 'CXCL10 (L2)', sub: 'Single-AAV6: endogenous CXCL10::SERPINB9 + CD274p::PD-L1', marks: 'nnsppn' },
    { name: 'AAVS1 (L3 · chr19)', sub: 'Single-AAV6: VTCN1 + splice-hardened UCOE_2strand_455::iCasp9 (Switch #1)', marks: 'nnspnp' },
    { name: 'CLYBL (L4 · chr13)', sub: 'Single-AAV6 tandem +/+: FSP1 + 404-bp barrier + CDK1_300::hTMPK (Switch #2)', marks: 'nnnsps' },
    { name: 'Route 3P planar envelope', sub: 'Removable dual-ribbon pouch (SubARS-300 / Hybrid-333, 65 µm bilayer, no CaO2)', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'd1-hla',
      label: 'HLA-A, B & C',
      title: 'Phased N=1 HLA-A and HLA-B base edits (self HLA-C retained)',
      gates: 'Tests 2A, 3',
      action: 'Switch off HLA-A and HLA-B with DSB-free CBE while preserving >= 99.0% intact self HLA-C verified by phased long-read WGS',
      elems: [
        { label: 'HLA-A', sub: 'N=1 CBE off', kind: 'edit', grow: 1.5 },
        { label: 'HLA-B', sub: 'N=1 CBE off', kind: 'edit', grow: 1.5 },
        { label: 'Self HLA-C', sub: 'patient allele kept', kind: 'keep', grow: 2.2 },
      ],
      notes: [
        'Gate D1-01 requires two-field HLA-A/B/C typing plus KIR genotyping against the 23-allele Lin 2023 Table 1 inventory; SP-3C/SP-4C homozygotes route to Design Y-FullStack v2 or conceptual D1a.',
        'Gate D1-02 enforces OFFGRID_GUARD_011 phased long-read WGS (>= 3 mismatches to patient HLA-C/E, >= 99.0% WT HLA-C, < 0.5% bystander C>T, 0.0% chr6p21.3 deletion) paired with KIR3DL1+ missing-Bw4 NK lysis <= 8.0% (D1-06).',
        'Autologous CiPSC starting material uses sun-protected ADSC vs blood comparator WGS rejecting TP53/BCOR/PPM1D/20q11.21/1q32.1 gains and >= 1,000x NUMT-filtered chrM heteroplasmy < 1.0% (D1-03).',
      ],
      pmids: ['37264229', '35953586', '31427818', '41999746', '39753706', '41436438'],
    },
    {
      id: 'd1-l1',
      label: 'CIITA (L1A/L1B)',
      title: 'CIITA Exon-5 single-AAV6 donor (L1A primary 3,455 bp / L1B comparator 4,100 bp)',
      gates: 'Tests 2A, 2B, 3',
      action: 'Disrupt CIITA (HLA class II off) while inserting CD64t[1-313] plus IL1RN (L1A, viral-receptor-clean) or CD46_WT (L1B, Gate-0V screened)',
      elems: [
        { label: 'CD274p::IL1RN (L1A)', sub: 'or PGK1::CD46_WT (L1B)', kind: 'cds', grow: 2.4 },
        { label: 'HOXA CTCF', sub: '80-bp insulator', kind: 'ins', grow: 0.9 },
        { label: 'EEF1A1::CD64t', sub: 'Fc/ADCC shield', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Primary L1A (3,455 bp donor / 3,745 bp AAV6) avoids adding a viral receptor while expressing inducible IL1RN and constitutive CD64t[1-313] (no 2A tags, 0 introns).',
        'Secondary comparator L1B (4,100 bp / 4,390 bp AAV6) substitutes PGK1_250::CD46_WT and requires a lot-matched Gate 0V viral-clearance record (D1-09); any Gate 0V failure automatically routes back to L1A.',
      ],
      pmids: ['41543848', '21813778', '34407395'],
    },
    {
      id: 'd1-l2',
      label: 'CXCL10 (L2)',
      title: 'CXCL10 Exon-1 single-AAV6 donor (L2, 3,701 bp / 3,991 bp AAV6)',
      gates: 'Tests 2B, 4',
      action: 'Insert native SERPINB9 under the endogenous CXCL10 promoter plus insulated CD274p::PD-L1',
      elems: [
        { label: 'Endog. CXCL10', sub: 'NF-kB-preserving', kind: 'reg', grow: 1.5 },
        { label: 'SERPINB9', sub: 'granzyme B block', kind: 'cds', grow: 2 },
        { label: 'HBA CTCF', sub: '80-bp insulator', kind: 'ins', grow: 0.8 },
        { label: 'CD274p::PD-L1', sub: 'T-cell brake', kind: 'cds', grow: 2 },
      ],
      notes: [
        'Fits cleanly inside a single AAV6 capsid (3,991 bp packaged, 709 bp headroom) with zero 2A linkers.',
        'Gate D1-08 checks allele-conditional CD8+ lysis (including HLA-C*03:04 insulin A11-19 / A13-21 peptide-reactive T cells where present, Amdare 2026) and intact T1D serum C5b-9 (k = 0, N >= 59 for U95 <= 5.0%).',
      ],
      pmids: ['41764741', '2642862', '20086230', '41765034'],
    },
    {
      id: 'd1-l3',
      label: 'AAVS1 (L3)',
      title: 'AAVS1 Intron-1 single-AAV6 donor (L3, 4,320 bp / 4,610 bp AAV6)',
      gates: 'Tests 2B, 5',
      action: 'Insert RPLP0::VTCN1 plus splice-hardened UCOE_2strand_455 + EEF1A1::iCasp9 (Switch #1) on chr19q13.42',
      elems: [
        { label: 'DM1 CTCF', sub: 'insulator', kind: 'ins', grow: 0.8 },
        { label: 'RPLP0::VTCN1', sub: 'B7-H4 T-cell brake', kind: 'cds', grow: 2 },
        { label: 'HBB 5HS4 + UCOE_2s', sub: 'anti-silencing', kind: 'ins', grow: 1.7 },
        { label: 'EEF1A1::iCasp9', sub: 'Switch #1 (AP1903)', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Uses IIP-0026 two-strand splice-hardened UCOE_2strand_455 to guard iCasp9 expression across Stage-7 maturation (D1-05 requires L3 Day-28 retention >= 80.0%).',
        'Gate D1-07 caps soluble VTCN1 / NRD1 proteolytic shedding at <= 10.0% (monitoring rationale from Radichev 2014/2016), and Gate D1-04 enforces exact Clopper–Pearson U95 <= 1e-8 (N >= 299,573,226 at unit detection).',
      ],
      pmids: ['24848066', '26773144', '35795779', '22696657'],
    },
    {
      id: 'd1-l4',
      label: 'CLYBL (L4)',
      title: 'CLYBL Intron-2 tandem single-AAV6 donor (L4, 4,067 bp / 4,357 bp AAV6)',
      gates: 'Tests 4, 5',
      action: 'Insert tandem +/+ TUBA1B::FSP1 and 404-bp insulated CDK1_300::hTMPK-F105Y (Switch #2) on chr13q32.3',
      elems: [
        { label: 'HBB CTCF', sub: 'insulator', kind: 'ins', grow: 0.8 },
        { label: 'TUBA1B::FSP1', sub: 'ferroptosis shield', kind: 'cds', grow: 2 },
        { label: '404-bp barrier', sub: 'SPA+MAZ4+cHS4', kind: 'ins', grow: 1.5 },
        { label: 'CDK1_300::hTMPK', sub: 'Switch #2 (AZT)', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Strictly tandem (+/+) orientation separated by a 404-bp SPA_MAZ4 + cHS4 barrier eliminates divergent promoter bleed while keeping FSP1 Met1-Gly2 myristoylation intact.',
        'Gate D1-04 requires G0 leak <= 0.1%, HLA-C*07:01/02 RYAFSGVAY ELISpot <= 0.1%, and >= 4.0-log10 AZT kill after forced chr19 loss; Gate D1-05 requires L4 Day-28 retention >= 80.0% and RSL3 survival >= 80.0%.',
      ],
      pmids: ['17375075', '41690310', '38843830', '36944335'],
    },
  ],
};

export const stagedScenarios: StagedScenario[] = [designYStaged, designD1Staged];
export const allBlueprintDesigns: BlueprintDesign[] = [...scenarios, ...stagedScenarios];

export const niche = [
  { k: 'Cell mix', v: '60% beta, 30% alpha, 10% delta by default, matured under ALK5i-free Stage-7 culture (10 nM T3 + 1 mM NAC + logged ZM447439; terminal ALK5i II barred, rule GY-024) and gated on locked-clock two-pulse Readout 2 checks with adult-islet controls, inert-tracer alignment (tau_chamber <= 0.50 min) and automatic Gate 0S escalation above 138.3 IU stored insulin; higher-beta mixes (70:20:10 or 70:25:5) scale loading by measured per-beta insulin output ((6/7) × (out_A / out_B) × 1,500 IEQ/cm²) across n = 8 confirmation blocks and replace 60:30:10 only if OCR <= 0.90×, dual-band worst-face oxygen >= 15.0 mmHg, insulin shut-off and glucagon retention (>= 0.85× AUC, >= 2.0× fold) all pass' },
  { k: 'Cluster size', v: '120 µm or less in the baseline model (capped at 100 µm in the thinner-core Stage-0 designs, with Stage-0 microwell spacing, unrounded multi-mesh worst-face oxygen checks and dose-matched 80 µm comparisons at 142.22 / 152.83 µm pitch against 12.64–13.05 mmHg edge dips; rule GY-020), plus a preregistered fixed-pitch 65 µm staggered-bilayer specification (Gate Bilayer-1 at 104.16 µm pitch, d_rms3 <= 65 µm, d_max <= 70 µm) paired with calibrated KRBH / flow-through respirometry (Gate Resp-1; IIP-0033, GY-028)' },
  { k: 'Blood vessels', v: 'Proposed stem-cell-derived blood-vessel fragments (requiring analytical LC-MS/MS <= 0.005 µM ZM447439 washout across >= 3 washes plus verified pre-co-assembly endothelial vascular function before mixing with mitotic iEC/pericyte vessels; rule GY-024); tested in the model across late-connecting and weaker vessels alongside a zero-vessel lower bound, plus Stage-0 zero-primate contrasts comparing omental vs suprafascial perfusion and 140 µm Design Z with and without donor vessel cells, and unmeasured in a graft' },
  { k: 'Early oxygen support', v: 'Route 1 (Designs A & X): silicone-peroxide layer (791.5 mg CaO2 kept unchanged; standalone closed-slab M101 hemoglobin bounded below 9 seconds above 15 mmHg) product-bound strictly to recombinant human catalase (P04040, Day-7 >= 70% and Day-14 >= 73,800 IU retention within <= 158,300 U pre-cure and <= 0.50 EU endotoxin caps, wet-sieved d_99 <= 50 µm beads, >= 20 µm barrier films holding z = 70 µm peroxide <= 2.5 µM, 120-h respirometry / Gate Resp-1 and 4-arm Nec-1s × Ferrostatin-1 conditioning). Route 2 (Design B): 140 µm bead-free pre-vascularized sheet. Route 3P (staged Design Y-FullStack v2 & autologous D1b-Auto-C v2): peroxide-free removable dual-ribbon planar envelopes (SubARS-300 / Hybrid-333, 6 bilateral modules, 180–200 µm slot height, 65 µm bilayer) gated on >= 30–35 mmHg pre-vascularized beds, < 10 µm fibrin standoff, <= 15 N single-ribbon pull-out and <= 3.0 min insulin shut-off (IIP-0034)' },
  { k: 'Layer thickness', v: '350 µm total thickness in the scored baseline (119 µm central oxygen layer, thinned to 100 µm in Stage-0 proposals with primary 390 µm or 2 × 105 µm barrier-film geometries), 140 µm in the bead-free pre-vascularized comparator (Route 2, gated on unrounded >= 15.0 mmHg worst-face oxygen and separated Day-30/90 retrieval vs zero-event shedding), and 180–200 µm ribbon slots in the staged Route 3P removable planar envelope (SubARS-300 / Hybrid-333; IIP-0034); safe dose, area and oxygen margins remain unvalidated in the lab' },
  { k: 'Gel particles', v: 'Temporary clotting-control and Fas-ligand gel particles (outer boundary ring in Stage-0 Design X, tested across anti-PEG and Day-28 anti-streptavidin human sera alongside a held streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers); Stage-0 tests enforce segregated Arm 1/2/3 post-depletion Gate 0d checks, paired intact-plus-increment CD16+ ADCC limits (<= 5.0%; rule GY-023), 72-hour human hepatocyte safety, and an optional CD55 complement shield' },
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
