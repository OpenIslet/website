// Plain-English content for the Open Designs track (Track 2 / IIP-0069 / Gate 46) on /blueprint.
// Keep every description short, calm and readable for non-specialists.
// Deep patent dockets, legal disclaimers and technical verification receipts live in Downloads.

export type OpenDesignId = 'open-s' | 'open-m' | 'open-c' | 'open-n';
export type OpenDesignCode = 'Open-S' | 'Open-M' | 'Open-C' | 'Open-N';

export interface OpenTrackDesign {
  id: OpenDesignId;
  code: OpenDesignCode;
  /** Earlier Track-2-v1 working label used in the historical IIP-0069 repository dossier. */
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

export interface OpenTrackSwap {
  area: string;
  replaced: string;
  openChoice: string;
}

export interface OpenTrackArmOdds {
  id: OpenDesignId;
  code: OpenDesignCode;
  name: string;
  sub: string;
  group: 'core' | 'regional';
  /** Per-hurdle percentages [H1, H2, H3, H4] on home route (PD-L1-free baseline, receipt_iip0069.json). */
  hurdles: [number, number, number, number];
}

export const openTrackArmOdds: OpenTrackArmOdds[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    name: 'Open-S',
    sub: 'Patient’s own cells · omental fold-back',
    group: 'core',
    hurdles: [78, 92, 68, 80],
  },
  {
    id: 'open-n',
    code: 'Open-N',
    name: 'Open-N',
    sub: 'Off-patent HLA-null universal bank · removable pouch',
    group: 'core',
    hurdles: [88, 80, 72, 72],
  },
  {
    id: 'open-c',
    code: 'Open-C',
    name: 'Open-C',
    sub: 'Academic HLA-C universal bank · removable pouch',
    group: 'regional',
    hurdles: [82, 82, 68, 72],
  },
  {
    id: 'open-m',
    code: 'Open-M',
    name: 'Open-M',
    sub: 'Matched volunteer donor bank · removable pouch',
    group: 'regional',
    hurdles: [75, 45, 64, 72],
  },
];

export const openTrackDesigns: OpenTrackDesign[] = [
  {
    id: 'open-s',
    code: 'Open-S',
    legacyCode: 'D-Open',
    legacyId: 'd-open',
    aliases: ['D-Open', 'd-open', 'Open-Self', 'open-self', 'Open S', 'open-s'],
    name: 'Open-S · Patient’s own cells',
    subtitle: 'Patient’s own cells',
    role: 'Lead design',
    badgeKind: 'pass',
    summary: 'Would use the person’s own cells. The research question is whether the new islets could withstand the autoimmune attack that caused their diabetes.',
    how: 'The first choice is a fold of the omentum inside the abdomen. A flat, porous removable pouch is the backup.',
    status: 'No donor match needed. Listed as D-Open in the IIP-0069 dossier (distinct from reference Design D).',
    delivery: 'Omental fold-back (primary); flat, porous removable pouch (backup)',
    switchSite: 'ACTB · chr 7',
    safetySwitch: 'iCasp8',
    distinctFrom: 'Design D',
  },
  {
    id: 'open-m',
    code: 'Open-M',
    legacyCode: 'O-Haplo',
    legacyId: 'o-haplo',
    aliases: ['O-Haplo', 'o-haplo', 'Open-Match', 'open-match', 'Open M', 'open-m'],
    name: 'Open-M · Matched volunteer donor bank',
    subtitle: 'Matched volunteer donor bank',
    role: 'Regional option',
    badgeKind: 'neutral',
    summary: 'Uses donated stem-cell lines matched to common tissue types from public volunteer banks, housed inside a removable pouch.',
    how: 'Avoids commercial cloaking patents by relying on tissue matching rather than universal immune-cloaking genes.',
    status: 'Useful regionally, though tissue-matched banks cannot cover every ancestry equally. Listed as O-Haplo in IIP-0069.',
    delivery: 'Flat, porous removable pouch',
    switchSite: 'TBP · chr 6',
    safetySwitch: 'iCasp9',
    distinctFrom: null,
  },
  {
    id: 'open-c',
    code: 'Open-C',
    legacyCode: 'X-Open',
    legacyId: 'x-open',
    aliases: ['X-Open', 'x-open', 'Open-HLA-C', 'open-hla-c', 'Open C', 'open-c'],
    name: 'Open-C · Academic HLA-C universal bank',
    subtitle: 'Academic HLA-C universal bank',
    role: 'Academic licence',
    badgeKind: 'neutral',
    summary: 'Removes standard foreign tissue flags while keeping one calming HLA-C signal under a non-exclusive university licence.',
    how: 'A small set of ~12 cell lines is designed to match most people without using private commercial cloak patents.',
    status: 'Depends on a non-exclusive academic licence and removable-pouch delivery. Listed as X-Open in IIP-0069 (distinct from reference Design X).',
    delivery: 'Flat, porous removable pouch',
    switchSite: 'ACTB · chr 7',
    safetySwitch: 'iCasp9',
    distinctFrom: 'Design X',
  },
  {
    id: 'open-n',
    code: 'Open-N',
    legacyCode: 'O-Null',
    legacyId: 'o-null',
    aliases: ['O-Null', 'o-null', 'Open-Null', 'open-null', 'Open N', 'open-n'],
    name: 'Open-N · Off-patent HLA-null universal bank',
    subtitle: 'Off-patent HLA-null universal bank',
    role: 'Future option',
    badgeKind: 'warn',
    summary: 'A single universal off-the-shelf cell bank built with standard immune-flag removal once foundational editing and cloak patents expire.',
    how: 'Removes both sets of foreign tissue flags without adding proprietary commercial proteins, paired with open complement shields.',
    status: 'Availability depends on future patent expiry and clearance. Listed as O-Null in IIP-0069. See Gate 46 for the assumptions.',
    delivery: 'Flat, porous removable pouch',
    switchSite: 'Donor stem cells (future shared line)',
    safetySwitch: 'Planned open safety switch',
    distinctFrom: null,
  },
];

export const openTrackSwaps: OpenTrackSwap[] = [
  {
    area: 'Cloaking & gene editing',
    replaced: 'Proprietary CD47 / CD64t cloaks and commercial base or prime editors',
    openChoice: 'Patient’s own cells, matched banks, or open-access CRISPR (OpenCRISPR-1) with standard edits.',
  },
  {
    area: 'Anti-scarring pouch coating',
    replaced: 'Commercial small-molecule drug coatings (pirfenidone and BMS deucravacitinib)',
    openChoice: 'A thin, drug-free linear polymer brush grafted onto the outside of a standard removable pouch.',
  },
  {
    area: 'Support proteins',
    replaced: 'Patented shortened complement-blocking proteins (CSL040) and proprietary purification',
    openChoice: 'The expired full-length human version (sCR1-FL) purified with standard open methods.',
  },
  {
    area: 'Safety switch & cell growth',
    replaced: 'Patented cell-division switches and commercial late-stage maturation drugs',
    openChoice: 'Non-exclusive academic safety switches and an open maturation recipe with strict growth-safety checks.',
  },
];
