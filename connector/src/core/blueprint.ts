// The blueprint in plain English (the default) and in full (the concise specification), by section.
import { type Answer, type Config, md } from './answer';
import type { Bundle } from './bundle';
import { listVersions } from './versions';
import { longDate } from './text';

export const SECTIONS = ['summary', 'tests', 'designs', 'roadmap', 'versions', 'help'] as const;
export type Section = (typeof SECTIONS)[number];

// Which parts of the concise specification belong to each section (used when detail is "full").
const SPEC: Record<Section, string[]> = {
  summary: ['summary', 'background-and-aim', 'the-evidence-behind-it', 'the-idea-graveyard', 'known-risks-and-open-questions'],
  tests: ['the-five-tests'],
  designs: ['six-designs', 'five-designs', 'three-designs', 'the-edits-one-by-one', 'the-environment-oxygen-and-blood-supply', 'how-the-designs-are-scored'],
  roadmap: ['what-happens-next'],
  versions: [],
  help: ['what-happens-next'],
};

export async function blueprintOverview(bundle: Bundle, cfg: Config, opts: { section?: Section; detail?: 'plain' | 'full'; design?: 'A' | 'B' | 'X' }): Promise<Answer> {
  const section = opts.design ? 'designs' : opts.section ?? 'summary';
  const full = opts.detail === 'full';
  const [overview, scores, specSections, findings, meta] = await Promise.all([bundle.overview(), bundle.scores(), bundle.sections(), bundle.findings(), bundle.meta()]);
  if (opts.design === 'X') {
    const portfolio = overview.champion_challenger_portfolio;
    const grid = portfolio?.slots?.X ?? null;
    const molecular = portfolio?.blueprint_x_stage0_molecular_challenger_spec ?? null;
    const x = overview.designs?.X;
    const proposals: { title: string; text: string }[] = x?.still_on_paper ?? [];
    return {
      summary: 'Design X is the challenger, and the name covers two separate ideas: Design A plus one base edit in the insulin gene (scored, K=4, B=1), and a separate set of proposed upgrades (K=4, B=0) with no built DNA and no score. Neither is experimentally qualified or promoted.',
      body:
        md.h(1, x?.headline ?? 'Design X') +
        (x ? `\n*Who it is for:* ${x.for_whom}\n\n*Main risk:* ${x.main_risk}\n` : '') +
        md.h(2, 'Two things are meant by Design X') +
        md.bullets([
          '**The scored challenger (K=4, B=1).** Design A\'s four edits plus one base edit in the insulin gene, evaluated on the shared baseline 119 µm oxygen layer. The module checker and the scores cover this one only.',
          '**The proposed upgrades (K=4, B=0).** A new switch for the HLA-E and CD47 signals alongside a 20-construct S10 HLA-E panel to attenuate activating NKG2C natural killer cell recognition while keeping canonical HLA-E as the baseline control, a 6-arm CXCL10 synthetic-intron Multi-miR(IL1R1 + FAS) shield and standalone zero-bystander FAS/IL1R1 base-editor stop comparators, a stem-cell line chosen for a protective insulin-gene variant alongside testing a naturally protective TYK2 variant across the virtual-patient sweep, a dedicated outer-ring arrangement for the Fas-ligand gel (tested for post-gel immune rebound and an optional CD55 complement shield while preserving endogenous CD59), and ordered microwells with wet-sieved beads of at most 50 µm and catalase barrier films at least 20 µm thick around a 100 µm central oxygen layer. They do not include the insulin-gene edit. Across all designs, SLC30A8 (ZnT8) is kept intact and four other candidate edits (TYMS, NLRC5, endogenous CD274 and TXNIP) stay held outside core designs behind written lab pass rules. None of this has been tested in the lab or added to the fixed grid score.',
        ]) +
        (proposals.length ? '\n' + md.h(2, 'Still on paper') + md.bullets(proposals.map((p) => `**${p.title}.** ${p.text}`)) : '') +
        '\nA challenger replaces the lead design only if lab results show it is better in a head-to-head comparison whose rules are written down first. Empirical calibration alone cannot authorise promotion. The porosity sweep in the tissue layer is a conditional sensitivity, not a buildable pouch specification.\n' +
        (full && cfg.scenarioScores && grid ? '\n' + md.h(2, 'The scored challenger, as data') + '\n```json\n' + JSON.stringify(grid, null, 2) + '\n```\n' : ''),
      data: { design: 'X', evaluation_scope: 'COMBINATORIAL_GRID_ONLY', grid: cfg.scenarioScores ? grid : null, molecular_hypothesis: molecular, still_on_paper: proposals, promotion_authorized: false },
      notes: ['Exact-product lab qualification is pending. Design X is not a third clinically validated product.', ...(cfg.scenarioScores && grid && !full ? ['Ask for detail "full" to add the scored challenger\'s data as JSON.'] : [])],
    };
  }
  const notes: string[] = [];
  let summary = '';
  let body = '';
  let data: Record<string, unknown> = {};

  const perTest: Record<string, number> = {};
  for (const f of findings) for (const t of f.tests) perTest[t] = (perTest[t] ?? 0) + 1;
  const c = overview.counts;

  switch (section) {
    case 'summary': {
      summary = `${overview.in_one_sentence} The blueprint rests on ${c.studies.toLocaleString('en-GB')} study records and ${c.findings.toLocaleString('en-GB')} findings, and compares three designs: Design A (the lead), Design B and Design X (Islet-X, the challenger).`;
      body =
        md.h(1, 'Islet-1') +
        `\n${overview.in_one_sentence}\n\n**${overview.goal.text}**\n\n` +
        md.h(2, 'The five tests a design must pass') +
        md.numbered(overview.tests.map((t: any) => `**${t.short}.** ${t.question}`)) + // eslint-disable-line @typescript-eslint/no-explicit-any
        '\n' +
        md.h(2, 'The designs') +
        md.bullets([
          ...Object.values(overview.designs).map((d: any) => `**${d.name}** (${d.summary}). ${d.for_whom} Main risk: ${d.main_risk}`), // eslint-disable-line @typescript-eslint/no-explicit-any
        ]) +
        (overview.odds
          ? '\n' +
            md.h(2, 'Four-hurdle computational odds (not clinical cure rates)') +
            md.bullets([
              `**Design A:** about ${overview.odds.design_a_pct}% · **Design B:** about ${overview.odds.design_b_pct}% · **Design X:** about ${overview.odds.design_x_pct}% · ${typeof overview.odds.design_z_pct === 'number' ? `**Staged Design Y / D / Z (Route 3P baseline):** about ${overview.odds.design_y_pct}% / ${overview.odds.design_d1_pct}% / ${overview.odds.design_z_pct}% · ` : ''}${overview.odds.portfolio_scenarios?.mega_wave_booking_a_headline_modular_pct ? `**Mega-Wave Booking A staged six-arm stack (IIP-0069–IIP-0072 / DEC-151–DEC-154 / GATE-46 / GY-038–GY-040: ΔK = -1 retiring INS-L82I & pirfenidone Gate 40, passive ≤ 3.5 µm linear zwitterionic brush Track-1 primary anti-FBR Stage-0 hypothesis, Gate 41 in Track-1 cold-storage fallback, strict Gate 42 uncoated-only, Design A frozen):** headline held flat at about ${Math.round(overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_modular_pct)}% (${overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_modular_pct}% modular / ${overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_locked_pct}% locked / ${overview.odds.portfolio_scenarios.mega_wave_booking_a_headline_ceiling_pct}% ceiling, +0.00 pp pre-lab); primary drug-free track ${overview.odds.portfolio_scenarios.mega_wave_primary_drug_free_strict_g28a_modular_pct}%–${overview.odds.portfolio_scenarios.mega_wave_primary_drug_free_arch1_modular_pct}% (D H2 = 0.92 held fixed; uncalibrated conditional D H2 = 0.93 sensitivity ${overview.odds.portfolio_scenarios.mega_wave_uncalibrated_cond_d_h2_093_strict_g28a_modular_pct}%–${overview.odds.portfolio_scenarios.mega_wave_uncalibrated_cond_d_h2_093_arch1_modular_pct}%); tri-state HOLD-aware 2,304-state EV ${overview.odds.portfolio_scenarios.mega_wave_tristate_phold_1_no_fallback_strict_g28a_modular_pct}%–${overview.odds.portfolio_scenarios.mega_wave_tristate_phold_0_upper_sens_arch1_modular_pct}%; regulated Gate 28-A 88% -> 90% ${overview.odds.portfolio_scenarios.mega_wave_live_gate28a_regulated_90_only_modular_pct}% · ` : ''}${overview.odds.portfolio_scenarios?.wave7_six_arm_central_modular_pct ? `**Wave-7 exposure-specific staged six-arm stack (IIP-0062–IIP-0065 / Gates 40–43 / GY-037: Wave-6 + optional strictly non-Design-A local pirfenidone & deucravacitinib coatings on Y/R3P & B/R2 + 100% drug-free GY-032 Channel-c screen, exact 2^24, H1 88% locked, Design A frozen):** about ${Math.round(overview.odds.portfolio_scenarios.wave7_six_arm_central_modular_pct)}% (modular; ${overview.odds.portfolio_scenarios.wave7_six_arm_central_modular_pct}% exact, band ${overview.odds.portfolio_scenarios.wave7_six_arm_ceil_lift_low_pct}%–${overview.odds.portfolio_scenarios.wave7_six_arm_ceil_lift_high_pct}%), or about ${Math.round(overview.odds.portfolio_scenarios.wave7_six_arm_central_locked_pct)}% (${overview.odds.portfolio_scenarios.wave7_six_arm_central_locked_pct}% exact) locked (ceiling ${overview.odds.portfolio_scenarios.wave7_six_arm_central_ceiling_pct}%; 192-state pre-wet-lab average ${overview.odds.portfolio_scenarios.wave7_scenario_avg_192_central_modular_pct}% modular; +0.00 pp live wet-lab credit) · ` : ''}${overview.odds.portfolio_scenarios?.wave6_six_arm_central_modular_pct ? `**Wave-6 staged six-arm baseline (100% zero-drug: A/B/X/Y/D + Arm Z-EnSC across 4 routes + SafeCell-2.0/mini-FH + Route 4 omentum + Foundry v2.0 + Islet-SORT v2.0, exact 2^24, H1 88% locked, Design A frozen):** about ${Math.round(overview.odds.portfolio_scenarios.wave6_six_arm_central_modular_pct)}% (modular; ${overview.odds.portfolio_scenarios.wave6_six_arm_central_modular_pct}% exact), or about ${Math.round(overview.odds.portfolio_scenarios.wave6_six_arm_central_locked_pct)}% (${overview.odds.portfolio_scenarios.wave6_six_arm_central_locked_pct}% exact) locked (ceiling ${overview.odds.portfolio_scenarios.wave6_six_arm_central_ceiling_pct}%; 5-arm central ${overview.odds.portfolio_scenarios.wave6_five_arm_central_modular_pct}% modular; 24-state pre-wet-lab average ${overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_modular_pct}% modular [${overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_lp_low_pct}%–${overview.odds.portfolio_scenarios.wave6_scenario_avg_24_central_lp_high_pct}%]; +0.00 pp live wet-lab credit) · ` : ''}${overview.odds.portfolio_scenarios?.wave5_zero_drug_modular_pct ? `**Wave-5 staged five-arm baseline (2^20 φ = 0.25):** about ${Math.round(overview.odds.portfolio_scenarios.wave5_zero_drug_modular_pct)}% (modular; ${overview.odds.portfolio_scenarios.wave5_zero_drug_modular_pct}% exact), or about ${Math.round(overview.odds.portfolio_scenarios.wave5_zero_drug_locked_pct)}% (${overview.odds.portfolio_scenarios.wave5_zero_drug_locked_pct}% exact) locked (ceiling ${overview.odds.portfolio_scenarios.wave5_zero_drug_ceiling_pct}%; up to about ${Math.round(overview.odds.portfolio_scenarios.wave5_with_reset_modular_pct)}% / ${overview.odds.portfolio_scenarios.wave5_with_reset_modular_pct}% modular and ${overview.odds.portfolio_scenarios.wave5_with_reset_locked_pct}% locked with optional Track-B 0.5 mg/kg ATG reset while Design A stays drug-free) · ` : ''}${overview.odds.portfolio_scenarios?.five_arm_staged_modular_pct ? `**Five-design baseline without Wave-5/6 biologics (three pouch routes, 2^20 W_U3 zero-H3-lift, p1 = 0.62):** about ${Math.round(overview.odds.portfolio_scenarios.five_arm_staged_modular_pct)}% (modular; ${overview.odds.portfolio_scenarios.five_arm_staged_modular_pct}% exact, registered routes), or about ${Math.round(overview.odds.portfolio_scenarios.five_arm_staged_locked_pct)}% (${overview.odds.portfolio_scenarios.five_arm_staged_locked_pct}% exact) locked (ceiling ${overview.odds.portfolio_scenarios.five_arm_staged_ceiling_pct}%; nested upside ${overview.odds.portfolio_scenarios.five_arm_nested_modular_pct}% modular) · ` : ''}**Three designs side by side (two pouch routes):** ${overview.odds.portfolio_scenarios ? `about ${Math.round(overview.odds.portfolio_scenarios.shared_ax_two_route_modular_pct)}% (modular; ${overview.odds.portfolio_scenarios.shared_ax_two_route_modular_pct}% exact, pairing the winning cell line with the winning pouch once Stage-0 compatibility checks pass), or about ${Math.round(overview.odds.portfolio_scenarios.shared_ax_two_route_locked_pct)}% (${overview.odds.portfolio_scenarios.shared_ax_two_route_locked_pct}% exact) locked to one fixed blueprint (common-shock ceiling ${overview.odds.portfolio_scenarios.common_shock_ceiling_pct}%; legacy three-slot figure: about ${overview.odds.three_designs_pct}% / ${overview.odds.portfolio_scenarios.legacy_three_slot_locked_pct}% locked)` : `about ${overview.odds.three_designs_pct}%`} (portfolio assessment updated ${longDate(overview.odds.last_updated)}, up from about ${overview.odds.launch_baseline.three_designs_pct}% across three designs and about ${overview.odds.launch_baseline.single_design_pct}% for one design alone at launch; conditional computational judgements assuming lab safety and function checks pass).`,
            ])
          : '') +
        '\nPass design="X" for the challenger on its own.\n' +
        '\n' +
        md.h(2, 'What the evidence is') +
        md.bullets([
          `${c.studies.toLocaleString('en-GB')} study records and ${c.findings.toLocaleString('en-GB')} findings, each tied to the place in the paper it comes from.`,
          `${typeof c.cegStudies === 'number' ? c.cegStudies.toLocaleString('en-GB') : 'unavailable'} typed evidence records (${typeof c.cegEmpiricalStudies === 'number' ? `${c.cegEmpiricalStudies.toLocaleString('en-GB')} primary empirical studies plus ${(c.cegNonEmpiricalStudies ?? 0).toLocaleString('en-GB')} non-empirical or duplicate records across six classes; ` : ''}${typeof c.cegArms === 'number' ? c.cegArms.toLocaleString('en-GB') : 'unavailable'} experimental and control groups, ${typeof c.cegOutcomes === 'number' ? c.cegOutcomes.toLocaleString('en-GB') : 'unavailable'} structured outcomes and ${typeof c.cegLinks === 'number' ? c.cegLinks.toLocaleString('en-GB') : 'unavailable'} blueprint links in the Type 1 Diabetes Context–Evidence Graph, screened from ${typeof c.cegScreened === 'number' ? c.cegScreened.toLocaleString('en-GB') : 'unavailable'} candidate records).`,
          `${c.graveyardRules} Idea Graveyard entries (${c.graveyardGridRules ?? 10} grid rules plus ${c.graveyardOffGridRules ?? 0} Stage-0 molecular and oxygen guardrails): ideas the evidence argues against, or that carry a risk.`,
          `${c.designs.toLocaleString('en-GB')} designs checked against the ${c.graveyardGridRules ?? c.graveyardRules} grid rules: ${c.blocked.toLocaleString('en-GB')} were ruled out and ${c.feasible} remained.`,
          'Checks at five layers: the studies, the DNA, the proteins, the graft and body, and patient matching.',
        ]) +
        '\nAsk for another section (tests, designs, roadmap, versions, help) for more.';
      data = { title: overview.title, goal: overview.goal, counts: c, odds: overview.odds ?? null, tests: overview.tests.map((t: any) => ({ id: t.id, short: t.short })), designs: Object.keys(overview.designs) }; // eslint-disable-line @typescript-eslint/no-explicit-any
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
            const n = t.parts ? (perTest['2A'] ?? 0) + (perTest['2B'] ?? 0) : (perTest[t.id] ?? 0);
            parts.push(`*In the evidence:* ${n.toLocaleString('en-GB')} findings bear on this test (the project's grouping, for browsing).`);
            return md.h(2, `Test ${t.number} · ${t.short}`) + parts.join('\n\n') + '\n';
          })
          .join('\n');
      data = { tests: overview.tests, findings_per_test: perTest };
      break;
    }
    case 'designs': {
      const showScores = cfg.scenarioScores;
      const named = (Object.values(overview.designs) as any[]).filter((d) => !opts.design || d.id === opts.design); // eslint-disable-line @typescript-eslint/no-explicit-any
      summary = `Islet-1 compares three designs: Design A (the lead), Design B and the challenger Design X (Islet-X). ${named.map((d) => `${d.name} has ${d.summary}`).join('; ')}. Nobody knows yet which way of hiding the cells works best.`;
      const parts: string[] = [md.h(1, 'The designs')];
      for (const d of named) {
        parts.push(md.h(2, d.headline));
        parts.push(`*Who it is for:* ${d.for_whom}\n\n*Main risk:* ${d.main_risk}\n`);
        parts.push(
          md.table(
            ['Edit', 'What it does', 'Main job in', 'Helps', 'Costs'],
            d.edits.map((e: any) => [e.what, e.how, e.main_job.join(', ') || '–', e.helps.join(', ') || '–', e.costs.join(', ') || '–']), // eslint-disable-line @typescript-eslint/no-explicit-any
          ),
        );
        if (full) {
          for (const l of d.loci) parts.push(`**${l.title}** (${l.tests}). ${l.action}.\n${md.bullets(l.notes)}`);
        }
        if (d.still_on_paper) {
          parts.push(md.h(3, 'Still on paper: proposed upgrades, not built, measured or scored') + md.bullets(d.still_on_paper.map((p: any) => `**${p.title}.** ${p.text}`))); // eslint-disable-line @typescript-eslint/no-explicit-any
        }
      }
      parts.push(md.h(2, 'The setting all three designs share'), md.bullets(overview.environment.map((e: any) => `**${e.what}:** ${e.detail}`))); // eslint-disable-line @typescript-eslint/no-explicit-any
      if (showScores) {
        parts.push(md.h(2, 'Model scores, with their caveat'));
        parts.push(`> ${scores.caveat}\n`);
        parts.push(
          md.table(
            ['Design', 'Gene edits', 'Model score (child profile)', 'Weakest test'],
            scores.designs.map((s: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
              s.id === 'A' || s.id === 'B' || s.id === 'X' ? `Design ${s.id}` : `${s.id} (reference design from another group)`,
              String(s.gene_edits) + (s.base_edits ? ` and ${s.base_edits} base edit` : ''),
              String(s.score_children),
              `Test ${s.weakest_test}`,
            ]),
          ),
        );
        if (Array.isArray(scores.stepping_stones) && scores.stepping_stones.length > 0) {
          const byId = new Map<string, any>(scores.stepping_stones.map((s: any) => [String(s.id), s])); // eslint-disable-line @typescript-eslint/no-explicit-any
          const fmtChild = (id: string, fallback: string) => (byId.has(id) ? Number(byId.get(id).children).toFixed(4) : fallback);
          const up421 = fmtChild('UP421_NAKED_REFERENCE', '0.0160');
          const minHip = fmtChild('MINIMAL_HIP_NICHE_PLUS_SWITCH', '0.0531');
          const cloak3 = fmtChild('DESIGN_A_CLOAK_ONLY_3LOCUS', '0.0580');
          const hip5 = fmtChild('MINIMAL_HIP_PLUS_CXCL10_5LOCUS', '0.0850');
          const leadA = fmtChild('DESIGN_A_LEAD_4LOCUS', '0.1078');
          parts.push(md.h(3, `Controlled stepping stones (${up421} -> ${minHip} -> ${cloak3} -> ${hip5} -> ${leadA})`));
          parts.push(
            `The reference designs above are scored as originally reported (for example, Sana UP421 without our oxygen-and-vessel setting or safety switch). Putting minimal HIP cells into the exact same setting and safety switch as Design A moves their child score from ${up421} to ${minHip}, and a 3-edit version without the CXCL10 shield scores ${cloak3}. Whether 4-edit Design A (${leadA}) truly beats those simpler 3-edit cells in a dish is tested head to head in the 36-run Stage-0 protocol (data/protocols/hip_core_fractional_factorial_v0.6.2.json).\n`,
          );
          parts.push(
            md.table(
              ['Step-by-step comparison', 'Gene edits', 'Child score', 'Overall score', 'Weakest test'],
              scores.stepping_stones.map((s: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                s.label + (s.unswitchedHold ? ' (clinical hold: no safety switch)' : ''),
                `${s.edits}${s.baseEdits ? ` + ${s.baseEdits} base` : ''}`,
                Number(s.children).toFixed(4),
                Number(s.composite).toFixed(4),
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
              scores.pareto_by_edits.map((p: any) => [ // eslint-disable-line @typescript-eslint/no-explicit-any
                `K = ${p.edits}${p.bestSwitchedBaseEdits ? ` (+${p.bestSwitchedBaseEdits} base)` : ''}`,
                p.summary,
                Number(p.bestSwitchedChildren).toFixed(4),
                Number(p.bestSwitchedComposite).toFixed(4),
                `Test ${p.bestSwitchedWeakestTest}`,
              ]),
            ),
          );
        }
        data = {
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
        data = { designs: overview.designs };
      }
      body = parts.join('\n');
      break;
    }
    case 'roadmap': {
      summary = 'The roadmap has seven stages. Stage 0, the blueprint, is where the project is now and is shown in full. Stages 1 to 6 are an outline only: they are meant to be carried out with partner organisations, or by any organisation that takes the open blueprint. Stage 3 is animal studies: the exact human product is tested in mice that carry a human immune system, while an optional companion project, Canine Islet-1, runs alongside with the aim of curing an Australian terrier with insulin-dependent diabetes, and never holds up the human trial.';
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
      const v = await listVersions(bundle);
      return { ...v, notes: [...(v.notes ?? []), ...(full ? [] : [])] };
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

  if (full) {
    const wanted = SPEC[section];
    const parts = wanted.map((id) => specSections.sections.find((s) => s.id === id)?.markdown).filter((m): m is string => Boolean(m));
    if (parts.length) {
      body += `\n\n---\n\n${md.h(1, 'From the concise specification')}\n${parts.join('\n')}`;
      data = { ...data, specification: wanted };
    }
  } else if (SPEC[section].length) {
    notes.push('Ask for detail "full" to add the technical text from the concise specification.');
  }

  data = { section, release: { version: meta.blueprint_release, date: longDate(meta.release_date) }, ...data };
  return { summary, body, data, notes };
}

