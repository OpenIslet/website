// The five layers: the Context–Evidence Graph plus DNA, proteins, tissue and patient. Each is an atlas of results.
import { type Answer, type Config, md, problem } from './answer';
import type { Bundle } from './bundle';
import { clip, descriptiveSupplement, tidy } from './text';

export const LAYERS = ['evidence', 'dna', 'proteins', 'tissue', 'patient'] as const;
export type Layer = (typeof LAYERS)[number];

const INTRO: Record<Layer, { name: string; plain: (c: Record<string, number | null>, graphHash?: string) => string }> = {
  evidence: {
    name: 'The evidence layer (layer 1 of 5)',
    plain: (c, graphHash) =>
      `Maps ${typeof c.cegStudies === 'number' ? c.cegStudies.toLocaleString('en-GB') : 'unavailable'} typed evidence records (${typeof c.cegEmpiricalStudies === 'number' ? `${c.cegEmpiricalStudies.toLocaleString('en-GB')} primary empirical studies plus ${(c.cegNonEmpiricalStudies ?? 0).toLocaleString('en-GB')} non-empirical or duplicate records across six classes; ` : ''}${typeof c.cegArms === 'number' ? c.cegArms.toLocaleString('en-GB') : 'unavailable'} experimental and control groups, ${typeof c.cegOutcomes === 'number' ? c.cegOutcomes.toLocaleString('en-GB') : 'unavailable'} structured outcomes and ${typeof c.cegLinks === 'number' ? c.cegLinks.toLocaleString('en-GB') : 'unavailable'} blueprint links in the core Type 1 Diabetes Context–Evidence Graph${descriptiveSupplement(graphHash)}).${typeof c.cegRecords === 'number' && typeof c.cegEndpoints === 'number' ? ` The expanded graph covers ${c.cegRecords.toLocaleString('en-GB')} study and report records and ${c.cegEndpoints.toLocaleString('en-GB')} outcome records. Use search_literature for descriptive findings, restrictions and citations.` : ''} The ${typeof c.studies === 'number' ? c.studies.toLocaleString('en-GB') : 'unavailable'}-study scoring baseline remains unchanged.`,
  },
  dna: {
    name: 'The DNA layer (layer 2 of 5)',
    plain: (c) =>
      `Holds ${c.constructs ?? 'unavailable'} genomic reference constructs, their sequence, strand-specific transcribed-interval ORF, translation, two-strand splice-motif, part-resolved 6-PWM motif annotation (across 2A-free comparators and the 145-bp AAV2 ITR, strictly descriptive rather than an initiation pass gate), cellular and extracellular biomaterial Swiss-Prot-subtracted peptide-census and repeat checks, and pre-registered Stage-0 donor comparators (including the Wave-6 SafeCell-2.0 / mini-FH / lean K=2 D1b-Lean-K2 FASTA, Track 2 v2 OSH-1/OSH-2 + 100% human OpenSwitch-2 + CRISPR-free OpenFokI-Het-v1 registry, the 6-construct 2A-free Design B research-comparator FASTA on State-3 hold, the 3-construct Design Y landing-pad wildcard FASTA, archived legacy v0.8.0 comparator FASTAs for Design Y-FullStack v2 and autologous D1b-Auto-C v2 [hTMPK retired in Wave 6 by IIP-0055 / GY-033], the archival NM_021999.5 ITM2B reserve FASTA held at 0% active weight, and the 8-construct Locus-2 CIITA Mode-B research-comparator FASTA held non-executable under Rule S11). AlphaGenome variant-impact scores are neither published nor used as evidence here (its output terms restrict outputs to non-commercial use, which conflicts with this CC-BY-4.0 release), and no computational grammar, motif or peptide check establishes insertion, initiation, splicing or immune safety.`,
  },
  proteins: {
    name: 'The protein layer (layer 3 of 5)',
    plain: (c) =>
      `The experimental inventory (${c.experimentalStructures ?? 'unavailable'} structures) has five complexes for three pairs (3CDG, 2JJS, 4CMM, 4KJY, 4ZQK), three partial references (1MHE and 3BZE without receptor, 1IAU with inhibitor) and seven ancillary references (1EFX, 1IM9, 1BL4, 1JXQ, 1NW9, 2WII, 5O32). For SERPINB9 and granzyme B, ${c.predictedStructures ?? 'unavailable'} AlphaFold models represent individual proteins. No solved complex is claimed for this pair. Separate surveys have their own overlapping inventories, including a 13-structure peptide-bound HLA-E crystal survey, four cytokine/death-receptor crystal checks, four PVR/HLA-G1 crystal coordinate audits, soluble complement CFH–C3b–Factor I crystal audits (2WII and 5O32, strictly structural plausibility checks rather than membrane-fusion efficacy), biomaterial catalase/cuff structural and bioconjugation audits, product-scoped 5/5 vs 6/6 functional requirement resolution, 1NW9/1JXQ insertion-code clash reconciliation, soluble receptor-affinity reconciliations and non-gating CC-BY-4.0 AlphaMissense v3 variant provenance. Reference compatibility does not establish engineered-product folding, receptor selectivity, immune protection, clonal safety or pan-allelic function.`,
  },
  tissue: {
    name: 'The tissue layer (layer 4 of 5)',
    plain: () => "Simulates the graft's 14-day oxygen supply with two-scale lineage-partitioned oxygen accounting, unrounded multi-mesh 3D worst-face cluster-oxygen gates (including measured-potency 70:20:10 equal-output loading, glucagon-retention sweeps, fixed-pitch 65 µm staggered-bilayer Gate Bilayer-1 and calibrated Gate Resp-1 checks, Route 3P removable planar envelope with drug-free <= 3.5 µm linear zwitterionic polymer brush [IIP-0072], Route 4 omental bilayer fold-back [IIP-0056 / Gate 35], and Track 2 v2 additive non-pumped 4A-OpenV3 active-oxygen chamber [IIP-0073 / Gate 47, held pending empirical perifusion and pressure-envelope testing; Gate 47 / 4A-OpenV3 results live separately in data/extracted/ws6_4a_openv3_results.json — use find_repo_sources or read_repo_file]), discrete microbead-peroxide barrier transport with two-timepoint P04040 catalase and z = 70 µm interface peroxide checks alongside a 140 µm bead-free sheet comparator and closed-slab M101 reservoir bounds, plus 24-hour blood-sugar and hormone control with exact threshold-crossing time-below-range duration checks and a strictly opt-in exploratory two-pool (RRP + Reserve) Mode B v2 granule-store sensitivity comparator verified against SciPy DOP853 with exact Mode A parity alongside ALK5i-free Stage-7 Rule S8 maturation. These are computer models and have not been tested in the lab.",
  },
  patient: {
    name: 'The patient layer (layer 5 of 5)',
    plain: (c) =>
      `Checks declared reference edit instructions, 69-key normalized gnomAD v4.1 variant joins, 17-record HLA-C guide scoping, typed locus routing and genotype inputs, and runs a simulated population of ${typeof c.virtualPatients === 'number' ? c.virtualPatients.toLocaleString('en-GB') : 'unavailable'} virtual patients alongside batch-isolated Stage-0 wet-lab provenance, segregated Arm 1/2/3 conditioning, paired intact-plus-increment CD16+ ADCC, 72-h/Day-28/Day-84 dual-modality IAPP, locked-clock two-pulse Readout 2 plus > 138.3 IU Gate 0S atomic-ledger escalation, Rule S11 Locus-2 attribution holds, four-path master-lot Tier 6B sorted-fraction thinning contracts, and the versioned 96-cell Design Y-FullStack v2 (IIP-0034) and 45-cell autologous D1b-Auto-C v2 (IIP-0035) Stage-0 decision contracts. The results are scenario simulations, not predictions for any person. Staged 2A-free Design B, Locus-2 CIITA, Design Y-FullStack v2 and autologous D1b-Auto-C v2 Mode-B comparators remain strictly on research hold (execution_supported = false), and clinical eligibility remains unresolved. Matching your own genotype is not offered yet.`,
  },
};

const SURVIVAL_KEYS = /survival/i;
// The patient model repeats percentages in narrative notes and in a
// sensitivity analysis. Filter those sources before resolving item prefixes.
// An equal-valued utility in a separate column is still a utility.
const PATIENT_KEYS = /survival|provenance_note|scope.*note|clinical_interpretation|moderate_share_sensitivity|competing_risks_baseline_provenance/i;
const RANK_KEYS = /composite|rank/i;

/** Removes every entry whose name matches, at any depth, and counts them. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function strip(value: any, pattern: RegExp, counter: { n: number }): any {
  if (Array.isArray(value)) return value.map((v) => strip(v, pattern, counter));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k, v]) => {
          const drop = pattern.test(k) || (pattern === PATIENT_KEYS && typeof v === 'string' && /surviv(?:al|ing|ed)/i.test(v));
          if (drop) counter.n++;
          return !drop;
        })
        .map(([k, v]) => [k, strip(v, pattern, counter)]),
    );
  }
  return value;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pick(value: any, path: string): { found: boolean; value: any; at: string } {
  if (!path) return { found: true, value, at: '' };
  let current = value;
  const taken: string[] = [];
  for (const part of path.split('.').filter(Boolean)) {
    if (current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, part)) current = current[part];
    else {
      const keys = current && typeof current === 'object' ? Object.keys(current) : [];
      const exact = keys.find((k) => k.toLowerCase() === part.toLowerCase());
      const prefixes = keys.filter((k) => k.toLowerCase().startsWith(part.toLowerCase()));
      const key = exact ?? (prefixes.length === 1 ? prefixes[0] : undefined);
      if (key === undefined) return { found: false, value: current, at: taken.join('.') };
      current = current[key];
      taken.push(key);
      continue;
    }
    taken.push(part);
  }
  return { found: true, value: current, at: taken.join('.') };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function outline(value: any): string {
  if (Array.isArray(value)) return `a list of ${value.length}`;
  if (value && typeof value === 'object') return `${Object.keys(value).length} entries`;
  return typeof value === 'string' ? clip(value, 80) : String(value);
}

export async function layerAtlas(bundle: Bundle, cfg: Config, opts: { layer: Layer; item?: string }): Promise<Answer> {
  const layer = opts.layer;
  const [atlas, release] = await Promise.all([bundle.json<Record<string, any>>(`layers/${layer}.json`), bundle.json<{ counts: Record<string, number | null>; source_ceg_sha256?: string }>('release.json')]); // eslint-disable-line @typescript-eslint/no-explicit-any
  const notes: string[] = [];
  let shown = atlas;
  const survival = { n: 0 };
  const ranks = { n: 0 };
  if (!cfg.simulatedSurvival) shown = strip(shown, layer === 'patient' ? PATIENT_KEYS : SURVIVAL_KEYS, survival);
  if (!cfg.scenarioScores) shown = strip(shown, RANK_KEYS, ranks);
  if (survival.n) notes.push('The simulated "5-year survival" percentages in this layer are held back by the switch SHOW_SIMULATED_SURVIVAL. They come from a scenario simulation, not from patients, and must not be read as the chance of success for anyone.');
  if (ranks.n) notes.push('Scenario scores are switched off in this connector for now, so ranking figures are left out.');
  const intro = INTRO[layer];
  const scope = layer === 'patient' ? !cfg.simulatedSurvival ? 'The simulation figures are held back.' : (shown.part_b_personalized_patient_compiler_and_10k_population_trial?.model_classification_and_scope_note_sol_v80_10 as string | undefined) : undefined;
  const evidenceClass = shown.evidence_class as string | undefined;

  const head =
    md.h(1, intro.name) +
    `\n${intro.plain(release.counts, release.source_ceg_sha256)}\n\n` +
    (scope ? `> **Read this first.** ${scope}\n>\n> In plain English: the figures in this layer describe how the model behaves under its own assumptions. They are not the chance of success for any person, and nothing here has been tested in the lab.\n\n` : '') +
    (evidenceClass ? `*Kind of evidence:* ${tidy(evidenceClass)}.\n\n` : '');

  if (!opts.item) {
    const keys = Object.entries(shown).map(([k, v]) => `- \`${k}\`: ${outline(v)}`);
    const body =
      head +
      md.h(2, 'Summary') +
      '```json\n' + JSON.stringify(shown.summary ?? {}, null, 2).slice(0, 4000) + '\n```\n\n' +
      md.h(2, 'What is in this layer') +
      keys.join('\n') +
      '\n\nAsk again with `item` set to one of the names above (use a dot to go deeper, for example `' + (Object.keys(shown).find((k) => k.startsWith('part_a') || k.startsWith('summary')) ?? 'summary') + '`).';
    return {
      summary: `${intro.name}. ${intro.plain(release.counts, release.source_ceg_sha256)}`,
      body,
      data: { layer, status: shown.status, evidence_class: evidenceClass ?? null, scope_note: scope ?? null, items: Object.keys(shown), layer_summary: shown.summary ?? null },
      notes: [...notes, 'These are computer analyses. None has been tested in the lab.'],
    };
  }

  const found = pick(shown, opts.item);
  if (!found.found) {
    const options = found.value && typeof found.value === 'object' ? Object.keys(found.value).slice(0, 30) : [];
    return problem(`There is no item "${opts.item}" in the ${layer} layer${found.at ? ` under "${found.at}"` : ''}.`, [options.length ? `Items here: ${options.join(', ')}.` : 'Ask without an item to see what is in the layer.']);
  }
  const MAX = 24000;
  let text = JSON.stringify(found.value, null, 2);
  let cut = false;
  if (text.length > MAX) {
    cut = true;
    if (found.value && typeof found.value === 'object' && !Array.isArray(found.value)) {
      text = JSON.stringify(Object.fromEntries(Object.entries(found.value).map(([k, v]) => [k, outline(v)])), null, 2);
      notes.push('This item is large, so only an outline is shown. Ask again with a more specific item (use a dot to go deeper).');
    } else {
      text = text.slice(0, MAX);
      notes.push('This item is large and was cut. Ask for a more specific item.');
    }
  }
  return {
    summary: `${intro.name}: ${found.at || 'the whole layer'}. ${intro.plain(release.counts, release.source_ceg_sha256)}`,
    body: head + md.h(2, found.at || opts.item) + '```json\n' + text + '\n```\n',
    data: { layer, item: found.at, value: cut ? undefined : found.value, cut, scope_note: scope ?? null },
    notes: [...notes, 'These are computer analyses. None has been tested in the lab.'],
  };
}
