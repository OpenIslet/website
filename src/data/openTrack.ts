// Plain-English content for the Open Designs track (Track 2 v2 / IIP-0073..0076 / Gates 46..50) on /blueprint.
// Keep every description short, calm and readable for non-specialists.
// Deep patent dockets, legal disclaimers and technical verification receipts live in the specification and Downloads.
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
  group: 'core' | 'staged' | 'regional';
  /** Per-hurdle percentages [H1, H2, H3, H4] on home route (earlier five-design Open model, zero pre-Gate-49 editor lift). */
  hurdles: [number, number, number, number];
}

export interface OpenTrackHurdle {
  id: 'people' | 'cloak' | 'attack' | 'oxygen';
  number: 1 | 2 | 3 | 4;
  hurdleIndex: 0 | 1 | 2 | 3;
  title: string;
  /** Whole-percent 6-design staged Open portfolio hurdle cap at central coupling (φ = 0.25) from IIP-0085 receipt. */
  portfolioPct: number;
  badge: string;
  badgeKind: 'shown' | 'partial' | 'unknown';
  plain: string;
  evidence: string;
  pmid: string;
  followUpPmid?: string;
  next: string;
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

// Earlier five-design model only. The separate six-design zero-drug comparison uses the IIP-0085 receipt.
export const openTrackArmOdds: OpenTrackArmOdds[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    name: 'Open-S (D-Open-v2)',
    sub: 'Patient’s own cells · omental fold-back',
    group: 'core',
    hurdles: [78, 92, 74, 80],
  },
  {
    id: 'open-n',
    code: 'Open-N',
    name: 'Open-N (O-Null-v2)',
    sub: 'CRISPR-free universal · pre-vascularised sheet',
    group: 'core',
    hurdles: [88, 80, 75, 72],
  },
  {
    id: 'open-c',
    code: 'Open-C',
    name: 'Open-C (X-Open-v2)',
    sub: 'Matched HLA-C bank · Kyoto/CiRA licence · porous pouch',
    group: 'core',
    hurdles: [82, 82, 74, 72],
  },
  {
    id: 'open-mir',
    code: 'O-miR-Open',
    name: 'Open-R',
    sub: 'Follow-on · fusion-free HLA-G1 bank · passive sheet',
    group: 'staged',
    hurdles: [86, 82, 74, 72],
  },
  {
    id: 'open-z',
    code: 'Arm-Z-Open-EP',
    name: 'Open-Z (Arm-Z-Open-EP)',
    sub: 'Follow-on · endoderm cell path · optional non-pumped refillable oxygen chamber (awaiting bench tests; never replaces passive pouches, GY-039)',
    group: 'staged',
    hurdles: [85.5, 80, 74, 72.76],
  },
];

// Conditional H1 union across the six designs, separate from the Gate 28-A lock.
export const openTrackH1UnionPct = 95.937684;

export const openTrackHurdles: OpenTrackHurdle[] = [
  {
    id: 'people',
    number: 1,
    hurdleIndex: 0,
    title: 'Do lab-grown islet cells work as a treatment in people?',
    portfolioPct: Math.round(openTrackH1UnionPct),
    badge: 'Model estimate',
    badgeKind: 'partial',
    plain: 'Vertex required no severe lows on days 90–365 and either HbA1c below 7% or a drop of at least one percentage point at one or more visits on days 180–365. Interim results under anti-rejection drugs showed 14 adults completed at least a year across both dose groups; all 12 full-dose adults had no severe lows and reached below 7%, and on day 365, 10 of 12 needed no insulin.',
    evidence: 'Vertex used different cells, portal vein delivery and anti-rejection drugs. Our 96% figure models whether at least one of six designs works (not a trial) and assumes lower performance for a person’s own cells.',
    pmid: '40544428',
    next: 'Separate Reference clinical input at Gate 28-A stays at 88% (distinct from the six-design model union above).',
  },
  {
    id: 'cloak',
    number: 2,
    hurdleIndex: 1,
    title: 'Can open designs stop rejection without lifelong anti-rejection drugs?',
    portfolioPct: 97,
    badge: 'Untested in people',
    badgeKind: 'unknown',
    plain: 'None of the open designs has been tested in people. In a separate study, Sana’s UP421 donor islets still made insulin after 14 months in one person without anti-rejection drugs. That person still needed insulin. Immune testing ran for one year. UP421 used a proprietary CD47 shield that the open designs leave out.',
    evidence: 'The comparison comes from Sana UP421 (Carlsson et al., NEJM 2025 and 2026, same recipient).',
    pmid: '40757665',
    followUpPmid: '42430558',
    next: 'Next: bench tests of CRISPR-free editing and immune-cell escape.',
  },
  {
    id: 'attack',
    number: 3,
    hurdleIndex: 2,
    title: 'Can the cells survive the autoimmune attack that caused diabetes?',
    portfolioPct: 94,
    badge: 'Biggest unknown',
    badgeKind: 'unknown',
    plain: 'This is the hardest step. People with type 1 diabetes carry memory immune cells that still attack new beta cells even when donor flags are hidden (GY-010). Open designs add local calming signals (IL1RN, VTCN1 and FSP1) without commercial cloaks. Four early protein candidates failed computer tests and earn zero credit.',
    evidence: 'Anchored to Sana UP421 and OpenIslet open-track stress models (failed candidates blocked under GY-041).',
    pmid: '',
    next: 'Next: lab immune-cell and inflammatory stress tests on edited cells.',
  },
  {
    id: 'oxygen',
    number: 4,
    hurdleIndex: 3,
    title: 'Does the graft stay supplied with oxygen until blood vessels grow in?',
    portfolioPct: 95,
    badge: 'Computer model only',
    badgeKind: 'unknown',
    plain: 'A fresh graft has no blood vessels at first. Open designs start with drug-free biological routes—folding cells onto blood-rich abdominal tissue (Open-S) or housing them in thin, porous pouches coated with a drug-free polymer brush—plus an optional non-pumped oxygen chamber awaiting bench tests.',
    evidence: 'From OpenIslet 3D oxygen simulations and passive-pouch models (unmeasured in the lab).',
    pmid: '',
    next: 'Next: bench oxygen-flow, swelling and pressure tests before animal trials.',
  },
];

export const openTrackDesigns: OpenTrackDesign[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    legacyCode: 'D-Open',
    legacyId: 'd-open',
    aliases: ['D-Open', 'D-Open-v2', 'd-open', 'd-open-v2', 'Open-Self', 'open-self', 'Open S', 'open-s'],
    name: 'Open-S · Patient’s own cells',
    subtitle: 'Patient’s own cells',
    role: 'Main design',
    badgeKind: 'pass',
    summary: 'Made from the person’s own cells so there is no foreign-donor mismatch, paired with two human safety switches on a folded flap of abdominal tissue.',
    how: 'Placed on the omental fold-back, with porous drug-free pouches as backup.',
    status: 'Open core (D-Open-v2), distinct from Design D. No Kyoto/CiRA HLA-C licence expected. Written patent review is pending under Gate 46.',
    delivery: 'Omental fold-back (R4-Open primary); porous pouches as backup',
    switchSite: 'OSH-1 / OSH-2 (proposed)',
    safetySwitch: 'iCasp8 at OSH-1, OpenSwitch-2 at OSH-2. Escape risk unmeasured.',
    distinctFrom: 'Design D',
  },
  {
    id: 'open-n',
    code: 'Open-N',
    legacyCode: 'O-Null',
    legacyId: 'o-null',
    aliases: ['O-Null', 'O-Null-v2', 'o-null', 'o-null-v2', 'Open-Null', 'open-null', 'Open N', 'open-n'],
    name: 'Open-N · CRISPR-free universal',
    subtitle: 'CRISPR-free universal bank',
    role: 'Main design',
    badgeKind: 'pass',
    summary: 'One shared off-the-shelf cell bank grown from one volunteer stem-cell line (zero deceased organ donors), edited without commercial CRISPR or patented cloaks, housed in a pre-vascularised drug-free sheet.',
    how: 'Would target donor tissue markers with a CRISPR-free editor (OpenFokI-Het-v1). Both proposed safety switches await testing.',
    status: 'Open core (O-Null-v2). No Kyoto/CiRA HLA-C licence expected. Written patent review is pending under Gate 46. The omental fold awaits safety-switch tests.',
    delivery: 'Pre-vascularised passive sheet (R2-Open primary); removable pouch as backup',
    switchSite: 'OSH-1 / OSH-2 (proposed)',
    safetySwitch: 'iCasp8 at OSH-1, OpenSwitch-2 at OSH-2. Escape risk unmeasured.',
    distinctFrom: null,
  },
  {
    id: 'open-c',
    code: 'Open-C',
    legacyCode: 'X-Open',
    legacyId: 'x-open',
    aliases: ['X-Open', 'X-Open-v2', 'x-open', 'x-open-v2', 'Open-HLA-C', 'open-hla-c', 'Open C', 'open-c'],
    name: 'Design C (formerly Open-C) · Matched HLA-C bank',
    subtitle: 'Matched HLA-C universal bank',
    role: 'Moved to Reference · Kyoto/CiRA licence',
    badgeKind: 'neutral',
    summary: 'A small shared cell panel that removes mismatched flags while keeping one calming HLA-C signal, inside a removable drug-free pouch.',
    how: 'Uses open CRISPR-free editing without commercial cloaks.',
    status: 'Specified open core on paper (X-Open-v2; pending lab and Gate 46 patent-counsel checks). Open-C requires a Kyoto/CiRA HLA-C licence. The two-arm fallback excludes the Open-C HLA-C licence assumption (FTO-14). Separate Kyoto/CiRA reprogramming and source-line review (FTO-07) remains open under Gate 46.',
    delivery: 'Flat, porous removable pouch (R3P-Open primary); passive sheet as backup',
    switchSite: 'OSH-1 / OSH-2 (proposed)',
    safetySwitch: 'iCasp8 at OSH-1, OpenSwitch-2 at OSH-2. Escape risk unmeasured.',
    distinctFrom: 'Design X',
  },
  {
    id: 'open-m',
    code: 'Open-M',
    legacyCode: 'O-Haplo',
    legacyId: 'o-haplo',
    aliases: ['O-Haplo', 'o-haplo', 'Open-Match', 'open-match', 'Open M', 'open-m'],
    name: 'Open-M · Regional donor bank',
    subtitle: 'Matched volunteer donor bank',
    role: 'Regional fallback',
    badgeKind: 'neutral',
    summary: 'Optional regional fallback drawing matched lines from public volunteer stem-cell registries inside a removable drug-free pouch.',
    how: 'Uses tissue matching instead of universal immune-cloaking edits.',
    status: 'Regional option (O-Haplo); excluded from both the earlier five-design and newer six-design scores because donor coverage varies by ancestry.',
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
    name: 'Open-R · Fusion-free HLA-G1 bank',
    subtitle: 'Follow-on universal design',
    role: 'Follow-on',
    badgeKind: 'warn',
    summary: 'Tests RNA silencing of foreign tissue flags paired with an unfused HLA-G1 calming signal on a passive pre-vascularised sheet.',
    how: 'Avoids commercial HLA-E and CD47 fusion patents.',
    status: 'Open-R follow-on awaiting donor build and lab checks.',
  },
  {
    id: 'open-z',
    code: 'Arm-Z-Open-EP',
    name: 'Open-Z · Open endoderm path',
    subtitle: 'Follow-on cell & oxygen path',
    role: 'Follow-on',
    badgeKind: 'warn',
    summary: 'Grows islets through an open-access endoderm progenitor step, paired with an optional non-pumped silicone oxygen chamber.',
    how: 'Adds a second growth path alongside passive pouches (never replacing them).',
    status: 'Staged follow-on (Arm-Z-Open-EP) awaiting cell-bank, bench oxygen and patent-counsel checks.',
  },
];

// Shared locus building blocks for Open designs' interactive "Edit by edit" DNA cassette strips.
const osh1Vtcn1Locus: Locus = {
  id: 'osh1-vtcn1',
  label: 'OSH-1a/1b',
  title: 'OSH-1 open site (chr 20) · primary switch and T-cell brake',
  gates: 'Tests 2B, 4 and 5',
  action: 'Add one copy of the primary iCasp8 safety switch on one chromosome copy and the VTCN1 brake on the other',
  elems: [
    { label: 'HBB 5′HS5', sub: 'insulator', kind: 'ins', grow: 1.3 },
    { label: 'OSH1_Switch1', sub: 'iCasp8 (copy a)', kind: 'cds', grow: 2.3 },
    { label: 'OSH1_VTCN1', sub: 'T-cell brake (copy b)', kind: 'cds', grow: 2.3 },
    { label: 'MYC MINE', sub: 'insulator', kind: 'ins', grow: 1.3 },
  ],
  notes: [
    'The proposed site lies between genes on chromosome 20. Patent review is pending.',
    'The HBB, MYC and DM1 papers concern insulators only. Long-term expression here remains unverified.',
    'Single-copy insertion remains unverified. IL1RN is a proposed alternative to VTCN1.',
  ],
  pmids: ['11997516', '14645543', '11479593', '24848066', '26773144'],
};

const osh2Fsp1Locus: Locus = {
  id: 'osh2-fsp1',
  label: 'OSH-2a/2b · OpenSwitch-2',
  title: 'OSH-2 open site (chr 6) · 100% human OpenSwitch-2 and stress shield',
  gates: 'Tests 4 and 5',
  action: 'Add 100% human OpenSwitch-2 on one chromosome copy and the FSP1 stress shield on the other',
  elems: [
    { label: 'HBB 5′HS5', sub: 'insulator', kind: 'ins', grow: 1.3 },
    { label: 'OpenSwitch-2', sub: 'backup switch (copy a)', kind: 'cds', grow: 2.5 },
    { label: 'OSH2_FSP1', sub: 'stress shield (copy b)', kind: 'cds', grow: 2.1 },
    { label: 'MYC MINE', sub: 'insulator', kind: 'ins', grow: 1.3 },
  ],
  notes: [
    'The proposed primary switch, iCasp8, is at OSH-1. The backup, OpenSwitch-2, is at OSH-2. Both could fail together.',
    'Stage 0 still needs to check both triggers and whether any cells escape. The HBB and MYC studies concern insulators only.',
    'FSP1 aims to limit a form of cell death called ferroptosis as vessels grow in. Protection here remains unmeasured.',
  ],
  pmids: ['11997516', '14645543', '31634899', '31634900', '29789532'],
};

export const openTrackDesignDetails: OpenDesignDetail[] = [
  {
    id: 'open-s',
    shortLabel: 'Open-S',
    name: 'Open-S (D-Open-v2)',
    headline: 'Open-S: patient’s own cells, two open safety sites and an omental fold-back',
    specAnchor: 'spec-open-s',
    plateId: 'open-s',
    aim: 'A drug-free design using the person’s own cells and two human safety switches. It aims to avoid the Kyoto/CiRA HLA-C licence, pending written patent review.',
    risk: 'Making cells one person at a time is slower and costlier than a shared bank; the immune system can still attack beta cells without local shields (GY-010).',
    rows: [
      { name: 'Own tissue flags (self-HLA)', sub: 'Kept intact — no foreign donor mismatch', marks: 'npnpnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + IL1RN anti-inflammatory shield', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'OpenFokI-Het-v1 editor', sub: 'Open CRISPR-free editor + 6-finger zinc-finger guides', marks: 'npnsns' },
      { name: 'Setting (omental fold)', sub: 'Folded abdominal tissue (R4-Open); porous pouches as backup', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-s-osh1',
        label: 'OSH-1a/1b',
        title: 'OSH-1 open site (chr 20) · primary switch and IL-1 blocker',
        gates: 'Tests 2B, 4 and 5',
        action: 'Add the primary iCasp8 safety switch on one copy and the IL1RN anti-inflammatory shield on the other',
        elems: [
          { label: 'HBB 5′HS5', sub: 'insulator', kind: 'ins', grow: 1.3 },
          { label: 'OSH1_Switch1', sub: 'iCasp8 (copy a)', kind: 'cds', grow: 2.3 },
          { label: 'OSH1_IL1RN', sub: 'IL-1 blocker (copy b)', kind: 'cds', grow: 2.3 },
          { label: 'MYC MINE', sub: 'insulator', kind: 'ins', grow: 1.3 },
        ],
        notes: [
          'Uses an open intergenic site on chromosome 20 framed by pre-2006 human insulators to avoid patented safe harbors.',
          'IL1RN locally calms inflammatory IL-1 signals around the person’s own beta cells.',
          'Primary switch killing and long-term activity must pass lab checks on the final cell bank.',
        ],
        pmids: ['11997516', '14645543', '10480601', '21813778', '12031968'],
      },
      { ...osh2Fsp1Locus, id: 'open-s-osh2' },
      {
        id: 'open-s-editor',
        label: 'OpenFokI-Het-v1 · Self-HLA',
        title: 'CRISPR-free editing while keeping the person’s own tissue flags',
        gates: 'Tests 2A, 3 and 5',
        action: 'Keep the person’s own tissue flags intact while docking both safe sites with CRISPR-free zinc-finger editors',
        elems: [
          { label: 'Native self-HLA', sub: 'kept intact', kind: 'keep', grow: 2.4 },
          { label: 'OpenFokI-Het-v1', sub: 'CRISPR-free cut', kind: 'edit', grow: 2.1 },
          { label: '6-finger ZFP', sub: 'DNA guide', kind: 'reg', grow: 1.8 },
        ],
        notes: [
          'Keeping native self-HLA avoids foreign-donor rejection and natural-killer mismatch without knocking out B2M or HLA genes.',
          'OpenFokI-Het-v1 is our provisional US and global primary CRISPR-free editor (OpenFokI-Het-v2 and OpenFokI-Het-v3 remain US-held pending patent-counsel review).',
          'Claims zero bonus in the odds model until wet-lab cutting and safety checks pass.',
        ],
        pmids: ['9724743', '9724744', '19002164', '38843830', '31427818'],
      },
    ],
  },
  {
    id: 'open-n',
    shortLabel: 'Open-N',
    name: 'Open-N (O-Null-v2)',
    headline: 'Open-N: CRISPR-free universal bank and a drug-free passive sheet',
    specAnchor: 'spec-open-n',
    plateId: 'open-n',
    aim: 'A shared donor bank for broad access. The design aims to avoid commercial CRISPR and the Kyoto/CiRA HLA-C licence, pending written patent review.',
    risk: 'Removing HLA flags with zero NK or macrophage cloak makes primary human natural-killer and macrophage survival a required lab check (Gate 52, GY-043, OQ-021) alongside indirect autoimmune attack (GY-010); failed biologics earn zero credit (GY-041).',
    rows: [
      { name: 'B2M & CIITA genes', sub: 'Switched off with CRISPR-free OpenFokI-Het-v1', marks: 'npsxnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 + dividing-cell safety backup', marks: 'nnnnnp' },
      { name: 'Setting (passive sheet)', sub: 'Pre-vascularised drug-free sheet (R2-Open); omental fold held', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-n-hla',
        label: 'B2M & CIITA · OpenFokI',
        title: 'B2M and CIITA genes · CRISPR-free universal knockout',
        gates: 'Tests 2A and 3',
        action: 'Switch off B2M and CIITA with OpenFokI-Het-v1 and 6-finger zinc-finger guides (zero commercial cloaks)',
        elems: [
          { label: 'B2M', sub: 'classical I target', kind: 'ko', grow: 1.8 },
          { label: 'CIITA', sub: 'class II off', kind: 'ko', grow: 1.8 },
          { label: 'OpenFokI-Het-v1', sub: 'CRISPR-free cut', kind: 'edit', grow: 2.2 },
          { label: '6-finger ZFP', sub: 'DNA guide', kind: 'reg', grow: 1.6 },
        ],
        notes: [
          'Aims to reduce donor tissue markers without proprietary CD47, CD64t or PD-L1 cloaks and without commercial CRISPR enzymes.',
          'Takes zero bonus credit in the odds model until wet-lab cutting and chromosome safety checks pass.',
          'Because shed cell debris can still trigger host immune cells (GY-010), VTCN1 and porous pouches are paired alongside.',
        ],
        pmids: ['34407395', '9724743', '9724744', '19002164'],
      },
      { ...osh1Vtcn1Locus, id: 'open-n-osh1' },
      {
        id: 'open-n-osh2',
        label: 'OSH-2a/2b · OpenSwitch-2',
        title: 'OSH-2 open site (chr 6) · OpenSwitch-2 and dividing-cell guard',
        gates: 'Test 5',
        action: 'Add 100% human OpenSwitch-2 on one copy and a dividing-cell backup guard on the other',
        elems: [
          { label: 'HBB 5′HS5', sub: 'insulator', kind: 'ins', grow: 1.3 },
          { label: 'OpenSwitch-2', sub: 'backup switch (copy a)', kind: 'cds', grow: 2.4 },
          { label: 'OSH2_DivGuard', sub: 'dividing guard (copy b)', kind: 'cds', grow: 2.2 },
          { label: 'MYC MINE', sub: 'insulator', kind: 'ins', grow: 1.3 },
        ],
        notes: [
          'DivGuard is an untested additional safeguard. Cells could still escape. The three studies concern HBB, MYC and DM1 insulators only.',
          'Allogeneic omental placement stays off-limits until both safety switches pass lab clearance on the same cell bank.',
        ],
        pmids: ['11997516', '14645543', '11479593'],
      },
    ],
  },
  {
    id: 'open-c',
    shortLabel: 'Open-C',
    name: 'Open-C (X-Open-v2)',
    headline: 'Open-C: matched HLA-C universal bank and a removable pouch',
    specAnchor: 'spec-open-c',
    plateId: 'open-c',
    aim: 'A small (~12-line) shared donor panel that keeps one calming HLA-C signal to soothe natural killer cells without commercial CD47 cloaks—needs a Kyoto/CiRA licence.',
    risk: 'Only compatible HLA-C versions calm natural killer cells (GY-005); editing HLA-A and HLA-B must be done in two steps to avoid chromosome loss (GY-021); requires a Kyoto/CiRA licence.',
    rows: [
      { name: 'HLA-A, HLA-B & CIITA', sub: 'Switched off in two steps with OpenFokI-Het-v1; keep matched HLA-C', marks: 'npnpnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'Setting (removable pouch)', sub: 'Drug-free linear polymer-brush pouch (R3P-Open); omental fold held', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-c-hla',
        label: 'HLA-A, B → HLA-C',
        title: 'HLA-A, HLA-B and CIITA knockout · matched HLA-C kept',
        gates: 'Tests 2A and 3',
        action: 'Switch off HLA-A, HLA-B and CIITA in two steps while keeping one matched calming HLA-C copy',
        elems: [
          { label: 'HLA-A', sub: 'off (step 1)', kind: 'ko', grow: 1.4 },
          { label: 'HLA-B', sub: 'off (step 2)', kind: 'ko', grow: 1.4 },
          { label: 'CIITA', sub: 'class II off', kind: 'ko', grow: 1.4 },
          { label: 'Matched HLA-C', sub: 'kept intact', kind: 'keep', grow: 2.3 },
          { label: 'OpenFokI-Het-v1', sub: 'CRISPR-free', kind: 'edit', grow: 1.5 },
        ],
        notes: [
          'Picks HLA-C versions that actively calm natural killer cells and excludes non-calming variants like HLA-C*07:02 (GY-005).',
          'Edits HLA-A and HLA-B in separate passes so chromosome 6 does not lose HLA-C in between (GY-021).',
          'Open-C requires a Kyoto/CiRA HLA-C licence. The two-arm fallback excludes the Open-C HLA-C licence assumption (FTO-14). Separate Kyoto/CiRA reprogramming and source-line review (FTO-07) remains open under Gate 46.',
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
    headline: 'Open-M: regional matched donor bank and a removable pouch',
    specAnchor: 'spec-open-m',
    plateId: 'open-m',
    stagedNotice: 'Optional regional fallback for areas with public volunteer stem-cell registries. Kept outside the headline odds because tissue-match coverage varies by ancestry.',
    aim: 'Regions with public matched stem-cell registries where tissue matching can cut down on gene edits inside a physically removable pouch.',
    risk: 'Donor-bank match rates vary widely by ancestry, and matched donor cells still face autoimmune attack (GY-010)—keeping delivery strictly inside removable pouches.',
    rows: [
      { name: 'Matched volunteer bank', sub: 'Public tissue-matched donor line with NK-compatibility screen', marks: 'npssnn' },
      { name: 'CXCL10 gene', sub: 'Inflammation-triggered SERPINB9 shield (no commercial PD-L1)', marks: 'nnsnpn' },
      { name: 'TBP safe site (chr 6)', sub: 'Pan-lineage iCasp9 safety switch', marks: 'nnnnnp' },
      { name: 'Setting (removable pouch)', sub: 'Flat, porous drug-free polymer-brush pouch (R3P-Open)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-m-hla',
        label: 'Matched donor HLA',
        title: 'Volunteer tissue-matched donor line',
        gates: 'Tests 2A and 3',
        action: 'Match an unedited volunteer registry line to the recipient’s tissue type and natural-killer profile',
        elems: [
          { label: 'Matched HLA-A/B/DR', sub: 'registry donor line', kind: 'keep', grow: 2.6 },
          { label: 'KIR match screen', sub: 'NK check', kind: 'reg', grow: 2.1 },
        ],
        notes: [
          'Avoids universal HLA knockout edits by drawing from public volunteer stem-cell banks where a match exists.',
          'Requires natural-killer compatibility screening and standard donor safety checks.',
        ],
        pmids: ['28867344', '35953586'],
      },
      {
        id: 'open-m-cxcl10',
        label: 'CXCL10 · SERPINB9',
        title: 'CXCL10 gene · inflammation-triggered killer-cell block',
        gates: 'Tests 2B and 4',
        action: 'Switch off CXCL10 and insert SERPINB9 without commercial PD-L1',
        elems: [
          { label: 'CXCL10 switch', sub: 'native trigger', kind: 'reg', grow: 2.1 },
          { label: 'SERPINB9', sub: 'blocks granzyme B', kind: 'cds', grow: 2.5 },
        ],
        notes: [
          'Switches on SERPINB9 locally when inflammation arrives to block killer T-cell enzymes while removing CXCL10.',
          'Omits commercial PD-L1 and stays strictly inside physically removable pouches.',
        ],
        pmids: ['17490628', '20086230'],
      },
      {
        id: 'open-m-tbp',
        label: 'TBP · iCasp9',
        title: 'TBP safe site (chr 6) · safety switch',
        gates: 'Test 5',
        action: 'Anchor the drug-triggered iCasp9 safety switch in the active TBP gene',
        elems: [
          { label: 'TBP site', sub: 'activity to verify', kind: 'reg', grow: 2 },
          { label: 'iCasp9', sub: 'safety switch', kind: 'cds', grow: 2.4 },
        ],
        notes: [
          'The proposed iCasp9 shut-off switch still needs escape testing. The earlier huEGFRt option was retired (GY-033).',
          'Because Open-M carries one switch, unretrievable abdominal placement stays off-limits.',
        ],
        pmids: ['35795779', '27626039'],
      },
    ],
  },
  {
    id: 'open-mir',
    shortLabel: 'Open-R',
    name: 'Open-R',
    headline: 'Open-R: fusion-free B2M knockdown plus HLA-G1 calming signal (follow-on)',
    specAnchor: 'spec-open-mir',
    plateId: 'open-n',
    stagedNotice: 'Follow-on Open proposal included in the earlier five-design comparison, kept separate from the specified 3-design core until its donor construct is built and tested. The figure shows Open-N for comparison.',
    aim: 'A universal follow-on testing whether RNA knockdown of B2M plus an unfused HLA-G1 signal can calm natural killer cells without commercial fusion patents.',
    risk: 'The follow-on donor DNA is not built yet; partial B2M knockdown must hide from T cells while still protecting against natural killer cells in lab tests.',
    rows: [
      { name: 'B2M-miR + HLA-G1', sub: 'RNA B2M knockdown + unfused HLA-G1 calming signal (to build)', marks: 'npspnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: 'Setting (passive sheet)', sub: 'Pre-vascularised drug-free sheet (R2-Open); omental fold held', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-mir-donor',
        label: 'B2M-miR + HLA-G1',
        title: 'Follow-on B2M-miR and unfused HLA-G1 donor',
        gates: 'Tests 2A and 3',
        action: 'Dial down B2M with RNA silencing and add unfused HLA-G1 without commercial fusion proteins',
        elems: [
          { label: 'B2M-miR', sub: 'RNA silencing', kind: 'reg', grow: 2.1 },
          { label: 'Unfused HLA-G1', sub: 'NK calming signal', kind: 'cds', grow: 2.4 },
          { label: 'To build', sub: 'pending lab checks', kind: 'edit', grow: 1.7 },
        ],
        notes: [
          'Kept separate from the specified 3-design core until the donor sequence is constructed and lab-verified.',
          'Aims to calm natural killer cells through LILRB1 while avoiding single-chain fusion patents.',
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
    headline: 'Open-Z: open-access endoderm cell path and optional oxygen chamber (follow-on)',
    specAnchor: 'spec-open-z',
    plateId: 'open-n',
    stagedNotice: 'Follow-on Open proposal included in the earlier five-design comparison, pending endoderm cell-bank checks, bench tests on the optional non-pumped oxygen chamber (never replacing passive pouches, GY-039), and patent-counsel sign-off.',
    aim: 'A second off-the-shelf growth route starting from open-access endoderm progenitor cells, paired with an optional non-pumped oxygen chamber (never replacing passive pouches).',
    risk: 'Must stay within strict cell-doubling limits without ALK5i (GY-024, GY-036); the optional oxygen chamber awaits bench oxygen, swelling and flight-pressure tests (GY-039).',
    rows: [
      { name: 'Endoderm cell bank', sub: 'Open-access progenitor growth route (ALK5i-free; pending lab checks)', marks: 'psnnnn' },
      { name: 'OSH-1a / 1b (chr 20)', sub: 'Primary safety switch (iCasp8) + VTCN1 T-cell brake', marks: 'nnsnpp' },
      { name: 'OSH-2a / 2b (chr 6)', sub: '100% human OpenSwitch-2 backup switch + FSP1 stress shield', marks: 'nnnspp' },
      { name: '4A-OpenV3 gas chamber', sub: 'Optional non-pumped silicone oxygen chamber (awaiting bench tests)', marks: 'pnsnsp' },
    ],
    loci: [
      {
        id: 'open-z-ep',
        label: 'Endoderm progenitor',
        title: 'Open-access endoderm progenitor path',
        gates: 'Test 1',
        action: 'Grow islets from an open-access endoderm cell bank within strict single-pass doubling limits',
        elems: [
          { label: 'Endoderm bank', sub: 'open-access path', kind: 'reg', grow: 2.3 },
          { label: 'ALK5i-free step', sub: 'final maturation', kind: 'keep', grow: 2.1 },
          { label: 'Single-pass limit', sub: 'bank safety check', kind: 'edit', grow: 1.9 },
        ],
        notes: [
          'Wu 2024 (type 2 diabetes) and Shi 2026 (type 1) describe endoderm-derived islets. They do not validate this proposed bank or establish patent clearance.',
          'The 2019 study reports glucose responses in stem-cell-derived beta cells. Safety, chromosome stability and function here remain untested.',
        ],
        pmids: ['38684699', '41765034', '30661993'],
      },
      { ...osh1Vtcn1Locus, id: 'open-z-osh1' },
      { ...osh2Fsp1Locus, id: 'open-z-osh2' },
    ],
  },
];

export const openTrackNiche = [
  { k: 'Cell mix', v: 'The proposed mix is 60% beta, 30% alpha and 10% delta cells, with no ALK5i in final maturation (GY-024). Comparison with donated human islets is pending.' },
  { k: 'Cluster size', v: 'Clusters up to 65 µm wide aim to limit oxygen loss. Oxygen levels at the centre need testing.' },
  { k: 'Drug-free coating', v: 'A thin, non-cross-linked polymer brush grafted onto porous pouch walls to reduce scarring—with zero commercial anti-scarring drugs.' },
  { k: 'Biological delivery first', v: 'Open-S uses a folded flap of blood-rich abdominal tissue; universal donor banks start in thin, removable porous pouches until dual switches clear lab checks.' },
  { k: 'Optional oxygen chamber', v: 'A non-pumped silicone gas chamber (4A-OpenV3) adds an extra fourth route that never replaces passive pouches (GY-039) and awaits bench tests.' },
  { k: 'Earlier support proteins', v: 'The earlier comparison included sCR1. The six-design zero-drug model excludes added biologics. The four rejected earlier protein candidates retain zero credit (GY-041).' },
];

export const openTrackSwaps: OpenTrackSwap[] = [
  {
    area: 'Cloaking & gene editing',
    replaced: 'Patented CD47 / CD64t cloaks, Salk PD-L1, and commercial CRISPR editors',
    openChoice: 'Our provisional CRISPR-free editor (OpenFokI-Het-v1) with open zinc-finger guides (OpenFokI-Het-v2 and OpenFokI-Het-v3 remain US-held pending counsel review; zero editor bonus claimed).',
  },
  {
    area: 'Safety switch & safe sites',
    replaced: 'Patented cell-division switches and older landing sites prone to silencing',
    openChoice: 'Primary iCasp8 at OSH-1 and backup OpenSwitch-2 at OSH-2. Single-copy insertion and reliable clearance remain unverified. Both switches could fail together.',
  },
  {
    area: 'Oxygen & delivery',
    replaced: 'Skin-piercing pumps, daily refill ports, and proprietary pressurised chambers',
    openChoice: 'Drug-free passive pouches and omental fold-back first, plus an optional non-pumped gas chamber (4A-OpenV3) awaiting bench tests (never replacing pouches, GY-039).',
  },
  {
    area: 'Anti-scarring coating',
    replaced: 'Commercial drug coatings (pirfenidone and BMS deucravacitinib) and cross-linked gels',
    openChoice: 'A thin, drug-free linear polymer brush surface-grafted directly onto porous pouch walls.',
  },
  {
    area: 'Support proteins',
    replaced: 'Patented shortened complement-blocking proteins (CSL040)',
    openChoice: 'The earlier model considered full-length sCR1. The zero-drug six-design model excludes added biologics. Patent clearance remains open.',
  },
  {
    area: 'Autoimmune shields',
    replaced: 'Unverified new proteins or credit for failed computer candidates',
    openChoice: 'Local open signals (IL1RN, VTCN1, FSP1) with zero credit for four failed earlier biologics (GY-041); optional 1-day Thymoglobuline is modelled separately.',
  },
];

// IIP-0085 only. Display order differs from receipt order. Join by ID. The earlier five scores and the menu have different membership.
// Inputs are probability fractions. Each single estimate uses the assigned route and unrounded factors.
// Match this snapshot against release.source_iip0085_sha256 before rendering.
export const openRouteExample = {
  referencePct: 80, // IIP-0085 analysis benchmark only
  switchGain: 1.2498531306896012,
  sourceHash: 'd0c234f1e2a12f4e931c15e02e94063fa29bb80e2ea2cf7dc893b68f1af99843',
  central: 0.25, strict: 0.5,
  sameDesignPct: 86.93744827097882, anyRoutePct: 95.3731648250968, independentCellsPct: 95.31069709460259,
  rows: [
    {name: 'Open-S', key: 'open-s', label: 'Folded abdominal tissue', held: false, id: 'D-Open', home: 'R4-Open', factors: [0.8646885579428578, 0.9504115247290689, 0.8778175715192253, 0.8], singlePct: 57.711938623346214},
    {name: 'Open-N', key: 'open-n', label: 'Passive sheet', held: false, id: 'O-Null', home: 'R2-Open', factors: [0.9279584524264816, 0.8825850847354239, 0.8710207293106473, 0.775], singlePct: 55.286017782761476},
    {name: 'Open-C', key: 'open-c', label: 'Removable pouch', held: false, id: 'X-Open', home: 'R3P-Open', factors: [0.8899965157363073, 0.8899350330506499, 0.8773883903216455, 0.765], singlePct: 53.161830759857175},
    {name: 'Open-R', key: 'open-mir', label: 'Bed of blood vessels', held: false, id: 'O-miR-Open', home: 'R5-VascBed-Open', factors: [0.9153044735297567, 0.8899350330506499, 0.8773883903216455, 0.74], singlePct: 52.88682454181992},
    {name: 'Open-Z', key: 'open-z', label: 'Refillable chamber', held: false, id: 'Arm-Z-Open', home: '4A-OpenV3', factors: [0.9109063891668604, 0.8802353804344694, 0.8547681944850943, 0.7275789473684211], singlePct: 49.86559978102692},
    {name: 'Open-G', key: 'open-g', label: 'Oxygen generator', held: true, id: 'Auto-GINS-Open', home: '4B-iEOG-Open', factors: [0.8546786082663899, 0.9417246914311125, 0.870333957853904, 0.7073684210526316], singlePct: 49.55168054291777},
  ],
} as const;
