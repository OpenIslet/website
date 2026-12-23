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
  }
];
export const academicPaper = publications[6].href;
export const dossier: EvidenceStep[] = [
  {
    "step": 1,
    "name": "RNA cutting",
    "status": "Indirect evidence in islets",
    "question": "Does viral infection switch on RNA-cutting scissors inside human cells — and beta cells?",
    "summary": "The MDA5 → OAS → RNase L antiviral pathway is established human biology, and stem-cell beta cells with a T1D risk variant express much more of its machinery. Direct rRNA cleavage has not been measured in the enterovirus-exposed primary human islet datasets examined here.",
    "basis": "Cell studies · indirect evidence in islets",
    "gap": "Did RNase L itself cut insulin RNA in infected human beta cells?",
    "reuse": "All 16 stem-cell comparisons share one donor background. The two B4 gene panels include the same donor. Later lung-cell analyses reuse samples from the first searches.",
    "review": "Some samples without RNase L still showed a few events. The larger lung-cell study included more samples than the first screen.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Human cells",
          "text": "A cell sensing viral RNA can switch on RNase L. This enzyme cuts RNA, often just after the letters UU or UA.",
          "full": "**Established antiviral pathway in human cells:** Viral double-stranded RNA activates the sensor MDA5 (`IFIH1`) and OAS enzymes (principally `OAS3`) to synthesize `2-5A`, switching on the endoribonuclease **RNase L**, which cleaves single-stranded RNA after `UU` and `UA` dinucleotides and leaves `2',3'-cP` and `5'-OH` ends.",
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
              "label": "Li et al., *PNAS* (2016)",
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
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Activity in islets",
          "text": "None of the infected human islet datasets we reviewed measured this enzyme’s cutting directly or compared beta cells with and without RNase L.",
          "full": "**Zero direct RNase L enzyme activity assays in the human islet datasets examined here:** Neither mRNA expression (`OAS`/`RNASEL`) nor `UU/UA` sequence motifs directly prove RNase L catalytic cleavage; none of the enterovirus-exposed primary human islet datasets reviewed here includes an rRNA cleavage (Bioanalyzer/TapeStation) readout or an `RNASEL`-knockout arm in beta cells.",
          "sources": [
            {
              "label": "Academic preprint §4.2 & §4.4",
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
          "text": "In one B4 donor, the rate of gaps with the expected letters rose 7.7-fold at 48 hours. Other gaps stayed flat. A separate B3 study found a change at seven positions in insulin RNA.",
          "full": "**Motif-selective `UU/UA` elevation in well-infected human islets:** In CVB4-infected human islets (`GSE247806` `control-12` at 48 hours vs mock), strict 81-gene ribosomal/housekeeping `UU/UA` deletions rose `7.7×` per million intact panel labels while non-motif `XX` deletions stayed flat at `1.00×`. In the 75-gene ribosomal protein panel for CVB4 in `OI-RES-002`, `UU/UA` gaps rose `3.57×` at 24 h and `5.95×` at 48 h (vs `1.47×` and `1.42×` for other gaps). In a separate CVB3 study (`GSE274264`), the 3' gap edge shifted toward `UA` at `7/7` insulin positions in high-virus beta droplets (reversing at four sites together in the `poly(I:C)` mimic comparison).",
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
              "label": "OI-RES-002 §9",
              "href": "/research/islet-gaze-conjecture-26-follow-up#9-why-the-letters-at-the-edges-matter"
            },
            {
              "label": "GSE274264",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Variation between donors",
          "text": "A second donor had very little virus and fewer matching gaps. In another donor with abundant virus, the estimate was 1.34-fold, with a range compatible with no increase.",
          "full": "**Not every CVB4-exposed islet donor shows a strong `UU/UA` cutting signature:** In `GSE247806` `control-10` (`590.2M` total pairs; `510.2M` held-out pairs beyond the two earlier 40M-pair prefixes), strict 81-gene `UU/UA` dropped (`0.26×`, consistent with `1,131×` lower CVB4 viral load per million spots in its 40M-spot prefix than `control-12` 48 h and `OAS = 1`). More importantly, in whole-cell `GSE335464` `HPAP059` — which *did* have high CVB4 load (`1,550`/M spots) and strong `OAS` induction (`OAS = 119`) — strict 81-gene `UU/UA` rose only modestly (`1.34×`, 95% CI `0.44–4.23`).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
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
          "heading": "Cells without the enzyme",
          "text": "In 27 lung-cell and 20 HeLa samples, the pattern was more common after activation. Disabling the RNase L gene sharply reduced the signal, although a few events remained.",
          "full": "**Genetic `RNASEL` knockout and viral inhibitor controls support `RNASEL` dependence and motif specificity in non-beta cells:** Across all 27 lung-cell libraries (`GSE244125`) and all 20 HeLa libraries (`GSE122967`), `UU/UA`-flanked deletions and reverse-order junctions drop sharply to near-zero residual counts in `RNASEL`-knockout cells (A549: `6` `del_AA` and `3` `circ_AA` across 9 `RNASEL-KO` runs, with `SRR28561874` holding `2` and `2`; HeLa `KO+PIC` `poly(A)-`: `1` `del_AA` and `8` `circ_AA` vs `411` in activated WT, with `SRR8245153` holding `1` and `5`) and hit exact `0` in both exogenous `RNase A` A549 knockout runs. In direct RNA sequencing (`ERP125915`), human coronavirus `HCoV-OC43` — which encodes the `2-5A`-degrading enzyme `NS2` — yields `0.00` `UU/UA` events per 100k sense reads in `MRC-5` cells (noting a different cell line from `A549-hACE2` and no matched uninfected `MRC-5` mock).",
          "sources": [
            {
              "label": "OI-RES-003 §4 & §5",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Academic preprint (Rev 2.6)",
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
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Other possible causes",
          "text": "The letters on either side of a gap cannot identify the enzyme. An early count was close to what the separate letter frequencies predicted. Inherited risk also predicted the response imperfectly.",
          "full": "**Motif enrichment alone cannot identify the nuclease, and `A946T` vs human islet response is mixed in the literature:** In `OI-RES-001`, paired `U` margins (`35/40` left, `36/40` right) predicted `31.5` paired events vs `33` observed (`p = 0.069`), and an earlier primary human islet study noted that measured antiviral strength did not simply track inherited `IFIH1` risk.",
          "sources": [
            {
              "label": "OI-RES-001 §3.3",
              "href": "/research/islet-gaze-conjecture-26"
            },
            {
              "label": "OI-RES-003 §3 (inheritance)",
              "href": "/research/islet-gaze-conjecture-26-evidence#inheritance"
            },
            {
              "label": "Human islet `IFIH1` study (*Sci Rep*, 2016)",
              "href": "https://doi.org/10.1038/srep39378"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "For",
          "heading": "A genetic comparison",
          "text": "In all 16 comparisons, messages for OAS3, OAS1 and RNASEL made up a larger share of RNA in beta cells with the risk variant. The median share for OAS3 was 8.25 times as high.",
          "full": "**T1D-risk `IFIH1` (`A946T`) elevates `OAS–RNASEL` mRNA across 16/16 matched stem-cell beta-cell comparisons:** In isogenic CRISPR-edited stem-cell islets (`GSE318038`), T1D-risk `A946T` carried higher `OAS3` (median `8.25×`), `OAS1` (`2.13×`), `RNASEL` (`1.77×`), `IFIH1` (`5.68×`), and `ISG15` (`5.95×`) than protective loss-of-function `E627*` in all 16 matched beta-cell pairs across two batches, two timepoints, and four treatments, while `RTCB` stayed constitutively expressed.",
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
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "One genetic background",
          "text": "All comparisons came from one donor. The comparison variant affects several defence pathways, the difference was present at rest and the test could not see gaps in RNA.",
          "full": "**Isogenic `IFIH1` stem-cell limits (`GSE318038`):** All 16 comparisons come from a single T1D donor background (`CH1-064`) comparing `A946T` directly against truncating loss-of-function `E627*` with no wild-type reference-allele line; `OAS3`/`RNASEL` differences were already present at rest and did not consistently widen under `IFN-α`, `E627*` lowers viral sensing broadly rather than isolating RNase L, and 10x Flex fixed probes cannot detect internal deletions.",
          "sources": [
            {
              "label": "OI-RES-003 §3 (virus sensor)",
              "href": "/research/islet-gaze-conjecture-26-evidence#a-difference-in-the-virus-sensor"
            },
            {
              "label": "Academic preprint §3.5",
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
          "text": "Across 36 samples of whole islets, several non-viral stresses switched on stress markers without reproducing the rise in the six insulin gaps.",
          "full": "**Non-viral bulk islet stressors alone do not reproduce the six insulin gaps:** Across 36 bulk primary human islet libraries covering ER stress (`BFA`, `TG`), inflammatory cytokines (`IL-1β + IFN-γ`), and pure `IFN-α` (`GSE152615`, `GSE251911`, `GSE148058`), internal stress markers surged strongly (`XBP1s` `4.26–5.62×`, `OAS1` `12.3–48.9×`), yet six-site `INS` deletions stayed low (`0.335×`; `16/18` stressed libraries had zero).",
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
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "A different sample type",
          "text": "One study of isolated cell nuclei found more gaps under chemical stress. Two hard-to-place gaps drove the increase. This leaves open other explanations besides infection.",
          "full": "**Mixed single-nucleus non-viral ER-stress exception (`GSE237448`):** In a separate single-nucleus primary islet `DMSO` vs `Brefeldin A` pair (`1.19B` spots, `XBP1s` `43.8% → 60.4%`), total six-site `INS` matches rose `1.60×` (`39 → 68`), driven by the two shift-ambiguous end-391 sites (`18 → 50`) while the four unambiguous sites fell in aggregate (`21 → 18`, `0.79×`, though three rose individually) — barring a claim of universal viral exclusivity across assays.",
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
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "`GSE318038` (`CH1-064` isogenic SC-islets, 32 10x Flex matrices; Veronese-Paniagua et al. 2026, PMID `42787837`):",
        "text": "`123,050` cells (`UMI ≥ 500`); `27,999` strict insulin-enriched profiles (`INS ≥ 50`, `INS > GCG`, `INS > SST`). Across all `16/16` matched contrasts (2 batches × 4 treatments [`ctrl`, `IFN-α`, `poly(I:C)`, `CVB3`] × 2 timepoints [`24 h`, `48 h`]): `OAS3` median `8.25×` (`7.95×` non-`INS` depth; `48 h poly(I:C)` `15.29×`/`17.99×`), `OAS1` `2.13×` (`2.04×` non-`INS`), `RNASEL` `1.77×` (`1.70×` non-`INS`), `IFIH1` `5.68×`, `ISG15` `5.95×`, `OAS2` `15/16` higher + one `0/0` tie (median `3.46×`), `RTCB` constitutive (`77.5–116.3` CPM), while `INS` was `2.0–4.8×` higher in `E627*` (`16/16`).",
        "items": []
      },
      {
        "title": "Islet 81-gene strict `RP+HK` `UU/UA` vs `XX` checks (`Post-Publication Stress-Test Update`):",
        "text": "",
        "items": [
          "`GSE247806` `control-12` 48 h vs mock: `AA` `76 / 6,898,880` vs `13 / 9,092,694` (`7.7×` per million intact panel labels); `XX` `73 / 6,898,880` vs `96 / 9,092,694` (`1.00×`).",
          "`GSE247806` `control-10` (`590,193,831` total pairs; `510,193,831` held-out pairs beyond the two earlier 40M-pair prefixes): `AA` `6 / 26,020,366` vs `9 / 9,991,639` (`RR = 0.26`, 95% CI `0.075–0.805`); `XX` `239 / 26,020,366` vs `89 / 9,991,639` (`RR = 1.03`); 40M-spot viral scan: `902` CVB4 reads (`22.55`/M spots, `OAS = 1`) vs `control-12` 24 h (`122,571` in `178.2M` = `688`/M, `OAS = 8`, `31×` higher) and 48 h (`4,517,595` in `177.1M` = `25,514`/M, `OAS = 20`, `1,131×` higher).",
          "`GSE335464` `HPAP059` whole-cell 10x 3′ v3: lane 1 (60M scan) `92,989` CVB4 reads (`1,550`/M, `OAS = 119`); lane 2 (`178,148,300` pairs) `AA` `9 / 6,445,969` vs `7 / 6,711,619` (`RR = 1.34`, 95% CI `0.44–4.23`); `XX` `40 / 6,445,969` vs `43 / 6,711,619` (`RR = 0.97`)."
        ]
      },
      {
        "title": "Non-viral bulk islet stress (`36` paired-end runs, `14` study-specific sample sets, `3.03B` pairs):",
        "text": "`GSE152615` `BFA` (4v4, Bone et al. 2020, PMID `32820009`: `XBP1s` `5.62×`, `6INS` `1` vs `4`, `0.81×`; granule `0 AA, 0 AB` vs `6 AA, 3 AB` DMSO), `GSE251911` `TG` & `IL-1β + IFN-γ` (4 donor sets × 4 arms, Sokolowski et al. 2024, PMID `39383866`: `XBP1s` `4.26×`, `OAS1` `12.3×`, `6INS` `0/8` stressed vs `1` each ctrl), `GSE148058` `IFN-α` 18 h (6v6, Colli et al. 2020, PMID `32444635`: `OAS1` `48.9×`, `ISG15` `130.9×`, `6INS` `1` vs `2`, `0.61×`). Pooled `6INS`: `2 / 5,517,278` vs `8 / 7,390,245` intact `INS` mates (`0.335×`, Poisson 95% CI `0.03–1.68`; all 10 reads had `mm = 1` at polymorphic offsets `413` [9 reads] or `400` [1 read]).",
        "items": []
      },
      {
        "title": "Single-nucleus islet `BFA` pair (`GSE237448`, `SRR25288244` `545.7M` vs `SRR25288246` `641.4M` spots):",
        "text": "`XBP1s` `43.77%` (`576/1,316`) → `60.40%` (`482/798`); `6INS` `39 / 86,822,238` (`0.449`/M) → `68 / 94,585,778` (`0.719`/M, `1.60×`); end-391 `18 → 50` (`[298,391)` `9 → 39`), 4 unambiguous `21 → 18` (`0.79×`; `[298,348)` `0→2`, `[298,382)` `18→6`, `[332,348)` `2→4`, `[332,382)` `1→6`).",
        "items": []
      }
    ]
  },
  {
    "step": 2,
    "name": "RNA rejoining",
    "status": "Timing unresolved",
    "question": "Did cut RNA ends rejoin inside living cells — including insulin RNA in beta cells?",
    "summary": "Direct native-strand sequencing in activated lung cells strongly rules out a pure cDNA-copying error, but cell-free lysates and purified RNase A digests prove similar deletions can form after lysis or during cDNA copying. All reviewed virus-associated insulin data are copied cDNA, and clear insulin elevation rests on just two well-infected primary islet donors, making in-cell timing the #1 bottleneck.",
    "basis": "Direct lung RNA · islet RNA copies",
    "gap": "Were the insulin gaps already present inside living beta cells, or did they form while the samples were handled?",
    "reuse": "The two analyses of lung RNA use the same samples. The B3 and B4 studies used independent donors. Two B4 archives share some of the same reads.",
    "review": "The clearest increases in insulin gaps came from one donor per study. The comparison with broken cells cannot date the joins.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "RNA read directly",
          "text": "After excluding 85 sites also seen in broken-cell extracts, the gap rate in activated wild-type lung cells was 12.22 times the control rate in RNA with a tail. A second analysis of the same data also found an increase.",
          "full": "**Native-strand direct RNA in lung cells retains a large rise even after removing every lysate match:** In `PRJNA1269731` (Oxford Nanopore sequencing of the RNA strand itself, ruling out a copying error confined to the unsequenced cDNA strand), removing all `85` sites matched in Prof. Pond’s `GSE324550` cell-free HEK293 lysates (across `706` active sites in 16 libraries; `84/651` in the discovery panel) still leaves `12.22×` normalized `UU/UA` elevation in wild-type `poly(A)+` (`284` vs `24` raw; `87.84` vs `7.19`/M `intact40` reads), `23.50×` in `XRN1-KO` `poly(A)+` (`219` vs `18` raw), and `10.33×` in `XRN1-KO` polysomes (`24` vs `6` raw). An independent 48-base detector on the same whole direct-RNA libraries recovered `14.96×` per read (`30.95×` per ordinary exact window; `534` vs `33` same-transcript observations) and survived coarse transcript-and-gap-band composition matching (`6.92%` vs `0.97%` in WT `poly(A)+`).",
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
              "label": "Claude Conjecture #26",
              "href": "https://conjectures.claude.com/genome-gazing/26"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Gaps outside living cells",
          "text": "Pond found matching gaps after cells were broken open. A separate test with purified RNA also produced gaps. Reading RNA directly rules out one copying error, but it cannot tell us when the joins formed.",
          "full": "**Cell-free broken lysates (`GSE324550`) and purified cell-free RNA + RNase A (`SRP564862`) recreate exact deletions outside living cells:** Prof. Sergei Pond’s critique and our blind replay confirmed that six 4-hour post-lysis HEK293 extracts (`GSE324550` Part 1, `173.5M` pairs) match **`46/592`** `P37` lung footprint sites and **`84/651`** direct-RNA discovery sites (`47/592` adding eight intact Part 2 HEK libraries; `0` ordinary `INS` depth in HEK). Even more starkly, purified cell-free RNA digested with RNase A (`SRP564862`, `SRR32392309` vs `SRR32392308` — **zero cells and zero human RNA ligase**) raised distinct pyrimidine-cut `uCT` deletions **`36.5×` per million intact cytosolic pairs** (`197.7` vs `5.4`/M; `129` vs `4` distinct `uCT`, raw `CT` `336` vs `7`, `0` `uAA`). Thus post-lysis joining or reverse-transcriptase (RT) template switching across nicked hairpins can manufacture cut-specific deletions ex vivo, and no sequencing dataset here can measure the exact in-cell vs post-lysis fraction.",
          "sources": [
            {
              "label": "Pond Critique §§3–4",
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
          "text": "The same six gaps were more frequent in two independent human islet studies. No catalogued RNA sequence explained them. In one donor at 48 hours, the rate was 1.93 times the control rate.",
          "full": "**All six combinatorial `INS` cDNA deletions are absent from human transcript catalogues and recur across two enterovirus studies:** Combining two starts (`298`, `332`) with three ends (`348`, `382`, `391`) gives six `UU/UA`-flanked gaps with **zero** continuous matches across all `670,670` GENCODE v50 transcripts (even allowing one substitution on either strand; `1,417` wider beta-cell/reverse probes also had `0` matches across Ensembl 113, GENCODE v50, GRCh38.p14, and T2T-CHM13v2). All six rose in CVB3 Donor 4 (`GSE274264`: `4.19×` at 24 h vs 48 h water; `1.93×` in time-matched 48 h; `15.30×` / `7.40×` unmatched high-vs-low viral beta droplets; `92/688` labels seen from read starts `≥10` nt apart) and CVB4 Donor 12 (`GSE247806`: `3.34×`, `144` vs `45` labels; `20.12×` unmatched high-vs-low prevalence), with `OI-RES-001` also showing `4.84×` multi-gene elevation in Donor 4 beta cells and `12 vs 0` `INS` labels in multiplexed Donors 1–3 (`OI-RES-002` Appendix A1).",
          "sources": [
            {
              "label": "OI-RES-001 §3.2–3.4",
              "href": "/research/islet-gaze-conjecture-26"
            },
            {
              "label": "OI-RES-002 §2–4",
              "href": "/research/islet-gaze-conjecture-26-follow-up"
            },
            {
              "label": "OI-RES-003 §7 & §8",
              "href": "/research/islet-gaze-conjecture-26-evidence#7-the-pattern-in-insulin-copies"
            },
            {
              "label": "GSE274264",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274264"
            },
            {
              "label": "GSE247806",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE247806"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Gaps in controls",
          "text": "All six gaps also appeared in controls. The clearest increases came from one donor per study. Two B4 archives shared some reads. In one B3 sample, 14 droplets held most of the gap labels.",
          "full": "**Clear insulin elevation rests on only two well-infected primary islet donors, and all six gaps appear in uninfected mock:** Read-level checks in tested windows proved `GSE335464` `ICRH134` exposed and `ICRH135` reuse exact reads from `GSE247806` `control-10` exposed and `control-12` (so they cannot be counted as extra independent donors; `ICRH134` mock independence remains unresolved). Across `control-10` (`590.2M` total pairs; `510.2M` held-out pairs beyond the two earlier 40M-pair prefixes), held-out novel labels showed no `INS` increase (`5/3.00M` vs `4/2.30M`, `RR = 0.96`; `control-10` also had `1,131×` lower CVB4 in its 40M-spot prefix than `control-12` 48 h and `OAS = 1`), and `HPAP059` (`178.1M` lane-2 pairs) gave only `1/149,867` at shift-ambiguous `298→391` vs `0/432,888` (`0 vs 0` unambiguous). All six `INS` sequences already appear in uninfected `control-12` mock (`45` labels vs `144` in 24-hour exposed), and Donor 4 `48 h` equal-depth downsampling showed flat expected beta-positive droplet shares (`2.79% vs 2.77%`), with `83/102` exposed labels concentrated in just `14` droplets.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §8",
              "href": "/research/islet-gaze-conjecture-26-evidence#8-the-same-hour-in-one-donor"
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
          "full": "**Same-direction contrasts across external live-virus direct RNA studies:** Across 26 retained external ONT direct-RNA runs (`88.0M` raw / `30.8M` sense reads), `UU/UA` deletions rose in live `SARS-CoV-2` `CaCo-2` high vs low viral load (`ERP138297`, `n = 1` per arm: `10.38×` at the `≥15` nt CDS-clean threshold, plus `9 vs 0` under the separate `strict12` frozen-target rule), `A549-hACE2` live `SARS-CoV-2` (`ERP125915`: `3.86`/100k at `≥12` nt, compared cautiously against `0.00`/100k in `MRC-5` `HCoV-OC43 NS2+`, a different cell line lacking a matched uninfected `MRC-5` mock), and `A549` live `H1N1` (`GSE308596`: `4.46×` at 9 h vs 3 h at `≥20` nt, `XX 1.15×`), while uninfected `HEK293` (`SRP573807`) stayed `0.00`/100k at `≥15` nt.",
          "sources": [
            {
              "label": "OI-RES-003 §4",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "Academic preprint Table 1",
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
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Different cells and methods",
          "text": "Other comparisons were flat or changed with the counting rule. All the infected islet results came from DNA copies. The direct beta-cell study had no viral exposure and could easily miss rare gaps.",
          "full": "**All reviewed virus-associated human islet and beta-cell datasets are copied `cDNA` (zero native direct RNA on infected islets):** Existing non-viral beta-cell direct RNA (`GSE167223`) lacked enterovirus exposure and found `0` exact matches in two separate screens (`24,478` comparable reads across 6 samples checking 9 insulin joins in `OI-RES-003` §4, and `30,713` usable reads checking 6 insulin gaps alongside a `284/2,400` simulated 93-nt recovery check in `OI-RES-002` §10). Meanwhile, `ERP169152` (`HEK-AT` live `SARS-CoV-2` 8 h direct RNA, `3v3`) stayed flat overall (`1.04×`, with `70/75` `AA` events in one replicate pair; `4 vs 1` omitting it), and `ERP125915` vs external `PRJNA1424588` `IFN-γ` fell from `6 vs 30` (`7.45×`) at `≥12` nt to `0 vs 30` at `≥20` nt.",
          "sources": [
            {
              "label": "OI-RES-003 §4",
              "href": "/research/islet-gaze-conjecture-26-evidence#4-reading-the-original-rna"
            },
            {
              "label": "OI-RES-002 §10",
              "href": "/research/islet-gaze-conjecture-26-follow-up"
            },
            {
              "label": "ERP169152",
              "href": "https://www.ebi.ac.uk/ena/browser/view/ERP169152"
            },
            {
              "label": "GSE167223",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE167223"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "For",
          "heading": "Gaps found together",
          "text": "Insulin gaps and gaps in other genes often appeared in the same beta-cell samples. Twenty sites outside insulin also appeared in lung RNA. A lab-grown beta-cell line showed related changes.",
          "full": "**Within-droplet co-occurrence, 20 islet–lung overlaps, and independent `EndoC-βH1` beta-cell line signals:** In both CVB3 (`79/184` vs `24.1` depth/mito expected and `52.6` full-matched) and CVB4 (`17/48` vs `2.5` and `9.7`; pooled matched sign `p = 0.00294`), `INS` gaps co-occurred with ribosomal `UU/UA` gaps in the same beta droplets (`OI-RES-002`), alongside `20` exact non-`INS` positional matches with lung direct RNA (`12` also in control islets). In `EndoC-βH1` beta cells, `poly(I:C)` active-ribosome profiling (`SRP646980`, `4v4`) showed `21.45×` `RP+HK` `delAA` and, across 13 secretory-granule genes (`CPE`, `PCSK1`, `PTPRN`/`IA-2`, `SCG2`, `SLC30A8`/`ZnT8` contributing all `18` strict `mh = 0` rows), `18.92×` as the ratio of equal-weight library means after collapsing repeated layouts (`14` vs `1`; `24.52×` raw `18` vs `1`) alongside `14.92×` in a separate gene-standardized sensitivity — with an additional `mh = 1` dual-mate `INS 298→391` observation falling outside that strict 18-row endpoint — while live CVB4 (`GSE278756`, `6v3`) gave `20 vs 0` granule `AA+AB` (`6/6 vs 0/3`, `1 AA + 19 AB`).",
          "sources": [
            {
              "label": "OI-RES-002 §6–8",
              "href": "/research/islet-gaze-conjecture-26-follow-up"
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
          "position": "Against",
          "heading": "A narrower comparison",
          "text": "The difference shrank when researchers compared droplets with similar levels of other insulin gaps. At 48 hours it could disappear. In one cell-line analysis, a single gene supplied half the calls.",
          "full": "**High-vs-low viral clustering narrows sharply when matched on other `INS` gaps:** In Donor 4 beta droplets, other `INS` gap classes appeared in `41/43` (24 h) and `19/20` (48 h) positive high-virus droplets. Simultaneously matching on other `INS` gap classes narrowed the excess from `15.30×`/`7.40×` to **`+2 to +7` of `151` pairs at 24 h and `0 to +4` of `143` pairs at 48 h (including zero)**, and comparing the six gaps directly against single-end-motif gaps ranged from `-10 to +9` (24 h) and `-6 to +9` (48 h). In `EndoC-βH1` `SRP646980`, `4v4` paired sign-test floor is descriptive (`p = 0.125`) and `CPE` supplied half (`9/18`) of the raw granule calls.",
          "sources": [
            {
              "label": "OI-RES-003 §7, §8 & §9",
              "href": "/research/islet-gaze-conjecture-26-evidence#7-the-pattern-in-insulin-copies"
            },
            {
              "label": "Academic preprint Table 4",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 5,
        "left": {
          "position": "For",
          "heading": "How RNA folds",
          "text": "Models of insulin RNA suggest that no single fold at the copying temperature brings all six pairs of cut ends together. Some predicted contacts became less likely as temperature rose.",
          "full": "**No single high-temperature (`53 °C`) hairpin trap explains all six insulin gaps:** Equilibrium `ViennaRNA` folding of full-length `INS` shows `298→348` stays `<0.006%` cross-flank contact at both `37 °C` and `53 °C` across `CA`, `TA`, and `CC`, while `332→348` (`95.11% → 77.53%`) and `298→391` on `TA` (`72.90% → 29.90%`) are actually predicted to open/melt at `53 °C` rather than tighten.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "One gap stands out",
          "text": "An independent community contributor flagged a sequence imbalance at gap 332→391. Some models predict closer contact there, which could mislead the copying enzyme. The prediction changed with the length of RNA modelled.",
          "full": "**Allele skew and `53 °C` folding trap plausibility at `332→391` (and `332→348`):** An independent community contributor flagged an allele skew at `rs3842752` (offset `400` on `INS` mRNA) in mixed library `SRR30167886`, where `332→391` carried `81.2%` `TA` (`56 TA` vs `13 CC`, vs `49.64%` `TA` uninterrupted and `52.3%` at `298→391`; tighter single-observation check `19/28` vs `33/60`). In full-length equilibrium models (`53 °C` RT sensitivity parameter), `332→391` predicted contact rises `5.5×` on `TA` (`4.29%` at `37 °C` → `23.66%` at `53 °C`; `42.13%` on `TC` vs `8.70%` on `CC`, though the `53 °C` `TA`-vs-`CC` contrast reverses in 40/80-nt windows: `49.3% vs 50.6%` and `27.0% vs 44.3%`), and `332→348` stays tightly paired at both temperatures (`95.1%`/`77.5%`). Neither equilibrium folding nor `chrM`/`trans` ratios (`chrM` is near-zero and `trans AA` occurs in both live cells and lysates) can exclude a copying artefact.",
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
          "text": "Beta cells make RTCB, an enzyme that can join ends with the chemical features left by RNase L.",
          "full": "**Biochemically compatible human RNA ligase (`RTCB`) is constitutively expressed in beta cells:** RNase L’s `2',3'-cP` and `5'-OH` cleavage products match the exact end chemistry joined by `RTCB` (`HSPC117`), which is active during beta-cell ER stress (`IRE1α–XBP1` splicing) and constitutively expressed across `GSE318038` stem-cell beta cells (`77.5–116.3` CPM).",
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
            }
          ]
        },
        "right": {
          "position": "Untested",
          "heading": "Which enzyme acts",
          "text": "The small study that reduced RTCB had one sample per group. Another comparison changed the antiviral response itself. We still cannot tell which enzyme, if any, rejoined the RNA.",
          "full": "**Ligase identity remains experimentally unproven:** The `PRJNA1199468` `KSHV` knockdown pilot (`n = 1`/arm) showed `-70.2%` `circAA` under `siRTCB` but `siRLIG1` was confounded by a `6.81×` raw (`6.59×` per-intact) drop in `OAS1` (`109 → 16`), leaving whether `RTCB`, `RLIG1`, or non-enzymatic/lysate joining acts completely open.",
          "sources": [
            {
              "label": "Academic preprint §3.4 & §4.4",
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
          "Unexcluded 19,750-gene scan (`OI-RES-003`): `WT` `poly(A)+` `15.19×` (`353 / 3,233,327` vs `24 / 3,339,775`, CI `10.04–24.03`, `XX 1.12×`); `XRN1-KO` `poly(A)+` `28.44×` (`265 / 1,996,137` vs `18 / 3,855,861`, `XX 0.89×`); `13` exact shared sites across `11` genes.",
          "**After removing all `85` `GSE324550` HEK lysate matches:** `WT` `poly(A)+` **`12.22×`** normalized (`87.84` vs `7.19`/M `intact40`; raw `284 / 3,233,327` vs `24 / 3,339,775`, raw `11.83×`); `XRN1-KO` `poly(A)+` **`23.50×`** normalized (`109.71` vs `4.67`/M; raw `219 / 1,996,137` vs `18 / 3,855,861`, raw `12.17×`); `XRN1-KO` polysomes **`10.33×`** normalized (`70.78` vs `6.85`/M; raw `24 / 339,094` vs `6 / 876,091`, raw `4.00×`).",
          "Independent 48-base caller (`32.4M` DRS reads): activated whole `534` same-tx (`14.96×`/read, `30.95×`/window) vs `33` comparison (`118` vs `44` intergene, `2.48×`/read); `WT` `poly(A)+` transcript+gap-band matched share `6.92%` vs `0.97%` (`4.26%` vs `1.27%` strict single-gene; exact-length matching was sparse)."
        ]
      },
      {
        "title": "Cell-free & mixed-species controls (blind replay across `1.93B` reads/pairs):",
        "text": "",
        "items": [
          "`GSE324550` Part 1 (6 post-lysis HEK293 libs, `173,481,966` pairs): `46/592` `P37`, `84/651` DRS1 discovery; strict `mh = 0` fragment-deduplicated 81-gene `RP+HK` `AA` rates per million intact pairs: pooled active arms `120.29`/M (`410–741`, `550 / 4,572,461`) and `120.98`/M (`WT`, `671 / 5,546,477`) vs `9.47`/M pooled dead `1–409` (`52 / 5,493,758`), with individual runs spanning `107.45–132.57`/M across the 4 active runs vs `8.16` and `10.83`/M across the 2 dead runs (`0` ordinary `INS` flanks at all 6 sites). Part 2 (8 intact HEK libs, `202,717,814` pairs): `2` `P37` sites (`1` new sense → `47` total), `0` aligned immediate stops, DRS1 stays `84/651`.",
          "`SRP564862` (`GSE289969`, `SRR32392309` vs `SRR32392308`, `30,039,548` pairs, purified RNA + MDA5 + RNase A): `129` vs `4` distinct `uCT` (`32.3×` raw distinct; separately stored raw `CT` `336` vs `7`) across `652,487` vs `737,513` intact cytosolic pairs = `197.7` vs `5.4`/M (**`36.5×`**; `0` `uAA`).",
          "`GSE114238` (`PRJNA470651`, `306,795,916` pairs, human B-cell × mouse ESC heterokaryons): unfused human B-cells (`SRR7138632`) already had `OAS1 = 2,769`, `IFNB1 = 383`, `1,548 / 3,332,316` (`464.5`/M) `uAA`, and `71` human–human `trans AA` (`69` cyto–cyto); mixed libraries (`199.3M` pairs) had `24/831` strict unambiguous human–mouse `UU/UA` vs `5.33` local-shift expected (descriptive one-sided local-shift upper tail `1.28 × 10⁻⁹`; held-out spots from the same 3 libraries: `15/571` vs `3.55`, descriptive upper tail `3.31 × 10⁻⁶`; closer sequence matching including bases after both cuts gave `15` vs `13.00`, tail `0.0625` in held-out, and `24` vs `19.58`, tail `0.0013` overall)."
        ]
      },
      {
        "title": "Primary human islet & beta-cell line `INS` / granule counts:",
        "text": "",
        "items": [
          "`GSE274264` Donor 4 (`91`-nt common window, `640.0M` 24 h, `422.1M` 48 h, `666.8M` 48 h water): 24 h `409 / 131,487,748` vs `104 / 140,247,577` (`4.19×`, CI `3.37–5.25`, cross-time); 48 h `160 / 111,811,220` vs `104 / 140,247,577` (`1.93×`, CI `1.50–2.49`, time-matched; 4 unambiguous `2.47×`). `OI-RES-001` multi-gene Donor 4 study beta `18/771,778` vs `4/829,355` (`4.84×`, `p = 0.00127`); `OI-RES-002` B3 Donors 1–3 multiplexed `12 vs 0` (`p = 0.25` sign test across donors).",
          "`GSE247806` Donor 12 (`control-12`, 24 h vs untimed mock): `144 / 7,714,527` vs `45 / 8,043,343` (`3.34×`, CI `2.37–4.77`; `OI-RES-002` distinct UMI numerator `128 vs 39`, `3.41–3.73×`, `<15%` mito `2.86–3.10×`, 48 h `<15%` mito `~0.60×` [`n = 2`]).",
          "`GSE247806` `control-10` (`590,193,831` total pairs; `510,193,831` held-out pairs excluding first `40M`/arm): `INS six` `5 / 3,000,698` vs `4 / 2,295,678` (`RR = 0.96`, CI `0.21–4.82`; balanced depth `3 / 1,922,828` vs `4 / 2,295,678`, `RR = 0.90`; full libs `7 / 3,662,409` vs `4 / 3,053,920`, `RR = 1.46`). `GSE335464` read-identity overlaps in tested windows: `ICRH134` exposed = `control-10` exposed (`3,866` exact `INS` reads; mock independence unresolved); `ICRH135` mock/exposed = `control-12` mock/24 h (`4,581` & `4,597` exact `INS` reads). `HPAP059` lane 1: `0` vs `0` (`85.95M` vs `88.86M` pairs); lane 2 (`178.1M` pairs): `1 / 149,867` (`298→391`) vs `0 / 432,888` (`0` vs `0` unambiguous).",
          "`SRP646980` (`EndoC-βH1` `AHARIBO` `4v4`, `525.7M` pairs, Mentxaka-Salgado et al. 2026, PMID `43164974`): `RP+HK delAA` `141` vs `9` (`21.45×`); 13-gene granule strict `mh = 0` forward `AA` `18` raw / `14` collapsed layouts vs `1` (`24.52×` raw equal-weight mean; `18.92×` equal-weight library means after layout collapse; `17.87×` pooled; separate gene-standardized sensitivity `14.92×`; `CPE` `9/18`, omitting `CPE` `6:1` = `5.76×`; paired `p = 0.125`, unpaired `2/70 = 0.0286`; `mh = 1` dual-mate `INS 298→391` observed outside the strict 18-row endpoint). `GSE278756` (live `CVB4` `6v3`, Lalani et al. 2024, PMID `39697323`): granule `AA+AB` `20` (`1 AA + 19 AB`) vs `0` (`6/6 vs 0/3`)."
        ]
      },
      {
        "title": "`INS` `ViennaRNA 2.7.0` equilibrium folding (`ENST00000381330.5`, 10-base arm contact, `37 °C` vs `53 °C`):",
        "text": "`298→348` `<0.006%` across `CA`/`TA`/`CC`; `332→348` `CA` `95.11% → 77.53%`; `298→391` `CA` `0.97% → 0.62%`, `TA` `72.90% → 29.90%`; `332→391` `CA` `0.27% → 1.91%`, `TA` `4.29% → 23.66%` (`5.5×`), `CC` `0.61% → 8.70%`, `TC` `53 °C` `42.13%` (shorter windows at `53 °C` `TA` vs `CC`: 40-base `49.3%` vs `50.6%`; 80-base `27.0%` vs `44.3%`).",
        "items": []
      }
    ]
  },
  {
    "step": 3,
    "name": "RNA rings",
    "status": "Unconfirmed",
    "question": "Do the excised middle RNA pieces close into stable circular RNA rings?",
    "summary": "Activation-linked reverse-order cDNA sequences surge strongly whenever RNase L is switched on — hundreds-fold in lung cells (`782.5×`), and `49.75×` (`poly(I:C)`) or `6.33×` (`CVB4`) in beta-cell lines — and in fractionated HeLa cells appear exclusively in activated tail-free (`poly(A)-`) RNA (`0` in activated `poly(A)+`, `1` in resting/KO `poly(A)+`). However, follow-up folding, mate-pair, and reference checks show no proof of closed ring topology, so we classify them strictly as candidate reverse-order junctions.",
    "basis": "Indirect evidence · optional step",
    "gap": "Does any reading come from a physically closed ring? The rest of the proposed mechanism does not depend on this.",
    "reuse": "Several checks use the same lung and HeLa samples.",
    "review": "The count depends on cell type and RNA fraction. Reverse order alone cannot establish a closed ring.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Reverse-order joins",
          "text": "In lung cells the two ends sometimes appeared in the opposite order. Researchers counted 2,269 such readings in activated samples and nine in controls. A ring could produce that pattern.",
          "full": "**Complete genetic and enzymatic separation across all 27 lung-cell libraries (`GSE244125`):** All `9/9` RNase L–activated wild-type A549 libraries (`poly(I:C)` and direct `2-5A`) separated completely from all `18/18` resting, `RNASEL`-knockout, `BSA`, and exogenous `RNase A` libraries (`2,269` vs `9` `circAA` calls across `20–300` bases; **`782.5×` per million intact 81-gene panel pairs**, `252.1×` raw, `378.7×` per million scanned pairs; within-platform blocked permutation `p = 1/542,640`), with `0` events under exogenous `RNase A`.",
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
          "text": "Most readings came from longer pieces. The spacing of the two ends also fits ordinary straight molecules, repeated segments or a copying error.",
          "full": "**Mate-pair \"loop geometry\" is explained by ordinary linear insert lengths:** `97.6%` (`2,214/2,269`) of `GSE244125` `circAA` calls sit in the long `121–300` nt band. In a long-band prefix audit allowing one mismatch per mate, `35/38` `circAA` observations fit a single pass — matching the `32.60` expected from ordinary insert lengths among `36` placed-mate pairs, while `85/100` non-motif long reverse pairs also fit. Linear concatemers, intermolecular joins, or RT template switching give the same mate geometry.",
          "sources": [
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
          "heading": "RNA without a tail",
          "text": "In HeLa cells, researchers counted 411 reverse-order readings with the expected letters at both ends in activated samples depleted of RNA tails. They found none with that pattern in activated samples rich in tails.",
          "full": "**Physical separation into tail-free (`poly(A)-`) RNA across all 20 HeLa libraries (`GSE122967`), including live picornavirus (`EMCV`):** While Liu et al. (*Cell* 2019) showed RNase L degrades preexisting host circular RNAs, all `4/4` activated wild-type `poly(A)-/Ribo-` libraries (`poly(I:C)` and live `EMCV`) surged to **`411` `circAA` events** vs `9` across `8/8` resting and `RNASEL-KO` `poly(A)-` controls (free-exchange `p = 1/495`; read-length blocked `p = 1/168`) — and **`0` `circAA`** in `3/3` activated `poly(A)+` libraries that simultaneously carried `778` linear forward `delAA` deletions (`1` `circAA` in `5` resting/KO `poly(A)+` runs). Inside `poly(A)-`, `circAA` surged in `WT+PIC` while non-motif `circXX` was higher in `KO+PIC` (replicate-1 row-level `OR = 140.6`, `p = 1.50 × 10⁻³⁰`), and `33/62` `HeLa WT+PIC` replicate-1 sites matched the union of the nine active `A549` runs by exact gene and breakpoints.",
          "sources": [
            {
              "label": "OI-RES-003 §5",
              "href": "/research/islet-gaze-conjecture-26-evidence#5-a-clue-about-the-missing-piece"
            },
            {
              "label": "Liu et al., *Cell* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31031002/"
            },
            {
              "label": "GSE122967",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE122967"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Closure is unproven",
          "text": "Straight fragments can also lose their tails. All these studies read DNA copies. The study that removed some straight RNA lacked a matching untreated sample.",
          "full": "**Zero experimental proof of covalent circular closure (100% cDNA, no untreated `RNase R-` comparator):** Circular RNA standards require proving exonuclease resistance against matched untreated controls, RNase H nicking / Northern blot or rolling-circle verification, and ruling out RT template switching. Every reverse-order dataset here relies on cDNA synthesis; `poly(A)-` fractionation enriches linear cleavage fragments just as easily as circles, and `GSE283221` lacks an untreated `RNase R-` baseline.",
          "sources": [
            {
              "label": "Nielsen et al., *Nat Methods* (2022)",
              "href": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9759028/"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Academic preprint §4.2",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "For",
          "heading": "Other cell studies",
          "text": "Using a strict definition of the pattern, researchers saw a 49.75-fold increase in a beta-cell line exposed to a viral RNA mimic. Using a broader definition, they saw a 6.33-fold increase after infection with live CVB4. Treated lung cells also showed reverse-order readings.",
          "full": "**Detection in `RNase R`-treated, PCR-free viral libraries (`GSE283221`) and `EndoC-βH1` beta-cell lines (`SRP646980`, `GSE278756`):** Two `RNase R`-treated `TruSeq PCR-Free` `H1N1` A549 libraries yielded `52` `circAA` rows (`40` intervals, `14` exact matches to `GSE244125`). In human `EndoC-βH1` beta cells, `RP+HK` `circAA` rose `49.75×` under `poly(I:C)` (`SRP646980`, `75` vs `2`, plus two dual-mate `INS` reverse junctions `[205,391)` and `[133,367)` vs `0` in controls) and `6.33×` under live CVB4 (`GSE278756`, `18` vs `2` `circ(AA+AB)`, `6/6` vs `1/3`), with `0` four-reference collisions across `1,417` tested probe rows.",
          "sources": [
            {
              "label": "OI-RES-003 §5",
              "href": "/research/islet-gaze-conjecture-26-evidence#5-a-clue-about-the-missing-piece"
            },
            {
              "label": "OI-RES-003 §9 · Insulin in beta cells",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "GSE283221",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE283221"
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
          "position": "Untested",
          "heading": "Insulin rings in islets",
          "text": "Neither insulin example in the cell line matched the six forward gaps in human islets. No one has shown those pieces closing into rings. The rest of the hypothesis can still be tested without rings.",
          "full": "**Zero confirmed `INS` rings in primary human islets (and Step 3 is not required for Steps 4–6):** Neither of the two `EndoC-βH1` `INS` reverse-order calls (`[133,367)`, `[205,391)`) matches any of the six primary-islet forward deletions, and no `INS` rings have been shown in primary human islets. Whether excised pieces close into rings is an independent biomarker question rather than a prerequisite for translating a forward join.",
          "sources": [
            {
              "label": "OI-RES-003 §9 · Insulin in beta cells",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-longest-of-the-original-six"
            },
            {
              "label": "OI-RES-003 §11 · The missing piece",
              "href": "/research/islet-gaze-conjecture-26-evidence#the-missing-piece"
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
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "No unusual contact",
          "text": "The predicted ends came together no more often than expected. At both temperatures, only 16 of 33 pieces scored above their local comparison.",
          "full": "**Follow-up RNA folding found no unusual hairpin-neck enrichment:** Two separate `ViennaRNA` audits tested end-clamping: (i) among `34` short-band (`20–120` nt) isolated fragments, `8/34` had `>1` expected cross-end pair at `37 °C` (`6/34` at `53 °C`) and `16/33` exceeded their matched local median at each temperature (one fragment lacked an eligible control from the same transcript, and the result was indistinguishable from chance); and (ii) in a separate `37 °C` full-transcript folding panel, `circAA` sites showed lower cross-end pairing (`tot10 = 0.138` across `39` of `40` `GSE283221` intervals with an exact `TT/TA` match on the 94-transcript panel and `0.122` across `100` `GSE244125` sites) than `100` matched random `AA` intervals (`0.221`), with only single-stranded cut accessibility elevated.",
          "sources": [
            {
              "label": "Post-Publication Update",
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
          "text": "If the middle piece closes and the remaining ends rejoin, the same sample might carry both a reverse-order reading and its matching forward gap.",
          "full": "",
          "sources": [
            {
              "label": "Evidence update · 23 Dec 2026",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Missing partners",
          "text": "In a smaller follow-up sample, none of 35 longer sites had a matching forward gap in the same sample. Five of 11 shorter sequences also match other genes or gene copies, which makes the source uncertain.",
          "full": "**Pseudogene/paralog overlap in strict short coding calls and zero same-library forward reciprocity in fresh checks:** In the strict short coding subset (`20–120` nt), `5/11` sites (`6` rows) share their entire proposed excised sequence with another annotated gene or pseudogene. In fresh long-band prefix screens (`35` sites), `0` had a matching forward partner in the same library (and across the strict short sites, the sole exact forward match lay in a different library).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "`GSE244125` (`A549`, all 27/27 runs, `81`-gene `RP+HK` panel, `mh = 0`, `20–300` nt):",
        "text": "",
        "items": [
          "`9` activated `WT` (`4` `poly(I:C)` + `5` `2-5A`): `2,269` `circAA` (`55` in `20–120` nt, `2,214` in `121–300` nt) across `24,175,897` intact pairs (`93.854`/M; per-library range `5.09–23.11`/100k).",
          "`18` comparison (`WT None`, `KO+PIC`, `KO+2-5A`, `KO None`, `KO+RNase A` [`0`], `KO+BSA` [`1`]): `9` `circAA` across `75,036,771` intact pairs (`0.120`/M; `0.00–0.09`/100k; `13/18` exact zero).",
          "Ratios: **`252.1×`** raw, **`782.5×`** per million intact 81-gene pairs (Poisson 95% CI `411.5–1,713`), **`378.7×`** per million scanned pairs (`2.055` vs `0.00543`/M). Platform-blocked exact `p = 1/542,640` (`1.843 × 10⁻⁶`); NovaSeq-only `5` vs `15` (`1,490` vs `5`, `p = 1/15,504`). Exact coding `DEL = CIRC` reciprocal counts across 9 active runs: `25` run-intervals (`24` distinct sites, zero shared pair indices; descriptive Null-A/Null-B mixed across deep HiSeq vs sparser NovaSeq)."
        ]
      },
      {
        "title": "`GSE122967` (`HeLa`, all 20/20 runs, reporting 15 primary fraction comparisons + 5 resting/KO `poly(A)+`):",
        "text": "",
        "items": [
          "`4` activated `WT` `poly(A)-/Ribo-` (`2` `PIC`: `74, 84`; `2` live `EMCV`: `103, 150`): **`411`** `circAA` across `108,051` intact pairs (`343.4–437.9`/100k) vs **`9`** across `8` resting/`KO` `poly(A)-` controls (`244,507` intact; `0.0–11.3`/100k; free-exchange `p = 1/495`, read-length blocked `p = 1/168`).",
          "`3` activated `WT` `poly(A)+` (`1,175,340` intact): **`0` `circAA`**, `0` `circAB`, **`778` `delAA`**. `5` resting/`KO` `poly(A)+` (`5,391,381` intact): `1` `circAA`, `0` `circAB`, `44` `circXX`."
        ]
      },
      {
        "title": "`GSE283221` (`RNase R+`, `TruSeq PCR-Free`, `A549` `H1N1` 12 h & 24 h):",
        "text": "`52` `circAA` rows (`40` intervals, `25` genes, `126–298` nt; `14` intervals / `19` rows matching `GSE244125`; no untreated `RNase R-` control).",
        "items": []
      },
      {
        "title": "Post-publication topology & folding audits:",
        "text": "Long-band (`121–300` nt) prefix check across 10 `A549` libraries (`5M` pairs each): `38` calls (`35` sites) in 4 active vs `0` in 6 controls; `9/38` exact single-pass, `35/38` allowing 1 mismatch/mate vs `32.60` expected from ordinary insert size (`36` placed mates) and `85/100` other-motif fits. Separate folding panels: (i) short-band (`20–120` nt) isolated fragments: `8/34` `>1` expected cross-end pair at `37 °C` (`6/34` at `53 °C`), `16/33` > local median at each temperature among fragments with an eligible same-transcript control; (ii) full-transcript `37 °C` `tot10` panel: `0.138` (`39` of `40` `GSE283221` intervals, `51/52` rows, with an exact `TT/TA` match on the 94-transcript panel) and `0.122` (`100` `GSE244125` sites) vs `0.221` (`100` matched random `AA` intervals). Strict short coding: `5/11` sites (`6` rows) share full proposed excised segment with another annotated gene/pseudogene.",
        "items": []
      }
    ]
  },
  {
    "step": 4,
    "name": "Reading across a join",
    "status": "Lung-cell data only",
    "question": "Do ribosomes actually translate across rejoined RNA and stop where the new reading frame predicts?",
    "summary": "In activated lung cells, reading-frame stop positioning and a subtle termination-like footprint length shift survive removing repeated sites and cell-free lysate matches — challenging a blanket \"PCR jackpot\" refutation. However, downstream codon controls weaken the proof, and none of the six insulin joins can be tested by this early-stop assay.",
    "basis": "Indirect evidence in lung cells",
    "gap": "Do ribosomes read through any of the six insulin joins in human beta cells?",
    "reuse": "Changing the filters on the same ribosome readings tests sensitivity, not replication.",
    "review": "The corrected counts refer to distinct contributing runs. The linked reader update still uses earlier labels. The effect estimates are unchanged.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "For",
          "heading": "Where reading stops",
          "text": "At the join, ribosome positions matched stop signals more often than similar instructions to keep reading. Part of the pattern followed a stop one instruction farther along.",
          "full": "**Single-letter stop vs sense codon separation at the join (`+0`) and partial `+3` downstream tracking:** In the broader `P37` exclusive panel at the join (`+0`), all three stop codons sharply beat their exact two-letter sense siblings: **`UGA` `28/30` (`93.3%`) vs `UGG` `1/5` (`20.0%`, one-tailed `p = 0.0014`)** and **`UAA+UAG` `104/118` (`88.1%`) vs `UAC+UAU` `5/11` (`45.5%`, `p = 0.0019`)**. Moving one codon downstream (`+3`), the most common junction offset shifts backward by `3` bases (`15 → 12`), and `UAA+UAG` continues to separate from `UAC+UAU` (`17/22` [`77.3%`] vs `1/9` [`11.1%`]; `11/14` [`78.6%`] vs `1/4` [`25.0%`] after repeat and six-lysate exclusion). In two calibrated `P37` runs (`SRR12651203` and `SRR28560288`, `662,983` ordinary unjoined stops), in-frame joined stops hit the run’s native stop mode `33/49` vs `11/86` controls (`43` vs `42.97` predicted in window).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Claude Conjecture #26",
              "href": "https://conjectures.claude.com/genome-gazing/26"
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
          "heading": "A pause without a stop",
          "text": "Farther along, the ordinary instruction UGG lined up about as often as the stop signal UGA. Some matches also depended on how much RNA was visible on either side.",
          "full": "**Downstream `UGG` (sense) pauses at the same rate as `UGA` (stop), and `+6` sits on read-arm edges:** In the `P37`-only pooled downstream (`+3/+6`) exclusive panel, the normal tryptophan sense codon `UGG` aligned just as often as stop codon `UGA` (**`13/21` [`61.9%`] vs `18/30` [`60.0%`]**, while `UGU`/`UGC` gave `2/29`), and the same `UGA`-vs-`UGG` tie (`14/28` [`50.0%`] vs `11/22` [`50.0%`]) held at `+3` in `P37 + P14` — while after strict repeat + 6-lysate exclusion at `+0`, `0` eligible `UGG` controls remained. At `+6`, `8/10` shared `P37` hits sit at minimum `span = 10` and `2/10` at `span = 11`; requiring `≥12` bases per side leaves `0/7` able to hit.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Pond Critique §5",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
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
          "full": "**Strong reading-frame stop alignment in A549 survives removing every repeated site and all HEK matches:** Across active `P37` ribosome-profiling libraries (`GSE158044`, `GSE244176`), `199/241` (`82.6%`) distinct 27–32 nt `UU/UA` layouts placed an in-frame stop at ribosomal A-site offset `14–16` nt vs `59/234` (`25.2%`) shifted-frame controls (`164/197` vs `56/221` requiring the stop to span the join; `12/12` informative libraries same direction; nested `P9` outside 81 genes `69/88` vs `14/86`). After removing every site repeated across all 51 libraries **and** all `46` matches in the `6` cell-free HEK lysates, immediate-stop alignment holds at **`56/61` (`91.8%`)** vs **`7/19` (`36.8%`)** shifted and **`25/93` (`26.9%`)** sense controls (**`25/92` [`27.2%`]** after removing all `47` matches across all `14` HEK libraries).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "OI-RES-003 §6",
              "href": "/research/islet-gaze-conjecture-26-evidence#6-where-the-ribosome-pauses"
            },
            {
              "label": "Karasik et al., *NAR* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/33556964/"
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
          "position": "Untested",
          "heading": "Relevance to insulin",
          "text": "None of the six insulin gaps creates the early stop this test needs. The islet samples with infection lack comparable ribosome data. A separate inflammation study found no matching pattern.",
          "full": "**None of the six insulin joins (`0/6`) can be tested by this lung-cell early-stop assay (and no enterovirus islet Ribo-seq was available in reviewed cohorts):** Checking `INS` (`ENST00000381330.5`) directly confirms `0/6` `INS` joins create an immediate (`+0`), `+3`, or `+6` stop codon (`[298,391)` and `[332,391)` delete the native stop; `[298,382)` and `[332,382)` sit too close to it). None of the reviewed public cohorts provides enterovirus-infected primary human islet ribosome profiling; the reviewed inflamed beta-cell Ribo-seq cohort (`PRJNA703954`, `IFN-γ + IL-1β`, `6/24` lanes) found `0` `AA`/`AB` footprints (`12 vs 8` `XX`).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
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
          "full": "**Pooled terminating-footprint length extension across active `P37 + P14` runs (`10,000` within-stratum permutations):** Natural terminating ribosomes protect slightly longer footprints (`~+0.3–0.6` nt). Holding `(run, span, start phase, codon split)` fixed across the `21` active `P37 + P14` libraries (`14` `P37` + `7` `P14`; distinct contributing run IDs vary by subset from `13` to `17`, and represent sequencing libraries rather than independent donors; pooled totals do not imply every run is longer), stop-creating footprints are consistently longer than controls: **`+0.436 nt` case-weighted (`p = 0.0008`) / `+0.324 nt` precision-weighted (`p = 0.0031`)** overall (`16` contributing runs); **`+0.579` / `+0.397 nt` (`p = 0.0016` / `0.011`)** in untrimmed reads only (`15` runs); **`+0.455` / `+0.350 nt` (`p = 0.014` / `0.030`)** in strict 51-library singletons excluding the 6 HEK lysates (`14` runs); **`+0.645` / `+0.582 nt` (`p <= 0.0001`)** in aligned `14–16` footprints (`16` runs); and replicated in `AB` motifs (`+0.348 nt`, `p = 0.0030`, `17` runs).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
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
          "position": "Limit",
          "heading": "Which controls count",
          "text": "The length difference weakened against shifted-frame controls. The smaller study gave less certain results for stop positions. Separate tests of how often gaps appeared did not pass correction for multiple comparisons.",
          "full": "**Strict `P14` screen attenuates, out-of-frame length comparison weakens, and library-level Holm tests do not reject at `0.05`:** In deduplicated `P14` (`7/7` pairs after catching identical reads in `SRR28560294`/`SRR33769327`; `OI-RES-003` Table 2 layout count `44/56` vs `14/62`), the separate earlier immediate-stop screen (`44/53` vs `14/49` before filtering) weakened to **`17/22` vs `7/14`** (transcript-resampling 95% range `-5.4` to `+59.3` pp) after requiring a single observation, ordinary flanks in all 6 lysates, no lysate match, and a join-spanning stop. Pooled termination length extension softens against out-of-frame controls alone (`13` contributing runs, `188` vs `109`: `+0.305 nt`, `p = 0.067` cw; `+0.164 nt`, `p = 0.22` pw), `26–34` nt footprints omit shorter `20–23` nt eRF1 conformations, and retrospective 17-test Holm adjustments on library-level rate ratios did not cross `0.05` in either the original family (`P16` Holm `0.125`) or the separate sensitivity family substituting `P14` for `P16` (`P14` Holm `0.250`).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Academic preprint Table 2",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "Context",
          "heading": "Rare sites can be missed",
          "text": "A flu study had very little signal even in ordinary RNA. In another study, limited coverage could explain why none of 38 sites appeared in both types of reading.",
          "full": "**Pond’s third footprint cohort (`GSE101760` flu) zero and direct-RNA `0/38` overlap do not refute A549 translation:** In Pond’s `GSE101760` (`PR8 ΔNS1`) cohort, even matched total RNA (`SRR5859404`, single-end) had only `1` screened `UU/UA` deletion (`3.67`/M vs `240.6`/M in paired `GSE244125`, a descriptive `~66×` drop across layouts), and `0/38` overlap of downstream footprint sites across the four activated whole-RNA libraries of `PRJNA1269731` has an illustrative `43%` chance under transcript-depth-band matching alone — rising to `50%` when also fixing panel and recurrence (median `453` reads vs `16,538` for overlapping sites).",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "GSE101760",
              "href": "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE101760"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Other signs of translation",
          "text": "Three of seven sites appeared in samples with several ribosomes, close to the 2.36 expected from gene depth. Few sites showed a queue, and controls also lined up. A pause alone cannot show that a protein was made.",
          "full": "**No selective enrichment in polysomes, scarce ribosome queues, and non-RNase-L control alignment:** Comparing monosomes vs polysomes across the `7` recurrent nuclear sites in `PRJNA1269731` (all `7` lysate-positive) showed no selective polysome enrichment (`3` vs `2.36` expected, `p = 0.439`), and `MT-CO1` co-sedimented in polysomes. Only `6/282` repeated `P37` site–run groups showed multiple starts (`2` spaced by `3` nt), and non-motif junctions in comparison libraries also showed an immediate alignment bias (`50/60` vs `34/111`), showing that footprint alignment alone cannot prove eRF1 binding, full-length translation, or peptide yield.",
          "sources": [
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            },
            {
              "label": "Pond Critique §5",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "PRJNA1269731",
              "href": "https://www.ncbi.nlm.nih.gov/bioproject/PRJNA1269731"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Separated `A549` Ribo-seq cohorts (`OI-RES-003` Table 2):",
        "text": "",
        "items": [
          "Expanded `P37` (`GSE158044` + `GSE244176`, `14` active vs `8` matched ctrl): rate ratio `161.41×` (`838/295.3M` vs `4/227.5M`, unadjusted `p = 0.00778`; blocked `p = 0.01868`; all 37 `133.55×`); stop alignment `199/241` (`82.6%`) vs `59/234` (`25.2%`); join-spanning `164/197` (`83.2%`) vs `56/221` (`25.3%`). Nested `P9`: `103/120` vs `25/121` (outside-81 tags `69/88` vs `14/86`); `P28`: `99/124` vs `34/116` (`8` layouts overlap, `3` removed per stop arm).",
          "Deduplicated `P14` (`PRJNA1269731` `7/7` pairs after dropping `SRR33769327` duplicate of `SRR28560294` across `130,141,621` ordered reads): `206` vs `6` (`59.36×`, raw `p = 0.0156`, sensitivity 17-test family Holm `0.250` replacing `P16` [`0.125`]); stop alignment `44/56` (`78.6%`) vs `14/62` (`22.6%`); stricter immediate screen `17/22` vs `7/14`; downstream repeat+14-HEK exclusions `20/24` (`+0`), `3/7` (`+3`), `2/4` (`+6`)."
        ]
      },
      {
        "title": "Post-Pond repeat + HEK exclusions (`P37` frameshifting replay):",
        "text": "",
        "items": [
          "Immediate (`+0`): `56/61` (`91.8%`) vs `7/19` (`36.8%`) shifted & `25/93` (`26.9%`) sense (excl. repeats + 6 HEK lysates) / `25/92` (`27.2%`, excl. all 14 HEK libs).",
          "`+3` downstream (excl. repeats + 6 HEK lysates): `15/22` vs `3/6` shifted & `31/106` sense (within-stratum matched `10` vs `20` sense `p = 0.022`, 9-test Holm `0.199`; shifted `1` stratum `p = 0.333`; expanding to all 14 HEK libs leaves cases and shifted unchanged and moves sense to `31/105`). `+6`: `5/10` (`8/10` shared `P37` hits at `span = 10`, `2/10` at `span = 11`; `min_arm ≥ 12` gives `0/7`)."
        ]
      },
      {
        "title": "Codon third-letter checks (separated panels):",
        "text": "",
        "items": [
          "Broader `P37` exclusive `+0` (pre-exclusion): `UGA` `28/30` (`93.3%`) vs `UGG` `1/5` (`20.0%`, one-tailed `p = 0.0014`); `UAA+UAG` `104/118` (`88.1%`) vs `UAC+UAU` `5/11` (`45.5%`, `p = 0.0019`). Post-exclusion (`51`-lib repeats + `6` HEK): `UGA` `11/12`, `0` eligible `UGG`.",
          "`P37`-only pooled downstream (`+3/+6`, exclusive no-double-vote): `UGA` `18/30` (`60.0%`) vs `UGG` `13/21` (`61.9%`), `UGU+UGC` `2/29`.",
          "Combined `P37 + P14` `+3` alone: `UGA` `14/28` (`50.0%`) vs `UGG` `11/22` (`50.0%`); `UAA+UAG` `17/22` (`77.3%`) vs `UAC+UAU` `1/9` (`11.1%`; post-exclusion `11/14` [`78.6%`] vs `1/4` [`25.0%`])."
        ]
      },
      {
        "title": "Pooled terminating-footprint length extension (`10,000` random within-stratum permutations holding `(run, span, phase, f0)` across the `21` active `P37 + P14` runs, two-sided `p`, floor `p <= 0.0001`; distinct contributing run IDs listed per row):",
        "text": "",
        "items": [
          "Main active `AA` (`16` contributing runs [`11` `P37` + `5` `P14`], `103` strata, `264` vs `237`): cw `+0.436 nt` (`p = 0.0008`), pw `+0.324 nt` (`p = 0.0031`).",
          "Untrimmed reads only (`15` contributing runs, `69` strata, `159` vs `143`): cw `+0.579 nt` (`p = 0.0016`), pw `+0.397 nt` (`p = 0.011`).",
          "Strict 51-library singletons excluding 6 HEK lysates (`14` contributing runs, `45` strata, `85` vs `79`): cw `+0.455 nt` (`p = 0.014`), pw `+0.350 nt` (`p = 0.030`).",
          "All aligned `14–16` footprints (`16` contributing runs, `57` strata, `202` vs `128`): cw `+0.645 nt` (`p <= 0.0001`), pw `+0.582 nt` (`p <= 0.0001`).",
          "Remaining `14` contributing runs excluding the 2 calibrated runs (`88` strata, `219` vs `209`): cw `+0.494 nt` (`p <= 0.0001`), pw `+0.366 nt` (`p = 0.0015`). The 2 calibrated runs (`SRR12651203`, `SRR28560288`) under the same pooled `(run, span, phase, f0)` grouping (`15` strata, `45` vs `28`): cw `+0.150 nt` (`p = 0.6617`), pw `+0.059 nt` (`p = 0.893`). Separately, in Astra’s exact-offset 2-run calibrated analysis (`36` vs `21`): `+0.40 nt` (`p = 0.250`).",
          "`AB` replication (`17` contributing runs, `104` strata, `268` vs `325`): cw `+0.348 nt` (`p = 0.0030`), pw `+0.235 nt` (`p = 0.025`).",
          "Against `OOF`-only controls (`13` contributing runs, `67` strata, `188` vs `109`): cw `+0.305 nt` (`p = 0.067`), pw `+0.164 nt` (`p = 0.22`)."
        ]
      }
    ]
  },
  {
    "step": 5,
    "name": "Peptide display",
    "status": "No confirmed match",
    "question": "Are altered insulin or granule peptides made and displayed on beta-cell HLA class I?",
    "summary": "In silico eluted-ligand rank predictions show the insulin joins could encode top-0.5% candidate HLA class I 9-mers with zero exact full-Name matches in a 2.94M-record IEDB snapshot, and stressed beta cells do present other noncanonical HLA-I peptides. However, across 84 human DDA mass-spectrometry searches and a separate viral intestinal HLA-I screen, we found zero confirmed junction peptides.",
    "basis": "Predictions · no confirmed match",
    "gap": "Does a beta cell display a fragment that can only have come from one of these joins?",
    "reuse": "The 84 human searches cover 63 distinct files. Earlier searches also used the same beta-cell datasets as the later Sage searches in Wave 1 (PXD042711) and Wave 2B (PXD045265).",
    "review": "Predicted ranks describe potential display. The search for a database name has a narrower scope than a test of novelty.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "Context",
          "heading": "Predicted fragments",
          "text": "A model ranked 16 short insulin fragments highly for display. Six crossed a proposed join. None of 494 candidate sequences exactly matched a full name in the database snapshot. This search cannot establish novelty.",
          "full": "**Predicted top-0.5% HLA class I eluted-ligand candidates spanning the insulin joins:** Translating the `INS` joins yields `16` distinct 9-mer peptides in the top `0.5%` archived NetMHCpan-4.1 eluted-ligand rank across eight common HLA class I alleles (`21` peptide–allele pairs; rank scores, not measured binding affinity), including **`6` junction-spanning 9-mers** (`5` straddling the first amino acid divergence, e.g., `SLQPFQHLL` on `HLA-A*02:01` at `0.03%`, `QPFQHLLPL` on `HLA-B*07:02` at `0.04%` / `HLA-B*08:01` at `0.08%`, `SLQPLTQPA` on `HLA-A*02:01` at `0.32%`). None of `494` candidate 8–11mers exactly matched the full Name field in `2,935,354` IEDB records (`15 Dec 2026` snapshot — a narrow string check that cannot prove novelty), and `OI-RES-002` catalogued `2,381` predictions (`1,927` distinct fragments; `1,342` crossing a join in at least one prediction) from `25` of `29` indexed joins (`9` insulin joins and `20` other shared positions).",
          "sources": [
            {
              "label": "OI-RES-001 §3.6 (Table 5)",
              "href": "/research/islet-gaze-conjecture-26"
            },
            {
              "label": "OI-RES-002 Appendix A3",
              "href": "/research/islet-gaze-conjecture-26-follow-up"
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
          "text": "Across 84 human searches covering 63 distinct files, no fragment spanning a join was confirmed. The search for backwards joins across 55 human files yielded one weak lead from another gene and two matches to deliberately incorrect sequences.",
          "full": "**Zero confirmed junction-spanning peptides across 84 human DDA searches (`63` distinct files, `250,886` summed 1% PSMs):** Across Wave 1 (`29` viral/beta-cell files, `138,165` novel linear-stitch 8–12mers: `0` targets vs `1` decoy at `1%` `q`; `13:12` at `5%`) and Wave 2 (`55` human files including `34` new beta-cell runs, `77,697` novel `rnl-circ`/granule/`INS` 8–12mers: `0:0` granule/`INS` at `1%` `q`, and only `1` unverified 5-peak `RPL23` reverse-join singleton `GVFLFISVK` vs `2` `RNL_CIRC` decoys at `1%` `q` across all `55` human Wave 2 files [`1:1` within `PXD055862` + `PXD056070`, plus `0:1` in Wave 2A from a `PXD025499` lung-cell control]), **not a single junction peptide was confirmed** (plus `0` hits in `6` separate mouse `NIT-1` files, `PXD041227`).",
          "sources": [
            {
              "label": "OI-RES-003 §10",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
            },
            {
              "label": "Academic preprint Table 5",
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
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "Context",
          "heading": "What the search could detect",
          "text": "Beta cells can display unusual fragments. Researchers detected one from an intact message in another gene in 14 of 16 runs.",
          "full": "**Human beta cells demonstrably present noncanonical alternative-frame peptides on HLA class I:** Independent immunopeptidomics studies confirm that stressed human beta cells display unconventional open reading frames on HLA class I (`INS-DRiP`, `nuORFs`, and `IFN-α`-boosted `HLA-B` alternative antigens; separately, beta cells also generate post-translational hybrid insulin peptides recognized by CD4+ T cells on HLA class II). Our own `Sage` pipeline independently recovered the intact `+1`-frame `CHGA` altORF peptide `GTIRPLGRK` at `1%` global `q` in **`14/16` `ECN90` beta-cell runs** (`PXD045265`: `8/8` `IFN-α`, `6/8` Basal), confirming technical execution on an unconventional beta-cell HLA-I peptide.",
          "sources": [
            {
              "label": "OI-RES-003 §10",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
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
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Rare fragments",
          "text": "The proposed joins are rare. Two could remove the usual stop signal and lead to the loss of the message. Finding a different fragment cannot establish how reliably this search would detect fragments from the six proposed insulin joins.",
          "full": "**Low expected stoichiometry, stop-loss decay (`NSD`), and uncalibrated sensitivity:** Because the candidate RNA joins appear at roughly `~10⁻⁴`–`10⁻⁶` per intact transcript in cDNA, and two major `INS` joins (`298→391`, `332→391`) disrupt the native stop codon (potentially triggering non-stop mRNA decay rather than stable protein output), any resulting polypeptide may be degraded or far below presentation abundance. Detecting `GTIRPLGRK` in `6/8` resting `ECN90` runs confirms pipeline execution on an intact altORF, not detection power for rare junction peptides; likewise, an exact-Name IEDB query cannot prove immunological novelty.",
          "sources": [
            {
              "label": "OI-RES-001 §3.6",
              "href": "/research/islet-gaze-conjecture-26"
            },
            {
              "label": "OI-RES-002 §14",
              "href": "/research/islet-gaze-conjecture-26-follow-up"
            },
            {
              "label": "Academic preprint §3.6",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "Context",
          "heading": "An untested setting",
          "text": "The infected beta-cell study sampled at six hours and recovered few fragments. Deeper studies lacked infection. None of the reviewed studies covered the proposed combination at 24 hours.",
          "full": "**None of the reviewed deep beta-cell HLA-I datasets combined ~24-hour live CVB with `IFN-α` priming:** The sole reviewed live-CVB beta-cell HLA-I dataset (`PXD042711`, `ECN90`) was sampled at `6` hours (earlier than the `24 h` timepoint where primary islet join label counts were highest in our selected CVB4 comparison; no `ECN90` join time-course has been measured) and yielded only `504` total 1% PSMs across five files, while deep `IFN-α`/basal datasets (`PXD045265`, `PXD055862`, `PXD056070`, `PXD045211`) had no enterovirus exposure, and `PXD070471` (`10 h` CVB3) is an intestinal `CaCo-2` model rather than beta cells. Even known low-abundance canonical peptides are frequently missed in untargeted DDA (`63/170` WT-INS in `PXD045211`; `9/24` one-file controls in `PXD070471`).",
          "sources": [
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
          "text": "Studies of infected lung and intestinal cells detected viral or familiar human fragments. No candidate join passed the same threshold for a confirmed match.",
          "full": "**Zero junction peptides at 1% `q` in viral lung/epithelial cells (`MSV000087225`, `PXD025499`) and competitive 10 h CVB3 `CaCo-2` (`PXD070471`):** Even in virus-infected `A549`/`Calu-3` HLA-I datasets where viral peptides were recovered (`59,497` summed 1% PSMs, `42` viral assignments) and in `PXD070471` (`1,033,956` usable spectra, recovering `161/190` known 6-gene controls), competitive target–decoy searching returned **`0` host-junction or `INS` targets at 1% `q`** (`2,953` vs `2,960` pre-cutoff pair winners, `min target q = 1/3`; `0` vs `5` decoys for `INS`).",
          "sources": [
            {
              "label": "OI-RES-003 §10",
              "href": "/research/islet-gaze-conjecture-26-evidence#10-what-an-immune-cell-might-see"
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
        "title": "Archived HLA-I predictions (`OI-RES-001` Table 5):",
        "text": "Archived NetMHCpan-4.1 eluted-ligand ranks (`EL rank ≤ 0.5%`, 8 alleles; not binding-affinity measurements): `29` rows, `21` distinct peptide–allele pairs, `16` distinct 9-mers, `6` crossing a leftmost nucleotide join (`5` straddling first AA divergence). `0` exact whole-field Name matches across `494` 8–11mers in `2,935,354` IEDB records (`15 Dec 2026` snapshot; narrow exact-string check only). `OI-RES-002` Appendix A3: `2,381` predictions (`1,927` distinct fragments; `1,342` crossing a join in at least one prediction) from `25` of `29` indexed joins (`9` insulin + `20` shared positions); paper sequence similarities (`QPFQHLLPL` shares last `6/9` residues with `INS-DRiP`; another shares `8/9` with `Insulin A2–10`) are unvalidated in silico comparisons only.",
        "items": []
      },
      {
        "title": "84-search human `Sage 0.14.7` DDA sweep (`63` distinct files; `21` repeated across waves; `58/63` files with `≥1` match; `250,886` summed 1% target PSMs):",
        "text": "",
        "items": [
          "Wave 1 (`29` files, `138,165` novel `RNL_STITCH` 8–12mers): `MSV000087225` (`12`f, `25,812` PSMs, `0:1` at 1% `q`), `PXD025499` (`6`f, `33,685` PSMs, `0:0`), `PXD036559` (`6`f `A375 Reo TMT`, `13,900` PSMs, `0:0`, Roulstone et al. 2025, PMID `40413207`), `PXD042711` (`5`f `ECN90` CVB `6 h`, `504` PSMs, `0:0`). Total Wave 1: `73,901` PSMs, `130` viral assignments, `0:1` at 1% `q` (`13:12` at 5%).",
          "Wave 2 (`55` human files, `77,697` novel `RNL_CIRC` + granule/`INS` 8–12mers vs `286,089`-protein reference): Wave 2A (`21` repeated files, `47,918` PSMs, `0:1`), Wave 2B `PXD045265` (`16`f `ECN90` Basal/`IFN-α`, `84,181` PSMs, `14/16` intact `+1`-`CHGA` `GTIRPLGRK` [`8/8` `IFN-α`, `6/8` Basal, `8–13` peaks, `5–6` consecutive y-ions], `0:0` junction), and `PXD055862` (`7`f, `14,365` PSMs) + `PXD056070` (`11`f, `30,521` PSMs; combined `18` files, `44,886` PSMs). Within those `18` files, the `RNL_CIRC` target-to-decoy count was `1:1` at `1%` `q`. Both the unverified 5-peak `RPL23` `[126,300) f2` `GVFLFISVK` match and the decoy came from `PXD056070`. Across all `55` human Wave 2 files the count was `1:2`. The second decoy came from a Wave 2A `Calu-3` mock control (`PXD025499`). Total Wave 2: `176,985` PSMs, `0:0` granule/`INS` at 1% `q`, `0` confirmed."
        ]
      },
      {
        "title": "Separate proteomics searches outside the 84 human `Sage` searches",
        "text": "",
        "items": [
          "`PXD045211` (`OI-RES-001` §3.6, untreated primary islets, `2` preparations, `4` peak lists, `675,898` spectra). At score `≥18`, the search recovered `63/170` (`37.1%`) eligible rank-1 WT-INS reference spectra (`0/8` local C-peptide) and `0` candidates/decoys.",
          "`PXD045265` (`OI-RES-002` §14, `16` basal/`IFN-α` `ECN90` MGF files without viral exposure, `573,972` distinct MS2 scans from `693,852` entries). The linked MGF check recovered `78/82` (`95.1%`) unmodified 9-mer wild-type preproinsulin reference peptide–spectrum matches (`P01308`, `7` distinct sequences). `0/401` candidate entries for the six proposed insulin joins passed. The Wave 2B `Sage` search reused this dataset.",
          "`PXD042711` (`OI-RES-002` §§14, 18, `5` files also used in Wave 1). At `5 ppm`, `26/188` ordinary insulin comparisons passed. Of `306` predicted sequences, `280` had a compatible starting mass and `0/1,265` comparisons passed.",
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
    "summary": "Human genetics, studies of pancreatic tissue and clinical trials link antiviral responses to type 1 diabetes. T cells can recognise unusual insulin fragments made by other routes. None of the studies reviewed tested whether T cells recognise fragments from the proposed RNA joins or kill beta cells in response to them.",
    "basis": "Related studies · proposed link untested",
    "gap": "Would T cells recognise one of those fragments, damage beta cells and sustain an attack after infection?",
    "reuse": "The one-year and later trial reports follow the same people. The summaries and individual findings also cite some of the same studies of T cells, viral shedding and donor islets.",
    "review": "The imbalance in RNA letters comes from one mixed sample. Its relationship to inherited risk remains unresolved.",
    "points": [
      {
        "point": 1,
        "left": {
          "position": "Context",
          "heading": "Other insulin fragments",
          "text": "CD8+ T cells can recognise an unusual insulin product. CD4+ T cells can recognise fused insulin fragments. Neither example shows that these RNA joins make immune targets.",
          "full": "**Established precedent that human T1D T cells target both canonical preproinsulin and noncanonical insulin-derived epitopes (distinct CD8+ and CD4+ pathways):** Human cytotoxic **CD8+** T cells recognize conventional preproinsulin epitopes on HLA class I (Skowera et al. 2008) as well as unconventional alternative-reading-frame products such as `INS-DRiP` (Kracht et al. 2017; while predicted join `INS 298→348` enters the same `+2` reading frame, computational frame-shift predictions remain strictly distinct from experimental `INS-DRiP` N-terminal epitope recognition). Separately, pathogenic **CD4+** T cells recognize post-translational hybrid insulin peptides (`HIPs`) formed by peptide fusion on **HLA class II** (Delong et al. 2016). Together, these establish that noncanonical insulin-derived peptides can act as genuine autoimmune targets.",
          "sources": [
            {
              "label": "Skowera et al., *J Clin Invest* (2008)",
              "href": "https://doi.org/10.1172/JCI35449"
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
          "position": "Untested",
          "heading": "The predicted fragments",
          "text": "None of the studies reviewed tested whether T cells recognise fragments made from the proposed RNA joins or kill beta cells in response. Even healthy people can have T cells that recognise some beta-cell fragments.",
          "full": "**No direct test in the studies reviewed.** The studies reported no ELISpot, HLA multimer, TCR repertoire or beta-cell killing results for any proposed `ORIGINS-001` RNase L junction peptide. Gonzalez-Duque et al. (2018) found circulating naïve CD8+ T cells that recognised other beta-cell neoantigens in both healthy donors and people with type 1 diabetes. For the predicted junction peptides, it remains unknown whether specific memory or effector T cells expand in people with the disease or kill infected beta cells at physiological peptide levels.",
          "sources": [
            {
              "label": "Academic preprint §§4.1 & 4.4 (Test 4)",
              "href": "https://doi.org/10.5281/zenodo.25509820"
            },
            {
              "label": "Gonzalez-Duque et al., *Cell Metab* (2018)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/30078552/"
            }
          ]
        }
      },
      {
        "point": 2,
        "left": {
          "position": "Context",
          "heading": "Inherited risk",
          "text": "Genes linked to type 1 diabetes include genes involved in sensing viruses, making insulin and displaying fragments to the immune system. These links make the question worth asking.",
          "full": "**Inherited T1D risk concentrates on viral sensing (`IFIH1`/`TYK2`), insulin (`INS`/`IDDM2`), and HLA antigen presentation:** Human fine-mapping and GWAS establish that loss-of-function variants in `IFIH1` (`MDA5`) protect against T1D, while `TYK2`, `INS`/`IDDM2` (`rs689`/VNTR), HLA class II, and beta-cell-relevant HLA class I loci drive susceptibility (`OAS1` splice polymorphisms alter antiviral enzyme activity, though direct T1D genetic association for `OAS1` is less settled than `IFIH1`/`TYK2`/`HLA`).",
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
              "label": "Onengut-Gumuscu et al., *Nat Genet* (2015)",
              "href": "https://doi.org/10.1038/ng.3245"
            },
            {
              "label": "Chiou et al., *Nature* (2021)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/34012112/"
            },
            {
              "label": "Field et al., *Diabetes* (2005)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/15855350/"
            }
          ]
        },
        "right": {
          "position": "Limit",
          "heading": "Which variant appeared",
          "text": "In one mixed sample, a gap appeared more often with one pair of RNA letters. The difference could arise during copying. We cannot tell whether it relates to inherited diabetes risk.",
          "full": "**Unresolved allele-skew interpretation at `332→391` (`rs3842752`):** In mixed islet library `SRR30167886` (`OI-RES-003` §8), `332→391` occurred `81.2%` on `TA` (`56` vs `13` `CC`, against `49.64%` `TA` in uninterrupted tags and `52.3%` at `298→391`; softening to `19/28` vs `33/60` in the stricter single-observation check). Because no independent donor genotyping is available in that sample — and an external strand-and-haplotype LD reference is still required to link the observed `TA` transcript tags to population-level `INS`/`IDDM2` risk vs protective haplotypes — this skew cannot establish inherited T1D directionality and also remains compatible with an allele-sensitive copying artefact.",
          "sources": [
            {
              "label": "OI-RES-003 §8 (two letters)",
              "href": "/research/islet-gaze-conjecture-26-evidence#two-letters-that-helped-us-tell-the-gaps-apart"
            },
            {
              "label": "Post-Publication Update",
              "href": "/research/islet-gaze-conjecture-26-evidence#post-publication-stress-test-update"
            }
          ]
        }
      },
      {
        "point": 3,
        "left": {
          "position": "Context",
          "heading": "Human studies",
          "text": "Separate studies linked prolonged viral shedding to early signs of autoimmunity and found changes in how islet cells display fragments. In a trial after diagnosis, the treated group had a higher average C-peptide response at one year.",
          "full": "**Enteroviruses and early type 1 diabetes.** Research on this association goes back to studies of viral antibodies (Gamble et al. 1969). In TEDDY, prolonged shedding of enterovirus B in stool preceded the appearance of persistent islet autoantibodies in some children (Vehik et al. 2019). Researchers detected the enteroviral protein VP1 in islets from organ donors with type 1 diabetes (Richardson et al. 2009) and signs of low-grade enterovirus infection, including VP1 and viral RNA, in DiViD biopsies from people recently diagnosed (Krogvold et al. 2015). Rodriguez-Calvo et al. (2025) linked islet VP1 to high HLA class I expression in donors with type 1 diabetes. They also found unusually high islet HLA class I expression in `5` of `9` donors who had several islet autoantibodies but no clinical diabetes. A phase 2 trial of pleconaril and ribavirin found partial preservation of the C-peptide response at one year (Krogvold et al. 2023). Veronese-Paniagua & Millman (2025) reviewed how genetic susceptibility and viral triggers might interact.",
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
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "Other explanations",
          "text": "Virus damage, stress and other immune responses could explain those observations without RNA rejoining. The trial difference was unclear at two and three years. The shedding study could not locate virus in the pancreas.",
          "full": "**Other explanations for the human observations.** Associations with enteroviruses, `IFIH1` and `TYK2` do not establish that RNA rejoining links infection to type 1 diabetes. In human beta cells, interferon-α can increase HLA class I expression, induce endoplasmic reticulum stress and alter mRNA splicing (Colli et al. 2020). In a human cell line, loss of the double-stranded RNA editing enzyme `ADAR1` led to RNase L-dependent cell death (Li et al. 2017). Alternative translation of intact insulin RNA can generate `INS-DRiP` (Kracht et al. 2017), and peptide fusion can generate hybrid insulin peptides (`HIPs`, Delong et al. 2016). Vecchio et al. (2024) found direct beta-cell killing by coxsackievirus B and weak antiviral CD8+ T-cell responses. Burgos-Morales et al. (2026) reported that the virus can evade antiviral CD8+ T cells. The one-year C-peptide difference in DiViD-Intervention (Krogvold et al. 2023) was no longer clear at two and three years (Mynarek et al. 2025). TEDDY did not establish that the virus was in the pancreas or that prolonged shedding predicted progression to clinical diabetes (Vehik et al. 2019).",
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
              "label": "Mynarek et al., *Diabetes Care* (2025)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/39804800/"
            },
            {
              "label": "Vehik et al., *Nat Med* (2019)",
              "href": "https://pubmed.ncbi.nlm.nih.gov/31792456/"
            },
            {
              "label": "OI-RES-002 §12",
              "href": "/research/islet-gaze-conjecture-26-follow-up#12-what-studies-in-people-tell-us"
            }
          ]
        }
      },
      {
        "point": 4,
        "left": {
          "position": "Context",
          "heading": "A rare by-product",
          "text": "An occasional mistake during an antiviral response could matter even if cells never evolved a dedicated repair pathway for this purpose.",
          "full": "",
          "sources": [
            {
              "label": "Pond Critique §2",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "OI-RES-002 §11",
              "href": "/research/islet-gaze-conjecture-26-follow-up#11-why-this-matters-for-type-1-diabetes"
            }
          ]
        },
        "right": {
          "position": "Against",
          "heading": "An evolutionary check",
          "text": "In mammals that lost RNase L, Pond found no clear weakening of natural selection on either of two RNA repair proteins. This argues against a dedicated pathway but leaves room for an occasional by-product. The study did not test T-cell recognition.",
          "full": "**Natural selection in mammals that lost `RNASEL`.** Pond (§2, Figure 1) reported no clear relaxation of selection on the RNA ligase `RTCB` or its cofactor `ZBTB8OS` (`ARCHEASE`). The `RELAX` analysis indicated stronger selection on `RTCB` (`K = 1.505`, `p = 0.0052`). The result for `ZBTB8OS` was inconclusive (`K = 1.049`, `p ≈ 0.697`). Pond also reported stronger selection on `MAP3K20` (`ZAK`, `K = 4.510`, `p = 0.000015`), a kinase that responds to ribosome collisions. The ligase results weigh against an evolutionarily maintained pathway dedicated to generating antigens through RNase L-dependent RNA rejoining. Essential roles in tRNA and `XBP1` splicing also constrain `RTCB`. A rare accidental by-product remains possible. The post did not provide the exact `52` branches, fitted alignments or `RELAX` outputs. We could not uniquely reconstruct the branch list or repeat the fit. This analysis did not test whether human T cells recognise a junction peptide. How a brief infection could sustain autoimmunity after the virus clears also remains unresolved.",
          "sources": [
            {
              "label": "Pond Critique §2",
              "href": "https://spond.github.io/CV.js/blog/2026-12-20-human-rnasel-mrna-religation-conjecture-26.html"
            },
            {
              "label": "OI-RES-002 §11",
              "href": "/research/islet-gaze-conjecture-26-follow-up#11-why-this-matters-for-type-1-diabetes"
            }
          ]
        }
      }
    ],
    "methods": [
      {
        "title": "Evidence boundary:",
        "text": "All Step 6 entries summarize established peer-reviewed human T1D genetics, clinical virology, and autoantigen literature alongside `ORIGINS-001`’s unverified predictions. No new clinical, immunological, or donor-genotyping experiments were performed by OpenIslet.",
        "items": []
      },
      {
        "title": "Clinical & epidemiological caveats:",
        "text": "TEDDY (Vehik et al., *Nat Med* 2019, PMID `31792456`) linked prolonged enterovirus B stool shedding (`>30` days) to persistent islet autoantibodies in genetically susceptible children, not directly to clinical T1D or pancreatic virus. DiViD-Intervention (Krogvold et al., *Nat Med* 2023, PMID `37789144`, `n = 96`) showed higher meal-stimulated C-peptide at 12 months with pleconaril + ribavirin; 3-year follow-up (Mynarek et al., *Diabetes Care* 2025, PMID `39804800`) found differences were no longer clear at 2 and 3 years.",
        "items": []
      },
      {
        "title": "Evolutionary audit (`Pond §2`):",
        "text": "Independent inspection of `882` mammalian assembly labels (`743` taxonomy IDs) found `50` missing alignment labels clustering into `39` pure subtrees (`6` taxonomy IDs had both present and missing assemblies); Pond’s exact `52`-branch list, alignments, and `RELAX` outputs were not published with the blog post, so `RELAX` was not refit.",
        "items": []
      },
      {
        "title": "Stop-gated validation dependency:",
        "text": "Step 6 (T-cell multimer/memory-phenotype/killing assays, `Test 4`) is **strictly gated** behind passing `Test 1` (ex-vivo lysis/RT spike-in timing control, proposed 1–2 weeks) and `Test 2` (native Nanopore direct-RNA `INS` sequencing in stressed human islets / `IFIH1` SC-islets with `RNASEL`-KO and direct rRNA cleavage controls; proposed 2–4 weeks; targeting at least `3–5M` intact `INS` reads/arm per the 23 December update, and ideally `5–10M` per Rev 2.6’s illustrative power table — `58%` at `3M`, `84%` at `5M`, `99%` at `10M` assuming comparable cDNA/native rates, lower if part of the cDNA signal is artefact). **Stopping rule (matching the 23 December Reader update):** If the timing control shows joining is mainly a lab artefact, or if a well-powered native direct-RNA experiment (with confirmed RNase L activity and adequate intact `INS` depth) finds no insulin joins, record a clean negative result and close `ORIGINS-001` without pursuing peptide or T-cell testing; an underpowered or technically inconclusive run does not establish a negative finding. Nothing here alters clinical care or OpenIslet’s `Islet-1` computational `#odds` (`0.0 pp`).",
        "items": []
      }
    ]
  }
];
