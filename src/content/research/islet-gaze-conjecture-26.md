---
id: "OI-RES-001"
date: "2026-12-19"
doi: "10.5281/zenodo.25407666"
title: "Why are there gaps in copies of insulin RNA?"
indexSummary: "Six of 16 predicted protein fragments spanned an RNA join. Whether beta cells display these fragments remains open."
paperTitle: "Recurrent UU/UA-Flanked Coding Deletions in Human Preproinsulin cDNA Reads from Coxsackievirus B3-Exposed Primary Pancreatic Islets: An Exploratory Re-Analysis Under Islet-GAZE"
sourceCredit: {"leadIn": "This work stems from Anthropic’s", "label": "Claude Conjecture 26", "href": "https://conjectures.claude.com/genome-gazing/26", "note": "The finding in lung cells led us to ask whether similar joins appear in copies of insulin RNA."}
status: "Exploratory preprint"
summary: "OpenIslet reports three potentially new findings. Six joins formed a pattern in copies of insulin RNA. Across many genes in one donor’s beta cells, the gap rate after a day of virus exposure was about 4.8× the rate in the water control. Of 16 predicted protein fragments on our shortlist, 6 span joins."
tags: ["Type 1 diabetes", "Beta cells", "Viral exposure", "Islet-GAZE"]
artwork: "junction.svg"
shows: "In copies of human insulin RNA, the two sides of a gap met in six different ways. Across many genes in one donor’s beta cells, the gap rate per RNA tag was 4.84 times as high after a day of virus exposure as in water controls. We also identified 16 predicted protein fragments that beta cells might display to the immune system."
limits: "Water and viral-mimic controls each yielded one insulin gap read. Copying could have introduced the gaps. We detected no predicted fragments in untreated islets, where our search recovered only 63 of 170 reference spectra. Whether cells display these fragments or immune cells recognise them remains open. The results do not support clinical use or beta-cell editing."
pdf: "OI-RES-001.pdf"
video: {"file": "Islet-GAZE.mp4", "poster": "COVER.jpg", "captions": "captions.vtt", "transcript": "TRANSCRIPT.txt", "questions": [{"seconds": 209.333, "question": "What did OpenIslet find?", "answer": "Claude and scientists at Anthropic saw unexpected joins in RNA from human lung cells. Their report, CLAUDE CONJECTURE 26, prompted OpenIslet to review the literature and public data from human islets. We asked whether similar joins appeared in copies of the insulin message. We made three potentially new findings. The first was a pattern we spotted while exploring copies of insulin RNA from virus-exposed samples. We saw all six ways to pair two gap starts with three ends. A seventh join fell outside this pattern of UU/UA joins.", "section": "3.4"}, {"seconds": 222.667, "question": "Which joins showed up in beta cells?", "answer": "Four of the six appeared in beta cells with a strong viral marker. When we required 51 letters in a row to match the marker, three still qualified in the initial search. Reading more of donor 4’s data brought the fourth back. The marker alone can’t tell us whether a cell was infected.", "section": "3.4"}, {"seconds": 235.708, "question": "Do the joins match known RNA messages?", "answer": "A join is where the letters on either side of a gap meet. We checked all seven joins against 670,670 RNA messages in the GENCODE v50 reference library. We found no matches across the joins. Other versions of the message could still exist outside the library.", "section": "3.4"}, {"seconds": 249.333, "question": "Why is that encouraging?", "answer": "The catalogue includes insulin messages with both sides of the gap and the middle intact. We found no version with the two sides joined as they were in our copies. We may have seen something nobody has documented before. A copying error could still explain it.", "section": "3.4"}, {"seconds": 267.75, "question": "How often did gaps appear?", "answer": "Across many genes in donor 4’s beta cells, we counted 23.32 gaps per million RNA tags after a day with the virus and 4.82 with water. That’s 4.84 times as often. Comparing the first 220 MiB of those same files gave 6.76 times. Neither comparison measures a person’s chance of developing diabetes.", "section": "3.2"}, {"seconds": 293.042, "question": "What did the four donors tell us?", "answer": "Among exposed beta cells with at least 100 RNA tags, gap rates were higher with a strong viral signal than with none detected in donors 1, 3 and 4. We detected no gaps of this kind in either group for donor 2. In a separate comparison matching tag counts exactly, the weighted totals were 9 gaps versus 1, all from donor 4.", "section": "3.3"}, {"seconds": 312.792, "question": "Why did we count no gaps in either group for donor 2?", "answer": "The cells might respond differently, or we might simply have missed rare gaps. For donor 2, we sampled 2,605 RNA tags from 10 cells with a strong viral marker. For donor 4, we sampled 181,481 tags from 322 such cells. That gave us about 70 times as much data from donor 4 in this group. We can’t tell whether the donors responded differently.", "section": "3.3"}, {"seconds": 352.667, "question": "What might a beta cell show the immune system?", "answer": "Six predicted fragments span joins in the insulin message. They come from four joins, with three fragments crossing the same one. All six belong to a shortlist of 16 fragments, each nine amino acids long, in the top 0.5% of predicted HLA class I display ranks. Earlier work showed that immune cells could recognise a different fragment.", "section": "3.6"}, {"seconds": 373.75, "question": "Are the fragments in the immune database?", "answer": "We checked 494 possible fragments against 2,935,354 records in the 15 December 2026 snapshot of the Immune Epitope Database (IEDB). None matched the full Name field exactly. A search by name alone can miss earlier reports.", "section": "3.6"}, {"seconds": 390.75, "question": "Where could the gaps come from?", "answer": "A beta cell makes a working copy of the insulin instructions as RNA. We read lab copies of that RNA. The original message might have a gap, or copying could introduce one. We also saw one insulin gap in the water control and one in a sample given a virus mimic.", "section": "3.4"}, {"seconds": 414.333, "question": "How could we test these findings?", "answer": "Reading the original RNA could tell us whether the joins were already there. We could then look for the fragments on virus-exposed cells. Our search in two untreated islet samples found none of the candidates and picked up only 63 of 170 known insulin signals. Whether immune cells respond remains open.", "section": "3.6"}]}
---

## Abstract

**Question.** Can parts of the insulin message that normally lie far apart appear side by side in human pancreatic islets? Our study stems from Anthropic’s [Claude Conjecture 26](https://conjectures.claude.com/genome-gazing/26) [4], which described unexpected RNA joins in A549 lung cells. We identified three potentially new computational findings in public islet data.

**Approach.** We reviewed 43 scan entries from 33 sequencing accessions in six BioProjects and one islet protein archive. After checking the search in A549 datasets [11, 12], we linked single-cell reads to published treatment and beta-cell labels for four donors [5].

**Insulin RNA copies.** In samples exposed to Coxsackievirus B3 (CVB3), two gap starts paired with three ends in all six combinations, each flanked by UU or UA. We identified the pattern after inspecting the data. Four joins occurred in beta cells with a strong viral marker. Requiring a 51-base exact marker match retained three in the initial screen and four with deeper donor 4 reads. No tested join window matched among 670,670 GENCODE v50 transcripts. Water and viral-mimic controls each yielded one insulin gap read.

**Gap rates across genes.** Across donor 4’s beta cells, without marker selection, we counted 18 coding gaps in 771,778 panel tags after 24 hours of CVB3 exposure and 4 in 829,355 with water (rate ratio **4.84**). The ratio was 6.76 for overlapping 220 MiB portions of the same files and 6.73 against the viral mimic poly(I:C) in the deeper sample. Among exposed beta cells with ≥100 panel tags, three donors had higher rates with a strong marker than with none detected. Donor 2 had no events in either group. Donor 4 contributed about 70 times as many strong-marker tags (181,481 versus 2,605). Separately, exact tag-count matching yielded 9 versus 1 weighted events, all from donor 4.

**Predicted protein fragments.** At an HLA class I eluted-ligand rank ≤0.5%, 21 peptide-allele pairs represented **16 distinct nine-residue peptides**. Six spanned a join. None of 494 candidates searched, including these 16, exactly matched the full Name field in 2,935,354 IEDB records. The screen of two untreated preparations (PXD045211) [6] found no candidates and recovered only 63 of 170 eligible reference insulin spectra.

**Interpretation.** The six join-spanning predictions give researchers a way to connect a specific RNA observation to a possible immune signal. Copying could explain the gaps. Protein production, display, immune recognition and a role in type 1 diabetes remain unconfirmed. The data do not support clinical use or beta-cell editing.

---

## 1. Introduction

In type 1 diabetes, the immune system attacks the pancreatic beta cells that make insulin [1]. What might change the way immune cells see a beta cell? One place to look is the message the cell reads to make insulin. If that message skips a section, the cell could read two previously distant stretches together and produce an unfamiliar protein fragment.

Anthropic’s Conjecture 26 [4] prompted this question. In human A549 lung cells, the authors reported joins in RNA itself at sites consistent with cleavage by the antiviral enzyme RNase L. Ribosome footprints also crossed some joins, suggesting that cells might read across them. The authors proposed that an enzyme could reconnect the outer fragments and that T cells might recognise the resulting peptides. RNase L participates in antiviral defence [7], and the RNA ligase RTCB has established repair and splicing functions [8]. The pattern alone cannot establish which enzymes acted.

Two earlier findings make insulin a particularly interesting case. In the TEDDY cohort, Vehik and colleagues linked prolonged enterovirus B shedding to islet autoimmunity in genetically susceptible children [17]. In a separate study, Kracht and colleagues showed that CD8+ T cells could recognise a fragment of an unconventional insulin gene product, INS-DRiP, made by reading the message in a different frame [18]. That fragment arose by a different route from the one we consider here.

Research on enteroviruses and islet stress [2, 3] led us to the four-donor study by Veronese-Paniagua and colleagues [5]. They examined how gene activity changed after viral exposure. We revisited their reads to ask where copies of insulin RNA contained joins, how often similar gaps appeared across genes and which protein fragments the joins might encode.

---

## 2. Methods

### 2.1 Reference panel and splice masking
The supplied human reference panel contained 287 genes (285 protein-coding and two noncoding) spanning 671,358 bases. It included endocrine genes such as `INS`, housekeeping genes, exocrine markers and interferon-responsive genes. The viral and reporter references included CVB3, CVB4 and eGFP. The stored splice mask covers 2,016 canonical junctions and 3,999 pairs across isoforms. We excluded candidates within five bases of mapped boundaries and those with an equivalent canonical GT..AG placement. The mask is limited to the annotations and coordinate mappings used.

### 2.2 Split-Read Calling, Microhomology Classification & Control Motifs
The scans used initial portions of compressed public sequencing files (Table 1). The search compared both sides of each candidate gap with a reference message and required a missing segment of at least 15 bases. The short- and long-read screens used distinct alignment criteria. We retained the archived classifications and evaluated their sensitivity to sequence placement, study annotations and read coverage.

We used zero-based coordinates `[ds, de)`, with the end excluded. Where several placements gave the same junction, the leftmost defined its label. Microhomology (`mh`) counts equivalent one-base right shifts. We used `mh ≤ 2` for the primary screen and examined `mh = 0` separately. For a target site, both boundaries had a preceding UU or UA at a compatible placement (TT or TA in copied DNA). We also examined leftmost placements and four other motif families, CC/CG, GG/GA, AA/AC and CT/CA. A site can occur in multiple cells. Single-cell events are distinct combinations of site, cell barcode and unique molecular identifier (UMI).

### 2.3 Published GEO Reconciliation, Population Definitions & `exact51` Viral/Reporter Matching (`GSE274264`)
The public study [5] provided 22 filtered count matrices and a beta-cell annotation file. The six donor 1–3 libraries each combined multiple treatment groups. The dominant multiplexing tag agreed with all 10,176 CVB3 labels. Donor 4 had separate treatment libraries. The first 28 bases of read one supplied a 16-base barcode and a 12-base UMI. Read one was 50 bases for donors 1–3 and 28 for donor 4. Read two was 150 bases. The original Stage D prefixes covered 0.51–0.78% of recorded spots in donors 1–3 and up to 0.96% across the eight exposed or mixed libraries.

We distinguished two populations.
- **Study beta subset.** We retained published beta barcodes with exact sample-specific matches to the study matrices (`beta_only = 0` or `subset = all`). We excluded two overlapping viral-mimic groups with unresolved assignments (suffixes 9 and 15). Neither was a CVB3 group.
- **Marker sensitivities.** We also required an insulin-expression marker using full matrix counts (`beta_only = 1`) or the sampled reads (`subset = Beta`). These are different additional filters.

The `exact51` rule required a contiguous 51-base match to the viral or reporter panel within the initial screen. Donor 4 water hits fell from 860 to two in Stage D and from 1,107 to three in the longer sample. Within exposed samples, HIGH means at least three qualifying marker tags, ZERO means none detected, and one or two were excluded. Neither label establishes infection status. We compared groups with at least 100 panel tags per cell. In a separate analysis without that cutoff we weighted each side to the smaller group size within run, original marker class and exact panel tag count. Conditional upper-tail probabilities assume independent events and fixed exposures. They are exploratory, unadjusted for multiple comparisons and sensitive to clustering within cells, runs and donors. We omit them for weighted counts.

### 2.4 GENCODE v50 Transcript Check, HLA Class I Prediction & `PXD045211` MS/MS Search
We queried the 11 equivalent placements of seven insulin junctions against 670,670 GENCODE v50 transcripts [16] using exact 24- and 40-base windows and 40-base windows allowing up to two outer substitutions. Translation from reference position 59 gave 494 distinct fragments of length 8–11 absent from the supplied wild-type preproinsulin. We reviewed archived NetMHCpan eluted-ligand ranks [9] for nine-residue fragments across eight class I alleles. We did not rerun the prediction service. We searched for exact whole-field Name matches in the IEDB snapshot [10]. Four processed peak lists from two untreated preparations [6] contained 675,898 spectra. Of these, 671,682 met precursor and peak criteria. We checked reference assignments by filename and native index with precursor and charge verification. We used the archived search cutoff of 18 and compared reference, candidate and decoy scores.

---

## 3. Results

### 3.1 Dataset Inventory & Positive-Control Calibration (Table 1)

| BioProject / Archive | Study & Cell Model | Distinct Accessions (`Scan Entries`) | Platform / Chemistry | Max-per-Accession Panel Bases (or Spectra) | Principal Calibration / Cohort Finding |
|---|---|---:|---|---:|---|
| `PRJNA1021271` [11] | A549 WT vs `RNASEL` KO (± poly(I:C) / 2-5A) | `4` (`4`) | Illumina `75 bp` cDNA | `6,105,450 bp` | Positive control: `5` `UU`/`UA` sites (`510 / 100M bp`) in stimulated WT vs `0` in mock & `RNASEL` KO, `0` control-motif hits. |
| `PRJNA1269731` [12] | A549 `SRR33793356` vs `SRR33793357` | `2` (`2`) | Oxford Nanopore native RNA strand | `39,655,644 bp` | Positive control: `18` `UU`/`UA` sites (`103.3 / 100M bp`, `mh=0` `8/27 = 29.6%`, `24.6–37.7x` above two sequence opportunity models) vs `0` in `SRR33793357` (`0/10`). |
| `GSE274264` (`PRJNA1145477`) [5] | Primary human islets (`4` organ donors, CVB3 / Poly(I:C) / Water) | `10` (`20`) | 10x Chromium 3' cDNA (`R1` 28–50 bp, `R2` 150 bp) | `2,079,814,050 bp` | Primary cohort: Donor 4 `4.84x` (`6.76x` equal `220 MiB`), `3/4` higher rates at `>=100` tags, `9 vs 1` weighted, `2` sparse control `INS` reads. |
| `GSE278756` (`PRJNA1168578`) [13] | `EndoC-betaH1` cells (`CVB4-E2`, `CVB4-JVB`, Control) | `9` (`9`) | Bulk Illumina cDNA | `176,215,650 bp` | Descriptive contrast: no elevation (`1.90` vs `7.04 / 100M bp`, `0` strict `mh=0`, sparse `OAS1`). |
| `GSE148058` (`PRJNA622979`) [14] | Primary human islets (IFN-alpha `18 h` vs Control) | `4` (`4`) | Bulk Illumina cDNA | `211,814,000 bp` | Descriptive contrast: no elevation (`1.90` vs `3.76 / 100M bp`, coding `0.95` vs `0.94`) despite `52.25x` `OAS1` induction. |
| `GSE167223` (`PRJNA703954`) [15] | `EndoC-betaH1` cells (IL-1beta + IFN-gamma vs Untreated) | `4` (`4`) | Oxford Nanopore cDNA/RNA | `77,590,646 bp` | Descriptive contrast: no elevation (`7.46` vs `16.06 / 100M bp`, `0` coding sites). |
| `PXD045211` [6] | Untreated primary human islet HLA-I immunopeptidome (`2` preps) | `4` peak lists (`1` archive) | LC-MS/MS (`HLA-A*02`/`A*03`) | `675,898` spectra | Bounded non-detection: `63/170` (`37.1%`) WT-INS recovery (`0/8` local C-peptide), `0` junction/decoy hits at score `>=18`. |
| **Total** | **6 NCBI BioProjects + 1 PRIDE archive** | **`33` SRA (`43` scans)** | – | **`2,591,195,440 bp`** | All `114/114` Stage A host summary fields reproduced identically on independent raw replay. |

*Native RNA refers to the sequenced strand. The preparation may include complementary DNA. The inventory counts repeated prefixes and three empty Stage C entries. We used each accession’s largest panel-base count once. Protein spectra are a separate measure.*

### 3.2 Threshold-Free Whole-Treatment Elevation in Donor 4 Study Beta Cells (Table 2)

Donor 4 had separate treatment libraries. We compared all retained study beta cells without selecting for viral signal. The water control came from the same donor. The records do not establish a separate time-matched water library for each time point.

| Donor 4 Arm (Full Published Study Beta Subset, `beta_only=0`) | Study Beta Cells (`n`) | Panel Molecular Tags (UMIs) | Mean Tags / Cell | Coding `UU`/`UA` (`mh<=2`) | Rate `/ 1M` Tags (`RR` vs Water, Nominal One-Sided `p`) | Strict `mh=0` (`RR`, `p`) | `INS` Events (`RR`, `p`) |
|---|---:|---:|---:|---:|---|---:|---:|
| **Water Control** (`280 MiB`, `SRR30167872`) | `1,118` | `829,355` | `741.8` | `4` | `4.82` (ref) | `1` (ref) | `1` (ref) |
| **Poly(I:C) Viral Mimic** (`280 MiB`, `SRR30167871`) | `897` | `576,905` | `643.1` | `2` | `3.47` (`0.72x`) | `1` (`1.44x`) | `0` (`0.00`) |
| **CVB3 24 h** (`320 MiB`, `SRR30167874`) | `1,378` | `771,778` | `560.1` | **`18`** (`15` cells) | **`23.32` (`4.84x`, `p = 0.00127`)** | **`7` (`7.52x`, `p = 0.0280`)** | **`6` (`6.45x`, `p = 0.0515`)** |
| **CVB3 48 h** (`320 MiB`, `SRR30167873`) | `1,182` | `939,028` | `794.4` | **`13`** | **`13.84` (`2.87x`, `p = 0.0433`)** | `5` (`4.42x`, `p = 0.141`) | `4` (`3.53x`, `p = 0.229`) |
| *Sensitivity, Equal `220 MiB` Prefix: CVB3 24 h vs Water* | `1,378` vs `1,118` | `530,256` vs `652,206` | `384.8` vs `583.4` | **`11` vs `2`** | **`20.74` vs `3.07` (`6.76x`, `p = 0.00400`)** | `5` vs `1` (`6.15x`, `p = 0.0681`) | `3` vs `0` (`p = 0.0902`) |
| *Sensitivity, Equal `220 MiB` Prefix: CVB3 48 h vs Water* | `1,182` vs `1,118` | `645,997` vs `652,206` | `546.5` vs `583.4` | **`8` vs `2`** | **`12.38` vs `3.07` (`4.04x`, `p = 0.0530`)** | `3` vs `1` (`3.03x`, `p = 0.309`) | `3` vs `0` (`p = 0.123`) |

At 24 hours, the ratio against the viral mimic was 6.73 (18/771,778 versus 2/576,905, nominal one-sided p = 0.00173). At equal 220 MiB it was 4.70 (p = 0.0226). Of the two exposed arms in the deeper samples, only the 24-hour arm had lower mean tag counts per cell than water. The equal-size samples overlap the deeper ones. The direction persists, but the magnitude varies. Equal compressed file size does not equalise the amount of RNA sampled per cell.

### 3.3 Viral-Marker Stratification Within Published `CVB3` Beta Cells Across Four Donors (Table 3)

The initial Stage D screen pooled eight exposed or mixed libraries. It recorded 37 target events in HIGH and 50 in ZERO, giving rate ratios of 9.19 per base and 9.27 per molecular tag (nominal upper tails 2.23e-19 and 1.70e-19). The original beta-marker screen counted 32 versus 10 events (19.84 per-base rate ratio). These classifications preceded reconciliation to study labels. The earlier p-value discrepancy is consistent with an additive probability tolerance. Among 40 HIGH coding events with zero microhomology, 35 and 36 had U at the respective left and right positions. Given those margins, 33 paired events compare with 31.5 expected (p = 0.069). Motif enrichment alone cannot identify the enzyme.

Within the published CVB3 beta subset at 100 or more panel tags, HIGH had a higher target rate than ZERO in donors 1, 3 and 4. Donor 2 had no events in either group. Under symmetric independent directions in the three informative donors, the illustrative one-sided sign probability is 1/8.

| Comparison (`CVB3` + `exact51`, Published Study Beta `subset=all` unless noted) | `HIGH` Cells (Mean Tags) | `HIGH` Target / Panel Tags | `ZERO` Cells (Mean Tags) | `ZERO` Target / Panel Tags | Target RR (per Tag) | Other Coding RR | Nominal Upper-Tail `p` (Exploratory) |
|---|---:|---|---:|---|---:|---:|---:|
| **All 4 Donors Pooled (`>=100` tags)** | `351` (`546`) | `20 / 191,626` | `2,146` (`486`) | `5 / 1,042,462` | **`21.76x`** | `3.44x` | `1.59e-12` |
| **Donors 1–3 Excluding Donor 4 (`noD4`, `>=100`)** | `29` (`350`) | **`4 / 10,145`** | `225` (`368`) | **`1 / 82,709`** | **`32.61x`** | `6.79x` | `0.000650` |
| Donor 1 (`>=100`) | `10` (`376`) | `2 / 3,764` | `75` (`310`) | `0 / 23,263` | n/a (`0` in ZERO) | `6.18x` | `0.0194` |
| Donor 2 (`>=100`) | `10` (`261`) | `0 / 2,605` | `61` (`370`) | `0 / 22,599` | n/a (`0` vs `0`) | `17.35x` | Uninformative |
| Donor 3 (`>=100`) | `9` (`420`) | `2 / 3,776` | `89` (`414`) | `1 / 36,847` | **`19.52x`** | `0.00x` | `0.0243` |
| Donor 4 (`>=100`) | `322` (`564`) | `16 / 181,481` | `1,921` (`500`) | `4 / 959,753` | **`21.15x`** | `3.20x` | `4.24e-10` |
| *Sensitivity, Extra Prefix Marker (`subset=Beta`, Pooled `>=100`)* | `348` (`547`) | `20 / 190,469` | `2,137` (`487`) | `5 / 1,039,988` | `21.84x` | `3.45x` | `1.49e-12` |
| *Sensitivity, Extra Prefix Marker (`subset=Beta`, `noD4` `>=100`)* | `26` (`346`) | `4 / 8,988` | `222` (`368`) | `1 / 81,663` | `36.34x` | `7.57x` | `0.000445` |
| *Sensitivity, Exact Integer Tag Matching (`equal`, `subset=all`, weighted)* | `202` eff. (`451`) | `9 / 91,023` (weighted) | `202` eff. (`451`) | `1 / 91,023` (weighted) | **`9.00x`** (all events D4) | `1.74x` | Omitted (weighted) |
| *Secondary, Donors 1–3 Pooled Study Beta Treatment (`CVB3` vs `Control`)* | – | `5 / 105,919` (`mh=0`: `2`) | – | `1 / 196,320` (`mh=0`: `1`) | `9.27x` | – | `0.0225` (sparse) |

Mean depth in HIGH exceeded ZERO in each donor with events. Donor 2 reversed that ordering in the combined donors 1–3 mean. Non-target coding gaps also increased, by 6.79 times outside donor 4. The separate exact match retained two of 31 eligible HIGH cells outside donor 4. Both exceeded 100 tags, so 27 of 29 disappeared relative to the minimum-depth rule (24 of 26 with the extra marker). Donor 4 supplied 200 of 202 effective barcodes and 90,208 of 91,023 weighted tags on each side, and all ten weighted events. The final row instead compares treatment labels directly across donors 1–3.

### 3.4 Human Preproinsulin (`INS`) Junction Catalog, Control Reads & GENCODE v50 Bounds (Table 4)

We identified the two-by-three pattern after inspecting the data. Combining two start positions (298, 332) with three end positions (348, 382, 391) gave six joins in CVB3-labelled barcodes. Four qualified as HIGH in the study beta subset. Three remained under exact51 in Stage D, with a fourth qualifying when deeper donor 4 reads supplemented that sample. Table 4 also includes an additional insulin junction and a comparison locus. Marker labels alone do not establish membership in the study beta subset.

| Junction (0-based `[ds, de)`) | Deleted nt (`mh`) | Equivalent Placement(s) & Flanks | Frame / Stop Effect (`WT -> Product aa`, Divergent aa) | Observed Study Provenance & Control Disclosures | GENCODE v50 (`670,670` transcripts) |
|---|---:|---|---|---|---|
| `INS 298..348` | `50` (`0`) | `298..348 TT/TA` | Frameshift (`110 -> 118`, `39 aa` divergent, no in-transcript stop) | Donor 4 (`24h`, `48h`, `2` in 24h study beta) & Donor 2 (24 h, outside the published filtered matrices). | `0` matches |
| `INS 298..382` | `84` (`0`) | `298..382 TT/TA` | In-frame (`110 -> 82`, `3 aa` before native `TAG`) | Donor 4 `48h` `HIGH` beta + **`1` read (min central quality `11`) in Donor 4 Poly(I:C) (`280 MiB`, in filtered Poly(I:C) matrix, outside retained beta subset, cell type unresolved)**. | `0` matches |
| `INS 298..391` | `93` (`1`) | `298..391 TT/TA` \| `299..392 TG/AG` | In-frame stop loss disrupting `TAG` (`110 -> 104`, `24 aa` after shared prefix, no stop in supplied sequence) | Donor 4 `24h` (`6` original HIGH events in `5` barcodes, `4/771,778` in study beta vs **`1/829,355` in Donor 4 Water Control (`280 MiB`, quality `>=37`, inside published beta)** -> **`4.30x`** study-beta, whole-prefix `1.85` vs `0.33 / 100M bp`). | `0` matches |
| `INS 332..348` | `16` (`0`) | `332..348 TT/TA` | Frameshift (`110 -> 124`, `33 aa` divergent to `TAA`) | Donor 4 `24h` (`HIGH` marker, outside study beta). | `0` matches |
| `INS 332..382` | `50` (`0`) | `332..382 TT/TA` | Frameshift (`110 -> 118`, `27 aa` divergent, no in-transcript stop) | Donor 4 `24h` (`HIGH` & `LOW` marker, outside study beta) and Donor 3 `24h` (`ZERO` Other, outside filtered matrices). | `0` matches |
| `INS 332..391` | `59` (`1`) | `332..391 TT/TA` \| `333..392 TG/AG` | Frameshift + stop loss (`110 -> 115`, `24 aa` divergent, no stop in supplied sequence) | Donor 1 `24h` (`HIGH` Beta & Delta) and Donor 4 `24h` (`320 MiB` `HIGH` beta). | `0` matches |
| `INS 346..389` | `43` (`2`) | `346..389 TG/AC` \| `347..390 GT/CT` \| `348..391 TA/TA` | Frameshift (`110 -> 115`, `19 aa` divergent to `TAA`) | Outside `2 × 3` matrix, `UA/UA` at `+2` shift (`INS` coding `CVB3` slices). | `0` matches |
| `RPL30 333..361` | `28` (`0`) | `333..361 TA/TT` | Frameshift immediate `TAG` stop (`115 -> 87`, `0 aa` divergent) | Non-`INS` control locus (`Donor 3` and `Donor 4` `CVB3` `24h`). | – |

*The 11 equivalent placements of seven insulin gaps had no contiguous matches to the 670,670 annotated GENCODE v50 transcripts under the specified windows. Neither tested INS-IGF2 isoform contained an exact 20-base flank. Unannotated transcripts remain possible.*

### 3.5 Descriptive Non-Viral & Cell-Line Contrasts
The sampled comparison datasets showed no comparable overall increase (Table 1). Rates per 100 million panel bases were 1.90 versus 3.76 for IFN-alpha versus control in primary islets [14], 7.46 versus 16.06 under cytokines in a beta-cell line [15], and 1.90 versus 7.04 under CVB4 in another cell-line comparison [13]. Sample type, technology, stimulus and depth differed. These comparisons do not establish specificity.

### 3.6 Archived HLA Class I Predictions & `PXD045211` Bounded Non-Detection (Table 5)

The archived top 0.5% eluted-ligand ranks included 29 rows, 21 distinct peptide–allele pairs and 16 different nine-residue fragments. Six fragments crossed a leftmost nucleotide join and five spanned the first amino acid difference. None of the 494 candidate strings exactly matched the full Name field in 2,935,354 IEDB records (15 December 2026 snapshot). This narrow comparison cannot establish novelty.

| # | 9-mer Peptide | HLA-I Allele | Archived EL Rank (%) | Parent `INS` Junction(s) | Crosses nt Join | Straddles AA Divergence |
|---:|---|---|---:|---|:---:|:---:|
| 1 | `SLQPFQHLL` | `HLA-A*02:01` | `0.03%` | `INS 298_348` | Yes | Yes |
| 2 | `QPFQHLLPL` | `HLA-B*07:02` | `0.04%` | `INS 298_348` | Yes | Yes |
| 3 | `FQHLLPLPA` | `HLA-B*39:06` | `0.08%` | `INS 298_348` | Yes | No |
| 4 | `QPFQHLLPL` | `HLA-B*08:01` | `0.08%` | `INS 298_348` | Yes | Yes |
| 5 | `APHPPPPAP` | `HLA-B*07:02` | `0.10%` | `INS 346_389, INS 332_348` | No | No |
| 6 | `LPAGELLQL` | `HLA-B*07:02` | `0.10%` | `INS 298_348` | No | No |
| 7 | `LPLPAGELL` | `HLA-B*07:02` | `0.13%` | `INS 298_348` | No | No |
| 8 | `TERDGIKPL` | `HLA-B*18:01` | `0.19%` | `INS 298_391` | No | No |
| 9 | `QPAGSPTPA` | `HLA-B*07:02` | `0.22%` | `INS 298_391` | No | No |
| 10 | `ERWNKALEP` | `HLA-B*39:06` | `0.23%` | `INS 332_391, INS 332_382, INS 298_348` | No | No |
| 11 | `LHRERWNKA` | `HLA-B*39:06` | `0.23%` | `INS 332_391, INS 332_382, INS 298_348` | No | No |
| 12 | `LQKRGILQL` | `HLA-B*08:01` | `0.25%` | `INS 332_382` | Yes | Yes |
| 13 | `HRERWNKAL` | `HLA-B*39:06` | `0.29%` | `INS 332_391, INS 332_382, INS 298_348` | No | No |
| 14 | `SLQPLTQPA` | `HLA-A*02:01` | `0.32%` | `INS 298_391` | Yes | Yes |
| 15 | `QKRGIPASA` | `HLA-B*39:06` | `0.38%` | `INS 332_348` | Yes | Yes |
| 16 | `TRRSPQAAP` | `HLA-B*39:06` | `0.38%` | `INS 332_348` | No | No |
| 17 | `SLQPFQHLL` | `HLA-B*08:01` | `0.43%` | `INS 298_348` | Yes | Yes |
| 18 | `QPFQHLLPL` | `HLA-B*39:06` | `0.45%` | `INS 298_348` | Yes | Yes |
| 19 | `SLQPFQHLL` | `HLA-A*24:02` | `0.45%` | `INS 298_348` | Yes | Yes |
| 20 | `APHPPPPAP` | `HLA-B*39:06` | `0.49%` | `INS 346_389, INS 332_348` | No | No |
| 21 | `APSTSWRTT` | `HLA-B*07:02` | `0.50%` | `INS 332_348` | No | No |

The screen recovered 63 of 170 eligible wild-type insulin spectra (37.1%), including 28 for `ALWGPDPAAA`. None of eight reference spectra covering three local C-peptide sequences passed. Three were for a 13-residue peptide outside the search library. No junction or shuffled-decoy signal passed the cutoff of 18. Maximum scores were 25.96 for reference, 13.47 for candidate and 14.60 for decoy. The two untreated preparations had no virus-exposed comparator. Missing 62.9% of eligible reference spectra limits what the absence of candidate hits can tell us.

---

## 4. Figures

<figure id="figure-1"><a href="/research/islet-gaze-conjecture-26/figures/figure-1.svg"><img src="/research/islet-gaze-conjecture-26/figures/figure-1.svg" alt="Two possible origins of a gap in an insulin RNA copy" loading="lazy" /></a><figcaption><strong>Figure 1. Two explanations for a missing segment.</strong> The dashed arrows show a proposed cellular mechanism. The same apparent jump in a copied message could arise during copying. Protein display and immune recognition remain hypotheses. <a href="/research/islet-gaze-conjecture-26/figures/figure-1.svg">View full size</a></figcaption></figure>

<figure id="figure-2"><a href="/research/islet-gaze-conjecture-26/figures/figure-2.svg"><img src="/research/islet-gaze-conjecture-26/figures/figure-2.svg" alt="Observed joins in insulin RNA copies, control reads and predicted peptide fragments" loading="lazy" /></a><figcaption><strong>Figure 2. Insulin junctions and predicted fragments.</strong> The reference coding interval is [59, 392) in zero-based coordinates, including the normal stop at [389, 392). The map marks seven gap patterns, two control observations and six predicted fragments crossing a nucleotide join. <a href="/research/islet-gaze-conjecture-26/figures/figure-2.svg">View full size</a></figcaption></figure>

<figure id="figure-3"><a href="/research/islet-gaze-conjecture-26/figures/figure-3.svg"><img src="/research/islet-gaze-conjecture-26/figures/figure-3.svg" alt="Gap rates in the treatment and viral-marker comparisons, with sensitivity checks" loading="lazy" /></a><figcaption><strong>Figure 3. Gap rates across genes and sensitivity to sampling.</strong> The deeper reads cover 280 MiB in controls and 320 MiB after exposure. The 220 MiB samples overlap them. The marker comparison uses at least 100 tags. The exact match uses a separate rule. All nine versus one weighted events came from donor 4. <a href="/research/islet-gaze-conjecture-26/figures/figure-3.svg">View full size</a></figcaption></figure>

## 5. Discussion & Open Experimental Questions

Conjecture 26 proposed that rejoined RNA could give rise to peptides recognised by T cells [4]. Our contribution is to identify where to look in the insulin message itself. We found all six pairings of two gap starts and three ends in copies from human islets. Four appeared in beta cells with a strong viral marker. Of the 16 predicted peptides, six cross a join. Each draws on instructions from both sides of a particular gap, connecting an observation in RNA copies to a specific protein fragment researchers can look for.

The catalogue comparison helps explain why the joins merit attention. GENCODE v50 includes insulin transcripts with the left side, the intervening section and the right side intact. In our reads, the two outer sides sit together. None of the 670,670 annotated transcripts matched across those joins in the windows we checked. This makes a familiar, catalogued form less likely and raises the possibility of an undocumented insulin transcript. A copying error could produce the same pattern. Finding one insulin gap read in each control means that a gap alone cannot identify virus exposure.

Across genes, the higher rate in donor 4 persisted when we compared equal portions of the same files, although the estimate changed from 4.84 to 6.76. The separate comparison within exposed samples pointed in the same direction in three donors. Donor 2’s cells may have responded differently, or we may simply have missed rare gaps. We sampled 2,605 panel tags from 10 strong-marker beta cells in donor 2 and 181,481 from 322 in donor 4, about 70 times as many. With four donors and uneven coverage, we cannot separate these explanations or estimate how often the pattern occurs in people.

Three questions would clarify the significance of these findings.

1. **Do the joins exist in native insulin RNA?** Direct RNA sequencing could distinguish joins in the original strand from gaps introduced during copying.
2. **Do beta cells display the predicted fragments?** The untreated PXD045211 screen recovered 63 of 170 eligible reference spectra. HLA class I measurements in CVB3-exposed islets using targeted mass spectrometry (parallel reaction monitoring) could address the missing comparison.
3. **Do CD8+ T cells recognise any displayed fragments?** Recognition would connect a predicted peptide to an immune response. Its relevance to type 1 diabetes would still require separate evidence.

These observations provide no basis for a clinical intervention or for editing RNase L or RTCB in replacement beta cells.

---

## 6. Reproducibility, AI-Assisted Methodology & Data Availability

OpenIslet Contributors used Claude, Gemini and ChatGPT to assist analysis and cross-checking. We checked public sequencing subsets, study labels, transcript queries, archived predictions and processed protein peak lists. Two aggregate calculators reproduced the main rate ratios and nominal tails in Tables 2 and 3. We checked ancillary counts and weighted support against the source tables. The companion archive contains arithmetic, tables, an index for the IEDB name check and verification manifests. It does not redistribute raw sequencing reads or reproduce the external prediction service. Deposited openly on Zenodo under DOI 10.5281/zenodo.25407666 (https://doi.org/10.5281/zenodo.25407666).

---

## References

1. DiMeglio LA, Evans-Molina C, Oram RA. Type 1 diabetes. *The Lancet* 391(10138), 2449-2462 (2018). [doi:10.1016/S0140-6736(18)31320-5](https://doi.org/10.1016/S0140-6736%2818%2931320-5).
2. Richardson SJ, Morgan NG. Enteroviral infections in the pathogenesis of type 1 diabetes: new insights for therapeutic intervention. *Current Opinion in Pharmacology* 43, 11-19 (2018). [doi:10.1016/j.coph.2018.07.006](https://doi.org/10.1016/j.coph.2018.07.006).
3. Rodriguez-Calvo T, Sabouri S, Anquetil F, von Herrath MG. The viral paradigm in type 1 diabetes: Who are the main suspects? *Autoimmunity Reviews* 15(10), 964-969 (2016). [doi:10.1016/j.autrev.2016.07.019](https://doi.org/10.1016/j.autrev.2016.07.019).
4. Anthropic. Human cells may religate and translate mRNAs cleaved by the antiviral enzyme RNase L. [Claude Conjectures](https://www.anthropic.com/conjectures), [Conjecture 26](https://conjectures.claude.com/genome-gazing/26) (2026).
5. Veronese-Paniagua DA, Maestas MM, Hernandez-Rincon DC, et al. Coxsackievirus B infection invokes unique cell-type-specific responses in primary human pancreatic islets. *Cell Reports* 44(9), 116211 (2025). [doi:10.1016/j.celrep.2025.116211](https://doi.org/10.1016/j.celrep.2025.116211). [PMC12655612](https://pmc.ncbi.nlm.nih.gov/articles/PMC12655612/). Data at NCBI Gene Expression Omnibus [GSE274264](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264) and BioProject [PRJNA1145477](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1145477).
6. Carré A, Samassa F, Zhou Z, et al. Interferon-α promotes HLA-B-restricted presentation of conventional and alternative antigens in human pancreatic β-cells. *Nature Communications* 16(1), 765 (2025). [doi:10.1038/s41467-025-55908-9](https://doi.org/10.1038/s41467-025-55908-9). HLA-peptidome of human primary islets. ProteomeXchange via PRIDE [PXD045211](https://proteomecentral.proteomexchange.org/cgi/GetDataset?ID=PXD045211) (2025).
7. Silverman RH. Viral encounters with 2′,5′-oligoadenylate synthetase and RNase L during the interferon antiviral response. *Journal of Virology* 81(23), 12720-12729 (2007). [doi:10.1128/JVI.01471-07](https://doi.org/10.1128/JVI.01471-07).
8. Lu Y, Liang FX, Wang X. A synthetic biology approach identifies the mammalian UPR RNA ligase RtcB. *Molecular Cell* 55(5), 758-770 (2014). [doi:10.1016/j.molcel.2014.06.032](https://doi.org/10.1016/j.molcel.2014.06.032).
9. Reynisson B, Alvarez B, Paul S, Peters B, Nielsen M. NetMHCpan-4.1 and NetMHCIIpan-4.0: improved predictions of MHC antigen presentation by concurrent motif deconvolution and integration of MS MHC eluted ligand data. *Nucleic Acids Research* 48(W1), W449-W454 (2020). [doi:10.1093/nar/gkaa379](https://doi.org/10.1093/nar/gkaa379).
10. Vita R, Blazeska N, Marrama D, et al. The Immune Epitope Database (IEDB): 2024 update. *Nucleic Acids Research* 53(D1), D436-D443 (2025). [doi:10.1093/nar/gkae1092](https://doi.org/10.1093/nar/gkae1092).
11. Endonucleolytic RNA cleavage drives changes in gene expression during the innate immune response. NCBI Gene Expression Omnibus [GSE244125](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244125) (2024), BioProject [PRJNA1021271](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1021271). Selected runs were SRR26186550, SRR26186552, SRR26186554 and SRR26186557.
12. Stalled translation on transcripts cleaved by RNase L contributes to innate immunity. NCBI BioProject [PRJNA1269731](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731) (registered in 2025). The selected runs [SRR33793356](https://www.ebi.ac.uk/ena/browser/view/SRR33793356) and [SRR33793357](https://www.ebi.ac.uk/ena/browser/view/SRR33793357) became public in 2026.
13. Viral triggers of Type 1 diabetes: Effects of Coxsackie B virus infection on transcriptome of trophoblast and pancreatic beta cell lines. NCBI Gene Expression Omnibus [GSE278756](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE278756) (2024), BioProject [PRJNA1168578](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1168578). Selected runs were SRR30879325 through SRR30879333.
14. An integrated multi-omics approach identifies the landscape of interferon-a-mediated responses of human pancreatic beta cells [RNA-seq 2]. NCBI Gene Expression Omnibus [GSE148058](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE148058) (2020), BioProject [PRJNA622979](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA622979). Selected runs were SRR11477370, SRR11477372, SRR11477388 and SRR11477390.
15. Long-RNA sequencing and ribosome profiling of inflamed beta-cells reveal an extensive translatome landscape. NCBI Gene Expression Omnibus [GSE167223](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE167223) (2021), BioProject [PRJNA703954](https://www.ncbi.nlm.nih.gov/bioproject/PRJNA703954). Selected runs were SRR13762841 through SRR13762844.
16. Frankish A, Carbonell-Sala S, Diekhans M, et al. GENCODE: reference annotation for the human and mouse genomes in 2023. *Nucleic Acids Research* 51(D1), D942-D949 (2023). [doi:10.1093/nar/gkac1071](https://doi.org/10.1093/nar/gkac1071). The annotation used here was [GENCODE Human Release 50 (GRCh38.p14)](https://www.gencodegenes.org/human/release_50.html) (June 2026).
17. Vehik K, Lynch KF, Wong MC, et al. Prospective virome analyses in young children at increased genetic risk for type 1 diabetes. *Nature Medicine* 25(12), 1865-1872 (2019). [doi:10.1038/s41591-019-0667-0](https://doi.org/10.1038/s41591-019-0667-0). [PMID 31792456](https://pubmed.ncbi.nlm.nih.gov/31792456/).
18. Kracht MJL, van Lummel M, Nikolic T, et al. Autoimmunity against a defective ribosomal insulin gene product in type 1 diabetes. *Nature Medicine* 23(4), 501-507 (2017). [doi:10.1038/nm.4289](https://doi.org/10.1038/nm.4289). [PMID 28263308](https://pubmed.ncbi.nlm.nih.gov/28263308/).
