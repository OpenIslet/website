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
    'IIP-0041 additionally stages a 6-construct Core A/B/X CIITA Exon 5 Mode-B FASTA (<= 4,390 bp nominal packaged, Delta K = 0): Wave-5 Go scope tests CD64t[1-313] + IL1RN alongside single-gene controls while keeping CD46 comparators on hold behind Gate 0V viral checks, holding Siglec-7/-9 (LQS8%) as an unfunded research comparator, and permanently banning ectopic ST6GAL1 glycan remodeling (rule GY-029).',
    'Does not stop the patient’s own cells passing on cell debris (rule GY-010); Wave-5 pairs this with the Track-A 2-component Islet-SHIELD protein cocktail (IIP-0042 / IIP-0044) targeting host HLA-DQ2.5/DQ8-trans/DQ8 outside the graft.',
  ],
  pmids: ['34407395', '28615073', '31492834', '19503104', '28671664', '30032427', '37643018', '42875686'],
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
          'Full-length CD47 can slow insulin release and endogenous CD47/TSP-1 rises under hypoxia (Ghimire 2023; Kale 2025); the surface-anchored form was tested in non-islet immune, blood-stem-cell and endothelial models (Xu 2024) while retaining mature Ser64/Ser79 glycosaminoglycan sites (Kaur 2011), so insulin secretion, ER stress/UPR, deconvolved surface density (without an unmeasured upfront ceiling, IIP-0047) and macrophage protection in stem-cell islets are compared side by side under normoxia and low oxygen ± TSP-1.',
          'The HLA-E peptide is a candidate immune signal: on soluble HLA-E*01:03 none of the six human leader peptides in Lin 2023 reaches a fourfold NKG2C-over-NKG2A affinity gap on its own (kept separate from older HLA-E*01:01 monomer assays), and VMAPRTLFL acts as an activating NKG2C control.',
          'Stage-0 checks measure surface density specifically in the resting, pre-interferon (0 h) state across every cell type (rule GY-009, rescoped in IIP-0048 to the active internal EEF1A1-core and Syn_5xISRE_minP promoters rather than the endogenous B2M promoter), track promoter DNA methylation and 0 h / 24 h 5′-RACE start-site attribution in Arm 1B across maturation (OQ-019), confirm nearby genes remain undisturbed, and gate any constitutive/hybrid HLA-E promoter upgrade (within Arm 1B’s 436 bp AAV6 headroom) on the 20-construct two-strand splice-cleaned HLA-E panel (peptides, linkers, an optional D227K/T228A CD8-blocking control and the silent B2M exon-2 stop-signal adjustment) alongside the untouched reference donor across paired resting and interferon-stimulated NK subsets, UL40-reactive killer T cells and regulatory CD8+ T cells.',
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
          'Screening 112 germline type 1 diabetes genetic regions (from the top 200 OpenTargets entries after stripping drug-target, MODY, type 2 diabetes and exocrine confounders) converged on shared host-immune IL-1β and Fas-ligand bystander killing while ruling out 16 misleading gene targets we must not switch off—including the 16p13 nearest-gene mitophagy regulator CLEC16A (where risk variants loop to inflammatory DEXI instead), protective beta-cell survival brakes (PTPN2, TNFAIP3, BACH2, CTSH, SOCS1, GLIS3, DLK1 and INS), necroptosis brakes (CASP8 and FADD), and CXCL10 switch regulators (JAK1, STAT1, IFNGR1, IRF1 and TNFRSF1A). Stage-0 tests therefore evaluate a held 6-arm Multi-miR(IL1R1 + FAS) synthetic-intron challenger panel (4,398-bp donor / 4,688 bp single-AAV6, zero added foreign peptides in primary ARM5) and seven standalone zero-bystander FAS/IL1R1 base-editor stop comparators, gated on UMI splicing, miR-375 AGO2 retention, postprandial IL-1β insulin release, unpooled Ki-67/EdU beta-cell proliferation safety (IIP-0046: any elevation routes strictly as a safety hazard to the OQ-012 clonogenic bound and GY-024 > 138.3 IU gate, never as a benefit) and >= 99.99% iCasp9 kill (while retiring soluble endothelial IL1R2 decoys). A proposed gain-of-function FCMR (legacy FAIM3/TOSO) comparator stays strictly non-executable under rule GY-025 behind a single-plate CRISPRa pre-screen gated fail-closed first on Test-3 surface IgM binding, classical complement and CD16+ human-serum killing, then Ki-67/EdU proliferation safety, and only if clean on beating both Multi-miR(FAS) and FADD-siRNA (FADD knockout remains barred by GY-012; IIP-0046).',
        ],
        pmids: ['28526819', '30952982', '28813417', '28462820', '29345283', '35880017', '24332856', '22426547', '21368762', '15538371', '28092375', '34127860', '34012112', '24949970', '30478640', '24608439', '24982147', '25888699', '20042454', '26758067', '32668238', '41886504'],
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
      text: 'A separate Stage-0 version with proposed upgrades: a new switch for the HLA-E and CD47 “don’t attack me” signals paired with a 20-variant HLA-E panel to avoid triggering activating NKG2C natural killer cells, a 6-arm CXCL10 synthetic-intron Multi-miR(IL1R1 + FAS) bystander-receptor shield (plus standalone zero-bystander FAS/IL1R1 base-editor stop comparators), a protective starting cell line, and an outer-ring Fas-ligand gel (tested alongside a streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers across anti-PEG and anti-streptavidin human sera, plus segregated Arm 1/2/3 post-depletion Gate 0d and paired intact-plus-increment CD16+ ADCC limits) paired with ordered microwells, wet-sieved calcium-peroxide beads of 50 µm or less and macroscopic planar lamina-face recombinant human catalase (P04040) barrier films at least 20 µm thick around a 100 µm central oxygen layer (not per-bead shells; coupled on the exact same physical lot with empirical 336-h half-life, Hour 0–24 oxygen anti-lag, burst peroxide and open-sink perfusion under Gate 31 / GY-031, IIP-0045). It does not include the insulin-gene edit. Across all designs, the zinc transporter SLC30A8 (ZnT8) is kept intact, four extra candidate edits (TYMS, NLRC5, endogenous CD274 and TXNIP) stay held outside core designs behind written lab pass rules (alongside Stage 0’s separate <= 20% wildcard allocation testing the non-executable 140 µm bead-free Design Z product entry ISLET1_Z_X_MOL_140UM_ZERO_CAO2 and the virus-free eePASSIGE B2M attP landing-pad Design Y comparator FASTA with held >= 63,000 / >= 90,000 GE pseudo-attP/attB ddPCR checks, the staged 6-construct 2A-free Design B research-comparator FASTA on State-3 hold, and the archival NM_021999.5 ITM2B reserve FASTA held at 0% active weight behind 72-h/Day-28/Day-84 dual-modality IAPP checks; rule GY-023), and every batch readout binds to immutable bank, lot and assembled-device provenance scopes with 69-key gnomAD v4.1 + donor WGS target verification, per-locus phased BAF checks, and donor-blocked Student-t and 6 + 6 two-seedline Welch equivalence gates. None of this has been tested in the lab or added to the fixed grid score.',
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
      title: 'Ordered microwells, planar human catalase barrier and streptavidin-free cuff comparator',
      text: 'Pairs ordered microwells (capping clusters at 80 to 100 µm against 3D crowding), wet-sieved calcium-peroxide beads of 50 µm or less and macroscopic planar lamina-face recombinant human catalase (P04040) barrier films at least 20 µm thick around a thinner 100 µm central oxygen layer (not per-bead shells; coupled on the exact same physical lot with empirical 336-h half-life, Hour 0–24 oxygen anti-lag, burst peroxide and open-sink perfusion under Gate 31 / GY-031, IIP-0045), while keeping Fas-ligand gel particles strictly in an outer boundary ring away from the beta cells. Stage-0 tests check peroxide clearance, pre-existing anti-PEG and Day-28 anti-streptavidin human serum neutralization alongside a held streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers (with 72-hour human hepatocyte safety), immune rebound once the gel washes out, and an optional CD55 complement shield with intact endogenous CD59.',
    },
  ],
};

export const scenarios: Scenario[] = [...named, designX];

const designYStaged: StagedScenario = {
  id: 'Y',
  name: 'Design Y',
  summary: 'Staged universal landing-pad build: 11-unit B2M insert, second chr13 safety switch and Route 3P pouch',
  headline: 'Design Y: single-site universal build and a removable pouch',
  stagedNotice:
    'Design Y is an unmeasured Stage-0 research concept evaluated in the six-design odds below rather than the 2,160-design grid. Its six reference donor sequences are available under Get the data.',
  aim: 'An off-the-shelf universal concept that packs all protective signals into one landing site at B2M, adds a second safety switch on a separate chromosome, and pairs with a removable peroxide-free pouch.',
  risk: 'Two-step insertion of a large 11-unit payload (17.2 kb total) has not yet been shown in stem-cell islets, long-term activity across all 11 units is unmeasured, and the Route 3P pouch needs well-vascularized host tissue.',
  rows: [
    { name: 'B2M · Step 1 insert', sub: 'Add HLA-E, CD47, CD64t, CD46, SERPINB9, PD-L1 and CD200', marks: 'xpsppn' },
    { name: 'B2M · Step 2 insert', sub: 'Add IL1RN, VTCN1, FSP1 and iCasp9 safety switch', marks: 'nnsppp' },
    { name: 'CLYBL (chr13)', sub: 'Add second dividing-cell safety switch (hTMPK)', marks: 'nnnnnp' },
    { name: 'CIITA and CXCL10', sub: 'Switch off with base edits (no DNA breaks)', marks: 'npsnnn' },
    { name: 'Route 3P pouch', sub: 'Removable 65 µm bilayer envelope, no peroxide beads', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'y-b2m-a',
      label: 'B2M · Step 1',
      title: 'B2M gene · Step 1 insert',
      gates: 'Tests 2A, 2B, 3 and 4',
      action: 'Switch off B2M and dock seven insulated protective genes plus a second landing site',
      elems: [
        { label: 'HLA-E + CD47', sub: 'NK & macrophage shield', kind: 'cds', grow: 2 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'CD64t + CD46', sub: 'antibody & complement', kind: 'cds', grow: 2.2 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'SERPINB9 + PD-L1', sub: 'killer-cell & T-cell', kind: 'cds', grow: 2.2 },
        { label: 'CD200', sub: 'blood-vessel shield', kind: 'cds', grow: 1.6 },
        { label: 'attP-CA', sub: 'Step 2 dock', kind: 'reg', grow: 1 },
      ],
      notes: [
        'Replaces B2M exon 1 with a 10,450-bp seven-unit insert using Bxb1 integrase (avoiding DNA double-strand breaks and 2A linkers) while leaving a second docking site ready for Step 2.',
        'Pairs natural-killer and macrophage shields (HLA-E, CD47) with antibody/complement blockers (CD64t, CD46), killer-cell protection (SERPINB9, PD-L1), and vessel-selective CD200.',
        'CD46 is the primary complement shield; an alternative CD55 + CFH version stays on hold pending dedicated membrane-anchor checks.',
      ],
      pmids: ['38858586', '42749803', '41543848', '35297680', '42020736'],
    },
    {
      id: 'y-b2m-b',
      label: 'B2M · Step 2',
      title: 'B2M gene · Step 2 insert',
      gates: 'Tests 2B, 4 and 5',
      action: 'Dock four inflammation, stress and safety-switch units into the Step 1 landing site',
      elems: [
        { label: 'attB-CA', sub: 'docking site', kind: 'reg', grow: 1 },
        { label: 'IL1RN', sub: 'IL-1 blocker', kind: 'cds', grow: 1.6 },
        { label: 'VTCN1', sub: 'T-cell brake', kind: 'cds', grow: 1.6 },
        { label: 'CTCF', sub: 'insulator', kind: 'ins', grow: 0.7 },
        { label: 'FSP1', sub: 'ferroptosis shield', kind: 'cds', grow: 1.6 },
        { label: 'UCOE + iCasp9', sub: 'safety switch #1', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Adds 6,909 bp into the Step 1 docking site to complete the 17,237-bp, 11-unit insert, separated by five distinct CTCF chromatin insulators to prevent promoter interference.',
        'IL1RN buffers inflammatory IL-1β signals while Stage-0 checks confirm resting insulin release and two-pulse glucose response stay intact.',
        'iCasp9 (triggered by AP1903) serves as the primary safety switch (target: fewer than 1 regrowing cell in 100 million), backed up by a second switch on chromosome 13.',
      ],
      pmids: ['21813778', '24848066', '26773144', '35795779', '42056515'],
    },
    {
      id: 'y-clybl',
      label: 'CLYBL switch',
      title: 'CLYBL location · second safety switch',
      gates: 'Test 5',
      action: 'Add a second, dividing-cell safety switch on chromosome 13 (separate from B2M on chromosome 15)',
      elems: [
        { label: 'cHS4', sub: 'insulator', kind: 'ins', grow: 1.4 },
        { label: 'CDK1 promoter', sub: 'active in dividing cells', kind: 'reg', grow: 2 },
        { label: 'hTMPK-F105Y', sub: 'backup switch (AZT)', kind: 'cds', grow: 2.4 },
        { label: 'DM1 CTCF', sub: 'insulator', kind: 'ins', grow: 1.2 },
      ],
      notes: [
        'Sits on chromosome 13 (2,297 bp), completely separate from B2M on chromosome 15, so losing one chromosome cannot disable both safety switches at once.',
        'Only turns on in dividing cells via the CDK1 promoter; giving the drug azidothymidine (AZT) clears dividing escapes while sparing mature, non-dividing beta cells.',
        'Because Sato 2007 saw hTMPK activity in non-dividing cells too, Stage-0 checks strictly test resting leak (≤ 0.1%) alongside ≥ 10,000-fold dividing-cell clearance.',
      ],
      pmids: ['17375075', '39696686', '41690310'],
    },
    {
      id: 'y-cbe',
      label: 'CIITA & CXCL10',
      title: 'CIITA and CXCL10 genes',
      gates: 'Tests 2A and 2B',
      action: 'Switch off both genes with base edits, avoiding DNA double-strand breaks',
      elems: [
        { label: 'CIITA', sub: 'base edit off', kind: 'edit', grow: 2 },
        { label: 'CXCL10', sub: 'base edit off', kind: 'edit', grow: 2 },
      ],
      notes: [
        'Uses cytosine base editing (TadCBEd) to switch off HLA class II flags (CIITA) and the inflammatory chemokine CXCL10 without cutting both strands of DNA.',
        'Stage-0 sequencing checks full edited haplotypes across CIITA variants and screens for off-target edits or chromosome rearrangements.',
      ],
      pmids: ['36357719', '31570731', '9184229'],
    },
  ],
};

const designD1Staged: StagedScenario = {
  id: 'D1',
  name: 'Design D',
  summary: 'Staged patient-derived build: keeps native HLA-C, four single-AAV6 edits and Route 3P pouch',
  headline: 'Design D: patient-derived cells and a removable pouch',
  stagedNotice:
    'Design D is an unmeasured Stage-0 research concept evaluated in the six-design odds below rather than the 2,160-design grid. Its five reference donor sequences are available under Get the data.',
  aim: 'Patients with strong pre-existing donor antibodies who could reject universal donor cells: starting from the patient’s own cells keeps their native HLA-C while adding autoimmune shields and two safety switches.',
  risk: 'Making personalized cells for each patient is slower and harder to standardize than one off-the-shelf bank; autologous cells still face autoimmune attack without the added shields, and some HLA-C types are routed to Design Y instead.',
  rows: [
    { name: 'HLA-A and HLA-B', sub: 'Switch off; keep the patient’s own HLA-C', marks: 'npnpnn' },
    { name: 'CIITA gene', sub: 'Switch off; add CD64t and IL1RN (or CD46)', marks: 'nppssn' },
    { name: 'CXCL10 gene', sub: 'Add SERPINB9 and PD-L1 (2A-free)', marks: 'nnsnpn' },
    { name: 'AAVS1 location', sub: 'Add VTCN1 shield and iCasp9 safety switch', marks: 'nnsnnp' },
    { name: 'CLYBL (chr13)', sub: 'Add FSP1 stress shield and second safety switch (hTMPK)', marks: 'nnnspp' },
    { name: 'Route 3P pouch', sub: 'Removable 65 µm bilayer envelope, no peroxide beads', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'd1-hla',
      label: 'HLA-A, B & C',
      title: 'HLA-A, HLA-B and self HLA-C',
      gates: 'Tests 2A and 3',
      action: 'Switch off HLA-A and HLA-B with base edits while keeping the patient’s own HLA-C intact',
      elems: [
        { label: 'HLA-A', sub: 'base edit off', kind: 'edit', grow: 1.5 },
        { label: 'HLA-B', sub: 'base edit off', kind: 'edit', grow: 1.5 },
        { label: 'Self HLA-C', sub: 'patient copy kept', kind: 'keep', grow: 2.2 },
      ],
      notes: [
        'Because the cells come from the patient, keeping their own HLA-C avoids foreign-donor rejection while calming natural killer cells; HLA-A and HLA-B are switched off to cut autoimmune peptide presentation.',
        'Phased long-read sequencing checks that ≥ 99% of native HLA-C stays intact with zero chromosome-6 deletions, and patients with incompatible HLA-C leader types are routed to Design Y instead.',
        'Starting stem cells are screened by whole-genome and mitochondrial sequencing before editing.',
      ],
      pmids: ['37264229', '35953586', '31427818', '41999746', '39753706', '41436438'],
    },
    {
      id: 'd1-l1',
      label: 'CIITA',
      title: 'CIITA gene',
      gates: 'Tests 2A, 2B and 3',
      action: 'Switch off class II ID flags while adding CD64t and IL1RN (or a CD46 comparator) in one AAV6 virus',
      elems: [
        { label: 'IL1RN (or CD46)', sub: 'IL-1 or complement block', kind: 'cds', grow: 2.4 },
        { label: 'HOXA CTCF', sub: 'insulator', kind: 'ins', grow: 0.9 },
        { label: 'CD64t', sub: 'antibody shield', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'The primary insert (3,455 bp; fits easily in one AAV6 virus with no 2A tags) combines an inducible IL-1 blocker (IL1RN) with a surface antibody shield (CD64t).',
        'A secondary comparator swaps IL1RN for the complement regulator CD46 (4,100 bp) behind a viral-safety check; if that check fails, the build automatically stays on the primary IL1RN version.',
      ],
      pmids: ['41543848', '21813778', '34407395'],
    },
    {
      id: 'd1-l2',
      label: 'CXCL10',
      title: 'CXCL10 gene',
      gates: 'Tests 2B and 4',
      action: 'Insert SERPINB9 and PD-L1 under inflammation-responsive switches in one AAV6 virus',
      elems: [
        { label: 'CXCL10 switch', sub: 'native promoter', kind: 'reg', grow: 1.6 },
        { label: 'SERPINB9', sub: 'killer-cell block', kind: 'cds', grow: 2 },
        { label: 'HBA CTCF', sub: 'insulator', kind: 'ins', grow: 0.8 },
        { label: 'PD-L1', sub: 'T-cell brake', kind: 'cds', grow: 2 },
      ],
      notes: [
        'Uses a 2A-free dual-unit layout (3,701 bp) inside one AAV6 virus so both protective proteins switch on during inflammation without leaving peptide scars.',
        'Stage-0 tests check both T-cell killing (including HLA-C-restricted insulin-reactive T cells where present) and intact human type 1 diabetes serum complement.',
      ],
      pmids: ['41764741', '2642862', '20086230', '41765034'],
    },
    {
      id: 'd1-l3',
      label: 'AAVS1',
      title: 'AAVS1 location',
      gates: 'Tests 2B and 5',
      action: 'Add the VTCN1 T-cell brake and the primary iCasp9 safety switch on chromosome 19',
      elems: [
        { label: 'DM1 CTCF', sub: 'insulator', kind: 'ins', grow: 0.8 },
        { label: 'VTCN1', sub: 'T-cell brake', kind: 'cds', grow: 2 },
        { label: 'UCOE barrier', sub: 'anti-silencing', kind: 'ins', grow: 1.7 },
        { label: 'iCasp9', sub: 'safety switch #1', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Packages VTCN1 and a splice-hardened anti-silencing iCasp9 switch (4,320 bp) inside one AAV6 virus to stay active throughout cell maturation.',
        'Stage-0 checks cap VTCN1 shedding (≤ 10%) and verify the primary safety-switch kill bound (fewer than 1 regrowing cell in 100 million).',
      ],
      pmids: ['24848066', '26773144', '35795779', '22696657'],
    },
    {
      id: 'd1-l4',
      label: 'CLYBL',
      title: 'CLYBL location · second safety switch',
      gates: 'Tests 4 and 5',
      action: 'Add the FSP1 stress shield and a second dividing-cell safety switch on chromosome 13',
      elems: [
        { label: 'HBB CTCF', sub: 'insulator', kind: 'ins', grow: 0.8 },
        { label: 'FSP1', sub: 'ferroptosis shield', kind: 'cds', grow: 2 },
        { label: '404-bp barrier', sub: 'transcription stop', kind: 'ins', grow: 1.5 },
        { label: 'hTMPK-F105Y', sub: 'safety switch #2', kind: 'cds', grow: 2.2 },
      ],
      notes: [
        'Places FSP1 and the dividing-cell AZT safety switch (4,067 bp) on chromosome 13 in tandem orientation behind a 404-bp barrier to prevent promoter cross-talk.',
        'Stage-0 tests confirm ≤ 0.1% resting leak, ≥ 80% ferroptosis protection, and ≥ 10,000-fold clearance if chromosome 19 is lost.',
      ],
      pmids: ['17375075', '41690310', '38843830', '36944335'],
    },
  ],
};

const designZStaged: StagedScenario = {
  id: 'Z',
  name: 'Design Z',
  summary: 'Staged endoderm stem-cell universal build (Arm Z-EnSC): 5 edited loci, Dual-FailSafe switches and Route 3P / optional Route 4',
  headline: 'Design Z: endoderm stem-cell universal build (Arm Z-EnSC)',
  stagedNotice:
    'Design Z (Arm Z-EnSC, ISLET1_ARM_Z_ENSC_V090) is an unmeasured Wave-6 Stage-0 research concept evaluated in the exact 2²⁴ six-design odds below rather than the 2,160-design grid (IIP-0058 / Gate 37). Its protocol and Wave-6 crosswalk are available under Get the data.',
  aim: 'An orthogonal off-the-shelf universal concept differentiated via a lineage-restricted hiPSC-derived endoderm stem-cell (EnSC) intermediate rather than direct pluripotent differentiation, pairing five multiplexed edits with Route 3P or optional Route 4 omental bilayer delivery.',
  risk: 'Multiplexed single-pass editing must stay within a strict <= 55.0 population-doubling (P20) ceiling (dual sequential clonal picks breach P25), published EnSC clinical precedent is unedited under immunosuppression (autologous withdrawal lost C-peptide, proving zero intrinsic H3 immunity), and Stage-0 dynamic perifusion, monohormonal alpha yield, and 5-lineage Gate 0V viral safety remain unmeasured.',
  rows: [
    { name: 'B2M (chr15)', sub: 'Switch off class I; add HLA-E and CD47', marks: 'xpspnn' },
    { name: 'CIITA (chr16)', sub: 'Switch off class II with RNP editing', marks: 'npsnnn' },
    { name: 'CLYBL (chr13)', sub: 'Add TM-mini-FH-mono-v2, CD59 and CXCL10::SERPINB9 + PD-L1', marks: 'nnsppn' },
    { name: 'TBP (chr6)', sub: 'Add primary pan-lineage safety switch (iCasp9)', marks: 'nnnnnp' },
    { name: 'CDK1 (chr10)', sub: 'Add dividing-cell backup safety switch (HSV-TK)', marks: 'nnnnnp' },
    { name: 'Route 3P / Route 4', sub: 'Removable 65 µm bilayer pouch or optional laparoscopic omental bilayer', marks: 'pnsnsp' },
  ],
  loci: [
    {
      id: 'z-b2m',
      label: 'B2M',
      title: 'B2M gene (chr15) · HLA-E and CD47',
      gates: 'Tests 2A and 3',
      action: 'Switch off HLA class I and insert HLA-E and CD47 within one multiplexed editing pass',
      elems: [
        { label: 'B2M', sub: 'knockout', kind: 'ko', grow: 1.3 },
        { label: 'HLA-E', sub: 'NK shield', kind: 'cds', grow: 2.1 },
        { label: 'CD47', sub: 'macrophage shield', kind: 'cds', grow: 2.1 },
      ],
      notes: [
        'Starts from a non-PBMC hiPSC-derived endoderm stem-cell intermediate (Arm Z-EnSC; distinct from earlier unscored 140 µm bead-free Design Z pouch shorthand) to test an orthogonal differentiation path against direct hPSC arms.',
        'Single-pass multiplexed editing stays at ~53.3 population doublings (~P19.1), inside the unrounded <= 55.0 PD / P20 ceiling (dual sequential clonal picks reach ~76.6 PD / P27.4 and fail Gate 37).',
        'Published unedited EnSC transplants (Wu 2024 in T2D; Shi 2026 under immunosuppression, where autologous withdrawal lost C-peptide and the long-term T1D case was autoantibody-negative fulminant T1D per Imagawa 2000) do not qualify an edited allogeneic bank or prove autoimmune immunity.',
      ],
      pmids: ['38684699', '41765034', '10655528', '35953586', '38508139', '37156915'],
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
      pmids: ['38684699', '35666870', '30661993'],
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
      pmids: ['38684699', '41690310'],
    },
  ],
};

export const stagedScenarios: StagedScenario[] = [designYStaged, designD1Staged, designZStaged];
export const allBlueprintDesigns: BlueprintDesign[] = [...scenarios, ...stagedScenarios];

export const niche = [
  { k: 'Cell mix', v: '60% beta, 30% alpha, 10% delta by default, matured under class-wide ALK5i-free Stage-7 culture (10 nM T3 + 1 mM NAC + logged ZM447439; terminal ALK5i II and Wu Stage-4 A83-01 barred, rule GY-024 / IIP-0058) and gated on locked-clock two-pulse Readout 2 checks with adult-islet controls, inert-tracer alignment (tau_chamber <= 0.50 min) and automatic Gate 0S escalation above 138.3 IU stored insulin; higher-beta mixes (70:20:10 or 70:25:5) scale loading by measured per-beta insulin output ((6/7) × (out_A / out_B) × 1,500 IEQ/cm²) across n = 8 confirmation blocks and replace 60:30:10 only if OCR <= 0.90×, dual-band worst-face oxygen >= 15.0 mmHg, insulin shut-off and glucagon retention (>= 0.85× AUC, >= 2.0× fold) all pass' },
  { k: 'Cluster size', v: '120 µm or less in the baseline model (capped at 100 µm in the thinner-core Stage-0 designs, with Stage-0 microwell spacing, unrounded multi-mesh worst-face oxygen checks and dose-matched 80 µm comparisons at 142.22 / 152.83 µm pitch against 12.64–13.05 mmHg edge dips; rule GY-020), plus a preregistered fixed-pitch 65 µm staggered-bilayer specification (Gate Bilayer-1 at 104.16 µm pitch, d_rms3 <= 65 µm, d_max <= 70 µm, wall clearance >= 7.5 µm) paired with calibrated KRBH / flow-through respirometry (Gate Resp-1; IIP-0033, GY-028)' },
  { k: 'Blood vessels', v: 'Proposed stem-cell-derived blood-vessel fragments (requiring analytical LC-MS/MS <= 0.005 µM ZM447439 washout across >= 3 washes plus verified pre-co-assembly endothelial vascular function before mixing with mitotic iEC/pericyte vessels; rule GY-024); tested in the model across late-connecting and weaker vessels alongside a zero-vessel lower bound, plus Stage-0 zero-primate contrasts comparing omental vs suprafascial perfusion and 140 µm bead-free sheets with and without donor vessel cells, and unmeasured in a graft' },
  { k: 'Early oxygen support', v: 'Route 1 (Designs A & X): silicone-peroxide layer (791.5 mg CaO2 kept unchanged; unvalidated 68.0 h model half-life target distinct from Pedraza 2012’s > 6-week monolithic disk; standalone closed-slab M101 hemoglobin bounded below 9 seconds above 15 mmHg) product-bound strictly to recombinant human catalase (P04040, Day-7 >= 70% and Day-14 >= 73,800 IU retention within <= 158,300 U pre-cure and <= 0.50 EU endotoxin caps, wet-sieved d_99 <= 50 µm beads, macroscopic planar lamina-face >= 20 µm barrier films [not per-bead shells] holding z = 70 µm peroxide <= 2.5 µM, coupled on the exact same physical lot with empirical 336-h half-life, Hour 0–24 oxygen anti-lag, burst peroxide and paired limited-exchange + dynamic open-sink perfusion under executable Gate 31 / GY-031 [IIP-0045], alongside 120-h respirometry / Gate Resp-1 and 4-arm Nec-1s × Ferrostatin-1 conditioning). Route 2 (Design B): 140 µm bead-free pre-vascularized sheet (carries no CaO2). Route 3P (staged Designs Y, D & Z): peroxide-free removable dual-ribbon planar envelopes (SubARS-300 / Hybrid-333, 6 bilateral modules, 180–200 µm slot height, 65 µm bilayer) gated on >= 30–35 mmHg pre-vascularized beds, < 10 µm fibrin standoff, <= 15 N single-ribbon pull-out and <= 3.0 min insulin shut-off (IIP-0034). Route 4 (Wave-6 optional surgical comparator, Gate 35 / IIP-0056 / GY-034): laparoscopic omental bilayer fold-back with 18–24 h pre-implant ex vivo rest (0.00 pp prospective H4 credit until measured), wired to live 336-h Layer-4 GY-026 PDE, exact Decimal areal loading (<= 1,500 IEQ/cm²), GY-028 wall clearance (>= 7.5 µm), paired Day-14 post-omentectomy C-peptide extinction, and DEC-009 primate-free Pillar 1 + Pillar 2 qualification. True 3D FVM NW-08 vascular-voxel calibration (IIP-0043) confirms unrounded >= 15.0 mmHg face floors across primary Route 1 (16.93 mmHg), Route 2 (23.77 mmHg) and Route 3P (19.81 mmHg; VPIO-120 Bed35 true-3D pass at 15.10 mmHg) with an executable measured-OCR release trigger' },
  { k: 'Layer thickness', v: '350 µm total thickness in the scored baseline (119 µm central oxygen layer, thinned to 100 µm in Stage-0 proposals with primary 390 µm or 2 × 105 µm barrier-film geometries), 140 µm in the bead-free pre-vascularized comparator (Route 2, gated on unrounded >= 15.0 mmHg worst-face oxygen and separated Day-30/90 retrieval vs zero-event shedding), 180–200 µm ribbon slots in the staged Route 3P removable planar envelope (SubARS-300 / Hybrid-333; IIP-0034), and folded 65 µm bilayer geometry in optional Wave-6 Route 4 laparoscopic omental placement (Gate 35 / IIP-0056); safe dose, area and oxygen margins remain unvalidated in the lab' },
  { k: 'Gel particles & biologics', v: 'Temporary clotting-control and Fas-ligand gel particles (outer boundary ring in Stage-0 Design X, tested across anti-PEG and Day-28 anti-streptavidin human sera alongside a held streptavidin-free human CFH + THBD + ADIPOQ-Hexa-FasL comparator on self-hydrolyzing DPR-maleimide linkers); Stage-0 tests enforce segregated Arm 1/2/3 post-depletion Gate 0d checks, paired intact-plus-increment CD16+ ADCC limits (<= 5.0%; rule GY-023), 72-hour human hepatocyte safety, and an optional CD55 complement shield. Wave-5 Foundry v1.3 (IIP-0042 / IIP-0044) registers clean-room Tier-1 protein biologics: oxidation-resistant Islet-GUARD (THBD EGF4–6 M406L, restricted strictly to Route 1 CaO2 arms A and X), Islet-SORT (CD49a beta-cell purification handle), and the Track-A primary 2-component Islet-SHIELD cocktail (QF09_pI2 + Comp2_T006, targeting host HLA-DQ indirect autoimmunity ahead of any optional Track-B 0.5 mg/kg ATG fallback; Design A remains unconditionally drug-free). Wave-6 (IIP-0055, IIP-0057, IIP-0058; Gates 34, 36, 37) removes GY-026-prohibited TXNIP-KO in wetlab_endpoint_contract_v0.9.0.json, adds SafeCell-2.0 & dual-axis mini-FH / CD46 complement comparators, stages modular Foundry v2.0 H3 upgrades (SHIELD-Fc linked to live Gate 32 debris recall, InvVax separating pre-transplant vs Day-90 milestones, PE2max INS-L82I verified on C-peptide-only ELISAs, and Cuff-v2 acellular barriers), and adds component-scoped Islet-SORT v2.0 (GP2 MCB + ITGA1 ridge enrichment, promotion_authorized = false). Wave-7 (IIP-0062–IIP-0065; Gates 40–43; GY-037) stages optional strictly non-Design-A local exterior coatings on Y/R3P and B/R2 only (14-day pirfenidone anti-fibrotic Gate 40; 10-day deucravacitinib TYK2 JH2 Gate 41; Design A strictly drug-free with 0.000000 pp spillover), 100% drug-free GY-032 Channel-c transient bystander screening (BBC3, PMAIP1, JAK2, BCL2L11, PMAIP1+BCL2L11; Gate 42), and revocable precautionary WARN guardrails plus descriptive Stage-0 pilots (Gate 43 / GY-037; +0.00 pp live wet-lab credit)' },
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
