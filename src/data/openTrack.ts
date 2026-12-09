// Plain-English content for the Open Designs track (Track 2 v2 / IIP-0073..0076 / Gates 46..50) on /blueprint.
// Keep every description short, calm and readable for non-specialists.
// Deep patent dockets, legal disclaimers and technical verification receipts live in Downloads.
import type { Locus, Row } from './blueprint';

export type OpenDesignId = 'open-s' | 'open-m' | 'open-c' | 'open-n';
export type OpenDesignCode = 'Open-S' | 'Open-M' | 'Open-C' | 'Open-N';
export type OpenArmOddsId = OpenDesignId | 'open-mir' | 'open-z';
export type OpenArmOddsCode = OpenDesignCode | 'O-miR-Open' | 'Arm-Z-Open-EP';

export interface OpenTrackDesign {
  id: OpenDesignId;
  code: OpenDesignCode;
  /** Track 2 v1 / v2 repository label used in the IIP-0069 and IIP-0073..0076 dossiers. */
  legacyCode: 'D-Open' | 'O-Haplo' | 'X-Open' | 'O-Null';
  legacyId: 'd-open' | 'o-haplo' | 'x-open' | 'o-null';
  /** Additional aliases supported for lookup/routing compatibility. */
  aliases: string[];
  name: string;
  subtitle: string;
  role: string;
  badgeKind: 'pass' | 'neutral' | 'warn';
  summary: string;
  how: string;
  status: string;
  delivery: string;
  switchSite: string;
  safetySwitch: string;
  /** Reference design most often confused with this open design, if any. */
  distinctFrom: string | null;
}

export interface OpenTrackStagedFollowOn {
  id: 'open-mir' | 'open-z';
  code: 'O-miR-Open' | 'Arm-Z-Open-EP';
  name: string;
  subtitle: string;
  role: string;
  badgeKind: 'warn';
  summary: string;
  how: string;
  status: string;
}

export interface OpenTrackSwap {
  area: string;
  replaced: string;
  openChoice: string;
}

export interface OpenTrackArmOdds {
  id: OpenArmOddsId;
  code: OpenArmOddsCode;
  name: string;
  sub: string;
  group: 'core' | 'regional';
  /** Per-hurdle percentages [H1, H2, H3, H4] on home route (WS7 v2.14.0 Earned-Only, zero pre-Gate-49 editor lift). */
  hurdles: [number, number, number, number];
}

export interface OpenDesignDetail {
  id: OpenArmOddsId;
  shortLabel: string;
  name: string;
  headline: string;
  specAnchor: string;
  /** Matching drawing plate on WiderAccessFigure, or closest base plate for staged follow-ons. */
  plateId: OpenDesignId;
  stagedNotice?: string;
  aim: string;
  risk: string;
  rows: Row[];
  loci: Locus[];
}

export const openTrackArmOdds: OpenTrackArmOdds[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    name: 'D-Open-v2 (Open-S)',
    sub: 'Patient’s own cells · R4-Open omental fold-back',
    group: 'core',
    hurdles: [78, 92, 74, 80],
  },
  {
    id: 'open-n',
    code: 'Open-N',
    name: 'O-Null-v2 (Open-N)',
    sub: 'CRISPR-free universal · pre-vascularized R2-Open sheet',
    group: 'core',
    hurdles: [88, 80, 75, 72],
  },
  {
    id: 'open-c',
    code: 'Open-C',
    name: 'X-Open-v2 (Open-C)',
    sub: 'Academic HLA-C universal · Kyoto/CiRA licence · R3P-Open',
    group: 'core',
    hurdles: [82, 82, 74, 72],
  },
  {
    id: 'open-mir',
    code: 'O-miR-Open',
    name: 'O-miR-Open',
    sub: 'Staged follow-on · Fusion-free B2M-miR universal · R2-Open',
    group: 'regional',
    hurdles: [86, 82, 74, 72],
  },
  {
    id: 'open-z',
    code: 'Arm-Z-Open-EP',
    name: 'Arm-Z-Open-EP',
    sub: 'Staged follow-on · Open-access endoderm progenitor · 4A-OpenV3 active-O2',
    group: 'regional',
    hurdles: [85.5, 80, 74, 72.76],
  },
];

export const openTrackDesigns: OpenTrackDesign[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    legacyCode: 'D-Open',
    legacyId: 'd-open',
    aliases: ['D-Open', 'D-Open-v2', 'd-open', 'd-open-v2', 'Open-Self', 'open-self', 'Open S', 'open-s'],
    name: 'Open-S · D-Open-v2 (Patient’s own cells)',
    subtitle: 'Patient’s own cells',
    role: 'Tier-1 locked',
    badgeKind: 'pass',
    summary: 'Uses the person’s own reprogrammed cells with zero foreign tissue-flag mismatch, paired with zero-core-CpG OSH-1/OSH-2 safe harbors and the fully human OpenSwitch-2 safety switch.',
    how: 'Primary route is an omental fold-back (R4-Open), backed by passive porous pouches and candidate-lead 4A-OpenV3 active-oxygen hardware (held pending Gate 47 bench tests).',
    status: 'Tier-1 locked core design backed by the 7-donor registry (IIP-0074). Zero Kyoto/CiRA licence needed. Listed as D-Open-v2 (distinct from reference Design D).',
    delivery: 'Omental fold-back (R4-Open primary); passive pouches (R2-Open, R3P-Open) and candidate-lead 4A-OpenV3',
    switchSite: 'OSH-1 / OSH-2 diploid safe harbors',
    safetySwitch: '100% human OpenSwitch-2',
    distinctFrom: 'Design D',
  },
  {
    id: 'open-n',
    code: 'Open-N',
    legacyCode: 'O-Null',
    legacyId: 'o-null',
    aliases: ['O-Null', 'O-Null-v2', 'o-null', 'o-null-v2', 'Open-Null', 'open-null', 'Open N', 'open-n'],
    name: 'Open-N · O-Null-v2 (CRISPR-free universal)',
    subtitle: 'CRISPR-free universal bank',
    role: 'Tier-1 locked',
    badgeKind: 'pass',
    summary: 'A single universal off-the-shelf bank edited with our governed provisional CRISPR-free editor OpenFokI-Het-v1 plus modular 6-finger zinc-finger candidates (taking zero pre-Gate-49 editor credit).',
    how: 'Removes foreign tissue flags without Salk PD-L1 or commercial cloaks, carrying the 7-donor single-TU safe-harbor payload and 100% human OpenSwitch-2 on pre-vascularized R2-Open.',
    status: 'Tier-1 locked core design backed by the 7-donor registry (IIP-0074/0075). Zero Kyoto/CiRA licence needed; allogeneic R4-Open stays held pending Gate 48 checks.',
    delivery: 'Pre-vascularized passive sheet (R2-Open primary); removable pouch (R3P-Open) and candidate-lead 4A-OpenV3',
    switchSite: 'OSH-1 / OSH-2 diploid safe harbors',
    safetySwitch: '100% human OpenSwitch-2',
    distinctFrom: null,
  },
  {
    id: 'open-c',
    code: 'Open-C',
    legacyCode: 'X-Open',
    legacyId: 'x-open',
    aliases: ['X-Open', 'X-Open-v2', 'x-open', 'x-open-v2', 'Open-HLA-C', 'open-hla-c', 'Open C', 'open-c'],
    name: 'Open-C · X-Open-v2 (Academic HLA-C universal)',
    subtitle: 'Academic HLA-C universal bank',
    role: 'Tier-1 · Kyoto/CiRA licence',
    badgeKind: 'neutral',
    summary: 'Removes mismatched tissue flags while keeping one calming HLA-C signal across a small cell panel, upgraded to the locked OSH-1/OSH-2 safe-harbor registry and OpenSwitch-2.',
    how: 'Uses open-access CRISPR-free editing (OpenFokI-Het-v1) without proprietary cloaks, delivered primarily in the removable drug-free polymer-brush pouch (R3P-Open).',
    status: 'Tier-1 locked core arm requiring an executed Kyoto/CiRA licence agreement under Gate 46. The 2-arm no-X fallback excludes Kyoto/CiRA completely (distinct from reference Design X).',
    delivery: 'Flat, porous removable pouch (R3P-Open primary); R2-Open and candidate-lead 4A-OpenV3',
    switchSite: 'OSH-1 / OSH-2 diploid safe harbors',
    safetySwitch: '100% human OpenSwitch-2',
    distinctFrom: 'Design X',
  },
  {
    id: 'open-m',
    code: 'Open-M',
    legacyCode: 'O-Haplo',
    legacyId: 'o-haplo',
    aliases: ['O-Haplo', 'o-haplo', 'Open-Match', 'open-match', 'Open M', 'open-m'],
    name: 'Open-M · O-Haplo (Regional matched donor bank)',
    subtitle: 'Matched volunteer donor bank',
    role: 'Regional fallback',
    badgeKind: 'neutral',
    summary: 'Optional regional fallback using donated stem-cell lines matched to common tissue types from public volunteer banks, housed inside a flat, porous removable pouch.',
    how: 'Relies on tissue matching rather than universal immune-cloaking edits, kept available for regional biobanks while remaining outside the active Track 2 v2 core portfolio.',
    status: 'Optional regional donor-bank fallback (IIP-0069 O-Haplo); excluded from the active Track 2 v2 3-arm core and 5-arm staged totals because ancestry coverage varies.',
    delivery: 'Flat, porous removable pouch (R3P-Open)',
    switchSite: 'TBP · chr 6',
    safetySwitch: 'iCasp9',
    distinctFrom: null,
  },
];

export const openTrackStagedFollowOns: OpenTrackStagedFollowOn[] = [
  {
    id: 'open-mir',
    code: 'O-miR-Open',
    name: 'O-miR-Open · Fusion-free B2M-miR universal bank',
    subtitle: 'Conditional staged follow-on arm',
    role: 'Tier-2 staged follow-on',
    badgeKind: 'warn',
    summary: 'Follow-on universal design pairing fusion-free B2M knockdown (B2M-miR) with HLA-G1 calming signals inside the diploid OSH-1/OSH-2 safe-harbor architecture on passive R2-Open delivery.',
    how: 'Segregated from the Tier-1 locked core so the primary headline reflects only designs 100% backed by locked donor sequences today.',
    status: 'Held in the Tier-2 staged follow-on tier pending deferred B2M-miR + HLA-G1 donor construction and Gate 48 qualification (zero credit in the Tier-1 core total).',
  },
  {
    id: 'open-z',
    code: 'Arm-Z-Open-EP',
    name: 'Arm-Z-Open-EP · Open-access endoderm progenitor',
    subtitle: 'Conditional staged follow-on arm',
    role: 'Tier-2 staged follow-on',
    badgeKind: 'warn',
    summary: 'Open-access endoderm-progenitor cell bank modeled on an EU-first or post-March 2027 US progenitor differentiation path paired with the candidate-lead 4A-OpenV3 active-oxygen route.',
    how: 'Maintains the progenitor-differentiation IP boundary ahead of October 2034 US mature-cluster expiry while keeping in vitro glucose-stimulated insulin secretion strictly as a conservative patent-screening trigger.',
    status: 'Held in the Tier-2 staged follow-on tier pending Gate 37 bank-stage qualification, Gate 47 empirical perifusion/pressure-envelope testing on 4A-OpenV3, and Gate 46 counsel review.',
  },
];

// Shared locus building blocks for Open designs' interactive "Edit by edit" DNA cassette strips.
const osh1Vtcn1Locus: Locus = {
  id: 'osh1-vtcn1',
  label: 'OSH-1a/1b',
  title: 'OSH-1 safe harbor (chr 20) · primary switch and T-cell brake',
  gates: 'Tests 2B, 4 and 5',
  action: 'Insert one copy of the primary iCasp8 safety switch on allele a and one copy of VTCN1 on allele b',
  elems: [
    { label: 'HBB 5′HS5', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
    { label: 'OSH1_Switch1', sub: 'iCasp8 (allele a)', kind: 'cds', grow: 2.3 },
    { label: 'OSH1_VTCN1', sub: 'T-cell brake (allele b)', kind: 'cds', grow: 2.3 },
    { label: 'MYC MINE', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
  ],
  notes: [
    'Placed at an open intergenic site on chromosome 20 (57 kb from the nearest gene, with zero coding exons or regulatory elements nearby) to avoid essential-gene knock-in patents.',
    'Flanked by pre-2006 human CTCF boundary elements (PD4 pair) with zero core CpG dinucleotides inside both motifs to reduce long-term silencing risk (empirically gated under Gate 48).',
    'Uses strictly single-copy, single-unit AAV6 donors (phased 4-allele diploid map, zero concatemers); an IL1RN anti-inflammatory cassette is a mutually exclusive alternative at OSH-1b.',
  ],
  pmids: ['11997516', '14645543', '11479593', '24848066', '26773144'],
};

const osh2Fsp1Locus: Locus = {
  id: 'osh2-fsp1',
  label: 'OSH-2a/2b · OpenSwitch-2',
  title: 'OSH-2 safe harbor (chr 6) · 100% human OpenSwitch-2 and stress shield',
  gates: 'Tests 4 and 5',
  action: 'Insert 100% human OpenSwitch-2 on allele a and the FSP1 ferroptosis stress shield on allele b',
  elems: [
    { label: 'HBB 5′HS5', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
    { label: 'OpenSwitch-2', sub: 'revCASP3-ERT2 (allele a)', kind: 'cds', grow: 2.5 },
    { label: 'OSH2_FSP1', sub: 'stress shield (allele b)', kind: 'cds', grow: 2.1 },
    { label: 'MYC MINE', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
  ],
  notes: [
    'Places a second, 100% human safety switch (OpenSwitch-2, triggered by 4-hydroxytamoxifen or Z-endoxifen) on chromosome 6, physically separate from the primary AP1903 switch on chromosome 20.',
    'Independent chemical triggering and cross-activation below 2% remain unmeasured bench requirements gated under Gate 48 alongside combined dual-switch clearance on the exact same cell bank.',
    'FSP1 protects islet cells against lipid-peroxidation cell death (ferroptosis) during early low-oxygen engraftment.',
  ],
  pmids: ['11997516', '14645543', '31634899', '31634900', '29789532'],
};

export const openTrackDesignDetails: OpenDesignDetail[] = [
  {
    id: 'open-s',
    shortLabel: 'Open-S',
    name: 'Open-S (D-Open-v2)',
    headline: 'Open-S (D-Open-v2): patient’s own cells, two open safe harbors and an omental fold-back',
    specAnchor: 'spec-open-s',
    plateId: 'open-s',
    aim: 'A personalised, drug-free path with zero foreign tissue-flag mismatch and zero Kyoto/CiRA licence dependency — starting from the person’s own cells with phased safe-harbor shields and two human safety switches.',
    risk: 'Making personalised cells for each recipient is slower and harder to standardize than one shared bank; patient-derived cells still face autoimmune attack without the added shields (rule GY-010), and all four failed Wave-2 biologics stay at zero credit (GY-041).',
    rows: [
      { name: 'Own tissue flags (self-HLA)', sub: 'Kept intact — zero foreign donor mismatch', marks: 'npnpnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + IL1RN anti-inflammatory shield', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'OpenFokI-Het-v1 editor', sub: 'CRISPR-free heterodimer + 6-finger zinc-finger candidates', marks: 'npnsns' },
      { name: 'Setting (R4-Open primary)', sub: 'Omental fold-back + open sCR1-FL; R2/R3P polymer-brush backup', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-s-osh1',
        label: 'OSH-1a/1b',
        title: 'OSH-1 safe harbor (chr 20) · primary switch and IL-1 blocker',
        gates: 'Tests 2B, 4 and 5',
        action: 'Insert the primary iCasp8 safety switch on allele a and the IL1RN anti-inflammatory blocker on allele b',
        elems: [
          { label: 'HBB 5′HS5', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
          { label: 'OSH1_Switch1', sub: 'iCasp8 (allele a)', kind: 'cds', grow: 2.3 },
          { label: 'OSH1_IL1RN', sub: 'IL-1 blocker (allele b)', kind: 'cds', grow: 2.3 },
          { label: 'MYC MINE', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
        ],
        notes: [
          'Uses a screened intergenic site on chromosome 20 (57 kb from any gene) flanked by zero-core-CpG pre-2006 human CTCF insulators (PD4 pair) to avoid essential-gene knock-in patents.',
          'IL1RN locally buffers inflammatory IL-1β bystander stress around autologous beta cells (VTCN1 is a mutually exclusive alternative at OSH-1b).',
          'Primary AP1903 safety-switch killing and promoter durability across all graft lineages must pass Stage-0 Gate 48 checks on the exact same clonal bank.',
        ],
        pmids: ['11997516', '14645543', '10480601', '21813778', '12031968'],
      },
      { ...osh2Fsp1Locus, id: 'open-s-osh2' },
      {
        id: 'open-s-editor',
        label: 'OpenFokI-Het-v1 · Self-HLA',
        title: 'CRISPR-free OpenFokI-Het-v1 editing and preserved self-HLA',
        gates: 'Tests 2A, 3 and 5',
        action: 'Keep the person’s own tissue flags intact while docking OSH-1 and OSH-2 with CRISPR-free zinc-finger nucleases',
        elems: [
          { label: 'Native self-HLA', sub: 'patient copy kept intact', kind: 'keep', grow: 2.4 },
          { label: 'OpenFokI-Het-v1', sub: 'obligate heterodimer', kind: 'edit', grow: 2.1 },
          { label: '6-finger ZFP', sub: 'modular targeting', kind: 'reg', grow: 1.8 },
        ],
        notes: [
          'Because cells come from the recipient, keeping native self-HLA avoids foreign-donor rejection and natural-killer mismatch without needing B2M or HLA-A/B deletions.',
          'OpenFokI-Het-v1 is the governed provisional US and global primary CRISPR-free editor paired with pre-selection modular 6-finger zinc-finger candidates (OpenFokI-Het-v2 stays US-held pending patent-counsel review).',
          'Claims zero pre-Gate-49 editor odds lift until wet-lab cleavage, off-target, and chromosomal-integrity checks pass.',
        ],
        pmids: ['9724743', '9724744', '19002164', '38843830', '31427818'],
      },
    ],
  },
  {
    id: 'open-n',
    shortLabel: 'Open-N',
    name: 'Open-N (O-Null-v2)',
    headline: 'Open-N (O-Null-v2): CRISPR-free universal bank and a drug-free passive sheet',
    specAnchor: 'spec-open-n',
    plateId: 'open-n',
    aim: 'One shared off-the-shelf universal donor bank built without commercial CRISPR, CD47, CD64t, or Salk PD-L1 patents — requiring no Kyoto/CiRA licence and targeting broad population reach once Stage-0 checks pass.',
    risk: 'Removing HLA flags without commercial CD47/HLA-E cloaks leaves natural killer cells and macrophages as a critical bench test (GY-009) alongside indirect autoimmune debris attack (GY-010); allogeneic omental delivery stays held until the 4-site diploid pathway passes Gate 48, and failed Wave-2 biologics earn zero credit (GY-041).',
    rows: [
      { name: 'B2M & CIITA genes', sub: 'Switched off with CRISPR-free OpenFokI-Het-v1 (fusion-free)', marks: 'npsxnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 + dividing-cell guard (4-site diploid)', marks: 'nnnnnp' },
      { name: 'Setting (R2-Open primary)', sub: 'Pre-vascularized drug-free polymer-brush sheet + open sCR1-FL (R4 held)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-n-hla',
        label: 'B2M & CIITA · OpenFokI',
        title: 'B2M and CIITA genes · CRISPR-free universal knockout',
        gates: 'Tests 2A and 3',
        action: 'Switch off B2M and CIITA with OpenFokI-Het-v1 and 6-finger zinc-finger candidates (zero commercial cloaks)',
        elems: [
          { label: 'B2M', sub: 'class I off', kind: 'ko', grow: 1.8 },
          { label: 'CIITA', sub: 'class II off', kind: 'ko', grow: 1.8 },
          { label: 'OpenFokI-Het-v1', sub: 'CRISPR-free cut', kind: 'edit', grow: 2.2 },
          { label: '6-finger ZFP', sub: 'modular target', kind: 'reg', grow: 1.6 },
        ],
        notes: [
          'Removes donor HLA class I and class II recognition without proprietary CD47, CD64t, or Salk PD-L1 transgenes and without commercial CRISPR enzymes.',
          'Takes zero pre-Gate-49 editor odds credit; full off-target, translocation, and karyotype qualification under Gate 49 is mandatory before clinical advancement.',
          'Does not block indirect presentation of shed graft debris by host immune cells (rule GY-010), which is why VTCN1 and open passive pouches are paired alongside.',
        ],
        pmids: ['34407395', '9724743', '9724744', '19002164'],
      },
      { ...osh1Vtcn1Locus, id: 'open-n-osh1' },
      {
        id: 'open-n-osh2',
        label: 'OSH-2a/2b · OpenSwitch-2',
        title: 'OSH-2 safe harbor (chr 6) · OpenSwitch-2 and dividing-cell guard',
        gates: 'Test 5',
        action: 'Insert 100% human OpenSwitch-2 on allele a and the O-Null dividing-cell backup guard on allele b',
        elems: [
          { label: 'HBB 5′HS5', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
          { label: 'OpenSwitch-2', sub: 'revCASP3-ERT2 (allele a)', kind: 'cds', grow: 2.4 },
          { label: 'OSH2_DivGuard', sub: 'dividing backup (allele b)', kind: 'cds', grow: 2.2 },
          { label: 'MYC MINE', sub: 'zero-CpG insulator', kind: 'ins', grow: 1.3 },
        ],
        notes: [
          'Pairs 100% human OpenSwitch-2 on chromosome 6 with an O-Null-specific proliferative guard at OSH-2b to complete the mandatory 4-occupied-site diploid release pathway under Gate 48.',
          'Any 3-site version leaving OSH-2b empty is held outside the defined release pathway with zero portfolio credit; FSP1 is a mutually exclusive 4th-site alternative rather than a simultaneous addition.',
          'Allogeneic omental delivery (R4-Open) stays held until single-agent and dual-agent safety-switch clearance pass on the exact same clonal bank.',
        ],
        pmids: ['11997516', '14645543', '11479593'],
      },
    ],
  },
  {
    id: 'open-c',
    shortLabel: 'Open-C',
    name: 'Open-C (X-Open-v2)',
    headline: 'Open-C (X-Open-v2): academic HLA-C universal bank and a removable pouch',
    specAnchor: 'spec-open-c',
    plateId: 'open-c',
    aim: 'A small (~12-line) shared donor panel keeping one matched calming HLA-C signal to soothe natural killer cells without commercial CD47 cloaks — requiring an executed Kyoto/CiRA licence under Gate 46 (the 2-arm no-X fallback excludes Kyoto/CiRA completely).',
    risk: 'Keeping one HLA-C copy requires functional SP-1C leader alleles to calm natural killer cells (GY-005); editing HLA-A and HLA-B requires sequential passes to prevent chromosome-6 deletions (GY-021); Kyoto/CiRA licence execution is mandatory under Gate 46, and allogeneic omental delivery stays held pending Gate 48.',
    rows: [
      { name: 'HLA-A, HLA-B & CIITA', sub: 'Switched off sequentially with OpenFokI-Het-v1; keep matched SP-1C HLA-C', marks: 'npnpnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'Setting (R3P-Open primary)', sub: 'Removable drug-free linear polymer-brush pouch + open sCR1-FL (R4 held)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-c-hla',
        label: 'HLA-A, B → HLA-C',
        title: 'HLA-A, HLA-B and CIITA knockout · matched SP-1C HLA-C kept',
        gates: 'Tests 2A and 3',
        action: 'Switch off HLA-A, HLA-B and CIITA sequentially with OpenFokI-Het-v1 while keeping one matched SP-1C HLA-C copy',
        elems: [
          { label: 'HLA-A', sub: 'off (pass 1)', kind: 'ko', grow: 1.4 },
          { label: 'HLA-B', sub: 'off (pass 2)', kind: 'ko', grow: 1.4 },
          { label: 'CIITA', sub: 'class II off', kind: 'ko', grow: 1.4 },
          { label: 'SP-1C HLA-C', sub: 'matched copy kept', kind: 'keep', grow: 2.3 },
          { label: 'OpenFokI-Het-v1', sub: 'CRISPR-free', kind: 'edit', grow: 1.5 },
        ],
        notes: [
          'Selects strictly functional SP-1C HLA-C alleles and excludes HLA-C*07:02 so retained HLA-C can support calming NK signals (rule GY-005).',
          'Edits HLA-A and HLA-B in separate passes with phased long-read verification to prevent large chromosome-6 deletions removing HLA-C or HLA-E (rule GY-021).',
          'Requires an executed Kyoto/CiRA licence agreement under Gate 46; the 2-arm no-X portfolio excludes this arm and its licence dependency completely.',
        ],
        pmids: ['30853558', '37264229', '34407395', '9724743', '19002164'],
      },
      { ...osh1Vtcn1Locus, id: 'open-c-osh1' },
      { ...osh2Fsp1Locus, id: 'open-c-osh2' },
    ],
  },
  {
    id: 'open-m',
    shortLabel: 'Open-M',
    name: 'Open-M (O-Haplo)',
    headline: 'Open-M (O-Haplo): regional matched volunteer donor bank and a removable pouch',
    specAnchor: 'spec-open-m',
    plateId: 'open-m',
    stagedNotice: 'Optional regional donor-bank fallback (IIP-0069 O-Haplo). Kept available for regions with public HLA-homozygous stem-cell biobanks, while excluded from active Track 2 v2 3-arm core and 5-arm staged headline totals because ancestry coverage varies.',
    aim: 'Regions with established public HLA-homozygous volunteer stem-cell registries where tissue matching can reduce gene-editing complexity inside a physically removable pouch.',
    risk: 'Volunteer haplobank coverage differs sharply across ancestries and KIR compatibility narrows eligible donor-recipient pairs; tissue-matched donor cells still face minor-antigen and autoimmune attack (GY-010), restricting delivery strictly to removable pouches.',
    rows: [
      { name: 'Matched volunteer bank', sub: 'Public HLA-homozygous donor line matched with KIR screening', marks: 'npssnn' },
      { name: 'CXCL10 gene', sub: 'Inflammation-triggered SERPINB9 (without commercial PD-L1)', marks: 'nnsnpn' },
      { name: 'TBP safe site (chr 6)', sub: 'Pan-lineage iCasp9 safety switch (AP1903)', marks: 'nnnnnp' },
      { name: 'Setting (R3P-Open)', sub: 'Flat removable drug-free polymer-brush pouch + open sCR1-FL', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-m-hla',
        label: 'Matched donor HLA',
        title: 'Volunteer HLA-homozygous donor line · KIR-matched',
        gates: 'Tests 2A and 3',
        action: 'Match an unedited HLA-homozygous regional registry line to the recipient’s HLA and KIR profile',
        elems: [
          { label: 'Matched HLA-A/B/DR', sub: 'homozygous registry line', kind: 'keep', grow: 2.6 },
          { label: 'KIR match screen', sub: 'NK compatibility check', kind: 'reg', grow: 2.1 },
        ],
        notes: [
          'Avoids universal HLA knockout edits by drawing from public volunteer homozygous stem-cell banks where a matched donor is available.',
          'Requires KIR-ligand compatibility screening alongside donor somatic QC (BCOR/TP53) and full donor-eligibility checks.',
        ],
        pmids: ['28867344', '35953586'],
      },
      {
        id: 'open-m-cxcl10',
        label: 'CXCL10 · SERPINB9',
        title: 'CXCL10 gene · inflammation-triggered killer-cell block',
        gates: 'Tests 2B and 4',
        action: 'Switch off CXCL10 and insert SERPINB9 without commercial Salk PD-L1',
        elems: [
          { label: 'CXCL10 switch', sub: 'native promoter', kind: 'reg', grow: 2.1 },
          { label: 'SERPINB9', sub: 'blocks granzyme B', kind: 'cds', grow: 2.5 },
        ],
        notes: [
          'Switches on SERPINB9 locally when inflammation arrives to block cytotoxic granzyme B while removing inflammatory CXCL10 secretion.',
          'Omits commercial PD-L1 on the open track and remains strictly paired with physically removable pouches.',
        ],
        pmids: ['17490628', '20086230'],
      },
      {
        id: 'open-m-tbp',
        label: 'TBP · iCasp9',
        title: 'TBP safe site (chr 6) · pan-lineage safety switch',
        gates: 'Test 5',
        action: 'Anchor pan-lineage AP1903-triggered iCasp9 to the housekeeping TBP locus',
        elems: [
          { label: 'TBP locus', sub: 'ubiquitous expression', kind: 'reg', grow: 2 },
          { label: 'iCasp9', sub: 'AP1903 safety switch', kind: 'cds', grow: 2.4 },
        ],
        notes: [
          'Provides pan-lineage drug-triggered clearance while permanently retiring antibody-dependent huEGFRt switches (rule GY-033).',
          'Because Open-M carries one safety switch, unretrievable allogeneic omental delivery stays off-limits.',
        ],
        pmids: ['35795779', '27626039'],
      },
    ],
  },
  {
    id: 'open-mir',
    shortLabel: 'O-miR',
    name: 'O-miR-Open',
    headline: 'O-miR-Open: fusion-free B2M knockdown plus HLA-G1 calming signal (staged follow-on)',
    specAnchor: 'spec-open-mir',
    plateId: 'open-n',
    stagedNotice: 'Tier-2 conditional staged follow-on arm. Segregated strictly outside the Tier-1 locked 3-arm core pending deferred B2M-miR + unfused HLA-G1 donor construction and Gate 48 qualification.',
    aim: 'A universal off-the-shelf follow-on testing whether fusion-free B2M knockdown paired with unfused HLA-G1 can calm natural killer cells without commercial HLA-E or CD47 fusion patents.',
    risk: 'The follow-on B2M-miR + HLA-G1 donor is not yet built inside the locked 7-donor registry; partial B2M knockdown must avoid residual T-cell recognition while proving natural killer protection and passing Gate 48 on passive R2-Open delivery.',
    rows: [
      { name: 'B2M-miR + HLA-G1 (deferred)', sub: 'Fusion-free B2M knockdown + unfused HLA-G1 calming signal', marks: 'npspnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'Setting (R2-Open primary)', sub: 'Pre-vascularized drug-free polymer-brush sheet (R3P / 4A backups; R4 held)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-mir-donor',
        label: 'B2M-miR + HLA-G1',
        title: 'Deferred B2M-miR and unfused HLA-G1 follow-on donor',
        gates: 'Tests 2A and 3',
        action: 'Dial down B2M with RNA silencing and express unfused HLA-G1 without proprietary fusion proteins',
        elems: [
          { label: 'B2M-miR', sub: 'RNA knockdown', kind: 'reg', grow: 2.1 },
          { label: 'Unfused HLA-G1', sub: 'NK calming signal', kind: 'cds', grow: 2.4 },
          { label: 'Deferred build', sub: 'pending Gate 48', kind: 'edit', grow: 1.7 },
        ],
        notes: [
          'Kept strictly outside the locked 3-arm Tier-1 headline until the follow-on B2M-miR + unfused HLA-G1 donor sequence is constructed and qualified under Gate 48.',
          'Targets natural killer cell calming via LILRB1 while avoiding single-chain fusion patents.',
        ],
        pmids: ['12853576', '16305801', '16455647'],
      },
      { ...osh1Vtcn1Locus, id: 'open-mir-osh1' },
      { ...osh2Fsp1Locus, id: 'open-mir-osh2' },
    ],
  },
  {
    id: 'open-z',
    shortLabel: 'Open-Z',
    name: 'Arm-Z-Open-EP',
    headline: 'Arm-Z-Open-EP: open-access endoderm progenitor and candidate-lead oxygen chamber (staged follow-on)',
    specAnchor: 'spec-open-z',
    plateId: 'open-n',
    stagedNotice: 'Tier-2 conditional staged follow-on arm. Segregated strictly outside the Tier-1 locked 3-arm core pending Gate 37 single-pass endoderm-progenitor bank lock, Gate 47 perifusion and pressure-envelope testing on 4A-OpenV3, and Gate 46 counsel review.',
    aim: 'An orthogonal off-the-shelf path differentiating via an open-access endoderm-progenitor intermediate paired with an additive non-pumped passive-diffusion oxygen chamber (never replacing passive pouches).',
    risk: 'Must stay inside a strict 55-doubling / P20 single-pass budget without terminal ALK5i (GY-024, GY-036); candidate-lead 4A-OpenV3 stays held pending Gate 47 perifusion, swelled-slab, off-center, ground-schedule and aviation tests and never displaces passive pouches (GY-039).',
    rows: [
      { name: 'Endoderm progenitor bank', sub: 'Open-access progenitor path (<= 55 PD / P20, ALK5i-free; pending Gate 37)', marks: 'psnnnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: '4A-OpenV3 chamber (held)', sub: 'Additive non-pumped 50 µm PDMS gas chamber + micro-canister (pending Gate 47)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-z-ep',
        label: 'Endoderm progenitor',
        title: 'Open-access endoderm progenitor intermediate (Gate 37)',
        gates: 'Test 1',
        action: 'Differentiate through a lineage-restricted endoderm progenitor bank within a single-pass <= 55-doubling budget',
        elems: [
          { label: 'Open-access EP bank', sub: 'EU-first / post-Mar 2027 US', kind: 'reg', grow: 2.3 },
          { label: 'ALK5i-free Stage 7', sub: 'two-pulse perifusion', kind: 'keep', grow: 2.1 },
          { label: 'Single-pass <= 55 PD', sub: 'Gate 37 bank lock', kind: 'edit', grow: 1.9 },
        ],
        notes: [
          'Maintains the progenitor-differentiation IP boundary ahead of October 2034 US mature-cluster expiry while keeping in vitro glucose-stimulated insulin secretion strictly as a conservative patent-screening trigger.',
          'Enforces ALK5i-free maturation (rule GY-024) and single-pass editing inside <= 55.0 population doublings / P20 (rule GY-036); published unedited clinical cases under immunosuppression do not establish autoimmune immunity.',
        ],
        pmids: ['38684699', '41765034', '30661993', '10655528'],
      },
      { ...osh1Vtcn1Locus, id: 'open-z-osh1' },
      { ...osh2Fsp1Locus, id: 'open-z-osh2' },
    ],
  },
];

export const openTrackNiche = [
  { k: 'Cell mix', v: '60% beta, 30% alpha, 10% delta cells matured under ALK5i-free Stage-7 culture (rule GY-024) and checked with two-pulse glucose perifusion against contemporaneous primary human islets.' },
  { k: 'Cluster size', v: 'Up to 65 µm clusters on passive bilayer pouches and omental folds, and narrow-band 64.0–65.0 µm clusters on the held 4A-OpenV3 oxygen chamber so oxygen reaches every cluster core.' },
  { k: 'Drug-free anti-scarring brush', v: 'A thin (up to 3.5 µm), non-cross-linked linear zwitterionic polymer brush surface-grafted onto standard porous pouch struts — replacing commercial drug coatings with zero cross-linker and zero drug elution.' },
  { k: 'Passive pouches & omental fold-back', v: 'Autologous Open-S leads on laparoscopic omental fold-back (R4-Open), while allogeneic Open-N and Open-C lead on passive pre-vascularized R2-Open and removable R3P-Open pouches until same-bank dual-switch safety clears Gate 48.' },
  { k: 'Additive oxygen chamber (4A-OpenV3)', v: 'Non-pumped 50 µm silicone gas-diffusion chamber with a subcutaneous micro-canister staged strictly as an additive fourth option (never displacing passive pouches, rule GY-039); held pending Gate 47 perifusion, swelled-slab, off-center, ground-schedule and aviation checks.' },
  { k: 'Open support proteins & discipline', v: 'Uses expired full-length human sCR1-FL purified with open ion-exchange methods (replacing CSL040), while keeping all four failed Wave-2 de novo biologics permanently blocked at zero odds credit under rule GY-041.' },
];

export const openTrackSwaps: OpenTrackSwap[] = [
  {
    area: 'Cloaking & gene editing',
    replaced: 'Proprietary CD47 / CD64t cloaks, Salk PD-L1, and commercial CRISPR or prime editors',
    openChoice: 'Governed provisional US and global primary CRISPR-free editor OpenFokI-Het-v1 with pre-selection modular 6-finger zinc-finger candidates (OpenFokI-Het-v2 is US-held pending Gate 46 counsel review; zero pre-Gate-49 editor lift claimed).',
  },
  {
    area: 'Safety switch & cell growth',
    replaced: 'Patented cell-division switches, legacy safe harbors with CpG silencing risk, and commercial maturation drugs',
    openChoice: '100% human OpenSwitch-2 anchored in zero-core-CpG OSH-1 and OSH-2 diploid safe harbors with a locked 7-donor registry and complete 4-allele occupancy map (IIP-0074).',
  },
  {
    area: 'Oxygen & delivery',
    replaced: 'Transcutaneous pumps, daily refill ports, and proprietary pressurized oxygen hardware',
    openChoice: 'Passive biological pouches and omental fold-back first, plus additive non-pumped 4A-OpenV3 active-oxygen candidate lead (50 µm PDMS gas chamber + subcutaneous micro-canister) held pending Gate 47 perifusion and pressure-envelope testing—never displacing passive pouches per GY-039.',
  },
  {
    area: 'Anti-scarring pouch coating',
    replaced: 'Commercial small-molecule drug coatings (pirfenidone and BMS deucravacitinib) and cross-linked zwitterionic networks',
    openChoice: 'A thin, drug-free non-cross-linked linear zwitterionic polymer brush surface-grafted onto standard porous pouch struts.',
  },
  {
    area: 'Support proteins',
    replaced: 'Patented shortened complement-blocking proteins (CSL040) and proprietary purification',
    openChoice: 'The expired full-length human version (sCR1-FL) purified with standard open methods.',
  },
  {
    area: 'Autoimmune & biologic discipline',
    replaced: 'Unvalidated de novo biologics or credit for failed Wave-2 protein candidates',
    openChoice: 'Zero odds credit for all four failed Wave-2 de novo biologics (blocked under GY-041), keeping validated open-weights miniproteins and Design D H2 fixed; optional 1-day Sanofi Thymoglobuline is modeled separately as an unvalidated graft scenario with paired adverse-event downside.',
  },
];
