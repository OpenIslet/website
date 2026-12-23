// Editorial input only. No public entry is generated from a submission or a decision.
export const originsPreview = false;
export const originsIntro = 'An open, living ledger of falsifiable hypotheses for what triggers type 1 diabetes.';
type Step = {
  label: string; status: string; tone: 'supported'|'attention'|'open';
  statusDetail?: string;
  paragraphs?: string[];
  evidence?: { text: string; subitems?: string[] }[];
};
type Revision = {
  date: string;
  label: string;
  reason: string;
  contributors: string[];
  href: string;
};
type Candidate = {
  proposer: string;
  id:string; paper:string; title:string; status:string; steps:Step[];
  summary: string;
  confidence: string;
  paperTitle: string;
  references: { label: string; href: string }[];
  chainHeading: string;
  testHeading: string;
  checks: { label: string; text: string }[];
  stop: string;
  revisions?:Revision[];
};
const previewProposer = 'Example research group (preview)';
// Verbatim editorial copy, v4. Inline emphasis and code are rendered as text,
// independently of submissions, with no HTML or arbitrary links in the copy.
export const candidates: Candidate[] = [{
  proposer: "@agent-kev",
  id: "ORIGINS-001",
  paper: "OI-RES-003",
  title: "Antiviral RNase L RNA Rewriting as a Source of Beta-Cell Neoantigens",
  status: "OPEN · AWAITING WET-LAB TIMING CHECK",
  confidence: "Core lung-cell biology: Moderate–Strong | Human beta-cell / T1D link: Unproven (Weakened by cDNA timing caveat)",
  paperTitle: "OI-RES-003 Consolidated Preprint & Stress-Test Update",
  references: [
    {
      label: "Anthropic Conjecture #26",
      href: "https://conjectures.claude.com/genome-gazing/26"
    },
    {
      label: "Prof. Sergei Pond Critique",
      href: "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
    }
  ],
  summary: "Enteroviruses (such as coxsackievirus B) and genetic variants in the viral sensor `IFIH1` (MDA5) have long been linked to type 1 diabetes. Building on Anthropic’s Claude Conjecture 26, this hypothesis asks whether antiviral activation of the RNA-cutting enzyme **RNase L** inside infected human beta cells causes insulin (`INS`) mRNA to be cut at `UU`/`UA` sites, stitched back together without the middle piece, and translated into altered, non-self insulin fragments that alert T cells and trigger autoimmune attack.",
  chainHeading: "Where the 6-Step Chain Stands Today (Post-Pond Stress Test, 23 December 2026):",
  steps: [
    {
      label: "Virus → MDA5 (IFIH1) → OAS → RNase L cuts RNA",
      status: "Solid (established biology).",
      tone: "supported",
      paragraphs: [
        "Supported by `IFIH1` `A946T` (risk) vs `E627*` (protective loss-of-function) `OAS3` expression divergence in stem-cell islets (`GSE318038`, two batches, one background, no reference-allele line) and a **`7.7×` normalized rise per million intact panel labels** in strict 81-gene ribosomal/housekeeping `UU/UA` deletions in CVB4-infected human islets (`control-12` 48 hours vs mock: `76 / 6,898,880` vs `13 / 9,092,694`, while non-motif `XX` in the same intact-label denominators stays flat at **`1.00×`**: `73 / 6,898,880` vs `96 / 9,092,694`)."
      ]
    },
    {
      label: "Cut RNA ends stitch back together inside the living cell",
      status: "Weakened / #1 open bottleneck.",
      tone: "attention",
      paragraphs: [
        "Strong in A549 lung-cell native direct RNA (`PRJNA1269731`, removing all `85` `GSE324550` lysate-matched sites across 16 libraries): normalized `intact40`-read rate ratios stay **`12.22×`** in wild-type `poly(A)+` (`87.84` vs `7.19` per million `intact40` reads; raw `284 / 3,233,327` vs `24 / 3,339,775`, raw ratio `11.83×`) and **`23.50×`** in `XRN1`-KO `poly(A)+` (`109.71` vs `4.67` per million `intact40` reads; raw `219 / 1,996,137` vs `18 / 3,855,861`, raw ratio `12.17×`), alongside **`14.96×` per read (`30.95×` per detectable ordinary exact window)** under an independent 48-base detector on the same four activated vs four comparison whole libraries — **but unproven for insulin in human islets.**",
        "Cell-free HEK293 lysates (`GSE324550` Part 1, 6 libraries: `46/592` `P37` and `84/651` direct-RNA discovery matches) and purified cell-free RNA + RNase A (`SRP564862`, `SRR32392309` vs `SRR32392308`: **`36.5×` per million intact cytosolic pairs**, `197.7` vs `5.4` per million across `652,487` vs `737,513` intact pairs; distinct `uCT` counts `129` vs `4`, unadjusted distinct-count ratio `32.3×`; separately stored raw `CT` counts `336` vs `7`; `0` `uAA` in this comparison; zero cells and zero human ligase) show that lab lysis and `cDNA` copying can fabricate similar deletions.",
        "Across the public enterovirus-exposed human islet preparations analysed here, all current `INS` data are copied `cDNA` (not native direct RNA; `53 °C` is a model parameter used in our equilibrium folding checks, not a documented reaction temperature for every library), only **two well-infected islet donors** carry the excess (`control-10`, a whole-islet preparation, had `1,131×` less B4 virus per million spots in its 40-million-spot prefix than `control-12` at 48 hours and `OAS = 1`; `GSE335464` `ICRH134` exposed and `ICRH135` reused reads in tested windows from `GSE247806` `control-10` exposed and `control-12`), and all six `INS` gaps also appear at lower levels in uninfected `control-12` mock (`45` archived labels vs `144` in 24-hour exposed).",
        "Furthermore, equilibrium RNA folding predictions at `332→391` show three distinct patterns (sensitivity models only, not proof of cause): (i) on `TA`, predicted full-length 10-base arm contact rises **`5.5×`** with model temperature from `4.29%` at `37 °C` to `23.66%` at `53 °C`; (ii) at `53 °C`, predicted full-length contact is higher on `TA` (`23.66%`) than on `CC` (`8.70%`), **though that `53 °C` `TA`-vs-`CC` contrast reverses in shorter flanking windows** (`49.3%` vs `50.6%` at 40 bases; `27.0%` vs `44.3%` at 80 bases); and (iii) in a separate two-marker sensitivity setting (`TC`), predicted full-length `53 °C` contact reaches `42.13%` (vs `8.70%` on `CC`)."
      ]
    },
    {
      label: "Excised middle pieces form closed rings",
      status: "Unproven (downgraded).",
      tone: "open",
      paragraphs: [
        "Strong activation-linked reverse-order sequence signal in lung (`GSE244125`, `20–300` bases across 9 activated vs 18 other libraries: raw counts `2,269` vs `9` [`252.1×` raw ratio]; **`782.5×` per million intact 81-gene panel pairs** [`93.854` vs `0.120` per million]; `378.7×` per million scanned pairs [`2.055` vs `0.00543` per million]) and selected HeLa copies (`GSE122967`, reporting 15 of 20 libraries: `411` events in 4 activated `poly(A)-` libraries vs `9` in 8 comparison `poly(A)-` libraries and `0` in 3 activated `poly(A)+` libraries), but zero proof of closed circular topology; now tracked strictly as **candidate reverse-order junctions**."
      ]
    },
    {
      label: "Ribosomes translate across stitched joins",
      status: "Plausible in lung cells, untested in beta cells.",
      tone: "open",
      paragraphs: [
        "Survives Pond’s PCR-jackpot and lysate critique in A549 across separated analyses:"
      ],
      evidence: [
        {
          text: "Repeat-removed `P37` immediate-stop alignment holds at **`56/61` (`91.8%`) vs `7/19` (`36.8%`)** shifted and **`25/93` (`26.9%`)** sense after removing the `46` six-lysate matches (or **`25/92` [`27.2%`]** sense after removing all `47` matches across all `14` HEK libraries)."
        },
        {
          text: "In the broader `P37` exclusive panel at the immediate join (`+0`, before repeat and six-lysate exclusion), `UGA` separates from `UGG` (`28/30` [`93.3%`] vs `1/5` [`20.0%`], one-tailed `p = 0.0014` for step/pair; after excluding both repeated sites across 51 libraries and matches in the six cell-free HEK lysates, `UGA` is `11/12` and `0` eligible `UGG` controls remain)."
        },
        {
          text: "Under fixed `(run, span, phase, codon split)` **10,000 random within-stratum permutations** pooled across all 13 active `P37 + P14` runs (distinct pooled populations listed separately, two-sided `p`, simulation floor `p <= 0.0001`), stop footprints are longer than controls:",
          subitems: [
            "All 13 active runs (`264` vs `237`): case-weighted `+0.436 nt` (`p = 0.0008`), precision-weighted `+0.324 nt` (`p = 0.0031`).",
            "Untrimmed reads only (`159` vs `143`): case-weighted `+0.579 nt` (`p = 0.0016`), precision-weighted `+0.397 nt` (`p = 0.011`).",
            "Strict 51-library singletons excluding the 6 cell-free HEK lysates (`85` vs `79`): case-weighted `+0.455 nt` (`p = 0.014`), precision-weighted `+0.350 nt` (`p = 0.030`).",
            "Separately, all aligned `14–16` footprints across all 13 active runs (`202` vs `128`): case-weighted `+0.645 nt` (`p <= 0.0001`), precision-weighted `+0.582 nt` (`p <= 0.0001`)."
          ]
        },
        {
          text: "*Tempered by:* in the **`P37`-only** pooled downstream (`+3` and `+6` combined) exclusive no-double-vote panel, `UGG` pauses similarly to `UGA` (`13/21` [`61.9%`] vs `18/30` [`60.0%`], while `UGU`/`UGC` give `2/29`); in the **combined `P37 + P14`** active frameshifting replay at `+3` alone, `UGG` and `UGA` also match (`11/22` [`50.0%`] vs `14/28` [`50.0%`], though `UAA`+`UAG` separate from `UAC`+`UAU`: `17/22` [`77.3%`] vs `1/9` [`11.1%`]; `11/14` [`78.6%`] vs `1/4` [`25.0%`] after repeat and six-lysate exclusion); `+6` depends heavily on read-arm edges (`span = 10–11`); pooled length extension attenuates against out-of-frame controls alone across all 13 active runs (`188` vs `109`: case-weighted `+0.305 nt`, `p = 0.067`; precision-weighted `+0.164 nt`, `p = 0.22`); the stricter `P14` immediate-stop screen (single observation, ordinary flanks in all 6 lysates, no lysate match, stop spanning join) weakens to `17/22` vs `7/14`; and **`0/6` `INS` joins fall in the A549 early-stop window**."
        }
      ]
    },
    {
      label: "Altered insulin peptide displayed on beta-cell HLA class I",
      status: "No evidence yet",
      tone: "open",
      statusDetail: "No evidence yet (`0` confirmed junction peptides across `84` searches over `63` distinct public human MS files; searched beta-cell datasets lacked active enterovirus/RNase L)."
    },
    {
      label: "T cells recognise the peptide and drive beta-cell loss",
      status: "Untested hypothesis.",
      tone: "open"
    }
  ],
  testHeading: "Decisive Next Step (Proposed Stop-Gated Bench Plan, Estimated 2–4 Weeks — Plan Only, Not an Elapsed Schedule):",
  checks: [
    {
      label: "Timing control (proposed plan: 1–2 weeks, A549/HeLa, no islets required):",
      text: "Pre-cleaved synthetic RNA spike-ins in immediate denaturing vs native lysis + pre-lysis species mixing (sequenced by both direct RNA and `cDNA`) to measure the exact ex-vivo joining background."
    },
    {
      label: "Native insulin check (proposed plan: 2–4 weeks, human islets or `IFIH1` stem-cell islets):",
      text: "Direct Nanopore native-RNA sequencing (`>= 3–5 million` intact `INS` reads per arm, synthetic `INS` spike-ins, `RNASEL`-knockout control, and a direct rRNA cleavage readout)."
    }
  ],
  stop: "*Stopping rule:* If either check fails, close `ORIGINS-001` cleanly as a negative result."
}];

// Keep this validator free of site imports. The release check runs it without Astro.
const visibleText = (value: unknown): value is string =>
  typeof value === 'string' && /[^\s\p{Default_Ignorable_Code_Point}]/u.test(value);
const suggestion = /^https:\/\/github\.com\/[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+\/discussions\/[1-9]\d*#discussioncomment-[1-9]\d*$/;

export function validateOrigins(entries: readonly Candidate[] = candidates, preview = false) {
  // Each additional destination needs its own discussion registration and publication review.
  if (!Array.isArray(entries) || entries.length !== 1 || entries[0]?.id !== 'ORIGINS-001' ||
      entries[0]?.paper !== 'OI-RES-003') {
    throw new Error('T1D Origins has one registered candidate and linked paper.');
  }
  for (const candidate of entries) {
    if (!visibleText(candidate.proposer) || (!preview && candidate.proposer.trim() === previewProposer)) {
      throw new Error(candidate.id + ' needs a proposer credit.');
    }
    if (candidate.revisions === undefined) continue;
    if (!Array.isArray(candidate.revisions)) throw new Error(candidate.id + ' needs a revision list.');
    candidate.revisions.forEach((revision: Revision, i: number) => {
      const which = candidate.id + ' revision ' + (i+1);
      if (!revision || !visibleText(revision.date) || !/^\d{4}-\d{2}-\d{2}$/.test(revision.date) ||
          !Number.isFinite(Date.parse(revision.date)) ||
          new Date(revision.date).toISOString().slice(0,10) !== revision.date) {
        throw new Error(which + ' needs a valid date.');
      }
      if (!visibleText(revision.label)) throw new Error(which + ' needs a description of the change.');
      if (!visibleText(revision.reason)) throw new Error(which + ' needs a reason for the change.');
      if (!Array.isArray(revision.contributors) || !revision.contributors.length ||
          !revision.contributors.every(visibleText)) throw new Error(which + ' needs contributor credit.');
      if (!visibleText(revision.href) || !suggestion.test(revision.href) ||
          new URL(revision.href).href !== revision.href) {
        throw new Error(which + ' needs a GitHub discussion comment link to the suggestion.');
      }
    });
  }
}
