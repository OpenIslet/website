// The blueprint in plain English (the default) and in full (the concise specification), by section.
import { type Answer, type Config, md, problem } from './answer';
import type { Bundle } from './bundle';
import { listVersions } from './versions';
import { descriptiveSupplement, longDate } from './text';

export const SECTIONS = ['summary', 'tests', 'designs', 'edits', 'environment', 'odds', 'roadmap', 'versions', 'help'] as const;
export type Section = (typeof SECTIONS)[number];

export const OPEN_DESIGNS = ['Open-S', 'Open-N', 'Open-C', 'Open-M'] as const;
export const STAGED_OPEN_DESIGNS = ['O-miR-Open', 'Arm-Z-Open-EP'] as const;
export const CORE_REFERENCE_DESIGNS = ['A', 'B', 'X'] as const;
export const STAGED_REFERENCE_DESIGNS = ['Y', 'D', 'Z'] as const;
export const PUBLISHED_DESIGNS = [
  ...OPEN_DESIGNS,
  ...STAGED_OPEN_DESIGNS,
  ...CORE_REFERENCE_DESIGNS,
  ...STAGED_REFERENCE_DESIGNS,
] as const;

export const OPEN_MODEL_DESIGNS = ['Open-S', 'Open-N', 'Open-C', 'Open-R', 'Open-Z', 'Open-G'] as const;
export const REGIONAL_FALLBACK = 'Open-M' as const;

export const DISPLAY_NAMES: Record<string, string> = {
  'Open-S': 'Open-S',
  'Open-N': 'Open-N',
  'Open-C': 'Open-C',
  'Open-M': 'Open-M',
  'O-miR-Open': 'Open-R',
  'Arm-Z-Open-EP': 'Open-Z',
  'Auto-GINS-Open': 'Open-G',
  A: 'Design A',
  B: 'Design B',
  X: 'Design X',
  Y: 'Design Y',
  D: 'Design D',
  Z: 'Design Z',
};
export const displayNameOf = (id: string) => DISPLAY_NAMES[id] ?? id;

export const PUBLISHED_DESIGN_INPUTS = [
  ...PUBLISHED_DESIGNS,
  'Open-R',
  'Open-Z',
  'O-miR',
  'open-mir',
  'Arm-Z-Open',
  'D-Open',
  'D-Open-v2',
  'D-Open-v3',
  'O-Null',
  'O-Null-v2',
  'O-Null-v3',
  'X-Open',
  'X-Open-v2',
  'X-Open-v3',
  'O-Haplo',
] as const;

export const OVERVIEW_DESIGN_INPUTS = [...PUBLISHED_DESIGN_INPUTS, 'Open-G', 'Auto-GINS-Open'] as const;

const registry = [...OPEN_DESIGNS, ...CORE_REFERENCE_DESIGNS, ...STAGED_REFERENCE_DESIGNS];
const frontier = [...OPEN_DESIGNS.filter(id => id !== 'Open-M'), ...STAGED_OPEN_DESIGNS, 'Auto-GINS-Open'];
export const DESIGN_SCOPE = `The current registry has ${registry.length} design families (${registry.join(', ')}), led by the primary Open designs (with Open-M as a regional fallback outside the odds models) alongside Reference designs A, B, X, Y, D and Z. Stage 0 tracks ${PUBLISHED_DESIGNS.length} options by adding Open-R (O-miR-Open) and Open-Z (Arm-Z-Open-EP). The Primary Open Pathway considers five designs including held Open-G, or four without it. Reference Design C retains the Open-C lookup key and is outside both cases. The earlier six-design zero-drug Open model covers ${frontier.length} options (${OPEN_MODEL_DESIGNS.join(', ')}; Open-G [Auto-GINS-Open] is an early concept · on hold under GY-036).`;

export type OpenDesignId = (typeof OPEN_DESIGNS)[number];
export type StagedOpenDesignId = (typeof STAGED_OPEN_DESIGNS)[number];
export type CoreReferenceDesignId = (typeof CORE_REFERENCE_DESIGNS)[number];
export type StagedReferenceDesignId = (typeof STAGED_REFERENCE_DESIGNS)[number];
export type PublishedDesignId = (typeof PUBLISHED_DESIGNS)[number];

const DESIGN_ALIASES: Record<string, PublishedDesignId> = {
  'open-s': 'Open-S',
  'open s': 'Open-S',
  opens: 'Open-S',
  'open-self': 'Open-S',
  'open self': 'Open-S',
  openself: 'Open-S',
  'd-open': 'Open-S',
  dopen: 'Open-S',
  'd-open-v2': 'Open-S',
  dopenv2: 'Open-S',
  'd-open-v3': 'Open-S',
  dopenv3: 'Open-S',
  'open-m': 'Open-M',
  'open m': 'Open-M',
  openm: 'Open-M',
  'open-match': 'Open-M',
  'open match': 'Open-M',
  openmatch: 'Open-M',
  'o-haplo': 'Open-M',
  ohaplo: 'Open-M',
  'open-c': 'Open-C',
  'design-c': 'Open-C',
  'design c': 'Open-C',
  designc: 'Open-C',
  'open c': 'Open-C',
  openc: 'Open-C',
  'open-hla-c': 'Open-C',
  'open hla-c': 'Open-C',
  'open hla c': 'Open-C',
  openhlac: 'Open-C',
  'x-open': 'Open-C',
  xopen: 'Open-C',
  'x-open-v2': 'Open-C',
  xopenv2: 'Open-C',
  'x-open-v3': 'Open-C',
  xopenv3: 'Open-C',
  'open-n': 'Open-N',
  'open n': 'Open-N',
  openn: 'Open-N',
  'open-null': 'Open-N',
  'open null': 'Open-N',
  opennull: 'Open-N',
  'o-null': 'Open-N',
  onull: 'Open-N',
  'o-null-v2': 'Open-N',
  onullv2: 'Open-N',
  'o-null-v3': 'Open-N',
  onullv3: 'Open-N',
  'open-r': 'O-miR-Open',
  'open r': 'O-miR-Open',
  openr: 'O-miR-Open',
  'o-mir-open': 'O-miR-Open',
  'o mir open': 'O-miR-Open',
  omiropen: 'O-miR-Open',
  'o-mir-open-v3': 'O-miR-Open',
  omiropenv3: 'O-miR-Open',
  'o-mir': 'O-miR-Open',
  'o mir': 'O-miR-Open',
  omir: 'O-miR-Open',
  'open-mir': 'O-miR-Open',
  'open mir': 'O-miR-Open',
  openmir: 'O-miR-Open',
  'arm-z-open-ep': 'Arm-Z-Open-EP',
  'arm z open ep': 'Arm-Z-Open-EP',
  armzopenep: 'Arm-Z-Open-EP',
  'arm-z-open-ep-v3': 'Arm-Z-Open-EP',
  armzopenepv3: 'Arm-Z-Open-EP',
  'arm-z-open': 'Arm-Z-Open-EP',
  'arm z open': 'Arm-Z-Open-EP',
  armzopen: 'Arm-Z-Open-EP',
  'arm-z-open-v3': 'Arm-Z-Open-EP',
  armzopenv3: 'Arm-Z-Open-EP',
  'open-z': 'Arm-Z-Open-EP',
  'open z': 'Arm-Z-Open-EP',
  openz: 'Arm-Z-Open-EP',
  a: 'A',
  b: 'B',
  b1: 'B',
  x: 'X',
  'islet-x': 'X',
  'blueprint x': 'X',
  y: 'Y',
  'y-v3': 'Y',
  islet1_design_y_v3: 'Y',
  d: 'D',
  d1: 'D',
  d1b: 'D',
  'd1b-lean-k2': 'D',
  islet1_design_d1b_lean_k2: 'D',
  z: 'Z',
  'arm z-ensc': 'Z',
  'z-ensc': 'Z',
  'z / arm z-ensc': 'Z',
  islet1_arm_z_ensc_v090: 'Z',
};

const HELD_OVERVIEW_ALIASES: Record<string, 'Auto-GINS-Open'> = {
  'open-g': 'Auto-GINS-Open',
  'open g': 'Auto-GINS-Open',
  openg: 'Auto-GINS-Open',
  'auto-gins-open': 'Auto-GINS-Open',
  'auto gins open': 'Auto-GINS-Open',
  autoginsopen: 'Auto-GINS-Open',
};

/** Normalises canonical IDs and backward-compatible legacy aliases (D-Open, O-Haplo, X-Open, O-Null, Open-R, D1, Arm Z-EnSC, Design A..Z). */
export function resolvePublishedDesign(input: unknown): PublishedDesignId | unknown {
  if (typeof input !== 'string') return input;
  if (input.length > 60) return input;
  const cleaned = input.normalize('NFKC').replace(/[‐‑–—]/g, '-').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!cleaned) return input;
  if (DESIGN_ALIASES[cleaned]) return DESIGN_ALIASES[cleaned];
  const withoutPrefix = cleaned.replace(/^design\s+/, '');
  if (DESIGN_ALIASES[withoutPrefix]) return DESIGN_ALIASES[withoutPrefix];
  return input;
}

/** Recognises held overview-only Open-G (Auto-GINS-Open) in addition to all published designs. */
export function resolveOverviewDesign(input: unknown): PublishedDesignId | 'Auto-GINS-Open' | unknown {
  if (typeof input === 'string' && input.length <= 60) {
    const cleaned = input.normalize('NFKC').replace(/[‐‑–—]/g, '-').trim().replace(/\s+/g, ' ').toLowerCase();
    if (cleaned) {
      if (HELD_OVERVIEW_ALIASES[cleaned]) return HELD_OVERVIEW_ALIASES[cleaned];
      const withoutPrefix = cleaned.replace(/^design\s+/, '');
      if (HELD_OVERVIEW_ALIASES[withoutPrefix]) return HELD_OVERVIEW_ALIASES[withoutPrefix];
    }
  }
  return resolvePublishedDesign(input);
}

// Which parts of the concise specification belong to each section (used when detail is "full").
const SPEC: Record<Section, string[]> = {
  summary: ['summary', 'background-and-aim', 'the-evidence-behind-it', 'the-idea-graveyard', 'known-risks-and-open-questions'],
  tests: ['the-five-tests'],
  designs: ['ten-designs-open-track-and-reference-track'],
  edits: ['the-edits-one-by-one'],
  environment: ['the-environment-oxygen-and-blood-supply'],
  odds: ['how-the-designs-are-scored-and-dual-track-odds'],
  roadmap: ['what-happens-next'],
  versions: [],
  help: ['what-happens-next'],
};

function formatSources(sources: Record<string, string> | undefined): string[] {
  if (!sources) return [];
  const lines: string[] = [];
  if (sources.website) lines.push(`Website: ${sources.website}`);
  if (sources.dossier_path) lines.push(`Published dossier (${sources.iip ?? 'IIP-0069'}): \`${sources.dossier_path}\` (use \`find_repo_sources\` or \`read_repo_file\`)`);
  if (sources.gate_path) lines.push(`Clearance protocol (${sources.gate ?? 'GATE-46'}): \`${sources.gate_path}\``);
  if (sources.blueprint_path) lines.push(`Full blueprint: \`${sources.blueprint_path}\``);
  if (sources.iip && !sources.dossier_path) lines.push(`Proposal: ${sources.iip}${sources.gate ? ` / ${sources.gate}` : ''}`);
  if (sources.data_path) lines.push(`Portfolio & model data: \`${sources.data_path}\``);
  if (sources.construct_path) lines.push(`Reference donor sequences: \`${sources.construct_path}\``);
  return lines;
}

function renderEditTable(d: any): string { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!Array.isArray(d?.edits) || !d.edits.length) return '';
  return md.table(
    ['Edit', 'What it does', 'Main job in', 'Helps', 'Costs'],
    d.edits.map((e: any) => [e.what, e.how, e.main_job.join(', ') || '–', e.helps.join(', ') || '–', e.costs.join(', ') || '–']), // eslint-disable-line @typescript-eslint/no-explicit-any
  );
}

function finiteLabel(value: unknown, digits: number, suffix = ''): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) + suffix : 'unavailable';
}
const pct = (value: unknown) => finiteLabel(value, 2, '%');
const asPercent = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? `${value}%` : 'unavailable';
const count = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('en-GB') : 'unavailable';

const NO_X_SCOPE = 'The two-arm fallback excludes the Open-C HLA-C licence assumption (FTO-14). Separate Kyoto/CiRA reprogramming and source-line review (FTO-07) remains open under Gate 46.';

const ODDS_MODEL_SCOPE = {
  primary_track: 'open',
  primary_open_pathway_designs: ['Open-S', 'Open-N', 'Open-R', 'Open-Z (provisional null variant)', 'Open-G (on hold)'],
  open_model_designs_scope: 'Earlier six-design zero-drug comparison. Open-C is now Reference Design C.',
  open_model_designs: [...OPEN_MODEL_DESIGNS],
  regional_fallback: REGIONAL_FALLBACK,
  purpose: 'Computational pre-lab optimisation: use published studies, 3D simulations, and protein models to look for weak points and strengthen the blueprint before lab tests.',
  modular_meaning: 'The earlier six-design Open model includes three core designs (Open-S, Open-N, Open-C), two follow-ons (Open-R [O-miR-Open], Open-Z [Arm-Z-Open]), and held Open-G (Auto-GINS-Open, zero lab credit); regional fallback Open-M sits outside the calculation. One cell design must pass the first three hurdles together (controlling blood sugar, avoiding rejection without chronic drugs, and withstanding recurrent autoimmunity), while any compatible delivery route can satisfy hurdle 4 under shared ceilings and shared-failure coupling (not naive independence). The earlier six-design estimates assume all six routes are available, every pairing is compatible, and lab and patent checks pass; temporary insulin support is retained during the initial 90-day post-transplant taper.',
  coupling_alignment: 'The earlier six-design Open comparison, the six-design Reference comparison, and the earlier five-design Open baseline share the same central coupling parameter (φ = 0.25); stricter coupling (φ = 0.50) and assigned fixed-route comparisons are reported alongside. The earlier three-Reference A/B/X modular baseline uses zero additional residual coupling on hurdles 2 and 3.',
  separate_models: {
    layer1_grid_ranking: '0-to-1 ordinal sorting score across 2,160 fixed Reference combinations (across the 12,960 pooled paediatric gate-logit evaluations, rounded shares are 97.01% structural scaled by pw_base_scale = 0.08, 2.88% twice covariance, and 0.12% empirical gene signal, summing to 100.01% from independent rounding). Its score tells us their order—it does not enter the four-hurdle calculation.',
    four_hurdle_portfolio_odds: 'Separate multi-design hurdle-and-coupling calculation anchored to clinical/preclinical studies (Hurdles 1–2) and 3D physics/protein models (Hurdles 3–4). Does not use pw_base_scale or the Layer-1 grid formula.',
  },
  calibration_status: 'The model is uncalibrated; independent evidence is still needed to assess how well these estimates predict real outcomes. Currently 0/3 eligible out-of-sample retrospective replays and 0 registered prospective predictions (see https://openislet.org/checks and docs/IIP-0084-CHECKS-V1-CLAIM-LEVEL-VERIFICATION-LEDGER.md).',
  derivation_dossier: 'docs/IIP-0085-OPEN80-CLASS0-SIX-ARM-RESEARCH-FRONTIER.md',
  verifier_script: 'scripts/verify_iip0085_open80_class0_six_arm_research_frontier.py',
} as const;

const ODDS_FRAMING_BULLETS = [
  '**Open designs are the primary track; why we compute pre-lab odds:** Open designs aim to reduce reliance on patent licences and avoid chronic anti-rejection drugs (the licence-dependent Open-C is now Reference Design C), while Reference designs serve as a comparison benchmark. OpenIslet uses published studies, 3D simulations, and protein models to find weak points before lab tests—not to claim a proven cure rate.',
  '**How the earlier six-design Open comparison works** One cell design must pass the first three hurdles together (controlling blood sugar, avoiding rejection without chronic drugs, and withstanding recurrent autoimmunity); if its original delivery route supplies too little oxygen, a different compatible route can satisfy hurdle 4 under shared ceilings and shared-failure coupling (not naive independence). The six modelled proposals are Open-S, Open-N, Open-C, Open-R (O-miR-Open), Open-Z (Arm-Z-Open), and early concept Open-G (Auto-GINS-Open, on hold, zero lab credit); Open-M is a regional fallback outside this calculation. The earlier six-design Open comparison, six-design Reference comparison, and earlier five-design Open baseline share the same central coupling (φ = 0.25); stricter coupling (φ = 0.50) and assigned fixed-route comparisons are reported alongside. Full 13-step comparison: `docs/IIP-0085-OPEN80-CLASS0-SIX-ARM-RESEARCH-FRONTIER.md` (`scripts/verify_iip0085_open80_class0_six_arm_research_frontier.py`).',
  '**Two separate computational models:** A separate model ranks 2,160 fixed Reference combinations (`pw_base_scale = 0.08` scales engineering priors; across the 12,960 pooled paediatric gate-logit evaluations, independently rounded shares are 97.01% structural, 2.88% twice covariance, and 0.12% empirical gene signal, summing to 100.01%). Its score tells us their order and does not enter the four-hurdle calculation. The four-hurdle portfolio odds are uncalibrated pre-lab estimates; independent evidence is still needed to assess how well they predict real outcomes (0/3 eligible out-of-sample retrospective replays and 0 registered prospective predictions so far; see `https://openislet.org/checks`).',
];

type OpenPortfolio = {
  primary_open_pathway?: Record<string, unknown>;
  zero_drug_foundation_four_design_pct?: unknown;
  open80?: Record<string, unknown>;
  open80_assumptions?: { baseline?: Record<string, unknown>; research?: Record<string, unknown>; frozen_c3?: Record<string, unknown> };
  track2_v2?: Record<string, unknown>;
  headline_modular_pct?: unknown;
  headline_locked_pct?: unknown;
  without_open_c_modular_pct?: unknown;
  staged_5arm_modular_pct?: unknown;
};

function primaryEstimate(od?: OpenPortfolio): string {
  const p = od?.primary_open_pathway;
  if (!p) return '';
  return `Primary Open Pathway (IIP-0087) covers five Open designs including held Open-G (${pct(p.five_design_including_open_g_pct)}), or four designs without Open-G (${pct(p.four_design_without_open_g_pct)}). These conditional pre-lab estimates assume a short course of anti-rejection drugs around the time of transplant, followed by planned complete withdrawal. Safe withdrawal is unproven. They cannot predict a cure rate.`;
}

function openHeadlines(od?: OpenPortfolio): string[] {
  if (!od) return ['Open portfolio figures unavailable.'];
  const f = od.open80;
  const assumptions = od.open80_assumptions;
  const old = assumptions?.baseline;
  const next = assumptions?.research;
  const frozen = assumptions?.frozen_c3;
  const caps = (row: Record<string, unknown> | undefined, digits: number) =>
    ['c1_u', 'c2_u', 'c3_u'].map(key => finiteLabel(row?.[key], digits)).join('/');
  const t2 = od.track2_v2;
  return [
    ...(od.primary_open_pathway ? [
      primaryEstimate(od),
      'The four are Open-S, Open-N, Open-R and the provisional null variant of Open-Z (Arm-Z-Open), distinct from the published Arm-Z-Open-EP. Both cases exclude Reference Design C (formerly Open-C), Open-M and academic backups.',
      `The separate Zero-Drug Foundation (IIP-0086) keeps the four-design IIP-0085 projection at ${pct(od.zero_drug_foundation_four_design_pct)} with no systemic anti-rejection drugs.`,
    ] : []),
    `Earlier six-design zero-drug Open model (IIP-0085, modelled on a computer and awaiting lab tests). Six arms give ${pct(f?.open80Class0SixArmCentralModularPct)} modular and ${pct(f?.open80Class0SixArmCentralLockedPct)} assumed fixed routes at central shared-failure coupling (φ = 0.25); excluding held Open-G (Auto-GINS-Open) gives ${pct(f?.open80Class0FiveArmGinsWithheldCentralModularPct)} central and ${pct(f?.open80Class0FiveArmGinsWithheldModularPct)} stricter (keeping all six routes). Under stricter coupling (φ = 0.50), all six give ${pct(f?.open80Class0SixArmStrictModularPct)} modular and ${pct(f?.open80Class0SixArmIndepSixHomeLockPct)} assumed fixed routes. Both IIP-0085 estimates assume all six routes are available, every pairing is compatible, and lab and patent checks pass; they cannot predict a clinical cure rate.`,
    'The zero-drug six-design model excludes induction, peri-transplant and chronic immunosuppression, graft-directed drugs and exogenous non-insulin biologics or enzymes. It retains background insulin and assumes an uncalibrated 90-day automated insulin delivery (AID) pump taper. The zero incremental model credit stress retains pump support.',
    `Shared c1/c2/c3 ceilings change from ${caps(old, 3)} to ${caps(next, 6)}. Both c4 ceilings stay frozen at ${finiteLabel(next?.c4_u_base, 3)}/${finiteLabel(next?.c4_u_nonO2, 3)}. With c3 frozen at ${finiteLabel(frozen?.c3_u, 3)}, the stricter check gives ${pct(frozen?.modular_pct)} modular and ${pct(frozen?.six_home_lock_pct)} locked (assumed fixed routes).`,
    `Under stricter coupling, the lower bound with full 6×6 routing and whole-mask product pairs gives ${pct(f?.open80Class0SixArmFlexWmPwPct)}. One feasible fixed-route counterexample under pairwise constraints gives ${pct(f?.open80Class0SixArmSixHomePwCounterexamplePct)} (neither a global minimum nor a typical estimate). No lab evidence or clinical prediction follows.`,
    `Earlier Open baseline (IIP-0076) three-arm core at φ = 0.50 gives ${pct(od.headline_modular_pct)} modular and ${pct(od.headline_locked_pct)} locked. The two-arm modular estimate without Open-C is ${pct(od.without_open_c_modular_pct)}. ${NO_X_SCOPE} The prior staged five-arm modular estimate is ${pct(od.staged_5arm_modular_pct)}. At φ = 0.25 the five-arm modular estimate is ${pct(t2?.track2V2Staged5ArmZeroDrugPhi025ModularPct)} and the three-arm modular estimate is ${pct(t2?.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct)}.`,
  ];
}

export async function blueprintOverview(
  bundle: Bundle,
  cfg: Config,
  opts: { section?: Section; detail?: 'plain' | 'full'; design?: PublishedDesignId | 'Auto-GINS-Open' | string },
): Promise<Answer> {
  const resolvedDesign = opts.design === undefined ? undefined : resolveOverviewDesign(opts.design);
  if (resolvedDesign === 'Auto-GINS-Open') {
    const overview = await bundle.overview();
    const held = overview.held_open_designs?.['Auto-GINS-Open'] ?? null;
    if (!held) {
      return problem('Open-G (Auto-GINS-Open) held overview is unavailable in this version.', [
        'Select the current draft version to inspect the held Open-G concept, or ask for one of the 12 published designs.',
      ]);
    }
    const f = overview.odds?.open_designs?.open80;
    const full = opts.detail === 'full';
    const primary = overview.odds?.open_designs?.primary_open_pathway;
    const summary = '**Open-G · Early concept · on hold.** ' + (primaryEstimate(overview.odds?.open_designs) ||
      'The earlier six-design zero-drug estimate includes Open-G. Its five-design comparison leaves Open-G out.');
    const parts: string[] = [
      md.h(1, 'Open-G (Auto-GINS-Open) — Early concept · on hold'),
      '*Family:* Open design (early concept · overview only) · *Status:* Early concept · on hold (zero lab credit; not scored on the 2,160-design grid; no published edit or construct table yet)\n',
      `${held.summary}\n`,
      'Open-G is held pending Stage-0 non-integrating proof, durability, polyclonal testing, and alpha-cell rescue checks (`GY-036` / `GATE-37-GINS`). It has no full published design record and is rejected by tools that expect one of the 12 published designs.\n',
    ];
    if (full) {
      parts.push(
        md.h(2, 'Portfolio context (never assigned to Open-G individually)') +
          md.bullets([
            `**Earlier six-design zero-drug model (including held Open-G, central φ = 0.25):** ${pct(f?.open80Class0SixArmCentralModularPct)} modular (${pct(f?.open80Class0SixArmCentralLockedPct)} assumed fixed routes).`,
            `**Without Open-G (five designs keeping all six routes, central φ = 0.25):** ${pct(f?.open80Class0FiveArmGinsWithheldCentralModularPct)} modular (${pct(f?.open80Class0FiveArmGinsWithheldModularPct)} under stricter φ = 0.50).`,
            'Both figures are multi-design portfolio estimates assuming all six routes are available, every pairing is compatible, and lab and patent checks pass; neither is Open-G’s standalone score or a clinical cure rate.',
          ]),
      );
      parts.push(md.h(2, 'Sources') + md.bullets(formatSources(held.sources)));
    }
    return {
      summary,
      body: parts.join('\n'),
      data: {
        design: 'Auto-GINS-Open',
        display_name: 'Open-G',
        name: held.display_name,
        subtitle: held.subtitle,
        family: 'open',
        tier: 'held',
        status: held.status,
        hold_code: held.hold_code,
        scored_on_grid: false,
        open_model_designs: [...OPEN_MODEL_DESIGNS],
        regional_fallback: REGIONAL_FALLBACK,
        legacy_aliases: held.legacy_aliases ?? ['Open-G', 'Auto-GINS-Open'],
        sources: held.sources ?? null,
        ...(full
          ? {
              portfolio_comparison: {
                ...(primary ? { primary_open_pathway: primary } : {}),
                six_design_central_modular_pct: f?.open80Class0SixArmCentralModularPct ?? null,
                five_design_without_open_g_central_modular_pct: f?.open80Class0FiveArmGinsWithheldCentralModularPct ?? null,
                five_design_without_open_g_strict_modular_pct: f?.open80Class0FiveArmGinsWithheldModularPct ?? null,
              },
            }
          : {}),
      },
      notes: [
        'Open-G is an early concept on hold under GY-036 and earns zero lab credit. It has no full published detail record yet.',
        ...(!full ? ['Ask for detail "full" to include the source dossier and the paired six-design vs five-design portfolio estimates.'] : []),
      ],
    };
  }
  if (opts.design !== undefined && !PUBLISHED_DESIGNS.includes(resolvedDesign as PublishedDesignId)) {
    return problem(`Unknown design "${String(opts.design)}".`, [
      `Earlier six-design Open comparison: ${OPEN_MODEL_DESIGNS.join(', ')} (Open-G / Auto-GINS-Open is on hold · overview only; Open-R maps to O-miR-Open; Open-Z maps to Arm-Z-Open-EP; regional fallback ${REGIONAL_FALLBACK} sits outside the odds model).`,
      `Published reference designs: ${CORE_REFERENCE_DESIGNS.join(', ')} (core) and ${STAGED_REFERENCE_DESIGNS.join(', ')} (staged; aliases D1 and Arm Z-EnSC also resolve).`,
    ]);
  }
  const designId = resolvedDesign as PublishedDesignId | undefined;
  const section = designId ? 'designs' : opts.section ?? 'summary';
  const full = opts.detail === 'full';
  const [overview, scores, specSections, findings, meta] = await Promise.all([bundle.overview(), bundle.scores(), bundle.sections(), bundle.findings(), bundle.meta()]);

  // Direct lookup by Stage 2 identifier
  if (designId === 'X') {
    const portfolio = overview.champion_challenger_portfolio;
    const grid = portfolio?.slots?.X ?? null;
    const rawMolecular = portfolio?.blueprint_x_stage0_molecular_challenger_spec ?? null;
    const molecular = !cfg.scenarioScores && rawMolecular ? Object.fromEntries(
      Object.entries(rawMolecular).filter(([key]) => !key.includes('counterfactual_projection') && key !== 'composite_series_system_utility'),
    ) : rawMolecular;
    const x = overview.designs?.X;
    const proposals: { title: string; text: string }[] = x?.still_on_paper ?? [];
    const sources = x?.sources ?? { website: 'https://openislet.org/blueprint/reference#designs', blueprint_path: 'ISLET-1-BLUEPRINT.md' };
    return {
      summary: 'Design X is the core reference challenger, and the name covers two separate ideas: Design A plus one base edit in the insulin gene (scored, K=4, B=1), and a separate set of proposed upgrades (K=4, B=0) with no built DNA and no score. Neither is experimentally qualified or promoted. Design X is distinct from the open design Open-C (listed as X-Open in IIP-0069).',
      body:
        md.h(1, x?.headline ?? 'Design X') +
        `\n*Family:* Reference design (core, scored on the 2,160-design grid) · *Distinct from:* Open-C (listed as X-Open in IIP-0069)\n` +
        (x ? `\n*Who it is for:* ${x.for_whom}\n\n*Main risk:* ${x.main_risk}\n` : '') +
        md.h(2, 'Two things are meant by Design X') +
        md.bullets([
          '**The scored challenger (K=4, B=1).** Design A\'s four edits plus one base edit in the insulin gene, evaluated on the shared baseline 119 µm oxygen layer. The module checker and the scores cover this one only.',
          '**The proposed upgrades (K=4, B=0).** A new switch for the HLA-E and CD47 signals alongside a 20-construct S10 HLA-E panel to attenuate activating NKG2C natural killer cell recognition while keeping canonical HLA-E as the baseline control, a 6-arm CXCL10 synthetic-intron Multi-miR(IL1R1 + FAS) shield and standalone zero-bystander FAS/IL1R1 base-editor stop comparators, a stem-cell line chosen for a protective insulin-gene variant alongside testing a naturally protective TYK2 variant across the virtual-patient sweep, a dedicated outer-ring arrangement for the Fas-ligand gel (tested for post-gel immune rebound and an optional CD55 complement shield while preserving endogenous CD59), and ordered microwells with wet-sieved beads of at most 50 µm and catalase barrier films at least 20 µm thick around a 100 µm central oxygen layer. They do not include the insulin-gene edit. Across all designs, SLC30A8 (ZnT8) is kept intact and four other candidate edits (TYMS, NLRC5, endogenous CD274 and TXNIP) stay held outside core designs behind written lab pass rules. None of this has been tested in the lab or added to the fixed grid score.',
        ]) +
        (proposals.length ? '\n' + md.h(2, 'Still on paper') + md.bullets(proposals.map((p) => `**${p.title}.** ${p.text}`)) : '') +
        '\nA challenger replaces the lead design only if lab results show it is better in a head-to-head comparison whose rules are written down first. Empirical calibration alone cannot authorise promotion. The porosity sweep in the tissue layer is a conditional sensitivity, not a buildable pouch specification.\n' +
        '\n' +
        md.h(2, 'Sources') +
        md.bullets(formatSources(sources)) +
        (full && cfg.scenarioScores && grid ? '\n' + md.h(2, 'The scored challenger, as data') + '\n```json\n' + JSON.stringify(grid, null, 2) + '\n```\n' : ''),
      data: {
        design: 'X',
        display_name: displayNameOf('X'),
        name: x?.name ?? 'Design X',
        family: 'reference',
        tier: 'core',
        scored_on_grid: true,
        distinct_from: 'Open-C (IIP-0069 X-Open)',
        sources,
        evaluation_scope: 'COMBINATORIAL_GRID_ONLY',
        grid: cfg.scenarioScores ? grid : null,
        molecular_hypothesis: molecular,
        still_on_paper: proposals,
        promotion_authorized: false,
      },
      notes: ['Exact-product lab qualification is pending. Design X is not a third clinically validated product.', ...(cfg.scenarioScores && grid && !full ? ['Ask for detail "full" to add the scored challenger\'s data as JSON.'] : [])],
    };
  }

  if (designId) {
    const d = overview.designs?.[designId];
    if (!d) {
      return problem(`Design "${designId}" is not present in this older bundle.`, ['Ask for the draft to check current availability.']);
    }
    const isOpen = d.family === 'open' || (OPEN_DESIGNS as readonly string[]).includes(designId) || (STAGED_OPEN_DESIGNS as readonly string[]).includes(designId);
    if (isOpen) {
      const isOpenStaged = d.tier === 'open_staged' || (STAGED_OPEN_DESIGNS as readonly string[]).includes(designId);
      const pubName = displayNameOf(d.id);
      const headingName = pubName !== d.id ? `${pubName} (${d.id})` : d.id;
      const legacy = Array.isArray(d.legacy_aliases) && d.legacy_aliases.length ? d.legacy_aliases[0] : null;
      const hurdlesText = d.hurdles
        ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%, earlier five-design zero-drug baseline on ${d.hurdles.route})`
        : null;
      const distinctSentence = d.distinct_from
        ? ` ${headingName} is distinct from ${d.distinct_from}.`
        : '';
      const isRegionalFallback = d.id === REGIONAL_FALLBACK;
      const referenceC = d.id === 'Open-C' && overview.odds?.open_designs?.primary_open_pathway;
      const summary = referenceC
        ? `Reference Design C (${headingName}) retains the Open-C lookup key. It is outside the Primary Open Pathway. ${d.subtitle}. ${d.role}.${distinctSentence}`
        : isOpenStaged
        ? `${headingName} (${d.subtitle.toLowerCase()}) is an open follow-on design aiming to reduce reliance on patent licences (modelled on a computer and awaiting lab tests; not scored on the 2,160-design grid; included in the earlier six-design modular Open model).${legacy ? ` Earlier short label: ${legacy}.` : ''}${distinctSentence}`
        : isRegionalFallback
          ? `${headingName} (${d.subtitle.toLowerCase()}) is a regional matched donor-bank fallback aiming to reduce reliance on patent licences (modelled on a computer and awaiting lab tests; sits outside the six-design modular odds model and outside the 2,160-design grid).${legacy ? ` Listed as ${legacy} in the IIP-0069 dossier.` : ''}${distinctSentence}`
          : `${headingName} (${d.subtitle.toLowerCase()}) is an open design aiming to reduce reliance on patent licences (${d.role.toLowerCase()}; modelled on a computer and awaiting lab tests; not scored on the 2,160-design grid).${legacy ? ` Listed as ${legacy} in the IIP-0069 dossier.` : ''}${distinctSentence}`;
      const specBullets = [
        `**Cell source / strategy:** ${d.subtitle}`,
        `**Delivery route:** ${d.delivery}`,
        `**Switch site:** ${d.switch_site}`,
        `**Safety switch:** ${d.safety_switch}`,
        ...(hurdlesText
          ? [`**Earlier five-design single-route estimate (modelled, unmeasured):** ${hurdlesText}`]
          : isRegionalFallback
            ? ['**Odds model status:** Regional fallback outside the six-design modular odds calculation.']
            : []),
      ];
      const parts: string[] = [
        md.h(1, `${headingName} — ${d.subtitle}`),
        `*Family:* ${referenceC ? 'Reference Design C' : 'Open design'} (${referenceC ? 'legacy Open-C lookup key' : isOpenStaged ? 'follow-on proposal in the earlier six-design model' : isRegionalFallback ? 'regional fallback outside the odds model' : 'core proposal aiming to reduce reliance on patent licences'}) · *Role:* ${d.role} · *Status:* Modelled on a computer and awaiting lab tests (not scored on the 2,160-design grid)` +
          (legacy ? ` · *${isOpenStaged ? 'Earlier label' : 'IIP-0069 working label'}:* \`${legacy}\`` : '') +
          (d.distinct_from ? ` · *Distinct from:* ${d.distinct_from}` : '') +
          '\n',
        ...(d.staged_notice ? [`> ${d.staged_notice}\n`] : []),
        `${d.summary}\n`,
        `**How it works:** ${d.how_it_works}\n`,
        `**Who it is for:** ${d.for_whom}\n`,
        `**Current standing / main risk:** ${d.main_risk}\n`,
        md.h(2, 'Cell and delivery outline') + md.bullets(specBullets),
      ];
      const editTable = renderEditTable(d);
      if (editTable) parts.push(md.h(2, 'Edit-by-edit matrix') + editTable);
      if (full && Array.isArray(d.loci) && d.loci.length) {
        parts.push(md.h(2, 'Loci and DNA cassette notes'));
        for (const l of d.loci) parts.push(`**${l.title}** (${l.tests}). ${l.action}.\n${md.bullets(l.notes)}`);
      }
      if (full && Array.isArray(overview.open_track_swaps) && overview.open_track_swaps.length) {
        parts.push(
          md.h(2, 'How open designs differ from reference designs') +
            md.table(
              ['Area', 'Avoids', 'Uses instead'],
              overview.open_track_swaps.map((s: any) => [s.area, s.replaced, s.openChoice]), // eslint-disable-line @typescript-eslint/no-explicit-any
            ),
        );
      }
      if (overview.odds?.open_designs) parts.push(md.bullets(openHeadlines(overview.odds.open_designs)));
      if (full && overview.odds?.open_designs) {
        const od = overview.odds.open_designs;
        const withoutOpenCMod = od.without_open_c_modular_pct;
        const withoutOpenCLock = od.without_open_c_locked_pct;
        const staged5Mod = od.staged_5arm_modular_pct;
        const staged5Lock = od.staged_5arm_locked_pct;
        const thymo = od.optional_thymoglobuline;
        const openBullets = [
          `**Earlier three-design Open baseline (IIP-0076, strictly zero-drug, stricter φ = 0.50; Open-S + Open-N + Open-C):** ${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked${typeof od.headline_gate28a_modular_pct === 'number' ? `; post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)} modular / ${pct(od.headline_gate28a_locked_pct)} locked` : ''} (Open-C requires executed Kyoto/CiRA licence under Gate 46; zero pre-Gate-49 editor credit; zero credit for failed biologics under GY-041).`,
          `**2-arm No-X fallback without Open-C (Open-S and Open-N, zero-drug, stricter φ = 0.50):** ${pct(withoutOpenCMod)} modular and ${pct(withoutOpenCLock)} locked. ${NO_X_SCOPE}`,
          `**Earlier five-design Open comparison (+ Open-R [O-miR-Open] + Open-Z [Arm-Z-Open-EP], zero-drug, stricter φ = 0.50):** ${pct(staged5Mod)} modular / ${pct(staged5Lock)} locked${typeof od.staged_5arm_gate28a_modular_pct === 'number' ? ` (shared-gate Gate 28-A ${pct(od.staged_5arm_gate28a_modular_pct)} modular / ${pct(od.staged_5arm_gate28a_locked_pct)} locked)` : ''}.`,
          ...(thymo
            ? [
                `**Optional 1-day 0.5 mg/kg Thymoglobuline (unvalidated conditional graft-model scenario):** 3-design core nominal ${pct(thymo.core_3arm_nominal_modular_pct)} / ${pct(thymo.core_3arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.core_3arm_ae_downside_modular_pct)} / ${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)}; 5-design staged nominal ${pct(thymo.staged_5arm_nominal_modular_pct)} / ${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.staged_5arm_ae_downside_modular_pct)} / ${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in ages 5–25 with recent-onset stage 3 T1D measuring native beta-cell C-peptide preservation (32.4% [11/34] serum sickness; 23.5% [8/34] cytokine-release syndrome), not transplanted islet graft outcomes.`,
              ]
            : []),
        ];
        parts.push(md.h(2, 'Earlier Open portfolio baselines (IIP-0076, computational, pre-lab)') + md.bullets(openBullets));
      }
      parts.push(md.h(2, 'Sources') + md.bullets(formatSources(d.sources)));
      return {
        summary,
        body: parts.join('\n'),
        data: {
          design: d.id,
          display_name: pubName,
          name: d.name,
          subtitle: d.subtitle,
          family: 'open',
          tier: isOpenStaged ? 'open_staged' : 'open',
          role: d.role,
          status: d.status,
          scored_on_grid: false,
          open_model_designs: [...OPEN_MODEL_DESIGNS],
          regional_fallback: REGIONAL_FALLBACK,
          legacy_aliases: d.legacy_aliases ?? [],
          distinct_from: d.distinct_from ?? null,
          record: d,
          open_track_odds: overview.odds?.open_designs ?? null,
          no_x_scope: NO_X_SCOPE,
          sources: d.sources ?? null,
        },
        notes: [
          'The combined Open designs still need lab testing. Open designs aim to reduce reliance on patent licences; some proposals may require permission, including the Kyoto/CiRA assumption for Open-C, and patent status awaits written patent-attorney review under Gate 46.',
          ...(!full ? ['Ask for detail "full" to add the edit-by-edit DNA cassette notes, open-track component swaps, and earlier baseline breakdown, or use find_repo_sources(iip="IIP-0085") to read the full six-design dossier.'] : []),
        ],
      };
    }

    // Direct lookup for reference designs A, B (core) or Y, D, Z (staged)
    const isStaged = d.tier === 'staged' || (STAGED_REFERENCE_DESIGNS as readonly string[]).includes(designId);
    const scoreRow = !isStaged && Array.isArray(scores.designs) ? scores.designs.find((s: any) => s.id === designId) ?? null : null; // eslint-disable-line @typescript-eslint/no-explicit-any
    const selectorNote = d.website_selector && d.website_selector !== d.id ? ` Website selector: \`${d.website_selector}\`.` : '';
    const distinctNote = d.distinct_from ? ` Distinct from ${d.distinct_from}.` : '';
    const summary = isStaged
      ? `${d.name}${designId === 'Z' ? ' (Arm Z-EnSC)' : ''} is a staged reference research concept (unmeasured; not scored on the 2,160-design grid; evaluated in the six-design odds).${selectorNote}${distinctNote} ${d.summary}.`
      : `${d.name} is a core reference design scored on the 2,160-design grid (unmeasured). ${d.summary}.`;
    const parts: string[] = [
      md.h(1, d.headline ?? d.name),
      `*Family:* Reference design (${isStaged ? 'staged research concept; not scored on the 2,160-design grid' : 'core; scored on the 2,160-design grid'})` +
        (d.website_selector && d.website_selector !== d.id ? ` · *Website selector:* \`${d.website_selector}\`` : '') +
        (typeof d.hurdles_pct === 'number' ? ` · *Four-hurdle single-design estimate:* ${Number.isInteger(d.hurdles_pct) ? `about ${d.hurdles_pct}%` : `${pct(d.hurdles_pct)}`}${d.hurdles_scope ? ` (${d.hurdles_scope})` : ''}` : '') +
        (d.distinct_from ? ` · *Distinct from:* ${d.distinct_from}` : '') +
        '\n',
    ];
    if (d.staged_notice) parts.push(`> ${d.staged_notice}\n`);
    parts.push(`*Who it is for:* ${d.for_whom}\n\n*Main risk:* ${d.main_risk}\n`);
    parts.push(renderEditTable(d));
    if (full && Array.isArray(d.loci)) {
      for (const l of d.loci) parts.push(`**${l.title}** (${l.tests}). ${l.action}.\n${md.bullets(l.notes)}`);
    }
    if (!isStaged && cfg.scenarioScores && scoreRow) {
      parts.push(md.h(2, 'Grid model score, with its caveat'));
      parts.push(`> ${scores.caveat}\n`);
      parts.push(
        md.table(
          ['Design', 'Gene edits', 'Model score (child profile)', 'Weakest test'],
          [[d.name, String(scoreRow.gene_edits) + (scoreRow.base_edits ? ` and ${scoreRow.base_edits} base edit` : ''), String(scoreRow.score_children), `Test ${scoreRow.weakest_test}`]],
        ),
      );
    }
    parts.push(md.h(2, 'Sources') + md.bullets(formatSources(d.sources)));
    return {
      summary,
      body: parts.join('\n'),
      data: {
        design: d.id,
        display_name: displayNameOf(d.id),
        name: d.name,
        subtitle: d.subtitle ?? d.summary,
        family: 'reference',
        tier: isStaged ? 'staged' : 'core',
        status: d.status ?? (isStaged ? 'staged' : 'core'),
        scored_on_grid: !isStaged,
        website_selector: d.website_selector ?? d.id,
        legacy_aliases: d.legacy_aliases ?? [],
        distinct_from: d.distinct_from ?? null,
        record: d,
        ...(cfg.scenarioScores && scoreRow ? { score: scoreRow } : {}),
        sources: d.sources ?? null,
      },
      notes: [
        ...(isStaged ? ['Staged research concepts are unmeasured and are evaluated in the six-design computational odds rather than the 2,160-combination grid.'] : []),
        ...(!full ? ['Ask for detail "full" to add the edit-by-edit DNA and evidence notes.'] : []),
      ],
    };
  }

  const notes: string[] = [];
  let summary = '';
  let body = '';
  let data: Record<string, unknown> = {};

  const perTest: Record<string, number> = {};
  const test2AIds = new Set<string>();
  const test2BIds = new Set<string>();
  for (const f of findings) {
    for (const t of f.tests) {
      perTest[t] = (perTest[t] ?? 0) + 1;
      if (t === '2A') test2AIds.add(f.id);
      if (t === '2B') test2BIds.add(f.id);
    }
  }
  let test2Shared = 0;
  for (const id of test2AIds) if (test2BIds.has(id)) test2Shared++;
  const test2Union = test2AIds.size + test2BIds.size - test2Shared;
  const c = overview.counts;

  const allDesignRecords = Object.values(overview.designs ?? {}) as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  const openRecords = OPEN_DESIGNS.map((id) => overview.designs?.[id]).filter(Boolean);
  const stagedOpenRecords = STAGED_OPEN_DESIGNS.map((id) => overview.designs?.[id]).filter(Boolean);
  const coreRefRecords = CORE_REFERENCE_DESIGNS.map((id) => overview.designs?.[id]).filter(Boolean);
  const stagedRefRecords = STAGED_REFERENCE_DESIGNS.map((id) => overview.designs?.[id]).filter(Boolean);

  switch (section) {
    case 'summary': {
      const updated = [meta.draft_revision, meta.last_updated].filter(Boolean).join(' · ');
      const library = c.expandedCEG?.publications;
      const graph = c.expandedCEG?.studies;
      const evidenceScope = typeof library === 'number' && typeof graph === 'number'
        ? `The library has ${count(library)} sources. The evidence graph links ${count(graph)} study and report records. The separate ranking dataset contains ${count(c.studies)} study records. These collections overlap and cannot give a unique study count.`
        : '';
      const match = typeof c.scoringInGraph === 'number'
        ? `All ${count(c.studies)} scoring records are in the library. Of these, ${count(c.scoringInGraph)} have a matching PubMed ID in the graph and ${count(c.studies - c.scoringInGraph)} do not.`
        : '';
      summary = [
        updated && `Blueprint · ${updated}.`,
        overview.in_one_sentence, evidenceScope, match,
        primaryEstimate(overview.odds?.open_designs),
        'One cell design must pass hurdles 1–3 together. A compatible delivery route must pass hurdle 4. The model assumes lab, safety and patent checks pass.',
        'Latest public overview and sources: https://openislet.org/facts · https://openislet.org/llms.txt',
      ].filter(Boolean).join(' ');
      const openBullets = openRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const alias = d.legacy_aliases?.[0] ? `; IIP-0069 working label \`${d.legacy_aliases[0]}\`` : '';
        const distinct = d.distinct_from ? `; distinct from ${d.distinct_from}` : '';
        const fallbackNote = d.id === REGIONAL_FALLBACK ? '; regional fallback outside the six-design odds model' : '';
        return `**${d.id}** — ${d.subtitle} (${d.role}${alias}${distinct}${fallbackNote}). ${d.summary} ${d.how_it_works}`;
      });
      const stagedOpenBullets = stagedOpenRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const pub = displayNameOf(d.id);
        const alias = d.legacy_aliases?.[0] ? `; earlier label \`${d.legacy_aliases[0]}\`` : '';
        const distinct = d.distinct_from ? `; distinct from ${d.distinct_from}` : '';
        return `**${pub}** (\`${d.id}\`) — ${d.subtitle} *(follow-on in the earlier six-design Open model${alias}${distinct})*: ${d.summary} ${d.how_it_works}`;
      });
      const heldOpenG = overview.held_open_designs?.['Auto-GINS-Open'] ?? null;
      const heldOpenBullet = heldOpenG
        ? `**Open-G** (\`Auto-GINS-Open\`) — ${heldOpenG.subtitle} *(Early concept · on hold; overview only via \`design="Open-G"\`; zero lab credit)*: ${heldOpenG.summary}`
        : null;
      const coreRefBullets = coreRefRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const distinct = d.distinct_from ? ` Distinct from ${d.distinct_from}.` : '';
        return `**${d.name}** (${d.summary}). ${d.for_whom}${distinct} Main risk: ${d.main_risk}`;
      });
      const stagedRefBullets = stagedRefRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const sel = d.website_selector && d.website_selector !== d.id ? ` [selector \`${d.website_selector}\`]` : '';
        const distinct = d.distinct_from ? ` Distinct from ${d.distinct_from}.` : '';
        const zTag = d.id === 'Z' ? ' (Arm Z-EnSC)' : '';
        return `**${d.name}${zTag}**${sel} *(staged research concept, not on the 2,160-design grid)*: ${d.summary}. ${d.for_whom}${distinct}`;
      });
      const openOddsBullet = overview.odds?.open_designs
        ? (() => {
            const od = overview.odds.open_designs;
            const withoutOpenCMod = od.without_open_c_modular_pct;
            const withoutOpenCLock = od.without_open_c_locked_pct;
            const staged5Mod = od.staged_5arm_modular_pct;
            const staged5Lock = od.staged_5arm_locked_pct;
            const thymo = od.optional_thymoglobuline;
            const activeSingleArms = Object.entries(od.arms ?? {})
              .map(([code, arm]: [string, any]) => `${displayNameOf(code)} about ${arm?.combined_pct ?? '?'}%`) // eslint-disable-line @typescript-eslint/no-explicit-any
              .join(' · ');
            return `**Earlier Open baseline (IIP-0076, strictly zero-drug, stricter φ = 0.50):** Three core designs (Open-S + Open-N + Open-C) give ${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked${typeof od.headline_gate28a_modular_pct === 'number' ? `; post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)}` : ''}. The 2-arm No-X fallback without Open-C (Open-S and Open-N) gives ${pct(withoutOpenCMod)} modular and ${pct(withoutOpenCLock)} locked. ${NO_X_SCOPE} Earlier five-design comparison (+ Open-R [O-miR-Open] + Open-Z [Arm-Z-Open-EP]): ${pct(staged5Mod)} modular / ${pct(staged5Lock)} locked. Earlier five-design single-route estimates: ${activeSingleArms} (Open-M sits outside the odds calculation).${thymo ? ` Optional 1-day Thymoglobuline nominal figures (3-design ${pct(thymo.core_3arm_nominal_modular_pct)}–${pct(thymo.core_3arm_gate28a_nominal_modular_pct)}, 5-design ${pct(thymo.staged_5arm_nominal_modular_pct)}–${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)}) and paired AE downside (${pct(thymo.core_3arm_ae_downside_modular_pct)}–${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)} and ${pct(thymo.staged_5arm_ae_downside_modular_pct)}–${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}) are unvalidated conditional graft-model scenarios, not clinical outcomes. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in ages 5–25 with recent-onset stage 3 T1D and measured native beta-cell C-peptide preservation (32.4% [11/34] serum sickness; 23.5% [8/34] cytokine-release syndrome), not transplanted islet graft outcomes.` : ''}`;
          })()
        : null;
      const refOddsSummary = (() => {
        const ps = overview.odds?.portfolio_scenarios;
        if (!overview.odds) return '';
        const stagedYD = typeof overview.odds.design_y_wave6_active_pct === 'number' && typeof overview.odds.design_d1_wave6_active_pct === 'number'
          ? `**Staged Design Y / D (active uncoated single-design):** ${pct(overview.odds.design_y_wave6_active_pct)} / ${pct(overview.odds.design_d1_wave6_active_pct)} (earlier Route 3P baseline: ~${asPercent(overview.odds.design_y_pct)} / ~${asPercent(overview.odds.design_d1_pct)}; Design Z: ~${asPercent(overview.odds.design_z_pct)}) · `
          : '';
        const coreLine = `**Reference comparison (central φ = 0.25 unless noted):** **Design A:** about ${pct(overview.odds.design_a_pct)} · **Design B:** about ${asPercent(overview.odds.design_b_pct)} · **Design X:** about ${asPercent(overview.odds.design_x_pct)} · ${stagedYD}`;
        const sixRef = ps?.mega_wave_booking_a_headline_modular_pct
          ? `**Six-design Reference comparison (six designs across four drug-free routes, Design A frozen):** about ${finiteLabel(ps.mega_wave_booking_a_headline_modular_pct, 0, '%')} (${pct(ps.mega_wave_booking_a_headline_modular_pct)} modular / ${asPercent(ps.mega_wave_booking_a_headline_locked_pct)} assumed fixed routes / ${asPercent(ps.mega_wave_booking_a_headline_ceiling_pct)} ceiling, +0.00 pp pre-lab; primary drug-free track ${asPercent(ps.mega_wave_primary_drug_free_strict_g28a_modular_pct)}–${asPercent(ps.mega_wave_primary_drug_free_arch1_modular_pct)}) · `
          : '';
        const earlierRefBaselines = ps
          ? `${ps.wave5_zero_drug_modular_pct ? `**Earlier five-design Reference baseline (zero-drug, φ = 0.25):** about ${finiteLabel(ps.wave5_zero_drug_modular_pct, 0, '%')} (modular; ${asPercent(ps.wave5_zero_drug_modular_pct)} exact / ${asPercent(ps.wave5_zero_drug_locked_pct)} locked; up to ${asPercent(ps.wave5_with_reset_modular_pct)} with optional 1-day ATG reset) · ` : ''}${ps.five_arm_staged_modular_pct ? `**Earlier five-design three-pouch baseline:** about ${finiteLabel(ps.five_arm_staged_modular_pct, 0, '%')} (modular; ${asPercent(ps.five_arm_staged_modular_pct)} exact / ${asPercent(ps.five_arm_staged_locked_pct)} locked) · ` : ''}`
          : '';
        const core3 = `**Earlier three-Reference baseline (A, B and X; two pouch routes, zero residual H2/H3 coupling):** ${ps ? `about ${finiteLabel(ps.shared_ax_two_route_modular_pct, 0, '%')} (modular; ${pct(ps.shared_ax_two_route_modular_pct)} exact / ${asPercent(ps.shared_ax_two_route_locked_pct)} locked; common-shock ceiling ${asPercent(ps.common_shock_ceiling_pct)}; legacy three-slot figure: about ${asPercent(overview.odds.three_designs_pct)} / ${asPercent(ps.legacy_three_slot_locked_pct)} locked)` : `about ${asPercent(overview.odds.three_designs_pct)}`} (updated ${longDate(overview.odds.last_updated)}, up from about ${asPercent(overview.odds.launch_baseline.three_designs_pct)} across three designs and about ${asPercent(overview.odds.launch_baseline.single_design_pct)} for one design at launch; uncalibrated pre-lab computational estimates).`;
        return coreLine + sixRef + earlierRefBaselines + core3;
      })();
      body =
        md.h(1, 'Islet-1') +
        `\n**${overview.goal.text}**\n\n${DESIGN_SCOPE}\n\n` +
        md.h(2, 'The five tests a design must pass') +
        md.numbered(overview.tests.map((t: any) => `**${t.short}.** ${t.question}`)) + // eslint-disable-line @typescript-eslint/no-explicit-any
        '\n' +
        md.h(2, 'Open designs (shown first; aiming to reduce reliance on patent licences)') +
        (full
          ? 'Source: https://openislet.org/blueprint · `docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md` (IIP-0069) · `docs/IIP-0085-OPEN80-CLASS0-SIX-ARM-RESEARCH-FRONTIER.md` (IIP-0085) · `docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md` (Gates 46–50).\n\n'
          : 'Source: https://openislet.org/blueprint (IIP-0069, IIP-0076, IIP-0085, Gates 46–50).\n\n') +
        md.bullets(openBullets) +
        (stagedOpenBullets.length || heldOpenBullet
          ? '\n**Follow-on and held Open proposals in the earlier six-design model:**\n' +
            md.bullets([...stagedOpenBullets, ...(heldOpenBullet ? [heldOpenBullet] : [])])
          : '') +
        '\n' +
        md.h(2, 'Reference designs (comparison benchmark; may include patented parts)') +
        'Source: https://openislet.org/blueprint/reference · `ISLET-1-BLUEPRINT.md`.\n\n' +
        '**Core reference designs (scored on the 2,160-combination grid):**\n' +
        md.bullets(coreRefBullets) +
        (stagedRefBullets.length ? '\n**Staged research concepts (unmeasured; not on the 2,160-combination grid; evaluated in six-design Reference odds):**\n' + md.bullets(stagedRefBullets) : '') +
        (overview.odds
          ? '\n' +
            md.h(2, 'Four-hurdle computational odds (primary Open track & Reference benchmark — not clinical cure rates)') +
            md.bullets([
              ...ODDS_FRAMING_BULLETS,
              ...(openOddsBullet ? [...openHeadlines(overview.odds.open_designs), openOddsBullet] : []),
              refOddsSummary,
            ])
          : '') +
        '\nPass design="Open-S", "Open-N", "Open-C", "Open-R" ("O-miR-Open"), "Open-Z" ("Arm-Z-Open-EP"), "Open-G" ("Auto-GINS-Open", on hold · overview only), "Open-M", "A", "B", "X", "Y", "D" or "Z" to read any design directly (legacy aliases O-miR, open-mir, Arm-Z-Open, D-Open/v2/v3, O-Null/v2/v3, X-Open/v2/v3, O-Haplo, D1 and Arm Z-EnSC also resolve).\n' +
        '\n' +
        md.h(2, 'What the evidence is') +
        md.bullets([
          `${c.studies.toLocaleString('en-GB')} study records (${count(c.arms)} arms) and ${c.findings.toLocaleString('en-GB')} extracted findings in the Layer-1 scoring set, each tied to the place in the paper it comes from.`,
          `${typeof c.cegStudies === 'number' ? c.cegStudies.toLocaleString('en-GB') : 'unavailable'} typed evidence records (${typeof c.cegEmpiricalStudies === 'number' ? `${c.cegEmpiricalStudies.toLocaleString('en-GB')} primary empirical studies plus ${count(c.cegNonEmpiricalStudies)} non-empirical or duplicate records across six classes; ` : ''}${typeof c.cegArms === 'number' ? c.cegArms.toLocaleString('en-GB') : 'unavailable'} experimental and control groups, ${typeof c.cegOutcomes === 'number' ? c.cegOutcomes.toLocaleString('en-GB') : 'unavailable'} structured outcomes and ${typeof c.cegLinks === 'number' ? c.cegLinks.toLocaleString('en-GB') : 'unavailable'} blueprint links in the core Type 1 Diabetes Context–Evidence Graph${descriptiveSupplement(meta.source?.ceg_sha256)}).`,
          ...(c.expandedCEG ? [
            `The expanded graph contains ${c.expandedCEG.studies.toLocaleString('en-GB')} study and report records and ${c.expandedCEG.outcomes.toLocaleString('en-GB')} outcome records, including ${c.expandedCEG.restricted} restricted entries. Use search_literature to browse ${c.expandedCEG.publications.toLocaleString('en-GB')} references and ${c.expandedCEG.findings.toLocaleString('en-GB')} descriptive findings. These descriptions do not change scores or odds.`,
          ] : []),
          `${c.graveyardRules} Idea Graveyard entries (${count(c.graveyardGridRules)} grid rules plus ${count(c.graveyardOffGridRules)} Stage-0 molecular and oxygen guardrails): ideas the evidence argues against, or that carry a risk.`,
          `${c.designs.toLocaleString('en-GB')} designs checked against the ${count(c.graveyardGridRules)} grid rules: ${c.blocked.toLocaleString('en-GB')} were ruled out and ${c.feasible} remained.`,
          'Checks at five layers: the studies, the DNA, the proteins, the graft and body, and patient matching.',
        ]) +
        '\nAsk for another section (tests, designs, edits, environment, odds, roadmap, versions, help) for more.';
      data = {
        title: overview.title,
        goal: overview.goal,
        counts: c,
        odds: overview.odds ?? null,
        model_scope: ODDS_MODEL_SCOPE,
        open_model_designs: [...OPEN_MODEL_DESIGNS],
        regional_fallback: REGIONAL_FALLBACK,
        no_x_scope: NO_X_SCOPE,
        tests: overview.tests.map((t: any) => ({ id: t.id, short: t.short })), // eslint-disable-line @typescript-eslint/no-explicit-any
        design_families: overview.design_families ?? {
          open: openRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
          open_staged: stagedOpenRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
          reference_core: coreRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
          reference_staged: stagedRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
        },
        designs: allDesignRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
      };
      break;
    }
    case 'tests': {
      summary = 'A design fails if any one of five tests fails. Test 2 has two parts, so the scoring model has six factors.';
      body =
        md.h(1, 'The five tests') +
        overview.tests
          .map((t: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
            const parts: string[] = [`**${t.name}**`, `*Question:* ${t.question}`, ...t.explanation];
            if (t.parts) parts.push(...t.parts.map((p: any) => `- **${p.code}. ${p.title}.** ${p.text}`)); // eslint-disable-line @typescript-eslint/no-explicit-any
            if (t.parts) {
              parts.push(
                `*In the evidence:* ${test2Union.toLocaleString('en-GB')} distinct findings bear on this test (${(perTest['2A'] ?? 0).toLocaleString('en-GB')} in 2A, ${(perTest['2B'] ?? 0).toLocaleString('en-GB')} in 2B, ${test2Shared.toLocaleString('en-GB')} shared across both; the project's grouping, for browsing).`,
              );
            } else {
              const n = perTest[t.id] ?? 0;
              parts.push(`*In the evidence:* ${n.toLocaleString('en-GB')} findings bear on this test (the project's grouping, for browsing).`);
            }
            return md.h(2, `Test ${t.number} · ${t.short}`) + parts.join('\n\n') + '\n';
          })
          .join('\n');
      data = {
        tests: overview.tests,
        findings_per_test: perTest,
        test_2_distinct_findings: test2Union,
        test_2_shared_2a_2b: test2Shared,
      };
      break;
    }
    case 'designs': {
      const showScores = cfg.scenarioScores;
      summary = `${DESIGN_SCOPE} The core Reference designs are Design A, Design B and Design X. Design Y, Design D and Design Z remain staged research concepts.`;
      const parts: string[] = [md.h(1, 'Registered designs and two proposed Open variations')];

      if (openRecords.length) {
        parts.push(md.h(2, 'Open designs (shown first; aiming to reduce reliance on patent licences)'));
        parts.push(
          (full
            ? 'Source: https://openislet.org/blueprint · `docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md` (IIP-0069) · `docs/IIP-0085-OPEN80-CLASS0-SIX-ARM-RESEARCH-FRONTIER.md` (IIP-0085) · `docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md` (Gates 46–50). '
            : 'Source: https://openislet.org/blueprint (IIP-0069, IIP-0076, IIP-0085, Gates 46–50). ') +
            'Modelled on a computer and awaiting lab tests (not scored on the 2,160-design grid). Open-S (`D-Open-v2` / IIP-0069 `D-Open`) is distinct from Reference Design D, Open-C (`X-Open-v2` / IIP-0069 `X-Open`) is distinct from Reference Design X, and Open-Z (`Arm-Z-Open-EP`) is distinct from Reference Design Z. Open-M is a regional fallback outside the six-design odds model.\n',
        );
        parts.push(
          md.table(
            ['Open design', 'Plain-English subtitle', 'Role', 'Working label', 'Delivery & switch', 'Earlier 5-design single-route estimate'],
            openRecords.map((d: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
              `**${d.id}**`,
              d.subtitle,
              d.role,
              d.legacy_aliases?.[0] ?? '–',
              `${d.delivery}; ${d.safety_switch}`,
              d.hurdles ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%)` : 'Regional fallback (outside model)',
            ]),
          ),
        );
        for (const d of openRecords) {
          parts.push(`- **${d.id}** (${d.subtitle}): ${d.summary} ${d.how_it_works} *Status:* ${d.main_risk}`);
        }
        if (stagedOpenRecords.length) {
          parts.push('\n' + md.h(3, 'Open designs — follow-on proposals in the earlier six-design model'));
          parts.push(
            md.table(
              ['Public name (canonical ID)', 'Earlier label', 'Role', 'Delivery & switch', 'Earlier 5-design single-route estimate'],
              stagedOpenRecords.map((d: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                `**${displayNameOf(d.id)}** (\`${d.id}\`)`,
                d.legacy_aliases?.[0] ?? '–',
                d.role,
                `${d.delivery}; ${d.safety_switch}`,
                d.hurdles ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%)` : 'Unscored',
              ]),
            ),
          );
          for (const d of stagedOpenRecords) {
            parts.push(`- **${displayNameOf(d.id)}** (\`${d.id}\`, ${d.subtitle}): ${d.summary} ${d.how_it_works} *Status:* ${d.main_risk}`);
          }
        }
        const heldG = overview.held_open_designs?.['Auto-GINS-Open'] ?? null;
        if (heldG) {
          parts.push(
            `\n- **Open-G** (\`Auto-GINS-Open\`) — *Early concept · on hold* (overview only via \`design="Open-G"\`; not one of the 12 published full design records; zero lab credit): ${heldG.summary}`,
          );
        }
        if (Array.isArray(overview.open_track_swaps) && overview.open_track_swaps.length) {
          parts.push(
            '\n' +
              md.h(3, 'How open designs differ from reference designs') +
              md.table(
                ['Area', 'Avoids', 'Uses instead'],
                overview.open_track_swaps.map((s: any) => [s.area, s.replaced, s.openChoice]), // eslint-disable-line @typescript-eslint/no-explicit-any
              ),
          );
        }
      }

      parts.push(md.h(2, 'Reference designs — core (scored on the 2,160-design grid)'));
      parts.push('Source: https://openislet.org/blueprint/reference · `ISLET-1-BLUEPRINT.md`.\n');
      for (const d of coreRefRecords) {
        parts.push(md.h(3, d.headline));
        parts.push(`*Who it is for:* ${d.for_whom}\n\n*Main risk:* ${d.main_risk}\n`);
        parts.push(renderEditTable(d));
        if (full && Array.isArray(d.loci)) {
          for (const l of d.loci) parts.push(`**${l.title}** (${l.tests}). ${l.action}.\n${md.bullets(l.notes)}`);
        }
        if (d.still_on_paper) {
          parts.push(md.h(3, 'Still on paper: proposed upgrades, not built, measured or scored') + md.bullets(d.still_on_paper.map((p: any) => `**${p.title}.** ${p.text}`))); // eslint-disable-line @typescript-eslint/no-explicit-any
        }
      }

      if (stagedRefRecords.length) {
        parts.push(md.h(2, 'Reference designs — staged research concepts (not scored on the 2,160-design grid)'));
        parts.push(
          'Source: https://openislet.org/blueprint/reference#designs · `ISLET-1-BLUEPRINT.md`. Evaluated in the six-design computational odds alongside A, B and X; unmeasured and outside the 2,160-combination grid.\n',
        );
        for (const d of stagedRefRecords) {
          const sel = d.website_selector && d.website_selector !== d.id ? ` (website selector \`${d.website_selector}\`)` : '';
          parts.push(md.h(3, `${d.headline}${sel}`));
          if (d.staged_notice) parts.push(`> ${d.staged_notice}\n`);
          parts.push(`*Who it is for:* ${d.for_whom}\n\n*Main risk:* ${d.main_risk}\n`);
          parts.push(renderEditTable(d));
          if (full && Array.isArray(d.loci)) {
            for (const l of d.loci) parts.push(`**${l.title}** (${l.tests}). ${l.action}.\n${md.bullets(l.notes)}`);
          }
        }
      }

      parts.push(md.h(2, 'The setting the reference designs share'), md.bullets(overview.environment.map((e: any) => `**${e.what}:** ${e.detail}`))); // eslint-disable-line @typescript-eslint/no-explicit-any
      if (showScores) {
        parts.push(md.h(2, 'Model scores for core grid designs, with their caveat'));
        parts.push(`> ${scores.caveat}\n`);
        parts.push(
          md.table(
            ['Design', 'Gene edits', 'Model score (child profile)', 'Weakest test'],
            scores.designs.map((s: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
              s.id === 'A' || s.id === 'B' || s.id === 'X' ? `Design ${s.id}` : s.id === 'BENCHMARK_2_PROXY' ? 'Benchmark 2 (synthetic proxy)' : `${s.id} (reference design from another group)`,
              String(s.gene_edits) + (s.base_edits ? ` and ${s.base_edits} base edit` : ''),
              finiteLabel(s.score_children, 4),
              `Test ${s.weakest_test}`,
            ]),
          ),
        );
        if (Array.isArray(scores.stepping_stones) && scores.stepping_stones.length > 0) {
          const byId = new Map<string, any>(scores.stepping_stones.map((s: any) => [String(s.id), s])); // eslint-disable-line @typescript-eslint/no-explicit-any
          const fmtChild = (id: string) => finiteLabel(byId.get(id)?.children, 4);
          const up421 = fmtChild('UP421_NAKED_REFERENCE');
          const minHip = fmtChild('MINIMAL_HIP_NICHE_PLUS_SWITCH');
          const cloak3 = fmtChild('DESIGN_A_CLOAK_ONLY_3LOCUS');
          const hip5 = fmtChild('MINIMAL_HIP_PLUS_CXCL10_5LOCUS');
          const leadA = fmtChild('DESIGN_A_LEAD_4LOCUS');
          parts.push(md.h(3, `Controlled stepping stones (${up421} -> ${minHip} -> ${cloak3} -> ${hip5} -> ${leadA})`));
          parts.push(
            `Benchmark 2 is a synthetic three-edit proxy. VCTX210 (four edits) and VCTX211 (six edits) are unscored. The Sana UP421 comparison excludes our oxygen-and-vessel setting and safety switch. Putting minimal HIP cells into the exact same setting and safety switch as Design A moves their child score from ${up421} to ${minHip}, and a 3-edit version without the CXCL10 shield scores ${cloak3}. Whether 4-edit Design A (${leadA}) truly beats those simpler 3-edit cells in a dish is tested head to head in the 36-run Stage-0 protocol (data/protocols/hip_core_fractional_factorial_v0.6.2.json).\n`,
          );
          parts.push(
            md.table(
              ['Step-by-step comparison', 'Gene edits', 'Child score', 'Overall score', 'Weakest test'],
              scores.stepping_stones.map((s: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                s.label + (s.unswitchedHold ? ' (clinical hold: no safety switch)' : ''),
                `${s.edits}${s.baseEdits ? ` + ${s.baseEdits} base` : ''}`,
                finiteLabel(s.children, 4),
                finiteLabel(s.composite, 4),
                `Test ${s.weakestTest}`,
              ]),
            ),
          );
        }
        if (Array.isArray(scores.pareto_by_edits) && scores.pareto_by_edits.length > 0) {
          parts.push(md.h(3, 'Best safety-switched design at each gene-edit count (K = 0 to 7)'));
          parts.push(
            md.table(
              ['Edit count (K)', 'Best clinically switched design', 'Child score', 'Overall score', 'Weakest test'],
              scores.pareto_by_edits.map((p: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
                const hasSwitched = p.bestSwitchedComposite != null && p.bestSwitchedChildren != null;
                return [
                  `K = ${p.edits}${p.bestSwitchedBaseEdits ? ` (+${p.bestSwitchedBaseEdits} base)` : ''}`,
                  hasSwitched ? p.summary : (p.summary || 'None (a safety switch requires K >= 1)'),
                  hasSwitched ? finiteLabel(p.bestSwitchedChildren, 4) : '—',
                  hasSwitched ? finiteLabel(p.bestSwitchedComposite, 4) : '—',
                  hasSwitched && p.bestSwitchedWeakestTest ? `Test ${p.bestSwitchedWeakestTest}` : '—',
                ];
              }),
            ),
          );
        }
        data = {
          design_families: overview.design_families ?? {
            open: openRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            open_staged: stagedOpenRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            reference_core: coreRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            reference_staged: stagedRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
          },
          open_model_designs: [...OPEN_MODEL_DESIGNS],
          regional_fallback: REGIONAL_FALLBACK,
          designs: overview.designs,
          scores: scores.designs,
          stepping_stones: scores.stepping_stones ?? [],
          pareto_by_edits: scores.pareto_by_edits ?? [],
          prior_sensitivity: scores.prior_sensitivity ?? {},
          caveat: scores.caveat,
          spread: scores.spread,
        };
      } else {
        notes.push('Model scores are switched off in this connector for now.');
        data = {
          design_families: overview.design_families ?? {
            open: openRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            open_staged: stagedOpenRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            reference_core: coreRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
            reference_staged: stagedRefRecords.map((d: any) => d.id), // eslint-disable-line @typescript-eslint/no-explicit-any
          },
          open_model_designs: [...OPEN_MODEL_DESIGNS],
          regional_fallback: REGIONAL_FALLBACK,
          designs: overview.designs,
        };
      }
      body = parts.join('\n');
      break;
    }
    case 'edits': {
      summary = 'Edit-by-edit architecture across Open designs (zero-core-CpG OSH-1/OSH-2 safe harbors, 100% human OpenSwitch-2, CRISPR-free OpenFokI-Het-v1; held Open-G has no published edit table yet) and Reference designs (B2M, CIITA, CXCL10, AAVS1, HLA-A/B, TYK2, INS, CLYBL, TBP, CDK1). None of the edits has been qualified in a lab yet.';
      const parts: string[] = [
        md.h(1, 'The edits, one by one'),
        md.h(2, 'Open-track safe harbors, switches and editor'),
        md.bullets(
          [...openRecords, ...stagedOpenRecords].map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
            const pub = displayNameOf(d.id);
            const label = pub !== d.id ? `**${pub}** (\`${d.id}\`)` : `**${d.id}**`;
            return `${label} (${d.subtitle}): ${d.switch_site} · ${d.safety_switch}. ${d.how_it_works}`;
          }),
        ),
        '\n*Held Open-G (`Auto-GINS-Open`) is an early concept on hold under GY-036 and does not yet have a published edit table.*\n',
        md.h(2, 'Reference-track edit tables (Core A/B/X and Staged Y/D/Z)'),
      ];
      for (const d of [...coreRefRecords, ...stagedRefRecords]) {
        parts.push(md.h(3, d.headline));
        parts.push(renderEditTable(d));
      }
      body = parts.join('\n');
      data = {
        open_designs: [...openRecords, ...stagedOpenRecords].map((d: any) => ({ id: d.id, switch_site: d.switch_site, safety_switch: d.safety_switch, edits: d.edits ?? [] })), // eslint-disable-line @typescript-eslint/no-explicit-any
        reference_designs: [...coreRefRecords, ...stagedRefRecords].map((d: any) => ({ id: d.id, edits: d.edits })), // eslint-disable-line @typescript-eslint/no-explicit-any
      };
      break;
    }
    case 'environment': {
      summary = 'The setting around the cells: cluster size, pre-built vessels, passive drug-free linear zwitterionic polymer-brush pouches (Route 2 / Route 3P), omental fold-back (Route 4), CaO2 + catalase (Route 1), and held additive active-oxygen candidate lead 4A-OpenV3 (Gate 47).';
      body =
        md.h(1, 'The environment: oxygen, vessels and delivery routes') +
        md.bullets(overview.environment.map((e: any) => `**${e.what}:** ${e.detail}`)); // eslint-disable-line @typescript-eslint/no-explicit-any
      data = { environment: overview.environment };
      break;
    }
    case 'odds': {
      const ps = overview.odds?.portfolio_scenarios;
      const od = overview.odds?.open_designs;
      summary = `Dual-track four-hurdle computational odds (primary Open track + Reference benchmark, separate from the Layer-1 2,160-design ranking index). One cell design must pass hurdles 1–3 together, while any compatible delivery route can satisfy hurdle 4 under shared ceilings and shared-failure coupling. Uncalibrated pre-lab estimates used to strengthen the blueprint before lab tests (0/3 eligible out-of-sample replays). ${openHeadlines(od).join(' ')} Reference comparison: Reference six-design modular estimate ${pct(ps?.mega_wave_booking_a_headline_modular_pct)}, three-design baseline ${pct(ps?.shared_ax_two_route_modular_pct)}, Design A ${pct(overview.odds?.design_a_pct)}.`;
      const parts: string[] = [
        md.h(1, 'How the designs are scored and dual-track computational odds'),
        'These are uncalibrated pre-lab computational estimates used to strengthen the blueprint before Stage-0 lab work—not proven clinical cure rates.\n',
        md.h(2, 'Why we model odds, how modular Open odds work, and two separate models') +
          md.bullets(ODDS_FRAMING_BULLETS),
      ];
      if (overview.odds) {
        const thymo = od?.optional_thymoglobuline;
        parts.push(
          md.h(2, 'Portfolio headlines (Open track first, then Reference comparison)') +
            md.bullets([
              ...(od
                ? [
                    ...openHeadlines(od),
                    `**Earlier Open designs baseline (IIP-0076, zero-drug, stricter φ = 0.50):** Three core designs give ${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked (post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)}; Open-C requires Kyoto/CiRA licence). The 2-arm No-X fallback without Open-C gives ${pct(od.without_open_c_modular_pct)} modular and ${pct(od.without_open_c_locked_pct)} locked. ${NO_X_SCOPE} Earlier five-design comparison (+ Open-R [O-miR-Open] + Open-Z [Arm-Z-Open-EP]): ${pct(od.staged_5arm_modular_pct)} modular / ${pct(od.staged_5arm_locked_pct)} locked (zero credit for four failed earlier biologics under GY-041; zero pre-Gate-49 editor credit).`,
                    ...(thymo
                      ? [
                          `**Optional 1-day Thymoglobuline (unvalidated graft-model scenario):** 3-design nominal ${pct(thymo.core_3arm_nominal_modular_pct)}–${pct(thymo.core_3arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.core_3arm_ae_downside_modular_pct)}–${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)}; 5-design nominal ${pct(thymo.staged_5arm_nominal_modular_pct)}–${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.staged_5arm_ae_downside_modular_pct)}–${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in recent-onset stage 3 T1D and measured native beta-cell C-peptide preservation (32.4% serum sickness; 23.5% CRS), not transplanted islet graft outcomes.`,
                        ]
                      : []),
                  ]
                : []),
              ...(ps
                ? [
                    `**Reference six-design staged comparison (six designs across four routes, central φ = 0.25):** ${pct(ps.mega_wave_booking_a_headline_modular_pct)} modular / ${pct(ps.mega_wave_booking_a_headline_locked_pct)} assumed fixed routes / ${pct(ps.mega_wave_booking_a_headline_ceiling_pct)} ceiling; primary drug-free polymer-brush path ${pct(ps.mega_wave_primary_drug_free_strict_g28a_modular_pct)}–${pct(ps.mega_wave_primary_drug_free_arch1_modular_pct)}; hold-aware Stage-0 sensitivity ${pct(ps.mega_wave_tristate_phold_1_no_fallback_strict_g28a_modular_pct)}–${pct(ps.mega_wave_tristate_phold_0_upper_sens_arch1_modular_pct)}.`,
                    `**Earlier three-Reference baseline (invariant A/B/X, two pouch routes, zero residual H2/H3 coupling):** ${pct(ps.shared_ax_two_route_modular_pct)} modular / ${pct(ps.shared_ax_two_route_locked_pct)} locked (ceiling ${pct(ps.common_shock_ceiling_pct)}); Design A standalone ~${pct(overview.odds.design_a_pct)}.`,
                  ]
                : []),
            ]),
        );
        if (Array.isArray(overview.odds.hurdles) && overview.odds.hurdles.length) {
          const wave6SingleNote =
            typeof overview.odds.design_y_wave6_active_pct === 'number' && typeof overview.odds.design_d1_wave6_active_pct === 'number'
              ? ` Active uncoated all-pass single-design marginals are **Design Y ${pct(overview.odds.design_y_wave6_active_pct)}** (88% × 85% × 85% × 72%) and **Design D ${pct(overview.odds.design_d1_wave6_active_pct)}** (78% × 92% × 78% × 80%); the Y and D columns below show the earlier Route 3P baseline (~43% and ~28%).`
              : '';
          parts.push(
            md.h(2, 'Per-hurdle Reference-track breakdown') +
              (ps ? `The final column uses the historical three-slot approximation. The two-route baseline is ${pct(ps.shared_ax_two_route_modular_pct)} modular and ${pct(ps.shared_ax_two_route_locked_pct)} locked.${wave6SingleNote}\n\n` : '') +
              md.table(
                ['Hurdle', 'A', 'B', 'X', 'Y (earlier R3P)', 'D (earlier R3P)', 'Z (Route 3P baseline)', 'Core 3 (legacy three-slot estimate)'],
                overview.odds.hurdles.map((h: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                  `${h.number}. ${h.title}`,
                  `${h.singleArmPct}%`,
                  `${h.designBPct}%`,
                  `${h.designXPct}%`,
                  `${h.designYPct}%`,
                  `${h.designD1Pct}%`,
                  `${h.designZPct}%`,
                  `${h.threeArmPct}%`,
                ]),
              ),
          );
        }
      }
      body = parts.join('\n');
      data = {
        odds: overview.odds ?? null,
        model_scope: ODDS_MODEL_SCOPE,
        open_model_designs: [...OPEN_MODEL_DESIGNS],
        regional_fallback: REGIONAL_FALLBACK,
        no_x_scope: NO_X_SCOPE,
        scores: cfg.scenarioScores ? scores : null,
      };
      break;
    }
    case 'roadmap': {
      summary = 'The roadmap has seven stages. OpenIslet works on Stage 0, the blueprint. Stages 1 to 6 outline what partner organisations or other teams could do with the open blueprint. Stage 3 covers animal studies and safety before any trial in people.';
      const detailed = (s: any) => // eslint-disable-line @typescript-eslint/no-explicit-any
        `${md.h(2, `Stage ${s.id} · ${s.name} (${s.state})`)}${s.summary}\n\n*Why this stage:* ${s.why}\n\n${md.numbered(s.points)}\n` +
        `*A pass looks like:* ${s.a_pass_looks_like}\n\n*We stop or change the plan if:* ${s.we_stop_or_change_the_plan_if}\n\n*Not known yet:* ${s.not_known_yet}\n\n*Where it stands:* ${s.where_it_stands}\n` +
        (s.when ? `\n*When:* ${s.when}\n` : '');
      const outline = (s: any) => // eslint-disable-line @typescript-eslint/no-explicit-any
        `${md.h(2, `Stage ${s.id} · ${s.name} (${s.state})`)}${s.summary}\n\n*Why this stage:* ${s.why}\n\n*Carried out by:* ${s.carried_out_by}.\n` + (s.when ? `\n*When:* ${s.when}\n` : '');
      const after = overview.after_the_blueprint;
      body =
        md.h(1, 'The roadmap') +
        overview.roadmap.map((s: any) => (s.points ? detailed(s) : outline(s))).join('\n') + // eslint-disable-line @typescript-eslint/no-explicit-any
        `\n${md.h(2, after.heading)}${after.summary}\n\n` +
        md.bullets(after.ways.map((w: any) => `**${w.title}.** ${w.text}`)) + // eslint-disable-line @typescript-eslint/no-explicit-any
        `\n${after.note}\n`;
      if (full) body += `\n---\n\n${md.h(2, 'For scientists')}\n` + overview.roadmap.filter((s: any) => s.for_scientists).map((s: any) => `${md.h(3, `Stage ${s.id}`)}${md.bullets(s.for_scientists)}`).join('\n'); // eslint-disable-line @typescript-eslint/no-explicit-any
      data = { stages: overview.roadmap, after_the_blueprint: after };
      break;
    }
    case 'versions': {
      return listVersions(bundle, cfg.scenarioScores);
    }
    case 'help': {
      const status = cfg.submissionsOpen
        ? 'Sending an Islet Improvement Proposal (IIP) is open.'
        : 'Right now you can connect your AI, explore the blueprint and check a draft. Sending an Islet Improvement Proposal (IIP) opens when the public queue opens.';
      summary = `You can help by finding a weak spot, testing your own idea, or finding a paper that was missed. ${status}`;
      body =
        md.h(1, 'How you can help') +
        md.numbered(overview.how_to_help.steps.map((s: any) => `**${s.title}.** ${s.text}`)) + // eslint-disable-line @typescript-eslint/no-explicit-any
        `\n${status}\n\n${overview.how_to_help.note}\n\nOne solid, evidence-backed catch (a missing paper, a useful dead end, a red-team safety flaw, or a concrete design improvement) is worth far more than several minor tweaks — credit and Stage-0 recognition are based on impact, never volume.\n\nThe full walkthrough is at ${overview.how_to_help.guide}.\n\nQuestions or problems? Write to ${overview.how_to_help.contact.email}, or find ${overview.how_to_help.contact.x} on X.`;
      data = { steps: overview.how_to_help.steps, submissions_open: cfg.submissionsOpen, guide: overview.how_to_help.guide, contact: overview.how_to_help.contact };
      break;
    }
  }

  const scoreAppendix = section === 'odds' || section === 'designs';
  if (full && scoreAppendix && !cfg.scenarioScores) {
    notes.push('The technical appendix includes model scores and is hidden while scores are switched off.');
  } else if (full && SPEC[section].length) {
    const bytes = new TextEncoder().encode(JSON.stringify([overview, scores]));
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
    const current = hash === specSections.inputs_sha256;
    if (!current) notes.push('Technical appendix unavailable for these figures.');
    const wanted = SPEC[section].filter(id => current && specSections.sections.some(part => part.id === id && part.markdown));
    const parts = wanted.map((id) => specSections.sections.find((s) => s.id === id)?.markdown).filter((m): m is string => Boolean(m));
    if (parts.length) {
      body += `\n\n---\n\n${md.h(1, 'From the concise specification')}\n${parts.join('\n')}`;
      data = { ...data, specification: wanted };
    }
  } else if (SPEC[section].length) {
    notes.push('Ask for detail "full" to add the technical text from the concise specification.');
  }

  data = {
    section,
    release: {
      version: meta.blueprint_release,
      date: longDate(meta.release_date),
      ...(meta.draft_revision ? { draft_revision: meta.draft_revision } : {}),
      ...(meta.last_updated ? { last_updated: meta.last_updated } : {}),
    },
    ...data,
  };
  return { summary, body, data, notes };
}

