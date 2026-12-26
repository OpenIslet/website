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
      sources: [third('antiviral','Viral sensing'), preprint('§§1, 4.1, pp. 2–3, 16'), preprint('§4.2, p. 16'), preprint('§§1, 2.1, pp. 3–4'), first('33-viral-marker-stratification-within-published-cvb3-beta-cells-across-four-donors-table-3','Motif counts'), second('9-why-the-letters-at-the-edges-matter','Cut positions'), third('inheritance','IFIH1')],
      rows: [
        {
          point: 6, position: "Context",
          left: "MDA5 helps cells sense viral RNA. Experiments in human cell lines show that OAS proteins can switch on RNase L, an enzyme that cuts RNA.",
          kind: "Limitation",
          right: "Experiments in human cell lines show how cells defend themselves. They cannot tell us whether the same response produced the insulin gaps in the islet studies.",
          refs: [0, 1, 6, 2], leftRefs: [0, 1, 6], rightRefs: [2]
        },
        {
          point: 7, position: "Context",
          left: "RNase L often cuts just after the letter pairs UU or UA. We looked for these letters at the edges of gaps in RNA.",
          kind: "Uncertainty",
          right: "Finding UU or UA at the edges of a gap cannot by itself identify which enzyme cut an insulin message.",
          refs: [3, 2, 4, 5], leftRefs: [3], rightRefs: [2, 4, 5]
        },
      ]
    },
    {
      title: "Lung cells with and without RNase L",
      sources: [first('31-dataset-inventory--positive-control-calibration-table-1','Lung-cell controls'), second('what-changed-in-the-direct-rna-search','Search scope'), preprint('archive · Table 05'), update('16-library comparison'), { label: 'PRJNA1269731', href: 'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731' }],
      rows: [
        {
          point: 8, position: "For",
          left: "An initial search of part of each of four lung-cell runs found five sites with the expected pattern in activated cells. The single mock run and the single run lacking RNase L showed none.",
          kind: "Limitation",
          right: "The four runs from the first lung-cell screen also appear in the 27-run analysis. Neither search establishes what happens in beta cells.",
          refs: [0, 2], leftRefs: [0], rightRefs: [0, 2]
        },
        {
          point: 9, position: "For",
          left: "A small direct RNA search found 18 sites in the activated lung-cell sample (SRR33793356) and none in the control (SRR33793357). Neither sample lacked the gene.",
          kind: "Limitation",
          right: "The later 12-run and 16-library searches reused the first two samples. Their results overlap.",
          refs: [0, 4, 1, 3], leftRefs: [0, 4], rightRefs: [0, 1, 3]
        },
      ]
    },
    {
      title: "Two versions of the virus sensor gene",
      sources: [third('a-difference-in-the-virus-sensor','The IFIH1 comparison'), preprint('§3.5, p. 13'), {label:'OI-RES-003 annex · model_normalization.tsv', href:'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 10, position: "Context",
          left: "Researchers compared stem-cell islets carrying two versions of IFIH1, the gene for MDA5. In all 16 comparisons, messages for OAS3, OAS1 and RNASEL took up a larger share of the RNA in the line associated with higher diabetes risk.",
          kind: "Limitation",
          right: "The other line had more insulin RNA. Leaving insulin out of the total kept all three shares higher in all 16 pairs. Per insulin-rich profile, OAS3 was higher in all 16 pairs, OAS1 and RNASEL in 15 each.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 2]
        },
        {
          point: 11, position: "Context",
          left: "Of these three genes, OAS3 showed the largest median difference. Its share was 8.25 times as high in the A946T line under the stricter definition of an insulin-rich profile.",
          kind: "Uncertainty",
          right: "Some differences were present before stimulation. Both lines came from one genetic background. The study had no third line carrying the reference version of IFIH1.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "The letters at the edges of gaps",
      sources: [second('5-a-pattern-beyond-insulin','Across genes'), second('9-why-the-letters-at-the-edges-matter','Cut positions'), update('Islet counts'), {label:'OI-RES-002 data · rp_rates.csv and motifs.csv',href:'https://doi.org/10.5281/zenodo.25443645'}, {label:'B4 · SRR26836513',href:'https://www.ebi.ac.uk/ena/browser/view/SRR26836513'}, {label:'B3 · GSE274264',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264'}, {label:'B4 · GSE247806',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806'}],
      rows: [
        {
          point: 12, position: "For",
          left: "After 24 hours of B4 exposure, the gene-adjusted rate of gaps with the expected letters at both ends rose 3.57-fold across 75 ribosomal protein genes in one donor. A broader rule that allowed ambiguous positions gave a 1.67-fold rise.",
          kind: "Limitation",
          right: "At 24 hours, the gene-adjusted rate of other gaps rose 1.47-fold. Before adjusting for genes, gaps with UU or UA at one end and UG or UC at the other rose 3.01-fold. In insulin-rich groups, gaps with at least one end pair starting with a letter other than U rose 1.50-fold at 24 hours and 1.75-fold at 48 hours before adjustment. Only 18 labels supported the latter estimate.",
          refs: [0, 3, 1], leftRefs: [0, 3], rightRefs: [0, 1, 3]
        },
        {
          point: 13, position: "For",
          left: "An unpublished analysis of one B4 islet sample at 24 hours compared two neighbouring positions where the copying process switched templates. At all seven sites, groups with a strong viral signal had a higher share of 5′ cDNA ends just after UA than groups with no signal.",
          kind: "Limitation",
          right: "These ends reflect the copying process and cannot identify a cut or its cause. An unpublished check at 381/382 found that the shift reversed in groups with less than 8% mitochondrial RNA. In a separate B3 study, a viral mimic shifted the balance the other way across four sites combined. Methods 2 describes the unpublished source records.",
          refs: [1, 4, 6, 5], leftRefs: [1, 4, 6], rightRefs: [4, 6, 5]
        },
        {
          point: 14, position: "For",
          left: "At 48 hours in the same B4 donor, gaps with the expected letters rose 7.7-fold per million intact labels across 81 genes. This rate has no adjustment for individual genes. The rate for gaps with neither pair starting with U stayed flat.",
          kind: "Limitation",
          right: "The panels use different counting rules, so comparing 75 genes at 24 hours with 81 at 48 hours cannot show a time trend. On the same 75-gene panel, the adjusted ratios were 3.57 at 24 hours and 5.95 at 48 hours. Both used one control without a stated time.",
          refs: [2, 0, 3], leftRefs: [2], rightRefs: [0, 2, 3]
        },
      ]
    },
    {
      title: "When both patterns appeared in one droplet",
      sources: [second('6-two-patterns-in-the-same-droplets','B4 overlap'), second('7-a-second-test-of-the-overlap','B3 comparison'), {label:'OI-RES-002 data · overlap.csv and 06_adjustment.csv',href:'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 15, position: "For",
          left: "Researchers collected RNA in tiny droplets. After one day of B4 exposure, 17 of 48 droplets with an insulin gap also showed the expected gap pattern in messages for making ribosomes. We expected about 10 after accounting for readable RNA, mitochondrial RNA share, viral signals and other ribosomal gaps.",
          kind: "Limitation",
          right: "One droplet can hold material from several cells. Finding both patterns together cannot show that one cell or one enzyme produced both.",
          refs: [0, 2], leftRefs: [0, 2], rightRefs: [0]
        },
        {
          point: 16, position: "For",
          left: "In the B3 study, 79 of 184 droplets with an insulin gap showed both patterns, compared with about 53 expected. Both studies showed extra overlap under several ways of comparing similar droplets.",
          kind: "Alternative explanation",
          right: "In the exposed B4 sample, 25 of 29 groups with an insulin gap and another ribosomal gap had mixed letters at the ribosomal gap edges. Even in the unexposed sample, three groups showed both target patterns, with about one expected. Four comparison insulin gaps showed no excess overlap. See Methods 2.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 1, 2]
        },
      ]
    },
    {
      title: "How the choice of comparison matters",
      sources: [second('how-much-did-the-overlap-depend-on-matching','Matched groups'), second('which-gaps-account-for-the-difference','Which gaps contributed'), {label:'OI-RES-002 data · matching.csv',href:'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 17, position: "For",
          left: "In 101 B3 pairs matched on the exact count of other ribosomal gaps and similar sample features, the expected pattern appeared in 25 droplets with an insulin gap and 14 without one.",
          kind: "Limitation",
          right: "Of 79 B3 droplets with both patterns, 54 had no close match. The 19 vs 8 pairs that differed gave an odds ratio of 2.38 (95% confidence interval 0.99–6.27, two-sided p = 0.0522), compatible with no difference.",
          refs: [0, 2]
        },
        {
          point: 18, position: "For",
          left: "In 20 B4 pairs matched on the count of other ribosomal gaps, seven droplets with an insulin gap showed the expected pattern and none of their partners did (two-sided p = 0.0156). Ten of the original 17 droplets with both patterns had no match.",
          kind: "Uncertainty",
          right: "The same gaps did not account for the extra overlap in both studies. In the closer comparison, droplets carrying the 93-letter gap plus another gap accounted for 83% of the excess in B3. Droplets without the 93-letter gap accounted for 70% in B4.",
          refs: [0, 2, 1], leftRefs: [0, 2], rightRefs: [1]
        },
      ]
    },
  ],
  [
    {
      title: "Joins in RNA read directly from lung cells",
      sources: [{label:'Claude Conjecture 26',href:'https://conjectures.claude.com/genome-gazing/26'}, native, preprint('§3.2, pp. 6–7'), preprint('§2.1, p. 3'), {label:'Pond · section 4',href:'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'}],
      rows: [
        {
          point: 7, position: "For",
          left: "Claude Conjecture 26 reported 703 distinct joins with the antiviral defence active and 26 in the control. Both counts came from wild-type lung cells and RNA with a poly(A) tail.",
          kind: "Limitation",
          right: "With narrower rules, OpenIslet found 332 and 21 distinct sites in the same two samples. The 332 sites spanned 277 genes. The size of the difference depends on which joins qualify.",
          refs: [0, 1, 2], leftRefs: [0, 1],
          rightRefs: [1, 2]
        },
        {
          point: 8, position: "For",
          left: "In wild-type lung cells, the rate of gaps with two expected ends was 15.19 times the control rate per intact RNA read. This count used RNA with a poly(A) tail and included sites also seen in extracts.",
          kind: "Limitation",
          right: "Including short gaps and uncertain boundaries in the wild-type comparison gave just 0.92 times the control rate. The increase depends on which gaps qualify.",
          refs: [1, 2],
          rightRefs: [1]
        },
        {
          point: 9, position: "For",
          left: "In lung cells lacking XRN1, the rate of gaps with two expected ends was 28.44 times the control rate in RNA with a poly(A) tail, before excluding sites also seen in extracts.",
          kind: "Limitation",
          right: "Both comparisons used one sample per condition in the same study. Pond compared the two activated samples directly. The rates were similar with and without XRN1 (24.4 and 23.6 per 100,000 mapped reads).",
          refs: [1, 2, 3, 4], leftRefs: [1, 2],
          rightRefs: [1, 3, 4]
        },
        {
          point: 10, position: "For",
          left: "For gaps where neither end started with U, the rate was 1.12 times the control rate in wild-type lung cells and 0.89 times in cells lacking XRN1.",
          kind: "Limitation",
          right: "In wild-type lung cells, gaps with one UU or UA end and one UC or UG end reached 7.37 times the control rate. The increase extended beyond gaps with two expected ends.",
          refs: [2]
        },
        {
          point: 11, position: "For",
          left: "Before excluding sites found in extracts, 13 gap positions in 11 genes appeared in both activated lung samples and neither control.",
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
          left: "After excluding the 85 sites also seen in broken-cell extracts, wild-type lung cells still showed 12.22 times the control rate in RNA with a poly(A) tail.",
          kind: "Limitation",
          right: "This check removes known matches. Other joins could also have formed after the cells were opened.",
          refs: [0, 1]
        },
        {
          point: 13, position: "For",
          left: "After the same 85 exclusions, lung cells lacking XRN1 showed 23.50 times the control rate in RNA with a poly(A) tail.",
          kind: "Limitation",
          right: "This second comparison came from the same study. It cannot establish when the remaining joins formed.",
          refs: [0, 1]
        },
        {
          point: 14, position: "For",
          left: "A second method used 48-base stretches of RNA from the same study. Before excluding sites found in extracts, the four activated whole RNA libraries had 14.96 times the rate per read in the four comparison libraries.",
          kind: "Limitation",
          right: "It used the same samples. The two methods check one dataset.",
          refs: [0]
        },
        {
          point: 15, position: "For",
          left: "In lung cells lacking XRN1, RNA collected with groups of ribosomes still showed an increase after the 85 exclusions. The counts were 24 versus six and the rate per intact read was 10.33 times the control rate.",
          kind: "Limitation",
          right: "A separate comparison before exclusions found no clear preference for groups over single ribosomes at seven recurring nuclear sites. All seven also appeared in broken-cell extracts.",
          refs: [0]
        },
      ]
    },
    {
      title: "When a join could have formed",
      sources: [{label:'Pond · section 3',href:'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'}, update('Cell-free comparisons')],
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
          left: "OpenIslet found 46 of 592 lung ribosome footprint sites in six kidney-cell extracts. The same study’s eight intact-cell libraries matched two sites, one new, bringing the combined count to 47. Matches to direct lung RNA stayed at 84 of 651 sites.",
          kind: "Limitation",
          right: "OpenIslet found no detectable ordinary insulin RNA at the six sites in the HEK293 extracts. Those samples could not test the six insulin joins.",
          refs: [1]
        },
        {
          point: 18, position: "Against",
          left: "Pond found gaps after RNase A treatment of purified RNA from HCT116 and HT29 cells (SRP564862). Their ends favoured U or C. These gaps could arise during preparation without living cells.",
          kind: "Limitation",
          right: "In the OpenIslet audit, purified RNA with MDA5 and RNase A showed 36.5 times the untreated rate of gaps with a different end pattern (uCT, 129 versus four). Neither sample showed the pattern sought in insulin (uAA). This comparison cannot explain the six insulin gaps individually.",
          refs: [0, 1],
          rightRefs: [1]
        },
      ]
    },
    {
      title: "The six insulin gaps",
      sources: [insulin, second('2-the-same-six-gaps-turn-up-again','Second study'), update('Sequence catalogue'), update('Shared B4 reads')],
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
          left: "All six gaps appeared again in one sample from a separate study of the related virus B4. Some reads from this donor (paired preparation A) also appeared under companion series B in another archive.",
          kind: "Limitation",
          right: "The longest gap also appeared in two of the three B4 controls. One control (companion series B) shares reads with the paired preparation A mock sample. The gap alone cannot identify exposure.",
          refs: [1, 3], rightRefs: [1, 3],
          leftRefs: [1, 3]
        },
        {
          point: 21, position: "For",
          left: "None of 670,670 catalogued human RNA sequences matched continuously across any of the six joins, even allowing one changed letter.",
          kind: "Limitation",
          right: "That makes a known alternative message less likely. A copying error or a message missing from the catalogue could still explain a match.",
          refs: [0, 1, 2],
          rightRefs: [0, 1]
        },
      ]
    },
    {
      title: "The two 24-hour islet comparisons",
      sources: [first('32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2','Table 2'), second('3-about-35-times-the-rate-after-one-day','One day'), full, third('2-two-studies-of-human-islets','Counting rules')],
      rows: [
        {
          point: 22, position: "For",
          left: "In the main sample from each study, each of the six insulin gaps occurred more often after 24 hours of exposure than in the corresponding control.",
          kind: "Limitation",
          right: "When the later analysis counted separate starting positions, both controls also contained all six gaps. The earlier B4 count found five in mock. Finding a gap by itself cannot identify exposure.",
          refs: [2, 1, 3], leftRefs: [2],
          rightRefs: [1, 2, 3]
        },
        {
          point: 23, position: "For",
          left: "Across the six insulin gaps, the B3 sample from donor A at 24 hours had 4.19 times the rate in the 48-hour water control.",
          kind: "Limitation",
          right: "The exposed sample was labelled 24 hours and the water control 48 hours. Time could account for part of the difference.",
          refs: [2]
        },
        {
          point: 24, position: "For",
          left: "Across the six insulin gaps, the B4 sample from donor C at 24 hours had 3.34 times the rate in the mock control.",
          kind: "Uncertainty",
          right: "The B4 control time is unknown. The two studies counted readable insulin RNA differently, so these ratios cannot tell us which virus had the larger effect.",
          refs: [2]
        },
        {
          point: 25, position: "Context",
          left: "The first report’s 4.84-fold increase concerns gaps across many genes in donor A’s beta cells after 24 hours of B3 exposure, compared with water at 48 hours.",
          kind: "Limitation",
          right: "The 4.19-fold increase concerns six insulin gaps in the whole islet samples from the same donor. The two counts use different sets of cells and different denominators.",
          refs: [0, 2]
        },
        {
          point: 26, position: "For",
          left: "The second report counted 128 distinct insulin gap labels after B4 exposure and 39 in the control. Adjusting for the readable RNA on either side gave 3.41 to 3.73 times the control rate.",
          kind: "Limitation",
          right: "Counting separate starting positions in the same B4 samples later gave 144 labels versus 45 and a rate ratio of 3.34. These estimates describe one comparison.",
          refs: [1, 2, 3]
        },
      ]
    },
    {
      title: "One donor at 48 hours",
      sources: [timing, third('how-widely-the-gaps-appeared','Distribution'), preprint('figure 5, p. 14'),
        {label: 'Reader annex · coding_context.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 27, position: "For",
          left: "In B3 donor A, the whole-islet rate for the six gaps was 1.93 times the rate with water when both samples carried the 48-hour label.",
          kind: "Limitation",
          right: "This removes the difference in recorded time. It still gives only one comparison in one donor.",
          refs: [0, 2]
        },
        {
          point: 28, position: "For",
          left: "At 48 hours in B3 donor A, restricting the count to the four gaps with clear boundaries gave 2.47 times the water rate.",
          kind: "Limitation",
          right: "At 48 hours in B3 donor A, background insulin gaps outside the target class also rose to 1.58 times the water rate (149 vs 127 labels, adjusted for readable positions on the left). The background and target counts use different sets of positions. A broader change in the sample could contribute to the increase.",
          refs: [0, 1, 3], leftRefs: [0, 1], rightRefs: [0, 1, 3]
        },
        {
          point: 29, position: "For",
          left: "For B3 donor A at 48 hours, sampling the same number of read pairs from each sample would give an estimated 8.63 gap labels per 100 beta-cell droplets after exposure and 4.28 with water.",
          kind: "Limitation",
          right: "At 48 hours in B3 donor A, 33 of 1,182 exposed beta-cell droplets (2.79%) and 40 of 1,118 with water (3.58%) contained a gap. At equal reading depth, the expected shares were 2.79% and 2.77%. Just 14 exposed droplets held 83 of the 102 observed labels.",
          refs: [0, 1]
        },
      ]
    },
    {
      title: "All beta cells identified in one donor’s samples",
      sources: [first('32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2','Table 2'), third('comparing-whole-samples','Control timing'), second('what-about-the-two-keys','Virus mimic'), second('a1--insulin-gaps-in-samples-processed-together','Appendix A1'), {label:'OI-RES-003 annex · results/timing.tsv',href:'https://doi.org/10.5281/zenodo.25509563'}, {label:'OI-RES-002 data · 06_libraries.csv',href:'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 30, position: "For",
          left: "Across genes in donor A’s beta cells, 24 hours of B3 exposure gave 18 gaps in 771,778 tags versus four in 829,355 with water, a rate ratio of 4.84. At 48 hours, 13 gaps in 939,028 tags gave 2.87 times the water rate (nominal one-sided p = 0.0433).",
          kind: "Limitation",
          right: "Both comparisons used the same 48-hour water sample and included beta cells regardless of viral signal. Only the 48-hour B3 comparison matched the control time.",
          refs: [0, 1]
        },
        {
          point: 31, position: "For",
          left: "In donor A’s beta cells, the gap rate across genes after 24 hours of B3 exposure was 6.73 times the rate after 48 hours with the virus mimic poly(I:C). Using just the first 220 MiB of each file gave 4.70 times the rate.",
          kind: "Limitation",
          right: "The treatments lasted different lengths of time (24 versus 48 hours). The first comparison used unequal portions of the files (320 and 280 MiB) and reused the exposed cells from the water comparison. The mimic sample contributed only two gaps in 576,905 tags.",
          refs: [0, 1, 4]
        },
        {
          point: 32, position: "For",
          left: "In donor A, the follow-up found 208 insulin gap labels after 24 hours of B3 exposure and three after 48 hours with the virus mimic poly(I:C). Adjusting for readable RNA gave a rate ratio of 20.39.",
          kind: "Limitation",
          right: "In donor A, the count used the first 75 million read pairs after 24 hours of B3 exposure and 25 million after 48 hours with the mimic. It reuses the B3 sample SRR30167874 and depends on three labels in the mimic sample. Both treatments were active. This comparison cannot tell us whether cells with more viral material had more gaps.",
          refs: [2, 3, 4, 5], leftRefs: [2, 3, 4], rightRefs: [2, 3, 4, 5]
        },
        {
          point: 33, position: "For",
          left: "Using just the first 220 MiB of each file gave 6.76 times the water rate at 24 hours of B3 exposure and 4.04 times the water rate at 48 hours.",
          kind: "Limitation",
          right: "Those portions overlap the first comparison. Equal file sizes still leave differences in how much RNA was readable per cell.",
          refs: [0]
        },
      ]
    },
    {
      title: "Viral signals in B3-exposed beta cells",
      sources: [first('33-viral-marker-stratification-within-published-cvb3-beta-cells-across-four-donors-table-3','Table 3'), second('4-where-the-20-fold-result-fits','Viral signals'), third('inside-the-exposed-sample','Matched droplets'), preprint('§3.5, p. 11 and Table 4, p. 13'), third('7-the-pattern-in-insulin-copies','§7 · matched droplets'), {label:'OI-RES-003 annex · results/joint_bounds.tsv',href:'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 34, position: "For",
          left: "Among B3-exposed beta cells with at least 100 panel tags, those with at least three viral or reporter tags had 20 target gaps in 191,626 tags. Those with none had five in 1,042,462 tags, giving a rate ratio of 21.76. donor A contributed 16 of the 20 target gaps in the strong-signal group.",
          kind: "Limitation",
          right: "Cells with one or two marker tags were excluded. Other coding gaps also rose, by 3.44 times overall and 6.79 times in Donors 1–3. This comparison within exposed samples cannot estimate diabetes risk.",
          refs: [0, 1]
        },
        {
          point: 35, position: "For",
          left: "Three of four B3 donors had higher target gap rates in beta cells with a strong viral signal. The counts were two versus none in donor D, two versus one in donor E and 16 versus four in donor A.",
          kind: "Uncertainty",
          right: "donor B had no target gaps in either group. Other coding gaps were 17.35 times as frequent in the strong-signal group.",
          refs: [0]
        },
        {
          point: 36, position: "For",
          left: "A separate check matched cells by sequencing run, marker class and exact number of panel tags, without the 100-tag minimum. Weighted target counts were nine versus one at equal depth.",
          kind: "Limitation",
          right: "donor A supplied all ten weighted observations and 200 of 202 effective cells per group.",
          refs: [0]
        },
        {
          point: 37, position: "For",
          left: "At 24 hours, 43 of 233 strong-signal droplets in B3 donor A contained at least one of the six insulin gaps, compared with 12 of 995 low-signal droplets. The share was 15.30 times as high.",
          kind: "Limitation",
          right: "At 24 hours, matching on other insulin gaps left two to seven extra positive droplets on the strong-signal side among 151 pairs. Excluding droplets with at least 500 viral tags left 91 pairs and a range from three fewer to two more.",
          refs: [3, 4, 5], leftRefs: [3, 4], rightRefs: [3, 4, 5]
        },
        {
          point: 38, position: "For",
          left: "At 48 hours, 20 of 194 strong-signal droplets in B3 donor A contained at least one of the six insulin gaps, compared with 10 of 718 low-signal droplets. The share was 7.40 times as high.",
          kind: "Counterevidence",
          right: "At 48 hours, matching on other insulin gaps left zero to four extra positive droplets on the strong-signal side among 143 pairs. Excluding droplets with at least 500 viral tags left 89 pairs and a range from one fewer to three more.",
          refs: [2, 3, 5], leftRefs: [2, 3], rightRefs: [2, 3, 5]
        },
      ]
    },
    {
      title: "Stronger and weaker viral signals",
      sources: [first('33-viral-marker-stratification-within-published-cvb3-beta-cells-across-four-donors-table-3','Table 3'), second('4-where-the-20-fold-result-fits','Viral signals'), third('inside-the-exposed-sample','Matched droplets'), preprint('§§3.1, 3.5'), third('a-second-way-of-choosing-droplets','Insulin-rich droplets'),
        second('why-we-put-more-weight-on-the-first-day','Mitochondrial RNA'), second('could-the-result-come-from-damaged-cells','Cell damage'),
        preprint('§3.1, p. 6'), preprint('§3.5, p. 11'),
        {label:'Reader annex · bounds and site rates',href:'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 39, position: "For",
          left: "In the 24-hour B4 sample, insulin gaps were 14.34–14.45 times as frequent in insulin-rich groups with at least 10 viral counts as in those with fewer than 10.",
          kind: "Counterevidence",
          right: "At 48 hours in B4, the direction reversed. Only 12 groups remained on the lower-signal side.",
          refs: [1]
        },
        {
          point: 40, position: "For",
          left: "At 24 hours in B3, 55 of 312 insulin-rich droplets with a high viral signal had a gap, compared with 16 of 1,456 with a low signal. The proportion was 16.04 times as high.",
          kind: "Limitation",
          right: "This B3 comparison used only the first 100 million read pairs. Even a strong viral signal cannot show whether the individual cell in a droplet was infected.",
          refs: [4, 8]
        },
        {
          point: 41, position: "For",
          left: "At 24 hours in B4, 21 of 95 insulin-rich droplets with a high viral signal had a gap, compared with 11 of 1,001 with a low signal. The proportion was 20.12 times as high.",
          kind: "Limitation",
          right: "Counting by readable start in the same B4 sample gave a ratio of 16.25. Comparing high with middle signal gave 1.36, falling to 0.92 without the 298–348 gap. Tighter matching left only 11 pairs of droplets, with no positives on either side. The amount of readable RNA differed between B3 and B4.",
          refs: [4, 8], leftRefs: [4, 8], rightRefs: [4]
        },
        {
          point: 42, position: "For",
          left: "Even when we grouped repeat readings in the least favourable way, the high-signal group had a larger share of droplets with a gap in 11 of 12 comparisons.",
          kind: "Uncertainty",
          right: "For the 84-letter B3 gap, the possible difference ranged from −0.023 to +5.49 percentage points, even though the rate per readable start was 12.41 times as high. The 12 comparisons cover six gaps in each of the same two samples.",
          refs: [4, 9]
        },
        {
          point: 43, position: "For",
          left: "In the main B4 donor alone, restricting the comparison to groups with less than 15% mitochondrial RNA left a 24-hour gap rate 2.86–3.10 times the mock control rate.",
          kind: "Limitation",
          right: "With the same restriction at 48 hours, the B4 rate fell to about 0.60 times the mock control rate. Only two exposed labels remained. Mitochondrial RNA cannot tell us which cells were alive.",
          refs: [5, 6, 7], leftRefs: [5, 7], rightRefs: [5, 6, 7]
        },
      ]
    },
    {
      title: "Evidence from additional donors",
      sources: [second('which-samples-count','Three B4 pairs'), second('7-a-second-test-of-the-overlap','Other B3 donors'), full, update('Further islet checks'),
        second('a1--insulin-gaps-in-samples-processed-together','Appendix A1'), preprint('§3.1, p. 6'),
        {label: 'GSE274264', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264'},
        {label: 'GSE247806', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806'},
        {label: 'GSE335464', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464'},
        second('why-we-put-more-weight-on-the-first-day','Exact matches'), preprint('§3.5, pp. 10–11')],
      rows: [
        {
          point: 44, position: "For",
          left: "Two of the first three B3 donors had more insulin gap labels after exposure than with water. Across all three, we counted 12 labels after exposure and none with water. With a virus mimic we counted four.",
          kind: "Limitation",
          right: "One B3 donor supplied ten of the 12 labels, another two and the third none. Excluding that tie gave a one-sided sign test of p = 0.25. In a separate count only four of 223 likely beta-cell droplets showed a gap after exposure, versus none of 351 with water.",
          refs: [1, 4, 5, 6]
        },
        {
          point: 45, position: "Context",
          left: "Across three B4 sample pairs, 163 insulin gap labels matched all 91 letters of a read. These included both exposed and control samples.",
          kind: "Limitation",
          right: "The main pair alone supplied 155 of the 163 labels, with 118 after exposure and 37 in the control. The other two pairs together supplied just six and two, respectively.",
          refs: [0, 5, 9], leftRefs: [0, 5], rightRefs: [0, 9]
        },
        {
          point: 46, position: "For",
          left: "Separate laboratories reported the clearest increases in insulin gaps in one sample per study, donor A in B3 and paired preparation A in B4. We cannot establish whether any donors contributed to both studies.",
          kind: "Uncertainty",
          right: "In the two B4 archives, 3,866 insulin reads from exposed companion series A matched exposed paired preparation B in the regions checked. We could not establish whether their unexposed samples were independent.",
          refs: [2, 3, 6, 7, 8, 10], leftRefs: [2, 3, 6, 7, 10], rightRefs: [3, 7, 8]
        },
        {
          point: 47, position: "Against",
          left: "In B4 paired preparation B, readings set aside for a separate check showed no clear increase in insulin gaps. There were 5 matches in 3,000,698 readable starts after exposure and 4 in 2,295,678 control starts. The rate ratio was 0.96 (Poisson 95% CI 0.21–4.82). This interval assumes independent counts and excludes variation between samples or donors. See Data and methods for the full and equal-depth comparisons.",
          kind: "Limitation",
          right: "In the first 40 million pairs from exposed paired preparation B, the viral signal was 22.55 reads per million pairs, compared with about 688 for paired preparation A at 24 hours. That limits the comparison.",
          refs: [3, 7]
        },
        {
          point: 48, position: "Context",
          left: "In the B4 sample labelled two-lane preparation A, the first sequencing lane showed a strong viral signal, with 92,989 B4 reads in the 60 million records checked.",
          kind: "Limitation",
          right: "Neither first lane showed any of the six insulin gaps. In each first lane, the internal audit found one gap elsewhere in insulin with the expected letters at both ends. Insulin coverage was sparse in the second lanes. We found one possible 298–391 gap with an uncertain boundary in 149,867 readable starts after exposure and none in 432,888 control starts. Neither group showed any of the four unambiguous gaps.",
          refs: [3, 8]
        },
        {
          point: 49, position: "Context",
          left: "A second B4 archive, GSE335464, includes samples labelled companion series A and companion series B.",
          kind: "Limitation",
          right: "In the regions checked, 4,581 control and 4,597 exposed insulin reads from companion series B matched the corresponding paired preparation A samples. Neither companion series B nor exposed companion series A adds an independent donor. The extra checks found no clear increase in another B4 donor.",
          refs: [3, 7, 8], leftRefs: [3, 8], rightRefs: [3, 7, 8]
        },
      ]
    },
    {
      title: "Matching gap positions across tissues",
      sources: [second('8-twenty-places-where-the-gaps-line-up','Shared positions'), second('a2--matching-positions-between-islets-and-lung-cells','Matching rules'), second('could-another-gene-look-the-same','Gene identity'),
        {label: 'OI-RES-002 · 06_native_nulls.csv', href: 'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 50, position: "For",
          left: "Twenty gap positions in islet copies also appeared in RNA read directly from lung cells. Twelve had UU or UA at both ends and eight had UU or UA at one end and UG or UC at the other.",
          kind: "Limitation",
          right: "None was in insulin. Seven positions appeared only in exposed islets, 12 appeared in both exposed and comparison islets, and one appeared only with inflammatory signals.",
          refs: [0, 1], leftRefs: [0, 1], rightRefs: [0]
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
          left: "For gaps with UU or UA at one end and UG or UC at the other, 8 of 37 coding positions with exact 12-letter matches on both sides overlapped. That remained unusual after matching on gene, gap length and repeated letters at the edges (p = 0.0000372).",
          kind: "Limitation",
          right: "For gaps with UU or UA at both ends, a broader search allowing one mismatch found an overlap at 11 of 42 coding positions. After matching on gene and gap length, also accounting for repeated letters changed p from 0.000772 to 0.059. These comparisons were exploratory. The archive lacks the complete tables needed to recalculate the p-values independently.",
          refs: [1, 3]
        },
        {
          point: 53, position: "Context",
          left: "For three gaps in the gene RPL17, 21 of 39 short readings reached a letter that distinguished it from two similar genes. All 21 favoured RPL17.",
          kind: "Uncertainty",
          right: "The other 18 of 39 readings could not distinguish RPL17 from two similar genes. The article reports these counts, but the accompanying archive lacks the read-by-read comparison.",
          refs: [2]
        },
      ]
    },
    {
      title: "Direct readings of beta-cell RNA",
      sources: [third('what-about-the-original-insulin-message','Direct insulin readings'), second('what-about-the-two-keys','Earlier direct search'), {label: 'GSE167223', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE167223'},
        {label: 'OI-RES-002 · direct_gaps.csv', href: 'https://doi.org/10.5281/zenodo.25443645'},
        {label: 'Reader annex · baseline_controls.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 54, position: "Context",
          left: "In six direct RNA samples from the EndoC-βH1 beta-cell line (GSE167223), an early search detected two known insulin variants but found no convincing match to the six gaps among 30,713 usable readings.",
          kind: "Limitation",
          right: "The cells lacked the viral exposure of interest. The search recovered only 284 of 2,400 simulated examples of the 93-letter gap. Recovery ranged from 10.3% to 64.7% across the six simulated gaps. The search could easily miss a rare real gap.",
          refs: [1, 2, 3], leftRefs: [1, 2], rightRefs: [1, 2, 3]
        },
        {
          point: 55, position: "Context",
          left: "A second search of the same six GSE167223 samples from resting or inflamed EndoC-βH1 cells found no exact match to nine insulin joins among 24,478 comparable readings. The unpublished Extension 09 report (native/REPORT.md) describes a search allowing errors that flagged 76 possible 298–391 gaps. The underlying tables for those 76 checks were unavailable for review. None remained the best match in a wider search. For 65, the alternative matched a known form of insulin RNA (ENST00000421783.1). This check applies only to those 76 possible gaps.",
          kind: "Missing test",
          right: "Neither search in GSE167223 tested viral exposure. In the virus-exposed islets, the evidence for insulin gaps still comes from DNA copies.",
          refs: [0, 2, 4], leftRefs: [0, 2, 4], rightRefs: [0, 2]
        },
      ]
    },
    {
      title: "Repeat readings and differences in RNA letters",
      sources: [second('which-letter-was-on-the-copy','Position 400'), third('a-check-on-the-copier','Repeated copies'), third('two-letters-that-helped-us-tell-the-gaps-apart','The two versions'), update('Folding models'),
        {label:'Reader annex · marker checks',href:'https://doi.org/10.5281/zenodo.25509563'},
        {label: 'OI-RES-002 · 06_assigned.csv', href: 'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 56, position: "For",
          left: "In the 24-hour B3 sample, 92 of 688 gap labels appeared at reading starts at least ten letters apart. Repeated readings of the same tagged copy make a one-off reading error less likely.",
          kind: "Limitation",
          right: "A mistake in the first DNA copy could pass into every later copy. The share of labels supported by different starts was similar in the high- and low-signal groups (85 of 634 and 6 of 42).",
          refs: [1]
        },
        {
          point: 57, position: "Context",
          left: "One library combined samples from B3 donor D given water, a virus mimic or B3 (GSE274264, SRR30167886). This donor supplied 10 of the 12 exposed labels in the three-donor comparison. TA accounted for 49.64% of readings without a gap but appeared on 56 of 69 tags with the 59-letter gap (81.2%) and 68 of 130 with the 93-letter gap (52.3%).",
          kind: "Limitation",
          right: "A repeated letter makes the exact boundaries of both gaps ambiguous. The copies cannot tell us whether this difference arose in the cells or during preparation.",
          refs: [2, 4, 5], leftRefs: [2, 4, 5], rightRefs: [2]
        },
        {
          point: 58, position: "Context",
          left: "A stricter check of the same sample found TA on 19 of 28 tags with the 59-letter gap and 33 of 60 with the 93-letter gap.",
          kind: "Uncertainty",
          right: "The smaller difference was too uncertain to support a conclusion on its own (two-sided Fisher’s test, p = 0.352).",
          refs: [2, 4]
        },
        {
          point: 59, position: "Context",
          left: "Across four B4 conditions, 181 of 252 labels matching all 91 letters could be read at position 400. All 181 carried C and together they covered all six joins.",
          kind: "Limitation",
          right: "The reading describes the copies. It cannot establish which letters the donor inherited.",
          refs: [0]
        },
        {
          point: 60, position: "Against",
          left: "In a computer model of the full-length TA message, raising the model temperature from 37 °C to 53 °C raised the predicted chance of contact across the 59-letter gap from 4.29% to 23.66%. This could matter during copying.",
          kind: "Uncertainty",
          right: "The model predicted a larger difference between TA and CC at the 93-letter gap (29.90% vs 0.11% at 53 °C) than at the 59-letter gap (23.66% vs 8.70%). Yet the 93-letter gap showed little preference for TA. Shorter sequences reversed the 59-letter comparison at 53 °C. No single fold explained all six gaps. The model cannot establish the actual copying conditions or anyone’s inherited risk.",
          refs: [2, 3], leftRefs: [3], rightRefs: [2, 3]
        },
      ]
    },
    {
      title: "Three earlier searches with lower gap rates",
      sources: [first('35-descriptive-non-viral--cell-line-contrasts','Three comparisons'), first('31-dataset-inventory--positive-control-calibration-table-1','Table 1'), third('9-beyond-the-six-gaps','Later search'),
        {label: 'OI-RES-001 · panel inventory', href: 'https://doi.org/10.5281/zenodo.25407666'}, {label: 'OI-RES-002 · direct_runs.csv', href: 'https://doi.org/10.5281/zenodo.25443645'}],
      rows: [
        {
          point: 61, position: "Against",
          left: "The broad search of part of the EndoC-βH1 data (GSE278756) found fewer gaps after B4 exposure than in controls, 1.90 versus 7.04 per 100 million letters read across the gene panel.",
          kind: "Limitation",
          right: "A later search used the full nine samples from the same study, focused on 13 genes linked to beta cells and insulin storage and included gaps with just one expected end. The two searches asked different questions.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 1, 2]
        },
        {
          point: 62, position: "Context",
          left: "In the initial four runs from GSE148058, islets given interferon had 52.25 times as much OAS1 RNA as controls.",
          kind: "Counterevidence",
          right: "Despite that OAS1 increase, the interferon group had 1.90 gaps per 100 million letters read across the gene panel, compared with 3.76 in controls.",
          refs: [0, 1], leftRefs: [1], rightRefs: [0, 1]
        },
        {
          point: 63, position: "Against",
          left: "This early comparison used four of the same six direct RNA runs in GSE167223 as the insulin searches. The other two studies in this comparison analysed DNA copies. Across the gene panel, the beta-cell line given inflammatory signals had 7.46 gaps per 100 million letters read, compared with 16.06 in controls.",
          kind: "Limitation",
          right: "The samples, signals and amount of readable RNA differed across the three comparisons. They cannot establish that gaps occur only after viral exposure.",
          refs: [0, 1, 3, 4], leftRefs: [0, 1, 3, 4], rightRefs: [0, 1]
        },
      ]
    },
    {
      title: "Other messages in a beta-cell line",
      sources: [third('9-beyond-the-six-gaps','Beta-cell lines'), third('what-turned-up-twice','Recurring positions'), preprint('§3.5, pp. 11–12'),
        third('the-longest-of-the-original-six','Virus mimic'), preprint('§3.5, p. 12')],
      rows: [
        {
          point: 64, position: "For",
          left: "Across 13 beta-cell and storage-related genes, all six B4-exposed EndoC-βH1 samples in GSE278756 showed gaps, compared with none of three controls.",
          kind: "Limitation",
          right: "Only one of 20 original observations had the expected letters at both ends. That reading also contained a mismatch.",
          refs: [0, 4]
        },
        {
          point: 65, position: "For",
          left: "After excluding insulin and mismatches and grouping repeated readings, eight distinct gaps remained across the same six exposed samples. All six still had a gap.",
          kind: "Limitation",
          right: "All eight had the expected letters at just one end. None showed the pattern at both ends.",
          refs: [0]
        },
        {
          point: 66, position: "For",
          left: "In another EndoC-βH1 study (SRP646980), cells given a virus mimic had 14 reading patterns across the 13 genes, compared with one in controls. After grouping repeats within each sample, the mean rate per intact pair was 18.92 times as high as in controls. None of the 18 original observations in this strict search was in insulin.",
          kind: "Limitation",
          right: "One gene, CPE, contributed 9 of 18 observations and 8 of 14 patterns. Holding each gene’s share fixed across samples, based on pooled intact readings, gave a ratio of 14.92. Omitting CPE gave 5.76 with fixed shares and 8.06 with the original shares.",
          refs: [3, 4]
        },
        {
          point: 67, position: "For",
          left: "In the same virus-mimic comparison (SRP646980), each of the four exposed samples had a higher rate than any of the four controls.",
          kind: "Uncertainty",
          right: "Only four pairs and one qualifying control observation were available. We could not verify which samples were paired. All 24 possible pairings gave the same two-sided result (p = 0.125). The size of the difference remains uncertain.",
          refs: [3, 2]
        },
        {
          point: 68, position: "For",
          left: "The B4 and virus-mimic studies used the same EndoC-βH1 beta-cell line. All four shared gap positions had the expected letters at one end only. Two were in insulin, outside the original six gaps with matching letters at both ends. Both additional insulin gaps also appeared in islet studies.",
          kind: "Limitation",
          right: "One of those insulin gaps also appeared with inflammatory signals alone. Two other recurring gaps appeared in the IAPP message in both water controls and exposed samples. Recurrence cannot identify the cause.",
          refs: [1, 2]
        },
      ]
    },
    {
      title: "Stress without a virus",
      sources: [third('other-ways-a-cell-can-come-under-stress','Nonviral stress'), third('a-closer-look-inside-the-cell-nucleus','Cell nuclei'), preprint('§3.5, pp. 12–13'),
        {label: 'Reader annex · stress_rates.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 69, position: "Context",
          left: "Across 18 pairs of whole islet samples, we found 2 possible matches to the six gaps per 5,517,278 intact read ends covering insulin position 298 under nonviral stress, compared with 8 per 7,390,245 in controls.",
          kind: "Uncertainty",
          right: "The rate ratio was 0.335. The Poisson 95% confidence interval (0.03–1.68) assumes independent counts and does not account for samples from the same donor. With so few matches, an increase under some kinds of stress remains possible.",
          refs: [0, 2, 3]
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
          left: "In GSE237448, RNA copies from islet cell nuclei showed 39 insulin gap matches in the control and 68 under stress from brefeldin A. The rate rose from 0.45 to 0.72 per million readable starts. One reading can count at more than one position.",
          kind: "Limitation",
          right: "Two gaps with uncertain boundaries accounted for the increase. The four clearer gaps fell from 21 to 18 in total.",
          refs: [1, 2]
        },
        {
          point: 72, position: "Against",
          left: "Three of the four clearer gaps rose individually, from 0 to 2, 2 to 4 and 1 to 6 matches. The 298–382 gap fell from 18 to 6, so the total fell.",
          kind: "Uncertainty",
          right: "This was one pair of samples containing several cell types. We cannot conclude that the gaps require a virus.",
          refs: [1, 2], leftRefs: [2], rightRefs: [1, 2]
        },
      ]
    },
    {
      title: "Direct RNA readings from other laboratories",
      sources: [native, preprint('§3.2 and Table 1, pp. 6–7'), preprint('§3.2, p. 6'),
        {label: 'Reader annex · external_context.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'},
        {label: 'Reader annex · native_comparisons.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, preprint('§2.1 · mapped reads')],
      rows: [
        {
          point: 73, position: "For",
          left: "In intestinal cells (ERP138297), the sample with more viral material had nine matches to a preselected list of joins and the sample with less had none. Each match required at least 12 matching letters on each side.",
          kind: "Limitation",
          right: "There was just one sample on each side. Several readings can refer to the same gap position.",
          refs: [0, 1]
        },
        {
          point: 74, position: "For",
          left: "In a flu study (GSE308596), six readings at nine hours and one at three hours matched the list with at least 12 matching letters on each side.",
          kind: "Limitation",
          right: "Requiring 20 matching letters on each side left five readings at four positions at nine hours and one reading at three hours. Excluding ambiguous boundaries left four readings at three positions at nine hours and none at three hours. Both time points followed infection. There was no uninfected nine-hour control.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 2]
        },
        {
          point: 75, position: "For",
          left: "In lung cells exposed to SARS-CoV-2 (ERP125915), six gaps in 155,366 mapped sense reads had the expected letters at both ends under a 12-letter matching rule. Four remained with 15 letters required on each side.",
          kind: "Counterevidence",
          right: "None remained with 20 matching letters required on each side. A separate study of cells given interferon gamma (PRJNA1424588) found 30 in 5,787,391 mapped sense reads at all three thresholds. At 12 letters per side, the rate in ERP125915 was 7.45 times as high. Differences in study conditions and processing prevent us from isolating the effect of infection.",
          refs: [0, 1, 2, 3], leftRefs: [0, 1, 3], rightRefs: [0, 2, 3]
        },
        {
          point: 76, position: "Against",
          left: "In HEK-AT cells (ERP169152) eight hours after SARS-CoV-2 exposure, the gap rate was 1.04 times the control rate. Requiring at least 15 matching letters per side gave 36 gaps in 4,346,476 mapped sense reads versus 39 in 4,892,512 across the 94-gene panel.",
          kind: "Limitation",
          right: "In ERP169152, the two libraries from replicate 2 supplied 70 of 75 observations. Excluding them left four versus one. Differences in cells and conditions make a single estimate across studies hard to interpret.",
          refs: [0, 1, 4, 5], leftRefs: [0, 1, 4, 5], rightRefs: [0, 1]
        },
      ]
    },
  ],
  [
    {
      title: "Backwards joins in lung cells",
      sources: [third('5-a-clue-about-the-missing-piece','A clue about the missing piece'), preprint('§§2.3 & 3.4'), {label: 'GSE283221', href: 'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE283221'}, {label: 'OI-RES-003 annex · short_reverse.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 annex · independent_lung.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 · Reader edition p. 15', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 · Reader edition p. 16', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 annex · reverse_matches.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 6, position: "For",
          left: "Across 81 genes in 27 lung-cell samples, every active sample had a higher rate of reverse-order readings with both expected ends than any comparison sample. The rates use intact read pairs from those genes as the denominator.",
          kind: "Limitation",
          right: "Preparation, equipment and read length differed across some groups. The separation held within each platform. Both ends of a read pair crossed the same junction in 71 of 2,269 cases. Two of nine active samples had no such pairs.",
          refs: [0, 1, 5], leftRefs: [0, 1], rightRefs: [0, 1, 5]
        },
        {
          point: 7, position: "For",
          left: "For spans of 20 to 120 bases with the expected pattern at both ends, there were 55 reverse-order readings in the nine active samples and none in the other 18. The study did not count spans of 15 to 19 bases.",
          kind: "Limitation",
          right: "This subset reuses the 27 samples. Requiring an exact reading with both boundaries in a coding region left 22 readings in five samples, 13 in one sample. Excluding two incompletely scanned samples left 18. In a separate study of 12 lung-cell samples (GSE124144, 75 genes, single reads spanning 30 to 120 bases), neither of two possible matches passed the checks for other explanations. The studies used different read formats.",
          refs: [0, 3, 4], leftRefs: [0, 3], rightRefs: [0, 3, 4]
        },
        {
          point: 8, position: "For",
          left: "In a separate flu study of lung cells, two samples treated with RNase R yielded 52 reverse-order readings with both expected ends. Of 40 distinct sites, 14 also appeared in the first study’s active samples.",
          kind: "Missing test",
          right: "The flu study lacked a matching untreated group. One of the 40 sites also appeared in a control in the first study. The study skipped the copying step called PCR but still made DNA copies of the RNA.",
          refs: [1, 2, 6, 7]
        },
      ]
    },
    {
      title: "How the beta-cell comparison changes with the count",
      sources: [third('9-beyond-the-six-gaps','Beyond the six gaps'), preprint('§3.5, p. 12'), {label: 'OI-RES-003 annex · nine_tests.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 annex · background_concentration.tsv & nine_sites.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, third('other-ways-a-cell-can-come-under-stress','Stress studies · forward insulin gaps only'), {label: 'OI-RES-003 annex · stress_rates.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 9, position: "For",
          left: "Including mixed ends gave 18 reverse-order readings across six CVB4-exposed samples and two from one site in one of three controls. Every exposed rate exceeded every control rate per intact pair from the 81 genes. Requiring the expected pattern at both ends left six readings across four exposed samples and none in controls. All six spanned more than 120 bases.",
          kind: "Limitation",
          right: "When the rate used all read pairs, one control outranked two exposed samples. The ratio of average rates fell from 6.33 to 4.33. Requiring an exact match and at least 25 bases on each side left eight readings versus two (2.80-fold per intact pair, one-sided permutation p = 0.19, 16 of 84 allocations). A separate comparison covered 36 libraries from three primary human islet studies. In the 81-gene panel, non-viral stress gave five reverse readings with both expected ends across 58.3 million intact pairs versus two across 79.2 million in controls. Sixteen of 18 stressed samples had none. One supplied four of the five.",
          refs: [0, 1, 2, 4, 5], leftRefs: [0, 1, 2], rightRefs: [0, 1, 2, 4, 5]
        },
        {
          point: 10, position: "Context",
          left: "In the CVB4 beta-cell study, one forward PTPRN gap (positions 1505 to 1592) accounted for 359 of 378 exposed readings and 203 of 215 control readings in the background group (XX). In the separate group with both expected ends or mixed ends (AA+AB), four of 20 exposed readings involved PTPRN at other sites. Controls had no AA or AB readings in this panel.",
          kind: "Alternative explanation",
          right: "Five known versions of PTPRN skip exactly the stretch seen in that background gap. Ordinary RNA processing could explain it.",
          refs: [0, 1, 3], rightRefs: [0, 1]
        },
      ]
    },
    {
      title: "RNA tails in HeLa cells and checks on the source of reverse readings",
      sources: [third('where-the-two-kinds-of-joins-appeared','Where the two kinds of joins appeared'), update('23 Dec 2026'), preprint('§3.4 & Table 3'), preprint('§2.1'), {label: 'OI-RES-003 annex · reference_comparison.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 · Reader edition p. 17', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'OI-RES-003 annex · orientation_rates.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 11, position: "For",
          left: "Researchers separated RNA by whether it carried a tail of repeated A letters. In the material with few such tails, four active samples yielded 411 backwards readings with both expected ends. The eight comparisons yielded nine.",
          kind: "Limitation",
          right: "The separation method recovers different amounts of RNA from each group. Counts alone cannot tell us how often cells made each product. Few reverse sites in the tail-depleted samples matched forward gaps in the tail-rich samples. One of 123 sites matched after exposure to a viral RNA mimic and three of 194 matched after virus exposure.",
          refs: [0, 2, 5, 6], leftRefs: [0, 2], rightRefs: [0, 2, 5, 6]
        },
        {
          point: 12, position: "For",
          left: "In material rich in tails, three active samples gave 778 forward joins with both expected ends and no reverse-order readings with that pattern. Five comparison samples gave one reverse-order reading.",
          kind: "Alternative explanation",
          right: "A pre-existing circle, a copying error or another source of RNA could also produce a backwards reading. A check against four references found no exact matches among 1,417 selected rows, mostly from lung and HeLa cells. One of 16 extra patterns matched both human genomes. Folding and fragment lengths left the shape unresolved.",
          refs: [0, 2, 1, 3, 4], leftRefs: [0, 2], rightRefs: [0, 1, 3, 4]
        },
        {
          point: 13, position: "Context",
          left: "The backwards readings suggested possible sequences for the missing middle pieces. A sequence shared by two genes makes it harder to identify the source.",
          kind: "Alternative explanation",
          right: "Five of 11 short coding sites in the lung-cell study (six observations) shared the entire proposed piece with another gene or pseudogene. One was the only site with an exact forward match across samples. This complicates assignment to a gene but cannot by itself explain the reverse order. Step 3, Data and methods, block 4 describes the local checks.",
          refs: [1]
        },
      ]
    },
    {
      title: "What the backwards joins mean for insulin",
      sources: [preprint('§3.5, p. 12'), third('the-missing-piece','The missing piece'), third('the-longest-of-the-original-six','The longest of the original six'), preprint('Figure 1 & §4.1'), third('where-the-two-kinds-of-joins-appeared','Where the two kinds of joins appeared'), {label: 'OI-RES-003 annex · small_rna.tsv', href: 'https://doi.org/10.5281/zenodo.25509563'}, {label: 'Rev 2.6 archive · 02_srp646980_4v4_complete.json · ins_events', href: 'https://doi.org/10.5281/zenodo.25509820'}],
      rows: [
        {
          point: 14, position: "For",
          left: "In the EndoC-βH1 beta-cell line exposed to a viral RNA mimic (SRP646980), two reverse-order insulin readings had both expected ends and unambiguous boundaries. Controls had none with both expected ends. With mixed ends, exposed samples had eight readings (four unambiguous, four ambiguous) and controls had three (one unambiguous, two ambiguous).",
          kind: "Limitation",
          right: "Neither of the two strict insulin readings matched any of the six original gaps. We cannot tell whether either came from a ring or from the same molecule as a forward join. A separate screen of short RNA found no insulin joins in 15 assessable islet runs. Four lung runs lacked ordinary insulin reads. It lacked a matched exposure comparison and could have missed rare joins.",
          refs: [0, 2, 5, 6], leftRefs: [0, 2, 6], rightRefs: [0, 2, 5]
        },
        {
          point: 15, position: "Context",
          left: "The proposed insulin mechanism depends on the two outer pieces joining together.",
          kind: "Uncertainty",
          right: "What happens to the middle piece is a separate question. A backwards reading alone cannot establish that the middle formed a ring.",
          refs: [3, 1, 4], leftRefs: [3, 1], rightRefs: [3, 1, 4]
        },
      ]
    },
  ],
  [
    {
      title: "Where ribosomes pause",
      sources: [footprints, preprint('Table 2 and Fig. 3, pp. 8–9'), preprint('§2.2 and Table 2, pp. 4 and 8'), preprint('§3.3 and Table 2, p. 8')],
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
          left: "In lung cells, 199 of 241 distinct patterns lined up at the expected stop, compared with 59 of 234 when the reading frame shifted. All 12 active libraries with enough data showed the same trend. In a separate set of seven active libraries, 44 of 56 lined up against 14 of 62.",
          kind: "Limitation",
          right: "The broader check included stops that touched the first letter after the join without crossing it. A pattern could enter more than one comparison.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 2]
        },
        {
          point: 7, position: "For",
          left: "Requiring the stop itself to cross the join still gave 164 of 197 patterns in the expected grouping against 56 of 221 in a shifted grouping.",
          kind: "Limitation",
          right: "These patterns come from the same samples. The stricter comparison tests the position of a pause. It gives no direct measurement of a finished protein.",
          refs: [0, 3]
        },
      ]
    },
    {
      title: "Could repeated readings explain the pattern?",
      sources: [update('23 Dec 2026'), footprints, preprint('§3.3 and Table 2, p. 8'), {label:'PRJNA1269731',href:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731'}, {label:'GSE158044',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044'}, {label:'GSE244176',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176'}],
      rows: [
        {
          point: 8, position: "For",
          left: "In the main group, we kept only gaps that changed the reading frame. We removed repeated sites and matches in six cell-free extracts. At the predicted position, 56 of 61 patterns aligned with a stop, compared with 7 of 19 shifted controls scored at that same position and 25 of 93 ordinary triplets.",
          kind: "Uncertainty",
          right: "In a separate check of the smaller study, the difference narrowed from 44 of 53 versus 14 of 49 to 17 of 22 versus 7 of 14. The uncertainty interval from resampling transcripts included no difference.",
          refs: [0, 3, 4, 5], leftRefs: [0, 4, 5], rightRefs: [0, 3]
        },
        {
          point: 9, position: "Context",
          left: "In lung cells lacking XRN1, direct RNA sequencing of samples collected with several ribosomes found 12.49 times as many gaps per intact reading after activation (two libraries per group). For nuclear genes the ratio was 34.10 per intact reading and 4.61 per input reading. Under the original definition, excluding matches in cell extracts gave the same 10.33-fold ratio as E2.1a. These rates do not show where a ribosome paused.",
          kind: "Limitation",
          right: "We chose two sets of 17 gap-rate comparisons after seeing the results. They share 16 comparisons. After the Holm correction for multiple testing, neither set met the 0.05 threshold. These tests concern gap rates, separate from the position and length checks.",
          refs: [0, 1, 2, 3], rightRefs: [1, 2]
        },
      ]
    },
    {
      title: "Changing one letter in a stop signal",
      sources: [update('23 Dec 2026'), {label:'GSE158044',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044'}, {label:'GSE244176',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176'}],
      rows: [
        {
          point: 10, position: "For",
          left: "At the join, the stop signal UGA lined up with a pause in 28 of 30 cases. UGG, which codes for tryptophan, lined up in just 1 of 5.",
          kind: "Limitation",
          right: "After we excluded repeated sites and matches in cell extracts, no eligible UGG examples remained to repeat the comparison.",
          refs: [0]
        },
        {
          point: 11, position: "For",
          left: "One triplet beyond a join, the stop signals UAA or UAG lined up in 17 of 22 cases. Similar triplets that let reading continue lined up in 1 of 9.",
          kind: "Counterevidence",
          right: "At the same distance, UGA and UGG each lined up half the time. Combining two distances in the larger study also gave similar rates.",
          refs: [0]
        },
        {
          point: 12, position: "For",
          left: "Two triplets beyond the join, 10 of 19 footprints aligned with the predicted stop. After removing repeats and matches in cell extracts, 5 of 10 aligned (supplemental audit, downstream/summary.tsv).",
          kind: "Limitation",
          right: "All 10 matches sat near the shortest allowed read edges. Requiring 12 letters on each side left seven patterns, none of which could align under that rule.",
          refs: [0, 1, 2]
        },
      ]
    },
    {
      title: "The length of the protected RNA",
      sources: [update('23 Dec 2026'), footprints, {label:'PRJNA1269731',href:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731'}, {label:'GSE158044',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044'}, {label:'GSE244176',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176'}],
      rows: [
        {
          point: 13, position: "For",
          left: "The 23 December update originally listed 13 runs for the main comparison. The supplemental tables show that 16 of 21 active runs had both groups in at least one matched set. At predicted stops, the average fragment was less than one letter longer. The difference persisted after removing repeated sites and matches in cell extracts.",
          kind: "Limitation",
          right: "With only shifted reading frames as controls, 13 of the 21 runs contributed and the difference weakened. The length alone cannot tell us what joined the RNA or whether the cell finished making a protein.",
          refs: [0, 1, 2, 3, 4], leftRefs: [0, 2, 3, 4]
        },
      ]
    },
    {
      title: "What the control samples tell us",
      sources: [{label:'Pond · section 5',href:'https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html'}, update('23 Dec 2026'), {label:'GSE101760',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE101760'}, {label:'GSE114238',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE114238'}, {label:'GSE244125',href:'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244125'}],
      rows: [
        {
          point: 14, position: "Against",
          left: "In four flu-study runs (SRP113333, GSE101760), Pond found no exclusive coding joins with the expected letters, compared with 47 other joins.",
          kind: "Limitation",
          right: "OpenIslet found only one qualifying gap in the selected gene panel in the starting RNA sample (E4.4a). That comparison used single-end flu data and paired-end data from activated lung cells. A separate search across eight libraries found one footprint matching a previously seen site, also present in cell extracts. The site remained after trimming five more bases. Both local windows had coverage for 519 of 591 sites (supplemental audit, cohort3/README.md).",
          refs: [0, 1, 2, 4], leftRefs: [0, 2], rightRefs: [1, 2, 4]
        },
        {
          point: 15, position: "Context",
          left: "In the human–mouse cell fusion study (GSE114238), the unfused human B-cell control already showed antiviral markers. It also had 1,548 gaps with the expected letters in 3,332,316 intact cytosolic pairs.",
          kind: "Limitation",
          right: "This control belongs to the mixed-sample comparison in claim 2.22. The markers cannot tell us whether RNase L was active or when the joins formed.",
          refs: [1, 3]
        },
        {
          point: 16, position: "Context",
          left: "Across three libraries from fused human and mouse cells (GSE114238), 24 of 831 cross-species joins had the expected letters, compared with 5.33 predicted by a local shift of the positions. In the held-out comparison, 15 of 571 qualified against 3.55 expected.",
          kind: "Uncertainty",
          right: "The human control already showed signs of antiviral activity. Matching the next letter after both cuts gave 24 joins versus 19.58 expected overall (p = 0.0013) and 15 versus 13.00 in the held-out readings (p = 0.0625). In one library (SRR7138637), just 1 of 141 qualified under the original comparison (p = 0.537). An alternative pattern, reverse TC/TT, gave 15 versus 7.99 expected in the held-out readings. These unpublished checks appear in Methods 2. The cells were fused before collection, so the excess cannot distinguish joining in living cells from joining after the cells were broken open.",
          refs: [1, 3]
        },
      ]
    },
    {
      title: "What we know about insulin",
      sources: [third('the-longest-of-the-original-six','The 93-letter gap'), second('did-the-gaps-create-extra-stop-signals','Expected stops'), update('23 Dec 2026'), footprints, insulin, preprint('§3.5, p. 12'), {label:'PRJNA703954',href:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA703954'}, {label:'OI-RES-002 · stop_checks.csv',href:'https://doi.org/10.5281/zenodo.25443645'}, {label:'SRP646980 · PRJNA1366636',href:'https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1366636'}],
      rows: [
        {
          point: 17, position: "Context",
          left: "In a beta-cell line exposed to poly(I:C), two readings of RNA collected with ribosomes supported the longest of the six insulin gaps (93 letters). One shared letter allowed two possible placements. A second sample gave a shorter match.",
          kind: "Limitation",
          right: "The two readings came from a single DNA copy. Finding the message alongside ribosomes does not show that a ribosome read across the join.",
          refs: [0, 5, 8]
        },
        {
          point: 18, position: "Context",
          left: "In six of 24 sequencing lanes from an EndoC-βH1 beta-cell line study, no ribosome-protected fragment met the target criteria. Three samples received inflammatory signals and three served as controls.",
          kind: "Limitation",
          right: "With 100,501 intact readings in treated samples and 98,779 in controls, the study had little chance of detecting a rare join. It cannot rule out a response to inflammation.",
          refs: [0, 5, 6], rightRefs: [0, 6]
        },
        {
          point: 19, position: "Context",
          left: "The 93-letter insulin gap removes the usual stop signal. A different gap from positions 332 to 382 shifts the reading frame, leaving no stop in the supplied message.",
          kind: "Missing test",
          right: "None of the six insulin joins creates the early stop used in the lung-cell test. That test cannot tell us whether ribosomes read across these insulin joins.",
          refs: [3, 4, 2], leftRefs: [3, 4], rightRefs: [2, 3, 4]
        },
        {
          point: 20, position: "Context",
          left: "Across four conditions in a human islet study, 17 of 105 coding gaps with the expected letters at both ends could spell a new stop.",
          kind: "Alternative explanation",
          right: "A model based on adjacent letters predicted 16.77 stops. A model based on reading frame predicted 17.67. This comparison counted possible stops without measuring whether ribosomes paused there.",
          refs: [1, 7]
        },
      ]
    },
  ],
  [
    {
      title: "Which fragments the predictions point to",
      sources: [first('36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5','Table 5'), second('14-can-we-find-the-protein','Additional gaps'),
        first('24-gencode-v50-transcript-check-hla-class-i-prediction--pxd045211-msms-search','How the predictions were checked'),
        first('5-discussion--open-experimental-questions','Limits of the predictions'),
        second('protein-evidence','Protein evidence (§18)'),
        second('check-the-numbers','Protein tables'),
        {label:'PXD045265',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD045265'},
        {label:'PXD042711',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD042711'},
      ],
      rows: [
        {
          point: 4, position: "Context",
          left: "Our first report found 16 nine-residue fragments among the top 0.5% in the archived model rankings. Six crossed a proposed join. Five spanned the first change in the protein sequence.",
          kind: "Missing test",
          right: "The predictions tell us what to look for. They cannot show whether a cell made a fragment or displayed it on its surface.",
          refs: [0, 2, 3], leftRefs: [0, 2], rightRefs: [0, 3]
        },
        {
          point: 5, position: "Context",
          left: "We checked 494 predicted sequences, including the 16 highly ranked fragments, against nearly three million immune database records. None exactly matched the whole sequence in the Name field.",
          kind: "Limitation",
          right: "The exact search could miss a sequence recorded with a chemical modification or inside a longer fragment. It cannot establish that the fragment is new.",
          refs: [0, 2]
        },
        {
          point: 6, position: "Context",
          left: "The follow-up found three more insulin gaps ending at the same position. One removes exactly 23 groups of three RNA letters, keeping the rest of the message in step.",
          kind: "Missing test",
          right: "Keeping the reading frame does not show that the cell made the predicted protein. The reviewed studies did not directly test production of that protein in the islet samples with these gaps.",
          refs: [1, 4, 5, 6, 7], leftRefs: [1], rightRefs: [1, 4, 5, 6, 7]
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
        second('check-the-numbers','Protein checks and scan coverage'),
        preprint('§2.5, p. 5 (PXD045265 16-file design)'),
        {label:'Carré et al., *Nat Commun* (2025)',href:'https://pubmed.ncbi.nlm.nih.gov/39824805/'},
      ],
      rows: [
        {
          point: 7, position: "Against",
          left: "In untreated human islets, no altered fragment or decoy passed the first search’s scoring threshold.",
          kind: "Limitation",
          right: "In untreated human islets (PXD045211), the search recovered only 63 of 170 eligible reference spectra for ordinary insulin fragments.",
          refs: [0, 3]
        },
        {
          point: 8, position: "Context",
          left: "A separate beta-cell search recovered 78 of 82 ordinary insulin reference matches without viral exposure. Unpublished OpenIslet checks show that this count used the linked records for unmodified nine-residue fragments in 16 files (PXD045265). No candidate entry for the six proposed joins passed out of 401 checked.",
          kind: "Limitation",
          right: "The two searches used different reference sets. Neither the 63 of 170 islet spectra nor the 78 of 82 beta-cell matches can tell us how often the search would find a rare altered fragment.",
          refs: [0, 1, 3, 4, 8, 9], leftRefs: [1, 4, 8, 9], rightRefs: [0, 1, 3, 4]
        },
        {
          point: 9, position: "Context",
          left: "In five files from a virus-exposed beta-cell line (PXD042711), 26 of 188 ordinary insulin comparisons passed both checks. None of the 469 comparisons for altered insulin fragments or the 796 for altered ribosomal fragments passed. Only 14 of these 1,265 comparisons covered the six original insulin joins. A separate search tested 3,944 possibilities per file. OpenIslet’s unpublished Extension 07 review covered 17 candidate matches from 15 distinct file–scan pairs. None passed either strict 5 ppm check.",
          kind: "Limitation",
          right: "The study sampled cells after six hours. Mass information was missing or zero for 80.46% of scans. In one file, no proposed reference match linked confidently to its scan, and the charge ranges differed. Deeper beta-cell studies used other conditions.",
          refs: [1, 6, 2, 5, 7], leftRefs: [1, 6, 5, 7], rightRefs: [2, 5, 6, 7]
        },
      ]
    },
    {
      title: "What the 84 searches covered",
      sources: [peptide, preprint('§3.6, Table 5 and archive table 10'), {label:'OI-RES-003 · Annex, spectra table',href:'https://doi.org/10.5281/zenodo.25509563'}],
      rows: [
        {
          point: 10, position: "Context",
          left: "We ran 84 searches across seven public datasets from six studies. Of the 63 distinct human files, 39 came from islets or beta cells and 24 from other sources.",
          kind: "Limitation",
          right: "We searched 21 files twice. Some files contain different fractions of the same sample, so even 63 files need not represent 63 independent samples.",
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
          left: "In the first 29 files, no predicted fragment crossing a forward join passed the 1% threshold. One deliberately incorrect sequence (a decoy) did.",
          kind: "Counterevidence",
          right: "In the first 29 files, relaxing the threshold to 5% yielded 13 possible matches and 12 decoys. Six of the 13 came from mock controls. The similar counts make the candidate matches hard to distinguish from chance.",
          refs: [0, 1, 2]
        },
      ]
    },
    {
      title: "Another way to make an unfamiliar fragment",
      sources: [
        third('a-different-way-to-make-an-unfamiliar-piece','Alternative reading frame'),
        preprint('§3.6, pp. 13–15'),
        third('a-different-way-to-make-an-unfamiliar-piece','One uncertain lead'),
        preprint('§§2.5, 3.6, Table 5 and archive tables 09'),
        {label:'PXD025499',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD025499'},
        {label:'PXD056070',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD056070'},
        {label:'PXD055862',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD055862'},
        {label:'OI-RES-003 · Annex, intact reference',href:'https://doi.org/10.5281/zenodo.25509563'},
      ],
      rows: [
        {
          point: 13, position: "Context",
          left: "The 16 files in the CHGA comparison (PXD045265) form eight pairs of fractions. All eight pairs contributed to that result, but the number of independent samples is uncertain.",
          kind: "Alternative explanation",
          right: "A cell can read the intact CHGA message in a different grouping of letters. This alternative means that the CHGA finding alone cannot establish that cells cut and rejoined RNA.",
          refs: [0, 1, 7], leftRefs: [0, 1, 7], rightRefs: [0, 1]
        },
        {
          point: 14, position: "Context",
          left: "We searched 18 beta-cell files across two datasets from one study by Walters and colleagues (2025, PXD055862 and PXD056070). At the 1% threshold, the search for backwards joins yielded one weak match from a gene other than insulin and one decoy. Both came from PXD056070. The candidate count did not exceed the decoy count.",
          kind: "Counterevidence",
          right: "Across all 55 files in the second round, that same weak match came with two decoys. The second decoy came from a lung-cell control (PXD025499), in addition to the one in PXD056070. Only the candidate faced extra checks, so these counts cannot give a reliable error rate for this group. The fragment remains unconfirmed.",
          refs: [2, 3, 4, 5, 6], leftRefs: [2, 3, 5, 6], rightRefs: [2, 3, 4, 5]
        },
      ]
    },
    {
      title: "A separate check in intestinal cells",
      sources: [third('a-separate-check-in-intestinal-cells','Intestinal cells'), preprint('§3.6, pp. 13–15'), peptide],
      rows: [
        {
          point: 15, position: "Against",
          left: "Two searches of the same six intestinal-cell measurements found no predicted fragment that passed the stricter threshold.",
          kind: "Limitation",
          right: "These intestinal-cell measurements sit outside the 63 human files in the main search. They cannot settle what beta cells display.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 1, 2]
        },
        {
          point: 16, position: "Context",
          left: "Using a separate threshold for each file, the search recovered 161 of 190 previous detections from six control genes.",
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
      sources: [
        second('why-a-persons-own-biology-could-matter','Sequence comparisons'),
        {label:'Skowera et al. (2008)',href:'https://doi.org/10.1172/JCI35449'},
        {label:'Kracht et al. (2017)',href:'https://pubmed.ncbi.nlm.nih.gov/28263308/'},
        third('10-what-an-immune-cell-might-see','T-cell targets'),
        preprint('§4.1, p. 16'),
        second('a3--from-a-sequence-to-an-immune-response','Appendix A3 · Sequence matches'),
        first('36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5','Table 5 · HLA predictions'),
        second('14-can-we-find-the-protein','The 298→367 join'),
        {label:'INS-DRiP study',href:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8521679/'},
        {label:'OI-RES-002 data · 06_insulin_positions.csv and 06_immune_context.csv',href:'https://doi.org/10.5281/zenodo.25443645'},
        {label:'PXD045265 · Source spectra',href:'https://www.ebi.ac.uk/pride/archive/projects/PXD045265'},
      ],
      rows: [
        {
          point: 5, position: "Context",
          left: "HLA class I molecules display protein fragments on the cell surface. Skowera and colleagues found human CD8+ T cells that recognise a conventional fragment of preproinsulin, the precursor to insulin.",
          kind: "Missing test",
          right: "None of these earlier studies tested recognition of fragments from the proposed RNA joins.",
          refs: [1, 3, 4], leftRefs: [1, 3], rightRefs: [3, 4]
        },
        {
          point: 6, position: "Context",
          left: "The predicted fragment fragment A from the insulin join 298→348 shares its last six of nine amino acids with the first nine amino acids of INS-DRiP.",
          kind: "Uncertainty",
          right: "The first three amino acids differ. The sequence match alone cannot tell us whether the same T cell would recognise both fragments.",
          refs: [0, 2, 4, 5, 6, 8], leftRefs: [0, 2, 5, 6, 8], rightRefs: [0, 4, 5]
        },
        {
          point: 7, position: "Context",
          left: "Two predicted insulin joins fall outside the original six. For 348→367, the predicted fragment matches insulin A2–10 at eight of nine positions. For 298→367, another fragment shares five consecutive amino acids with insulin A12–20.",
          kind: "Missing test",
          right: "Whether T cells that recognise ordinary insulin also respond to these fragments remains untested. A seven-letter repeat makes the 348→367 boundaries uncertain. An unpublished search of uninfected ECN90 beta cells at baseline or after interferon alpha (PXD045265) found no convincing match for the extra joins. It cannot settle whether infected cells display the fragments. See Step 6, Data and methods, “Inherited risk and peptide comparisons”.",
          refs: [0, 5, 7, 9, 10], leftRefs: [0, 5, 7, 9], rightRefs: [0, 5, 9, 10]
        },
      ]
    },
    {
      title: "What studies in people can tell us",
      sources: [
        second('12-what-studies-in-people-tell-us','Human studies'),
        {label:'Vehik et al. (2019) · TEDDY',href:'https://pubmed.ncbi.nlm.nih.gov/31792456/'},
        {label:'Rodriguez-Calvo et al. (2025) · Donor study',href:'https://link.springer.com/article/10.1007/s00125-025-06384-9'},
        {label:'Individual islets · Protein study',href:'https://link.springer.com/article/10.1007/s00125-026-06934-9'},
        {label:'Single-islet protein data · File 1',href:'https://doi.org/10.5281/zenodo.21954130'},
        {label:'MIDIA · Enterovirus in stool',href:'https://pubmed.ncbi.nlm.nih.gov/20929993/'},
        {label:'HLA class I staining · J Autoimmun (2021)',href:'https://doi.org/10.1016/j.jaut.2021.102628'},
      ],
      rows: [
        {
          point: 8, position: "Context",
          left: "In TEDDY, children at increased genetic risk who shed the same strain of enterovirus B in stool for more than 30 days had higher odds of developing persistent islet autoantibodies. Researchers inferred the duration from repeated samples.",
          kind: "Limitation",
          right: "Counting any detection of enterovirus B gave similar results in both groups (140/383 vs 142/383). Another study, MIDIA, found no clear association using a broader virus test. TEDDY did not establish a link to clinical diabetes. Stool samples cannot locate the virus in the pancreas.",
          refs: [0, 1, 5], leftRefs: [0, 1], rightRefs: [0, 1, 5]
        },
        {
          point: 9, position: "Context",
          left: "Five of nine donors with multiple islet autoantibodies and no clinical diabetes had at least one islet with unusually high levels of HLA class I.",
          kind: "Missing test",
          right: "One islet was enough to count a donor. In another study, more HLA class I staining overlapped glucagon than insulin. Staining across an islet cannot establish what fragments beta cells display on their surface.",
          refs: [0, 2, 6], leftRefs: [0, 2], rightRefs: [2, 6]
        },
        {
          point: 10, position: "Context",
          left: "OpenIslet compared individual islets using T-cell staining in adjacent tissue sections. In all three donors with multiple autoantibodies, sections near T cells had higher median levels of HLA-B, TAP1, MX1 and ISG15. These proteins help display fragments or defend against viruses.",
          kind: "Limitation",
          right: "Only one donor supplied matched sections with measurements of all three OAS proteins and ADAR. In the wider comparison, median RNase L levels were higher in one of two donors and median RTCB levels in one of three. Mean RNase L was higher in both donors, though one difference was tiny (+0.0053 on the log₂ scale). Protein levels alone cannot tell us whether the enzymes were active.",
          refs: [0, 3, 4]
        },
      ]
    },
    {
      title: "What happened after diagnosis",
      sources: [second('after-diagnosis','After diagnosis'), {label:'Krogvold et al. (2023) · One-year trial',href:'https://pubmed.ncbi.nlm.nih.gov/37789144/'}, {label:'Mynarek et al. (2025) · Follow-up abstract',href:'https://pubmed.ncbi.nlm.nih.gov/39804800/'}],
      rows: [
        {
          point: 11, position: "Context",
          left: "A trial enrolled 96 young people newly diagnosed with type 1 diabetes. After a year, those given pleconaril and ribavirin had a higher average C-peptide response to a meal than those given a placebo. C-peptide reflects how much insulin the body makes.",
          kind: "Limitation",
          right: "The treatment group started higher. The difference in change over the year was inconclusive (p = 0.19). At two and three years the difference was no longer clear. The trial measured insulin production after diagnosis. It could not tell us how the disease began or whether T cells recognised a fragment made from rejoined RNA.",
          refs: [0, 1, 2], leftRefs: [0, 1], rightRefs: [0, 1, 2]
        },
      ]
    },
    {
      title: "Recognition and damage are separate questions",
      sources: [third('two-links-to-confirm','Two links to confirm'), preprint('§4.1, p. 16'), {label:'Gonzalez-Duque et al., *Cell Metab* (2018)',href:'https://pubmed.ncbi.nlm.nih.gov/30078552/'}, second('12-what-studies-in-people-tell-us','Human studies'), third('what-this-means-for-families','What this means for families')],
      rows: [
        {
          point: 12, position: "Context",
          left: "If a beta cell displays a new insulin fragment, a T cell might recognise it. That is the proposed link between a change in RNA and an immune response.",
          kind: "Missing test",
          right: "Gonzalez-Duque et al. (2018) found naïve CD8+ T cells that recognised other beta-cell fragments in both healthy donors and people with type 1 diabetes. Recognition alone cannot show that harmful effector or memory T cells multiplied in people with diabetes. The studies reviewed involved different people. None followed the proposed joins through display, recognition and beta-cell loss. This evidence cannot establish how to prevent or treat diabetes.",
          refs: [0, 1, 2, 3, 4], leftRefs: [0, 1], rightRefs: [0, 1, 2, 3, 4]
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
