// ORIGINS-001. Render full, title, text and citations only as escaped text.
// The short reading, review notes and question about the evidence gap are editorial.
// Preserve the exact source wording independently of the plain-language reading.
export type Citation = { label:string; href:string };
export type Side = {
  position:'For'|'Context'|'Against'|'Limit'|'Untested';
  heading:string; text:string; full:string; sources:Citation[];
};
export type EvidenceStep = {
  step:number; name:string; status:string; question:string; summary:string;
  basis:string; gap:string; reuse:string; review:string;
  points:{ point:number; left:Side; right:Side }[];
  methods:{ title:string; text:string; items:string[] }[];
};
export const publications: Citation[] = [
  {
    "label": "Exploratory paper",
    "href": "/research/islet-gaze-conjecture-26"
  },
  {
    "label": "Exploratory paper · Zenodo",
    "href": "https://doi.org/10.5281/zenodo.25407666"
  },
  {
    "label": "Follow-up",
    "href": "/research/islet-gaze-conjecture-26-follow-up"
  },
  {
    "label": "Follow-up · Zenodo",
    "href": "https://doi.org/10.5281/zenodo.25443645"
  },
  {
    "label": "Reader edition",
    "href": "/research/islet-gaze-conjecture-26-evidence"
  },
  {
    "label": "Reader edition · Zenodo",
    "href": "https://doi.org/10.5281/zenodo.25509563"
  },
  {
    "label": "Academic preprint · Rev 2.6",
    "href": "https://doi.org/10.5281/zenodo.25509820"
  },
  {
    "label": "Research repository",
    "href": "https://github.com/OpenIslet/islet-gaze-rnase-l-t1d"
  },
  {
    "label": "Evidence update · 23 Dec 2026",
    "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
  },
  {
    "label": "ORIGINS-001 v2 · article and technical supplement",
    "href": "https://doi.org/10.5281/zenodo.25668704"
  }
];
export const academicPaper = publications[6].href;
export const dossier: EvidenceStep[] = [
  {
    "step": 1,
    "name": "RNA cutting",
    "status": "Indirect evidence in islets",
    "question": "Does viral infection switch on RNA-cutting scissors inside human cells — and beta cells?",
    "summary": "Human cells can activate RNase L in response to viral RNA. Insulin-rich cells derived from one donor showed differences in antiviral messages between two IFIH1 variants. The primary islet studies did not measure RNase L activity directly.",
    "basis": "Cell studies · indirect evidence in islets",
    "gap": "Did RNase L itself cut insulin RNA in infected human beta cells?",
    "reuse": "The two B4 gene panels and seven insulin endpoint comparisons reuse paired preparation A. Both B4 time points share one control without a stated time. Two sequencing lanes represent one donor, two-lane preparation A. The matched droplets also appear in the broader overlap counts. The 16 stem-cell comparisons share one donor background. The two stresses in GSE251911 share four donor sets. The lung-cell screens reuse some of the same runs. The A549 activity contrasts and stop-position analyses draw on overlapping archives. The two searches and restoration contrasts do not give independent replications.",
    "review": "Some samples without RNase L still showed a few events. The larger lung-cell study included more samples than the first screen.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Human cells",
          "text": "A cell sensing viral RNA can switch on RNase L. This enzyme cuts RNA, often just after the letters UU or UA.",
          "full": "**Two responses to viral RNA.** MDA5 (encoded by `IFIH1`) senses double-stranded RNA. OAS enzymes make `2-5A`, which activates RNase L. In some human cell models, OAS3 plays a key role. RNase L preferentially cuts single-stranded RNA after `UU` and `UA`, leaving `2′,3′-cyclic phosphate` and `5′-OH` ends.",
          "sources": [
            {
              "label": "Silverman (2007)",
              "href": "https://doi.org/10.1128/JVI.01471-07"
            },
            {
              "label": "Huang et al., *Mol Cell* (2014)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/24462203/"
            },
            {
              "label": "OAS3 study · PMID 26858407",
              "href": "https://doi.org/10.1073/pnas.1519657113"
            },
            {
              "label": "Burke et al., *Mol Cell* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31494035/"
            },
            {
              "label": "Rath et al., *Mol Cell* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31494033/"
            },
            {
              "label": "Watkins et al., *Cell Rep* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/41758647/"
            },
            {
              "label": "OI-RES-003 · Viral sensing",
              "href": "/research/islet-gaze-conjecture-26-evidence#antiviral"
            },
            {
              "label": "Academic preprint §§1, 4.1",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 §3 (inheritance)",
              "href": "/research/islet-gaze-conjecture-26-evidence#inheritance"
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Activity in islets",
          "text": "None of the infected human islet datasets we reviewed measured this enzyme’s cutting directly or compared beta cells with and without RNase L.",
          "full": "**Direct activity remains untested.** None of the enterovirus-exposed primary human islet datasets reviewed here measured ribosomal RNA cleavage as a readout of RNase L activity or compared beta cells with and without `RNASEL`. Neither `OAS` and `RNASEL` message levels nor patterns of `UU/UA` at gap edges establish that the enzyme made those cuts.",
          "sources": [
            {
              "label": "Academic preprint §§3.5, 4.2, 4.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "For",
          "heading": "Human islets",
          "text": "In one donor’s islets, 48 hours after exposure to coxsackievirus B4, gaps with UU or UA at both ends were 7.7 times as frequent as in the control. The rate for gaps with neither pair starting with U stayed flat. In the same donor, inflammatory signals without virus also raised the rate in a related panel of 75 genes.",
          "full": "**One B4 donor, two panels.** In `GSE247806` paired preparation A at 48 h, the unadjusted rate of strict `UU/UA` gaps per million intact labels across 81 ribosomal and housekeeping genes was `7.7×` the mock rate. Gaps with neither pair starting with U (`XX`) gave `1.00×`. In the same donor, the strict gene-adjusted rates across 75 ribosomal protein genes were `3.57×` at 24 h and `5.95×` at 48 h. The remaining gaps in that panel gave `1.47×` and `1.42×`. Both times used the same mock sample (`SRR26836514`), with no time specified. Cytokines alone also raised the strict 75-gene rate (`2.43×`) against that mock. The 81-gene counts come from the 23 December audit (`islets/prior_rp.tsv`).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-002 §5",
              "href": "/research/islet-gaze-conjecture-26-follow-up#5-a-pattern-beyond-insulin"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            },
            {
              "label": "OI-RES-002 data · rp_rates.csv",
              "href": "https://doi.org/10.5281/zenodo.25443645"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Variation between donors",
          "text": "One donor with little virus showed fewer matching gaps. In another donor, the rate across 75 genes rose 2.47-fold in one sequencing lane for gaps of at least 15 bases. A second lane used a narrower range of 15–120 bases. It gave ratios of 1.19 across 75 genes and 1.34 across 81. Both were compatible with no increase.",
          "full": "**Variation between donors and measurements.** In `GSE247806` paired preparation B (590.2 million pairs), the 81-gene rate ratio for gaps of 15–120 bases was `0.26` (95% CI `0.075–0.805`) for new labels in the 510.2 million pairs held out after two 40-million-pair samples. In the initial scan, the 48 h viral read rate in paired preparation A was about 1,131 times the rate in paired preparation B (`OAS = 1` in paired preparation B). In `GSE335464` two-lane preparation A, lane 1 had 1,550 B4 reads per million in the scan and `OAS = 119`. The 75-gene comparison in that lane counted gaps of at least 15 bases and gave 19 vs 8 matching gaps (`2.47×`, two-sided `p = 0.033`). With the 15–120-base limit, lane 2 gave `1.34×` (95% CI `0.44–4.23`) across 81 genes. The two lanes sampled the same donor. In lane 2 the 75-gene ratio was `1.19×` (95% CI `0.38–3.85`) for 15–120 bases and `1.34×` (9 vs 7, 95% CI `0.44–4.22`) for 15–250 bases. At equal depth in paired preparation B, the 81-gene ratio was `0.148×` (95% CI `0.027–0.548`) including labels previously seen in the initial samples, and `0.123×` (95% CI `0.013–0.596`) after excluding them. Methods 2 identifies the unpublished audit tables.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE335464",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            },
            {
              "label": "OI-RES-002 §5",
              "href": "/research/islet-gaze-conjecture-26-follow-up#5-a-pattern-beyond-insulin"
            },
            {
              "label": "OI-RES-002 data · 06_donor_checks.csv",
              "href": "https://doi.org/10.5281/zenodo.25443645"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "For",
          "heading": "Cells without the enzyme",
          "text": "In studies of 27 lung-cell and 20 HeLa RNA samples, cells lacking RNase L showed far fewer matching gaps and reverse-order joins than activated cells with the enzyme. Some events remained.",
          "full": "**Cell-line comparisons.** The 27 A549 runs (`GSE244125`) included 13 lacking `RNASEL`. Nine knockout runs (`KO_PIC`, `KO_25A`, `KO_None`) had 6 forward gaps (`del_AA`) and 3 reverse-order joins (`circ_AA`), including 2 of each in `SRR28561874`. The two `KO_BSA` runs added one reverse-order join (`SRR26186547`). Neither of the two `KO_RNaseA` runs had either event, giving 6 and 4 across all 13. The nine activated wild-type runs had 2,610 forward gaps and 2,269 reverse-order joins. The five untreated wild-type runs had 7 and 5. These are totals across unequal numbers of runs. Of 20 HeLa runs (`GSE122967`), the two `poly(A)−` knockout runs with `poly(I:C)` had 1 forward gap and 8 reverse-order joins (1 and 5 in `SRR8245153`). The two matched wild-type runs had 23 and 158. Adding the two wild-type EMCV runs gives 82 and 411 across four activated wild-type runs. There was no matched knockout arm for EMCV. In the `poly(A)+` fraction with `poly(I:C)`, the knockout (`SRR8245150`) had 1 forward gap and the wild type (`SRR8245144`) had 182. Neither had a reverse-order join. In a separate A549 analysis (`PRJNA510831`), Pond reported an excess of `+42.5` to `+95.7` internal `UU/UA` junctions per 100 million positions after `poly(I:C)` in wild-type cells. Values in controls and `RNASEL` knockouts ranged from `−12.0` to `−5.8`. In a separate direct RNA study (`ERP125915`), MRC-5 cells exposed to HCoV-OC43 had `0.00` qualifying `UU/UA` events per 100,000 sense reads. The virus encodes NS2, which degrades `2-5A`. The different cell line (MRC-5 vs A549-hACE2) and absence of a matched uninfected MRC-5 comparison prevent attribution to NS2.",
          "sources": [
            {
              "label": "OI-RES-003 §4 · Direct RNA",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Rev 2.6 archive · Tables 05 and 06",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "GSE244125",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244125"
            },
            {
              "label": "GSE122967",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122967"
            },
            {
              "label": "ERP125915",
              "href": "https://www.ebi.ac.uk/ena/browser/view/ERP125915"
            },
            {
              "label": "OI-RES-003 §5 · Reverse joins",
              "href": "/research/islet-gaze-conjecture-26-evidence#5-a-clue-about-the-missing-piece"
            },
            {
              "label": "Academic preprint §§2.1, 2.3, 3.2, 3.4, 4 and Table 3",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Pond §3 · PRJNA510831",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Other possible causes",
          "text": "The letters at the gap edges alone cannot identify the enzyme. In an early analysis the observed count was close to the count expected from each edge separately.",
          "full": "**Sequence alone cannot identify RNase L.** In the B3 study, three of four donors had higher gap rates with a strong viral marker than with none detected. donor B had no qualifying gaps in either group (Methods 2). In the 40 high-marker coding events without shared bases at the gap edges in OI-RES-001, `35/40` gaps had U at the left margin and `36/40` at the right. Independent margins would predict `31.5` with U at both. The observed count was `33` (one-sided `p = 0.069`). Grouping by the preceding base at the left edge, right edge or both gave one-sided `p` values of `0.280`, `0.167` and `0.500`, respectively. Gaps in broken-cell extracts also matched 84 of 651 direct RNA sites and 46 of 592 ribosome footprint sites in lung cells. A purified RNA comparison with RNase A increased gaps with a different end pattern (`uCT`, `36.5×`). See E2.1b for the distinction.",
          "sources": [
            {
              "label": "OI-RES-001 §3.3",
              "href": "/research/islet-gaze-conjecture-26#33-viral-marker-stratification-within-published-cvb3-beta-cells-across-four-donors-table-3"
            },
            {
              "label": "OI-RES-001 §3.2 · B3 comparison",
              "href": "/research/islet-gaze-conjecture-26#32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2"
            },
            {
              "label": "OI-RES-001 archive · v1/audit/stats/pairing.tsv",
              "href": "https://doi.org/10.5281/zenodo.25407666"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "For",
          "heading": "A genetic comparison",
          "text": "In stem-cell islets, the IFIH1 line associated with higher diabetes risk had higher shares of OAS3, OAS1 and RNASEL messages in all 16 comparisons of insulin-rich cell profiles. The median ratio for OAS3 was 8.25.",
          "full": "**A comparison of two edited lines from one donor.** In `GSE318038`, the `IFIH1` A946T line had larger shares of `OAS3` (median ratio `8.25×`), `OAS1` (`2.13×`), `RNASEL` (`1.77×`), `IFIH1` (`5.68×`) and `ISG15` (`5.95×`) than the protective loss-of-function E627* line in all 16 matched comparisons. These covered two batches, two times and four conditions. The reanalysis used 27,999 insulin-rich profiles as a proxy for beta cells. The original study used different criteria and classified 16,466 profiles as beta cells. Both lines expressed `RTCB`.",
          "sources": [
            {
              "label": "OI-RES-003 §3 (virus sensor)",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-difference-in-the-virus-sensor"
            },
            {
              "label": "Veronese-Paniagua et al., *iScience* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/42787837/"
            },
            {
              "label": "GSE318038",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE318038"
            },
            {
              "label": "Academic preprint §3.5, p. 13",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "One genetic background",
          "text": "The differences were already present at rest. Both lines came from one donor. The comparison variant affects several defence pathways, and the assay could not detect RNA gaps. A separate human islet study found that antiviral responses did not consistently track inherited risk.",
          "full": "**One genetic background.** All 16 contrasts compared `A946T` with truncating `E627*` in the same donor background (`CH1-064`). There was no reference-allele line. With `IFN-α`, the ratios between lines narrowed relative to matched mock in 3 of 4 comparisons for `OAS3` and all four for `OAS1`. For `RNASEL` the ratio widened in 3 of 4. After coxsackievirus B3 exposure, the `OAS3` ratio narrowed in all four comparisons. The viral mimic `poly(I:C)` widened it in all four. In the A946T line, the share of `IRF7` messages was lower in 15 of 16 comparisons (median ratio `0.55×`). Three genes involved in secretion (`SCG2`, `SLC30A8`, `CPE`) also had higher shares in all 16. E627* broadly reduces viral sensing. The fixed probes used by 10x Flex cannot detect these internal gaps. In a separate primary islet study, antiviral response strength did not simply track inherited `IFIH1` risk. The genetic associations in Methods 1 concern diabetes risk and cannot establish that RNase L cut insulin RNA.",
          "sources": [
            {
              "label": "OI-RES-003 §3 (virus sensor)",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-difference-in-the-virus-sensor"
            },
            {
              "label": "Academic preprint §§3.5, 4.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · model_ratios.tsv and model_normalization.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "OI-RES-003 §3 (inheritance)",
              "href": "/research/islet-gaze-conjecture-26-evidence#inheritance"
            },
            {
              "label": "Human islet `IFIH1` study · PMID 28000722",
              "href": "https://doi.org/10.1038/srep39378"
            },
            {
              "label": "T1D association data · GCST90824163",
              "href": "https://www.ebi.ac.uk/gwas/studies/GCST90824163"
            },
            {
              "label": "OI-RES-003 · OAS1",
              "href": "/research/islet-gaze-conjecture-26-evidence#antiviral"
            },
            {
              "label": "OAS1 family study",
              "href": "https://doi.org/10.1038/gene.2009.95"
            },
            {
              "label": "Rev 2.6 archive · Table 14",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 5,
        "left": {
          "position": "For",
          "heading": "Stress without infection",
          "text": "The six insulin gaps remained rare across 36 whole-islet samples under several non-viral stresses. Some other genes did show more gaps. The small number of insulin matches and the sequence filter limit what this comparison can rule out.",
          "full": "**Whole-islet stress comparisons.** Across 18 pairs of samples (`GSE152615`, `GSE251911`, `GSE148058`), markers responded to chemical stress, inflammatory signals or interferon. Raw `XBP1s` counts rose `4.26–5.62×` and `OAS1` counts rose `12.3–48.9×` in the respective comparisons. The six insulin gaps gave 2 matches under stress vs 8 in controls (rate ratio `0.335`, Poisson 95% CI `0.03–1.68`). Sixteen of 18 stressed libraries had none. Counting reads with the same gap and outer endpoints just once within a sample gave 2 matches under stress vs 5 in controls. This check cannot identify unique molecules. The filter could miss an alternative spelling at position 400. Other genes showed different results. Across 81 genes the rate of gaps with the expected ends rose `2.01×` under interferon-α and `1.66×` under thapsigargin. These measurements do not establish RNase L activity.",
          "sources": [
            {
              "label": "OI-RES-003 §9 (other cell stress)",
              "href": "/research/islet-gaze-conjecture-26-evidence#other-ways-a-cell-can-come-under-stress"
            },
            {
              "label": "GSE152615",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE152615"
            },
            {
              "label": "GSE251911",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE251911"
            },
            {
              "label": "GSE148058",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE148058"
            },
            {
              "label": "Academic preprint §3.5, p. 12",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Rev 2.6 archive · Tables 13, 15 and 16",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "A different sample type",
          "text": "A single pair of samples from mixed islet cell nuclei showed more insulin gaps under chemical stress. Two gaps with ambiguous locations accounted for the increase. The other four combined fell.",
          "full": "**A separate study of isolated nuclei.** In one matched pair of mixed islet samples (`GSE237448`, DMSO vs brefeldin A, 1.19 billion sequencing spots), the spliced share of `XBP1` rose from 43.8% to 60.4% even as the raw spliced count fell from 576 to 482. The rate across the six insulin sites rose `1.60×` (39 to 68 site matches). Matches at the two ambiguously placed sites ending at 391 rose from 18 to 50. The other four sites together fell from 21 to 18 (`0.79×`) even though three rose individually. A stricter quality filter gave 19 control vs 9 stressed matches (`0.44×`) for those four. These are counts by site and sequencing spot. They do not identify unique molecules or which cell types supplied them. No second donor was available.",
          "sources": [
            {
              "label": "OI-RES-003 §9 (cell nucleus)",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-closer-look-inside-the-cell-nucleus"
            },
            {
              "label": "Maestas et al., *Nat Commun* (2024)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/38956087/"
            },
            {
              "label": "GSE237448",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE237448"
            },
            {
              "label": "Academic preprint §3.5, pp. 12–13",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · nuclear_groups.tsv and nuclear_comparisons.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Stem-cell islets and inherited variation",
        "text": "The `GSE318038` reanalysis used 32 10x Flex count matrices from isogenic stem-cell islets of one donor (`CH1-064`, Veronese-Paniagua et al. 2026, PMID `42787837`). `123,050` cells (`UMI ≥ 500`); `27,999` strict insulin-enriched profiles (`INS ≥ 50`, `INS > GCG`, `INS > SST`). Across all `16/16` matched contrasts (2 batches × 4 treatments [`ctrl`, `IFN-α`, `poly(I:C)`, `CVB3`] × 2 timepoints [`24 h`, `48 h`]): `OAS3` median `8.25×` (`7.95×` non-`INS` depth; `48 h poly(I:C)` `15.29×`/`17.99×`), `OAS1` `2.13×` (`2.04×` non-`INS`), `RNASEL` `1.77×` (`1.70×` non-`INS`), `IFIH1` `5.68×`, `ISG15` `5.95×`, `OAS2` `15/16` higher + one `0/0` tie (median `3.46×`), `RTCB` constitutive (`77.5–116.3` CPM), while `INS` was `2.0–4.8×` higher in `E627*` (`16/16`).",
        "items": [
          "The OI-RES-003 annex (`model_normalization.tsv`, `model_ratios.tsv`) reports larger shares of `OAS3`, `OAS1` and `RNASEL` in A946T across all 16 strict comparisons even after excluding insulin from the total. Per insulin-rich profile, the corresponding counts of higher values were 16, 15 and 15. All 16 contrasts reuse the same two lines.",
          "The `OAS3` ratio between lines narrowed relative to the matched control in all four `CVB3` comparisons and widened in all four `poly(I:C)` comparisons. In the strict analysis, `IRF7` had a lower share of all messages in A946T in 15 of 16 pairs (median ratio `0.55×`). Each of three secretory genes (`SCG2`, `SLC30A8`, `CPE`) had a higher share in all 16 pairs (OI-RES-003 annex and Rev 2.6 archive, table 14).",
          "Diabetes associations in `GCST90824163` are a separate question. The two correlated `RNASEL` markers (`N = 817,718` each) gave odds ratios of `0.993` for rs486907 (95% CI `0.966–1.021`, `p = 0.6072`) and `0.994` for rs12041623 (`0.967–1.022`, `p = 0.6688`). The two correlated `OAS1` markers (`N = 405,537` each) gave `0.969` for rs10774671 (`0.939–1.001`, `p = 0.0588`) and `0.961` for rs1131454 (`0.931–0.993`, nominal `p = 0.0159`). Neither pair gives two independent tests. These marginal estimates follow the deposited effect labels. The reported allele frequencies differ from external reference frequencies, so we draw no conclusions about which allele raises risk. The family study also left the OAS1 association uncertain. None measured insulin RNA joins. The local Extension 02 audit (`genetics2/markers.tsv` and `ld.tsv`) reports correlations within the pairs of `r² = 0.883` for `RNASEL` and `r² = 0.725` for `OAS1`."
        ]
      },
      {
        "title": "Islet gene panels, insulin copy ends and droplet overlap",
        "text": "",
        "items": [
          "`GSE247806` `paired preparation A` 48 h vs mock: `AA` `76 / 6,898,880` vs `13 / 9,092,694` (`7.7×` per million intact panel labels); `XX` `73 / 6,898,880` vs `96 / 9,092,694` (`1.00×`). This comparison uses unadjusted rates in the 23 December audit (`islets/prior_rp.tsv`). The 24 h and 48 h comparisons share one mock sample (`SRR26836514`), with no time specified.",
          "`GSE247806` `paired preparation B` (`590,193,831` total pairs; `510,193,831` held-out pairs beyond the two earlier 40M-pair prefixes, counting only new labels, 15–120 bases): `AA` `6 / 26,020,366` vs `9 / 9,991,639` (`RR = 0.26`, 95% CI `0.075–0.805`); `XX` `239 / 26,020,366` vs `89 / 9,991,639` (`RR = 1.03`); 40M-spot viral scan: `902` CVB4 reads (`22.55`/M spots, `OAS = 1`) vs `paired preparation A` 24 h (`122,571` in `178.2M` = `688`/M, `OAS = 8`, `31×` higher) and 48 h (`4,517,595` in `177.1M` = `25,514`/M, `OAS = 20`, `1,131×` higher). At equal sequencing depth, retaining labels seen in the initial samples gave 3 / 19,704,099 vs 12 / 11,664,388 (`RR = 0.148`, 95% CI `0.027–0.548`). Excluding those labels gave 2 / 18,003,213 vs 9 / 9,991,639 (`RR = 0.123`, 95% CI `0.013–0.596`). See the unpublished `islets/contrasts.tsv` and `islets/matched_filtered.tsv`.",
          "`GSE335464` `two-lane preparation A` whole-cell 10x 3′ v3: lane 1 (60M scan) `92,989` CVB4 reads (`1,550`/M, `OAS = 119`); lane 2 (`178,148,300` pairs, 81 genes, 15–120 bases) `AA` `9 / 6,445,969` vs `7 / 6,711,619` (`RR = 1.34`, 95% CI `0.44–4.23`); `XX` `40 / 6,445,969` vs `43 / 6,711,619` (`RR = 0.97`). The earlier 75-gene lane 1 comparison included gaps of at least 15 bases and found 19 / 5,264,938 vs 8 / 5,473,285 intact labels (`2.47×`, two-sided `p = 0.033`, OI-RES-002 data, `06_donor_checks.csv`). Across the same 75 genes, lane 2 gave 8 / 5,367,857 vs 7 / 5,576,811 for 15–120 bases (`RR = 1.19`, 95% CI `0.38–3.85`) and 9 vs 7 with the same denominators for 15–250 bases (`RR = 1.34`, 95% CI `0.44–4.22`). See the unpublished audit tables `islets/contrasts.tsv` for these additional comparisons and `ins_6channel_per_run.tsv` for the viral and OAS read counts.",
          "Across 75 ribosomal protein genes in paired preparation A, strict `AA` gaps had gene-adjusted rates of `3.57×` at 24 h and `5.95×` at 48 h relative to mock. Cytokines alone gave `2.43×` (26 / 4,961,430 vs 18 / 8,039,519 intact labels). At 24 h, mixed gaps (`AB`, one `UU/UA` end and one `UG/UC` end) gave 136 vs 47 labels (`3.01×` unadjusted). In insulin-rich groups, gaps with at least one pair starting with a letter other than U rose `1.50×` at 24 h and `1.75×` at 48 h without gene adjustment. Only 18 labels contributed at 48 h. See OI-RES-002 §§5 and 9, `rp_rates.csv` and `motifs.csv`. The unpublished Extension 05 `motif/REPORT.md` gives gene-adjusted estimates of `3.05×` for mixed gaps at 24 h and `1.50×` and `1.80×` for the insulin-rich groups. The supporting `rates.tsv` is unavailable for this review.",
          "Claim 1.6 compares 5′ ends of DNA copies of insulin RNA in B4 paired preparation A at 24 h (`GSE247806`, `SRR26836513`). The template switch during copying marks an endpoint. It cannot locate a physical cut directly. For each adjacent pair, the odds ratio compares two groups on the ratio of ends just after UA to ends between U and A. At all seven pairs starting at 177, 181, 207, 347, 366, 381 and 390, the odds were higher with at least 100 viral marker counts than with zero. At 177 only one label fell between U and A in the higher group, compared with 151 just after UA. At 181 the rate between U and A also rose (`1.05×`).",
          "At 347, 366, 381 and 390 combined, the odds ratio was `12.08` within the 24 h sample. Across whole samples against mock, the same four sites gave `1.60` at 24 h, `1.05` at 48 h and `1.05` with cytokines. These comparisons ask different questions. In mock, comparing groups with at least 15% mitochondrial RNA to those below 15% gave `0.369` overall and `0.474` in insulin-rich groups. The latter result was sensitive to which groups contributed.",
          "In insulin-rich groups below 15% mitochondrial RNA, comparing at least 10 viral marker counts with fewer than 10 gave the same direction at all seven pairs even though both neighbouring rates rose. Below 8% mitochondrial RNA across cell types, 381/382 reversed (`OR = 0.54` with only two higher-group labels after UA, or `0` for at least 100 vs zero with no higher-group labels after UA).",
          "In the separate B3 study (`GSE274264`), a viral mimic shifted the balance the other way across the four selected sites (`OR = 0.069` vs water and `0.314` vs 24 h exposure, reads 600,001–4,000,000 per sample without the cell filters). OI-RES-002 §9 summarises the directions only. The study assignments and detailed checks use unpublished Extension 05 records (`register/REPORT.md`, `pairs.tsv` and input records). These records have no public release clearance.",
          "In the 24 h B4 overlap analysis, 25 of 29 insulin-rich groups with one of the six insulin gaps and another ribosomal gap had a mixed ribosomal gap (21 mixed only and 4 with both mixed and other patterns, unpublished Extension 05, `motif/REPORT.md`). In B4 mock, three groups had both an insulin gap and a strict `AA` ribosomal gap, compared with 0.60 expected, or 1.10 after accounting for other ribosomal gaps. Four comparison insulin gaps showed no excess overlap (1 vs 2.74 expected in B4 mock, 105 vs about 115 in B3). See OI-RES-002 §§6–7, `overlap.csv` and `06_adjustment.csv`.",
          "In a separate B3 analysis (`GSE274264`, OI-RES-001 §§3.2–3.3), donor A’s beta cells had higher rates of coding gaps with `UU/UA` edges across genes after B3 exposure than the 48 h water controls. The ratio was `4.84×` at 24 h (`p = 0.00127`) and `2.87×` at 48 h (`p = 0.0433`). Only the latter comparison matched time. The 24 h ratio against a 48 h viral mimic was `6.73×` (`p = 0.00173`). These are nominal one-sided tests. Among exposed beta cells with at least 100 panel tags, the rate was higher with a strong viral marker than with no detectable marker in donors 1, 3 and 4 (`21.76×` pooled across four donors, `32.61×` excluding donor A). donor B had no events in either group. Exact tag-count matching gave 9 vs 1 weighted events, all from donor A. Other coding gaps also rose with the marker (`3.44×` overall, `6.79×` excluding donor A). These markers do not establish infection in an individual cell. The same B3 data appear in Step 2."
        ]
      },
      {
        "title": "Non-viral bulk islet stress (`36` paired-end runs, `14` study-specific sample sets, `3.03B` pairs):",
        "text": "`GSE152615` `BFA` (4v4, Bone et al. 2020, PMID `32820009`: `XBP1s` `5.62×`, `6INS` `1` vs `4`, `0.81×`; granule `0 AA, 0 AB` vs `6 AA, 3 AB` DMSO), `GSE251911` `TG` & `IL-1β + IFN-γ` (4 donor sets × 4 arms, Sokolowski et al. 2024, PMID `39383866`: `XBP1s` `4.26×`, `OAS1` `12.3×`, `6INS` `0/8` stressed vs `1` each ctrl), `GSE148058` `IFN-α` 18 h (6v6, Colli et al. 2020, PMID `32444635`: `OAS1` `48.9×`, `ISG15` `130.9×`, `6INS` `1` vs `2`, `0.61×`). Marker ratios compare raw counts. Pooled `6INS`: `2 / 5,517,278` vs `8 / 7,390,245` intact `INS` mates (`0.335×`, Poisson 95% CI `0.03–1.68`; all 10 reads had `mm = 1` at polymorphic offsets `413` [9 reads] or `400` [1 read]).",
        "items": [
          "Seven of the ten insulin matches ended at 391. For these, the search required one spelling at position 400, so it could miss the other. No direct enzyme activity readout was available. Collapsing identical gaps with the same outer endpoints within each sample left 2 vs 5 matches (OI-RES-003 §9).",
          "Other panels gave mixed results (Rev 2.6 archive, tables 13 and 15). Under `IFN-α`, the 81-gene gap rate rose in 5 of 6 comparisons (`AA` 96 / 28,942,676 vs 77 / 46,667,484, `2.01×`, compared with `XX` `1.14×`). The islet panel gave 13 / 22,148,055 vs 7 / 27,282,174 (`2.29×`). Under thapsigargin the respective `AA` ratios were `1.66×` (58 vs 33) and `3.03×` (7 vs 3). These panels cover genes beyond the six insulin sites. Six of seven thapsigargin islet-panel gaps came from one sample set (`Islet_82`). With brefeldin A and with `IL-1β + IFN-γ`, the 81-gene `AA` ratios were `0.88×` and `1.00×`, respectively. The islet panel gave 0 vs 6 and 0 vs 3. The thapsigargin and cytokine comparisons in `GSE251911` used the same four donor sets.",
          "A separate 75-gene analysis in paired preparation A found a `2.43×` increase with cytokines alone (Methods 2). That comparison measured gaps across ribosomal genes, separate from the six insulin sites."
        ]
      },
      {
        "title": "Single-nucleus islet `BFA` pair (`GSE237448`, `SRR25288244` `545.7M` vs `SRR25288246` `641.4M` spots):",
        "text": "`XBP1s` `43.77%` (`576/1,316`) → `60.40%` (`482/798`); `6INS` `39 / 86,822,238` (`0.449`/M) → `68 / 94,585,778` (`0.719`/M, `1.60×`); end-391 `18 → 50` (`[298,391)` `9 → 39`), 4 unambiguous `21 → 18` (`0.79×`; `[298,348)` `0→2`, `[298,382)` `18→6`, `[332,348)` `2→4`, `[332,382)` `1→6`).",
        "items": [
          "The four unambiguous sites gave 19 control vs 9 stressed matches with the Q20 quality filter (rate ratio `0.44`, OI-RES-003 annex, `nuclear_groups.tsv`, `nuclear_sites.tsv` and `nuclear_comparisons.tsv`). Counts refer to site matches within sequencing spots, without collapsing molecular identifiers. A spot can contribute to more than one site. The pair included multiple cell types from one donor."
        ]
      }
    ]
  },
  {
    "step": 2,
    "name": "RNA rejoining",
    "status": "Timing unresolved",
    "question": "Did cut RNA ends rejoin inside living cells — including insulin RNA in beta cells?",
    "summary": "Direct RNA sequencing in lung cells makes an error confined to DNA copying unlikely. Similar gaps also appear in broken-cell extracts. The reviewed islet studies used DNA copies. Each had one donor sample with a clear insulin signal. We cannot establish whether the donors overlapped or whether the joins formed inside living cells.",
    "basis": "Direct lung RNA · islet RNA copies",
    "gap": "Were the insulin gaps already present inside living beta cells, or did they form while the samples were handled?",
    "reuse": "The analyses of PRJNA1269731 reuse the same lung libraries. Other lung studies used separate samples. Separate laboratories studied B3 and B4. Donor overlap between the studies is unknown. Two B4 archives share reads in the windows checked. Multiple counts, time points and sensitivity checks on a sample do not add donors. The within-preparation bounds, individual sites and specificity comparisons reuse droplets. Sharing comparisons reuse donors. Direct RNA and extract overlaps are site comparisons across systems. The linked lung-cell position test also appears in Step 4.",
    "review": "One donor sample per study showed the clearest increase. Neither the extracts nor the copied islet RNA establish when the joins formed.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "RNA read directly",
          "text": "After excluding 85 sites also seen in broken-cell extracts, activated wild-type lung cells had 12.22 times the control gap rate in RNA with a poly(A) tail. A second method also found an increase in the same study, without that exclusion.",
          "full": "**Direct RNA in lung cells after excluding the 85 known lysate matches.** In `PRJNA1269731` (Oxford Nanopore sequencing of the RNA strand itself, ruling out a copying error confined to the unsequenced cDNA strand), removing all `85` sites matched in the OpenIslet comparison with `GSE324550` cell-free HEK293 lysates (across `706` active sites in 16 libraries; `84/651` in the discovery panel) still leaves `12.22×` normalized `UU/UA` elevation in wild-type `poly(A)+` (`284` vs `24` raw; `87.84` vs `7.19`/M `intact40` reads), `23.50×` in `XRN1-KO` `poly(A)+` (`219` vs `18` raw), and `10.33×` in `XRN1-KO` polysomes (`24` vs `6` raw). A different 48-base detector on the same whole direct-RNA libraries, without excluding the 85 sites, recovered `14.96×` per read (`30.95×` per ordinary exact window; `534` vs `33` same-transcript observations). In WT `poly(A)+` the weighted shares of sites with both expected ends were `6.92%` vs `0.97%` after matching by transcript and gap-length band. Exact-length matching with unambiguous gene assignment left only one such site, in a control. See the 23 December audit tables `window_rates.tsv` and `composition.tsv`.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §4",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Karasik et al., *RNA* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/41748288/"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "GSE324550",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE324550"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Gaps outside living cells",
          "text": "Pond reported gaps with the expected end letters in broken-cell extracts. In its own check across 81 genes, OpenIslet found about 12.7 times the gap rate with active RNase L as with an inactive control after cells were broken open. Some positions matched those in lung RNA. Purified RNA with MDA5 and RNase A also gave gaps, with a different end pattern. These observations cannot date the lung joins.",
          "full": "**Gaps outside living cells.** Pond reported a `UU/UA` excess in cell-free lysates (`PRJNA1435780`, §3). Across 81 genes in broken-cell extracts, OpenIslet found `120.29` and `120.98` distinct fragments with matching ends per million intact pairs for the active fragment and full-length RNase L respectively, versus `9.47` for the inactive control (about `12.7×`, unpublished `gse324550_all14_summary.tsv`, Methods 2). OpenIslet’s separate positional check found that six 4-hour post-lysis HEK293 extracts (`GSE324550` Part 1, `173.5M` pairs) match **`46/592`** `P37` lung footprint sites and **`84/651`** direct-RNA discovery sites (`47/592` adding eight intact Part 2 HEK libraries; `0` ordinary `INS` depth in HEK). In a separate comparison, purified RNA with MDA5 and RNase A (`SRP564862`, `SRR32392309` vs `SRR32392308` — **zero cells and zero human RNA ligase**) raised distinct pyrimidine-cut `uCT` deletions **`36.5×` per million intact cytosolic pairs** (`197.7` vs `5.4`/M; `129` vs `4` distinct `uCT`, raw `CT` `336` vs `7`, `0` `uAA`). The purified-RNA result concerns a different motif. Joining after lysis and reverse-transcriptase template switching remain possible explanations. These comparisons cannot determine the fraction formed in living cells. See `artefact/libraries.tsv` and `track2_all_results.json` in the 23 December audit.",
          "sources": [
            {
              "label": "Pond Critique §3",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Cocquet et al., *Genomics* (2006)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/16457984/"
            },
            {
              "label": "Schulz et al., *Genome Biol* (2021)",
              "href": "https://doi.org/10.1186/s13059-021-02411-1"
            },
            {
              "label": "GSE324550",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE324550"
            },
            {
              "label": "SRP564862",
              "href": "https://www.ncbi.nlm.nih.gov/sra/?term=SRP564862"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "For",
          "heading": "Insulin RNA",
          "text": "In each of two islet studies, the main 24-hour sample had more of all six gaps than its control. We cannot confirm whether donors overlapped. No continuous match appeared in the transcript catalogue. At 48 hours in B3 donor A, the combined rate was 1.93 times the water control rate.",
          "full": "**The six `INS` gaps recur across two enterovirus studies and lack continuous matches in the catalogues checked.** Combining two starts (`298`, `332`) with three ends (`348`, `382`, `391`) gives six `UU/UA`-flanked gaps with **zero** continuous matches across all `670,670` GENCODE v50 transcripts (even allowing one substitution on either strand; `1,417` wider beta-cell/reverse probes also had `0` matches across Ensembl 113, GENCODE v50, GRCh38.p14, and T2T-CHM13v2). The combined rates for the six in CVB3 donor A (`GSE274264`: `4.19×` at 24 h vs 48 h water; `1.93×` in time-matched 48 h; `15.30×` / `7.40×` unmatched high-vs-low viral beta droplets; `92/688` labels seen from read starts `≥10` nt apart) and CVB4 donor C (`GSE247806`: `3.34×`, `144` vs `45` labels; `20.12×` unmatched high-vs-low prevalence) refer to distinct study comparisons. The clearest increases came from one donor sample per study. Whether a donor contributed to both studies is unknown. `OI-RES-001` also reported `4.84×` multi-gene elevation in donor A beta cells. A separate analysis found `12 vs 0` `INS` labels in multiplexed Donors 1–3 (`OI-RES-002` Appendix A1).",
          "sources": [
            {
              "label": "OI-RES-001 Table 2",
              "href": "/research/islet-gaze-conjecture-26#32-threshold-free-whole-treatment-elevation-in-donor-4-study-beta-cells-table-2"
            },
            {
              "label": "OI-RES-002 Appendix A1",
              "href": "/research/islet-gaze-conjecture-26-follow-up#a1--insulin-gaps-in-samples-processed-together"
            },
            {
              "label": "OI-RES-003 §5 · sequence checks",
              "href": "/research/islet-gaze-conjecture-26-evidence#where-the-two-kinds-of-joins-appeared"
            },
            {
              "label": "OI-RES-003 §7",
              "href": "/research/islet-gaze-conjecture-26-evidence#7-the-pattern-in-insulin-copies"
            },
            {
              "label": "OI-RES-003 §8",
              "href": "/research/islet-gaze-conjecture-26-evidence#8-the-same-hour-in-one-donor"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE274264",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            },
            {
              "label": "OI-RES-001 Table 4",
              "href": "/research/islet-gaze-conjecture-26#34-human-preproinsulin-ins-junction-catalog-control-reads--gencode-v50-bounds-table-4"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Gaps in controls",
          "text": "All six gaps also appeared in controls. The clearest increases came from one donor per study. Two other B4 donors did not confirm the increase. In paired preparation B, the held-out insulin gap rate was 0.96 times the control rate. Across 81 other genes it fell to 0.26 times the control rate. Neither group in two-lane preparation A lane 2 had an unambiguous match. In paired preparation A at 48 hours, beta-like samples with less than 15% mitochondrial RNA had just one exposed label versus 33 in the control (0.31–0.32 times the control rate). Two B4 archives shared some reads. In one B3 sample, 14 droplets held most of the gap labels.",
          "full": "**The clearest increases come from one donor sample per study. All six gaps appear in the B4 mock under the later counting rule:** Read-level checks in tested windows proved `GSE335464` `companion series A` exposed and `companion series B` reuse exact reads from `GSE247806` `paired preparation B` exposed and `paired preparation A` (so they cannot be counted as extra independent donors; `companion series A` mock independence remains unresolved). Across `paired preparation B` (`590.2M` total pairs; `510.2M` held-out pairs beyond the two earlier 40M-pair prefixes), held-out novel labels showed no `INS` increase (`5/3.00M` vs `4/2.30M`, `RR = 0.96`; `paired preparation B` also had `1,131×` lower CVB4 in its 40M-spot prefix than `paired preparation A` 48 h and `OAS = 1`, per the 23 December update), and `two-lane preparation A` (`178.1M` lane-2 pairs) gave only `1/149,867` at shift-ambiguous `298→391` vs `0/432,888` (`0 vs 0` unambiguous). All six `INS` sequences already appear in uninfected `paired preparation A` mock (`45` labels vs `144` in 24-hour exposed), and donor A `48 h` equal-depth downsampling showed flat expected beta-positive droplet shares (`2.79% vs 2.77%`), with `83/102` exposed labels concentrated in just `14` droplets. For paired preparation A at 48 h with mitochondrial RNA below 15%, the beta-like subset had `1 vs 33` labels (`0.31–0.32×`, depending on which side supplied the denominator). The wider matched group had `2 vs 33` (about `0.60×`, OI-RES-002 `mt_groups.csv`). In paired preparation B the separate 81-gene comparison of new `RP+HK AA` labels spanning 15–120 bases fell to `0.26×` (`6/26,020,366` vs `9/9,991,639`, 95% CI `0.075–0.805`) and `0.123×` at equal depth (unpublished `islets/contrasts.tsv` and `islets/matched_filtered.tsv`). The earlier B4 count (`128` vs `39`) found five of the six gaps in mock. Counting separate starts in the later analysis gave `144` vs `45` and six of six in mock.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §8",
              "href": "/research/islet-gaze-conjecture-26-evidence#8-the-same-hour-in-one-donor"
            },
            {
              "label": "OI-RES-002 §3",
              "href": "/research/islet-gaze-conjecture-26-follow-up#3-about-35-times-the-rate-after-one-day"
            },
            {
              "label": "OI-RES-002 data · mt_groups.csv",
              "href": "https://doi.org/10.5281/zenodo.25443645"
            },
            {
              "label": "OI-RES-003 §2 · matched droplets",
              "href": "/research/islet-gaze-conjecture-26-evidence#2-two-studies-of-human-islets"
            },
            {
              "label": "OI-RES-003 §7 · conventions",
              "href": "/research/islet-gaze-conjecture-26-evidence#comparing-whole-samples"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            },
            {
              "label": "GSE335464",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE335464"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "For",
          "heading": "Other virus studies",
          "text": "Direct readings from lung and intestinal cell lines also showed more gaps in some comparisons with higher viral levels or later infection.",
          "full": "**Direct RNA comparisons from other laboratories.** Across 26 retained external ONT direct-RNA runs (`88.0M` raw / `30.8M` sense reads), `UU/UA` deletions rose in live `SARS-CoV-2` `CaCo-2` high vs low viral load (`ERP138297`, `n = 1` per arm: `10.38×` at the `≥15` nt CDS-clean threshold, `10` vs `1` observations, `5.45×` at `≥12` nt and `6.23×` at `≥20` nt, plus `9 vs 0` under the separate `strict12` frozen-target rule), `A549-hACE2` live `SARS-CoV-2` (`ERP125915`: `3.86`/100k at `≥12` nt, compared cautiously against `0.00`/100k in `MRC-5` `HCoV-OC43 NS2+`, a different cell line with `0 AA`, `0 AB` and `71 XX` and no matched uninfected `MRC-5` mock), and `A549` live `H1N1` (`GSE308596`: `4.46×` at 9 h vs 3 h at `≥20` nt, `7` vs `2` observations, `3.82×` at `≥12` or `≥15` nt, `XX 1.15×` at `≥20` nt versus `0.953×` at `≥12` and `1.135×` at `≥15` nt), while uninfected `HEK293` (`SRP573807`) stayed `0.00`/100k at `≥15` nt. At `≥12` nt, four `HEK293` hits occurred in the `ADAR1-KO` group (`0.12`/100k). These different contrasts cannot isolate a general effect of infection. For `GSE308596`, a separate search restricted to preselected targets found four unambiguous observations (`mh = 0`) across three intervals at 9 h and none at 3 h. The target seen at 3 h had an ambiguous boundary. An additional check of 20 non-insulin targets in RD cells (`GSE312869`, local Extension 09, `native/REPORT.md`) gave `3`, `2` and `0` hits as the minimum matching length rose from `10` to `12` and `20` bases. The corresponding estimates of intact reads fell from `7,409` to `4,783` and `688`. There was no matched mock sample. Insulin coverage was zero at the 12-base threshold.",
          "sources": [
            {
              "label": "OI-RES-003 §4",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Academic preprint §3.2, Fig. 2B and Table 1 · archive 01",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "ERP138297",
              "href": "https://www.ebi.ac.uk/ena/browser/view/ERP138297"
            },
            {
              "label": "GSE308596",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE308596"
            },
            {
              "label": "SRP573807",
              "href": "https://www.ncbi.nlm.nih.gov/sra/?term=SRP573807"
            },
            {
              "label": "ERP125915",
              "href": "https://www.ebi.ac.uk/ena/browser/view/ERP125915"
            },
            {
              "label": "GSE312869",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE312869"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Different cells and methods",
          "text": "The A549 comparison used 155,366 forward RNA readings from exposed cells and 5,787,391 from cells treated with interferon gamma in a different study, a 37.3-fold difference in coverage. With 12 matching letters on each side, the exposed rate was 7.45 times higher. Requiring 20 letters removed all six exposed candidates and all 27 exposed background gaps. All 30 comparison candidates remained.",
          "full": "**A between-study comparison depends on the counting rule.** `ERP125915` (A549-hACE2, SARS-CoV-2) vs `PRJNA1424588` (external A549, IFN-γ) gave `6 vs 30` observations at `≥12` matching bases per side (rate ratio `7.45×`) and `0 vs 30` at `≥20` bases. The denominators were `155,366` vs `5,787,391` reads aligned in the sense direction (37.3-fold difference). Under the same coding-region checks, background `XX` counts fell from `27` to `0` and from `4,280` to `1,269`, respectively (Rev 2.6 archive `01_drs_6study_summary.json`, `cds_clean`). See E2.76a–b for the separate HEK-AT comparison and claim 2.14 for direct RNA coverage in unexposed beta cells.",
          "sources": [
            {
              "label": "OI-RES-003 §4",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Academic preprint §3.2 and Table 1",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "ERP125915",
              "href": "https://www.ebi.ac.uk/ena/browser/view/ERP125915"
            },
            {
              "label": "PRJNA1424588",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1424588"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "For",
          "heading": "Gaps found together",
          "text": "Insulin gaps and ribosomal gaps appeared together more often than expected in the same beta-cell droplets. The B3 result was less clear in a separate comparison matching the counts (sign test p = 0.0522). Twenty positions outside insulin also appeared in lung RNA, 15 with a single supporting lung read. Only seven of the 20 occurred solely in virus-exposed islets. In the EndoC-βH1 beta-cell line, gaps in secretory granule genes increased after a virus mimic and after live B4 exposure. The mimic study counted gaps with the expected letters at both ends. In the live B4 study, 19 of 20 gaps had those letters at only one end.",
          "full": "**Gaps seen together and positions shared across tissues.** In droplets with an insulin gap, ribosomal `UU/UA` gaps appeared in `79/184` with CVB3 (`24.1` expected after matching depth and mitochondrial RNA, `52.6` with fuller matching) and `17/48` with CVB4 (`2.5` and `9.7` expected). A separate count-matched sign test gave `19 vs 8` discordant pairs among `101` B3 pairs (`p = 0.0522`) and `7 vs 0` among `20` B4 pairs (`p = 0.0156`). The exploratory B3 + B4 pool gave `26 vs 8` among `121` pairs (`p = 0.00294`). Of `20` non-`INS` positions shared with lung direct RNA, `19` were seen in exposed islets. Of those `19`, `12` also appeared in comparison arms (`7` in mock, `5` only in cytokine-treated comparators). A further `RPS3` position appeared only in cytokine-treated islets, giving `13/20` in any comparator. There was only one supporting lung read at `15/20` positions. See `06_paired.csv` and `06_shared_positions.csv` in OI-RES-002. In `EndoC-βH1` beta cells, `poly(I:C)` active-ribosome profiling (`SRP646980`, `4v4`) showed `21.45×` `RP+HK` `delAA` and, across 13 secretory-granule genes (`CPE`, `PCSK1`, `PTPRN`/`IA-2`, `SCG2`, `SLC30A8`/`ZnT8` contributing all `18` strict `mh = 0` rows), `18.92×` as the ratio of equal-weight library means after collapsing repeated layouts (`14` vs `1`; `24.52×` raw `18` vs `1`) alongside `14.92×` using fixed gene shares from pooled intact pairs — with two `mh = 1` observations at `INS 298→391` outside those 18 rows (both mates in PIC1, one mate in PIC2) — while live CVB4 (`GSE278756`, `6v3`) gave `20 vs 0` granule `AA+AB` (`6/6 vs 0/3`, `1 AA + 19 AB`). The single `AA` had one mismatch, leaving no `AA` with zero shared bases and zero mismatches (`03_gse278756_islet_20hits.tsv`).",
          "sources": [
            {
              "label": "OI-RES-002 §§6–7 · overlap",
              "href": "/research/islet-gaze-conjecture-26-follow-up#6-two-patterns-in-the-same-droplets"
            },
            {
              "label": "OI-RES-002 §17 · matched pairs",
              "href": "/research/islet-gaze-conjecture-26-follow-up#how-much-did-the-overlap-depend-on-matching"
            },
            {
              "label": "OI-RES-002 §8 · shared positions",
              "href": "/research/islet-gaze-conjecture-26-follow-up#8-twenty-places-where-the-gaps-line-up"
            },
            {
              "label": "OI-RES-002 Appendix A2",
              "href": "/research/islet-gaze-conjecture-26-follow-up#a2--matching-positions-between-islets-and-lung-cells"
            },
            {
              "label": "Academic preprint §3.5 and Table 4 · archive 02, 03 and 17",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 §9",
              "href": "/research/islet-gaze-conjecture-26-evidence#9-beyond-the-six-gaps"
            },
            {
              "label": "SRP646980",
              "href": "https://www.ncbi.nlm.nih.gov/sra/?term=SRP646980"
            },
            {
              "label": "GSE278756",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE278756"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Limits of the wider pattern",
          "text": "The matched analysis left out 54 of 79 B3 droplets with both patterns. In a separate beta-cell line study, a single gene supplied half the granule observations.",
          "full": "**Limits of the islet and cell-line evidence.** Matching by the count of other ribosomal gaps left `54/79` B3 droplets with both patterns without a close match. In `EndoC-βH1` `SRP646980`, only four pairs were available. The paired two-sided sign test could reach no smaller `p` than `0.125`. `CPE` supplied `9/18` raw granule calls and `8/14` collapsed patterns. Omitting `CPE` left `6 vs 1` patterns, with ratios `5.76×` using fixed gene shares and `8.06×` using the original shares. These results cannot identify the source of the insulin gaps. See claim 2.10 and the Step 2 methods for the separate B3 insulin comparison.",
          "sources": [
            {
              "label": "OI-RES-002 §17 · matched pairs",
              "href": "/research/islet-gaze-conjecture-26-follow-up#how-much-did-the-overlap-depend-on-matching"
            },
            {
              "label": "OI-RES-003 §9 · sensitivity checks",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "Academic preprint §3.5 and Table 4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "SRP646980",
              "href": "https://www.ncbi.nlm.nih.gov/sra/?term=SRP646980"
            }
          ]
        }
      },
      {
        "point": 5,
        "left": {
          "position": "For",
          "heading": "How RNA folds",
          "text": "In a model of insulin RNA at 53 °C, no single fold consistently brought all six pairs of ends together. Predictions for some contacts fell as temperature rose. The model setting does not establish the temperature used for each sample.",
          "full": "**No single predicted fold at `53 °C` explains all six insulin gaps.** Equilibrium `ViennaRNA` folding of full-length `INS` shows `298→348` stays `<0.006%` cross-flank contact at both `37 °C` and `53 °C` across `CA`, `TA`, and `CC`, while `332→348` on reference `CA` (`95.11% → 77.53%`) and `298→391` on `TA` (`72.90% → 29.90%`) show lower predicted contact at `53 °C`. At `298→391` and `53 °C`, changing `CA` to `TA` raises predicted contact from `0.62%` to `29.90%`. See the 23 December audit, `structure/ins.tsv`, for all six sites.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "One gap stands out",
          "text": "An independent community contributor flagged a sequence imbalance at gap 332→391. Some models predict closer contact there, which could mislead the copying enzyme. The prediction changed with the length of RNA modelled.",
          "full": "**Allele imbalance and predicted folding at `332→391` and `332→348`.** An independent community contributor flagged an allele skew at `rs3842752` (offset `400` on `INS` mRNA) in the mixed sample from B3 donor D (`SRR30167886`), where `332→391` carried `81.2%` `TA` (`56 TA` vs `13 CC`, vs `49.64%` `TA` uninterrupted and `52.3%` at `298→391`; tighter single-observation check `19/28` vs `33/60`). In full-length equilibrium models (`53 °C` RT sensitivity parameter), `332→391` predicted contact rises `5.5×` on `TA` (`4.29%` at `37 °C` → `23.66%` at `53 °C`; `42.13%` on `TC` vs `8.70%` on `CC`, though the `53 °C` `TA`-vs-`CC` contrast reverses in 40/80-nt windows: `49.3% vs 50.6%` and `27.0% vs 44.3%`), and `332→348` on reference `CA` stays tightly paired at both temperatures (`95.1%`/`77.5%`). These model predictions cannot exclude a copying artefact. See `structure/marker_sensitivity.tsv` in the 23 December audit. The separate mitochondrial and intergene checks are described in the Step 2 methods.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §8 (two letters)",
              "href": "/research/islet-gaze-conjecture-26-evidence#two-letters-that-helped-us-tell-the-gaps-apart"
            }
          ]
        }
      },
      {
        "point": 6,
        "left": {
          "position": "For",
          "heading": "A possible repair enzyme",
          "text": "Stem-cell-derived beta-like cells contained RNA for RTCB. The enzyme can join ends with the chemistry left by RNase L. These measurements do not tell us how much active enzyme the cells contained.",
          "full": "**Compatible end chemistry and RTCB RNA expression.** RNase L’s `2',3'-cP` and `5'-OH` products have the end chemistry joined by `RTCB` (`HSPC117`), a ligase involved in `IRE1α–XBP1` splicing. In `GSE318038`, `RTCB` RNA measured `77.5–116.3` counts per million in a strict subset of `27,999` beta-like cells out of `123,050` cells across 32 10x Flex matrices from one stem-cell background (`CH1-064`, at least 500 unique molecular identifiers per retained cell). This does not establish active protein or insulin RNA repair in primary human beta cells.",
          "sources": [
            {
              "label": "Popow et al., *Science* (2011)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/21311021/"
            },
            {
              "label": "Lu et al., *Mol Cell* (2014)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/25087875/"
            },
            {
              "label": "Dremel et al., *EMBO J* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/40033018/"
            },
            {
              "label": "Academic preprint §§1 and 3.5 · archive 14_gse318038_ifih1_scislet_beta_strict.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "GSE318038",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE318038"
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Which enzyme acts",
          "text": "The study that reduced RTCB used cells outside the pancreas and had one sample per group. Reducing a second enzyme also changed the antiviral response. We still cannot tell which enzyme, if any, rejoined the insulin RNA.",
          "full": "**The joining enzyme remains unknown.** The `PRJNA1199468` knockdown pilot in non-beta cells after `KSHV` reactivation (`n = 1`/arm) showed `-70.2%` `circAA` under `siRTCB` but `siRLIG1` was confounded by a `6.81×` raw (`6.59×` per-intact) drop in `OAS1` (`109 → 16`), leaving whether `RTCB`, `RLIG1`, or non-enzymatic/lysate joining acts completely open. The `siRTCB` contrast was `3/556,792` vs `7/386,862`. Other signals also fell (`circXX` by `30.5%`, `delAA` by `37.2%` per intact pair, `28/556,792` vs `31/386,862`).",
          "sources": [
            {
              "label": "Academic preprint §3.4 & §4.4 · archive 08_prjna1199468_kshv_ligase_kd.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "PRJNA1199468",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1199468"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "`PRJNA1269731` Direct RNA (16 libraries: 8 active, 8 comparison; 706 cleared active sites):",
        "text": "",
        "items": [
          "Unexcluded 19,750-gene scan (`OI-RES-003`): `WT` `poly(A)+` `15.19×` (`353 / 3,233,327` vs `24 / 3,339,775`, CI `10.04–24.03`, `XX 1.12×`); `XRN1-KO` `poly(A)+` `28.44×` (`265 / 1,996,137` vs `18 / 3,855,861`, `XX 0.89×`); `13` exact shared sites across `11` genes. Pond §4 addressed a different comparison. Rates per 100,000 mapped reads were similar in the activated XRN1 knockout and wild type (`23.6` vs `24.4`). The ratios above compare activation with control within each background. Pond reported nearly even frame offsets in activated wild type (`32.3%` in frame, `33.2%` at +1 and `34.5%` at +2) and the knockout (`33.6%`, `34.7%`, `31.7%`). In the separate 23 December audit, `21/85` extract-matched sites and `181/621` remaining sites were in frame (`overnight_track3b_corrected_out.txt`).",
          "**After removing all `85` `GSE324550` HEK lysate matches:** `WT` `poly(A)+` **`12.22×`** normalized (`87.84` vs `7.19`/M `intact40`; raw `284 / 3,233,327` vs `24 / 3,339,775`, raw `11.83×`); `XRN1-KO` `poly(A)+` **`23.50×`** normalized (`109.71` vs `4.67`/M; raw `219 / 1,996,137` vs `18 / 3,855,861`, raw `12.17×`); `XRN1-KO` polysomes **`10.33×`** normalized (`70.78` vs `6.85`/M; raw `24 / 339,094` vs `6 / 876,091`, raw `4.00×`). The 23 December audit gives the intact-read counts in `polysome/library.tsv`. The separate, unexcluded comparison of ribosome fractions found three polysome detections across seven recurrent nuclear sites against 2.36 expected (upper-tail `p = 0.439`, `polysome/fraction_choice.tsv`, seen, intact40, gene). All seven also occurred in extracts. This checks the choice of fraction, without a total RNA comparator. Two further XRN1 knockout comparisons each used two libraries per arm. Total RNA changed from `97 vs 19` (`10.88×`) to `79 vs 18` (`65.70 vs 7.03` per million, `9.35×`) after exclusion. The single-ribosome fraction changed from `39 vs 5` (`5.64×`) to `35 vs 5` (`5.06×`). See `overnight_track3b_corrected_out.txt`.",
          "Separate 48-base detector on the same data without the 85-site exclusion (`32.4M` direct RNA reads including ribosome fractions). The whole libraries contributed `13,640,446` activated and `12,611,338` comparison reads. Same-transcript observations were `534` vs `33` (`14.96×` per read, `30.95×` per detectable window) and intergene observations were `118` vs `44` (`2.48×` per read). The WT `poly(A)+` weighted share after matching transcript and gap-length band was `6.92%` vs `0.97%` (`4.26%` vs `1.27%` with unambiguous gene assignment). Exact length matching under the stricter rule left only one motif site, in the control. See the 23 December audit, `window_rates.tsv` and `composition.tsv`.",
          "In the separate 48-base mitochondrial check, `6/534` activated whole native same-transcript observations came from mitochondrial RNA. In the A549 and full-length HEK lysate samples screened as short file segments (`A_active` and `H_full`), the mitochondrial forward count was zero in both. Intergene `AA` observations occurred in both samples (`4` and `2`, respectively). This comparison cannot distinguish joining in living cells from a copying or handling artefact. See `lysate/split_summary.tsv` in the 23 December audit. The `H_fragC` segment had `15` intergene `AA` observations. A different search (`track2_all_results.json`) found one mitochondrial `AA` observation in `SRR37574309` and `10`, `15` and `3` intergene `AA` observations in `SRR37574309`, `SRR37574306` and `SRR37574305`, respectively. The searches overlap and use different counting rules."
        ]
      },
      {
        "title": "Cell-free and mixed-species controls",
        "text": "The 23 December audit covered 1.93 billion reads and pairs across all analyses. The controls below are subsets.",
        "items": [
          "`GSE324550` Part 1 (6 post-lysis HEK293 libs, `173,481,966` pairs): `46/592` `P37`, `84/651` DRS1 discovery; strict `mh = 0` fragment-deduplicated 81-gene `RP+HK` `AA` rates per million intact pairs: pooled active arms `120.29`/M (`410–741`, `550 / 4,572,461`) and `120.98`/M (`WT`, `671 / 5,546,477`) vs `9.47`/M pooled dead `1–409` (`52 / 5,493,758`), with individual runs spanning `107.45–132.57`/M across the 4 active runs vs `8.16` and `10.83`/M across the 2 dead runs (`0` ordinary `INS` flanks at all 6 sites). Part 2 (8 intact HEK libs, `202,717,814` pairs): `2` `P37` sites (`1` new sense → `47` total), `0` aligned immediate stops, DRS1 stays `84/651`. See `gse324550_all14_summary.tsv` (first six runs), `artefact/libraries.tsv`, `lysate/exact.tsv` and `lysate/whole_summary.tsv` in the 23 December audit.",
          "`SRP564862` (`GSE289969`, `SRR32392309` vs `SRR32392308`, `30,039,548` pairs, purified RNA + MDA5 + RNase A): `129` vs `4` distinct `uCT` (`32.3×` raw distinct; separately stored raw `CT` `336` vs `7`) across `652,487` vs `737,513` intact cytosolic pairs = `197.7` vs `5.4`/M (**`36.5×`**; `0` `uAA`). See `track2_all_results.json` in the 23 December audit. In Pond’s analysis, the proportion bounded by U or C rose from `8.5%` to `33.7%` in HCT116 and from `10.2%` to `40.1%` in HT29 (Pond §3). This control addresses cut-specific gaps in general. It did not reproduce the insulin pattern.",
          "`GSE114238` (`PRJNA470651`, `306,795,916` pairs, human B-cell × mouse ESC heterokaryons): unfused human B-cells (`SRR7138632`) already had `OAS1 = 2,769`, `IFNB1 = 383`, `1,548 / 3,332,316` (`464.5`/M) `uAA`, and `71` human–human `trans AA` (`69` cyto–cyto); mixed libraries (`199.3M` pairs) had `24/831` strict unambiguous human–mouse `UU/UA` vs `5.33` local-shift expected (descriptive one-sided local-shift upper tail `1.28 × 10⁻⁹`; held-out spots from the same 3 libraries: `15/571` vs `3.55`, descriptive upper tail `3.31 × 10⁻⁶`; closer sequence matching including bases after both cuts gave `15` vs `13.00`, tail `0.0625` in held-out, and `24` vs `19.58`, tail `0.0013` overall). These are descriptive comparisons within the same libraries. In `SRR7138637` alone, one of 141 qualified against 0.76 expected under the local shift (upper tail `0.537`). See `fusion/exact_local.tsv`, `fusion/all/exact_boundary_controls.tsv` and `fusion/holdout/exact_boundary_controls.tsv` (forward, `by_run_both_sides`) and `track2_all_results.json` in the 23 December audit. Among alternative patterns, reverse `TC/TT` gave `15` versus `7.99` expected and reverse `TA/TT` gave `2` versus `4.42` (48 comparisons, unadjusted). Median four-hour to PEG ratios for human RNA starts were `0.73` for RNASEL, `0.36/0.22/0.30` for OAS1/2/3, `0.05` for IFIT1 and `0.28` for ISG15. These counts cannot establish enzyme activity. The broad mixed-species screen gave `2,868`, `4,116` and `3,717` calls in the mixed libraries and `469`, `402` and `417` in controls. Pond reported `8,675` mixed calls with different coverage of controls. Run matching is provisional and the original calls were unavailable (local audit, `fusion/README.md`)."
        ]
      },
      {
        "title": "Primary human islet & beta-cell line `INS` / granule counts:",
        "text": "",
        "items": [
          "`GSE274264` donor A (`91`-nt common window, `640.0M` 24 h, `422.1M` 48 h, `666.8M` 48 h water): 24 h `409 / 131,487,748` vs `104 / 140,247,577` (`4.19×`, CI `3.37–5.25`, cross-time); 48 h `160 / 111,811,220` vs `104 / 140,247,577` (`1.93×`, CI `1.50–2.49`, time-matched; 4 unambiguous `2.47×`). `OI-RES-001` multi-gene donor A study beta `18/771,778` vs `4/829,355` (`4.84×`, `p = 0.00127`); `OI-RES-002` B3 Donors 1–3 multiplexed `12 vs 0` (`p = 0.25` sign test across donors). At 48 hours, `298→382` rose by labelled starts (`1.16×`) but fell by fragments (`0.83×`) and read pairs (`0.92×`). For `332→391` the ratios were `1.02×` by starts and `1.10×` by fragments (Reader annex, `results/library_sites.tsv`). In B3 Donors 1–3 the six-gap count was `12/193,562` vs `0/318,523` with water (`10`, `2`, `0` exposed labels by donor, descriptive pooled `p = 8.50 × 10⁻⁶`, donor margins fixed `p = 9.14 × 10⁻⁵`). The repeat control gave `9 vs 15` (`0.99×`). Compared with the mimic (`4/263,770`), the six-gap ratio was `4.09×` (`p = 0.0084`, OI-RES-002 `06_donor_checks.csv`).",
          "`GSE247806` donor C (`paired preparation A`, 24 h vs untimed mock): `144 / 7,714,527` vs `45 / 8,043,343` (`3.34×`, CI `2.37–4.77`; `OI-RES-002` distinct UMI numerator `128 vs 39`, `3.41–3.73×`, `<15%` mito `2.86–3.10×`, 48 h `<15%` mito `~0.60×` [`n = 2`]). With the same mock (`39` labels), cytokines gave `25` (`0.39–0.42×`) and 48 h B4 gave `77` (`11.15–11.30×`). Restricting to beta cells below 15% mitochondrial RNA left `1 vs 33` at 48 h (`0.31–0.32×`, OI-RES-002 `ins_libraries.csv` and `mt_groups.csv`). One barcode accounted for `21/39` mock labels. Removing the largest contributor and its readable RNA from each arm gave `6.82–7.45×` at 24 h and `22.31–22.61×` at 48 h (local Extension 03, `full/REPORT.md`).",
          "`GSE247806` `paired preparation B` (`590,193,831` total pairs; `510,193,831` held-out pairs excluding first `40M`/arm): `INS six` `5 / 3,000,698` vs `4 / 2,295,678` (`RR = 0.96`, CI `0.21–4.82`; equal depth excluding previously seen tags `3 / 1,922,828` vs `4 / 2,295,678`, `RR = 0.90`, or `0.91` including repeated tags at equal depth. Full libraries `7 / 3,662,409` vs `4 / 3,053,920`, `RR = 1.46`). `GSE335464` read-identity overlaps in tested windows: `companion series A` exposed = `paired preparation B` exposed (`3,866` exact `INS` reads; mock independence unresolved); `companion series B` mock/exposed = `paired preparation A` mock/24 h (`4,581` & `4,597` exact `INS` reads). `two-lane preparation A` lane 1: `0` vs `0` (`85.95M` vs `88.86M` pairs); lane 2 (`178.1M` pairs): `1 / 149,867` (`298→391`) vs `0 / 432,888` (`0` vs `0` unambiguous). See the 23 December audit, `islets/contrasts.tsv`, `islets/matched_filtered.tsv`, `islets/identity_crosschecks.tsv` and `islets/overlap.tsv`. These checks establish overlap in the tested windows. Other comparisons remain unresolved. Donor overlap across the B3 and B4 studies remains unknown. In lane 1 the zeros refer to the six insulin gaps. Each arm had one strict `AA` gap elsewhere in insulin (`islets/archive_hpap_lane1.tsv`). In the separate 81-gene panel (15–120 bases), the rate for new `RP+HK AA` labels fell for paired preparation B (`6/26,020,366` vs `9/9,991,639`, `0.26×`, CI `0.075–0.805`, equal-depth `0.123×`, CI `0.013–0.596`). two-lane preparation A lane 2 gave `9/6,445,969` vs `7/6,711,619` (`1.34×`, CI `0.44–4.23`).",
          "`SRP646980` (`EndoC-βH1` `AHARIBO` `4v4`, `525.7M` pairs, Mentxaka-Salgado et al. 2026, PMID `43164974`): `RP+HK delAA` `141` vs `9` (`21.45×`); 13-gene granule strict `mh = 0` forward `AA` `18` raw / `14` collapsed layouts vs `1` (`24.52×` raw equal-weight mean; `18.92×` equal-weight library means after layout collapse; `17.87×` pooled; `14.92×` after fixing gene weights to pooled intact-pair shares; `CPE` `9/18`, omitting `CPE` `6:1` = `5.76×` with fixed shares, `8.06×` with original shares; paired `p = 0.125`, unpaired `2/70 = 0.0286`; two `mh = 1` observations at `INS 298→391` outside the strict 18-row endpoint). `GSE278756` (live `CVB4` `6v3`, Lalani et al. 2024, PMID `39697323`): granule `AA+AB` `20` (`1 AA + 19 AB`) vs `0` (`6/6 vs 0/3`). The excluded insulin observations were in PIC1 (both mates) and PIC2 (one mate). Pooling intact pairs gave `18/2,923,744` vs `1/3,731,927` (`22.98×`) before layout collapse and `14/2,923,744` vs `1/3,731,927` (`17.87×`) afterwards. A broader `AA+AB` comparison gave `43 vs 3` (`19.62×` with fixed gene weights, `19.31×` for equal-weight library means, `18.30×` pooling intact pairs). Omitting `CPE` left `23 vs 2` (`14.10×` with fixed weights), with every exposed rate above every control rate. Under the stricter `AA` rule only three of four pairs stayed higher without `CPE`. Background `XX` gave `111 vs 140` (`1.03×` with fixed weights, Rev 2.6 archive, `17_srp646980_sensitivity.tsv` and `17_srp646980_run_gene.tsv`). Both studies use the same cell line.",
          "B3 donor A beta droplets (OI-RES-003 §§7–8, Rev 2.6 §3.5, Table 4 and annex `results/joint_bounds.tsv`). Unmatched high vs low viral-signal shares for the six `INS` gaps were `43/233` vs `12/995` (`15.30×` at 24 h) and `20/194` vs `10/718` (`7.40×` at 48 h). Other insulin gaps appeared in `41/43` and `19/20` of the high-signal positives. Matching on other gap classes left `+2 to +7` extra positives in `151` pairs at 24 h and `0 to +4` in `143` pairs at 48 h. Excluding droplets with at least 500 viral tags gave `−3 to +2` in `91` pairs and `−1 to +3` in `89` pairs. Matching on host RNA alone and contrasting the six with mixed-end gaps gave `−10 to +9` in `205` pairs at 24 h and `−6 to +9` in `174` pairs at 48 h. The ranges cover the outcomes of different possible matches. For the six gaps alone, matching on host RNA gave `+26 to +38` in `205` pairs at 24 h and `+6 to +18` in `174` pairs at 48 h. Matching on other gaps as well left only `9/43` and `4/20` high-signal positives in comparable groups. A wider 24 h analysis found positive differences under all nine matching rules, including `+7 to +19` in `218` pairs when matching by region (`results/matching.tsv`). High versus low rates per readable start were `42.19×` in B3 and `16.25×` in B4. B3 middle versus low gave `2/283` vs `16/1,456` positive droplets and `1.36` vs `2.51` per million starts. Only three of six B4 rates rose from middle to high (`results/islets.tsv`, `results/droplets.tsv`). These checks reuse samples.",
          "OI-RES-001 Tables 2–3. Across a 287-gene panel in donor A beta cells, the time-matched 48 h B3 vs 48 h water comparison gave `13/939,028` vs `4/829,355` (`2.87×`, nominal one-sided `p = 0.0433`). The separate 24 h B3 vs 48 h virus mimic comparison gave `18/771,778` vs `2/576,905` (`6.73×`, `p = 0.00173`). Equal 220 MiB portions gave `6.76×` vs water (`p = 0.00400`) and `4.70×` vs mimic (`p = 0.0226`). Across the four donors, non-target coding gaps also increased with viral signal (`3.44×` overall, `6.79×` in Donors 1–3, `17.35×` in donor B). For 24 h B3 against water, requiring unambiguous ends gave `7 vs 1` (`7.52×`, `p = 0.0280`). Insulin alone gave `6 vs 1` (`6.45×`, `p = 0.0515`). Across Donors 1–3, all target gaps gave `5/105,919` vs `1/196,320` (`9.27×`, `p = 0.0225`), falling to `2 vs 1` with unambiguous ends (`3.71×`, `p = 0.282`). These are nominal one-sided tests (OI-RES-001 `v3/reconcile_v3_stats.json`).",
          "donor A `INS` in OI-RES-002, §10 and Appendix A1. The first 75 million read pairs after 24 h of B3 exposure (`SRR30167874`, reused in the comparison with water) gave `208/9,340,439` against `3/2,746,778` in the first 25 million read pairs after 48 h with poly(I:C) (`20.39×`). See `06_donor_checks.csv` and `06_libraries.csv` in OI-RES-002 and `results/timing.tsv` (A vs Aother) in the OI-RES-003 annex. The same timing mismatch applies to the 24 h multi-gene comparison with the mimic.",
          "Direct RNA in `GSE167223` came from six unexposed EndoC-βH1 libraries. OI-RES-003 §4 found zero exact matches to nine insulin joins in `24,478` comparable reads. OI-RES-002 §10 found zero matches to six gaps in `30,713` usable reads, with `284/2,400` recovered in a separate simulated 93-base check. The two screens use the same libraries. None of the reviewed studies directly read native insulin RNA from virus-exposed human beta cells. An exploratory search restricted to selected targets initially favoured `298→391` in `76` reads. When all gaps of `4–300` bases were allowed, none still favoured it. Of those, `65` favoured `246→371`, consistent with annotated transcript `ENST00000421783.1` (local Extension 09, `native/REPORT.md`)."
        ]
      },
      {
        "title": "Predicted folding of insulin RNA",
        "text": "`ViennaRNA 2.7.0` equilibrium model of `ENST00000381330.5`. Each percentage is the predicted chance of at least one pair between the ten retained bases on each side of a gap. Letters refer to offsets 400 and 413. Temperatures are model settings, `37 °C` → `53 °C`. See the 23 December audit, `structure/ins.tsv` (`outer10_anyP`) and `structure/marker_sensitivity.tsv`.",
        "items": [
          "`298→348` remained below `0.006%` across `CA`, `TA` and `CC`. For `298→382`, `CA` and `CC` gave `0.007% → 0.059%` and `TA` gave `0.30% → 1.24%`.",
          "`298→391` gave `0.97% → 0.62%` on `CA`, `72.90% → 29.90%` on `TA` and `0.04% → 0.11%` on `CC`.",
          "`332→348` gave `95.11% → 77.53%` on `CA`, `79.86% → 48.88%` on `TA` and `97.55% → 83.88%` on `CC`. For `332→382` these were `0.08% → 0.82%`, `2.26% → 12.63%` and `0.27% → 4.04%` respectively.",
          "`332→391` gave `0.27% → 1.91%` on `CA`, `4.29% → 23.66%` on `TA` (`5.5×`), and `0.61% → 8.70%` on `CC`. At `53 °C` alone `TC` gave `42.13%`. Shorter flanking windows reversed the `TA` vs `CC` contrast at `53 °C` (40 bases, `49.3%` vs `50.6%`. 80 bases, `27.0%` vs `44.3%`). At `53 °C` the full-length contrast between `TA` and `CC` was larger at `298→391` (`29.90%` vs `0.11%`) than at `332→391`. The former showed little marker imbalance (`52.3% TA`, `p = 0.599` against background). The model alone cannot explain the imbalance.",
          "The mixed sample from B3 donor D (`SRR30167886`) showed `56/69 TA` at `332→391` (two-sided Fisher `p = 8.72 × 10⁻⁸` against uninterrupted RNA and `5.80 × 10⁻⁵` against `298→391`). With unshared tags, the odds ratios against `298→391` were `3.99` at 12 bases (`p = 5.46 × 10⁻⁵`) and `4.16` at 20 (`p = 2.77 × 10⁻⁵`). Both versions had fewer short than long gaps (`56 vs 67 TA`, `13 vs 62 CC`). The one-observation, pilot-excluded, exact and one-observation-after-pilot checks gave `p = 0.0050`, `0.0000533`, `0.0030` and `0.0185`. Applying all three restrictions left `19/28 vs 33/60` (`p = 0.352`). These are technical comparisons within one sample (Reader annex, `results/marker_fractions.tsv`, `marker_conditioning.tsv` and `marker_guards.tsv`)."
        ]
      },
      {
        "title": "Evolutionary comparison",
        "text": "Pond’s §2 and Figure 1 report 52 selected lineages among 882 assemblies. Figure 1 lists 792 intact, 55 absent and 20 truncated `RNASEL` genes. Those three counts sum to 867 and leave 15 assemblies unaccounted for if the categories are disjoint.",
        "items": [
          "Pond reported no divergent sites for `RTCB` (0/505) or `ARCHEASE` (0/167) under Contrast-FEL at q < 0.20. For `RTCB`, WALRUS gave p = 1.0 and BUSTED p = 0.401. For `ARCHEASE`, BUSTED gave p = 0.315. The separate RELAX estimates appear in E6.4b.",
          "OpenIslet’s 22 December comparison (`evolution/README.md`, `evolution/assembly_quality.tsv` and `evolution/clusters.tsv`) found 743 taxonomy IDs among 882 assembly labels. Fifty lacked an `RNASEL` alignment label. Those 50 clustered in 39 subtrees, and six taxonomy IDs had both present and missing labels. A missing alignment label does not establish gene loss. Among assemblies with quality data, the median number of missing ancestral genes was 421.5 in 50 with missing labels versus 169 in 831 with labels. Scaffold and contig length comparisons pointed in different directions. These data cannot determine whether an individual gene was lost.",
          "The 50 missing labels cannot be equated with Pond’s 52 selected lineages. OpenIslet could not recover the precise branch assignments from the public totals and did not refit RELAX. The original alignments and model outputs remain unverified. With only Figure 1 group totals and 882 assembly tips, clustering bounds range from eight to 50 subtrees. They assume irreversible loss, correct status calls and presence outside the assigned 52 tips. The guide tree may differ from a gene tree. The local `evolution/README.md`, lines 21–42 and 58, explains the bounds and why the tests leave incidental joining open (E6.4a)."
        ]
      },
      {
        "title": "Matched droplets and the meaning of the ranges",
        "text": "A and B refer to the B3 and B4 studies respectively. Each contributed one selected exposed preparation. The follow-up analyses are exploratory.",
        "items": [
          "Low was 0–9 recorded viral tags and high at least 100. Eligibility required at least 500 insulin tags and less than 15% mitochondrial material. A used the first 100 million paired records and B the full library.",
          "Match within bins of intact insulin opportunity, other depth and mitochondrial fraction. For each arm with N droplets, Y positives and m retained, the feasible limits are max(0, Y + m − N) and min(Y, m). Retain the smaller arm size without replacement, difference the opposite limits and sum across strata.",
          "The 91-base full-window specificity comparison uses another opportunity set. Finding a gap is not a measurement of when a join formed. See ORIGINS-001 v2 methods and supplement S2–S3."
        ]
      }
    ]
  },
  {
    "step": 3,
    "name": "RNA rings",
    "status": "Unconfirmed",
    "question": "Do the excised middle RNA pieces close into RNA rings?",
    "summary": "The studies detected more reverse-order junctions in RNA copies from activated lung cells and in two comparisons in the EndoC-βH1 beta-cell line. In activated HeLa cells, the signal appeared in the fraction depleted of RNA tails. Straight fragments, repeated segments and copying errors can also produce these observations. The studies leave the physical shape of the original RNA unresolved.",
    "basis": "Indirect evidence · optional step",
    "gap": "Does any reading come from a physically closed ring? The rest of the proposed mechanism does not depend on this.",
    "reuse": "Claims 3.1, 3.4, 3.5 and 3.6 reuse lung-cell samples. Claim 3.2 describes two fractions from one HeLa study. Claims 3.3 and 3.7 share beta-cell data. A read pair counts once even if both ends span the join.",
    "review": "The count depends on cell type and RNA fraction. Reverse order alone cannot establish a closed ring.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Reverse-order joins",
          "text": "In a lung-cell study, researchers found 2,269 reverse-order readings with the expected letters at both ends in nine activated samples and nine such readings in 18 comparison samples. A ring could produce this pattern.",
          "full": "**All 27 lung-cell libraries in `GSE244125`.** All `9/9` RNase L–activated wild-type A549 libraries (`poly(I:C)` and direct `2-5A`) separated completely from all `18/18` resting, `RNASEL`-knockout, `BSA`, and exogenous `RNase A` libraries (`2,269` vs `9` `circAA` calls across `20–300` bases; **`782.5×` per million intact 81-gene panel pairs**, `252.1×` raw, `378.7×` per million scanned pairs; one-sided permutation within platform `p = 1/542,640`), with `0` events under exogenous `RNase A`.",
          "sources": [
            {
              "label": "OI-RES-003 §5",
              "href": "/research/islet-gaze-conjecture-26-evidence#5-a-clue-about-the-missing-piece"
            },
            {
              "label": "Academic preprint §3.4 & Table 3",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Karasik et al., *Cell Rep* (2024)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/38823018/"
            },
            {
              "label": "GSE244125",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244125"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "A straight molecule can fit",
          "text": "A straight molecule with a repeated segment can also fit the spacing of the reads. A follow-up checked spans of 121–300 bases, allowing one mismatch per read. Among pairs with a second read that could be placed, 35 of 36 with both expected ends fit a single pass around a ring (35 of 38 overall, 32.60 expected among placed pairs). So did 85 of 86 with other end patterns (85 of 100 overall, 76.82 expected among placed pairs).",
          "full": "**The same spacing fits several shapes.** Of the `2,269` activated `GSE244125` reverse `AA` calls, `2,214` (`97.6%`) spanned `121–300` bases. A local follow-up checked the beginning of ten files. The following counts apply only to spans of `121–300` bases. Allowing up to one mismatch per mate, `35/36` placed pairs with both expected ends fit a single pass around the proposed ring (`35/38` total, `32.60` expected among placed pairs). With other end patterns, `85/86` placed pairs fit (`85/100` total, `76.82` expected). Linear repeats, joins between molecules and copying across templates remain possible. Step 3, Data and methods, block 4 gives the matched counts. The 23 December update reports `85/100` for other end patterns. The placed-pair comparison (`85/86` against `76.82` expected) comes from the local `lysate/insert_controls.tsv` table and awaits public verification.",
          "sources": [
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Academic preprint §§3.4, 4.2 & 4.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · short_reverse.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "OI-RES-003 annex · orientation_rates.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "For",
          "heading": "RNA without a tail",
          "text": "In HeLa cells, researchers counted 411 reverse-order readings with the expected letters at both ends in activated samples depleted of RNA tails. They found none with that pattern in activated samples rich in tails. The tail-rich samples yielded 778 forward gaps across nearly 11 times as many intact pairs.",
          "full": "**All 20 HeLa libraries in `GSE122967`.** Liu et al. (*Cell*, 2019) reported that RNase L degrades existing circular RNAs. In the reanalysis, the four activated wild-type `poly(A)-/Ribo-` libraries (two `poly(I:C)` and two live `EMCV`) contained `411` reverse `circAA` calls. Eight resting or `RNASEL` knockout controls contained `9`. One-sided permutation probabilities were `p = 1/495` with free exchange and `p = 1/168` within read-length groups. The three activated `poly(A)+` libraries contained `778` forward `delAA` and no `circAA`, compared with one `circAA` in five resting or knockout libraries. Within `poly(A)-`, `circAA` rose in `WT+PIC` while `circXX` was higher in `KO+PIC` (replicate 1, row-level `OR = 140.6`, `p = 1.50 × 10⁻³⁰`). In the matched PIC comparison, `WT` vs knockout gave `158` vs `8` reverse `AA` calls and `14` vs `115` other-pattern `XX` calls. The preprint reports that `44/74` rows (`33/62` sites) in `WT+PIC` replicate 1 matched a gene and both breakpoints in the nine active `A549` runs.",
          "sources": [
            {
              "label": "OI-RES-003 · §5 · Where the two kinds of joins appeared",
              "href": "/research/islet-gaze-conjecture-26-evidence#where-the-two-kinds-of-joins-appeared"
            },
            {
              "label": "Academic preprint §3.4 & Table 3",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Liu et al., *Cell* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31031002/"
            },
            {
              "label": "GSE122967",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122967"
            },
            {
              "label": "OI-RES-003 annex · orientation_rates.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Closure is unproven",
          "text": "Straight fragments can also lose their tails. The studies read DNA copies, and the lung study using RNase R lacked a matching untreated sample. A small study of enzymes that join RNA had only one sample per condition.",
          "full": "**The studies cannot establish physical closure.** A `poly(A)-` fraction can also contain linear cleavage fragments. Making DNA copies can introduce reverse-order junctions through template switching. `GSE283221` lacked a matched untreated baseline for `RNase R`. A linear fragment or a join between molecules can resemble a circle. Independent checks of exonuclease resistance, nicking with RNase H and a Northern blot, or repeated copies around a putative ring address different sources of uncertainty. In a separate `KSHV` pilot (`PRJNA1199468`), the comparison of RNA-joining enzymes also differed in `OAS1` expression, so it could not identify a ligase.",
          "sources": [
            {
              "label": "OI-RES-003 · RNA tails and copying errors",
              "href": "/research/islet-gaze-conjecture-26-evidence#where-the-two-kinds-of-joins-appeared"
            },
            {
              "label": "Academic preprint §§3.4, 4.2 & 4.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "PRJNA1199468",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1199468"
            },
            {
              "label": "Nielsen et al. (2022) · RNase H and Northern blot methods",
              "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9759028/"
            },
            {
              "label": "Rev 2.6 archive · 08_prjna1199468_kshv_ligase_kd.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "For",
          "heading": "Two studies of one beta-cell line",
          "text": "In ribosome-associated RNA from the EndoC-βH1 beta-cell line (SRP646980), the average rate of reverse-order readings across 81 genes rose 49.75-fold after exposure to a viral RNA mimic. Just two readings in one control sample anchor that estimate. In a second study (GSE278756), a broader definition gave a 6.33-fold increase after infection with coxsackievirus B4.",
          "full": "**Reverse-order calls in the same human beta-cell line.** The ratios compare mean library rates per intact pair from `81` genes. With a viral RNA mimic (`SRP646980`, `poly(I:C)`, ribosome-associated `AHARIBO` RNA), the strict `RP+HK circAA` count was `75` across four exposed libraries versus `2` across four controls, both in one library (`49.75×`, descriptive paired `p = 2/16 = 0.125`). Separately, both mates supported each of two strict `INS` calls at `[205,391)` and `[133,367)` (`mh = 0`, `AA`), versus zero strict insulin calls in controls. Mixed-end `INS` calls (`AB`) totalled `8` after exposure (`4` with `mh = 0`, `4` with `mh = 1`) and `3` in controls (`1` with `mh = 0`, `2` with `mh = 1`). A separate `13`-gene islet panel in these same libraries gave `7` strict `circAA` calls vs `0` (paired `p = 4/16`, unpaired `p = 10/70`). With live `CVB4` (`GSE278756`), the broader `RP+HK circ(AA+AB)` comparison gave `18` versus `2` (`6.33×`, `6/6` versus `1/3` positive libraries). Only `6` of the `18` met the double-motif rule.",
          "sources": [
            {
              "label": "OI-RES-003 · §9 · Beyond the six gaps",
              "href": "/research/islet-gaze-conjecture-26-evidence#9-beyond-the-six-gaps"
            },
            {
              "label": "OI-RES-003 · §9 · The longest of the original six",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "Academic preprint §3.5, p. 12",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · nine_tests.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "SRP646980",
              "href": "https://www.ncbi.nlm.nih.gov/sra/?term=SRP646980"
            },
            {
              "label": "GSE278756",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE278756"
            },
            {
              "label": "Rev 2.6 archive · 02_srp646980_4v4_complete.json · ins_events",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · panel_tests.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Insulin rings in islets",
          "text": "Neither of the two strict reverse-order insulin readings from the beta-cell line matched any of the six forward gaps in human islets. The studies leave open whether an insulin fragment formed a ring.",
          "full": "**Neither candidate maps to a proposed insulin gap.** The two strict `EndoC-βH1` `INS` calls, `[133,367)` and `[205,391)`, differ from all six original primary-islet gaps. No reviewed study confirmed a closed insulin ring in primary human islets. The two outer pieces could still rejoin and be translated even if the middle piece never forms a ring.",
          "sources": [
            {
              "label": "OI-RES-003 · §9 · The longest of the original six",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "OI-RES-003 §11 · The missing piece",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-missing-piece"
            },
            {
              "label": "Academic preprint Figure 1 & §3.5",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "Context",
          "heading": "Ends meeting",
          "text": "If a piece of RNA folds so that its two ends come close, they might be easier to join. The prediction can be compared with ordinary pieces of RNA.",
          "full": "",
          "sources": [
            {
              "label": "Academic preprint §§1 & 3.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "No unusual contact",
          "text": "Folding calculations showed no unusual tendency for the ends to pair. At each of two temperatures, 16 of 33 fragments scored above the median for comparable pieces. Fifteen did so at both temperatures.",
          "full": "**Two folding comparisons.** In a local `ViennaRNA` check of `34` isolated short fragments (`20–120` bases), `8/34` had more than one expected cross-end pair at `37 °C` and `6/34` at `53 °C`. One fragment lacked eligible comparisons from the same transcript. In `16/33` the predicted pairing exceeded the local median at each temperature (`15` at both). A second check included up to `80` bases on either side of each interval. Mean `tot10` at `37 °C` was `0.138` for `39/40` `GSE283221` intervals and `0.122` for the top `100` `GSE244125` intervals in one library, versus `0.221` for `100` random intervals matched to the latter set. At this temperature, the predicted probability of a base being unpaired immediately before the cuts averaged `0.582` in both observed sets and `0.475` in the random set. See Data and methods for these unpublished calculations. The linked update reports the qualitative finding.",
          "sources": [
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        }
      },
      {
        "point": 5,
        "left": {
          "position": "Context",
          "heading": "A second trace",
          "text": "If the middle piece closes and the remaining ends rejoin, the same sample might carry both a reverse-order reading and its matching forward gap. In the broader analysis, allowing mixed ends gave 25 matches at 24 sites. The clearest excess occurred in two HiSeq samples. Most sites in the smaller follow-up lay outside that study’s gene panel.",
          "full": "",
          "sources": [
            {
              "label": "Academic preprint §3.4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 · Reader edition p. 17",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "Rev 2.6 archive · 05_gse244125_blocked_perm_and_reciprocal_nulls.json · four runs",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Missing partners",
          "text": "In a smaller follow-up, none of 35 sites spanning 121 to 300 bases had a matching forward gap in the same sample. A rare or unstable partner could escape detection. The local results are in Step 3, Data and methods, block 4.",
          "full": "**No same-sample match in the smaller screen.** The follow-up used the first `5 million` pairs per library. The `38` long observations covered `35` sites, with no matching forward gap at any site in the same library. Only two sites were in the original `81`-gene panel. A separate strict check of short coding segments found one exact match across libraries and none within a library (`0/13` site–library combinations). The 23 December update covers the spacing of the `38` long pairs. The `0/35` same-library matches, `2/35` panel overlap and `0/13` short-coding result come from local tables in Step 3, Data and methods, block 4 and await public verification. The full-study links give comparison data only.",
          "sources": [
            {
              "label": "Evidence update · spacing of the 38 long pairs only",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Academic preprint §3.4 · full-study comparison",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 · Full-study comparison, p. 17",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Lung cells · GSE244125",
        "text": "All `27` A549 libraries. The `81` genes include ribosomal proteins and housekeeping genes (`RP+HK`). A reverse `AA` call (`circAA`) has the preferred `UU` or `UA` pattern at both boundaries, with `mh = 0` and a span of `20–300` bases. A read pair counts once. Multiple observations can come from the same site.",
        "items": [
          "Nine activated wild-type libraries (`4` poly(I:C), `5` 2-5A) contributed `2,269` reverse `AA` calls (`55` spanning `20–120` bases and `2,214` spanning `121–300`) across `24,175,897` intact pairs, or `93.854` per million. Individual rates ranged from `5.09` to `23.11` per `100,000`.",
          "The `18` comparisons (resting wild type, knockout with or without PIC or 2-5A, knockout with RNase A or BSA) gave `9` reverse `AA` calls across `75,036,771` intact pairs, or `0.120` per million. Rates ranged from `0.00` to `0.09` per `100,000`. Thirteen libraries had none. The RNase A group had none and the BSA group had one.",
          "Raw counts differed `252.1×`. Pooled rates differed `782.5×` per intact pair (Poisson 95% CI `411.5–1,713`) and `378.7×` per scanned pair (`2.055` vs `0.00543` per million). The one-sided, platform-blocked exact test gave `p = 1/542,640` (`1.843 × 10⁻⁶`). For NovaSeq alone, `5` vs `15` libraries gave `1,490` vs `5` calls (`p = 1/15,504`).",
          "The broader reciprocal analysis allowed mixed ends (`AA+AB`). Across nine active runs, exact coding `DEL = CIRC` coordinates matched in `25` run–interval combinations at `24` distinct sites. The two directions shared no read-pair indices. Rev 2.6 §3.4 reports the full count. The archive’s `05_gse244125_blocked_perm_and_reciprocal_nulls.json` (`obs_exact_AAAB`) covers `21` matches in four runs. A local table (`verification/r22/census/reciprocal_exact.tsv`) also lists `4` in `SRR28561878` (`3 AA`, `1 AB`), without random draws for that run. The preprint reports a separate Null A comparison for those `4` matches (`4.84` expected, `p = 0.745`).",
          "Two HiSeq runs (`SRR26186551`, `SRR26186555`) gave `12` and `6` matches against respective Null A / Null B expectations of `4.06 / 0.27` and `1.94 / 0.17`. In the two NovaSeq runs in the JSON (`SRR28561880`, `SRR28561882`), `2` and `1` matched, close to Null A (`1.25`, `1.04`) and above Null B (`0.06`, `0.15`). In run order the archive reports upper-tail `p` pairs (A / B) of `0.0005 / 0.0005`, `0.005997 / 0.0005`, `0.24038 / 0.001499` and `0.667166 / 0.138931`. Each run used `2,000` within-gene randomisations with full-transcript reverse inputs. Discarded spans in Null A and uneven detection in Null B make these comparisons descriptive.",
          "Both reads crossed the same reverse junction in `71/2,269` observations in the active group. Two of nine runs had none. The Reader edition (p. 15) reports the pooled count. The underlying per-read tables await public verification. The local `dual-mate-check.tsv` counts `mate_same_circ` in the nine `*.circ_hits.tsv` tables and checks totals against `05_gse244125_full27_census.tsv`.",
          "An independent lung-cell screen (`GSE124144`, `75` genes, `12` libraries, `507,389,160` single reads, spans of `30–120` bases) found two preliminary observations in stimulated wild-type cells. Both failed the specificity check. Different read formats and filters limit the comparison. See the reader annex `GUIDE.md` and `results/independent_lung.tsv`."
        ]
      },
      {
        "title": "HeLa cells · GSE122967",
        "text": "All `20` libraries. The `15` in the 23 December update exclude the five comparison libraries rich in tails. See Rev 2.6 §3.4, Table 3 and `06_gse122967_hela_full20_census.tsv`.",
        "items": [
          "The four activated `WT poly(A)-/Ribo-` libraries (two PIC with `74` and `84` calls, two live EMCV with `103` and `150`) gave `411` reverse `AA` calls across `108,051` intact pairs (`343.4–437.9` per `100,000`). The eight resting or knockout `poly(A)-` controls gave `9` across `244,507` intact pairs (`0.0–11.3` per `100,000`). One-sided tests gave `p = 1/495` with free exchange and `p = 1/168` within read-length groups.",
          "The three activated `WT poly(A)+` libraries (`1,175,340` intact pairs) gave no `circAA` or `circAB` and `778` forward `delAA` calls. The five resting or knockout `poly(A)+` libraries (`5,391,381` intact pairs) gave `1` `circAA`, no `circAB` and `44` `circXX`. The four activated `poly(A)-` libraries yielded `82` forward `AA` calls. Per `100,000` intact pairs, forward rates were `75.9` in `poly(A)-` and `66.2` in `poly(A)+`. See the reader annex `results/orientation_rates.tsv`.",
          "The Reader edition (p. 17) and local `verification/r22/hela/reciprocal.tsv` report that `1/123` reverse sites in the tail-depleted PIC samples matched a forward site among `138` in the tail-rich samples. With EMCV, `3/194` matched among `309`. A different comparison matched HeLa reverse sites to active A549 cells. The local table `verification/r22/hela/A549_overlap.tsv` records `44/74` rows (`33/62` sites) in the first activated PIC replicate."
        ]
      },
      {
        "title": "Treated lung cells and other checks",
        "text": "Two `GSE283221` A549 flu libraries (H1N1, 12 and 24 hours, RNase R, TruSeq PCR-Free) gave `52` reverse `AA` rows spanning `40` intervals in `25` genes (`126–298` bases). Of these, `14` intervals (`19` rows) matched the active `GSE244125` group. There was no matched untreated baseline. See Rev 2.6 §3.4 and `07_gse283221_rnaser_circAA_52rows.tsv`. Rev 2.6 §2.3 notes inconsistent platform labels (BGISEQ and HiSeq X Ten).",
        "items": [
          "The original four-reference screen found no exact match for `1,417` probe rows (`1,297` distinct 24-base strings). Of these rows, `1,318` came from lung or HeLa cells. The list included `35` reverse and `47` forward rows from `SRP646980` and only `17` forward rows from `GSE278756`. Among `16` extra reverse patterns, one `RPL14` pattern matched both human genomes, though neither transcript catalogue. See Rev 2.6 §2.1 and the reader annex `results/reference_comparison.tsv`.",
          "In a KSHV pilot (`PRJNA1199468`), reverse `AA` calls per intact pair were `7/386,862` (siNTC), `3/556,792` (siRTCB) and `0/374,030` (siRLIG1). There was one run per group. `OAS1` counts fell from `109` to `16` between siNTC and siRLIG1. See Rev 2.6 §3.4 and `08_prjna1199468_kshv_ligase_kd.tsv`.",
          "Three primary human islet studies (`GSE152615`, `GSE251911`, `GSE148058`) contributed `36` libraries. In the `81`-gene panel, reverse `RP+HK AA` counts were `5/58,262,939` intact pairs under non-viral stress and `2/79,224,942` in controls (`3.40×`, CI `0.56–35.70`). Sixteen of 18 stressed libraries had none. One library contributed four. See Rev 2.6 §3.5 and the reader annex `results/stress_rates.tsv`. In a separate `13`-gene islet panel, six IFN-α libraries gave no strict reverse `AA` readings versus five readings in two of six controls. See Rev 2.6 `15_gse148058_ifna_12runs.tsv`.",
          "A small-RNA screen found no qualifying insulin junction in either direction in `185,585,894` reads from `19` runs (`13` library labels, `9` from islets). Only the `15` islet runs were assessable. The four lung runs lacked ordinary insulin reads. No matched exposure comparison was available. See the reader annex `GUIDE.md` and `results/small_rna.tsv`."
        ]
      },
      {
        "title": "Checks of RNA shape, matching gaps and folding",
        "text": "The named follow-up files are local audit records. The linked 23 December update gives selected results only. Public verification of the detailed tables is pending.",
        "items": [
          "The first `5 million` pairs from each of ten `A549` libraries yielded `38` long reverse `AA` calls (`121–300` bases, `35` sites) in four active libraries and none in six controls. No site had a matching forward gap in the same library. Just two sites belonged to the earlier `81`-gene panel. See `lysate/span.tsv` and `lysate/span_ids.tsv`. One run (`SRR28561882`) supplied `24/38`. None of the `35` sites recurred across runs.",
          "For spans of `121–300` bases, exact matches fit one pass around a ring in `9/38` long `AA` observations and `15/100` with other end patterns. Allowing one mismatch per mate gave `35/36` placed `AA` fits (`35/38` total) vs `32.60` expected, upper-tail `p = 0.0887791`. Other patterns gave `85/86` placed fits (`85/100` total) vs `76.82` expected, `p = 0.0001136`. Each test compares placed pairs with ordinary insert lengths. Neither compares the two groups directly. Repeated sites and the selection of reads make these tests descriptive. See `lysate/insert_controls.tsv`, lines 4 and 7.",
          "In the strict short coding subset, `5/11` sites (`6` rows) shared the full segment with another gene or pseudogene. The only exact forward match among those `11` sites was in a different library (`0/13` matched site–library combinations within libraries). Relaxing the match rule gave `4` pooled matches at `19` sites and `2/21` within libraries. See `circles/attrition.tsv` and `circles/reciprocity.tsv`. The sole strict pooled match, `RPL18A [200,251)`, also matched `RPL18AP3` (see `circles/identical.tsv`). None of the `19` sites matched the `234` distinct forward sites from direct RNA and ribosome footprints combined. Under a comparison matched by gene, the chance of no overlap was `0.504`.",
          "In the `ViennaRNA 2.7.0` analysis of `34` isolated `20–120` base fragments, `8/34` had more than one expected cross-end pair at `37 °C` and `6/34` at `53 °C`. `GAPDH [1083,1200)` lacked an eligible same-transcript control. Of the remaining `33`, `16` exceeded their local median at each temperature and `15` did so at both. See `structure/README.md` and `structure/reverse_sensitivity.tsv`.",
          "The `ViennaRNA 2.8.0` check included up to `80` flanking bases per side from the `94`-transcript panel. The saved output names the original input file on line 36. The input itself is unavailable in this packet. All `40` `GSE283221` intervals carried the expected `TT` or `TA` letters at both ends. `RPL13A [5,281)` lacked the ten upstream bases required by the folding check. This left `39/40` intervals (`51/52` rows).",
          "At `37 °C` the mean predicted pairing across the inner and outer ten-base ends (`tot10`) was `0.138` for these `39` sites and `0.122` for the top `100` sites from `GSE244125` library `SRR26186551`. For `100` random `AA` intervals matched to the latter set by gene and length (±15 bases), it was `0.221`. See `overnight_track3b_corrected_out.txt`, part 2, and `overnight_track3b_corrected.py.txt`, lines 249–325.",
          "Across the same file beginnings, four activated A549 samples gave `39` reverse `AA` calls including one short call. In cell-free HEK293 extracts with active RNase L, the wild-type group (`H_full`) gave `1` reverse and `78` forward `AA` calls. The catalytic fragment (`H_fragC`, residues `410–741`) gave `0` reverse and `89` forward calls. The catalytically inactive N-terminal control (`H_fragN`, residues `1–409`, `SRR37574304` and `SRR37574305`) gave `0` reverse and `12` forward calls. Different RNA selection methods (ribosomal depletion vs mRNA selection) limit this comparison. See `lysate/span.tsv` and `lysate/README.md`."
        ]
      }
    ]
  },
  {
    "step": 4,
    "name": "Reading across a join",
    "status": "Stop alignment in lung cells",
    "question": "Do ribosomes actually translate across rejoined RNA and stop where the new reading frame predicts?",
    "summary": "In a human lung cell line, ribosome positions tracked some predicted stops even after removing repeated sites and matches in cell extracts. The average fragment length shifted by less than one base. Some controls showed similar alignment. None of the six proposed insulin joins creates the early stop this test needs.",
    "basis": "Indirect evidence in lung cells",
    "gap": "Do ribosomes read through any of the six insulin joins in human beta cells?",
    "reuse": "The position, length and control analyses reuse many of the same lung-cell readings. The two groups of 17 rate tests share 16 comparisons. E4.9a and E4.4b use the same direct RNA libraries. The 10.33-fold result also appears in E2.1a. The insulin and islet sequence checks do not measure ribosome pausing. The activity contrasts and 34-run downstream analysis overlap. Two archives came from one laboratory. The number of distinct layouts does not count independent biological experiments.",
    "review": "The 23 December reader update originally labelled the combined set as 13 active runs. The underlying tables contain 21. Of those, 16 contributed to the main matched length comparison and 13 to the comparison with shifted controls alone. The reported effects and permutation results are unchanged.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Where reading stops",
          "text": "At the join, ribosomes aligned more often with stops than with similar “keep reading” signals. Closer matching left few comparisons. One triplet later, results varied by stop signal. In the frame-changing set, the most common position of the first joined triplet shifted from 15 to 12 bases into the fragment when the stop came three bases later. In two calibrated runs, 33 of 49 predicted stops and 11 of 86 controls aligned at the usual stop position.",
          "full": "**Single-letter stop vs sense codon separation at the join (`+0`) and partial `+3` downstream tracking:** In the broader `P37` exclusive panel at the join (`+0`), the stop codons aligned more often than controls sharing their first two letters: **`UGA` `28/30` (`93.3%`) vs `UGG` `1/5` (`20.0%`, one-tailed `p = 0.0014`)** and **`UAA+UAG` `104/118` (`88.1%`) vs `UAC+UAU` `5/11` (`45.5%`, `p = 0.0019`)**. These one-sided tests group by step and codon pair only. Adding `f0`, dinucleotide, run and phase left just two informative groups per comparison (`UGA` vs `UGG`, `p = 0.167`; `UAA+UAG` vs `UAC+UAU`, `p = 0.625`). A broader combined test including other `UG` controls gave `p = 0.00875` (`independent/specific.tsv`). In the frame-changing `P37` check, the most common offset of the first joined codon shifted back by `3` bases (`15 → 12`) when the stop moved to `+3` (overnight audit, `downstream/summary.tsv`). In the combined `P37 + P14` panel at `+3`, `UAA+UAG` aligned more often than `UAC+UAU` (`17/22` [`77.3%`] vs `1/9` [`11.1%`]; `11/14` [`78.6%`] vs `1/4` [`25.0%`] after repeat and six-lysate exclusion). In two calibrated `P37` runs (`SRR12651203` and `SRR28560288`, `662,983` ordinary unjoined reads around stops), in-frame joined stops hit the run’s native stop mode `33/49` vs `11/86` controls (`5/41` shifted and `6/45` sense). All `49` predicted stops and `60/86` controls fell within the calibration range (offsets `11–19`). At offsets `14–16`, the observed count was `43/49` vs `42.97` predicted by the visibility-adjusted ordinary-stop template. Controls gave `20/60` vs `50.20` predicted by the same template (`termination/model_diagnostics.tsv`, lines 788 and 1088). The offset shift and two-run calibration come from the supplemental audit (`downstream/summary.tsv`, `termination/README.md`, `termination/native_bins.tsv` and `termination/randomization.tsv`).",
          "sources": [
            {
              "label": "Evidence update · codon comparisons",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "Original hypothesis · Conjecture #26",
              "href": "https://conjectures.claude.com/genome-gazing/26"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "A pause without a stop",
          "text": "Farther along, the ordinary instruction UGG lined up about as often as the stop signal UGA. Some matches also depended on how much RNA was visible on either side.",
          "full": "**Downstream `UGG` (sense) pauses at the same rate as `UGA` (stop), and `+6` sits on read-arm edges:** In the `P37`-only pooled downstream (`+3/+6`) exclusive panel, the normal tryptophan sense codon `UGG` aligned just as often as stop codon `UGA` (**`13/21` [`61.9%`] vs `18/30` [`60.0%`]**, while `UGU`/`UGC` gave `2/29`), and a `UGA`-vs-`UGG` tie (`14/28` [`50.0%`] vs `11/22` [`50.0%`]) held at `+3` in `P37 + P14` — while after strict repeat + 6-lysate exclusion at `+0`, `0` eligible `UGG` controls remained. After removing repeats and matches to the six lysates, the combined `+3` counts were `7/14` for `UGA` vs `4/5` for `UGG` (`reconcile_clashes_out.txt`, line 82). The separate `P37` single-exclusive downstream comparison gave `10/17` vs `7/10` (`independent/letter.tsv`). In a separate frame-changing screen at `+6`, `8/10` shared `P37` hits sit at minimum `span = 10` and `2/10` at `span = 11`; requiring `≥12` bases per side leaves `0/7` able to hit.",
          "sources": [
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "For",
          "heading": "Where stops lined up",
          "text": "In lung cells, 199 of 241 distinct patterns aligned with the expected stop, compared with 59 of 234 when the reading frame shifted. A difference remained after excluding repeated sites and matches from broken cells.",
          "full": "**Stop positioning in the lung-cell line A549.** In active `P37` libraries (`GSE158044`, `GSE244176`), `199/241` (`82.6%`) distinct 27–32 nt `UU/UA` layouts placed an in-frame stop at ribosomal A-site offset `14–16` nt vs `59/234` (`25.2%`) shifted-frame controls. Requiring the stop to span the join gave `164/197` vs `56/221`. All `12/12` informative libraries favoured the expected frame. In the nested `P9` subset outside the 81-gene panel, a separate count of crossing tag groups of all lengths gave `69/88` vs `14/86`. The separate deduplicated `P14` panel gave `44/56` vs `14/62` layouts (same direction in `6/7` active libraries). The narrower `P37` immediate-stop test used only frame-changing gaps and scored the shifted control at the annotated position (control B). Before exclusions, counts were `132/148` vs `14/41` shifted and `63/196` sense (`downstream/README.md`). After excluding every site observed more than once across 51 libraries and all `46` matches in `6` cell-free HEK lysates, `56/61` (`91.8%`) aligned vs `7/19` (`36.8%`) shifted and `25/93` (`26.9%`) sense controls. Excluding all `47` matches across `14` HEK libraries left the same stop counts and `25/92` (`27.2%`) sense controls.",
          "sources": [
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §6",
              "href": "/research/islet-gaze-conjecture-26-evidence#6-where-the-ribosome-pauses"
            },
            {
              "label": "Academic preprint §3.3, Table 2",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 annex · reading_rules.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "Karasik et al., *NAR* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/33556964/"
            },
            {
              "label": "Karasik et al., *Cell Reports* (2024)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/38823018/"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "Karasik et al., *RNA* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/41748288/"
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Missing measurements in infected islets",
          "text": "The studies we reviewed did not measure ribosome positions in enterovirus-infected primary human islets. The available beta-cell comparison used inflammatory signals alone.",
          "full": "**The target comparison is missing.** None of the reviewed cohorts supplied ribosome profiling from enterovirus-infected primary human islets. The separate cytokine study used a beta-cell line (`PRJNA703954`, `IFN-γ + IL-1β`). Its six-lane check is described in E4.18a–b. The sequence constraint on all six insulin joins is a separate result in E4.19a–b and the Step 4 methods.",
          "sources": [
            {
              "label": "OI-RES-003 §9 · inflammatory signals",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "Academic preprint §§3.3 and 3.5, pp. 8 and 12",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Thomaidou et al., *Diabetes* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/34554924/"
            },
            {
              "label": "PRJNA703954",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA703954"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "For",
          "heading": "How much RNA is covered",
          "text": "In 16 of the 21 active libraries, researchers could compare matched groups. The RNA fragments at predicted stops were about a third to half a letter longer on average, depending on the weighting.",
          "full": "**Footprint length in pooled active runs.** The two panels contained `21` active libraries (`14` in `P37` and `7` in `P14`). The test used `10,000` permutations within groups matched on run, span, start phase and codon split. The main comparison included `16` libraries with both cases and controls in at least one group. These counts refer to sequencing runs, not independent donors. The mean expected-stop minus control difference was `+0.436 nt` case-weighted (`p = 0.0008`) and `+0.324 nt` precision-weighted (`p = 0.0031`). The results varied by filter. Untrimmed reads alone (`15` runs) gave `+0.579` and `+0.397 nt` (`p = 0.0016` and `0.011`). Single observations across 51 libraries excluding matches in 6 HEK lysates (`14` runs) gave `+0.455` and `+0.350 nt` (`p = 0.014` and `0.030`). Aligned footprints at positions `14–16` (`16` runs) gave `+0.645` and `+0.582 nt` (both `p ≤ 0.0001`). The `AB` subset (`17` runs) gave `+0.348 nt` case-weighted (`p = 0.0030`). These pooled differences need not hold in every library. The supplemental audit reports the estimates in `reconcile_clashes_out.txt`, lines 123–131. The 23 December update originally used a fixed label of 13 active runs. Counting distinct run IDs in matched groups in the two Extension 09 tables (`expansion/positions.tsv.gz` and `third/positions.tsv.gz`) gives 16 contributing runs out of 21 for the main comparison.",
          "sources": [
            {
              "label": "Evidence update · original estimates",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Which controls count",
          "text": "The difference weakened when only shifted reading frames served as controls. Neither way of matching the two calibrated runs gave a clear length difference.",
          "full": "**Sensitivity to the controls and matching rule.** With shifted-frame controls alone (`13` contributing runs, `188` vs `109`), the case-weighted difference was `+0.305 nt` (`p = 0.067`) and the precision-weighted difference was `+0.164 nt` (`p = 0.22`). The same pooled grouping in the two calibrated runs (`45` vs `28`) gave `+0.150 nt` (`p = 0.6617`) and `+0.059 nt` (`p = 0.893`). Matching the exact offset in those two runs (`36` vs `21`) gave `+0.40 nt` (`p = 0.250`). The supplemental audit supplies the pooled two-run check (`reconcile_clashes_out.txt`, line 129), the exact-offset test (`independent/weighted_lengths.tsv`) and the length-window comparison below. The pooled length test admitted `26–34` nt, while the stop-layout and calibration checks used `27–32` nt. Both miss the shorter `20–23` nt class described in the overnight audit (`termination/README.md`, citing eRF1 experiments). Neither assay identifies bound eRF1.",
          "sources": [
            {
              "label": "Evidence update · exact-offset check",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "eRF1 study cited by the audit · Figs. 1–2",
              "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13341110/"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "Context",
          "heading": "Rare sites can be missed",
          "text": "None of 38 sites with a predicted pause beyond a join appeared in the direct RNA comparison. The underlying messages had much less coverage than messages with a match. The flu study also had few opportunities to find such gaps.",
          "full": "**Coverage limits in two separate comparisons.** In the flu study (`GSE101760`, `PR8 ΔNS1`), the named single-end total-RNA run `SRR5859404` had one screened `UU/UA` deletion in the ribosomal and housekeeping panel (`1/272,839`, `3.67` per million). Activated A549 `GSE244125` run `SRR26186551` had `406/1,687,620` (`240.6` per million). This descriptive `~66×` contrast uses different single-end and paired-end layouts (E4.14b). A separate supplemental analysis examined the overlap with direct RNA. Among `743` footprint sites, `27` matched direct RNA across four activated whole-RNA libraries of `PRJNA1269731`. None of the `38` sites with an aligned downstream stop matched. For immediate stops, three frame-changing sites in `P37` (`RPL10`, `RPL23A`, `EEF1A1`) and one in `P14` (`CTSL`) overlapped direct RNA (supplemental `2026-12-22-night/REPORT.md`, line 47). Median transcript depth was `453` intact reads per target site vs `16,538` for the 27 matches. A retrospective comparison estimated a `24%` chance of zero downstream matches without stratification, `43%` when grouping sites by transcript depth and `50%` when also grouping by panel and recurrence. Only 10 targets then had any recovered comparator. These conditional estimates concern detection under the model (overnight audit, `VISIBILITY.md` and `visibility.tsv`).",
          "sources": [
            {
              "label": "Evidence update · flu comparison",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE101760",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE101760"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "GSE244125",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244125"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Alternative explanations for pauses",
          "text": "Of seven recurring nuclear sites, three appeared in the fraction with several ribosomes, close to the 2.36 expected from gene depth. Few sites showed staggered starts. Similar alignment in controls weakens the link between a pause and translation across a join.",
          "full": "**Three tests of specificity.** In `PRJNA1269731`, all seven recurring nuclear sites matched a lysate. The model comparing monosome with polysome detection, conditional on each gene’s read depth within its replicate, gave `3` polysome sites vs `2.36` expected (upper-tail `p = 0.439`). This test preceded exclusion and had no total-RNA comparator. The supplemental audit also found two recurring mitochondrial sites, including `MT-CO1` in the polysome fraction (`polysome/fraction_hits.tsv`, `polysome/fraction_choice.tsv` and `polysome/README.md`). Pond reported a single start in all `29` repeated motif-positive groups (`9/9` and `20/20`, hence `0/29` with multiple starts). After matching read geometry, stop alignments were `2/2` vs `8/13` controls in `PRJNA1021597` (`p = 0.429`) and `14/14` vs `68/74` in `PRJNA663848` (`p = 0.342`). A separate supplemental replay found multiple starts in `6/282` repeated `P37` site–run groups, two spaced by three bases (`replay/multistart.tsv`). Other-motif joins also aligned more often in frame in `P37` comparison libraries (`50/60` vs `34/111`, nominal `p = 0.0107` after matching on run, phase, length and split), activated `P37` libraries (`226/269` vs `102/294`) and `P14` comparison libraries (`11/15` vs `4/25`; supplemental `independent/baseline.tsv`). Alignment alone establishes neither eRF1 binding nor a finished protein or its yield.",
          "sources": [
            {
              "label": "Evidence update · fraction comparison",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Pond Critique §5",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            },
            {
              "label": "GSE158044",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE158044"
            },
            {
              "label": "GSE244176",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE244176"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Lung-cell studies and the separate beta-cell comparisons",
        "text": "The lung-cell results use A549 ribosome profiling (academic preprint §3.3, Table 2). A layout describes a distinct arrangement of a fragment. Tag groups use another way of counting. The extra comparisons use some of the same data.",
        "items": [
          "Expanded `P37` (`GSE158044` + `GSE244176`, `14` active vs `8` matched ctrl): rate ratio `161.41×` (`838/295.3M` vs `4/227.5M`, unadjusted `p = 0.00778`; blocked `p = 0.01868`; all 37 `133.55×`); stop alignment `199/241` (`82.6%`) vs `59/234` (`25.2%`); join-spanning `164/197` (`83.2%`) vs `56/221` (`25.3%`). Nested `P9`: `103/120` vs `25/121` (outside-81 tags `69/88` vs `14/86`); `P28`: `99/124` vs `34/116` (`8` layouts overlap, `3` removed per stop arm).",
          "Deduplicated `P14` (`PRJNA1269731` 7 active and 7 comparison runs after dropping the pair containing `SRR33769327`, a duplicate of `SRR28560294` across `130,141,621` ordered reads): `206` vs `6` (`59.36×`, raw `p = 0.0156`, sensitivity 17-test family Holm `0.250` replacing `P16` [`0.125`]); stop alignment `44/56` (`78.6%`) vs `14/62` (`22.6%`); a different immediate-stop screen gave `44/53` vs `14/49` before filtering and `17/22` vs `7/14` with one observation, ordinary flanks in all 6 lysates, no lysate match and a join-spanning stop (transcript-resampled 95% interval for the difference `−5.4` to `+59.3` percentage points, run-resampled interval `+13.8` to `+81.8`, `bias/bootstrap.tsv`); downstream repeat+14-HEK exclusions `20/24` (`+0`), `3/7` (`+3`), `2/4` (`+6`).",
          "In `PRJNA1269731`, two activated and two comparison `XRN1`-knockout polysome libraries gave a `12.49×` ratio per intact read under the primary definition (`29/339,094` vs `6/876,091`). The nuclear-gene check gave `34.10×` (`23/115,134` vs `5/853,448`) and `4.61×` per input read. Excluding lysate matches from the primary comparison gave `10.33×` (`24/339,094` vs `6/876,091`, the same observation as E2.1a). These activation comparisons differ from the monosome versus polysome check in E4.4b. Seven discovery sites matched aligned `P37` immediate-stop footprints. None of the seven reappeared in activated monosome or polysome fractions. Two fraction hits, `RPL27` and `RPS18`, belonged to shifted-frame controls and also occurred in inactive lysates (`polysome/README.md`, line 18).",
          "In four influenza runs (`SRP113333`), Pond reported `0` exclusive coding junctions with the two motifs vs `47` controls. A different check across eight libraries found one `RPL27` match to the predefined `P37` panel with 12 letters on each side (`1/592`) and none with 14 (`0/592`). The same site occurred in lysate. The overlap with Pond’s four runs is unknown (overnight audit, `cohort3/README.md` and `cohort3/evidence.tsv`). With 10 bases on each side, both local windows were covered for `519/591` eligible `P37` sites. In a sample of 27–32 nt coding fragments, the last five bases matched the human reference in `147,385/150,128` (`98.17%`). An extra five-base trim reduced the eligible pool from `108,175,356` to `33,943,685` but retained the `RPL27` hit.",
          "The inflammation comparison (`PRJNA703954`, `GSE167223`) used six of 24 EndoC-βH1 lanes, one per sample, with three `IFN-γ + IL-1β` and three untreated samples. There were `100,501` vs `98,779` intact readings and zero qualifying `AA` or `AB` footprints. The `XX` counts with no microhomology were `12` vs `8` (academic preprint §3.5, p. 12 and `04_prjna703954_endoc_cyto_riboseq.tsv`, `dn_mh0_XX`). The broader `denovo_hits` totals of `75` vs `57` in the six-lane JSON include other calls. Low coverage limits what a zero can exclude.",
          "The same `SRP646980` study as E4.17a and Step 2 measured RNA associated with active ribosomes. In `4` exposed vs `4` control libraries, ribosomal and housekeeping genes yielded `141` vs `9` strict forward gaps (`21.45×` mean rate). In 13 granule genes, `14` vs `1` distinct within-library patterns gave `18.92×` or `14.92×` at fixed gene shares (paired `p = 0.125`). The ambiguous 93-base insulin gap is outside that strict set. Association cannot establish reading across a join (academic preprint §3.5, p. 12).",
          "Pond §4 reported roughly even frame distributions for native poly(A) RNA after activation. The in-frame, +1 and +2 shares were `32.3%, 33.2%, 34.5%` in wild type and `33.6%, 34.7%, 31.7%` without XRN1. In a distinct eight-library direct-RNA site analysis, `21/85` lysate matches and `181/621` remaining sites were in frame (`overnight_track3b_corrected_out.txt`, lines 29–31). This weakens a frame-preservation interpretation but cannot exclude early termination."
        ]
      },
      {
        "title": "Frame-changing gaps and the limits of the stop test",
        "text": "The overnight audit reports counts in `lysate/all_exclusions.tsv` and matching results in `downstream/family.tsv`. The paired filters exclude repeated sites and matches in six cell-free lysates. The 14-library version also excludes matches from eight intact HEK libraries.",
        "items": [
          "Frame-changing gaps only. Shifted controls of type B are scored at the annotated position (`downstream/README.md`, lines 11–20). Immediate (`+0`): `56/61` (`91.8%`) vs `7/19` (`36.8%`) shifted & `25/93` (`26.9%`) sense (excl. repeats + 6 HEK lysates) / `25/92` (`27.2%`, excl. all 14 HEK libs).",
          "`+3` downstream (excl. repeats + 6 HEK lysates): `15/22` vs `3/6` shifted & `31/106` sense (matching run, length, start phase and split left `10` vs `20` sense controls in 8 informative groups, one-sided `p = 0.022`, 9-test Holm `0.199`; shifted `1` informative stratum `p = 0.333`; expanding to all 14 HEK libs leaves cases and shifted unchanged and moves sense to `31/105`). `+6`: `5/10` (`8/10` shared `P37` hits at `span = 10`, `2/10` at `span = 11`; `min_arm ≥ 12` gives `0/7`). In `P37` with repeat and six-lysate exclusions, the direct `0 → +3` shift gave `p = 1.41 × 10⁻¹⁰` within runs and `p = 0.0208` with tighter matching. The `+3` comparison against sense controls within runs gave `p = 0.00330` (local Holm `0.0297`). The `+3 → +6` shift gave `p = 0.251` and `0.500`. In `P14` after both exclusions, only `1/7` was exactly centred at `+3` and the most frequent positions tied at each step (`downstream/README.md`, lines 24–28).",
          "For `INS` (`ENST00000381330.5`), none of six proposed gaps creates a stop at the join, one codon later or two codons later (`+0`, `+3`, `+6`). Both `[298,391)` and `[332,391)` disrupt the usual stop. The in-frame `[298,382)` leaves three amino acids before the native stop. The 50-base `[332,382)` changes frame, with a predicted 118 amino acids instead of 110 and no stop in the supplied transcript. The other two gaps, `[298,348)` and `[332,348)`, also change frame (OI-RES-001 Table 4 and `insulin_scope.tsv`).",
          "The human-islet sequence check pooled the four B4 conditions. Of `105` coding gaps with both motifs and no microhomology, `17` created stops. The adjacent-letter model predicted `16.77` (upper-tail `p = 0.570`, 13 sites varied) and the reading-phase model `17.67` (upper-tail `p = 0.651`, 54 varied). Neither measured pausing (OI-RES-002 §17 and `stop_checks.csv`).",
          "The broader `P37` bias check scored both frames at the annotated position (`199/227` vs `50/175`, difference `+59.09` percentage points). An endpoint model trained on other transcripts predicted `+4.99` points, or `+6.93` including local sequence, versus `+0.47` for uniform placement. Shuffling within groups matched on allowable positions, run, triplet and split gave `+46.37` points (`141` informative layouts, nominal two-sided `p = 9.69 × 10⁻⁷`). Also matching length left `70` informative layouts (`p = 0.000149`). Strict `P37` gave `p = 0.0078` and `0.25`. Strict `P14` had no informative groups. A rule deliberately fitted to the counts reproduced both totals but poorly predicted individual positions. Matching directly on run, phase, length and both terminal bases left `88/402` layouts (`+76.25` points), or `47/402` (`+51.47` points) when matching five bases around the join instead. Holding the allowable stop positions, contact and exact start phase fixed determines the frame, so that comparison cannot separate their effects (`bias/README.md`, lines 7–32)."
        ]
      },
      {
        "title": "Changing the third letter of a stop codon",
        "text": "The two calibrated runs use ordinary stop sites in the same libraries as a reference. The supplemental audit records calibration counts in `termination/native_bins.tsv`, comparisons in `termination/randomization.tsv` and model predictions in `termination/model_diagnostics.tsv`. These exploratory checks share data.",
        "items": [
          "Broader `P37` exclusive `+0` (pre-exclusion): `UGA` `28/30` (`93.3%`) vs `UGG` `1/5` (`20.0%`, one-tailed `p = 0.0014`); `UAA+UAG` `104/118` (`88.1%`) vs `UAC+UAU` `5/11` (`45.5%`, `p = 0.0019`). Post-exclusion (`51`-lib repeats + `6` HEK): `UGA` `11/12`, `0` eligible `UGG`.",
          "`P37`-only pooled downstream (`+3/+6`, exclusive no-double-vote): `UGA` `18/30` (`60.0%`) vs `UGG` `13/21` (`61.9%`), `UGU+UGC` `2/29`.",
          "Combined `P37 + P14` `+3` alone: `UGA` `14/28` (`50.0%`) vs `UGG` `11/22` (`50.0%`); `UAA+UAG` `17/22` (`77.3%`) vs `UAC+UAU` `1/9` (`11.1%`; post-exclusion `11/14` [`78.6%`] vs `1/4` [`25.0%`]).",
          "At `+0`, the original third-letter tests condition only on step and pair. Requiring a crossing codon gave `94/105` vs `5/8` for the `UA` pair of groups (`p = 0.059`) and `4/5` vs `0/1` for `UGA` vs `UGG` (`p = 0.333`). Separately, adding codon split, dinucleotide, run and phase to the original tests gave `p = 0.625` and `0.167` respectively. Matching length too left zero informative groups for each. The wider pooled test also included `UGC` and `UGU` controls (`p = 0.00875` before length matching, `0.125` after, `independent/specific.tsv`, lines 2–24).",
          "At `+6`, combined `P37 + P14` gave `19/25` for `UGA` vs `6/19` for `UGG` and `6/9` vs `4/10` after repeat and lysate exclusions. Read edges restrict this comparison (E4.12b and `reconcile_clashes_out.txt`, lines 83–85).",
          "At the native 5′ mode the two calibrated runs gave `33/49` vs `11/86`. Separate subsets gave `17/22` vs `5/47` for crossing frame changes, `16/23` vs `8/61` for untrimmed reads and `14/20` vs `3/41` after repeat and lysate exclusions. Combining strict filters left `5/8` vs `2/17`. The native 3′ mode gave `22/49` vs `6/86` (two-sided `p = 8.2 × 10⁻⁷`). The visibility-adjusted model predicted `29.20/49` and `24.03/49` at the two modes. The two ends are linked by read length. Matching on run, length, phase and split left `33/43` vs `7/56` at the native 5′ mode. Removing repeats and lysate matches gave `14/17` vs `1/22` (one-sided conditional `p = 1/63,504`). With all strict filters, only four stops and three controls overlapped (`p = 1/6`). These exploratory tests assume interchangeable labels within matched groups and lack a multiple-testing correction (`termination/README.md`, lines 11–24)."
        ]
      },
      {
        "title": "Length differences by matched group",
        "text": "The pooled test used `26–34` nt footprints, `10,000` random permutations within run, span, phase and codon split, and two-sided p-values (minimum `1/10,001`). The 21 active runs supplied different numbers of usable runs for each comparison. Case weighting (cw) uses the number of cases per group. Precision weighting (pw) uses the product of the two group counts divided by their sum. These overlapping checks use the same samples. See `reconcile_clashes_out.txt`, lines 123–131, and the contributing-run audit.",
        "items": [
          "Main active `AA` (`16` contributing runs [`11` `P37` + `5` `P14`], `103` strata, `264` vs `237`): cw `+0.436 nt` (`p = 0.0008`), pw `+0.324 nt` (`p = 0.0031`).",
          "Untrimmed reads only (`15` contributing runs, `69` strata, `159` vs `143`): cw `+0.579 nt` (`p = 0.0016`), pw `+0.397 nt` (`p = 0.011`).",
          "Strict 51-library singletons excluding 6 HEK lysates (`14` contributing runs, `45` strata, `85` vs `79`): cw `+0.455 nt` (`p = 0.014`), pw `+0.350 nt` (`p = 0.030`).",
          "All aligned `14–16` footprints (`16` contributing runs, `57` strata, `202` vs `128`): cw `+0.645 nt` (`p <= 0.0001`), pw `+0.582 nt` (`p <= 0.0001`).",
          "Remaining `14` contributing runs excluding the 2 calibrated runs (`88` strata, `219` vs `209`): cw `+0.494 nt` (`p <= 0.0001`), pw `+0.366 nt` (`p = 0.0015`). The 2 calibrated runs (`SRR12651203`, `SRR28560288`) under the same pooled `(run, span, phase, f0)` grouping (`15` strata, `45` vs `28`): cw `+0.150 nt` (`p = 0.6617`), pw `+0.059 nt` (`p = 0.893`). Separately, in the exact-offset two-run calibrated analysis (`independent/weighted_lengths.tsv`) (`36` vs `21`): `+0.40 nt` (`p = 0.250`). Matching run and offset without the split retained `48` vs `33` (`+0.604 nt`, doubled tail `p = 0.0487`, `termination/randomization.tsv`, line 204). The exact-offset, run and split check restricted to aligned positions retained `33` vs `15` (`+0.558 nt`, `p = 0.132`). These are overlapping sensitivities.",
          "`AB` sensitivity check (`17` contributing runs, `104` strata, `268` vs `325`): cw `+0.348 nt` (`p = 0.0030`), pw `+0.235 nt` (`p = 0.025`).",
          "Against `OOF`-only controls (`13` contributing runs, `67` strata, `188` vs `109`): cw `+0.305 nt` (`p = 0.067`), pw `+0.164 nt` (`p = 0.22`)."
        ]
      },
      {
        "title": "Two downstream positions",
        "text": "An arrangement groups run, transcript, boundaries, protected length and split position. Among 1,142 eligible arrangements across 34 A549 runs, 271 met the coding and frame requirements with the inferred A site one or two codons beyond the first affected codon.",
        "items": [
          "Use the first stop in the joined frame relative to that codon. The near-stop subset keeps only first stops at +1 or +2. The wider comparison retains later or absent stops. The same 47 agreements enter both analyses.",
          "The conditional comparison fixes row and column counts within strata. Basic matching uses run, protected length and phase. Further comparisons add frame change, then adjacent bases. The upper tail includes equality and assumes exchangeability within strata. These nominal probabilities are exploratory. See ORIGINS-001 v2, Figs 5–6 and supplement S3."
        ]
      }
    ]
  },
  {
    "step": 5,
    "name": "Peptide display",
    "status": "No confirmed match",
    "question": "Are altered insulin or granule peptides made and displayed on beta-cell HLA class I?",
    "summary": "Six of 16 highly ranked insulin fragments crossed a proposed join. An exact database search found no matches among 494 sequences. Neither result establishes that a cell displays these fragments. OpenIslet detected an unusual fragment in a beta-cell line that could be explained by reading intact RNA in a different frame. Across 84 human searches and a separate intestinal-cell study, no fragment spanning a join was confirmed.",
    "basis": "Predictions · no confirmed match",
    "gap": "Does a beta cell display a fragment that can only have come from one of these joins?",
    "reuse": "The 84 human searches cover 63 distinct files. Two search rounds used 21 of the files. Both rounds included the five PXD042711 files used in an earlier insulin check. Wave 2B used the same PXD045265 material as a second check. The intestinal study was separate. The later spectrum inventory includes overlapping ECN90 material. The two CHGA scans are from one acquisition, distinct from the earlier reverse-order lead. Shared material is counted once.",
    "review": "Predicted ranks, database matches and measurements on cells answer different questions. The searches could have missed rare fragments.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "Context",
          "heading": "Predicted fragments",
          "text": "A model ranked 16 short insulin fragments highly for display. Six crossed a proposed join. None of 494 predicted sequences exactly matched a complete sequence entry in the database’s Name field. That search alone cannot establish novelty.",
          "full": "**Predicted top-0.5% HLA class I eluted-ligand candidates.** Translating the `INS` joins yields `16` distinct 9-mer peptides in the top `0.5%` archived NetMHCpan-4.1 eluted-ligand rank across eight common HLA class I alleles (`21` peptide–allele pairs, with predicted ranks only), including **`6` junction-spanning 9-mers** (`5` straddling the first amino acid divergence, e.g., `fragment H` on `HLA-A*02:01` at `0.03%`, `fragment A` on `HLA-B*07:02` at `0.04%` / `HLA-B*08:01` at `0.08%`, `fragment I` on `HLA-A*02:01` at `0.32%`). None of `494` candidate 8–11mers exactly matched the full Name field in `2,935,354` IEDB records (`15 Dec 2026` snapshot — a narrow string check that cannot prove novelty). **Separate, unranked catalogue.** Appendix A3 of `OI-RES-002` indexed `9` insulin joins and `20` other shared positions. Of these `29` positions, `25` contributed `2,381` sequence records (`1,290` insulin and `1,091` other). The `1,961` class I records of 8–12 residues and `420` class II records of 15 residues are length categories without binding scores. Of `1,927` distinct fragments, `1,342` cross a join in at least one record.",
          "sources": [
            {
              "label": "OI-RES-001 §2.4",
              "href": "/research/islet-gaze-conjecture-26#24-gencode-v50-transcript-check-hla-class-i-prediction--pxd045211-msms-search"
            },
            {
              "label": "OI-RES-001 §3.6, Table 5",
              "href": "/research/islet-gaze-conjecture-26#36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5"
            },
            {
              "label": "OI-RES-001 · Reproducibility archive",
              "href": "https://doi.org/10.5281/zenodo.25407666"
            },
            {
              "label": "OI-RES-002 Appendix A3",
              "href": "/research/islet-gaze-conjecture-26-follow-up#a3--from-a-sequence-to-an-immune-response"
            },
            {
              "label": "OI-RES-002 · Catalogue tables",
              "href": "/research/islet-gaze-conjecture-26-follow-up#check-the-numbers"
            },
            {
              "label": "Reynisson et al., *NAR* (2020)",
              "href": "https://doi.org/10.1093/nar/gkaa379"
            },
            {
              "label": "Vita et al., *NAR* (2025)",
              "href": "https://doi.org/10.1093/nar/gkae1092"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "No confirmed match",
          "text": "Across 84 human searches covering 63 files, no fragment crossing a join was confirmed. In the 55-file second round, no insulin or granule candidate passed the 1% threshold. The backwards-join search yielded one weak lead from another gene and two matches to deliberately incorrect sequences (decoys).",
          "full": "**Zero confirmed junction-spanning peptides across 84 human DDA searches (`63` distinct files, `250,886` summed 1% PSMs).** Wave 1 searched `29` files including mock controls for `138,165` novel linear-stitch 8–12mers. It returned `0` targets vs `1` decoy at `1%` `q` and `13:12` at `5%`. Wave 2 covered `55` human files including `34` new beta-cell files and `77,697` novel reverse-join or granule/insulin 8–12mers. At `1%` `q`, the granule/insulin count was `0:0`. One unverified 5-peak `RPL23` reverse-join match (`fragment G`) appeared alongside two `RNL_CIRC` decoys. That is `1:1` within `PXD055862` and `PXD056070` together, plus `0:1` in Wave 2A from a `PXD025499` lung-cell control. The six separate mouse NIT-1 files (`PXD041227`) yielded no hits. At the looser `5%` spectrum `q` cutoff, Wave 2 gave `12:18` for reverse joins and `1:0` for granule/insulin candidates. The strict candidate filter required additional peptide-level and novelty checks that decoys did not undergo. The global threshold does not establish the false discovery rate for this small subgroup.",
          "sources": [
            {
              "label": "OI-RES-003 §10",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
            },
            {
              "label": "Academic preprint §§2.5, 3.6, Table 5 and archive tables 09",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "PXD036559",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD036559"
            },
            {
              "label": "PXD025499",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD025499"
            },
            {
              "label": "PXD055862",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD055862"
            },
            {
              "label": "PXD056070",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD056070"
            },
            {
              "label": "PXD041227",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD041227"
            },
            {
              "label": "MSV000087225",
              "href": "https://massive.ucsd.edu/ProteoSAFe/dataset.jsp?accession=MSV000087225"
            },
            {
              "label": "PXD042711",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD042711"
            },
            {
              "label": "PXD045265",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD045265"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "Context",
          "heading": "What the search could detect",
          "text": "Human beta cells can display unusual fragments made by reading intact RNA in a different frame. OpenIslet’s reanalysis detected one such CHGA candidate in 14 of 16 files (all 8 with interferon alpha and 6 of 8 at baseline). The files form eight pairs. The fragment does not span an RNA join.",
          "full": "**Other ways beta cells can present unusual fragments.** Human studies describe alternative reading frames (`INS-DRiP`, `nuORFs`) and `IFN-α`-enhanced `HLA-B` display. Other work concerns hybrid insulin peptides formed after translation and recognised by `CD4+` T cells on HLA class II. These are distinct mechanisms. In `PXD045265`, OpenIslet’s `Sage` reanalysis found the intact `+1`-frame `CHGA` peptide `fragment F` at `1%` global `q` in `14/16` ECN90 files (`8/8` with `IFN-α`, `6/8` basal). The files cover eight odd/even fraction pairs across two conditions. Academic preprint archive table 09 lists four replicate labels (`R1–R4`) per condition, consistent with OpenIslet’s unpublished file count. Biological independence across pairs is unresolved.",
          "sources": [
            {
              "label": "OI-RES-003 · Intact RNA comparison",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-different-way-to-make-an-unfamiliar-piece"
            },
            {
              "label": "Academic preprint §§2.5, 3.6, 4.1 and Table 5",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Carré et al., *Nat Commun* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/39824805/"
            },
            {
              "label": "Walters et al., *Diabetes* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/40896833/"
            },
            {
              "label": "PXD045265",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD045265"
            },
            {
              "label": "Kracht et al., *Nat Med* (2017)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/28263308/"
            },
            {
              "label": "Delong et al., *Science* (2016)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/26912858/"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Rare fragments",
          "text": "Four of the six proposed insulin messages lack a stop signal in the predicted reading frame. Two disrupt the usual stop signal directly. Two others shift the reading frame past it without reaching another stop. Decay is possible but was not measured. Finding an unrelated fragment tells us little about sensitivity to rare ones.",
          "full": "**Limits on production and detection.** An unpublished OpenIslet analysis estimated roughly `10⁻⁶` to `10⁻⁴` gap labels per intact-site opportunity in selected cDNA comparisons. The frequency varies by sample and denominator. It does not measure the abundance of a protein. The proposed `298→391` and `332→391` deletions disrupt the usual stop codon. The second also shifts the frame. The `298→348` and `332→382` deletions shift the reading frame past it. All four predictions lack an in-transcript stop. In contrast, `332→348` shifts the frame but reaches a `TAA` in the usual 3′ untranslated region. The `298→382` deletion stays in frame. Non-stop mRNA decay is a possibility discussed in the unpublished check. No such decay was measured here. The intact `CHGA` fragment `fragment F` appeared in `6/8` resting files, but its detection cannot establish sensitivity for rare fragments spanning the joins. The exact IEDB search cannot establish immunological novelty.",
          "sources": [
            {
              "label": "OI-RES-001 §3.4, Table 4",
              "href": "/research/islet-gaze-conjecture-26#34-human-preproinsulin-ins-junction-catalog-control-reads--gencode-v50-bounds-table-4"
            },
            {
              "label": "OI-RES-001 §3.6, Table 5",
              "href": "/research/islet-gaze-conjecture-26#36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5"
            },
            {
              "label": "OI-RES-002 §14",
              "href": "/research/islet-gaze-conjecture-26-follow-up#looking-for-the-pieces"
            },
            {
              "label": "Academic preprint §3.6 and Tables 4–6",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 · Intact RNA comparison",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-different-way-to-make-an-unfamiliar-piece"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "Context",
          "heading": "An untested setting",
          "text": "The only virus-exposed beta-cell study sampled at six hours and yielded few matches. The deeper beta-cell and islet studies lacked viral exposure. None examined the proposed combination of viral exposure and interferon priming at 24 hours. Rechecking existing spectra cannot tell us what the instrument missed.",
          "full": "**A gap in the beta-cell evidence.** The only reviewed live-CVB beta-cell HLA-I dataset (`PXD042711`, ECN90) contributed five files collected at `6 h`. The Wave 1 Sage search yielded `504` peptide–spectrum matches (PSMs) at `1%` spectrum `q`. In a separate primary-islet CVB4 comparison, the raw join-label count was higher at `24 h` than at `48 h`. The rate per intact insulin signal was higher at `48 h`. There is no corresponding ECN90 time course here. The deeper beta-cell or islet datasets (`PXD045265`, `PXD055862`, `PXD056070`, `PXD045211`) lacked enterovirus exposure. None of the reviewed deep beta-cell datasets combined live CVB at about `24 h` with `IFN-α` priming. The `10 h` CVB3 study (`PXD070471`) used intestinal CaCo-2 cells. Reanalysis recovered only `63/170` eligible ordinary insulin reference spectra in `PXD045211` and `9/24` one-file controls in `PXD070471`. Those are recoveries from existing measurements. They cannot quantify losses during data acquisition.",
          "sources": [
            {
              "label": "Academic preprint §3.6 and Tables 5–6",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-001 §2.4",
              "href": "/research/islet-gaze-conjecture-26#24-gencode-v50-transcript-check-hla-class-i-prediction--pxd045211-msms-search"
            },
            {
              "label": "OI-RES-001 §3.6, Table 5",
              "href": "/research/islet-gaze-conjecture-26#36-archived-hla-class-i-predictions--pxd045211-bounded-non-detection-table-5"
            },
            {
              "label": "OI-RES-002 §3",
              "href": "/research/islet-gaze-conjecture-26-follow-up#3-about-35-times-the-rate-after-one-day"
            },
            {
              "label": "OI-RES-003 · Intestinal cells",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-separate-check-in-intestinal-cells"
            },
            {
              "label": "OI-RES-003 §10",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
            },
            {
              "label": "Vecchio et al., *Sci Adv* (2024)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/38446892/"
            },
            {
              "label": "Burgos-Morales et al., *Sci Adv* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/42319920/"
            },
            {
              "label": "PXD042711",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD042711"
            },
            {
              "label": "PXD070471",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD070471"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Other infected cells",
          "text": "The lung-cell searches included infected samples and mock controls. Both yielded some viral assignments. Neither those searches nor a separate study of infected intestinal cells confirmed a fragment crossing a join.",
          "full": "**Lung-cell studies.** Wave 1 covered `18` A549 and Calu-3 files (`MSV000087225`, `PXD025499`). The `12` exposed files yielded `27,524` PSMs and `39` viral assignments. The `6` mock controls yielded `31,973` PSMs and `3` viral assignments. Totals of `59,497` PSMs and `42` per-file viral assignments include both groups. At `1%` spectrum `q`, the linear-join target and decoy counts were `0:1`. Wave 2A searched `16` of the same files again (`47,555` PSMs, `0:1` reverse-join matches). **Separate intestinal study.** Two competitive searches used the same `1,033,956` usable spectra from `PXD070471` (CaCo-2, `10 h` CVB3). The host search yielded `2,953` target and `2,960` decoy pair winners before the cutoff (minimum target `q = 1/3`). The exploratory insulin search yielded `0` targets and `5` decoys. Neither yielded a target at `1%` `q`. The calibration recovered `161/190` control observations from six genes.",
          "sources": [
            {
              "label": "Academic preprint §3.6, Table 5 and archive tables 09, 18",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 §10 · Searches and files",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
            },
            {
              "label": "OI-RES-003 · Annex tables on spectra and searches",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "OI-RES-003 · Intestinal cells",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-separate-check-in-intestinal-cells"
            },
            {
              "label": "Burgos-Morales et al., *Sci Adv* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/42319920/"
            },
            {
              "label": "Weingarten-Gabbay et al., *Cell* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/34171305/"
            },
            {
              "label": "Nagler et al., *Cell Rep* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/34166618/"
            },
            {
              "label": "MSV000087225",
              "href": "https://massive.ucsd.edu/ProteoSAFe/dataset.jsp?accession=MSV000087225"
            },
            {
              "label": "PXD025499",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD025499"
            },
            {
              "label": "PXD070471",
              "href": "https://www.ebi.ac.uk/pride/archive/projects/PXD070471"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Archived insulin predictions and the separate catalogue",
        "text": "In `OI-RES-001` §§2.4 and 3.6 (Table 5), archived NetMHCpan-4.1 eluted-ligand ranks cover eight HLA class I alleles. An EL rank ≤`0.5%` gave `29` rows, `21` peptide–allele pairs and `16` distinct nine-residue peptides. Six crossed a leftmost nucleotide join and five spanned the first amino acid difference. The authors did not rerun the model or measure binding.",
        "items": [
          "The exact full-Name check found `0/494` predicted 8–11mers in `2,935,354` IEDB records (`15 Dec 2026`). This check can miss modified or overlapping sequences.",
          "The separate, unranked `OI-RES-002` Appendix A3 catalogue covers `25` of `29` positions indexed (`9` insulin and `20` shared positions). The `2,381` records split into `1,961` class I 8–12mers and `420` class II 15-mers, or `1,290` insulin and `1,091` other records. Of `1,927` distinct fragments, `1,342` cross a join in at least one record. See `defensive_prior_art/catalogue_counts.json` and `catalogue_records.csv` in the paper’s tables.",
          "In the paper’s sequence comparisons, `fragment A` shares its final `6/9` residues with `INS-DRiP`. A separate prediction from the additional `348→367` gap shares `8/9` with insulin A2–10. Neither similarity establishes recognition.",
          "Ten of the `16` highly ranked peptides do not cross a join. One of the six that cross (`fragment B`, `0.08%`, `HLA-B*39:06`) lacks an unchanged amino acid on the upstream side of the first difference. Two of the `29` rows come from `346→389`, outside the original six. Both concern `fragment C`, also predicted for `332→348`. See `OI-RES-001` Table 5 and `prediction_check.tsv`.",
          "`OI-RES-001` Table 4 shows that four of the original six messages lack an in-transcript stop. The unpublished `track3_results.json` checked quality-control offsets for three of those four (`298→348`, `298→391` and `332→382`). Its separate analysis of gaps ending at `367` predicts a stop for `298→367` and none for `332→367`. Decay was not directly tested.",
          "An unpublished model check across `27` HLA alleles (`track3_results.json`) found five peptide–allele pairs ranked in the top `0.5%` for `298→367`. The strongest was `0.07%` for `HLA-A*29:02`. None of those five pairs involved an ECN90 allele. The predicted protein was unchanged across the tested haplotypes. For the original six joins, the ECN90 allele overlap covered two in `task3_proteomics_gap.json`. These are predictions only.",
          "The unpublished Swiss-Prot comparison found `0/104` matches after treating leucine and isoleucine as equivalent. A separate comparison in `track3_results.json` and the Extension 05 `panel.tsv` found that four predicted `332→367` peptides share their masses with intact-message alternatives. For example, the highest-ranked `fragment D` (`0.07%`, `HLA-B*07:02`) differs from `fragment E` in the intact alternative reading frame by an isoleucine in place of leucine. Mass alone cannot distinguish those sequences."
        ]
      },
      {
        "title": "84 human `Sage 0.14.7` searches across 63 distinct files",
        "text": "The two data-dependent acquisition (DDA) search rounds cover seven public datasets from six studies and share `21` files. Of `63` files, `58` had at least one match. The `250,886` target peptide–spectrum matches (PSMs) at `1%` spectrum `q` include repeat searches. Strict candidates faced extra peptide-level and novelty filters that decoys did not. The false discovery rate for the small reverse-join subgroup remains unknown. See the Academic preprint §§2.5 and 3.6, Table 5, archive tables 09 and 10 and the Reader annex (`human_projects.tsv` and `human_searches.tsv`). Section 2.5 reports the two search sizes of `138,165` and `77,697` candidate sequences.",
        "items": [
          "Wave 1 (`29` files, `138,165` novel `RNL_STITCH` 8–12mers): `MSV000087225` (`12`f, `25,812` PSMs, `0:1` at 1% `q`), `PXD025499` (`6`f, `33,685` PSMs, `0:0`), `PXD036559` (`6`f `A375 Reo TMT`, `13,900` PSMs, `0:0`, Roulstone et al. 2025, PMID `40413207`), `PXD042711` (`5`f `ECN90` CVB `6 h`, `504` PSMs, `0:0`). Wave 1 yielded `73,901` PSMs and `130` viral assignments. Join target and decoy counts were `0:1` at 1% `q` and `13:12` at 5%. Of the 13 leads at `5%`, six came from mock controls, four from exposed files and three from mixed files.",
          "Wave 2 (`55` human files, `77,697` novel `RNL_CIRC` + granule/`INS` 8–12mers vs `286,089`-protein reference): Wave 2A (`21` repeated files, `47,918` PSMs, `0:1`), Wave 2B `PXD045265` (`16`f `ECN90` Basal/`IFN-α`, `84,181` PSMs, `14/16` intact `+1`-`CHGA` `fragment F` [`8/8` `IFN-α`, `6/8` Basal, `8–13` peaks, `5–6` consecutive y-ions], `0:0` junction), and `PXD055862` (`7`f, `14,365` PSMs) + `PXD056070` (`11`f, `30,521` PSMs; combined `18` files, `44,886` PSMs). Within those `18` files, the `RNL_CIRC` target-to-decoy count was `1:1` at `1%` `q`. Both the unverified 5-peak `RPL23` `[126,300) f2` `fragment G` match and the decoy came from `PXD056070`. Across all `55` human Wave 2 files the count was `1:2`. The second decoy came from a Wave 2A `Calu-3` mock control (`PXD025499`). Wave 2 yielded `176,985` PSMs, `0:0` granule/`INS` at 1% `q` and `0` confirmed join peptides. At `5%` spectrum `q`, the reverse-join count was `12:18` (`8/12` candidates also met peptide `q ≤ 5%`). The granule/insulin count was `1:0`.",
          "Archive table `09_modal_engine9_and_9b_hla.tsv` records four viral peptide assignments at the 1% threshold in the unexposed `PXD045265` files. It records one in the `PXD056070` file with the lone reverse-join lead (`HLA9-11`). These background assignments warrant caution but do not establish that this particular lead was false.",
          "The `18` Wave 1 lung-cell files included `12` exposed (`27,524` PSMs, `39` viral assignments) and `6` mock files (`31,973` PSMs, `3` viral assignments). Viral totals sum file-level assignments. Wave 2A reused `16` lung-cell files and all five `PXD042711` files. The latter had `504` PSMs and `2/5` files with none in Wave 1, compared with `363` PSMs and `3/5` with none in Wave 2A."
        ]
      },
      {
        "title": "Separate proteomics searches outside the 84 human `Sage` searches",
        "text": "",
        "items": [
          "`PXD045211` (`OI-RES-001` §3.6, untreated primary islets, `2` preparations, `4` peak lists, `675,898` spectra). At score `≥18`, the search recovered `63/170` (`37.1%`) eligible rank-1 WT-INS reference spectra (`0/8` reference spectra covering three local C-peptide sequences) and `0` candidates/decoys. The `OI-RES-001` archive records the rank in `v1/audit/ms/results.json` under `ins_rank1_by_screen`. Three of the eight local reference spectra were for a 13-residue peptide outside the library.",
          "In `PXD045265`, the `OI-RES-002` §14 screen recovered `78/82` ordinary insulin reference matches across `573,972` distinct MS2 scans. Two unpublished OpenIslet checks (`track3_results.json` and `task3_proteomics_gap.json`) document `693,852` entries in `16` basal or `IFN-α` ECN90 MGF files without viral exposure. These are eight odd/even fraction pairs with four replicate labels per condition. The linked view recovered `78/82` (`95.1%`) unmodified nine-residue preproinsulin reference PSMs (`P01308`, seven sequences). No candidate for the six joins passed (`0/401`). The scoring view gave `82/82` and `0/401`. The vendor view gave `64/68` and `0/337`. Wave 2B reused this dataset.",
          "In the unpublished `PXD045265` audit (`task3_proteomics_gap.json`), one fragment supplied `55/82` unmodified nine-residue reference matches. None of the `185` unmodified 8–11-residue matches spanned residue 80 or 92 of preproinsulin. Modifications occurred in `49.29%` of all `773` preproinsulin matches and `58.42%` of the `505` matches of length 8–14.",
          "Seven illustrative Poisson scenarios in `task3_proteomics_gap.json` assumed data-dependent acquisition without extra enrichment of defective translation products. They gave `99.4755%–99.9975%` chances of zero hits under their chosen RNA rates and reference counts. These numbers depend on assumptions about translation, presentation and detection. They cannot measure the actual chance of missing a fragment.",
          "A separate unpublished check against the authors’ `PXD045265` identifications found `0/131` candidate matches, allowing exact, leucine/isoleucine-equivalent or substring matches (`track3_results.json`, `15,967` unique sequences with interferon and `12,871` at baseline at 1% false discovery rate). This reuses the same study.",
          "`PXD042711` (`OI-RES-002` §§14, 18, `5` files also used in Wave 1). In the earlier search, `26/188` ordinary insulin comparisons passed both checks, including the `5 ppm` test (`27/188` passed the tight test alone). Of `306` predicted sequences, `280` had a compatible starting mass and `0/1,265` comparisons passed. Of those pairs, `796` involved ribosomal proteins and `469` involved insulin (`14` original, `424` ending at 367 and `31` nearby). A separate search tested `3,944` hypotheses in each of five files from three preparations. OpenIslet’s unpublished Extension 07 review (`independent/spectra/results.json` and `README.md`) examined `17` candidate matches across `15` distinct file–scan pairs. None passed either strict `5 ppm` check. The summaries lack a complete list of the hypotheses, which may share sequences. The search size cannot serve as a count of independent trials. Of `167,758` scans, `134,978` (`80.46%`) had missing or zero mass metadata. No proposed reference assignment linked confidently to a B3b scan (`0/837`). Charge ranges differed. These limitations affect interpretation of the negative result.",
          "Across the four files where reference assignments could be linked to scans, `242/397` human reference assignments were recovered (`60.96%`, or `242/345`, `70.14%`, among eligible assignments). Three looser matches to `RPL17` had no ions crossing a join. One ion accounted for over `95%` of assigned intensity in each case. In two, other signals also matched within `5 ppm`. See `06_protein_checks.csv`, `06_loose_matches.csv` and `protein_summary.csv`.",
          "For the additional gaps ending at `367`, `OI-RES-002` data table `protein_summary.csv` reports `92` queries in `PXD042711`, with no strict match in `424` query–scan pairs. In `PXD045265`, a separate unpublished check (`track3_results.json`) included `32` queries and `1,198` precursor matches for `298→367`. Across the wider panel, none of five preliminary matches survived review.",
          "`PXD041227` (mouse `NIT-1` `H-2Kd`, `6`f, Wang et al. 2024, PMID `38689020`): `810` matches, `0` hits.",
          "`PXD070471` (`CaCo-2` `10 h` `CVB3`, `6`f, `1,033,956` usable spectra counted once, Burgos-Morales et al. 2026, PMID `42319920`): primary host search (`1,591,510` pairs) `2,953:2,960` pre-cutoff winners (`min q = 1/3`), `0` at 1% `q`; `INS` search (`1,455` pairs) `0:5`; calibration recovered `161/190` 6-gene controls (`102/102` all-six-file, `9/24` one-file)."
        ]
      }
    ]
  },
  {
    "step": 6,
    "name": "Immune response",
    "status": "Untested",
    "question": "Do T cells recognise these altered fragments and drive beta-cell destruction in type 1 diabetes?",
    "summary": "T cells can recognise unusual insulin products made by other routes. Genetic and clinical studies link antiviral responses to type 1 diabetes, but the studies reviewed did not test whether T cells recognise fragments from the proposed RNA joins or kill beta cells in response.",
    "basis": "Recognition of these fragments remains untested",
    "gap": "Would T cells recognise one of those fragments, damage beta cells and sustain an attack after infection?",
    "reuse": "E6.2a revisits the genetic study in Step 1. E6.2b uses the same mixed sample as E2.5b and E2.57a–E2.58b. E6.3a and E6.3b summarise studies also discussed in claims 6.1 and 6.3–6.5. The one-year trial and later follow-up concern the same participants. Several comparisons reuse the same islet sections.",
    "review": "The imbalance in RNA letters comes from one mixed sample. Its relationship to inherited risk remains unresolved.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "Context",
          "heading": "Other insulin fragments",
          "text": "Human CD8+ T cells can recognise INS-DRiP, an unusual protein made by reading intact insulin RNA differently. CD4+ T cells can recognise fragments formed by fusing peptides. Neither observation shows that the proposed RNA joins produce immune targets.",
          "full": "**Two routes to unusual insulin targets.** Kracht et al. (2017) reported CD8+ T-cell recognition of the N-terminal epitope of `INS-DRiP`, an alternative reading product of intact insulin RNA presented on HLA class I. The predicted `INS 298→348` join enters the same `+2` reading frame, but this does not establish recognition of the predicted fragment. Delong et al. (2016) described CD4+ T cells that recognise hybrid insulin peptides (`HIPs`) formed by post-translational peptide fusion and presented on HLA class II. E6.5a describes the separate precedent for conventional preproinsulin.",
          "sources": [
            {
              "label": "Kracht et al., *Nat Med* (2017)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/28263308/"
            },
            {
              "label": "Delong et al., *Science* (2016)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/26912858/"
            },
            {
              "label": "Academic preprint · §§1 & 4.1",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "The predicted fragments",
          "text": "None of the reviewed studies tested whether T cells recognise a fragment made from these RNA joins or kill beta cells displaying it. Whether a brief infection could sustain an immune attack after the virus clears also remains open.",
          "full": "**No direct test in the studies reviewed.** We found no T-cell recognition or beta-cell killing result for a proposed `ORIGINS-001` junction peptide. The proposed tests include HLA multimer staining and memory or effector cell measurements. We found no peptide-specific results for these tests, ELISpot or T-cell receptor repertoires. Whether memory or effector T cells expand in people with type 1 diabetes or kill infected beta cells at physiological peptide levels remains unknown. E6.12b explains why recognising a different beta-cell fragment would leave this question open. How an immune attack might persist after the infection clears is a separate unanswered question.",
          "sources": [
            {
              "label": "Academic preprint §§4.1 & 4.4 (Test 4)",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "OI-RES-003 · Two links to confirm",
              "href": "/research/islet-gaze-conjecture-26-evidence#two-links-to-confirm"
            },
            {
              "label": "OI-RES-002 §11 · Persistence after infection",
              "href": "/research/islet-gaze-conjecture-26-follow-up#from-the-recipe-to-the-billboard"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "Context",
          "heading": "Inherited risk",
          "text": "Inherited diabetes risk is associated with genes involved in sensing viruses, immune signalling, insulin and antigen display. Two common RNASEL variants showed little association with type 1 diabetes. Two OAS1 markers gave inconclusive results, although nearby variants showed associations.",
          "full": "**Inherited susceptibility and its limits.** Some loss-of-function variants of the viral sensor `IFIH1` (`MDA5`) protect against type 1 diabetes. Other associations involve interferon signalling (`TYK2`), insulin (`INS`/`IDDM2`, including `rs689` and the nearby repeat region) and HLA classes I and II. `OAS1` variants can affect enzyme activity, but family studies disagree about disease risk. In the European-ancestry T1D meta-analysis `GCST90824163`, both `RNASEL` markers had odds ratios close to one. In a biochemical comparison, `rs486907` (R462Q) reduced enzyme activity about threefold. This was not a beta-cell activity measurement. In an islet study, `rs12041623` tracked `RNASEL` RNA abundance and `rs10774671` tracked `OAS1` splicing. Neither `OAS1` splice marker (`rs10774671` or `rs1131454`) reached genome-wide significance. In OpenIslet’s unpublished comparison, no marker reached that threshold in the `RNASEL` or `RTCB` windows. All 46 qualifying markers near the `OAS` genes were upstream. The strongest was partly correlated with a much stronger signal near `SH2B3`. The causal gene remains uncertain. The estimates in Data and methods concern population risk. They cannot establish whether anyone made the proposed joins. A common-variant screen did not establish an RNASEL risk signal. The OAS1 result was inconclusive. A baseline islet screen did not find qualifying colocalisation among 41 selected genes. No genetic interaction with an insulin join was measured.",
          "sources": [
            {
              "label": "Nejentsev et al., *Science* (2009)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/19264985/"
            },
            {
              "label": "Marroqui et al., *Diabetes* (2015)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/26239055/"
            },
            {
              "label": "Barratt et al., *Diabetes* (2004)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/15220214/"
            },
            {
              "label": "Undlien et al., *Diabetes* (1995)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/7789624/"
            },
            {
              "label": "Barrett et al., *Nat Genet* (2009)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/19430480/"
            },
            {
              "label": "TYK2 association · DOI 10.1038/ng.3245",
              "href": "https://doi.org/10.1038/ng.3245"
            },
            {
              "label": "Chiou et al., *Nature* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/34012112/"
            },
            {
              "label": "Field et al., *Diabetes* (2005)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/15855350/"
            },
            {
              "label": "OI-RES-003 · Inherited susceptibility",
              "href": "/research/islet-gaze-conjecture-26-evidence#inheritance"
            },
            {
              "label": "OI-RES-003 · OAS1 and antiviral defence",
              "href": "/research/islet-gaze-conjecture-26-evidence#antiviral"
            },
            {
              "label": "OAS1 family study",
              "href": "https://doi.org/10.1038/gene.2009.95"
            },
            {
              "label": "T1D GWAS · GCST90824163",
              "href": "https://www.ebi.ac.uk/gwas/studies/GCST90824163"
            },
            {
              "label": "T1D meta-analysis · 2026 European-ancestry study",
              "href": "https://doi.org/10.1038/s41588-026-02578-y"
            },
            {
              "label": "RNase L · R462Q activity",
              "href": "https://pubmed.ncbi.nlm.nih.gov/14583476/"
            },
            {
              "label": "Islet RNA levels and splicing · Tables S1–S2",
              "href": "https://doi.org/10.1186/s13059-022-02757-0"
            },
            {
              "label": "OAS1 · Family study with a null result",
              "href": "https://pubmed.ncbi.nlm.nih.gov/16644715/"
            },
            {
              "label": "ORIGINS-001 v2 · Supplement S2",
              "href": "https://openislet.org/research/origins-001/v2#genetics"
            },
            {
              "label": "ORIGINS-001 v2 · article and technical supplement",
              "href": "https://doi.org/10.5281/zenodo.25668704"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Which variant appeared",
          "text": "In one mixed islet sample, the gap from 332 to 391 appeared more often with one pair of RNA letters. The difference weakened under stricter checks. Copying could affect which letters we detect, and the tags do not identify a donor’s inherited risk.",
          "full": "**Two markers in one mixed sample.** In `SRR30167886`, tags span `rs3842752` and `rs3842753` at transcript offsets `400` and `413`. Counting only `TA` or `CC`, the `332→391` gap had `56` TA and `13` CC tags (`81.2%` TA). TA accounted for `1,719,527/3,464,337` (`49.64%`) in locally uninterrupted tags and `68/130` (`52.3%`) at `298→391`. At width 12, two-sided Fisher tests comparing `332→391` with uninterrupted tags and with `298→391` gave `p = 8.72 × 10⁻⁸` and `p = 5.80 × 10⁻⁵` respectively. The gap-to-gap comparison changed with the selection rule. Excluding the pilot gave `p = 5.33 × 10⁻⁵`, exact matches alone `p = 0.0030` and single observations after the pilot `p = 0.0185`. In the stricter check using single observations after the pilot with an exact match, TA accounted for `19/28` versus `33/60` for the two gaps (two-sided Fisher `p = 0.3522`). These are technical comparisons of tags in one library. No independent donor genotypes link those tags to risk. Published associations and variant correlations do not resolve strand, phase or the inherited risk direction in this sample. An allele-sensitive copying artefact remains possible. The main `INS` 95% credible set in the T1D meta-analysis included `rs689` and `rs3842753`, with model-based inclusion probabilities 0.865 and 0.135 respectively. It excluded `rs3842752` despite its strong population association. Both TA and CC preserve the six predicted crossing peptides. The position-400 recount in E2.81a concerns the same library. A marker difference in RNA copies does not measure T-cell binding, timing of recognition or disease risk.",
          "sources": [
            {
              "label": "OI-RES-003 §8 (two letters)",
              "href": "/research/islet-gaze-conjecture-26-evidence#two-letters-that-helped-us-tell-the-gaps-apart"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 annex · marker_fractions.tsv and marker_guards.tsv",
              "href": "https://doi.org/10.5281/zenodo.25509563"
            },
            {
              "label": "T1D GWAS · GCST90824163",
              "href": "https://www.ebi.ac.uk/gwas/studies/GCST90824163"
            },
            {
              "label": "T1D meta-analysis · see supplementary Table 3, rows 375–376",
              "href": "https://doi.org/10.1038/s41588-026-02578-y"
            },
            {
              "label": "ORIGINS-001 v2 · Figure 4",
              "href": "https://openislet.org/research/origins-001/v2#genetics"
            },
            {
              "label": "ORIGINS-001 v2 · article and technical supplement",
              "href": "https://doi.org/10.5281/zenodo.25668704"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "Context",
          "heading": "Human studies",
          "text": "Studies linked prolonged viral shedding to early autoimmunity and detected viral markers and high HLA class I in some islets. A trial after diagnosis found a higher average C-peptide response at one year in the antiviral group. That group also started higher.",
          "full": "**Enteroviruses and early type 1 diabetes.** Research on this association goes back to studies of viral antibodies (Gamble et al. 1969). In TEDDY, prolonged shedding of enterovirus B in stool preceded the appearance of persistent islet autoantibodies in some children (Vehik et al. 2019). Researchers detected the enteroviral protein VP1 in islets from organ donors with type 1 diabetes (Richardson et al. 2009) and signs of low-grade enterovirus infection, including VP1 and viral RNA, in pancreatic biopsies from people recently diagnosed (Krogvold et al. 2015). Rodriguez-Calvo et al. (2025) linked islet VP1 to high HLA class I expression in donors with type 1 diabetes. They also found unusually high islet HLA class I expression in `5` of `9` donors who had multiple islet autoantibodies but no clinical diabetes. Three of those nine donors had both findings. High HLA class I occurred in `2/20` single-autoantibody donors and no antibody-negative controls. VP1 staining alone occurred in `29/76` controls (38%). Staining cannot establish ongoing viral replication. TRIGR Divia linked blood evidence of coxsackievirus B5 exposure to multiple autoantibodies. BABYDIET detected an interferon-related blood signal before autoantibodies appeared. Neither observation identifies a pancreatic source. TrialNet linked a higher blood ratio of proinsulin to C-peptide to later diagnosis in relatives who already had autoantibodies. None of these studies followed the proposed join through to T-cell recognition. A phase 2 trial of pleconaril and ribavirin (Krogvold et al. 2023) reported a higher modelled one-year C-peptide response in the antiviral group. Its average was also higher at baseline. The separate comparison of changes from baseline to one year was inconclusive (`p = 0.19`). Veronese-Paniagua & Millman (2025) reviewed how genetic susceptibility and viral triggers might interact.",
          "sources": [
            {
              "label": "Gamble et al., *BMJ* (1969)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/5811681/"
            },
            {
              "label": "Richardson et al., *Diabetologia* (2009)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/19266182/"
            },
            {
              "label": "Krogvold et al., *Diabetes* (2015)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/25422108/"
            },
            {
              "label": "Vehik et al., *Nat Med* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31792456/"
            },
            {
              "label": "Krogvold et al., *Nat Med* (2023)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/37789144/"
            },
            {
              "label": "Rodriguez-Calvo et al., *Diabetologia* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/40090995/"
            },
            {
              "label": "Veronese-Paniagua & Millman, *Front Endocrinol* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/41480350/"
            },
            {
              "label": "OI-RES-002 §12 · Human studies",
              "href": "/research/islet-gaze-conjecture-26-follow-up#12-what-studies-in-people-tell-us"
            },
            {
              "label": "TRIGR Divia · Blood markers of exposure",
              "href": "https://pubmed.ncbi.nlm.nih.gov/42522919/"
            },
            {
              "label": "BABYDIET · Interferon signal in blood",
              "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4066333/"
            },
            {
              "label": "TrialNet · Blood markers before diagnosis",
              "href": "https://pubmed.ncbi.nlm.nih.gov/27385327/"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Other explanations",
          "text": "Virus damage, stress or other immune responses could explain these observations. Some studies detected no viral RNA in the groups examined. The trial difference was unclear at two and three years. Stool tests could not locate virus in the pancreas.",
          "full": "**Other explanations for the human observations.** Associations with enteroviruses, `IFIH1` and `TYK2` do not establish that RNA rejoining links infection to type 1 diabetes. Colli et al. (2020) studied responses to interferon-α in human beta cells. Changes in HLA class I expression, RNA splicing or endoplasmic reticulum stress could offer other explanations. The cited evidence does not establish the proposed joins. In a human cell line, loss of the double-stranded RNA editing enzyme `ADAR1` led to RNase L-dependent cell death (Li et al. 2017). Alternative translation of intact insulin RNA can generate `INS-DRiP` (Kracht et al. 2017), and peptide fusion can generate hybrid insulin peptides (`HIPs`, Delong et al. 2016). Vecchio et al. (2024) found direct beta-cell killing by coxsackievirus B and weak antiviral CD8+ T-cell responses. Burgos-Morales et al. (2026) reported that the virus can evade antiviral CD8+ T cells. The one-year C-peptide difference in the antiviral trial (Krogvold et al. 2023) was no longer clear at two and three years (Mynarek et al. 2025, PMID `39804800`). TEDDY did not establish that the virus was in the pancreas or that prolonged shedding predicted progression to clinical diabetes (Vehik et al. 2019). MIDIA found no clear association with enterovirus in stool. HPAP detected no enterovirus B reads in its islet libraries. An nPOD study detected pancreatic enterovirus RNA in some donors, but in none of seven with multiple autoantibodies. These results did not identify the source cells or establish a specific enterovirus B type. The studies differed in sampling and sensitivity. Other possible sources of HLA-displayed fragments include previously unannotated reading frames (Walters et al. 2025) and alternative antigens whose display on HLA-B increased with interferon-α (Carré et al. 2025).",
          "sources": [
            {
              "label": "Colli et al., *Nat Commun* (2020)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/32444635/"
            },
            {
              "label": "Li et al., *eLife* (2017)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/28362255/"
            },
            {
              "label": "Kracht et al., *Nat Med* (2017)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/28263308/"
            },
            {
              "label": "Delong et al., *Science* (2016)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/26912858/"
            },
            {
              "label": "Vecchio et al., *Sci Adv* (2024)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/38446892/"
            },
            {
              "label": "Burgos-Morales et al., *Sci Adv* (2026)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/42319920/"
            },
            {
              "label": "Krogvold et al., *Nat Med* (2023)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/37789144/"
            },
            {
              "label": "Mynarek et al. (2025) · Follow-up abstract",
              "href": "https://pubmed.ncbi.nlm.nih.gov/39804800/"
            },
            {
              "label": "Vehik et al., *Nat Med* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31792456/"
            },
            {
              "label": "OI-RES-002 §12",
              "href": "/research/islet-gaze-conjecture-26-follow-up#12-what-studies-in-people-tell-us"
            },
            {
              "label": "Academic preprint · §§1 & 4.1",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "MIDIA · Enterovirus in stool",
              "href": "https://pubmed.ncbi.nlm.nih.gov/20929993/"
            },
            {
              "label": "HPAP · Islet RNA",
              "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11417435/"
            },
            {
              "label": "nPOD · Pancreatic RNA, Fig. 2",
              "href": "https://doi.org/10.1007/s00125-025-06359-w"
            },
            {
              "label": "Walters et al., *Diabetes* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/40896833/"
            },
            {
              "label": "Carré et al., *Nat Commun* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/39824805/"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "Context",
          "heading": "What this comparison leaves open",
          "text": "OpenIslet’s evolutionary review leaves occasional RNA rejoining possible even if cells lack a dedicated pathway. The repair enzyme RTCB has other roles that could keep it under selection.",
          "full": "",
          "sources": [
            {
              "label": "Lu et al. (2014) · XBP1 splicing",
              "href": "https://pubmed.ncbi.nlm.nih.gov/25087875/"
            },
            {
              "label": "Popow et al. (2011) · tRNA splicing",
              "href": "https://pubmed.ncbi.nlm.nih.gov/21311021/"
            },
            {
              "label": "Underlying mammal data · see Step 2 methods for the local analysis",
              "href": "https://huggingface.co/datasets/sergeilkp/squint-toga2/tree/b8fc82e9c9582ddede15e9fa80d1e77f42f36478"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "An evolutionary check",
          "text": "In mammal lineages with an apparently absent or truncated RNASEL gene, Pond found no clear weakening of selection on two RNA repair proteins. This challenges one prediction of a dedicated rejoining pathway. The comparison did not test human T cells.",
          "full": "**A test of an evolutionary prediction.** If mammals depend on a dedicated pathway for rejoining messenger RNA after RNase L cleavage, losing `RNASEL` might weaken selection on the joining proteins. In a blog post, Pond reported no clear relaxation in `52` lineages with absent or truncated `RNASEL` and at least four of five intact control genes. In the `RELAX` analysis, selection intensified on the ligase `RTCB` (`K = 1.505`, `p = 0.0052`). The result for its cofactor `ZBTB8OS` (`ARCHEASE`) was inconclusive (`K = 1.049`, `p ≈ 0.697`). Figure 1 reports `DDX1` (`K = 1.12`, `p = 0.4018`) separately. Selection also intensified on `MAP3K20` (`ZAKalpha`, `K = 4.510`, `p = 0.000015`), a ribotoxic stress kinase with a different role. `RTCB` also participates in tRNA and `XBP1` splicing, which could maintain selection independently of RNase L. In a separate local check, the group totals for 52 tips were compatible with 8–50 subtrees on the guide tree under a parsimonious model. This bounds possible clustering under stated assumptions and does not identify the number of true gene losses. The exact branch assignments, fitted alignments and outputs were unavailable for independent replication. This comparison concerns conserved RNA rejoining. It cannot resolve incidental joining, antigen display, T-cell recognition or diabetes causation.",
          "sources": [
            {
              "label": "Pond §2 & Fig. 1 · Blog post",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "Academic preprint · §1 & refs 23–24",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Lu et al. (2014) · XBP1 splicing",
              "href": "https://pubmed.ncbi.nlm.nih.gov/25087875/"
            },
            {
              "label": "Popow et al. (2011) · tRNA splicing",
              "href": "https://pubmed.ncbi.nlm.nih.gov/21311021/"
            },
            {
              "label": "Ribotoxic stress signalling",
              "href": "https://pubmed.ncbi.nlm.nih.gov/32610081/"
            },
            {
              "label": "SQUINT-TOGA2 · Source data",
              "href": "https://huggingface.co/datasets/sergeilkp/squint-toga2/tree/b8fc82e9c9582ddede15e9fa80d1e77f42f36478"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Inherited risk and peptide comparisons",
        "text": "This review draws on peer-reviewed human studies, OpenIslet’s exploratory reanalyses and predictions, and Pond’s blog post, which has not been peer reviewed. OpenIslet performed no new clinical, T-cell or donor-genotyping experiments. The population estimates come from the European-ancestry T1D study `GCST90824163` (20,355 cases and 797,363 controls). The number contributing varies by marker. Intervals are 95% confidence intervals and p-values are unadjusted for multiple comparisons.",
        "items": [
          "`RNASEL` (817,718 people) · `rs486907` odds ratio 0.993 (0.966–1.021), p = 0.6072. For `rs12041623`, 0.994 (0.967–1.022), p = 0.6688. This limits large average effects of these variants but leaves context-specific effects open. The islet expression association for `rs12041623` had q = 0.00716.",
          "`OAS1` (405,537 people) · `rs10774671` odds ratio 0.969 (0.939–1.001), p = 0.0588. For `rs1131454`, 0.961 (0.931–0.993), p = 0.0159. The latter is a nominal association. The two markers within each gene are correlated (European reference r² = 0.883 for `RNASEL`, 0.725 for `OAS1`). The smallest islet splicing q-values were 6.38 × 10⁻⁹⁷ and 0.00959 respectively.",
          "`INS` · `rs3842752` odds ratio 0.511 (0.492–0.530), p = 1.067 × 10⁻²⁶⁴ (817,718 people). For `rs3842753`, 2.077 (1.999–2.159), p = 4.584 × 10⁻³⁰⁴ (405,537 people). These use the deposited effect alleles. The frequency labels did not align clearly with the European reference. Unsigned correlations with `rs689` (r² = 0.715 and 1.000 respectively) cannot assign inherited risk to an RNA tag in E6.2b.",
          "The OpenIslet tables `genetics2/markers.tsv` and `track3_results.json` (`genetics2_key_markers`) give the same estimates. The correlations come from `genetics2/ld.tsv`. E6.2b uses the OI-RES-003 annex tables `marker_fractions.tsv` and `marker_guards.tsv`. The functional comparisons and genome windows below follow OpenIslet’s local `genetics2/REPORT.md`, lines 11–46. The islet study used 399 samples.",
          "E6.7a compares two predictions outside the original six joins. The 19-base `348→367` gap changes the reading frame. Its predicted `fragment J` matches insulin A2–10 at eight of nine positions. The separate 69-base `298→367` gap preserves the frame. Its predicted `fragment K` shares five consecutive letters (`QLENY`) with insulin A12–20. OI-RES-002 Appendix A3 reports the comparisons and `06_insulin_positions.csv` identifies the gaps. Assignment to each join also draws on OpenIslet’s unpublished `track3_results.json` (`ins367_translation_and_nsd_escape`) and Extension 05 `ms/panel.tsv`. Appendix A3 reports no exact immune database match for 17 candidates and no close viral match among 103 coxsackie B proteins. Neither search establishes novelty or rules out cross-recognition.",
          "For `348→367` the same seven letters (`TACCAGC`, in DNA notation) occur at both boundaries, `[346,353)` and `[365,372)` in zero-based coordinates. This complicates the assignment of an exact breakpoint. OpenIslet’s unpublished search used 16 `PXD045265` files from uninfected ECN90 beta cells at baseline or after `IFN-α`. None of five preliminary matches survived review. These counts cover the whole search panel for the additional joins. The same source files were used in Step 5. See the unpublished `track3_results.json` (`ins_reference` and `pxd045265_full_16_mgf_stream_search_ins367`), `task3_proteomics_gap.json` (`pxd045265_wt_audit`) and Step 5.",
          "At `p < 5 × 10⁻⁸`, OpenIslet found no qualifying variants among 10,323 around `RNASEL` or 12,512 around `RTCB` (250 kb on each side), or among 2,035 within the combined `OAS1–3` interval. Expanding that interval by 250 kb on each side gave 46 of 11,656 rows, all at least 108,387 bases upstream of `OAS1`. The strongest (`rs10744781`, p = 6.62 × 10⁻¹⁵) correlated with the `SH2B3` region lead (`rs653178`, p = 1.71 × 10⁻⁶¹, European reference r² = 0.185). Correlated rows cannot count as independent signals. None of these three windows contributed a row to the selected credible sets in Supplementary Table 3. Only selected regions were fine-mapped."
        ]
      },
      {
        "title": "Studies in people",
        "text": "The clinical and tissue studies examined different groups. E6.12a describes a hypothesis. The protein comparisons in E6.10a and E6.10b reuse tissue from the single-islet study. They cannot establish the order of events.",
        "items": [
          "TEDDY (Vehik et al., 2019, PMID `31792456`) inferred shedding of the same enterovirus B strain for more than 30 days in 45/383 children who developed persistent islet autoantibodies and 25/383 matched controls. Compared with no detected enterovirus B, the HLA-adjusted odds ratio was 2.50 (95% CI 1.19–5.26). Any detection in stool was about as frequent in both groups (140/383 versus 142/383). The separate analysis of clinical diabetes used 112 pairs. These data cannot locate virus in the pancreas. Duration among prolonged shedders did not clearly distinguish the groups. A different analysis of consecutive detection and clinical diabetes gave p = 0.63.",
          "OpenIslet compared sections near CD3-positive staining with negative sections within three donors with multiple autoantibodies (79 positive, 200 negative). HLA-B had a higher median in 3/3 donors, RNase L in 1/2, RTCB in 1/3 and ADAR in 1/3 with usable values. Only one donor supplied matched pairs with all three OAS proteins and ADAR. Sections are repeated measurements. See `human_timing/contrasts.tsv` and `track3_results.json` (`human_timing_available_markers`). Median TAP1, MX1 and ISG15 levels were higher in 3/3 donors. The two mean RNase L differences were +0.0053 and +0.1571 on the log₂ scale. RNase L, RTCB, OAS3, HLA-B and insulin were all measured together in 132/288 sections from two of three donors with multiple autoantibodies and 145/151 control sections from all three control donors. These are counts of available measurements. A section can contain several cell types.",
          "In the randomised antiviral trial (Krogvold et al., 2023, PMID `37789144`), researchers assigned 47 participants to pleconaril and ribavirin and 49 to placebo. Average meal-stimulated C-peptide was already higher in the treatment group at baseline. At 12 months, 87 participants had measurements. The repeated-measures analysis (89 participants) estimated a difference of 0.057 on the log-transformed scale (95% CI 0.004–0.11, p = 0.037). A separate comparison of changes from baseline to one year gave p = 0.19. The same cohort’s follow-up (PMID `39804800`) found no clear difference at two or three years. This does not establish equivalence. Arithmetic means at baseline were 0.62 ± 0.31 and 0.51 ± 0.22, and at 12 months 0.55 ± 0.42 and 0.39 ± 0.34 pmol/mL (mean ± SD, treatment then placebo). The later comparison is based on the Mynarek et al. (2025) abstract.",
          "OpenIslet’s local Extension 05 `human/EVIDENCE.md` records the trial and cohort figures for TEDDY, MIDIA, TRIGR Divia, BABYDIET, HPAP and nPOD. The blood and pancreas studies used different people and did not track the same molecular event over time.",
          "MIDIA used broader stool testing and a stricter multiple-autoantibody endpoint (27 cases, two controls each). Relative risk per positive sample was 1.12 (95% CI 0.66–1.91). TRIGR Divia compared 240 cases with 436 controls. For coxsackievirus B5 antibodies the odds ratio for multiple islet autoantibodies was 2.22 (1.29–3.80, corrected p = 0.024). BABYDIET examined 454 blood samples from 109 children, 22 of whom developed autoantibodies. Its interferon signal did not identify a virus.",
          "After autoantibodies appeared, TrialNet compared 60 relatives with autoantibodies about a year before diagnosis with 58 matched relatives with autoantibodies who did not progress. The median fasting proinsulin to C-peptide ratio was 1.81% vs 1.17% (p = 0.03). Absolute proinsulin did not clearly differ. See `human_timing/REPORT.md`, line 51.",
          "HPAP found no enterovirus B reads in 243 bulk and 79 single-cell libraries and no enriched beta-cell interferon signal in donors with autoantibodies but no diabetes versus antibody-negative controls. Libraries may share donors. Targeted nPOD testing detected pancreatic enterovirus RNA in 8/15 single-autoantibody donors, 0/7 multiple-autoantibody donors and 4/49 controls. Direct RNA sequencing was negative. Rare or past infection could be missed.",
          "In a 2021 study of donors with autoantibodies, more HLA class I staining overlapped glucagon than insulin (43.35% vs 26.79%). Some staining overlapped the Golgi inside cells. See `human_timing/REPORT.md`, line 48. In the separate single-islet reanalysis, sections were classified by CD3 staining in adjacent tissue. OAS1, OAS2 and OAS3 favoured CD3-positive sections in 2/2, 1/1 and 3/3 informative donors after matching on insulin and glucagon. OAS3 medians were higher in 2/3 before matching, and 2/3 donors still favoured CD3-positive sections when each positive section had equal weight. OAS1 and OAS2 failed the study’s completeness filter. The matching reused sections. Among sections with all three OAS proteins and ADAR measured, one donor supplied all 50 eligible pairs. Seven pairs showed all three OAS proteins higher and ADAR lower. There was no calibrated test for this count. No labelled section had measurements for all four alongside both RNase L and RTCB. See Extension 03 `timing/REPORT.md`, lines 7–26."
        ]
      },
      {
        "title": "Conditions for interpreting a future T-cell test",
        "text": "Step 6 (T-cell multimer/memory-phenotype/killing assays, `Test 4`) is conditional on passing `Test 1` (ex-vivo lysis/RT spike-in timing control, proposed 1–2 weeks) and `Test 2` (native Nanopore direct-RNA `INS` sequencing in stressed human islets / `IFIH1` SC-islets with `RNASEL`-KO and direct rRNA cleavage controls, proposed 2–4 weeks, targeting at least `3–5M` intact `INS` reads/arm per the 23 December update, and ideally `5–10M` per Rev 2.6’s illustrative power table — `58%` at `3M`, `84%` at `5M`, `99%` at `10M` assuming comparable cDNA/native rates, lower if part of the cDNA signal is artefact). The 23 December Reader update sets a stopping rule. If the timing control shows joining is mainly a lab artefact, or if a well-powered native direct-RNA experiment (with confirmed RNase L activity and adequate intact `INS` depth) finds no insulin joins, record a clean negative result and close `ORIGINS-001` without pursuing peptide or T-cell testing. An underpowered or technically inconclusive run does not establish a negative finding. Nothing here alters clinical care or OpenIslet’s `Islet-1` computational `#odds` (`0.0 pp`).",
        "items": []
      }
    ]
  }
];
