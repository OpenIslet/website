// The seven stages from blueprint to patients. Plain English first; the detail for scientists sits underneath.
// The numbers come from release.json and the dates from versions.ts, so this file only holds the words.
//
// Decided on 25 October 2026: OpenIslet's own work is Stage 0, the blueprint, and it is shown in full.
// Stages 1 to 6 are a simple outline only. They are meant to be carried out in partnership with a research institute,
// an AI lab or a biotech company, or by any organisation that takes the open blueprint and runs with it. Do not add
// protocols, step lists, sizes, schedules or pass/stop numbers for those stages here: the Stage 0 plan and the Stage 1 lab protocol are published with the blueprint, and the later stages are left to whoever carries them out.
//
// To change a stage, edit its words here. The roadmap page and the connector's roadmap section both read this file,
// so they stay the same. Keep the page current as the plan evolves.
import { release } from './site';
import { oddsPortfolioScenarios } from './successProbability';
import { designScope, draft, planned } from './versions';

export interface Stage {
  id: string;
  short: string;
  state: 'Now' | 'Later';
  name: string;
  summary: string;
  /** Why the stage exists, in a sentence or two. */
  why: string;
  /** Who carries the stage out. Stage 0 is the project; the rest are partners or open-source adopters. */
  who: 'project' | 'partners';
  /** Stage 0 only. What happens, in order. */
  points?: string[];
  /** Stage 0 only. What a pass looks like. */
  pass?: string;
  /** Stage 0 only. What makes us stop or change the plan. */
  stop?: string;
  /** Stage 0 only. What is still not known. */
  unknown?: string;
  /** Stage 0 only. Where it stands. */
  gate?: string;
  /** Stage 0 only. Detail for scientists. */
  science?: string[];
  /** When, only if a date is set. */
  timing?: string;
}

const n = (v: number) => v.toLocaleString('en-US');
const c = release.counts;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** What comes after the blueprint, and who is expected to do it. The roadmap page and the connector both show this. */
export const afterBlueprint = {
  heading: 'Who could take the blueprint into the lab?',
  lead: 'The Stage 0 plan and the Stage 1 lab protocol are published with the blueprint. Research teams can work with us or build on the published work independently.',
  ways: [
    {
      id: 'partner',
      title: 'Partner with OpenIslet',
      text: 'University labs, research institutes, AI labs and biotech companies can work with us to test the design one stage at a time.',
    },
    {
      id: 'adopt',
      title: 'Use the open blueprint',
      text: 'Teams can reuse the documents and data under CC BY 4.0 by crediting the OpenIslet community. Third-party patent rights are separate.',
    },
  ],
  note: 'Teams plan the later stages with their regulators. Making or delivering a treatment requires separate patent review and regulatory clearance.',
  oneLine:
    'Stages 1 to 6 outline what partner labs or independent teams could do next. The Stage 0 plan and the Stage 1 lab protocol are published with the blueprint.',
};

export const stages: Stage[] = [
  {
    id: '0',
    short: 'Blueprint',
    state: 'Now',
    name: 'The blueprint',
    summary: 'We compare the Islet-1 designs with published evidence and test their assumptions in software.',
    why: 'Finding a weak spot now helps a lab decide what to test first.',
    who: 'project',
    points: [
      `Check the evidence behind the model, including ${n(c.studies)} studies and ${n(c.findings)} findings.`,
      `Compare designs against ${c.graveyardRules} entries in the Idea Graveyard to catch known problems.`,
      'Check five layers, from published evidence through DNA, proteins and the body to patient matching.',
      'Show how much each score depends on assumptions.',
      'Invite anyone to challenge the design and credit the people who improve it.',
    ],
    pass: 'For each major risk, we need a test and a clear description of which results would let us proceed or make us stop.',
    stop: 'If we find a safety problem or evidence against a key assumption, we revise the design and publish the reason.',
    unknown: 'The complete designs still need lab testing. Model scores cannot tell us a person’s chances of success.',
    gate: `Islet-1 ${release.version} is open for review. The lab checks are still pending.`,
    science: [
      `The scoring model uses ${n(c.findings)} findings from ${n(c.studies)} studies. The wider Context–Evidence Graph contains ${n(c.cegRecords)} records and ${n(c.cegEndpoints)} outcome records. The original review screened ${n(c.cegScreened)} records. Descriptive findings in the graph provide context for comparison and carry no scoring weight. ${n(c.designs)} designs are scored under ${c.graveyardGridRules ?? 10} grid-firing Idea Graveyard rules (${c.graveyardRules} Idea Graveyard entries in total, including ${c.graveyardOffGridRules ?? 0} Stage-0 guardrails).`,
      'Five layers: the literature, the DNA (sequence, strand-specific transcribed-interval ORF, two-strand splicing, descriptive part-resolved 6-PWM annotation across 2A-free comparators and the 145-bp AAV2 ITR, 22-species foreign-peptide and grammar checks, including the staged 6-construct 2A-free Design B research-comparator FASTA on hold, the 0%-weight archival NM_021999.5 ITM2B reserve FASTA, the 6-construct non-executable Design Y-FullStack v2 Mode-B research-comparator FASTA, the 5-construct non-executable autologous D1b-Auto-C v2 Mode-B research-comparator FASTA, and the 8-construct non-executable Locus-2 CIITA Mode-B research-comparator FASTA), the proteins (AlphaFold models and 15 pinned experimental structures including soluble complement 2WII/5O32 provenance), tissue and body simulations (including unrounded 3D worst-face oxygen, measured-potency 70:20:10 loading, two-timepoint P04040 peroxide-barrier checks, fixed-pitch 65 µm staggered-bilayer Gate Bilayer-1 & calibrated Gate Resp-1 checks, and Route 3P planar envelope oxygen/shutoff audits), and a patient compiler with 69-key gnomAD v4.1 variant joins run on synthetic patients.',
      'Direction and penalty labels in the corpus are rule-based heuristics. They have not been independently adjudicated.',
      'The first construct (including resting and interferon-stimulated CXCL10 promoter-of-origin 5′-RACE plus conditional BIO-06 AAV-ITR RNA-origin checks), cluster-density, ALK5i-free Stage-7 maturation (Rule S8 with analytical ZM447439 washout + pre-iEC vascular verification, n >= 3 disjoint pilot screening before n = 6 / n = 8 locked-clock two-pulse Readout 2 confirmation with adult-islet controls, inert-tracer alignment and automatic > 138.3 IU Gate 0S atomic-ledger escalation; GY-024), zero-primate B1–B3 route, paired Design A vs Design B2 responder (plus intact-and-depleted CD16+ ADCC and segregated Arm 1/2/3 Gate 0d), 72-h/Day-28/Day-84 dual-modality IAPP, Locus-2 CIITA Mode-B Rule S11 attribution plus pre-assembly sorted-lot Tier 6B master-lot thinning (GY-025), 65 µm staggered-bilayer Gate Bilayer-1 / Gate Resp-1 (GY-028), and the staged 96-cell Design Y-FullStack v2 (IIP-0034) and 45-cell autologous D1b-Auto-C v2 (IIP-0035) acceptance contracts are pre-registered under typed bank/lot/device provenance scopes, per-locus phased haplotype BAF checks and donor-blocked 6 + 6 bank equivalence guardrails, and remain pending.',
      'Wave-5 and Wave-6 Stage-0 contracts further register whole-graft 3-pathogen × 5-lineage Gate 0V viral + stressed-AP1903 release (GY-030, IIP-0043), coupled same-lot Route-1 CaO2 Gate 31 (GY-031, IIP-0045), decomposed TNF-α + IFN-γ attribution (GY-032, IIP-0049), Gate 32 whole-debris Islet-SHIELD recall (IIP-0050), legacy v0.8.0 comparator Gate 33 clinical-PK hTMPK/AZT containment (IIP-0051; LEGACY_V080_COMPARATOR_ONLY, forbidden on Wave-6+ arms), optional zero-edit 72 h 5% O₂ pre-Stage-1 priming evidence gated on Gate Resp-1 GSIS/OCR and banned in Stage 6/7 (IIP-0054), Wave-6 Gates 34–37 (IIP-0055–IIP-0058; GY-033–GY-036: wetlab_endpoint_contract_v0.9.0.json removing GY-026-prohibited TXNIP-KO, SafeCell-2.0 [TBP::iCasp9 + B2M-/- CDK1::HSV-TK] & dual-axis TM-mini-FH-mono-v2/CD59 complement orthogonality (excluding banned CD46_WT/CD55 overexpression), optional Route 4 laparoscopic omental bilayer + 18–24 h ex vivo rest wired to live 336-h Layer-4 PDE, modular Foundry v2.0 H3 biologics, and 6th Arm Z-EnSC + component-scoped Islet-SORT v2.0 in the exact 2^24 portfolio crosswalk), Gate 38 five-transgene 72-h hypoxic joint coverage (exact Clopper-Pearson + donor clustering + f_ISR L95 >= 0.50 + Hour-0 dimerizable iCasp9 + Hour-0 CD47 ceiling, IIP-0059), and Gate 39 cuff humoral 4-stratum cross-ledger lot reconciliation, Design-A zero-cuff firewall, upper-tail >= 1,000 ng/mL anti-PEG check, post-exposure DAY28_SA_FASL_PRIMED_SERA rule (n >= 6), and product-bound cuff omission guard (IIP-0060). Wave-7 CellGemma-Islet Stage-0 contracts register Gates 40–43 and revocable WARN rule GY-037 (IIP-0062–IIP-0065 / DEC-143–DEC-146; zero-GPU receipt cellgemma_islet_v0_1_receipt.json, 802/802 gate self-tests): optional non-Design-A local 14-day pirfenidone anti-fibrotic (Gate 40; retired for active portfolio by IIP-0072 / DEC-154) and 10-day deucravacitinib TYK2 (Gate 41; cold-storage Track-1 fallback only) coatings on Y/R3P and B/R2 only, 100% drug-free GY-032 Channel-c transient bystander screening (Gate 42), and revocable GY-037 guardrails plus descriptive Stage-0 T3/challenger/iEC-F3 pilots (Gate 43).',
      'Post-Wave-7 companion Gates 44–45 (IIP-0067 / DEC-148 time-resolved whole-assembly worst-face pO₂ excursion cadence wrapping Gate 31/P05; IIP-0068 / DEC-149 stratified Gate 32 Part A U95 <= 0.30, enrollment roster binding, and source-bound Gate 36/42 bridge) and the read-only shadow-mode 27-gate (25 companion + 2 frozen core) Master Stage-0 Gate Topology (DEC-150, expanded under DEC-159 / Gate 51, IIP-0079 / DEC-161, and IIP-0081 / DEC-163 / Gate 52 to cover Gates 46–52 and all Stage 0 options with bidirectional CI registry coverage, data/protocols/stage0_master_gate_topology_v0.9.1.json, release_authorizing = false) unify all companion gates at +0.00 pp live wet-lab credit.' + ' ' + designScope,
      'The December 2026 Mega-Wave (IIP-0069–IIP-0072 / DEC-151–DEC-154, Booking A, +0.00 pp pre-lab headline credit, staged modular flat at 73.52%) registers Gate 46-FTO open Track-2 patent-clearance governance (phase-separated Phase A investigational / Phase B written commercial counsel review across 2026–2037 FTO horizons; conditional Track 2A–2C scenarios 43.77%–63.43% with zero Track-1 spillover), appends off-grid guardrails GY-038 (arteriovenous [AV] shunt ~340 mL/min blood-perfused islet cartridges requiring chronic systemic anticoagulation and risking 90.0 µm annular gap jamming, IIP-0070), GY-039 (actively pumped 40 mL/min circulating oxygenated islet grafts assuming an idealized 1.0 µm wall with 4.86–5.31 µm laminar film, 5.52–5.54 dyn/cm² wall shear, ~90–102 L/yr H2 venting, and 50:50 Design D lot splits at a 7.8x harm-to-gain ratio, IIP-0070; Track 2 v2 4A-OpenV3 is a non-pumped additive 4th route held pending Gate 47), and GY-040 (1.5 mm TMTD-alginate spheres, cross-linked zwitterionic networks, retired pirfenidone under Gate 40, open-sink IL18BP, pan-allele N=4 SHIELD, and systemic immune mAbs, IIP-0072), adds 4-arm Gate 43 maturation comparators & GY-024 ALK5i-free audit (IIP-0071), and replaces Gate 40 local pirfenidone with a drug-free-pouch <= 3.5 µm linear zwitterionic polymer brush Stage-0 hypothesis on Y/R3P and B/R2 (primary track 73.05%–73.20% at held-fixed Design D H2 = 0.92; zero chronic systemic immunosuppression while staged arms retain targeted Islet-SHIELD biologic & InvVax; tri-state HOLD-aware 2,304-state Stage-0 EV 64.12%–64.13% with no pouch-drug fallback to 64.32%–64.33% with cold-storage GATE-41 fallback) while adding a 2-arm Design-D IBMIR/O₂ screen.',
      'Track 2 v2 (IIP-0073–IIP-0076 / DEC-155–DEC-158 / Gates 47–50 / GY-041) further registers candidate-lead non-pumped active-oxygen hardware 4A-OpenV3 (Gate 47), screened diploid safe harbors OSH-1/OSH-2 with 100% human OpenSwitch-2 (Gate 48), governed CRISPR-free OpenFokI-Het-v1 + 6-finger ZFPs at strictly +0.00 pp pre-lab editor credit (Gate 49), and earned-only open-track portfolio audit (Gate 50: 63.71% Tier-1 locked 3-arm core zero-drug, 61.88% 2-arm no-X, 66.87% Tier-2 staged 5-arm follow-on zero-drug, with strictly zero odds credit for failed Wave-2 de novo biologics under GY-041). The two-arm fallback excludes the Open-C HLA-C licence assumption (FTO-14). Separate Kyoto/CiRA reprogramming and source-line review (FTO-07) remains open under Gate 46.',
      'Community IIP-0080 (DEC-162, +0.00 pp live odds) further discloses that both Track 2 v2 safety-switch layers (OSH-1a iCasp8 and OSH-2a OpenSwitch-2) share the identical 300-bp PGK1_300 promoter (38 CpGs), adds revocable precautionary WARN rule GY-042 (42 rules total) and a pure-Python phi_inc, maximum mixing and nested H1-H3 sensitivity and additive paired-clone G48-02 verifier (39/39 checks), and holds constitutive EEF1A1_230_HARD_V2 (CDK1_300 barred under GY-002) strictly as a conditional Stage-0 swap contingency.',
      `Community IIP-0081 (DEC-163, +0.00 pp live odds) further registers companion Gate 52 (GATE-46-ONULL) for cloak-free class-I-null Open-N (O-Null-v2) and Arm-Z-Open-EP requiring paired resting and IFN-γ-primed primary human NK cytotoxicity across >= 6 CMV-serotyped donors (<= 15.0% mean, <= 20.0% one-sided Student-t U95) plus strictly non-waivable primary human macrophage phagocytosis (>= 3 donors, <= 10.0% mean, <= 15.0% U95) and mandatory subset/activating-ligand stratifications, adds revocable precautionary WARN rule GY-043 (43 rules at the time) and OQ-021, fixes Open-N’s misplaced GY-009 citation, reconciles 63.71%/59.28% receipt parity, and ships a pure-Python H2 × phi_inc sensitivity and Gate 52 verifier. It now recomputes phagocytosis per donor and checks that NK and control results share a plate ID. Software checks passed (${release.gate52Checks}). The lab hold remains open and the verifier cannot authorise release.`,
      'Kinome-Wave IIP-0082 (DEC-164 / GY-044, 44 rules total, +0.00 pp, 0 new gates) and IIP-0083 (DEC-165, +0.00 pp, 0 new gates) further attach read-only shadow diagnostics for post-translational dual-switch phosphorylation escape hypotheses (4-condition stressed kill-parity + 8-checkpoint Stage-0 phospho-panel, harmine/metformin research flags, permanent Rule C3 non-commercial kinome quarantine; 71/71 self-tests, 12/12 live PDB checks) and an offline 58-protein cross-species comparison registry reconciled with Gates 51 and 52 and DEC-009 (84/84 self-tests).',
      'IIP-0084 (DEC-168, 0 new gates, +0.00 pp) adds the claim-level pre-lab verification ledger and /checks v1 page (plus read-only MCP tool get_prelab_checks).',
      `IIP-0085 (DEC-169 / GATE-COMP-6x6-OPEN, 0 new numbered topology gates, +0.00 pp lab credit) registers the 12-stage exact-rational Open80 Class-0 six-arm, six-route verifier and advances the staged Open computational headline on /blueprint#odds from 69.94% (~70%) to 82.91% (~83% central φ = 0.25; 81.40% stricter φ = 0.50; ${oddsPortfolioScenarios.open80Class0FiveArmGinsWithheldCentralModularPct.toFixed(2)}% / ${oddsPortfolioScenarios.open80Class0FiveArmGinsWithheldModularPct.toFixed(2)}% without GY-036-held Auto-GINS-Open) while preserving native CD59 unedited (B = 0) and enforcing mandatory DDIT3-/- and IAPP-/- Readout-4 assay guards. Class 0 excludes induction, peri-transplant and chronic immunosuppression, graft-directed drugs and exogenous non-insulin biologics or enzymes. It retains background insulin and assumes an uncalibrated 90-day automated insulin delivery (AID) taper. The no-extra-benefit tests remove incremental model credit, not pump support.`,
    ],
    timing: `The draft opened on ${day(draft.opens)}. The planned date for locking Islet-1.0 is ${day(planned[0].lock)}.`,
  },
  {
    id: '1',
    short: 'Lab testing',
    state: 'Later',
    name: 'Lab testing',
    summary: 'Researchers would test the proposed gene edits in cells grown in a dish.',
    why: 'If an edit fails to do its job, the team can change the design before testing the cells together.',
    who: 'partners',
  },
  {
    id: '2',
    short: 'Blood supply and oxygen',
    state: 'Later',
    name: 'Blood supply and oxygen',
    summary: 'Lab teams would test whether tiny blood vessels and a temporary oxygen supply can keep clusters of insulin-making cells alive.',
    why: 'The cells at the centre can run out of oxygen before a new blood supply reaches them.',
    who: 'partners',
  },
  {
    id: '3',
    short: 'Animal studies',
    state: 'Later',
    name: 'Animal studies and safety',
    summary: 'Before any human trial, researchers would test the exact product intended for people in mice with diabetes that carry a human immune system.',
    why: 'These studies could reveal risks that tests in a dish miss. They cannot establish safety in people.',
    who: 'partners',
  },
  {
    id: '4',
    short: 'Clinical-grade cells',
    state: 'Later',
    name: 'Clinical-grade cells and regulator checks',
    summary: 'Teams would use frozen cell banks and a fixed process to make each batch. They would check that the cells work consistently.',
    why: 'Regulators would review evidence on DNA stability, tumour risk and where the cells travel in the body before deciding whether a trial could begin.',
    who: 'partners',
  },
  {
    id: '5',
    short: 'First human trial',
    state: 'Later',
    name: 'First human trial',
    summary: 'With approval, a clinical team would first study safety using a small, removable patch of cells (Stage 5A). A larger dose (Stage 5B) could follow only if the safety checks pass.',
    why: 'Researchers would ask whether participants can go without insulin injections. Years of follow-up would be needed to see whether any benefit lasts.',
    who: 'partners',
  },
  {
    id: '6',
    short: 'Tailored treatment',
    state: 'Later',
    name: 'Tailored treatment',
    summary: 'If the evidence supports it and regulators agree, clinicians could match a design to a person’s genes.',
    why: 'Differences in immune genes may affect how someone’s body responds to the new cells.',
    who: 'partners',
  },
];

/** "Stages 1 to 6": the stages after the blueprint, numbered as the roadmap numbers them. */
export const laterStages = `Stages ${stages[1].id} to ${stages[stages.length - 1].id}`;
