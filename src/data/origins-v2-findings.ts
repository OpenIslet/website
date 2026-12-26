// Standalone observations can have a different number of supporting and
// limiting findings. Keep existing paired-source links stable for older readers.
import type { Side } from './origins-dossier.ts';

export const additions: Readonly<Record<string,Side>> = {
  "1.19L": {
    "position": "For",
    "heading": "Table 1",
    "text": "In A549 lung cells, restoring active RNase L gave 27 targeted detections in ribosome-protected material versus none for the inactive enzyme. A broader search gave 115 versus three.",
    "full": "The targeted list came from direct RNA. The two A549 archives came from one laboratory. At 4.5 hours, all-dose contrasts yielded 61 versus one targeted and 292 versus 12 broader detections. Restriction to matched stimuli and standard dose gave 45 versus one and 210 versus 12. These overlapping contrasts test dependence on activity somewhere before recovery. They do not locate the enzyme action in a beta cell.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Table 1",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "1.19R": {
    "position": "Limit",
    "heading": "Table 1 and note",
    "text": "The size of the A549 contrast depends on the denominator and eligibility rules.",
    "full": "The targeted ratio was 126.72 per ordinary coding read and 45.39 per raw read. Neither is per cell. Applying the intended minimum length changed the broader all-dose contrast to 269 versus 11. Do not sum searches or treat counts as numbers of cells.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Table 1 and note",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.82L": {
    "position": "Context",
    "heading": "Direct RNA and supplement S3",
    "text": "A broader 16-run alignment audit gave 1,417 treated observations and 20 comparison observations, including 1,367 distinct treated sites.",
    "full": "These are the same A549 libraries as in the direct RNA analyses. The coding comparison of 353 versus 24 has a different scope. Direct strand measurement limits explanations based solely on a copying skip. A standard added after extraction does not capture earlier events. Library preparation, ligation and alignment remain relevant.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Direct RNA and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.82R": {
    "position": "Limit",
    "heading": "Timing and supplement S3",
    "text": "Rapid denaturing and longer preparations did not clearly differ. Both allow changes early in preparation. No measurement in the reviewed archive families fixed the time of joining.",
    "full": "Frame preservation in a separate RNA surveillance analysis did not follow the simple predicted pattern. Comparisons involving a proposed ligase had residual transcript, low expression of RNASEL or a changing control. No ligase was identified. Neither these checks nor ribosome positions exclude short movement after disruption. With unrestricted late events the guaranteed early fraction is zero. The true fraction is not estimated as zero.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Timing and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#timing"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.77L": {
    "position": "Context",
    "heading": "Figure 3 and supplement S2",
    "text": "In a broader insulin comparison at 24 hours, the excess of positive droplets was 16.70 percentage points at the six sites and 16.65 at other gaps with related ends.",
    "full": "Study A, 205 pairs. Possible differences between the two excess counts ranged from −10 to +9. Excluding the highest signals gave 7.28 and 12.15 points in 111 pairs. At 48 hours the contrasts were 8.18 and 7.09 points in 174 pairs. This is a specificity comparison with a different window from the principal comparison. No subtraction identifies an artefact fraction.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 3 and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#droplets"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.78L": {
    "position": "For",
    "heading": "RPL28 and supplement S3",
    "text": "Three RPL28 boundary pairs in directly read A549 RNA also occurred in a separate human cell extract study. Two are detailed in the main text, with a third in the supplement.",
    "full": "At 234 → 272, 235 → 274 and 234 → 274, activated versus comparison counts were 6/0, 7/0 and 3/0. Extract counts with full-length versus inactive construct were 9/2, 39/2 and 36/1 respectively. The second site is outside the narrow motif. The extract system retains endogenous enzyme. These overlaps show one possible late route, without dating any A549 or insulin molecule.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · RPL28 and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#timing"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.79L": {
    "position": "For",
    "heading": "Figure 3, methods and supplement S2",
    "text": "Every maximum-size selection within matched strata gave 35–52 extra positive droplets among 296 pairs in study A and 14–19 among 89 pairs in B at 24 hours.",
    "full": "The inputs are E2.40a and E2.41a. For four unambiguous gaps, differences were +6.42 to +9.80 and +7.87 to +13.48 percentage points. These are ranges across feasible selections within two preparations. They do not measure variation across donors. The tag rate per readable opportunity increased at each site in both.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 3, methods and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#droplets"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.79R": {
    "position": "Limit",
    "heading": "Supplement S2",
    "text": "Timing and quality selection matter. At 48 hours in study B, neither 34 retained high-signal nor nine retained low-signal droplets had a detection.",
    "full": "Of 137 high-signal droplets excluded by the mitochondrial criterion, 20 were positive. Matching on other gaps in a different comparison substantially narrows the contrast and could remove a shared biological response. The comparison in E2.77a tests specificity, not the same estimand.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#droplets"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.80L": {
    "position": "Context",
    "heading": "Reader analysis and supplement S2",
    "text": "A seven-donor reconstruction found the 59-base gap in six exposed donors and two controls. Counts for the other five combined rose across the 11 comparisons in this reconstruction.",
    "full": "The 21 runs represent 15 samples and 11 within-donor comparisons across two archives. Shared donors and the overlapping material in E2.49a and E2.49b limit independent replication. Site sharing and an increase in total counts are distinct outcomes.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Reader analysis and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#genetics"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.80R": {
    "position": "Limit",
    "heading": "Reader analysis and supplement S2",
    "text": "Mean shared-site counts were 79.89 versus 48.16 after equalising tag counts and 60.96 versus 58.97 after matching expected site diversity.",
    "full": "The latter one-sided label-swap comparison gave about 0.164 over 128 configurations. These procedures equalise different quantities, reuse donors and did not reproduce the originally reported 52.2 versus 42.5.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Reader analysis and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#genetics"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.81L": {
    "position": "For",
    "heading": "Figure 4 and supplement S2",
    "text": "At position 400, the single-marker recount gave 47 of 55 tags with the 59-base gap against 63 of 115 with the 93-base gap.",
    "full": "The two fractions reproduce the reader analysis in one informative library. The nearby marker tracked with it. E2.57a and E2.58a count paired markers under different inclusion rules in the same material. These are not three donors or interchangeable denominators. Copying, RNA structure and linked variation remain possible.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 4 and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#genetics"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "3.16L": {
    "position": "Context",
    "heading": "Reverse order",
    "text": "In primary human islets, a reverse-order insulin boundary at 348 → 49 had two observations. One remained under the stricter quality criterion.",
    "full": "This is a distinct primary-islet observation, separate from the two beta-cell line candidates in 3.7. Reverse order is compatible with a ring or an open-ended molecule.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Reverse order",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "3.16R": {
    "position": "Limit",
    "heading": "Reverse order",
    "text": "In separate resting islet material the same reverse site was absent with and without RNase R under the stringent rule. The six forward sites together fell from three observations to one.",
    "full": "Low counts limit sensitivity. Resistance to digestion alone cannot distinguish a ring from structured linear RNA or incomplete digestion. This comparison does not measure circularity in the exposed beta-cell line.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Reverse order",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.22R": {
    "position": "Context",
    "heading": "Supplement S3",
    "text": "A separate exploratory screen of 18 ribosome profiling libraries in PRJNA1269731 gave 21 versus two reported unique tags.",
    "full": "These counts do not establish position, timing or the identity of a product. They are separate from the 34-run downstream analysis and related to the direct RNA project.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#timing"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.21L": {
    "position": "For",
    "heading": "Figure 5 and supplement S3",
    "text": "Among 271 eligible A549 arrangements, 49 predicted the first stop at one of two downstream positions. In 25 cases the inferred ribosome position agreed at the first and in 22 at the second. Two fell one codon short.",
    "full": "This is agreement in 47 of 49 selected layouts. The other 222 predicted later or absent stops. The stricter exclusion screen retained 13 and 12 diagonal matches without an off-diagonal observation. This is a downstream position test, distinct from the earlier shifted-frame test or the earlier 33 of 49 calculation.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 5 and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#decoding"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.21R": {
    "position": "Limit",
    "heading": "Figure 6 and supplement S3",
    "text": "Three runs contributed 38 of the 49 layouts. Expected agreement rose from 39 to 44 to 45 under closer matching. Only four layouts could vary in the closest 49-layout comparison.",
    "full": "The corresponding nominal one-sided probabilities were 0.002604, 0.125 and 0.25. With all 271, expected agreements were 29.48, 37.70 and 43.50. Twelve could vary under the closest match there, with nominal probability 0.03125. These are related conditional tests of the same 47 agreements. Selection, clustering, recovery of particular ends and uncertain offsets limit interpretation. Brief reading after disruption could still generate positional agreement.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 6 and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#timing"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.22L": {
    "position": "Context",
    "heading": "Beta-cell model",
    "text": "Ribosome-associated RNA from a beta-cell line included two forward 298 → 391 calls and two reverse 391 → 49 calls after stimulation, with none of either in controls.",
    "full": "The two types of call are distinct. Capture did not locate a ribosome relative to either join. The 34 A549 libraries yielded no retained insulin marker signal.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Beta-cell model",
        "href": "https://openislet.org/research/origins-001/v2#decoding"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "5.17L": {
    "position": "Limit",
    "heading": "Supplement S4",
    "text": "The later inventory included 3,203,410 spectra. It overlaps the earlier 63-file set, and coverage varies with HLA type, abundance and recovery.",
    "full": "Five archives accounted for 3,035,652 spectra in 69 runs. The balance is the same 167,758 in E5.9a. The inventory excludes PXD070471. It is neither a count of independent tests nor a sensitivity estimate for rare products. An alternative digestion screen did not resolve unobservable candidates under the stated criteria.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Supplement S4",
        "href": "https://openislet.org/research/origins-001/v2#immune"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "5.17R": {
    "position": "Context",
    "heading": "Supplement S4",
    "text": "A permissive INS-205 assignment in PXD045265 appeared in one of four treated and none of four baseline measurements. It did not survive symmetric identification requirements.",
    "full": "Conventional products from the same source can also show large fold changes. This separate candidate did not identify a fragment specific to one of the six gaps.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Supplement S4",
        "href": "https://openislet.org/research/origins-001/v2#immune"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "5.18L": {
    "position": "Context",
    "heading": "Figure 7 and supplement S4",
    "text": "Two spectra attributed to CHGA-204 in PXD055862 were better explained by ordinary oxidised chromogranin A. Neither scan added a backbone position beyond that model.",
    "full": "Both came from one acquisition. In an eight-model comparison the ordinary model covered all ten positions in both scans, with two and three exclusive positions respectively. A minor mixed component is possible. This removes a specific alternative assignment. It is a different protein from insulin and a different dataset from the PXD056070 reverse-order lead in E5.14a. It cannot refute all join products.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 7 and supplement S4",
        "href": "https://openislet.org/research/origins-001/v2#immune"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  }
};

// Preserve the earlier source alongside each qualification in the second edition.
const qualifications: Readonly<Record<string, Pick<Side, 'full' | 'sources'>>> = {
  "1.11L": {
    "full": "In the same 16 contrasts, the median ratios for OAS1, RNASEL and insulin were 2.13, 1.77 and 0.39. Two batches shared one genetic background. These are measurements of transcript abundance, without a measure of cutting or a joint genotype-by-exposure test across people.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 4 and supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#genetics"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "1.15R": {
    "full": "A shared preparation effect is another explanation. Subtracting the preferred ribosomal-gap comparison in matched strata left an interval including zero in each study. That comparison and within-droplet co-occurrence ask different questions.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Supplement S2",
        "href": "https://openislet.org/research/origins-001/v2#droplets"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "2.50R": {
    "full": "These are the same 20 non-insulin boundary matches carried into v2. A common vulnerable position or abundant message can contribute to recurrence. The match cannot date an insulin join.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Repeated boundaries",
        "href": "https://openislet.org/research/origins-001/v2#sites"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "3.14L": {
    "full": "The primary-islet comparison at E3.16a and E3.16b is a separate observation. A reverse-order call cannot by itself establish topology.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Reverse order",
        "href": "https://openislet.org/research/origins-001/v2#rnase-l"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.6R": {
    "full": "E4.21a and E4.21b address downstream stop position separately. Overlap in source material means their results cannot be treated as independent replication of this frame comparison.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Figure 5",
        "href": "https://openislet.org/research/origins-001/v2#decoding"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "4.19R": {
    "full": "For the six simple gaps and the annotated start, none predicts a first stop at +1 or +2. Four have no stop in the reference remainder. The 84-base and 16-base gaps give +3 and +33 respectively. This checks the geometry of this test only.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Stop distances and supplement S3",
        "href": "https://openislet.org/research/origins-001/v2#decoding"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "5.4R": {
    "full": "The 16 shortlisted candidates generated 21 proposed fragment–HLA combinations. The six crossing a boundary are a subset of the 16. These are predictions carried forward from the first report.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Predictions and observed spectra",
        "href": "https://openislet.org/research/origins-001/v2#immune"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  },
  "5.9L": {
    "full": "The focused ECN90 reanalysis covered 167,758 fragmentation spectra across those five acquisitions from three preparations. No accepted insulin junction match was identified. This overlaps earlier searches.",
    "sources": [
      {
        "label": "ORIGINS-001 v2 · Immune products and supplement S4",
        "href": "https://openislet.org/research/origins-001/v2#immune"
      },
      {
        "label": "ORIGINS-001 v2 · article and technical supplement",
        "href": "https://doi.org/10.5281/zenodo.25668704"
      }
    ]
  }
};

export function withQualification(key:string, original:Side):Side {
  const detail=qualifications[key];
  return detail ? {...original,full:detail.full,sources:[...original.sources,...detail.sources]} : original;
}
