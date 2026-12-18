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

const registry = [...OPEN_DESIGNS, ...CORE_REFERENCE_DESIGNS, ...STAGED_REFERENCE_DESIGNS];
const frontier = [...OPEN_DESIGNS.filter(id => id !== 'Open-M'), ...STAGED_OPEN_DESIGNS, 'Auto-GINS-Open'];
export const DESIGN_SCOPE = `The current registry has ${registry.length} design families (${registry.join(', ')}), including fallback Open-M and staged Reference designs Y, D and Z. Stage 0 tracks ${PUBLISHED_DESIGNS.length} options by adding ${STAGED_OPEN_DESIGNS.join(' and ')}. The separate Open80 Class-0 comparison covers ${frontier.length} options (${frontier.join(', ')}).`;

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
  'open-m': 'Open-M',
  'open m': 'Open-M',
  openm: 'Open-M',
  'open-match': 'Open-M',
  'open match': 'Open-M',
  openmatch: 'Open-M',
  'o-haplo': 'Open-M',
  ohaplo: 'Open-M',
  'open-c': 'Open-C',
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
  'o-mir-open': 'O-miR-Open',
  'o mir open': 'O-miR-Open',
  omiropen: 'O-miR-Open',
  'o-mir': 'O-miR-Open',
  'o mir': 'O-miR-Open',
  omir: 'O-miR-Open',
  'open-mir': 'O-miR-Open',
  'open mir': 'O-miR-Open',
  openmir: 'O-miR-Open',
  'arm-z-open-ep': 'Arm-Z-Open-EP',
  'arm z open ep': 'Arm-Z-Open-EP',
  armzopenep: 'Arm-Z-Open-EP',
  'arm-z-open': 'Arm-Z-Open-EP',
  'arm z open': 'Arm-Z-Open-EP',
  armzopen: 'Arm-Z-Open-EP',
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

/** Normalises canonical IDs and backward-compatible legacy aliases (D-Open, O-Haplo, X-Open, O-Null, D1, Arm Z-EnSC, Design A..Z). */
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

type OpenPortfolio = {
  open80?: Record<string, unknown>;
  open80_assumptions?: { baseline?: Record<string, unknown>; research?: Record<string, unknown>; frozen_c3?: Record<string, unknown> };
  track2_v2?: Record<string, unknown>;
  headline_modular_pct?: unknown;
  headline_locked_pct?: unknown;
  without_open_c_modular_pct?: unknown;
  staged_5arm_modular_pct?: unknown;
};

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
    `Six-design zero-drug Open model comparison (IIP-0085, untested on paper). Six arms give ${pct(f?.open80Class0SixArmCentralModularPct)} modular and ${pct(f?.open80Class0SixArmCentralLockedPct)} locked at central shared-failure coupling (φ = 0.25) (flexible vs fixed routes). Under stricter coupling (φ = 0.50), the estimate is ${pct(f?.open80Class0SixArmStrictModularPct)} modular and ${pct(f?.open80Class0SixArmIndepSixHomeLockPct)} independent fixed-home locked. Excluding the held stomach-cell option (Auto-GINS-Open) gives ${pct(f?.open80Class0FiveArmGinsWithheldCentralModularPct)} central and ${pct(f?.open80Class0FiveArmGinsWithheldModularPct)} stricter. These conditional model estimates assume lab and patent checks pass and cannot predict a person's chance of a cure.`,
    'The zero-drug six-design model excludes induction, peri-transplant and chronic immunosuppression, graft-directed drugs and exogenous non-insulin biologics or enzymes. It retains background insulin and assumes an uncalibrated 90-day automated insulin delivery (AID) pump taper. The zero incremental model credit stress retains pump support.',
    `Shared c1/c2/c3 ceilings change from ${caps(old, 3)} to ${caps(next, 6)}. Both c4 ceilings stay frozen at ${finiteLabel(next?.c4_u_base, 3)}/${finiteLabel(next?.c4_u_nonO2, 3)}. With c3 frozen at ${finiteLabel(frozen?.c3_u, 3)}, the stricter check gives ${pct(frozen?.modular_pct)} modular and ${pct(frozen?.six_home_lock_pct)} locked.`,
    `Under stricter coupling, flexible routing with whole-mask pairwise assumptions gives ${pct(f?.open80Class0SixArmFlexWmPwPct)}. The fixed-home feasible counterexample gives ${pct(f?.open80Class0SixArmSixHomePwCounterexamplePct)}. No lab evidence or clinical prediction follows.`,
    `Earlier Open baseline (IIP-0076) three-arm core at φ = 0.50 gives ${pct(od.headline_modular_pct)} modular and ${pct(od.headline_locked_pct)} locked. The two-arm modular estimate without Open-C is ${pct(od.without_open_c_modular_pct)}. ${NO_X_SCOPE} The prior staged five-arm modular estimate is ${pct(od.staged_5arm_modular_pct)}. At φ = 0.25 the five-arm modular estimate is ${pct(t2?.track2V2Staged5ArmZeroDrugPhi025ModularPct)} and the three-arm modular estimate is ${pct(t2?.track2V2EarnedCore3ArmZeroDrugPhi025ModularPct)}.`,
  ];
}

export async function blueprintOverview(
  bundle: Bundle,
  cfg: Config,
  opts: { section?: Section; detail?: 'plain' | 'full'; design?: PublishedDesignId | string },
): Promise<Answer> {
  const resolvedDesign = opts.design === undefined ? undefined : resolvePublishedDesign(opts.design);
  if (opts.design !== undefined && !PUBLISHED_DESIGNS.includes(resolvedDesign as PublishedDesignId)) {
    return problem(`Unknown design "${String(opts.design)}".`, [
      `Published open designs: ${OPEN_DESIGNS.join(', ')} (plus Track 2 v2 staged follow-ons ${STAGED_OPEN_DESIGNS.join(', ')}; aliases O-miR, Open-Z, D-Open, D-Open-v2, O-Haplo, X-Open, X-Open-v2, O-Null and O-Null-v2 also resolve).`,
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
      const legacy = Array.isArray(d.legacy_aliases) && d.legacy_aliases.length ? d.legacy_aliases[0] : null;
      const hurdlesText = d.hurdles
        ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%, Track 2 v2 zero-drug baseline on ${d.hurdles.route})`
        : null;
      const distinctSentence = d.distinct_from
        ? ` ${d.id} is distinct from ${d.distinct_from}.`
        : '';
      const summary = isOpenStaged
        ? `${d.id} (${d.subtitle.toLowerCase()}) is a segregated Track 2 v2 open staged follow-on design aiming to be patent-free (unmeasured Stage-0 proposal, not scored on the 2,160-design grid; included in the staged open scenarios).${legacy ? ` Short label: ${legacy}.` : ''}${distinctSentence}`
        : `${d.id} (${d.subtitle.toLowerCase()}) is an open design aiming to be patent-free (${d.role.toLowerCase()}; unmeasured Stage-0 proposal, not scored on the 2,160-design grid).${legacy ? ` Listed as ${legacy} in the IIP-0069 dossier.` : ''}${distinctSentence}`;
      const specBullets = [
        `**Cell source / strategy:** ${d.subtitle}`,
        `**Delivery route:** ${d.delivery}`,
        `**Switch site:** ${d.switch_site}`,
        `**Safety switch:** ${d.safety_switch}`,
        ...(hurdlesText ? [`**Single-design four-hurdle estimate (modelled, unmeasured):** ${hurdlesText}`] : []),
      ];
      const parts: string[] = [
        md.h(1, `${d.id} — ${d.subtitle}`),
        `*Family:* Open design (${isOpenStaged ? 'Track 2 v2 staged follow-on, segregated from the 3-arm core' : 'aiming to be patent-free'}) · *Role:* ${d.role} · *Status:* Unmeasured Stage-0 proposal (not scored on the 2,160-design grid)` +
          (legacy ? ` · *${isOpenStaged ? 'Short label' : 'IIP-0069 working label'}:* \`${legacy}\`` : '') +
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
          `**Track 2 v2 Tier-1 3-arm core · strictly zero-drug (Open-S + Open-N + Open-C; stricter φ = 0.50):** (${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked${typeof od.headline_gate28a_modular_pct === 'number' ? `; post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)} modular / ${pct(od.headline_gate28a_locked_pct)} locked` : ''}; Open-C requires executed Kyoto/CiRA licence under Gate 46; zero pre-Gate-49 editor credit; zero credit for failed Wave-2 biologics under GY-041)`,
          `**2-arm No-X (Open-S and Open-N, zero-drug, φ = 0.50)** gives ${pct(withoutOpenCMod)} modular and ${pct(withoutOpenCLock)} locked. ${NO_X_SCOPE}`,
          `**Tier-2 conditional 5-arm staged follow-on (+ O-miR-Open + Arm-Z-Open-EP, zero-drug, segregated, φ = 0.50):** ${pct(staged5Mod)} modular / ${pct(staged5Lock)} locked${typeof od.staged_5arm_gate28a_modular_pct === 'number' ? ` (shared-gate Gate 28-A ${pct(od.staged_5arm_gate28a_modular_pct)} modular / ${pct(od.staged_5arm_gate28a_locked_pct)} locked)` : ''}`,
          ...(thymo
            ? [
                `**Optional 1-day 0.5 mg/kg Thymoglobuline (unvalidated conditional graft-model scenario):** 3-arm core nominal ${pct(thymo.core_3arm_nominal_modular_pct)} / ${pct(thymo.core_3arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.core_3arm_ae_downside_modular_pct)} / ${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)}; 5-arm staged nominal ${pct(thymo.staged_5arm_nominal_modular_pct)} / ${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.staged_5arm_ae_downside_modular_pct)} / ${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in ages 5–25 with recent-onset stage 3 T1D measuring native beta-cell C-peptide preservation (32.4% [11/34] serum sickness; 23.5% [8/34] cytokine-release syndrome), not transplanted islet graft outcomes.`,
              ]
            : []),
        ];
        parts.push(md.h(2, 'Open-designs portfolio estimate (Track 2 v2, computational, pre-lab)') + md.bullets(openBullets));
      }
      parts.push(md.h(2, 'Sources') + md.bullets(formatSources(d.sources)));
      return {
        summary,
        body: parts.join('\n'),
        data: {
          design: d.id,
          name: d.name,
          subtitle: d.subtitle,
          family: 'open',
          tier: isOpenStaged ? 'open_staged' : 'open',
          role: d.role,
          status: d.status,
          scored_on_grid: false,
          legacy_aliases: d.legacy_aliases ?? [],
          distinct_from: d.distinct_from ?? null,
          record: d,
          open_track_odds: overview.odds?.open_designs ?? null,
          no_x_scope: NO_X_SCOPE,
          sources: d.sources ?? null,
        },
        notes: [
          'Nothing in the open designs has been tested in the lab yet. Patent dates are preliminary estimates awaiting written patent-attorney review under Gate 46.',
          ...(!full ? ['Ask for detail "full" to add the edit-by-edit DNA cassette notes, open-track component swaps, and portfolio breakdown, or use find_repo_sources(iip="IIP-0076") to read the full technical dossier.'] : []),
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
      const cegStudiesCount = typeof c.cegStudies === 'number' ? c.cegStudies : c.ceg_studies;
      const cegOutcomesCount = typeof c.cegOutcomes === 'number' ? c.cegOutcomes : c.ceg_outcomes;
      summary = `${overview.in_one_sentence} The Layer-1 scoring set rests on ${c.studies.toLocaleString('en-GB')} study records and ${c.findings.toLocaleString('en-GB')} findings${typeof cegStudiesCount === 'number' && typeof cegOutcomesCount === 'number' ? `, backed by ${cegStudiesCount.toLocaleString('en-GB')} typed evidence records and ${cegOutcomesCount.toLocaleString('en-GB')} structured outcomes in the core Context–Evidence Graph` : ''}. ${DESIGN_SCOPE} It leads with four open designs aiming to be patent-free (${OPEN_DESIGNS.join(', ')}) plus two Track 2 v2 staged follow-ons (${STAGED_OPEN_DESIGNS.join(', ')}) and compares six reference designs: three core scored designs (A, B and X) and three staged research concepts (Y, D and Z / Arm Z-EnSC).`;
      const openBullets = openRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const alias = d.legacy_aliases?.[0] ? `; IIP-0069 working label \`${d.legacy_aliases[0]}\`` : '';
        const distinct = d.distinct_from ? `; distinct from ${d.distinct_from}` : '';
        return `**${d.id}** — ${d.subtitle} (${d.role}${alias}${distinct}). ${d.summary} ${d.how_it_works}`;
      });
      const stagedOpenBullets = stagedOpenRecords.map((d: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const alias = d.legacy_aliases?.[0] ? `; short label \`${d.legacy_aliases[0]}\`` : '';
        const distinct = d.distinct_from ? `; distinct from ${d.distinct_from}` : '';
        return `**${d.id}** — ${d.subtitle} *(Track 2 v2 staged follow-on${alias}${distinct})*: ${d.summary} ${d.how_it_works}`;
      });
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
              .map(([code, arm]: [string, any]) => `${code} about ${arm?.combined_pct ?? '?'}%`) // eslint-disable-line @typescript-eslint/no-explicit-any
              .join(' · ');
            return `**Open designs (Track 2 v2 Earned-Only, IIP-0073–IIP-0076 / WS7 v2.14.0, strictly zero-drug, φ = 0.50):** Tier-1 3-arm core (Open-S + Open-N + Open-C) (${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked${typeof od.headline_gate28a_modular_pct === 'number' ? `; post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)}` : ''}). The 2-arm No-X fallback (Open-S and Open-N) gives ${pct(withoutOpenCMod)} modular and ${pct(withoutOpenCLock)} locked. ${NO_X_SCOPE} Tier-2 conditional 5-arm staged follow-on (+ O-miR-Open + Arm-Z-Open-EP): ${pct(staged5Mod)} modular / ${pct(staged5Lock)} locked. Modeled single open arms: ${activeSingleArms} (Open-M is an optional regional donor-bank fallback excluded from Track 2 v2 headlines).${thymo ? ` Optional 1-day Thymoglobuline nominal figures (3-arm ${pct(thymo.core_3arm_nominal_modular_pct)}–${pct(thymo.core_3arm_gate28a_nominal_modular_pct)}, 5-arm ${pct(thymo.staged_5arm_nominal_modular_pct)}–${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)}) and paired AE downside (${pct(thymo.core_3arm_ae_downside_modular_pct)}–${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)} and ${pct(thymo.staged_5arm_ae_downside_modular_pct)}–${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}) are unvalidated conditional graft-model scenarios, not clinical outcomes. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in ages 5–25 with recent-onset stage 3 T1D and measured native beta-cell C-peptide preservation (32.4% [11/34] serum sickness; 23.5% [8/34] cytokine-release syndrome), not transplanted islet graft outcomes.` : ''}`;
          })()
        : null;
      body =
        md.h(1, 'Islet-1') +
        `\n${overview.in_one_sentence}\n\n**${overview.goal.text}**\n\n` +
        md.h(2, 'The five tests a design must pass') +
        md.numbered(overview.tests.map((t: any) => `**${t.short}.** ${t.question}`)) + // eslint-disable-line @typescript-eslint/no-explicit-any
        '\n' +
        md.h(2, 'Open designs (shown first; aiming to be patent-free)') +
        'Source: https://openislet.org/blueprint · `docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md` (IIP-0069) · `data/extracted/ws7_open80_receipt.json` (Track 2 v2, IIP-0073–IIP-0076) · `docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md` (Gates 46–50).\n\n' +
        md.bullets(openBullets) +
        (stagedOpenBullets.length ? '\n**Open-track staged follow-ons (segregated from the 3-arm core; evaluated in the 5-arm staged open odds):**\n' + md.bullets(stagedOpenBullets) : '') +
        '\n' +
        md.h(2, 'Reference designs (may include patented parts)') +
        'Source: https://openislet.org/blueprint/reference · `ISLET-1-BLUEPRINT.md`.\n\n' +
        '**Core reference designs (scored on the 2,160-combination grid):**\n' +
        md.bullets(coreRefBullets) +
        (stagedRefBullets.length ? '\n**Staged research concepts (unmeasured; not on the 2,160-combination grid; evaluated in six-design odds):**\n' + md.bullets(stagedRefBullets) : '') +
        (overview.odds
          ? '\n' +
            md.h(2, 'Four-hurdle computational odds (not clinical cure rates)') +
            md.bullets([
              ...(openOddsBullet ? [...openHeadlines(overview.odds.open_designs), openOddsBullet] : []),
              `**Design A:** about ${pct(overview.odds.design_a_pct)} · **Design B:** about ${asPercent(overview.odds.design_b_pct)} · **Design X:** about ${asPercent(overview.odds.design_x_pct)} · ${typeof overview.odds.design_z_pct === 'number' ? `${typeof overview.odds.design_y_wave6_active_pct === 'number' && typeof overview.odds.design_d1_wave6_active_pct === 'number' ? `**Staged Design Y / D (active Wave-6 central uncoated single-arm):** ${pct(overview.odds.design_y_wave6_active_pct)} / ${pct(overview.odds.design_d1_wave6_active_pct)} (legacy W_U3 Route 3P baseline: ~${asPercent(overview.odds.design_y_pct)} / ~${asPercent(overview.odds.design_d1_pct)}; Design Z Route 3P baseline: ~${asPercent(overview.odds.design_z_pct)}) · ` : `**Staged Design Y / D / Z (legacy W_U3 / Route 3P baseline):** about ${asPercent(overview.odds.design_y_pct)} / ${asPercent(overview.odds.design_d1_pct)} / ${asPercent(overview.odds.design_z_pct)} · `}` : ''}${overview.odds.portfolio_scenarios?.mega_wave_booking_a_headline_modular_pct ? `**Mega-Wave Booking A staged six-arm stack (IIP-0069–IIP-0072 / DEC-151–DEC-154 / GATE-46 / GY-038–GY-040: ΔK = -1 retiring INS-L82I & pirfenidone Gate 40, passive ≤ 3.5 µm linear zwitterionic brush Track-1 primary anti-FBR Stage-0 hypothesis, Gate 41 in Track-1 cold-storage fallback, strict Gate 42 uncoated-only, Design A frozen):** headline held flat at about ${finiteLabel(overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_modular_pct, 0, '%')} (${pct(overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_modular_pct)} modular / ${asPercent(overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_locked_pct)} locked / ${asPercent(overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_ceiling_pct)} ceiling, +0.00 pp pre-lab); primary drug-free track ${asPercent(overview.odds.portfolio_scenarios.mega_wave_primary_drug_free_strict_g28a_modular_pct)}–${asPercent(overview.odds.portfolio_scenarios.mega_wave_primary_drug_free_arch1_modular_pct)} (D H2 = 0.92 held fixed; uncalibrated conditional D H2 = 0.93 sensitivity ${asPercent(overview.odds.portfolio_scenarios.mega_wave_uncalibrated_cond_d_h2_093_strict_g28a_modular_pct)}–${asPercent(overview.odds.portfolio_scenarios.mega_wave_uncalibrated_cond_d_h2_093_arch1_modular_pct)}); tri-state HOLD-aware 2,304-state EV ${asPercent(overview.odds.portfolio_scenarios.mega_wave_tristate_phold_1_no_fallback_strict_g28a_modular_pct)}–${asPercent(overview.odds.portfolio_scenarios.mega_wave_tristate_phold_0_upper_sens_arch1_modular_pct)}; regulated Gate 28-A 88% -> 90% ${asPercent(overview.odds.portfolio_scenarios.mega_wave_live_gate28a_regulated_90_only_modular_pct)} · ` : ''}${overview.odds.portfolio_scenarios?.wave7_six_arm_central_modular_pct ? `**Wave-7 exposure-specific staged six-arm stack (IIP-0062–IIP-0065 / Gates 40–43 / GY-037: Wave-6 + optional strictly non-Design-A local pirfenidone & deucravacitinib coatings on Y/R3P & B/R2 + 100% drug-free GY-032 Channel-c screen, exact 2^24, H1 88% locked, Design A frozen):** about ${finiteLabel(overview.odds.portfolio_scenarios.wave7_six_arm_central_modular_pct, 0, '%')} (modular; ${asPercent(overview.odds.portfolio_scenarios.wave7_six_arm_central_modular_pct)} exact, band ${asPercent(overview.odds.portfolio_scenarios.wave7_six_arm_ceil_lift_low_pct)}–${asPercent(overview.odds.portfolio_scenarios.wave7_six_arm_ceil_lift_high_pct)}), or about ${finiteLabel(overview.odds.portfolio_scenarios.wave7_six_arm_central_locked_pct, 0, '%')} (${asPercent(overview.odds.portfolio_scenarios.wave7_six_arm_central_locked_pct)} exact) locked (ceiling ${asPercent(overview.odds.portfolio_scenarios.wave7_six_arm_central_ceiling_pct)}; 192-state pre-wet-lab average ${asPercent(overview.odds.portfolio_scenarios.wave7_scenario_avg_192_central_modular_pct)} modular; +0.00 pp live wet-lab credit) · ` : ''}${overview.odds.portfolio_scenarios?.wave6_six_arm_central_modular_pct ? `**Wave-6 staged six-arm baseline (100% zero-drug: A/B/X/Y/D + Arm Z-EnSC across 4 routes + SafeCell-2.0/mini-FH + Route 4 omentum + Foundry v2.0 + Islet-SORT v2.0, exact 2^24, H1 88% locked, Design A frozen):** about ${finiteLabel(overview.odds.portfolio_scenarios.wave6_six_arm_central_modular_pct, 0, '%')} (modular; ${asPercent(overview.odds.portfolio_scenarios.wave6_six_arm_central_modular_pct)} exact), or about ${finiteLabel(overview.odds.portfolio_scenarios.wave6_six_arm_central_locked_pct, 0, '%')} (${asPercent(overview.odds.portfolio_scenarios.wave6_six_arm_central_locked_pct)} exact) locked (ceiling ${asPercent(overview.odds.portfolio_scenarios.wave6_six_arm_central_ceiling_pct)}; 5-arm central ${asPercent(overview.odds.portfolio_scenarios.wave6_five_arm_central_modular_pct)} modular; 24-state pre-wet-lab average ${asPercent(overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_modular_pct)} modular [${asPercent(overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_lp_low_pct)}–${asPercent(overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_lp_high_pct)}]; +0.00 pp live wet-lab credit) · ` : ''}${overview.odds.portfolio_scenarios?.wave5_zero_drug_modular_pct ? `**Wave-5 staged five-arm baseline (2^20 φ = 0.25):** about ${finiteLabel(overview.odds.portfolio_scenarios.wave5_zero_drug_modular_pct, 0, '%')} (modular; ${asPercent(overview.odds.portfolio_scenarios.wave5_zero_drug_modular_pct)} exact), or about ${finiteLabel(overview.odds.portfolio_scenarios.wave5_zero_drug_locked_pct, 0, '%')} (${asPercent(overview.odds.portfolio_scenarios.wave5_zero_drug_locked_pct)} exact) locked (ceiling ${asPercent(overview.odds.portfolio_scenarios.wave5_zero_drug_ceiling_pct)}; up to about ${finiteLabel(overview.odds.portfolio_scenarios.wave5_with_reset_modular_pct, 0, '%')} / ${asPercent(overview.odds.portfolio_scenarios.wave5_with_reset_modular_pct)} modular and ${asPercent(overview.odds.portfolio_scenarios.wave5_with_reset_locked_pct)} locked with optional Track-B 0.5 mg/kg ATG reset while Design A stays drug-free) · ` : ''}${overview.odds.portfolio_scenarios?.five_arm_staged_modular_pct ? `**Five-design baseline without Wave-5/6 biologics (three pouch routes, 2^20 W_U3 zero-H3-lift, p1 = 0.62):** about ${finiteLabel(overview.odds.portfolio_scenarios.five_arm_staged_modular_pct, 0, '%')} (modular; ${asPercent(overview.odds.portfolio_scenarios.five_arm_staged_modular_pct)} exact, registered routes), or about ${finiteLabel(overview.odds.portfolio_scenarios.five_arm_staged_locked_pct, 0, '%')} (${asPercent(overview.odds.portfolio_scenarios.five_arm_staged_locked_pct)} exact) locked (ceiling ${asPercent(overview.odds.portfolio_scenarios.five_arm_staged_ceiling_pct)}; nested upside ${asPercent(overview.odds.portfolio_scenarios.five_arm_nested_modular_pct)} modular) · ` : ''}**Three designs side by side (two pouch routes):** ${overview.odds.portfolio_scenarios ? `about ${finiteLabel(overview.odds.portfolio_scenarios.shared_ax_two_route_modular_pct, 0, '%')} (modular; ${pct(overview.odds.portfolio_scenarios.shared_ax_two_route_modular_pct)} exact, pairing the winning cell line with the winning pouch once Stage-0 compatibility checks pass), or about ${finiteLabel(overview.odds.portfolio_scenarios.shared_ax_two_route_locked_pct, 0, '%')} (${asPercent(overview.odds.portfolio_scenarios.shared_ax_two_route_locked_pct)} exact) locked to one fixed blueprint (common-shock ceiling ${asPercent(overview.odds.portfolio_scenarios.common_shock_ceiling_pct)}; legacy three-slot figure: about ${asPercent(overview.odds.three_designs_pct)} / ${asPercent(overview.odds.portfolio_scenarios.legacy_three_slot_locked_pct)} locked)` : `about ${asPercent(overview.odds.three_designs_pct)}`} (portfolio assessment updated ${longDate(overview.odds.last_updated)}, up from about ${asPercent(overview.odds.launch_baseline.three_designs_pct)} across three designs and about ${asPercent(overview.odds.launch_baseline.single_design_pct)} for one design alone at launch; conditional computational judgements assuming lab safety and function checks pass).`,
            ])
          : '') +
        '\nPass design="Open-S", "Open-N", "Open-C", "Open-M", "O-miR-Open", "Arm-Z-Open-EP", "A", "B", "X", "Y", "D" or "Z" to read any one design directly (aliases Open S/N/C/M, O-miR, Open-Z, Arm-Z-Open, Open-Self/Match/HLA-C/Null, D-Open, D-Open-v2, O-Haplo, X-Open, X-Open-v2, O-Null, O-Null-v2, D1 and Arm Z-EnSC also resolve).\n' +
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
        parts.push(md.h(2, 'Open designs (shown first; aiming to be patent-free)'));
        parts.push(
          'Source: https://openislet.org/blueprint · `docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md` (IIP-0069) · `data/extracted/ws7_open80_receipt.json` (Track 2 v2, IIP-0073–IIP-0076) · `docs/GATE-46-FTO-OPEN-TRACK-CLEARANCE-PROTOCOL.md` (Gates 46–50). Unmeasured Stage-0 proposals (not scored on the 2,160-design grid). Open-S (`D-Open-v2` / IIP-0069 `D-Open`) is distinct from reference Design D, and Open-C (`X-Open-v2` / IIP-0069 `X-Open`) is distinct from reference Design X.\n',
        );
        parts.push(
          md.table(
            ['Open design', 'Plain-English subtitle', 'Role', 'Working label', 'Delivery & switch', 'Modelled single-arm odds'],
            openRecords.map((d: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
              `**${d.id}**`,
              d.subtitle,
              d.role,
              d.legacy_aliases?.[0] ?? '–',
              `${d.delivery}; ${d.safety_switch}`,
              d.hurdles ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%)` : 'Regional fallback (excluded)',
            ]),
          ),
        );
        for (const d of openRecords) {
          parts.push(`- **${d.id}** (${d.subtitle}): ${d.summary} ${d.how_it_works} *Status:* ${d.main_risk}`);
        }
        if (stagedOpenRecords.length) {
          parts.push('\n' + md.h(3, 'Open designs — segregated Track 2 v2 staged follow-ons'));
          parts.push(
            md.table(
              ['Follow-on design', 'Short label', 'Role', 'Delivery & switch', 'Modelled single-arm odds'],
              stagedOpenRecords.map((d: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                `**${d.id}**`,
                d.legacy_aliases?.[0] ?? '–',
                d.role,
                `${d.delivery}; ${d.safety_switch}`,
                d.hurdles ? `about ${d.hurdles.combined_pct}% (${d.hurdles.h1_pct}% × ${d.hurdles.h2_pct}% × ${d.hurdles.h3_pct}% × ${d.hurdles.h4_pct}%)` : 'Unscored',
              ]),
            ),
          );
          for (const d of stagedOpenRecords) {
            parts.push(`- **${d.id}** (${d.subtitle}): ${d.summary} ${d.how_it_works} *Status:* ${d.main_risk}`);
          }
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
          designs: overview.designs,
        };
      }
      body = parts.join('\n');
      break;
    }
    case 'edits': {
      summary = 'Edit-by-edit architecture across Open designs (zero-core-CpG OSH-1/OSH-2 safe harbors, 100% human OpenSwitch-2, CRISPR-free OpenFokI-Het-v1) and Reference designs (B2M, CIITA, CXCL10, AAVS1, HLA-A/B, TYK2, INS, CLYBL, TBP, CDK1). None of the edits has been qualified in a lab yet.';
      const parts: string[] = [
        md.h(1, 'The edits, one by one'),
        md.h(2, 'Open-track safe harbors, switches and editor (Track 2 v2)'),
        md.bullets(
          [...openRecords, ...stagedOpenRecords].map((d: any) => `**${d.id}** (${d.subtitle}): ${d.switch_site} · ${d.safety_switch}. ${d.how_it_works}`), // eslint-disable-line @typescript-eslint/no-explicit-any
        ),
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
      summary = `Dual-track four-hurdle computational odds. These are conditional pre-lab judgements. Reference six-design modular estimate ${pct(ps?.mega_wave_booking_a_headline_modular_pct)}, three-design baseline ${pct(ps?.shared_ax_two_route_modular_pct)}, Design A ${pct(overview.odds?.design_a_pct)}. ${openHeadlines(od).join(' ')}`;
      const parts: string[] = [
        md.h(1, 'How the designs are scored and dual-track computational odds'),
        'These are conditional computational judgements assuming each design passes its Stage-0 lab and safety checks; they are not clinical cure rates.\n',
      ];
      if (overview.odds) {
        const thymo = od?.optional_thymoglobuline;
        parts.push(
          md.h(2, 'Portfolio headlines (Reference track & Open track)') +
            md.bullets([
              ...(od
                ? [
                    ...openHeadlines(od),
                    `**Earlier Open designs baseline (IIP-0076, zero-drug, stricter φ = 0.50):** Three-design core ${pct(od.headline_modular_pct)} modular / ${pct(od.headline_locked_pct)} locked (post-Gate 28-A ${pct(od.headline_gate28a_modular_pct)}; X-Open-v2 requires Kyoto/CiRA licence). The 2-arm No-X fallback gives ${pct(od.without_open_c_modular_pct)} modular and ${pct(od.without_open_c_locked_pct)} locked. ${NO_X_SCOPE} Five-design follow-ons (+ O-miR-Open + Arm-Z-Open-EP): ${pct(od.staged_5arm_modular_pct)} modular / ${pct(od.staged_5arm_locked_pct)} locked (zero credit for four failed earlier biologics under GY-041; zero pre-Gate-49 editor credit).`,
                    ...(thymo
                      ? [
                          `**Optional 1-day Thymoglobuline (unvalidated graft-model scenario):** 3-arm nominal ${pct(thymo.core_3arm_nominal_modular_pct)}–${pct(thymo.core_3arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.core_3arm_ae_downside_modular_pct)}–${pct(thymo.core_3arm_gate28a_ae_downside_modular_pct)}; 5-arm nominal ${pct(thymo.staged_5arm_nominal_modular_pct)}–${pct(thymo.staged_5arm_gate28a_nominal_modular_pct)} vs AE downside ${pct(thymo.staged_5arm_ae_downside_modular_pct)}–${pct(thymo.staged_5arm_gate28a_ae_downside_modular_pct)}. Separately, the cited MELD-ATG clinical trial (PMID ${thymo.meld_atg_pmid}) studied Sanofi Thymoglobuline in recent-onset stage 3 T1D and measured native beta-cell C-peptide preservation (32.4% serum sickness; 23.5% CRS), not transplanted islet graft outcomes.`,
                        ]
                      : []),
                  ]
                : []),
              ...(ps
                ? [
                    `**Reference Track (Mega-Wave Booking A, 2^24 six-arm):** ${pct(ps.mega_wave_booking_a_headline_modular_pct)} modular / ${pct(ps.mega_wave_booking_a_headline_locked_pct)} locked / ${pct(ps.mega_wave_booking_a_headline_ceiling_pct)} ceiling; drug-free primary linear polymer-brush path ${pct(ps.mega_wave_primary_drug_free_strict_g28a_modular_pct)}–${pct(ps.mega_wave_primary_drug_free_arch1_modular_pct)}; tri-state HOLD-aware Stage-0 EV ${pct(ps.mega_wave_tristate_phold_1_no_fallback_strict_g28a_modular_pct)}–${pct(ps.mega_wave_tristate_phold_0_upper_sens_arch1_modular_pct)}.`,
                    `**Core 3-design baseline (invariant, 2^12):** ${pct(ps.shared_ax_two_route_modular_pct)} modular / ${pct(ps.shared_ax_two_route_locked_pct)} locked (ceiling ${pct(ps.common_shock_ceiling_pct)}); Design A standalone ~${pct(overview.odds.design_a_pct)}.`,
                  ]
                : []),
            ]),
        );
        if (Array.isArray(overview.odds.hurdles) && overview.odds.hurdles.length) {
          const wave6SingleNote =
            typeof overview.odds.design_y_wave6_active_pct === 'number' && typeof overview.odds.design_d1_wave6_active_pct === 'number'
              ? ` Active Wave-6 central uncoated all-pass single-arm marginals (post-Foundry v2.0 / Route 4) are **Design Y ${pct(overview.odds.design_y_wave6_active_pct)}** (88% × 85% × 85% × 72%) and **Design D ${pct(overview.odds.design_d1_wave6_active_pct)}** (78% × 92% × 78% × 80%); the Y and D columns below show the legacy W_U3 Route 3P baseline (~43% and ~28%).`
              : '';
          parts.push(
            md.h(2, 'Per-hurdle Reference-track breakdown') +
              (ps ? `The final column uses the historical three-slot approximation. The two-route baseline is ${pct(ps.shared_ax_two_route_modular_pct)} modular and ${pct(ps.shared_ax_two_route_locked_pct)} locked.${wave6SingleNote}\n\n` : '') +
              md.table(
                ['Hurdle', 'A', 'B', 'X', 'Y (legacy W_U3 R3P)', 'D (legacy W_U3 R3P)', 'Z (Route 3P baseline)', 'Core 3 (legacy three-slot estimate)'],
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
      data = { odds: overview.odds ?? null, no_x_scope: NO_X_SCOPE, scores: cfg.scenarioScores ? scores : null };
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

