// Editorial reading notes for ORIGINS-001. An update and a paper based on
// the same material are different accounts of it, not separate replications.
import { academicPaper } from './origins-dossier.ts';

type Citation = {label: string; href: string};
// The public point numbers stay with the finding when copy or order changes.
// Each step starts with the main comparisons in origins-dossier.ts.
type Comparison = {
  point: number;
  position: 'For' | 'Against' | 'Context';
  left: string;
  kind: 'Counterevidence' | 'Limitation' | 'Alternative explanation' | 'Missing test' | 'Uncertainty';
  right: string;
  refs: number[]; // Local to this topic, in the order shown in sources.
  leftRefs?: number[];
  rightRefs?: number[];
};
type Topic = {title: string; sources: Citation[]; rows: Comparison[]};
const report = '/research/islet-gaze-conjecture-26';
const first = (id: string, label: string): Citation => ({label: 'OI-RES-001 · '+label, href: report+'#'+id});
const second = (id: string, label: string): Citation => ({label: 'OI-RES-002 · '+label, href: report+'-follow-up#'+id});
const third = (id: string, label: string): Citation => ({label: 'OI-RES-003 · '+label, href: report+'-evidence#'+id});
const preprint = (page: string): Citation => ({label: 'Academic preprint · '+page, href: academicPaper});
const update = (section: string): Citation => ({label: 'Evidence update · '+section, href:report+'-evidence#post-publication-stress-test-update'});
const native = third('4-reading-the-original-rna','Original RNA');
const timing = third('8-the-same-hour-in-one-donor','Matched samples');
const footprints = third('6-where-the-ribosome-pauses','Ribosome positions');
const peptide = third('10-what-an-immune-cell-might-see','Protein searches');
const insulin = first('34-human-preproinsulin-ins-junction-catalog-control-reads--gencode-v50-bounds-table-4','Table 4');
const full = third('comparing-whole-samples','Whole samples');

export const findingsByStep: Topic[][] = [
  [
    {
      title: "How the cell responds to viral RNA",
      sources: [second('what-about-the-two-keys','Viral sensing'), preprint('§4.1, p. 16')],
      rows: [
        {
          point: 6, position: "Context",
          left: "MDA5 helps cells sense viral RNA. Experiments in human cell lines show that OAS proteins can switch on RNase L, an enzyme that cuts RNA.",
          kind: "Limitation",
          right: "Experiments in human cell lines show how cells defend themselves. They cannot tell us whether the same response produced the insulin gaps in the islet studies.",
          refs: [0, 1]
        },
        {
          point: 7, position: "Context",
          left: "RNase L often cuts just after the letter pairs UU or UA. We looked for these letters at the edges of gaps in RNA.",
          kind: "Uncertainty",
          right: "Finding UU or UA at the edges of a gap cannot by itself identify which enzyme cut an insulin message.",
          refs: [1]
        },
      ]
    },
    {
      title: "Lung cells with and without RNase L",
      sources: [first('31-dataset-inventory--positive-control-calibration-table-1','Lung-cell controls'), second('what-changed-in-the-direct-rna-search','Search scope')],
      rows: [
        {
          point: 8, position: "For",
          left: "Our first four-run lung-cell check found five sites with the expected pattern when the defence was active. We found none in comparison samples or in cells lacking RNase L.",
          kind: "Limitation",
          right: "The first lung-cell screen gave us a reason to look in islets. That screen alone cannot tell us what happens in beta cells.",
          refs: [0]
        },
        {
          point: 9, position: "For",
          left: "A separate small search that read lung-cell RNA directly found 18 sites in the active sample and none in its control.",
          kind: "Limitation",
          right: "Later, larger searches reused some of these data. They check the observation again in overlapping samples.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "Two versions of the virus sensor gene",
      sources: [third('a-difference-in-the-virus-sensor','The IFIH1 comparison'), preprint('table 4, p. 13')],
      rows: [
        {
          point: 10, position: "Context",
          left: "Researchers compared stem-cell islets carrying two versions of IFIH1, the gene for MDA5. In all 16 comparisons, messages for OAS3, OAS1 and RNASEL took up a larger share of the RNA in the line associated with higher diabetes risk.",
          kind: "Limitation",
          right: "The other line had more insulin RNA, which changes the shares. When we counted messages per cell, only OAS3 stayed higher in every comparison.",
          refs: [0, 1]
        },
        {
          point: 11, position: "Context",
          left: "OAS3 showed the clearest difference. In the cells that met our stricter definition of insulin-rich, the median ratio of OAS3 shares across the 16 comparisons was 8.25.",
          kind: "Uncertainty",
          right: "Some differences were present before stimulation. Both lines came from one genetic background. The study had no third line carrying the reference version of IFIH1.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "The letters at the edges of gaps",
      sources: [second('5-a-pattern-beyond-insulin','Across genes'), second('9-why-the-letters-at-the-edges-matter','Cut positions'), update('Islet counts')],
      rows: [
        {
          point: 12, position: "For",
          left: "In one human islet sample after 24 hours of exposure to coxsackievirus B4, the rate of gaps with the expected letters at both ends rose 3.57-fold across 75 genes used to make ribosomes.",
          kind: "Limitation",
          right: "Other gaps in those genes rose 1.47-fold. The increase extended beyond the expected pattern.",
          refs: [0]
        },
        {
          point: 13, position: "For",
          left: "In the B3 study, the ends of gaps shifted towards the position just after UA at seven sites in insulin RNA. This shift appeared in droplets with stronger viral signals.",
          kind: "Limitation",
          right: "All seven comparisons came from one sample. They cannot establish how often this shift occurs in other donors.",
          refs: [1]
        },
        {
          point: 14, position: "For",
          left: "In the B4 study, a stricter count across 81 genes at 48 hours found a 7.7-fold rise in the expected pattern. The comparison pattern stayed flat.",
          kind: "Limitation",
          right: "The B4 counts across 75 genes at 24 hours and 81 genes at 48 hours used different rules, so their ratios cannot show how the effect changed over time. Other samples showed smaller or inconsistent changes.",
          refs: [0, 2]
        },
      ]
    },
    {
      title: "When both patterns appeared in one droplet",
      sources: [second('6-two-patterns-in-the-same-droplets','B4 overlap'), second('7-a-second-test-of-the-overlap','B3 comparison')],
      rows: [
        {
          point: 15, position: "For",
          left: "Researchers collected RNA in tiny droplets. After one day of B4 exposure, 17 of 48 droplets with an insulin gap also showed the expected gap pattern in messages for making ribosomes. We expected about 10 after accounting for readable RNA, viral signals and other gaps.",
          kind: "Limitation",
          right: "One droplet can hold material from several cells. Finding both patterns together cannot show that one cell or one enzyme produced both.",
          refs: [0]
        },
        {
          point: 16, position: "For",
          left: "In the B3 study, 79 of 184 droplets with an insulin gap showed both patterns, compared with about 53 expected. Both studies showed extra overlap under several ways of comparing similar droplets.",
          kind: "Alternative explanation",
          right: "Other kinds of gaps also clustered in droplets. The overlap may partly reflect a wider tendency for gaps to occur together.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "How the choice of comparison matters",
      sources: [second('how-much-did-the-overlap-depend-on-matching','Matched groups'), second('which-gaps-account-for-the-difference','Which gaps contributed')],
      rows: [
        {
          point: 17, position: "For",
          left: "We paired droplets with similar numbers of other ribosomal gaps. In 101 pairs from the B3 study, we saw the expected pattern in 25 droplets with an insulin gap and 14 without one.",
          kind: "Limitation",
          right: "Of the 79 B3 droplets with both patterns, 54 had no close match. The paired comparison left those droplets out.",
          refs: [0]
        },
        {
          point: 18, position: "For",
          left: "In 20 B4 pairs, seven droplets with an insulin gap showed the expected pattern. None of their partners did.",
          kind: "Uncertainty",
          right: "The same gaps did not account for the extra overlap in both studies. In the closer comparison, droplets carrying the 93-letter gap plus another gap accounted for 83% of the excess in B3. Droplets without the 93-letter gap accounted for 70% in B4.",
          refs: [0, 1]
        },
      ]
    },
  ],
  [
    {
      title: "Joins in RNA read directly from lung cells",
      sources: [{label:'Claude Conjecture 26',href:'https://conjectures.claude.com/genome-gazing/26'}, native, preprint('§3.2, pp. 6–7')],
      rows: [
        {
          point: 7, position: "For",
          left: "Claude Conjecture 26 reported 703 distinct joins with the antiviral defence active and 26 in the control.",
          kind: "Limitation",
          right: "With narrower rules, OpenIslet found 332 and 21 in the same samples. The 332 sites spanned 277 genes. The size of the difference depends on which joins qualify.",
          refs: [0, 1]
        },
        {
          point: 8, position: "For",
          left: "In ordinary lung cells, gaps with the expected letters at both ends occurred at 15.19 times the control rate after allowing for the amount of intact RNA read.",
          kind: "Counterevidence",
          right: "Including short gaps and uncertain boundaries gave just 0.92 times the control rate. Which gaps we count matters.",
          refs: [1, 2]
        },
        {
          point: 9, position: "For",
          left: "In lung cells lacking XRN1, the rate for gaps with both expected ends was 28.44 times the control rate.",
          kind: "Limitation",
          right: "Both lung-cell comparisons came from the same study. Each had just one sample per condition.",
          refs: [1, 2]
        },
        {
          point: 10, position: "For",
          left: "Gaps with neither expected end stayed close to the control rate, at 1.12 times that rate in ordinary cells and 0.89 times in cells lacking XRN1.",
          kind: "Limitation",
          right: "The increase extended beyond gaps with two expected ends. In ordinary cells, gaps with just one expected end reached 7.37 times the control rate.",
          refs: [2]
        },
        {
          point: 11, position: "For",
          left: "Thirteen gap positions in 11 genes appeared in both active samples and neither control.",
          kind: "Uncertainty",
          right: "Both comparisons used the same lung-cell line. We do not know how often those positions recur in other cells.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "Removing sites also seen in broken cells",
      sources: [update('What held up'), {label:'Underlying study · PRJNA1269731',href:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731'}],
      rows: [
        {
          point: 12, position: "For",
          left: "After excluding all 85 sites also seen in broken-cell extracts, ordinary lung cells still showed 12.22 times the control rate.",
          kind: "Limitation",
          right: "This check removes known matches. Other joins could also have formed after the cells were opened.",
          refs: [0, 1]
        },
        {
          point: 13, position: "For",
          left: "In cells lacking XRN1, the rate after those exclusions was 23.50 times the control rate.",
          kind: "Limitation",
          right: "This second comparison came from the same study. It cannot establish when the remaining joins formed.",
          refs: [0, 1]
        },
        {
          point: 14, position: "For",
          left: "A second counting method also found higher rates with the antiviral defence active.",
          kind: "Limitation",
          right: "It used the same samples. The two methods check one dataset.",
          refs: [0]
        },
        {
          point: 15, position: "For",
          left: "The increase persisted in RNA collected with groups of ribosomes after the 85 sites were excluded.",
          kind: "Counterevidence",
          right: "A separate comparison before exclusions found no clear preference for groups over single ribosomes at seven recurring sites. All seven also appeared in broken-cell extracts.",
          refs: [0]
        },
      ]
    },
    {
      title: "When a join could have formed",
      sources: [{label:'Pond · sections 3–4',href:'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'}, update('Cell-free comparisons')],
      rows: [
        {
          point: 16, position: "Context",
          left: "Reading the RNA strand itself rules out a mistake confined to a DNA copy of that strand.",
          kind: "Uncertainty",
          right: "A direct reading cannot tell us whether the join formed before or after the cell was opened.",
          refs: [1]
        },
        {
          point: 17, position: "Against",
          left: "Pond found similar gaps in extracts from broken cells. OpenIslet confirmed that some positions matched those seen in lung cells.",
          kind: "Limitation",
          right: "The extracts had no detectable ordinary insulin RNA at the six sites. They could not test those insulin joins directly.",
          refs: [0, 1]
        },
        {
          point: 18, position: "Against",
          left: "Pond found that purified RNA could yield gaps with no living cells present. A misleading signal can arise during preparation.",
          kind: "Limitation",
          right: "The increase in purified RNA involved a different class of gaps. It does not explain the six insulin gaps individually.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "The six insulin gaps",
      sources: [insulin, second('2-the-same-six-gaps-turn-up-again','Second study'), update('Sequence catalogue')],
      rows: [
        {
          point: 19, position: "For",
          left: "In copies of insulin RNA from islets exposed to coxsackievirus B3, two starting points paired with three ending points in all six combinations.",
          kind: "Limitation",
          right: "OpenIslet picked out this pattern after looking at the B3 data. A repeated letter leaves two possible boundary positions for each of two gaps.",
          refs: [0]
        },
        {
          point: 20, position: "For",
          left: "All six gaps appeared again in one sample from a second study of the related virus B4.",
          kind: "Counterevidence",
          right: "The longest gap also appeared in two of the three B4 controls. Its presence alone cannot identify exposure.",
          refs: [1]
        },
        {
          point: 21, position: "For",
          left: "None of 670,670 catalogued human RNA sequences matched continuously across any of the six joins, even allowing one changed letter.",
          kind: "Alternative explanation",
          right: "That makes a known alternative message less likely. A copying error or a message missing from the catalogue could still explain a match.",
          refs: [0, 1, 2]
        },
      ]
    },
    {
      title: "The two 24-hour islet comparisons",
      sources: [first('32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2','Table 2'), second('3-about-35-times-the-rate-after-one-day','One day'), full],
      rows: [
        {
          point: 22, position: "For",
          left: "In the main sample from each study, each of the six insulin gaps occurred more often after 24 hours of exposure than in the corresponding control.",
          kind: "Counterevidence",
          right: "Both controls also contained all six gaps. Finding a gap by itself cannot distinguish an exposed sample from a control.",
          refs: [2]
        },
        {
          point: 23, position: "For",
          left: "Across the six gaps, the B3 sample had 4.19 times the rate in the water control.",
          kind: "Limitation",
          right: "The exposed sample was labelled 24 hours and the water control 48 hours. Time could account for part of the difference.",
          refs: [2]
        },
        {
          point: 24, position: "For",
          left: "The B4 sample had 3.34 times the six-gap rate in its mock control.",
          kind: "Uncertainty",
          right: "The B4 control time is unknown. The two studies counted readable insulin RNA differently, so these ratios cannot tell us which virus had the larger effect.",
          refs: [2]
        },
        {
          point: 25, position: "Context",
          left: "The first report found a gap rate 4.84 times as high as the water control rate after B3 exposure.",
          kind: "Limitation",
          right: "This earlier figure covered gaps across many genes in a subset of beta cells. The 4.19 figure covers six insulin gaps across the whole islet sample.",
          refs: [0, 2]
        },
        {
          point: 26, position: "For",
          left: "The second report counted 128 distinct insulin gap labels after B4 exposure and 39 in the control. Adjusting for the readable RNA on either side gave 3.41 to 3.73 times the control rate.",
          kind: "Limitation",
          right: "The later 3.34 estimate used the same samples and counted each starting position separately. These estimates describe one comparison.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "One donor at 48 hours",
      sources: [timing, third('how-widely-the-gaps-appeared','Distribution'), preprint('figure 5, p. 14')],
      rows: [
        {
          point: 27, position: "For",
          left: "In two samples from one B3 donor, both labelled 48 hours, the whole-islet rate for the six gaps was 1.93 times the water control rate.",
          kind: "Limitation",
          right: "This removes the difference in recorded time. It still gives only one comparison in one donor.",
          refs: [0, 2]
        },
        {
          point: 28, position: "For",
          left: "Restricting the count to the four gaps with clear boundaries gave 2.47 times the control rate.",
          kind: "Alternative explanation",
          right: "Other insulin gaps also became more frequent. A broader change in the sample could contribute to the increase.",
          refs: [0, 1]
        },
        {
          point: 29, position: "For",
          left: "For the same number of readings, the exposed sample was expected to have more gap labels per beta-cell droplet.",
          kind: "Counterevidence",
          right: "The estimated shares of droplets containing a gap were nearly equal at 2.79% after exposure and 2.77% with water. Just 14 exposed droplets held 83 of the 102 observed labels.",
          refs: [1]
        },
      ]
    },
    {
      title: "All beta cells identified in one donor’s samples",
      sources: [first('32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2','Table 2'), third('comparing-whole-samples','Control timing'), second('what-about-the-two-keys','Virus mimic')],
      rows: [
        {
          point: 30, position: "For",
          left: "Across several genes, we counted 18 gaps after a day of B3 exposure and four with water, including beta cells regardless of their viral signal. Allowing for the amount of RNA sampled gave 4.84 times the water rate.",
          kind: "Limitation",
          right: "The samples came from one donor. The B3 sample was labelled 24 hours and the water control 48 hours.",
          refs: [0, 1]
        },
        {
          point: 31, position: "For",
          left: "The same B3 sample had 6.73 times the rate in cells given a virus mimic.",
          kind: "Limitation",
          right: "The comparison rests on just two gaps in the mimic sample. It reuses the exposed cells from the water comparison.",
          refs: [0]
        },
        {
          point: 32, position: "For",
          left: "Looking specifically at insulin in the same donor, the follow-up counted 208 gap labels after virus exposure and three with the virus mimic. The rate was 20.39 times as high after accounting for readable RNA.",
          kind: "Limitation",
          right: "The comparison depends on just three labels in the mimic sample. This ratio compares two treatments in one donor. It answers a different question from comparing cells by the amount of viral material they contained.",
          refs: [2]
        },
        {
          point: 33, position: "For",
          left: "Equally sized portions of the files gave 6.76 times the water rate.",
          kind: "Limitation",
          right: "Those portions overlap the first comparison. Equal file sizes still leave differences in how much RNA was readable per cell.",
          refs: [0]
        },
      ]
    },
    {
      title: "Stronger and weaker viral signals",
      sources: [first('33-viral-marker-stratification-within-published-cvb3-beta-cells-across-four-donors-table-3','Table 3'), second('4-where-the-20-fold-result-fits','Viral signals'), third('inside-the-exposed-sample','Matched droplets'), preprint('§§3.1, 3.5'), third('a-second-way-of-choosing-droplets','Insulin-rich droplets')],
      rows: [
        {
          point: 34, position: "For",
          left: "Among exposed B3 beta cells, the strong-signal group had 20 gaps in 191,626 RNA tags. The group with no detectable signal had five in 1,042,462 tags. The rate ratio was 21.76 across the genes examined.",
          kind: "Limitation",
          right: "This compares selected cells within exposed samples. It says nothing about an individual’s risk of diabetes.",
          refs: [0, 1]
        },
        {
          point: 35, position: "For",
          left: "Three of four B3 donors had higher gap rates in cells with a strong viral signal.",
          kind: "Uncertainty",
          right: "The fourth comparison had no qualifying gaps in either group, so it could not establish a direction.",
          refs: [0]
        },
        {
          point: 36, position: "For",
          left: "Matching cells exactly on the amount of RNA read gave weighted counts of nine gaps against one.",
          kind: "Limitation",
          right: "All ten weighted observations came from a single donor.",
          refs: [0]
        },
        {
          point: 37, position: "For",
          left: "At 24 hours in B3, droplets with strong viral signals were about 15 times as likely as low-signal droplets to contain one of the six insulin gaps.",
          kind: "Limitation",
          right: "Matching droplets on other kinds of insulin gaps left only 2–7 extra positive droplets among 151 pairs. The six gaps may be part of a broader pattern.",
          refs: [3]
        },
        {
          point: 38, position: "For",
          left: "At 48 hours in B3, the share with an insulin gap was about seven times as high in strong-signal droplets.",
          kind: "Counterevidence",
          right: "After matching other insulin gaps, the excess ranged from 0–4 positive droplets among 143 pairs. Some matches erased the difference.",
          refs: [2, 3]
        },
        {
          point: 39, position: "For",
          left: "In B4 after one day, the insulin gap rate was about 14 times as high in groups with stronger viral signals.",
          kind: "Counterevidence",
          right: "After two days the direction reversed. Only 12 groups remained on the lower-signal side.",
          refs: [1]
        },
        {
          point: 40, position: "For",
          left: "In a separate check of insulin-rich droplets, the share with a gap was 16.04 times as high in the strong-signal group in B3. We saw gaps in 55 of 312 droplets there, against 16 of 1,456 with a weak signal.",
          kind: "Limitation",
          right: "We used only part of the B3 data for this check. Even a strong viral signal cannot tell us whether the individual cell in a droplet was infected.",
          refs: [4]
        },
        {
          point: 41, position: "For",
          left: "In B4, 21 of 95 insulin-rich droplets with a strong signal had a gap, against 11 of 1,001 with a weak signal. That gives a ratio of 20.12.",
          kind: "Limitation",
          right: "A different measure, counting each readable starting position instead of each droplet, gave 16.25. Matching more closely left very few droplets. B3 and B4 also had different amounts of readable RNA.",
          refs: [4]
        },
        {
          point: 42, position: "For",
          left: "Even under the least favourable grouping, 11 of 12 individual gap comparisons still favoured the group with a stronger viral signal.",
          kind: "Uncertainty",
          right: "The 84-letter gap in B3 was the exception. These are six gaps in each of two samples. They do not represent 12 independent studies.",
          refs: [4]
        },
        {
          point: 43, position: "For",
          left: "At 24 hours the B4 gap rate remained higher than the mock control rate in a subset with fewer signs of cell damage.",
          kind: "Counterevidence",
          right: "At 48 hours the same restriction reversed that comparison. Only two exposed labels remained. These signs cannot tell us which cells were alive.",
          refs: [1, 3]
        },
      ]
    },
    {
      title: "Evidence from additional donors",
      sources: [second('which-samples-count','Three B4 pairs'), second('7-a-second-test-of-the-overlap','Other B3 donors'), full, update('Further islet checks'),
        second('a1--insulin-gaps-in-samples-processed-together','Appendix A1'), preprint('§3.5'),
        {label: 'GSE274264', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264'},
        {label: 'GSE247806', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806'},
        {label: 'GSE335464', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464'}],
      rows: [
        {
          point: 44, position: "For",
          left: "The first three B3 donors together gave 12 insulin gap labels after exposure and none with water.",
          kind: "Limitation",
          right: "Only two donors favoured exposure. Of the 12 labels, ten came from one donor, two from a second and none from the third (sign test p = 0.25).",
          refs: [1, 4]
        },
        {
          point: 45, position: "Context",
          left: "A wider B4 check found 163 labels that matched across all 91 letters in three pairs of samples.",
          kind: "Limitation",
          right: "One pair supplied 155 of the 163 labels. Very little of the evidence came from the other two pairs.",
          refs: [0]
        },
        {
          point: 46, position: "For",
          left: "The clearest increases in insulin gaps came from two independent donors, one in each study. Separate laboratories supplied the B3 data for donor 4 and the B4 data for control-12.",
          kind: "Uncertainty",
          right: "The two B4 archives share reads. The exposed ICRH134 sample matches control-10 in the regions checked. Whether the unexposed ICRH134 sample is independent remains unclear.",
          refs: [2, 3, 5, 6, 7, 8]
        },
        {
          point: 47, position: "Against",
          left: "Additional readings from the B4 sample called control-10 showed no clear insulin gap increase.",
          kind: "Limitation",
          right: "The part checked for virus contained little viral material. It gives a weak comparison with the main B4 sample.",
          refs: [3]
        },
        {
          point: 48, position: "Context",
          left: "A third independent B4 donor, HPAP059, showed a strong viral signal.",
          kind: "Counterevidence",
          right: "There was little readable insulin RNA and no unambiguous match to the six gaps. One possible match had an uncertain boundary.",
          refs: [3, 5, 8]
        },
        {
          point: 49, position: "Context",
          left: "A second B4 archive, GSE335464, includes samples labelled ICRH134 and ICRH135.",
          kind: "Limitation",
          right: "Both ICRH135 samples matched earlier control-12 reads in the regions checked. Neither ICRH135 nor the exposed ICRH134 sample counts as an additional donor. The extra checks did not show a clear increase in a third donor.",
          refs: [2, 3, 5, 7, 8]
        },
      ]
    },
    {
      title: "Matching gap positions across tissues",
      sources: [second('8-twenty-places-where-the-gaps-line-up','Shared positions'), second('a2--matching-positions-between-islets-and-lung-cells','Matching rules'), second('could-another-gene-look-the-same','Gene identity')],
      rows: [
        {
          point: 50, position: "For",
          left: "Twenty gap positions in islet copies also appeared in RNA read directly from lung cells.",
          kind: "Limitation",
          right: "All 20 were in genes other than insulin. Twelve also appeared in islet comparison samples.",
          refs: [0]
        },
        {
          point: 51, position: "For",
          left: "Seventeen of the 20 shared positions had a lung reading matching at least 20 letters on each side.",
          kind: "Uncertainty",
          right: "Fifteen of the 20 positions had just one supporting lung reading each.",
          refs: [1]
        },
        {
          point: 52, position: "For",
          left: "For gaps with one expected end, the overlap still looked unusual after accounting for repeated letters at the edges.",
          kind: "Limitation",
          right: "For gaps with two expected ends, the same adjustment made the overlap much less convincing. These were exploratory comparisons.",
          refs: [1]
        },
        {
          point: 53, position: "Context",
          left: "For three gaps in the gene RPL17, 21 of 39 short readings reached a letter that distinguished it from two similar genes. All 21 favoured RPL17.",
          kind: "Uncertainty",
          right: "The other 18 readings could not distinguish between those genes.",
          refs: [2]
        },
      ]
    },
    {
      title: "Direct readings of beta-cell RNA",
      sources: [third('what-about-the-original-insulin-message','Direct insulin readings'), second('what-about-the-two-keys','Earlier direct search'), {label: 'GSE167223', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE167223'}],
      rows: [
        {
          point: 54, position: "Context",
          left: "An earlier search in a lab-grown beta-cell line could identify two known insulin variants, yet found no convincing match to the six gaps in 30,713 usable readings.",
          kind: "Limitation",
          right: "The cells lacked the viral exposure of interest. The search recovered only 284 of 2,400 simulated examples of the 93-letter gap. It could easily miss a rare real gap.",
          refs: [1, 2]
        },
        {
          point: 55, position: "Context",
          left: "In six samples of resting or inflamed beta cells, none of 24,478 comparable direct RNA readings matched any of the nine insulin joins examined.",
          kind: "Missing test",
          right: "These samples did not cover viral exposure. For the virus-exposed islets, the insulin evidence still comes from DNA copies.",
          refs: [0]
        },
      ]
    },
    {
      title: "Repeat readings and differences in RNA letters",
      sources: [second('which-letter-was-on-the-copy','Position 400'), third('a-check-on-the-copier','Repeated copies'), third('two-letters-that-helped-us-tell-the-gaps-apart','The two versions'), update('Folding models')],
      rows: [
        {
          point: 56, position: "For",
          left: "Some readings showed the same join at different starting points on copies with the same tag. That makes a one-off reading error less likely.",
          kind: "Alternative explanation",
          right: "A mistake in the first DNA copy could pass into every later copy.",
          refs: [1]
        },
        {
          point: 57, position: "Context",
          left: "In one sample, two versions of the insulin message were almost equally common. One version accounted for 81% of tags with a 59-letter gap and 52% with a 93-letter gap.",
          kind: "Limitation",
          right: "A repeated letter makes the exact boundaries of both gaps ambiguous. The copies cannot tell us whether this difference arose in the cells or during preparation.",
          refs: [2]
        },
        {
          point: 58, position: "Context",
          left: "In a stricter check, that version appeared on 19 of 28 tags for the shorter gap and 33 of 60 for the longer one.",
          kind: "Uncertainty",
          right: "The smaller difference was too uncertain to support a conclusion on its own.",
          refs: [2]
        },
        {
          point: 59, position: "Context",
          left: "A separate B4 check could read position 400 on 181 copies covering all six joins between them. Every copy carried C there.",
          kind: "Limitation",
          right: "The reading describes the copies. It cannot establish which letters the donor inherited.",
          refs: [0]
        },
        {
          point: 60, position: "Against",
          left: "Computer models suggest the ends of the 59-letter gap could come closer under some copying conditions.",
          kind: "Uncertainty",
          right: "The prediction changes with the length and spelling of the message in the model. No single fold explained all six gaps. These comparisons cannot establish anyone’s inherited risk.",
          refs: [2, 3]
        },
      ]
    },
    {
      title: "Three earlier searches with lower gap rates",
      sources: [first('35-descriptive-non-viral--cell-line-contrasts','Three comparisons'), first('31-dataset-inventory--positive-control-calibration-table-1','Table 1'), third('9-beyond-the-six-gaps','Later search')],
      rows: [
        {
          point: 61, position: "Against",
          left: "The first broad search found fewer gaps per unit of sequence after B4 exposure in a beta-cell line than in controls.",
          kind: "Limitation",
          right: "A later search focused on 13 genes linked to beta cells and insulin storage. It also counted gaps with just one expected end. The two searches asked different questions.",
          refs: [0, 1, 2]
        },
        {
          point: 62, position: "Context",
          left: "In an early four-run screen of islets given interferon, the OAS1 signal rose more than 50-fold.",
          kind: "Counterevidence",
          right: "Islets given interferon had more OAS1 RNA but fewer gaps per unit of sequence than controls.",
          refs: [0, 1]
        },
        {
          point: 63, position: "Against",
          left: "In another beta-cell line comparison, cells given inflammatory signals also had fewer gaps per unit of sequence than controls.",
          kind: "Limitation",
          right: "The samples, signals and amount of readable RNA differed across the three comparisons. They cannot establish that gaps occur only after viral exposure.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "Other messages in a beta-cell line",
      sources: [third('9-beyond-the-six-gaps','Beta-cell lines'), third('what-turned-up-twice','Recurring positions'), preprint('§3.5, pp. 11–12')],
      rows: [
        {
          point: 64, position: "For",
          left: "All six B4-exposed samples showed gaps across genes linked to insulin storage. None of the three controls showed this pattern.",
          kind: "Limitation",
          right: "Only one of 20 original observations had the expected letters at both ends. That reading also contained a mismatch.",
          refs: [0, 2]
        },
        {
          point: 65, position: "For",
          left: "After leaving out insulin, excluding mismatches and grouping repeated readings, eight distinct gaps remained across the exposed samples.",
          kind: "Limitation",
          right: "All eight had the expected letters at just one end. None showed the pattern at both ends.",
          refs: [0]
        },
        {
          point: 66, position: "For",
          left: "In a separate comparison with a virus mimic, the rate across storage-related genes was nearly 19 times the control rate after grouping repeats.",
          kind: "Limitation",
          right: "One gene, CPE, contributed half the original observations. Giving genes comparable weight reduced the ratio to about 15.",
          refs: [2]
        },
        {
          point: 67, position: "For",
          left: "All four samples given the virus mimic had higher rates than the four controls.",
          kind: "Uncertainty",
          right: "Only four pairs were available and just one qualifying observation appeared in controls. The size of the difference remains uncertain.",
          refs: [2]
        },
        {
          point: 68, position: "For",
          left: "Some gap positions recurred across studies, including two insulin gaps outside the original six.",
          kind: "Alternative explanation",
          right: "One of those insulin gaps also appeared with inflammation alone. Other recurring gaps appeared in controls. Recurrence does not identify the cause.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "Stress without a virus",
      sources: [third('other-ways-a-cell-can-come-under-stress','Nonviral stress'), third('a-closer-look-inside-the-cell-nucleus','Cell nuclei'), preprint('§3.5, pp. 12–13')],
      rows: [
        {
          point: 69, position: "Context",
          left: "Across 18 pairs of whole islet samples, we found two possible matches to the six insulin gaps under nonviral stress and eight in controls.",
          kind: "Uncertainty",
          right: "Those counts are too small to rule out an increase under some kinds of stress.",
          refs: [0, 2]
        },
        {
          point: 70, position: "Context",
          left: "All ten readings matched the expected letters immediately beside the gap.",
          kind: "Limitation",
          right: "Each differed by one letter elsewhere. The search could also have missed some versions of the insulin message.",
          refs: [0, 2]
        },
        {
          point: 71, position: "Against",
          left: "In a separate comparison of RNA copies from cell nuclei, the count rose from 39 in the control to 68 under stress.",
          kind: "Limitation",
          right: "Two gaps with uncertain boundaries accounted for the increase. The four clearer gaps fell from 21 to 18 in total.",
          refs: [1, 2]
        },
        {
          point: 72, position: "Against",
          left: "Three of the four clearer gaps increased individually even though their combined count fell.",
          kind: "Uncertainty",
          right: "This was one pair of samples containing several cell types. We cannot conclude that the gaps require a virus.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "Direct RNA readings from other laboratories",
      sources: [native, preprint('table 1, p. 7')],
      rows: [
        {
          point: 73, position: "For",
          left: "In intestinal cells, nine readings from the sample with more viral material matched a list of joins chosen in advance. None matched in the sample with less virus.",
          kind: "Limitation",
          right: "There was just one sample on each side. Several readings can refer to the same gap position.",
          refs: [0, 1]
        },
        {
          point: 74, position: "For",
          left: "In a flu study, six readings matched the list at nine hours and one at three hours.",
          kind: "Limitation",
          right: "Requiring 20 matching letters on each side instead of 12 left five later readings at four positions and one earlier reading.",
          refs: [0]
        },
        {
          point: 75, position: "For",
          left: "In one lung-cell study, six readings had the expected letters at both ends of a gap when 12 matching letters were required on each side.",
          kind: "Counterevidence",
          right: "All six disappeared when the rule required 20 matching letters on each side. The comparison also used cells from another study.",
          refs: [0, 1]
        },
        {
          point: 76, position: "Against",
          left: "In another cell line the rate after exposure was almost unchanged at 1.04 times the control rate.",
          kind: "Limitation",
          right: "Two samples accounted for 70 of the 75 observations. Differences in cells and conditions across studies make a single combined estimate hard to interpret.",
          refs: [0, 1]
        },
      ]
    },
  ],
  [
    {
      title: "Backwards joins in lung cells",
      sources: [third('5-a-clue-about-the-missing-piece','Reverse-order observations'), preprint('§3.4, pp. 8–10'), {label: 'GSE283221', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE283221'}],
      rows: [
        {
          point: 6, position: "For",
          left: "We compared 81 genes in 27 lung-cell samples. Each of the nine samples with the antiviral defence active had a higher rate of backwards joins than any of the other 18.",
          kind: "Limitation",
          right: "Some groups differed in how the samples were prepared, the equipment used and the length of each reading.",
          refs: [0, 1]
        },
        {
          point: 7, position: "For",
          left: "Restricting the search to shorter gaps still gave 55 backwards readings in the active samples and none in the others.",
          kind: "Limitation",
          right: "This check used the same 27 samples. It cannot show how often the pattern appears in other studies or whether any fragment formed a ring.",
          refs: [0]
        },
        {
          point: 8, position: "For",
          left: "In a separate flu study, 14 of 40 distinct positions also appeared in the first study’s active samples.",
          kind: "Missing test",
          right: "The flu study lacked a matching untreated group. One of the 14 positions also appeared in a control in the first study.",
          refs: [0, 1, 2]
        },
      ]
    },
    {
      title: "How the beta-cell comparison changes with the count",
      sources: [third('9-beyond-the-six-gaps','Beta-cell comparisons')],
      rows: [
        {
          point: 9, position: "For",
          left: "Across 81 genes in one beta-cell line, we found 18 backwards readings in six exposed samples and two in three controls. Every exposed sample ranked above all controls per intact RNA pair from those genes.",
          kind: "Limitation",
          right: "Using all read pairs as the basis for the rate changed that ordering.",
          refs: [0]
        },
        {
          point: 10, position: "Context",
          left: "In a separate comparison, one apparent gap in the PTPRN message accounted for most of the readings in both exposed samples and controls.",
          kind: "Alternative explanation",
          right: "Several known versions of PTPRN normally skip exactly that stretch. Ordinary RNA processing could explain the gap.",
          refs: [0]
        },
      ]
    },
    {
      title: "Where forward and backwards joins appeared in HeLa cells",
      sources: [third('where-the-two-kinds-of-joins-appeared','All 20 HeLa samples'), update('Why shape is unresolved')],
      rows: [
        {
          point: 11, position: "For",
          left: "Researchers separated RNA by whether it carried a tail of repeated A letters. In the material with few such tails, we found 411 backwards readings with both expected ends in four active samples and nine in eight comparison samples.",
          kind: "Limitation",
          right: "The separation method recovers different amounts of RNA from each group. Counts alone cannot tell us how often cells made each product.",
          refs: [0]
        },
        {
          point: 12, position: "For",
          left: "In material rich in tails, forward joins were common in active samples. We found no reverse-order readings with both expected ends in three activated samples. We found one in five comparison samples.",
          kind: "Alternative explanation",
          right: "A circle already present in the cell, a copying error or RNA from another source could also produce a backwards reading. Separate checks found no unusual folding pattern, and ordinary fragment lengths could explain the paired readings.",
          refs: [0, 1]
        },
        {
          point: 13, position: "Context",
          left: "The backwards readings suggested possible sequences for the missing middle pieces.",
          kind: "Alternative explanation",
          right: "In one small subset, five of eleven proposed pieces also matched another gene or a related inactive copy. Their source remains uncertain.",
          refs: [1]
        },
      ]
    },
    {
      title: "What the backwards joins mean for insulin",
      sources: [preprint('figure 1, p. 2 and §3.5, pp. 11–12'), third('the-missing-piece','The missing piece'), third('the-longest-of-the-original-six','Insulin in beta cells')],
      rows: [
        {
          point: 14, position: "For",
          left: "We found backwards readings in beta-cell lines, including two possible insulin joins.",
          kind: "Limitation",
          right: "Neither matched any of the six original gaps. We cannot tell whether either came from a closed ring or from the same molecule as a forward join.",
          refs: [0, 2, 1]
        },
        {
          point: 15, position: "Context",
          left: "The proposed insulin mechanism depends on the two outer pieces joining together.",
          kind: "Uncertainty",
          right: "What happens to the middle piece is a separate question. A backwards reading alone cannot establish that the middle formed a ring.",
          refs: [0, 1]
        },
      ]
    },
  ],
  [
    {
      title: "Where ribosomes pause",
      sources: [footprints, preprint('table 2 and figure 3, pp. 8–9')],
      rows: [
        {
          point: 5, position: "Context",
          left: "Ribosomes read RNA three letters at a time. A join can spell “stop” in one grouping and something else in another. The stretch of RNA a ribosome protects tells us where it paused.",
          kind: "Limitation",
          right: "A pause can show where reading stopped. It cannot tell us whether the cell finished making a protein.",
          refs: [0]
        },
        {
          point: 6, position: "For",
          left: "In lung cells, 199 of 241 distinct patterns lined up at the expected stop, compared with 59 of 234 when the stop appeared only in a shifted grouping. All 12 samples we could compare showed the same trend.",
          kind: "Limitation",
          right: "Some stops were close to the join without crossing it.",
          refs: [0, 1]
        },
        {
          point: 7, position: "For",
          left: "Requiring the stop itself to cross the join still gave 164 of 197 patterns in the expected grouping against 56 of 221 in a shifted grouping.",
          kind: "Limitation",
          right: "These patterns come from the same samples. The stricter comparison tests the position of a pause. It gives no direct measurement of a finished protein.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "Could repeated readings explain the pattern?",
      sources: [update('Repeated sites and controls'), footprints, preprint('§3.3, p. 8')],
      rows: [
        {
          point: 8, position: "For",
          left: "We removed repeated sites and any sites also seen in six cell-free samples. In the main group, 56 of 61 patterns still lined up at the expected stop, against 7 of 19 with a shifted stop and 25 of 93 with an ordinary three-letter sequence.",
          kind: "Uncertainty",
          right: "A stricter check in a smaller group gave a less clear difference of 17 of 22 against 7 of 14.",
          refs: [0]
        },
        {
          point: 9, position: "Context",
          left: "We also compared how often gaps appeared. This is a separate question from where a ribosome paused.",
          kind: "Limitation",
          right: "We chose the comparisons after seeing the data. In two sets of 17 comparisons, none met the statistical threshold once we accounted for how many we made.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "Changing one letter in a stop signal",
      sources: [update('Stop sequences and their controls')],
      rows: [
        {
          point: 10, position: "For",
          left: "At the join, the stop signal UGA lined up with a pause in 28 of 30 cases. UGG, which usually lets reading continue, lined up in just 1 of 5.",
          kind: "Limitation",
          right: "After we excluded repeated sites and matches in cell extracts, no eligible UGG examples remained to repeat the comparison.",
          refs: [0]
        },
        {
          point: 11, position: "For",
          left: "Further along the message, two other stop signals, UAA and UAG, still stood out from similar three-letter groups.",
          kind: "Counterevidence",
          right: "In some comparisons further along, UGA and UGG lined up with pauses equally often or almost equally often.",
          refs: [0]
        },
        {
          point: 12, position: "For",
          left: "We also saw pauses two groups of three letters beyond the join.",
          kind: "Limitation",
          right: "This result depended heavily on how much RNA we could read on each side of the join.",
          refs: [0]
        },
      ]
    },
    {
      title: "The length of the protected RNA",
      sources: [update('Footprint lengths')],
      rows: [
        {
          point: 13, position: "For",
          left: "In the combined comparison, 16 of 21 active runs contributed data. On average, ribosomes protected slightly longer stretches of RNA at stops than elsewhere. The average difference was less than one letter. It persisted after we removed repeated sites and matches in cell extracts.",
          kind: "Limitation",
          right: "The difference weakened when we compared only with shifted reading frames. The length alone cannot tell us what joined the RNA or whether the cell finished making a protein.",
          refs: [0]
        },
      ]
    },
    {
      title: "What the control samples tell us",
      sources: [{label:'Pond · section 5',href:'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'}, update('Flu and mixed-species comparisons')],
      rows: [
        {
          point: 14, position: "Against",
          left: "Pond found no corresponding sign of reading across joins in a flu study.",
          kind: "Limitation",
          right: "OpenIslet found very few qualifying gaps in the starting RNA, so there were few chances to see this signal. The flu and lung-cell studies also read the samples differently.",
          refs: [0, 1]
        },
        {
          point: 15, position: "Context",
          left: "In a separate study, the human control already showed markers of an antiviral response and gaps with the expected letters at both ends.",
          kind: "Limitation",
          right: "That makes the control a difficult starting point for comparison. Those markers alone cannot tell us whether RNase L was active or when the joins formed.",
          refs: [1]
        },
        {
          point: 16, position: "Context",
          left: "The mixed samples contained more joins between human and mouse sequences than the comparison model predicted.",
          kind: "Uncertainty",
          right: "The extra joins do not tell us whether they formed inside living cells or after the cells were broken open.",
          refs: [1]
        },
      ]
    },
    {
      title: "What we know about insulin",
      sources: [third('the-longest-of-the-original-six','The 93-letter gap'), second('did-the-gaps-create-extra-stop-signals','Expected stops'), update('Insulin limits'), footprints],
      rows: [
        {
          point: 17, position: "Context",
          left: "The longest of the six insulin gaps appeared in RNA collected with ribosomes from a beta-cell line. Two readings agreed. A second sample gave a shorter match.",
          kind: "Limitation",
          right: "The two readings came from a single DNA copy. Finding the message alongside ribosomes does not show that a ribosome read across the join.",
          refs: [0]
        },
        {
          point: 18, position: "Context",
          left: "In a separate study of inflammatory signals, none of the six lanes checked had a qualifying fragment protected by a ribosome.",
          kind: "Limitation",
          right: "The samples offered too few chances to see a rare join to rule out a response to inflammation.",
          refs: [0]
        },
        {
          point: 19, position: "Context",
          left: "The 93-letter insulin gap removes the usual stop signal.",
          kind: "Missing test",
          right: "None of the six insulin joins creates the early stop used in the lung-cell test. That test cannot tell us whether ribosomes read across these insulin joins.",
          refs: [0, 2, 3]
        },
        {
          point: 20, position: "Context",
          left: "In a broader check across genes in human islets, 17 gaps could spell a new stop.",
          kind: "Alternative explanation",
          right: "The sequences alone predicted about 17. We counted possible stops in the RNA, without measuring whether ribosomes paused there.",
          refs: [1]
        },
      ]
    },
  ],
  [
    {
      title: "Which fragments the predictions point to",
      sources: [first('36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5','Table 5'), second('14-can-we-find-the-protein','Additional gaps')],
      rows: [
        {
          point: 4, position: "Context",
          left: "Our first report predicted 16 possible protein fragments, each nine building blocks long. Six crossed a proposed join. Five spanned the first change in the protein sequence.",
          kind: "Missing test",
          right: "The predictions tell us what to look for. They cannot show whether a cell made a fragment or displayed it on its surface.",
          refs: [0]
        },
        {
          point: 5, position: "Context",
          left: "None of 494 predicted sequences, including those 16, exactly matched a name in nearly three million immune database records.",
          kind: "Limitation",
          right: "We checked only the names of the records. A fragment could already be known under a different name.",
          refs: [0]
        },
        {
          point: 6, position: "Context",
          left: "The follow-up found three more insulin gaps ending at the same position. One removes exactly 23 groups of three RNA letters, keeping the rest of the message in step.",
          kind: "Missing test",
          right: "We still lack evidence that the cell made the predicted protein from this message.",
          refs: [1]
        },
      ]
    },
    {
      title: "How much could the searches miss?",
      sources: [
        first('36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5','First search'),
        second('looking-for-the-pieces','Follow-up searches (§14)'),
        preprint('table 5, p. 15'),
        {label:'PXD045211',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD045211'},
        {label:'PXD045265',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD045265'},
        {label:'PXD042711',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD042711'},
        second('protein-evidence','Protein evidence (§18)'),
      ],
      rows: [
        {
          point: 7, position: "Against",
          left: "Our first search found no convincing match for the altered fragments.",
          kind: "Limitation",
          right: "In untreated human islets (PXD045211), the search recovered only 63 of 170 eligible reference spectra for ordinary insulin fragments.",
          refs: [0, 3]
        },
        {
          point: 8, position: "Context",
          left: "A separate search of 16 beta-cell files (PXD045265, no viral exposure) recovered 78 of 82 reference matches for ordinary insulin fragments nine amino acids long. None of the 401 candidate entries for the six proposed joins passed.",
          kind: "Limitation",
          right: "The islet and beta-cell searches used different reference sets. Finding ordinary insulin tells us little about the chance of spotting a rare altered fragment.",
          refs: [1, 4]
        },
        {
          point: 9, position: "Context",
          left: "In five files from a virus-exposed beta-cell line (PXD042711), we found ordinary insulin fragments. None of the predicted altered pieces passed the stricter check.",
          kind: "Limitation",
          right: "Exposure was brief and the files covered limited material. The studies that looked more deeply covered different conditions.",
          refs: [1, 6, 2, 5]
        },
      ]
    },
    {
      title: "What the 84 searches covered",
      sources: [peptide, preprint('§3.6, pp. 13–15')],
      rows: [
        {
          point: 10, position: "Context",
          left: "Across seven studies, we ran 84 searches. Of the 63 distinct human files, 39 came from islets or beta cells and 24 from other sources.",
          kind: "Limitation",
          right: "We searched some files more than once. The 84 searches do not represent 84 independent samples.",
          refs: [0, 1]
        },
        {
          point: 11, position: "Context",
          left: "We identified at least one protein fragment in 58 of the 63 files.",
          kind: "Uncertainty",
          right: "That count gives no estimate of how often the search would miss a rare new fragment.",
          refs: [0]
        },
        {
          point: 12, position: "Context",
          left: "In the first 29 files, we looked for fragments crossing forward joins. The stricter threshold gave no new candidate. A looser threshold gave 13 possibilities.",
          kind: "Counterevidence",
          right: "Deliberately incorrect sequences also matched once at the stricter threshold and 12 times at the looser one. That leaves no convincing identification.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "Another way to make an unfamiliar fragment",
      sources: [
        third('a-different-way-to-make-an-unfamiliar-piece','Alternative reading frame'),
        preprint('§3.6, pp. 13–15'),
        third('a-different-way-to-make-an-unfamiliar-piece','One uncertain lead'),
      ],
      rows: [
        {
          point: 13, position: "Context",
          left: "A later search of the same beta-cell dataset (PXD045265) found a different protein fragment in 14 of 16 files.",
          kind: "Alternative explanation",
          right: "A cell could make it by reading an intact message called CHGA in a different grouping. Finding an unfamiliar fragment alone cannot show that cells cut and rejoined RNA.",
          refs: [0, 1]
        },
        {
          point: 14, position: "Context",
          left: "A later search found one weak candidate crossing a backwards join.",
          kind: "Counterevidence",
          right: "Across the 55 human files searched for backwards joins, two deliberately incorrect sequences also matched. One match came from the same beta-cell cohort and the other from a lung-cell control. We cannot confidently identify this fragment.",
          refs: [2, 1]
        },
      ]
    },
    {
      title: "A separate check in intestinal cells",
      sources: [third('a-separate-check-in-intestinal-cells','Intestinal cells')],
      rows: [
        {
          point: 15, position: "Against",
          left: "Two searches of the same six intestinal-cell measurements found no predicted fragment that passed the stricter threshold.",
          kind: "Limitation",
          right: "These measurements came from intestinal cells, outside the 63 human files above. They cannot settle what beta cells display.",
          refs: [0]
        },
        {
          point: 16, position: "Context",
          left: "The search recovered 161 of 190 previous detections.",
          kind: "Limitation",
          right: "It recovered only 9 of 24 detections seen in a single file. Rare signals were easier to miss.",
          refs: [0]
        },
      ]
    },
  ],
  [
    {
      title: "Why look for a T-cell response?",
      sources: [second('why-a-persons-own-biology-could-matter','Sequence comparisons'), {label:'Skowera et al. (2008)',href:'https://www.jci.org/articles/view/35449'}, {label:'Kracht et al. (2017)',href:'https://pubmed.ncbi.nlm.nih.gov/28263308/'}],
      rows: [
        {
          point: 5, position: "Context",
          left: "HLA class I molecules display small protein fragments on a cell’s surface. Researchers have found human T cells that recognise fragments made during insulin production, including an unusual product called INS-DRiP.",
          kind: "Missing test",
          right: "The unusual product comes from a different way of reading the message. Neither human study tested any of the six proposed RNA joins.",
          refs: [1, 2]
        },
        {
          point: 6, position: "Context",
          left: "One predicted fragment shares six building blocks with part of INS-DRiP.",
          kind: "Uncertainty",
          right: "T cells may recognise a different part of INS-DRiP. The shared sequence alone does not establish that they recognise the predicted fragment.",
          refs: [0, 2]
        },
        {
          point: 7, position: "Context",
          left: "Another prediction shares eight of nine building blocks with a piece of ordinary insulin.",
          kind: "Missing test",
          right: "We do not know whether a T cell that recognises the ordinary piece would respond to the changed one.",
          refs: [0]
        },
      ]
    },
    {
      title: "What studies in people can tell us",
      sources: [second('12-what-studies-in-people-tell-us','Human studies'), {label:'TEDDY study',href:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6898786/'}, {label:'Donor study',href:'https://link.springer.com/article/10.1007/s00125-025-06384-9'}, {label:'Individual islets',href:'https://link.springer.com/article/10.1007/s00125-026-06934-9'}],
      rows: [
        {
          point: 8, position: "Context",
          left: "In children at increased genetic risk, prolonged signs of enterovirus B were linked to higher odds of developing persistent antibodies against islet cells.",
          kind: "Limitation",
          right: "The study did not establish a link to clinical diabetes. Finding the virus in stool cannot show whether it was in the pancreas.",
          refs: [0, 1]
        },
        {
          point: 9, position: "Context",
          left: "Five of nine donors with several kinds of islet autoantibodies but no clinical diabetes had some islets with unusually high levels of HLA class I.",
          kind: "Missing test",
          right: "We know how much of the display molecule was present. We do not know which fragments it displayed.",
          refs: [0, 2]
        },
        {
          point: 10, position: "Context",
          left: "A study of individual islets linked nearby immune cells with the machinery that displays protein fragments.",
          kind: "Limitation",
          right: "In those data, OpenIslet could compare three OAS proteins with another protein called ADAR1 in just one donor. That is too little to establish a pattern across people.",
          refs: [0, 3]
        },
      ]
    },
    {
      title: "What happened after diagnosis",
      sources: [second('after-diagnosis','After diagnosis'), {label:'Krogvold et al. (2023) · One-year trial',href:'https://pubmed.ncbi.nlm.nih.gov/37789144/'}, {label:'Mynarek et al. (2025) · Three-year follow-up',href:'https://pubmed.ncbi.nlm.nih.gov/39804800/'}],
      rows: [
        {
          point: 11, position: "Context",
          left: "A trial followed 96 children and teenagers newly diagnosed with type 1 diabetes. After a year, those given two antiviral drugs had a higher average C-peptide response after a meal than those given a placebo. C-peptide shows how much insulin the body still makes.",
          kind: "Limitation",
          right: "At two and three years the difference was no longer clear. The trial measured insulin production after diagnosis. It could not tell us how the disease began or whether T cells recognised a fragment made from rejoined RNA.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 2]
        },
      ]
    },
    {
      title: "Recognition and damage are separate questions",
      sources: [third('two-links-to-confirm','What remains open'), preprint('§4.1, p. 16'), {label:'Gonzalez-Duque et al., Cell Metab (2018)',href:'https://pubmed.ncbi.nlm.nih.gov/30078552/'}],
      rows: [
        {
          point: 12, position: "Context",
          left: "If a beta cell displays a new insulin fragment, a T cell might recognise it. That is the proposed link between a change in RNA and an immune response.",
          kind: "Missing test",
          right: "Both healthy donors and people with type 1 diabetes had naïve CD8+ T cells that recognised other beta-cell fragments. No study here has followed one of these joins through display, recognition and beta-cell loss. These studies involve different people. The evidence does not justify a claim about prevention or treatment.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 1, 2]
        },
      ]
    },
  ],
];

// Reuse the exact same classifications on the web and in read-only lookups.
export function counter(kind: Comparison['kind'], position: Comparison['position']) {
  if (kind==='Missing test') return 'Untested';
  if (position!=='Against' && (kind==='Counterevidence' || kind==='Alternative explanation')) return 'Against';
  return 'Limit';
}
