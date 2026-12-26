import { methodNumber } from './origins-reference.ts';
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
        text: "In one donor’s islets, the gap rate across 75 genes rose 3.57-fold at 24 hours and 5.95-fold at 48 hours after exposure to coxsackievirus B4. Inflammatory signals alone raised it 2.43-fold. A separate count across 81 genes in the same donor gave a 7.7-fold rise at 48 hours, while a control pattern stayed flat. In another donor, the 75-gene estimate was 2.47-fold in one sequencing lane for gaps of at least 15 bases (p = 0.033). In a second lane, an unpublished check limited gaps to 15–120 bases and gave a 1.19-fold estimate. The second lane’s 81-gene estimate was compatible with no change (1.34-fold, 95% confidence interval 0.44–4.23). The rate fell in a donor with little virus.",
        refs: ["E1.2a", "E1.14a", "E1.2b", "methods"],
      },
      {
        text: "The six insulin gaps remained rare in whole islets under non-viral stress, even when gaps in other genes increased. In one separate comparison of isolated nuclei, two gaps with ambiguous positions accounted for a rise in insulin matches. The other four sites fell from 21 matches to 18 combined and from 19 to 9 with a stricter quality filter.",
        refs: ["E1.5a", "E1.5b"],
      },
      {
        text: "Insulin gaps and gaps in messages for ribosomal proteins occurred together more often than expected in two studies. Other gaps also clustered, and droplets can contain material from multiple cells. None of the islet studies directly established that RNase L cut insulin RNA in infected beta cells.",
        refs: ["E1.15a", "E1.16a", "E1.15b", "E1.16b", "E1.1b"],
      },
    ],
    context: {
      text: "In stem-cell islets from one donor, the higher-risk IFIH1 line had higher shares of OAS3, OAS1 and RNASEL messages in all 16 comparisons, even after excluding insulin RNA from the total. When counted per insulin-rich profile, OAS3 was higher in all 16 pairs and the other two in 15 each. Differences were present at rest. The gap between lines for OAS3 narrowed after B3 exposure. Another antiviral message, IRF7, was usually lower in the higher-risk line. The study lacked a reference line and its probes could not detect RNA gaps.",
      refs: ["E1.10a", "E1.10b", "E1.4b"],
    },
  },
  {
    step: 2,
    paragraphs: [
      {
        text: "After excluding 85 sites also seen in broken-cell extracts, direct RNA sequencing found a 12.22-fold higher gap rate in activated wild-type lung cells than in controls. This comparison covered RNA with a poly(A) tail. A second method also found an increase across the same study’s whole RNA libraries before those exclusions.",
        refs: ["E2.12a", "E2.14a", "E2.14b"],
      },
      {
        text: "In two human islet studies, the same six gaps occurred more often in DNA copies of insulin RNA after viral exposure. One donor per study accounted for the clearest increases. In one donor at 48 hours, the combined gap rate was 1.93 times the control rate. All six gaps also appeared in controls. Two other B4 donors did not confirm the increase.",
        refs: ["E2.2a", "E2.2b", "E2.27a", "E2.22b", "E2.55b"],
      },
      {
        text: "Similar gaps can arise after cells are broken open. The extracts had no detectable ordinary insulin RNA at the six sites, so they could not test those joins. Direct sequencing rules out errors confined to DNA copying, but it cannot date a join. The virus-exposed islet studies relied on DNA copies. Direct readings from unexposed beta cells found no convincing match and could have missed rare events. Whether insulin RNA rejoined in living beta cells remains open.",
        refs: ["E2.1b", "E2.17b", "E2.16a", "E2.16b", "E2.55b", "E2.54a", "E2.54b"],
      },
      {
        text: "A comparison across mammals challenged the idea that cells evolved a dedicated pathway for rejoining RNA after RNase L cuts it. The repair proteins also serve other functions. This comparison leaves open the possibility of occasional joins.",
        refs: ["E6.4b", "E6.4a"],
      },
    ],
    context: {
      text: "The lung analyses in PRJNA1269731 reuse the same libraries. A separate A549 study used different samples. Separate laboratories studied coxsackievirus B3 and B4. Whether any donor contributed to both studies remains unknown. Two B4 archives share reads in the sections checked. Count shared observations once.",
      refs: ["E2.14b", "E2.3b", "E2.2b", "E2.46b", "E2.49b"],
    },
  },
  {
    step: 3,
    paragraphs: [
      {
        text: "A ring can produce an RNA reading in which the end of a fragment appears before its beginning. A straight molecule with a repeated segment could also explain that pattern. Across 81 genes, nine lung-cell samples with active RNase L yielded 2,269 such readings with the expected letters at both ends. The 18 comparison samples yielded nine. The rate per intact read pair was higher in every active sample than in any comparison sample.",
        refs: ["E3.1a", "E3.1b", "E3.6a"],
      },
      {
        text: "If the two outer pieces rejoin, a matching forward gap may also appear. A smaller screen found no match in the same sample at any of 35 sites spanning longer fragments. The full study allowed mixed ends (AA+AB) and found matches in 25 sample and site combinations across 24 distinct sites. Separate read pairs carried the two signals, so the study could not trace them to the same molecule.",
        refs: ["E3.5a", "E3.5b", "methods"],
      },
      {
        text: "In activated HeLa cells, reverse-order readings with both expected ends clustered in RNA depleted of tails. Linear fragments can also lack tails, and copying errors can mimic a ring. In the EndoC-βH1 beta-cell line, a viral RNA mimic and a live virus each increased the rate of reverse-order readings. Neither of the two insulin candidates after the mimic matched any of the six original gaps in human islets. Physical closure remains unconfirmed.",
        refs: ["E3.2a", "E3.2b", "E3.3a", "E3.3b", "E3.14a"],
      },
    ],
    context: {
      text: "The smaller screen and full analysis reused samples but covered mostly different sites. Only two of the 35 sites in the smaller screen fell within the full study’s 81-gene panel. The outer pieces could rejoin even if the middle piece never forms a ring.",
      refs: ["E3.5b", "E3.15a", "E3.15b", "methods"],
    },
  },
  {
    step: 4,
    paragraphs: [
      {
        text: "In a human lung cell line, ribosome positions aligned with predicted stops in 199 of 241 fragment patterns in the expected reading frame, compared with 59 of 234 in a shifted frame. When the stop had to cross the join, the counts were 164 of 197 and 56 of 221. A separate set of seven active libraries also showed a difference, although a stricter check was less conclusive.",
        refs: ["E4.2a", "E4.7a", "E4.8b"],
      },
      {
        text: "At the join, 28 of 30 footprints aligned with the stop signal UGA, compared with 1 of 5 for UGG, which lets reading continue. Closer matching left few comparisons. In two calibrated runs, 33 of 49 predicted stops and 11 of 86 controls aligned at the most common position for ordinary stops. A model based on ordinary stops accounted for which positions were visible in each read. Across three adjacent positions, 43 of 49 predicted stops aligned, close to the 42.97 expected. Only 20 of the 60 controls in the calibration range aligned, compared with 50.20 expected.",
        refs: ["E4.1a", "E4.10b"],
      },
      {
        text: "One triplet beyond the join, UGA and UGG aligned equally often (14 of 28 and 11 of 22). Fragments at predicted stops averaged less than one base longer than controls in the pooled analysis. The difference was uncertain in the two calibrated runs.",
        refs: ["E4.1b", "E4.3a", "E4.3b"],
      },
      {
        text: "After activation, samples collected with several ribosomes had more gaps per intact RNA reading. Yet only three of seven recurring nuclear sites appeared in these samples, close to the 2.36 expected from read depth. Pond found staggered starts in none of 29 repeated groups. Even control joins with other sequence patterns aligned more often in frame (50 of 60 against 34 of 111).",
        refs: ["E4.9a", "E4.4b"],
      },
      {
        text: "These patterns are consistent with ribosomes reading across some joins in lung cells. Pausing alone cannot establish that a protein formed. None of the six proposed insulin joins creates the early stop required for this test. Comparable measurements in infected human islets were unavailable.",
        refs: ["E4.5b", "E4.19b", "E4.2b"],
      },
    ],
    context: {
      text: "The footprint comparisons reuse lung-cell samples. A separate human islet study counted 17 possible new stops in 105 RNA gaps, close to the number expected from the sequence. It did not measure ribosome pauses. Direct RNA reads matched none of 38 downstream sites, although coverage was limited. In four flu runs, Pond found no exclusive coding joins with the expected letters against 47 others. The starting RNA sample had few qualifying gaps.",
      refs: ["E4.7b", "E4.20a", "E4.20b", "E4.4a", "E4.14a", "E4.14b"],
    },
  },
  {
    step: 5,
    paragraphs: [
      {
        text: "HLA class I molecules display short protein fragments on the cell surface. Six of the 16 insulin fragments ranked highly by a prediction model spanned a proposed RNA join. Those rankings cannot establish that beta cells produced or displayed the fragments.",
        refs: ["E5.1a", "E5.4b"],
      },
      {
        text: "Across 84 searches of 63 human files, no fragment crossing a join was confirmed. In the first 29 files, a looser threshold yielded 13 possible matches and 12 matches to deliberately incorrect sequences. In the second round, a search for backwards joins found one weak lead and two decoys. The lead remained unconfirmed. An unusual fragment found in 14 of 16 beta-cell files could come from reading intact RNA in a different frame.",
        refs: ["E5.1b", "E5.12a", "E5.12b", "E5.14a", "E5.14b", "E5.2a", "E5.13b"],
      },
      {
        text: "The virus-exposed beta-cell study detected ordinary insulin fragments at six hours, but recovered few fragments overall. Deeper beta-cell and islet studies lacked viral exposure. Searches in infected intestinal and lung cells did not confirm a fragment crossing a join. A rare fragment in beta cells or one appearing later could have escaped detection.",
        refs: ["E5.9a", "E5.9b", "E5.3a", "E5.3b", "E5.2b"],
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
        text: "Human T cells can recognise unusual insulin products made by other routes. A predicted fragment from one RNA join matches six of nine amino acids in a known T-cell target, INS-DRiP. Fragments predicted from two other joins resemble ordinary insulin. Resemblance cannot establish recognition. Healthy donors also had naïve CD8+ T cells that recognised other beta-cell fragments.",
        refs: ["E6.1a", "E6.6a", "E6.6b", "E6.7a", "E6.7b", "E6.12b"],
      },
      {
        text: "In TEDDY, prolonged shedding of enterovirus B in stool was associated with persistent islet autoantibodies. When researchers counted even a single detection, the groups looked similar. Neither result locates the virus in the pancreas. In a separate study, five of nine donors with multiple autoantibodies and no clinical diabetes had unusually high HLA class I levels in at least one islet. The fragments on those molecules were unknown.",
        refs: ["E6.8a", "E6.8b", "E6.9a", "E6.9b"],
      },
      {
        text: "A trial of 96 young people found a higher average C-peptide response in the antiviral group at one year. This group also started with a higher average. The difference was unclear at two and three years. The trial began after diagnosis. None of the studies reviewed tested whether T cells recognised the proposed fragments or killed beta cells displaying them.",
        refs: ["E6.11a", "E6.11b", "E6.1b"],
      },
    ],
    context: {
      text: "Diabetes risk is associated with IFIH1, TYK2, INS and HLA. Two RNASEL markers showed little association and two OAS1 markers gave inconclusive results. The RNA tags in one mixed sample cannot identify inherited risk. Direct viral damage could also contribute to beta-cell loss.",
      refs: ["E6.2a", "E6.2b", "E6.3b"],
    },
  },
];

export const claimNotes: Record<string, ClaimNote> = {
  '1.1': {
    text: "E1.1a and E1.6a describe the same biological pathway. E1.7a explains how the sequence pattern was defined.",
    refs: [{"label": "E1.1a", "href": "#ORIGINS-001-finding-1-1a"}, {"label": "E1.6a", "href": "#ORIGINS-001-finding-1-6a"}, {"label": "E1.7a", "href": "#ORIGINS-001-finding-1-7a"}],
  },
  '1.2': {
    text: "E1.2a summarises the same donor and comparisons detailed in E1.12a and E1.14a. The 75-gene and 81-gene panels overlap. Both time points share a control without a stated time. The two lanes in E1.2b also come from a single donor, two-lane preparation A.",
    refs: [{"label": "E1.2a", "href": "#ORIGINS-001-finding-1-2a"}, {"label": "E1.12a", "href": "#ORIGINS-001-finding-1-12a"}, {"label": "E1.14a", "href": "#ORIGINS-001-finding-1-14a"}, {"label": "E1.2b", "href": "#ORIGINS-001-finding-1-2b"}],
  },
  '1.3': {
    text: "The 27 lung-cell samples in E1.3a include the four in E1.8a. The direct RNA samples in E1.9a compare activation with a control. Neither lacked RNase L. E1.9b explains how later searches reused them.",
    refs: [{"label": "E1.3a", "href": "#ORIGINS-001-finding-1-3a"}, {"label": "E1.8a", "href": "#ORIGINS-001-finding-1-8a"}, {"label": "E1.9a", "href": "#ORIGINS-001-finding-1-9a"}, {"label": "E1.9b", "href": "#ORIGINS-001-finding-1-9b"}],
  },
  '1.4': {
    text: "E1.4a, E1.10a and E1.11a describe the same 16 comparisons. E1.4b and E1.11b describe shared limits of that study. The diabetes associations in Methods 1 do not measure enzyme activity.",
    refs: [{"label": "E1.4a", "href": "#ORIGINS-001-finding-1-4a"}, {"label": "E1.10a", "href": "#ORIGINS-001-finding-1-10a"}, {"label": "E1.11a", "href": "#ORIGINS-001-finding-1-11a"}, {"label": "E1.4b", "href": "#ORIGINS-001-finding-1-4b"}, {"label": "E1.11b", "href": "#ORIGINS-001-finding-1-11b"}, {"label": "Methods 1", "href": "#ORIGINS-001-step-1-methods-1"}],
  },
  '1.5': {
    text: "Only ten insulin matches were available. The 95% confidence interval for the rate ratio, 0.03–1.68, includes an increase. The search could miss one spelling at position 400. Methods 3 covers other genes, including a separate 2.43-fold rise in ribosomal gaps with inflammatory signals alone.",
    refs: [{"label": "Methods 3", "href": "#ORIGINS-001-step-1-methods-3"}],
  },
  '1.6': {
    text: "The seven comparisons reuse the 24-hour B4 sample in claim 1.2. They compare the 5′ ends of DNA copies made during template switching. The original RNA cuts were not measured directly. A change in the balance between neighbours does not establish that either count fell. See Methods 2.",
    refs: [{"label": "claim 1.2", "href": "#ORIGINS-001-claim-1-2"}, {"label": "Methods 2", "href": "#ORIGINS-001-step-1-methods-2"}],
  },
  '1.7': {
    text: "The matched B3 pairs in E1.17a come from the droplets in E1.16a. The B4 pairs in E1.18a come from E1.15a. The overlap analysis used one donor per study. Other gaps also clustered, limiting how specifically this pattern points to antiviral cutting.",
    refs: [{"label": "E1.17a", "href": "#ORIGINS-001-finding-1-17a"}, {"label": "E1.16a", "href": "#ORIGINS-001-finding-1-16a"}, {"label": "E1.18a", "href": "#ORIGINS-001-finding-1-18a"}, {"label": "E1.15a", "href": "#ORIGINS-001-finding-1-15a"}],
  },
  '1.8': {
    text: "This comparison used one donor and mixed cell types. The counts refer to sequencing spots at each site. Two ambiguously placed gaps drove the increase. The other four combined fell from 21 to 18 matches, or from 19 to 9 with the stricter quality filter in Methods 4.",
    refs: [{"label": "Methods 4", "href": "#ORIGINS-001-step-1-methods-4"}],
  },
  '2': {
    text: "The purified RNA result below concerns a different class of gaps. E3.10a–b consider ordinary RNA splicing as another explanation for apparent gaps. E4.15a–b describe the unfused control in a cell fusion study. These findings keep their original numbers. See 2.7 for matching positions in extracts and 2.22 for mixed samples. Claim 2.23 covers the evolutionary comparison.",
    refs: [{"label": "2.7 for matching positions in extracts", "href": "#ORIGINS-001-claim-2-7"}, {"label": "2.22 for mixed samples", "href": "#ORIGINS-001-claim-2-22"}, {"label": "2.23", "href": "#ORIGINS-001-claim-2-23"}],
  },
  '2.1': {
    text: "All nine supporting findings come from PRJNA1269731. E2.1a summarises E2.12a–E2.15a. E2.7a–b, E2.8a and E2.12a describe the same wild-type pair. E2.9a and E2.13a use the same pair lacking XRN1. E2.11a also draws on this study. Counting sites, counting reads and excluding sites found in extracts test how much the results depend on the analysis.",
    refs: [],
  },
  '2.2': {
    text: "E2.2a summarises E2.22a–E2.24a and E2.27a. E2.27a–E2.29a use the same 48-hour B3 pair from donor A. Times refer to study labels. The 24-hour and 48-hour B3 estimates use the same water control. E2.24a and E2.26a use the same B4 samples. E2.32a compares two active treatments in one B3 donor. Background insulin gaps outside the target set also increased. A broader change in the sample (E2.28b) could explain part of the increase.",
    refs: [{"label": "broader change in the sample (E2.28b)", "href": "#ORIGINS-001-finding-2-28b"}],
  },
  '2.3': {
    text: "E2.3b and E2.75b describe one A549 comparison. The HEK-AT comparison appears separately in E2.76a–b. No study reviewed here directly read insulin RNA from virus-exposed beta cells. See E2.55b for that gap.",
    refs: [{"label": "E2.55b", "href": "#ORIGINS-001-finding-2-55b"}],
  },
  '2.4': {
    text: "The pooled result combines the same B3 and B4 pairs as the study-specific comparisons. The beta-cell line experiments used different samples. E2.4b describes limits on both the B3 matching analysis and the cell-line counts.",
    refs: [],
  },
  '2.6': {
    text: "All 32 samples came from one genetic background. The RNA measurement cannot show whether active RTCB rejoined insulin RNA in human islets.",
    refs: [],
  },
  '2.7': {
    text: "E2.1b and E2.17a report the same comparison with six kidney-cell extracts. Adding eight libraries from intact cells gives a wider check on the same sites. Matching positions cannot establish when the lung joins formed.",
    refs: [],
  },
  '2.8': {
    text: "E2.25a and E2.30a refer to the same 4.84-fold comparison. The virus mimic comparison uses the same B3 sample. The smaller file portions in E2.33a overlap the original analysis.",
    refs: [],
  },
  '2.9': {
    text: "E2.34a–E2.36b analyse the same four donors. The pooled counts, donor breakdown and matching check address the same association. donor A contributed most of the observations.",
    refs: [],
  },
  '2.10': {
    text: "E2.37a–b cover 24 hours and E2.38a–b cover 48 hours in B3 donor A. The narrower comparisons match droplets on other insulin gaps. The ranges show how results change across possible matches. See the Step 2 methods for matching on host RNA alone.",
    refs: [{"label": "Step 2 methods", "href": "#ORIGINS-001-step-2-methods-3"}],
  },
  '2.11': {
    text: "The B4 comparisons in E2.39a and E2.41a use the same 24-hour sample. The first uses a threshold of 10 viral counts. The later B3 and B4 comparisons use at least 100 counts for high, 10–99 for middle and 0–9 for low. The B3 sample also appears in claims 2.8–2.10.",
    refs: [{"label": "E2.39a", "href": "#ORIGINS-001-finding-2-39a"}, {"label": "E2.41a", "href": "#ORIGINS-001-finding-2-41a"}, {"label": "2.8", "href": "#ORIGINS-001-claim-2-8"}, {"label": "2.10", "href": "#ORIGINS-001-claim-2-10"}],
  },
  '2.12': {
    text: "The B3 and B4 studies came from separate laboratories. We cannot tell whether the same person contributed to both. Within B4, the two archives share reads, which count only once. The check for signs of cell damage concerns a single B4 donor.",
    refs: [{"label": "separate laboratories", "href": "#ORIGINS-001-finding-2-46a"}, {"label": "share reads", "href": "#ORIGINS-001-finding-2-49b"}, {"label": "check for signs of cell damage", "href": "#ORIGINS-001-finding-2-43a"}],
  },
  '2.13': {
    text: "These are different checks of the same 20 positions described in E2.4a. None establishes an insulin join.",
    refs: [{"label": "E2.4a", "href": "#ORIGINS-001-finding-2-4a"}],
  },
  '2.14': {
    text: "Both searches used the same six EndoC-βH1 samples from GSE167223. They examined different sets of joins and used different rules for counting readable RNA. The totals of 30,713 and 24,478 must not be added.",
    refs: [{"label": "30,713", "href": "#ORIGINS-001-finding-2-54a"}, {"label": "24,478", "href": "#ORIGINS-001-finding-2-55a"}],
  },
  '2.15': {
    text: "The stricter comparison in E2.58a uses a subset of the mixed sample in E2.57a. Both refer to B3 donor D (SRR30167886). E6.2b also discusses this sample. The position 400 check used separate B4 samples.",
    refs: [{"label": "E2.58a", "href": "#ORIGINS-001-finding-2-58a"}, {"label": "E2.57a", "href": "#ORIGINS-001-finding-2-57a"}, {"label": "position 400 check", "href": "#ORIGINS-001-finding-2-59a"}],
  },
  '2.16': {
    text: "The broad screen overlaps three other analyses. It uses the B4 samples from GSE278756 in claim 2.17, the interferon samples from GSE148058 in claim 2.18 and four direct RNA runs from GSE167223 in claim 2.14. Changing the search or the denominator does not add independent samples.",
    refs: [{"label": "claim 2.17", "href": "#ORIGINS-001-claim-2-17"}, {"label": "claim 2.18", "href": "#ORIGINS-001-claim-2-18"}, {"label": "claim 2.14", "href": "#ORIGINS-001-claim-2-14"}],
  },
  '2.17': {
    text: "The B4 comparison uses the same nine samples as the early broad search in claim 2.16. The virus-mimic results in E2.66a and E2.67a describe a second study with four exposed samples and four controls.",
    refs: [{"label": "claim 2.16", "href": "#ORIGINS-001-claim-2-16"}, {"label": "E2.66a", "href": "#ORIGINS-001-finding-2-66a"}, {"label": "E2.67a", "href": "#ORIGINS-001-finding-2-67a"}],
  },
  '2.18': {
    text: "The 18 matched pairs came from 14 sample sets. Four donors contributed to two comparisons each. The interferon study also appears in the earlier four-run screen.",
    refs: [{"label": "18 matched pairs", "href": "/research/islet-gaze-conjecture-26-evidence#other-ways-a-cell-can-come-under-stress"}, {"label": "14 sample sets", "href": "#ORIGINS-001-step-1-methods-3"}, {"label": "four-run screen", "href": "#ORIGINS-001-finding-2-62a"}],
  },
  '2.22': {
    text: "For the mixed-species counts, the expected number rose from 5.33 to 19.58 when the comparison matched more nearby letters. We observed 24. In readings set aside from the same samples, we saw 15 against 3.55 expected under the first rule and 13.00 under the closer match.",
    refs: [{"label": "mixed-species counts", "href": "#ORIGINS-001-step-2-methods-2"}, {"label": "readings set aside", "href": "#ORIGINS-001-finding-4-16a"}],
  },
  '3.1': {
    text: "E3.1a and E3.6a describe the same 27 lung-cell samples (GSE244125). E3.7a covers a shorter subset of the readings. The separate GSE124144 screen used single reads and a different gene panel (E3.7b). The flu study (E3.8a) had no matched untreated group.",
    refs: [],
  },
  '3.2': {
    text: "E3.11a and E3.12a break down the same 20 HeLa samples summarised in E3.2a by how much of the RNA carried a tail.",
    refs: [],
  },
  '3.3': {
    text: "The mimic and live-virus studies used the same EndoC-βH1 beta-cell line. E3.9a details the live-virus study in E3.3a (GSE278756). E3.9b also describes a separate non-viral stress comparison in primary human islets.",
    refs: [],
  },
  '3.4': {
    text: "The folding calculations predict how RNA might pair. They cannot establish its physical shape. The detailed tables are local audit records awaiting public verification.",
    refs: [{"label": "detailed tables", "href": "#ORIGINS-001-step-3-methods-4"}],
  },
  '3.5': {
    text: "The smaller screen covered 35 sites. Only two fell within the 81 genes of the full analysis, which allowed mixed ends (AA+AB) and found 25 matches across 24 distinct sites. The detailed follow-up tables await public verification.",
    refs: [{"label": "full analysis", "href": "#ORIGINS-001-step-3-methods-1"}, {"label": "follow-up tables", "href": "#ORIGINS-001-step-3-methods-4"}],
  },
  '3.6': {
    text: "These 11 sites come from the short lung-cell readings in E3.7a. Several readings can come from one site. The detailed tables are local audit records awaiting public verification.",
    refs: [{"label": "detailed tables", "href": "#ORIGINS-001-step-3-methods-4"}],
  },
  '3.7': {
    text: "E3.3b and E3.14b compare the same two candidate insulin joins in E3.14a (SRP646980) with the original six gaps. Count this comparison once.",
    refs: [],
  },
  '4.1': {
    text: "E4.2a summarises the same lung-cell data used in E4.6a, E4.7a and E4.8a. E4.7a requires a stop to cross the join. E4.8a retains only frame-changing gaps, removes repeated sites and cell-extract matches, and scores shifted controls at the annotated position. Similar alignment in control joins (E4.4b) limits what we can infer about the cause.",
    refs: [{"label": "control joins (E4.4b)", "href": "#ORIGINS-001-finding-4-4b"}],
  },
  '4.2': {
    text: "E4.10–E4.12 break down the comparisons in E4.1a and E4.1b by letter and distance from the join. The same readings can enter several comparisons. The two calibrated runs also contribute to the length analysis in claim 4.3.",
    refs: [{"label": "claim 4.3", "href": "#ORIGINS-001-claim-4-3"}],
  },
  '4.3': {
    text: "E4.13a and E4.13b describe the same length comparisons as E4.3a and E4.3b. Sixteen of 21 active runs contributed to the main comparison. Thirteen contributed when the controls were restricted to shifted reading frames. The two calibrated runs are part of this dataset.",
    refs: [{"label": "main comparison", "href": "#ORIGINS-001-step-4-methods-4"}],
  },
  '4.4': {
    text: "E4.14b and E4.4a describe the same flu-study RNA sample. The separate eight-library search used a different test and cannot identify which readings entered the four-run comparison.",
    refs: [{"label": "E4.4a", "href": "#ORIGINS-001-finding-4-4a"}],
  },
  '4.5': {
    text: "E4.19b rules out using this early-stop test for these six joins. The missing infection data in E4.2b leave open whether ribosomes read across them. The inflammation study in E4.18a examined a different condition.",
    refs: [{"label": "E4.2b", "href": "#ORIGINS-001-finding-4-2b"}, {"label": "E4.18a", "href": "#ORIGINS-001-finding-4-18a"}],
  },
  '5.1': {
    text: "E5.1a and E5.4a describe the same 16 highly ranked fragments. E5.5a reports the same database search as E5.1a. The separate 2,381 catalogue entries have no prediction ranks.",
    refs: [],
  },
  '5.2': {
    text: "The separate protein searches found no confirmed fragment from gaps ending at position 367. An unpublished OpenIslet check also rejected all five preliminary matches in a wider panel. These searches cannot tell us whether the original islets produced the predicted protein.",
    refs: [{"label": "separate protein searches", "href": "#ORIGINS-001-step-5-methods-3"}],
  },
  '5.3': {
    text: "E5.13a and E5.13b qualify the same CHGA finding reported in E5.2a. The same study supplied the earlier insulin search in E5.8a.",
    refs: [],
  },
  '5.4': {
    text: "In untreated human islets (PXD045211), 63 of 170 eligible ordinary insulin readings passed the check in the first paper. The follow-up recovered 78 of 82 reference readings of ordinary nine-amino-acid insulin fragments in a beta-cell line (PXD045265). Neither count measures detection of the proposed altered fragments. E5.3a and E5.9b describe the same six-hour study. E5.9a also draws on an unpublished Extension 07 review of those files.",
    refs: [{"label": "first paper", "href": "#ORIGINS-001-finding-5-7b"}, {"label": "follow-up", "href": "#ORIGINS-001-finding-5-8a"}, {"label": "Extension 07 review", "href": "#ORIGINS-001-step-5-methods-3"}],
  },
  '5.5': {
    text: "E5.1b summarises the search counts for both rounds. E5.12a–b compare two thresholds on the same 29 files. E5.14a–b describe one possible match in a subgroup of 18 files and again across all 55 files in the second round. The reverse-join search found one decoy in that subgroup and two in total. The rounds shared 21 files. These checks cannot count as five independent results.",
    refs: [{"label": "search counts", "href": "#ORIGINS-001-step-5-methods-2"}],
  },
  '5.6': {
    text: "E5.3b and E5.15a describe the same six intestinal files. E5.16a–b show how often that search recovered known controls. The lung files also appear in the 84 searches in claim 5.5.",
    refs: [{"label": "claim 5.5", "href": "#ORIGINS-001-claim-5-5"}],
  },
  '6': {
    text: "E6.12a states the hypothesis. No study tested it directly. The genetic and clinical comparisons provide context. See the genetic comparisons and studies in people for source data and OpenIslet’s unpublished analyses.",
    refs: [{label: "E6.12a", href: "#ORIGINS-001-finding-6-12a"}, {label: "genetic comparisons", href: "#ORIGINS-001-step-6-methods-1"}, {label: "studies in people", href: "#ORIGINS-001-step-6-methods-2"}],
  },
  '6.1': {
    text: "E6.1a describes two routes to unusual insulin products. E6.5a gives the conventional preproinsulin comparison. E6.3b revisits the two studies of unusual products. Count them once.",
    refs: [{label: "E6.1a", href: "#ORIGINS-001-finding-6-1a"}, {label: "E6.5a", href: "#ORIGINS-001-finding-6-5a"}, {label: "E6.3b", href: "#ORIGINS-001-finding-6-3b"}],
  },
  '6.2': {
    text: "E6.6a concerns one of the original six joins. E6.7a concerns two additional joins ending at 367. E6.7b records the uncertain boundary and the limits of a search in uninfected cells. The peptide comparisons measure sequence similarity only. The assignments draw on unpublished OpenIslet tables.",
    refs: [{label: "E6.6a", href: "#ORIGINS-001-finding-6-6a"}, {label: "E6.7a", href: "#ORIGINS-001-finding-6-7a"}, {label: "E6.7b", href: "#ORIGINS-001-finding-6-7b"}, {label: "peptide comparisons", href: "#ORIGINS-001-step-6-methods-1"}],
  },
  '6.4': {
    text: "E6.9a and E6.10a concern different studies. The protein comparisons in E6.10a and E6.10b come from unpublished OpenIslet reanalyses of shared islet sections.",
    refs: [{label: "E6.9a", href: "#ORIGINS-001-finding-6-9a"}, {label: "E6.10a", href: "#ORIGINS-001-finding-6-10a"}, {label: "protein comparisons", href: "#ORIGINS-001-step-6-methods-2"}, {label: "E6.10b", href: "#ORIGINS-001-finding-6-10b"}],
  },
  '2.23': {
    text: "E6.4b tests whether mammals evolved a dedicated repair pathway. The local analysis behind E6.4a leaves occasional joining possible. These findings retain their original IDs.",
    refs: [{"label": "E6.4b", "href": "#ORIGINS-001-finding-6-4b"}, {"label": "local analysis", "href": "#ORIGINS-001-step-2-methods-5"}, {"label": "E6.4a", "href": "#ORIGINS-001-finding-6-4a"}],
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
  dossier[i].methods.forEach((_, n) => targets.add(evidenceHref('methods', step) + '-' + methodNumber(step, n)));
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
