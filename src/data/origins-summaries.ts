// Shared by the reader page and the connector. References use the stable
// finding numbers, even when a finding moves to another claim.
import { claims } from './origins-claims.ts';
import { dossier } from './origins-dossier.ts';

type Paragraph = { text: string; refs: string[] };
type Summary = { step: number; paragraphs: Paragraph[]; context: Paragraph };
type ClaimNote = { text: string; refs: { label: string; href: string }[] };

export const evidenceHref = (ref: string, n: number) => ref === 'methods'
  ? '#ORIGINS-001-step-' + n + '-methods'
  : '#ORIGINS-001-finding-' + ref.slice(1).replace('.', '-');

export const summaries: Summary[] = [
  {
    step: 1,
    paragraphs: [
      {
        text: "RNase L cuts RNA during the antiviral response, often just after the letter pairs UU or UA. In lung and HeLa cell lines, disabling the RNase L gene sharply reduced the number of RNA gaps with these sequence features. A few gaps persisted, so the sequence alone cannot identify the enzyme.",
        refs: ["E1.1a", "E1.3a", "E1.7b"],
      },
      {
        text: "In one donor’s pancreatic islets, the rate of these gaps across 81 genes rose 7.7-fold after exposure to coxsackievirus B4. Other gaps remained stable. In a second donor with high viral levels, the estimated increase was 1.34-fold (95% confidence interval 0.44–4.23), compatible with no change.",
        refs: ["E1.14a", "E1.2b", "methods"],
      },
      {
        text: "Insulin gaps and gaps in RNA encoding ribosomal proteins occurred together more often than expected in two studies. Individual droplets can contain material from several cells, and other gaps also clustered. The islet data therefore suggest antiviral RNA cutting but cannot establish that RNase L cut insulin RNA in infected beta cells.",
        refs: ["E1.15a", "E1.16a", "E1.15b", "E1.16b", "E1.1b"],
      },
    ],
    context: {
      text: "A separate study compared two IFIH1 variants in stem-cell islets from one donor. Of the three antiviral messages compared per cell, only OAS3 was more abundant in the higher-risk line in all 16 comparisons.",
      refs: ["E1.10a", "E1.10b", "E1.4b"],
    },
  },
  {
    step: 2,
    paragraphs: [
      {
        text: "After excluding 85 sites also seen in broken-cell extracts, direct RNA sequencing found a 12.22-fold higher gap rate in activated wild-type lung cells than in controls. This comparison covered RNA with a poly(A) tail. A second analysis found the same pattern in the same samples.",
        refs: ["E2.1a", "E2.14b", "E2.12b"],
      },
      {
        text: "In two independent human islet studies, the same six gaps occurred more often in DNA copies of insulin RNA after viral exposure. One donor per study accounted for the clearest increases. In one donor at 48 hours, the combined gap rate was 1.93 times the control rate. All six gaps also appeared in controls.",
        refs: ["E2.2a", "E2.2b", "E2.27a", "E2.22b", "E2.55b"],
      },
      {
        text: "Similar gaps can arise after cells are broken open. The extracts contained too little insulin RNA to test these six sites. Direct sequencing rules out errors confined to DNA copying, but it cannot date a join. The virus-exposed islet studies relied on DNA copies. Direct readings from unexposed beta cells found no convincing match and could have missed rare events. Whether insulin RNA rejoined in living beta cells remains open.",
        refs: ["E2.1b", "E2.17b", "E2.16a", "E2.55b", "E2.54a", "E2.54b"],
      },
    ],
    context: {
      text: "The two lung analyses used the same samples. The coxsackievirus B3 and B4 studies involved different donors. Two B4 archives shared some readings, so those readings count only once.",
      refs: ["E2.14b", "E2.2b", "E2.46b", "E2.49b"],
    },
  },
  {
    step: 3,
    paragraphs: [
      {
        text: "When an excised RNA fragment forms a ring, sequencing across the new junction can reveal its ends in reverse order. Across 81 genes, nine lung-cell samples with active RNase L yielded 2,269 reverse-order readings, compared with nine in 18 controls. The rate in each active sample exceeded that in every control.",
        refs: ["E3.1a", "E3.6a"],
      },
      {
        text: "If the two remaining ends also rejoin, the same sample may contain a matching forward gap. A smaller analysis found none at 35 sites involving longer fragments. The full analysis across nine active samples found 25 matches at 24 distinct sites. The two signals came from separate read pairs.",
        refs: ["E3.5a", "E3.5b", "methods"],
      },
      {
        text: "In activated HeLa cells, reverse-order readings clustered in RNA without tails. Linear fragments can also lose their tails, and copying errors can mimic a circular junction. Neither candidate insulin junction in a beta-cell line matched the six islet gaps. Physical closure remains unconfirmed.",
        refs: ["E3.2a", "E3.2b", "E3.12b", "E3.3b"],
      },
    ],
    context: {
      text: "The smaller screen and the full analysis cover different sets of sites in overlapping data. The rest of the proposed mechanism does not require a ring.",
      refs: ["E3.5b", "E3.3b"],
    },
  },
  {
    step: 4,
    paragraphs: [
      {
        text: "Ribosomes read RNA in groups of three letters. In a human lung cell line, ribosome positions aligned with predicted stops in 199 of 241 patterns in the expected reading frame, compared with 59 of 234 in a shifted frame. The difference persisted when the analysis was restricted to stops spanning a join.",
        refs: ["E4.5a", "E4.2a", "E4.7b"],
      },
      {
        text: "Some control joins also showed alignment. One triplet beyond the join, the stop signal UGA and the instruction to continue UGG had identical alignment rates across the combined datasets (14 of 28 and 11 of 22, respectively). Ribosomes protected slightly longer RNA fragments at stops overall, but the difference was unclear in the two calibrated runs.",
        refs: ["E4.4b", "E4.1b", "E4.3a", "methods"],
      },
      {
        text: "These patterns are consistent with ribosomes reading across some joins in lung cells. Pausing alone cannot establish that a protein formed. None of the six proposed insulin joins creates the early stop required for this comparison, and equivalent measurements were unavailable in infected human islets.",
        refs: ["E4.5b", "E4.2b"],
      },
    ],
    context: {
      text: "Repeating the analysis with different filters tests its sensitivity. All these stop comparisons concern lung cells. None of the six insulin joins was eligible.",
      refs: ["E4.7b", "E4.2b"],
    },
  },
  {
    step: 5,
    paragraphs: [
      {
        text: "HLA class I molecules display short protein fragments on the cell surface. Six of the 16 insulin fragments ranked highly by a prediction model spanned a proposed RNA join. Those rankings cannot establish that beta cells produced or displayed the fragments.",
        refs: ["E5.1a", "E5.4b", "E5.2a"],
      },
      {
        text: "Across 84 searches of 63 distinct human data files, no fragment crossing a join was confirmed. In the first 29 files, relaxing the threshold yielded 13 possible matches alongside 12 matches to deliberately incorrect sequences. An unusual fragment detected in 14 of 16 beta-cell runs could come from reading an intact RNA message differently.",
        refs: ["E5.1b", "E5.12a", "E5.12b", "E5.2a", "E5.13b"],
      },
      {
        text: "The virus-exposed beta-cell study detected ordinary insulin fragments. It sampled the cells at six hours and recovered few fragments overall. The deeper studies used cells without viral exposure. Rare fragments or ones appearing later could have escaped detection.",
        refs: ["E5.9a", "E5.3a", "E5.2b"],
      },
    ],
    context: {
      text: "The 84 searches cover 63 distinct files. An intact message can explain one unusual fragment. This example cannot confirm the proposed joins.",
      refs: ["E5.1b", "E5.2a", "E5.13b"],
    },
  },
  {
    step: 6,
    paragraphs: [
      {
        text: "Human T cells can recognise INS-DRiP, an unusual insulin product made by reading the RNA differently. One predicted fragment shares six amino acids with it, but T cells may recognise a different part. Even healthy people can have T cells that recognise unusual beta-cell fragments.",
        refs: ["E6.5a", "E6.5b", "E6.6a", "E6.6b", "E6.1b"],
      },
      {
        text: "Five of nine donors with several islet autoantibodies but no clinical diabetes had unusually high levels of HLA class I in some islets. Measuring these molecules cannot reveal which fragments they displayed. Direct viral damage could also explain beta-cell loss.",
        refs: ["E6.9a", "E6.9b", "E6.3b"],
      },
      {
        text: "In a trial of 96 young people with recently diagnosed type 1 diabetes, the antiviral group had a higher average C-peptide response at one year. This difference in insulin production was unclear at two and three years. None of the reviewed studies tested whether T cells recognised the proposed fragments or killed beta cells displaying them.",
        refs: ["E6.11a", "E6.11b", "E6.1b", "E6.12b"],
      },
    ],
    context: {
      text: "The trial followed the same participants over time. The genetic and clinical studies address related risks, without identifying the proposed target.",
      refs: ["E6.11b", "E6.2a", "E6.3b"],
    },
  },
];

export const claimNotes: Record<string, ClaimNote> = {
  '1.2': {
    text: "E1.2a and E1.14a describe the same 7.7-fold increase. Count it once when comparing donors. The observation at seven insulin sites in E1.2a comes from the separate coxsackievirus B3 study.",
    refs: [],
  },
  '2': {
    text: "The purified RNA result below concerns a different class of gaps. See 2.7 for matching positions in extracts and 2.22 for mixed samples.",
    refs: [{"label": "2.7 for matching positions in extracts", "href": "#ORIGINS-001-claim-2-7"}, {"label": "2.22 for mixed samples", "href": "#ORIGINS-001-claim-2-22"}],
  },
  '2.2': {
    text: "Other insulin gaps also increased. A broader change in the sample (E2.28b) could explain part of the increase.",
    refs: [{"label": "broader change in the sample (E2.28b)", "href": "#ORIGINS-001-finding-2-28b"}],
  },
  '2.3': {
    text: "In E2.3b the flat comparisons challenge consistency. The missing measurements in beta cells leave a separate question open.",
    refs: [],
  },
  '2.7': {
    text: "Finding a similar pattern outside living cells supports this narrower claim and weakens the case for joining inside living cells.",
    refs: [],
  },
  '2.12': {
    text: "The B3 and B4 studies involved different donors. One donor accounted for the clearest increase in each study. Some readings appear in both B4 archives, so they count only once.",
    refs: [],
  },
  '2.18': {
    text: "The 18 matched pairs came from 14 sample sets. Four donors contributed to two comparisons each.",
    refs: [{"label": "18 matched pairs", "href": "/research/islet-gaze-conjecture-26-evidence#other-ways-a-cell-can-come-under-stress"}, {"label": "14 sample sets", "href": "#ORIGINS-001-step-1-methods-3"}],
  },
  '2.22': {
    text: "Researchers saw 24 joins against 5.33 expected. Closer matching raised the expected count to 19.58. In the data set aside to check the result, they saw 15 against 13 expected with closer matching. Mixed-species counts",
    refs: [{"label": "Mixed-species counts", "href": "#ORIGINS-001-step-2-methods-2"}],
  },
  '3.5': {
    text: "This claim covers the smaller follow-up only. The full analysis reported 25 matches across 24 distinct sites.",
    refs: [{"label": "full analysis", "href": "#ORIGINS-001-step-3-methods-1"}],
  },
  '4.1': {
    text: "E4.2a and E4.6a report the same counts. A similar pattern in control joins (E4.4b) weakens the case that the alignment is specific to the proposed mechanism.",
    refs: [{"label": "control joins (E4.4b)", "href": "#ORIGINS-001-finding-4-4b"}],
  },
  '5.3': {
    text: "The two accounts of a match in 14 of 16 files describe the same observation.",
    refs: [],
  },
  '5.4': {
    text: "In untreated human islets (PXD045211), 63 of 170 eligible ordinary insulin readings passed the check in the first paper. The follow-up recovered 78 of 82 reference readings of ordinary nine-amino-acid insulin fragments in a beta-cell line (PXD045265). Neither count measures detection of the proposed altered fragments.",
    refs: [{"label": "first paper", "href": "#ORIGINS-001-finding-5-7b"}, {"label": "follow-up", "href": "#ORIGINS-001-finding-5-8a"}],
  },
  '5.5': {
    text: "The search counts clarify E5.1b and E5.14b. The 18-file subgroup had one possible match and one match to a deliberately incorrect sequence (a decoy). The two decoy matches refer to the RNL_CIRC group across all 55 searches in the second round. No fragment spanning a join was confirmed.",
    refs: [{"label": "search counts", "href": "#ORIGINS-001-step-5-methods-2"}],
  },
  '6.6': {
    text: "The evolutionary study in E6.4b concerns RNA repair. It did not test whether human T cells recognise the proposed fragments.",
    refs: [{"label": "E6.4b", "href": "#ORIGINS-001-finding-6-4b"}],
  },
};

// Keep the plain text available in full. The page renders only text nodes and links.
export function claimNoteParts(id: string): { text: string; href?: string }[] {
  if (!Object.hasOwn(claimNotes, id)) return [];
  const { text, refs } = claimNotes[id];
  const parts: { text: string; href?: string }[] = [];
  let cursor = 0;
  for (const { label, href } of refs) {
    const start = text.indexOf(label, cursor);
    if (start < 0 || !label.trim()) throw Error('Check note label for claim ' + id);
    if (start > cursor) parts.push({ text: text.slice(cursor, start) });
    parts.push({ text: label, href });
    cursor = start + label.length;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}

const targets = new Set<string>();
if (summaries.length !== dossier.length) throw Error('Check Origins summary coverage');
for (const [i, { step, paragraphs, context }] of summaries.entries()) {
  const valid = new Set(['methods']);
  for (const c of claims.filter(c => c.id.split('.')[0] === String(step))) {
    targets.add('#ORIGINS-001-claim-' + c.id.replace('.', '-'));
    for (const f of [...c.for, ...c.against, ...c.notes]) {
      valid.add('E' + f.ref);
      targets.add('#' + f.anchor);
    }
  }
  dossier[i].methods.forEach((_, n) => targets.add(evidenceHref('methods', step) + '-' + (n + 1)));
  if (step !== dossier[i].step || !paragraphs.length ||
      [...paragraphs, context].some(p => !p.text.trim() || !p.refs.length ||
        p.refs.length !== new Set(p.refs).size || p.refs.some(ref => !valid.has(ref)))) {
    throw Error('Check Origins summary and evidence links for step ' + step);
  }
}
for (const [id, note] of Object.entries(claimNotes)) {
  if (!claims.some(c => c.id === id) || !note.text.trim() ||
      note.refs.some(r => !targets.has(r.href) && !/^\/research\/[a-z0-9-]+(?:#[a-z0-9-]+)?$/.test(r.href))) {
    throw Error('Check Origins note and links for claim ' + id);
  }
  claimNoteParts(id);
}
