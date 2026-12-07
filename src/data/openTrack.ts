// Plain-English content for the Patent-Free Track (Track 2 / IIP-0069 / Gate 46) on /blueprint?track=open.
// Keep every description short, calm and readable for non-specialists.
// Deep patent dockets, legal disclaimers and technical verification receipts live in Downloads.

export type OpenDesignId = 'd-open' | 'o-haplo' | 'x-open' | 'o-null';

export interface OpenTrackDesign {
  id: OpenDesignId;
  name: string;
  role: string;
  badgeKind: 'pass' | 'neutral' | 'warn';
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
  id: string;
  name: string;
  sub: string;
  group: 'core' | 'regional';
  /** Per-hurdle percentages [H1, H2, H3, H4] on home route (PD-L1-free baseline, receipt_iip0069.json). */
  hurdles: [number, number, number, number];
}

export const openTrackArmOdds: OpenTrackArmOdds[] = [
  {
    id: 'd-open',
    name: 'Design D-Open',
    sub: 'Patient’s own cells · omental fold-back',
    group: 'core',
    hurdles: [78, 92, 68, 80],
  },
  {
    id: 'o-null',
    name: 'Design O-Null',
    sub: 'Off-patent universal · removable pouch',
    group: 'core',
    hurdles: [88, 80, 72, 72],
  },
  {
    id: 'x-open',
    name: 'Design X-Open',
    sub: 'Academic HLA-C universal · removable pouch',
    group: 'regional',
    hurdles: [82, 82, 68, 72],
  },
  {
    id: 'o-haplo',
    name: 'Design O-Haplo',
    sub: 'Matched donor bank · removable pouch',
    group: 'regional',
    hurdles: [75, 45, 64, 72],
  },
];

export const openTrackDesigns: OpenTrackDesign[] = [
  {
    id: 'd-open',
    name: 'Patient’s own cells (D-Open)',
    role: 'Lead design',
    badgeKind: 'pass',
    summary: 'Would use the person’s own cells. The research question is whether the new islets could withstand the autoimmune attack that caused their diabetes.',
    how: 'The first choice is a fold of the omentum inside the abdomen. A flat, porous removable pouch is the backup.',
    status: 'No donor match needed.',
  },
  {
    id: 'o-haplo',
    name: 'Matched donor bank (O-Haplo)',
    role: 'Regional option',
    badgeKind: 'neutral',
    summary: 'Uses donated stem-cell lines matched to common tissue types from public volunteer banks, housed inside a removable pouch.',
    how: 'Avoids commercial cloaking patents by relying on tissue matching rather than universal immune-cloaking genes.',
    status: 'Useful regionally, though tissue-matched banks cannot cover every ancestry equally.',
  },
  {
    id: 'x-open',
    name: 'Academic universal (X-Open)',
    role: 'Academic licence',
    badgeKind: 'neutral',
    summary: 'Removes standard foreign tissue flags while keeping one calming HLA-C signal under a non-exclusive university licence.',
    how: 'A small set of ~12 cell lines is designed to match most people without using private commercial cloak patents.',
    status: 'Depends on a non-exclusive academic licence and removable-pouch delivery.',
  },
  {
    id: 'o-null',
    name: 'Future donor bank (O-Null)',
    role: 'Future option',
    badgeKind: 'warn',
    summary: 'A single universal off-the-shelf cell bank built with standard immune-flag removal once foundational editing and cloak patents expire.',
    how: 'Removes both sets of foreign tissue flags without adding proprietary commercial proteins, paired with open complement shields.',
    status: 'Availability depends on future patent expiry and clearance. See Gate 46 for the assumptions.',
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
