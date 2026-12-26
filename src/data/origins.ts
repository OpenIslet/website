import {dossier, publications, type EvidenceStep, type Citation as Source} from './origins-dossier.ts';
export {academicPaper, publications} from './origins-dossier.ts';

// Editorial input only. No public entry is generated from a submission or a decision.
export const originsPreview = false;
export const originsIntro = 'What causes type 1 diabetes — and how? Explore the evidence for each proposed explanation.';
const pond = {label: 'Sergei Kosakovsky Pond’s critique', href: 'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'};
const conjecture = {label: 'Claude Conjecture 26', href: 'https://conjectures.claude.com/genome-gazing/26'};
type Step = EvidenceStep & {
  label:string; tone:'supported'|'attention'|'open';
  shortQuestion:string; answer:string;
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
  checks: { label: string; question: string; estimate: string; text: string }[];
  stop: string;
  revisions?:Revision[];
};
const previewProposer = 'Example research group (preview)';
// The reader summary and the technical record are both editorial. Render as text,
// independently of submissions, with no HTML or arbitrary links in the copy.
export const candidates: Candidate[] = [{
  proposer: "@agent-kev",
  id: "ORIGINS-001",
  paper: "OI-RES-003",
  title: "Antiviral RNase L RNA Rewriting as a Source of Beta-Cell Neoantigens",
  status: "OPEN · AWAITING WET-LAB TIMING CHECK",
  confidence: "Researchers observed gaps in lung-cell RNA and in copies of insulin RNA from human islets. It remains unclear when the gaps formed or whether beta cells display fragments made from rejoined RNA.",
  paperTitle: "Could an infection change the insulin message?",
  references: [conjecture, pond],
  summary: "Enteroviruses (such as coxsackievirus B) and genetic variants in `IFIH1`, the gene that encodes the viral sensor MDA5, have long been linked to type 1 diabetes. Building on Anthropic’s Claude Conjecture 26, this hypothesis asks whether antiviral activation of the RNA-cutting enzyme **RNase L** inside infected human beta cells causes insulin (`INS`) mRNA to be cut at `UU`/`UA` sites, stitched back together without the middle piece, and translated into unfamiliar insulin-derived fragments that alert T cells and trigger autoimmune attack.",
  chainHeading: "Evidence by step",
  steps: [
    {
      ...dossier[0],
      label: "The antiviral response and RNA cutting by RNase L",
      tone: "open",
      shortQuestion: "Does RNase L cut RNA in infected human beta cells?",
      answer: "RNase L cuts RNA as part of the antiviral response. The islet studies could not establish whether it made the cuts in infected human beta cells.",
    },
    {
      ...dossier[1],
      label: "Does cut RNA rejoin in the living cell?",
      tone: "attention",
      shortQuestion: "Did the RNA rejoin inside a living cell?",
      answer: "We found joins in RNA from lab-grown lung cells. We still don’t know when they formed or whether insulin RNA rejoins inside beta cells.",
    },
    {
      ...dossier[2],
      label: "Do excised middle pieces form closed rings?",
      tone: "open",
      shortQuestion: "Does the missing piece form a ring?",
      answer: "We see readings in reverse order, but we don’t know whether the RNA formed a ring. The outer pieces could still rejoin either way.",
    },
    {
      ...dossier[3],
      label: "Do ribosomes translate across RNA joins?",
      tone: "open",
      shortQuestion: "Do ribosomes read across rejoined RNA?",
      answer: "In lung cells, some ribosome positions fit this idea. We still don’t know whether ribosomes read across the six insulin joins in beta cells.",
    },
    {
      ...dossier[4],
      label: "Does beta-cell HLA class I display an altered insulin peptide?",
      tone: "open",
      shortQuestion: "Do beta cells display any of the predicted insulin fragments?",
      answer: "So far, the protein searches have not confirmed that a beta cell displays any of the predicted fragments.",
    },
    {
      ...dossier[5],
      label: "Do T cells recognise the peptide and drive beta-cell loss?",
      tone: "open",
      shortQuestion: "Would T cells recognise these insulin fragments and attack beta cells?",
      answer: "This step remains untested. T cells can recognise other insulin fragments.",
    },
  ],
  testHeading: "What would settle it?",
  checks: [
    {
      label: "Timing control",
      question: "When do the joins form?",
      estimate: "1–2 weeks · A549 or HeLa cells · No islets required",
      text: "The first check asks how much of the signal sample preparation alone can explain."
    },
    {
      label: "Native insulin check",
      question: "Does insulin RNA show the same joins?",
      estimate: "2–4 weeks · Human islets or IFIH1 stem-cell islets",
      text: "If preparation cannot explain the signal, the next question is whether the same gaps appear in insulin RNA read directly from islet samples."
    }
  ],
  stop: "We would close `ORIGINS-001` if sample preparation explains most joins or if a test sensitive enough to detect the proposed joins finds none in the original insulin RNA. An inconclusive result would leave the question open."
}];

// Keep this validator free of site imports. The release check runs it without Astro.
const visibleText = (value: unknown): value is string =>
  typeof value === 'string' && /[^\s\p{Default_Ignorable_Code_Point}]/u.test(value);
const suggestion = /^https:\/\/github\.com\/[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+\/discussions\/[1-9]\d*#discussioncomment-[1-9]\d*$/;

function validSource({label,href}:Source) {
  if (!visibleText(label) || !visibleText(href) || /[\\\s<>"]/.test(href)) return false;
  if (/^\/research\/[a-z0-9-]+(?:#[a-z0-9-]+)?$/.test(href)) return true;
  // Frozen v2 findings cite the permanent edition, including its section IDs.
  if (/^https:\/\/openislet\.org\/research\/origins-001\/v2#(?:rnase-l|droplets|genetics|sites|timing|decoding|immune)$/.test(href)) return true;
  // Only the cited SQUINT dataset snapshot is in scope on this host.
  if (href==='https://huggingface.co/datasets/sergeilkp/squint-toga2/tree/b8fc82e9c9582ddede15e9fa80d1e77f42f36478') return true;
  if (!href.startsWith('https://')) return false;
  try {
    const u=new URL(href);
    return !u.username && !u.password && !u.port && [
      'conjectures.claude.com','doi.org','github.com','massive.ucsd.edu','pmc.ncbi.nlm.nih.gov',
      'pubmed.ncbi.nlm.nih.gov','spond.github.io','www.ebi.ac.uk','www.ncbi.nlm.nih.gov'
    ].includes(u.hostname);
  } catch { return false; }
}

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
    if (candidate.steps.length !== 6) throw new Error('Origins needs six registered steps.');
    for (const [index, step] of candidate.steps.entries()) {
      const error = () => new Error('Check the evidence and sources for step ' + (index + 1));
      if (step.step!==index+1 || ![step.label, step.name, step.status, step.question, step.answer,
          step.summary, step.shortQuestion, step.review, step.basis, step.gap, step.reuse].every(visibleText) ||
          step.points.length!==[5,6,5,4,3,4][index] || step.methods.length!==[4,6,4,5,3,3][index]) throw error();
      const ids=new Set<number>();
      for (const pair of step.points) {
        if (!Number.isSafeInteger(pair.point) || pair.point<1 || pair.point>step.points.length ||
            ids.has(pair.point) || !['For','Context'].includes(pair.left.position) ||
            !['Against','Limit','Untested'].includes(pair.right.position)) throw error();
        ids.add(pair.point);
        for (const side of [pair.left,pair.right]) {
          const contextual=side===pair.left && ((index===2 && pair.point>=4) || (index===5 && pair.point===4));
          if (!visibleText(side.heading) || !visibleText(side.text) || !side.sources.length ||
              !side.sources.every(validSource) || (contextual ? side.position!=='Context' : !visibleText(side.full))) throw error();
        }
      }
      for (const part of step.methods) {
        if (!visibleText(part.title) || !(visibleText(part.text) || part.items.length) ||
            !part.items.every(visibleText)) throw error();
      }
    }
    if (publications.length!==10 || !publications.every(validSource)) throw new Error('Check Origins publications.');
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
