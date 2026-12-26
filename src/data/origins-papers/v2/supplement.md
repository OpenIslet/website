# ORIGINS-001 v2 · Technical supplement

**Preprint · 27 December 2026 · OpenIslet Contributors**  
[DOI 10.5281/zenodo.25668704](https://doi.org/10.5281/zenodo.25668704)

The six-step assessment draws on earlier studies, OpenIslet analyses and two observations contributed by a reader. The table identifies the source of each finding.

## S1. Contribution and evidence record

| Origin | Contribution carried into this edition | Scope or change |
|---|---|---|
| [Claude Conjecture 26](https://conjectures.claude.com/genome-gazing/26) | Cleavage, possible rejoining and translation, a stop-position test and potential immune products | Pre-existing hypothesis. The first stop-position proposal belongs to this work. |
| [Pond’s critique](https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html) and the archived lysate comparison | Preparation and residual activity can mimic an intracellular junction | An experiment on cell extracts cannot date a join in an intact cell. |
| [OI-RES-001](https://doi.org/10.5281/zenodo.25407666) | Six insulin gaps, exploratory multi-gene enrichment and a display shortlist | Unequal sampling times. Six predicted fragments actually span joins. |
| [OI-RES-002 and its separate disclosure](https://doi.org/10.5281/zenodo.25443645) | B4 recurrence, co-occurrence with gaps in ribosomal-protein messages, 20 cross-platform sites outside insulin, three additional gaps ending at 367 | The extra sites sit outside the primary six. Designs, candidate sequences and predictions do not establish production or protection. |
| [OI-RES-003 reader edition](https://doi.org/10.5281/zenodo.25509563) and [consolidated academic revision 2.6](https://doi.org/10.5281/zenodo.25509820) | Direct RNA extension, reverse-order class, ribosome pausing, exposure timing, other stresses, IFIH1 expression and HLA searches | Two presentations of overlapping evidence. The reported ratios use the denominators from those studies. |
| [Marker analysis](https://openislet.org/research/islet-gaze-conjecture-26-evidence#note-39dacf48-812f-44a2-b1a7-76192c32e481) and [sharing analysis](https://openislet.org/research/islet-gaze-conjecture-26-evidence#note-2c9ff8a3-3ffe-4c4b-b725-84de849eb191) | The contributor proposed and analysed the position-400 split and cross-donor site sharing. OpenIslet independently recounted the first contrast and investigated the matching rule for the second. | The follow-up confirmed the marker counts. Differences in the site-sharing averages remain unresolved. |
| ORIGINS-001 v2 | Exact matched bounds, specificity checks, boundary-level cross-platform reconciliation, two-position downstream comparison, timing limits and reassessment of proposed protein matches | Secondary computational evidence. The underlying specimens belong to the public studies. Each conclusion is limited to the samples and measurements described below. |

## S2. Islets, reuse and specificity

In the first report the multi-gene contrast was 18 events per 771,778 opportunities against four per 829,355. Their ratio rounds to 4.84. It concerns 287 genes, one preparation and differently timed arms. In the second report, insulin and ribosomal-protein gaps appeared together in 17 of 48 groups in the B4 analysis and 79 of 184 in the B3 analysis. Differences in detection depth and mixed droplets can drive these counts. The cross-platform matches concerned 20 positions in other genes. Fifteen had a single supporting lung read, and several also occurred in comparison islets. A boundary match alone does not establish shared biology.

The third report used different analyses of related material. The 48-hour B3 aggregate rate ratio of 1.93 can coexist with near-equal standardised proportions of gap-positive droplets (2.79% versus 2.77%). A rate can increase through repeated observations in a few droplets. Measurements from one donor are correlated. Library, read, tag, layout, droplet, islet and donor counts cannot substitute for each other.

**Primary selection analysis.** Both selected groups came from a 24-hour exposed preparation. The original matching uses bins of intact insulin coverage at the left reference position, other depth and mitochondrial fraction. The inputs in data/bins.tsv preserve each bin by an arbitrary label, with low coded 0 and high coded 1. The estimate uses maximal matches without replacement. Repeating a droplet within a match would change the bounds. data/site_rates.tsv permits a separate comparison of detection rates at each boundary pair. The later control counts were four of six sites in study A and all six in B.

| Analysis | Pairs | Six sites, pp | Other sites, pp | Six minus other, possible net counts |
|---|---:|---:|---:|---:|
| Full-width A, 24 hours | 205 | 16.70 | 16.65 | −10 to +9 |
| Full-width A, 24 hours, highest group excluded | 111 | 7.28 | 12.15 | −16 to +4 |
| Full-width A, 48 hours | 174 | 8.18 | 7.09 | −6 to +9 |
| Full-width A, 48 hours, highest group excluded | 98 | 2.80 | −0.34 | −4 to +9 |

These comparisons retain 100–499 recorded tags when excluding the highest group. The 91-base analysis of A spans all insulin exons and uses a broader comparison with both ends starting with U. An earlier group with just one such end yielded 15.84 versus 1.95 points in A and 20.92 versus 5.55 in B. The windows, targets and opportunity sets differ. Neither subtraction estimates a fraction due to copying. Subtracting the preferred ribosomal-gap endpoint within the same strata also left ranges containing zero in both studies. In B, at 48 hours, the retained groups had no detections. The high-signal group excluded by the mitochondrial quality rule contained 20 positives among 137. Quality selection can alter the result in either direction.

**Reader extensions.** In one library the marker contrast at the common end position was 85.5% against 54.8%. The adjacent linked marker, one-library sampling and possible copying differences prevent causal assignment. The separate sharing analysis reuses four donors from GSE274264 and three from [GSE335464](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464). Its 21 runs represent 15 samples and 11 within-donor comparisons. These are distinct from calling the two index preparations seven independent replications. The 59-base gap was seen in six exposed donors and two controls. The other five gaps combined rose across the 11 comparisons in the specified reconstruction. Equal tag counts preserve differences in site diversity. Equal expected diversity partly controls for it. The latter one-sided label-swap result was about 0.164 over 128 configurations. No exact reproduction of the posted means is claimed.

**Other contexts.** The original bulk comparison of non-viral stresses was two detections per approximately 5.52 million opportunities against eight per 7.39 million. In GSE237448 the total rose under a different stress. Two boundary-ambiguous sites accounted for the net increase. IFIH1 was evaluated in one background across two batches, with a risk and a protective allele and no reference-allele arm. Differences already at baseline limit an interpretation specific to exposure. A screen of common RNASEL variation did not establish a risk signal. Findings for OAS1 were inconclusive. A baseline islet screen found no qualifying colocalisation among 41 selected genes. None of these comparisons establishes a genetic interaction with the proposed insulin junctions.

## S3. Timing and causal alternatives

**Direct RNA.** The published coding analysis and the later broader alignment audit are distinct. A 16-run audit of PRJNA1269731 recorded 1,417 treated and 20 comparison observations under a specified boundary rule, with 1,367 distinct treated sites. The report’s 353 versus 24 wild-type comparison uses another analysis and denominator. The counts cannot be treated as paired measurements or pooled. Direct RNA reads interrogate the original strand. Reverse transcription and ligation steps in preparation, alignment choices and the possibility of a late material join still matter. An RNA standard added after extraction cannot capture all earlier processing. The preparation included reverse transcriptase and a ligase. No matched omission or end-treatment controls or raw-current reanalysis in this synthesis resolve the interval. A separate review of 15 candidate archive families found no measurement that fixed this timing. Results from external human cell archives were heterogeneous, with small groups, sensitivity to required flank length and incompletely comparable controls.

**A concrete late route.** In the independent human lysate study GSE324550, the RPL28 234 → 272, 235 → 274 and 234 → 274 sites had respective counts of 9/2/2, 39/38/2 and 36/24/1 in the full-length, C-terminal and inactive construct arms under stringent matching. Direct RNA counts were 6/0, 7/0 and 3/0 in the corresponding activated and comparison arms of a separate A549 study. These are three distinct sites on NM_000991.5. The truncated inactive construct does not remove endogenous RNase L. The second site falls outside the narrow motif. Results in purified RNA, including SRP564862, further limit the evidential weight of gaps in copies. No hypothetical effect of the preparation is assigned a measured percentage.

**Additional clocks.** Rapid denaturing and longer fractionation preparations did not give clear evidence of a difference. That weakens a hypothesis restricted to a long delay but leaves shared early preparation unresolved. In GSE122967 the proportion preserving frame did not show the selective pattern expected from a simple RNA surveillance clock. In the independent liver-cell comparisons ENCSR726RTM and ENCSR452TFV the remaining ligase transcript and low RNASEL expression complicate attribution. An exploratory one-replicate RTCB comparison also had a changing control. No ligase is assigned. The 18 separate ribosome profiling libraries of PRJNA1269731 gave 21 versus two reported unique tags in an exploratory screen. Their association cannot timestamp a join.

**Conditional inference.** In the two-position analysis, k denotes the inferred site relative to the first affected codon, and h the first stop on the same scale. The third column includes later or absent stops. Matching variables are sequencing run, protected length and reading phase, then frame change, then the two bases adjacent to the join. For a stratum with three column totals and first-row size m, the weight of a possible first row is the product of the three binomial coefficients choosing each cell count from its column, divided by the binomial coefficient choosing m from the stratum. The score is the first and second diagonal cells summed over strata. Use the upper tail including equality.

| Layouts included | Matching | Expected | Free to vary | Nominal upper tail |
|---:|---|---:|---:|---:|
| 49 | Basic | 39.00 | 16 | 0.002604 |
| 49 | Plus frame change | 44.00 | 6 | 0.125 |
| 49 | Plus adjacent bases | 45.00 | 4 | 0.250 |
| 271 | Basic | 29.48 | 146 | 8.94 × 10⁻¹⁰ |
| 271 | Plus frame change | 37.70 | 49 | 0.00000521 |
| 271 | Plus adjacent bases | 43.50 | 12 | 0.03125 |

“Free to vary” counts rows in strata where exchange could alter the score. The smallest nominal probability is especially sensitive to clustering. Stricter exclusions retained a diagonal contrast of 13 and 12 with zero off-diagonal observations. These screens are related and exploratory. No single nominal tail is a study-wide significance level.

**Withdrawn estimates.** Earlier provisional fractions including 23.4–26.1%, 15.4–17.1%, 43–64% and the shorthand 2–6% are withdrawn as timing minima. Exchangeable backgrounds, transferable position distributions, pause duration and the maximum movement after disruption were not established. A model permitting all observed joins to form late and residual ribosome movement over the short window can produce the positional signal with no early joins. This possibility establishes non-identification without identifying that model as the true history. The [2021 methods](https://academic.oup.com/nar/article/49/11/6007/6130846) place inhibitor in lysis after freezing. The [2024 report](https://pmc.ncbi.nlm.nih.gov/articles/PMC11251458/) refers to prior methods. Neither measures a maximum run-on distance. The design cannot yield a positive guaranteed minimum for intact-cell joining.

**A falsified transfer assumption.** On the fixed MANE v1.5 insulin transcript, the annotated coding frame begins at zero-based offset 59 and the ordinary stop starts at 389. Counting the first codon touched by each simple deletion as zero, the six stop offsets are below. This calculation assumes no alternative initiation, editing or additional change. It predicts coding geometry, not which products a cell makes.

| Interval | Length removed | First stop offset |
|---|---:|---:|
| 298 → 348 | 50 | No stop in reference remainder |
| 298 → 382 | 84 | +3 |
| 298 → 391 | 93 | No stop in reference remainder |
| 332 → 348 | 16 | +33 |
| 332 → 382 | 50 | No stop in reference remainder |
| 332 → 391 | 59 | No stop in reference remainder |

Thus the two-position stop comparison cannot be used as the primary insulin test. The more relevant question is whether position and frame persist across an independently verified junction. Use a prespecified non-infectious host measurement. A programme that lacks coverage to observe this signal cannot produce an informative negative.

## S4. Product identification and negative controls

The later five-archive inventory covered 69 runs and 3,035,652 fragmentation spectra. Adding five acquisitions from PXD042711 gives 3,203,410 spectra. This inventory is a measure of scope. Reused data, repeated spectra and differing HLA backgrounds preclude interpreting it as that many independent tests. PXD045265 contributes 573,972 spectra from 16 runs. The total excludes PXD070471 and does not add the overlapping 63-file summary. An observed ordinary peptide can serve as a recovery check without proving sensitivity for an unobserved candidate.

In PXD055862 the two reviewed scans share an acquisition. Within a fixed panel of eight models, the ordinary oxidised assignment had the strongest combined mass and coverage evidence. The check counts backbone positions covered by intact fragment ions at 10 ppm without reusing a peak within a model. The target and repeat showed 10 of 10 positions each, with two and three exclusive positions respectively. Whole-scan agreement is weaker than agreement on preselected ions. A mass match by itself cannot rule out positional isomers. This withdraws a proposed unique CHGA-204 assignment. It says nothing direct about a different chromogranin isoform, an insulin join or a rare co-occurring component.

A separate permissive INS-205 assignment in PXD045265 appeared in one of four treated measurements and zero of four baseline measurements. Symmetric identification requirements remove it. Conventional products from the same source can also have large fold responses. In PXD011606, an alternative digestion search was assessed for its ability to distinguish source models before interpreting any signal. Of 14 core possibilities, 11 contained cysteine, including ten of the 12 circular-only possibilities. In the strict screen, six of 21 core products were cysteine-free. In the relaxed screen, 17 of 47 qualified. None of either subset opened the proposed otherwise unobservable class under that definition. This limits coverage and leaves production unresolved.

No product is credited from a predicted binding score, an intensity alone or a single database label. A future positive would require a distinguishable source, independent assessment of instrument data and a batch or carryover review. Recognition of that product and temporal precedence over autoimmunity would remain separate questions.

## S5. How to reproduce the arithmetic

Run `python3.12 -B -S check.py` in the folder containing this supplement. The standard-library script reads only the adjacent de-identified aggregate tables. The expected text is in checks.txt. data/positions.tsv groups eligible arrangements by anonymous run number, eligibility, k and the grouped h. data/strata.tsv contains six-cell counts, with separate group indices within each comparison. The same arrangements contribute to multiple analyses. The conditional distribution is reconstructed with exact rational arithmetic.

The checks cover arithmetic and consistency across the supplied tables. Reassessing protein identities, filtering the original samples and determining priority would require separate analysis. The checks run offline without access to individual records.
