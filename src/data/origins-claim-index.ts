// Ordered editorial groupings. Existing keys retain their original source numbers.
export const claimIndex: {id:string;claim:string;for:string[];against:string[];notes:string[];related:string[]}[] = [
  {
    "id": "1",
    "claim": "RNase L cuts RNA in human beta cells during the infections studied.",
    "for": [],
    "against": [],
    "notes": [
      "1.1R",
      "1.3R",
      "1.6R",
      "1.7R",
      "1.8R"
    ],
    "related": [
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "1.5",
      "1.6",
      "1.7",
      "1.8"
    ]
  },
  {
    "id": "1.1",
    "claim": "Viral RNA can activate RNase L in human cells.",
    "for": [
      "1.1L",
      "1.6L"
    ],
    "against": [],
    "notes": [
      "1.7L"
    ],
    "related": [
      "1.3"
    ]
  },
  {
    "id": "1.2",
    "claim": "Gaps with the expected letters increase consistently across human islet samples after B4 exposure.",
    "for": [
      "1.2L",
      "1.12L",
      "1.14L"
    ],
    "against": [
      "1.2R"
    ],
    "notes": [
      "1.12R",
      "1.14R"
    ],
    "related": [
      "1.6",
      "1.7"
    ]
  },
  {
    "id": "1.3",
    "claim": "Disabling RNase L reduces the gap pattern in the cell lines studied.",
    "for": [
      "1.3L",
      "1.8L",
      "1.19L"
    ],
    "against": [],
    "notes": [
      "1.9L",
      "1.9R",
      "1.19R"
    ],
    "related": []
  },
  {
    "id": "1.4",
    "claim": "In the stem-cell comparison, the IFIH1 risk variant was associated with a higher share of antiviral messages.",
    "for": [
      "1.4L",
      "1.10L",
      "1.11L"
    ],
    "against": [],
    "notes": [
      "1.4R",
      "1.10R",
      "1.11R"
    ],
    "related": []
  },
  {
    "id": "1.5",
    "claim": "Non-viral stress increased the six insulin gaps in whole islets.",
    "for": [],
    "against": [
      "1.5L"
    ],
    "notes": [],
    "related": [
      "1.8",
      "2.18"
    ]
  },
  {
    "id": "1.6",
    "claim": "In one B4 islet sample, the share of insulin cDNA ends just after UA rose with the viral signal.",
    "for": [
      "1.13L"
    ],
    "against": [],
    "notes": [
      "1.13R"
    ],
    "related": []
  },
  {
    "id": "1.7",
    "claim": "Insulin gaps and gaps in messages for making ribosomes appeared together more often than expected.",
    "for": [
      "1.15L",
      "1.16L",
      "1.17L",
      "1.18L"
    ],
    "against": [],
    "notes": [
      "1.15R",
      "1.16R",
      "1.17R",
      "1.18R"
    ],
    "related": []
  },
  {
    "id": "1.8",
    "claim": "Chemical stress increased the combined gap count in isolated cell nuclei.",
    "for": [
      "1.5R"
    ],
    "against": [],
    "notes": [],
    "related": [
      "1.5",
      "2.19"
    ]
  },
  {
    "id": "2",
    "claim": "The RNA joins formed inside living cells, including insulin RNA in human beta cells.",
    "for": [],
    "against": [
      "2.18L"
    ],
    "notes": [
      "2.16L",
      "2.16R",
      "2.17R",
      "2.56L",
      "2.56R",
      "2.68L",
      "2.68R",
      "2.18R",
      "3.10L",
      "3.10R",
      "4.15L",
      "4.15R",
      "2.82L",
      "2.82R"
    ],
    "related": [
      "2.1",
      "2.2",
      "2.3",
      "2.4",
      "2.5",
      "2.6",
      "2.7",
      "2.8",
      "2.9",
      "2.10",
      "2.11",
      "2.12",
      "2.13",
      "2.14",
      "2.15",
      "2.16",
      "2.17",
      "2.18",
      "2.19",
      "2.20",
      "2.21",
      "2.22",
      "2.23"
    ]
  },
  {
    "id": "2.1",
    "claim": "Activating the antiviral response increased gaps with the expected ends in lung-cell RNA.",
    "for": [
      "2.1L",
      "2.7R",
      "2.8L",
      "2.9L",
      "2.11L",
      "2.12L",
      "2.13L",
      "2.14L",
      "2.15L"
    ],
    "against": [],
    "notes": [
      "2.7L",
      "2.8R",
      "2.9R",
      "2.10L",
      "2.10R",
      "2.11R",
      "2.12R",
      "2.13R",
      "2.14R",
      "2.15R"
    ],
    "related": [
      "2.7",
      "2.21"
    ]
  },
  {
    "id": "2.2",
    "claim": "The six insulin gaps were more frequent in the two main virus-exposed islet samples than in controls.",
    "for": [
      "2.2L",
      "2.22L",
      "2.23L",
      "2.24L",
      "2.26L",
      "2.27L",
      "2.28L",
      "2.29L"
    ],
    "against": [],
    "notes": [
      "2.2R",
      "2.19L",
      "2.19R",
      "2.20L",
      "2.20R",
      "2.21L",
      "2.21R",
      "2.22R",
      "2.23R",
      "2.24R",
      "2.26R",
      "2.27R",
      "2.28R",
      "2.29R",
      "2.32L",
      "2.32R"
    ],
    "related": [
      "2.10",
      "2.11",
      "2.12",
      "2.14"
    ]
  },
  {
    "id": "2.3",
    "claim": "Direct RNA studies consistently found more gaps with viral infection across cell types.",
    "for": [
      "2.3L"
    ],
    "against": [
      "2.3R",
      "2.76L"
    ],
    "notes": [
      "2.76R"
    ],
    "related": [
      "2.20",
      "2.21"
    ]
  },
  {
    "id": "2.4",
    "claim": "Insulin gaps occur alongside a wider pattern of gaps in beta-cell RNA copies.",
    "for": [
      "2.4L"
    ],
    "against": [],
    "notes": [
      "2.4R",
      "2.77L"
    ],
    "related": [
      "1.7",
      "2.17",
      "2.11"
    ]
  },
  {
    "id": "2.5",
    "claim": "No single predicted fold of insulin RNA explains all six gaps during copying.",
    "for": [
      "2.5L"
    ],
    "against": [],
    "notes": [
      "2.5R"
    ],
    "related": [
      "2.15"
    ]
  },
  {
    "id": "2.6",
    "claim": "Stem-cell-derived beta-like cells express RNA for RTCB, an enzyme that can rejoin ends of the kind RNase L leaves.",
    "for": [
      "2.6L"
    ],
    "against": [],
    "notes": [
      "2.6R"
    ],
    "related": []
  },
  {
    "id": "2.7",
    "claim": "Some gaps found in lung cells also occur in cell-free samples.",
    "for": [
      "2.1R",
      "2.78L"
    ],
    "against": [],
    "notes": [
      "2.17L"
    ],
    "related": [
      "2.1",
      "2.22",
      "4.2"
    ]
  },
  {
    "id": "2.8",
    "claim": "In one donor’s beta cells, gap rates across genes were higher after B3 exposure than with water or a virus mimic.",
    "for": [
      "2.30L",
      "2.31L",
      "2.33L"
    ],
    "against": [],
    "notes": [
      "2.25L",
      "2.25R",
      "2.30R",
      "2.31R",
      "2.33R"
    ],
    "related": [
      "2.9",
      "2.10"
    ]
  },
  {
    "id": "2.9",
    "claim": "Among B3-exposed beta cells, a stronger viral signal was linked to a higher gap rate across genes.",
    "for": [
      "2.34L",
      "2.35L",
      "2.36L"
    ],
    "against": [],
    "notes": [
      "2.34R",
      "2.35R",
      "2.36R"
    ],
    "related": [
      "2.10"
    ]
  },
  {
    "id": "2.10",
    "claim": "The B3 signal persisted at both time points after matching droplets for other insulin gaps.",
    "for": [],
    "against": [
      "2.38R"
    ],
    "notes": [
      "2.37L",
      "2.37R",
      "2.38L"
    ],
    "related": [
      "2.11",
      "2.17"
    ]
  },
  {
    "id": "2.11",
    "claim": "Within B3 and B4 samples, the six insulin gaps were consistently more frequent with stronger viral signals.",
    "for": [
      "2.39L",
      "2.40L",
      "2.41L",
      "2.42L",
      "2.79L"
    ],
    "against": [
      "2.39R"
    ],
    "notes": [
      "2.40R",
      "2.41R",
      "2.42R",
      "2.79R"
    ],
    "related": [
      "2.10",
      "2.12",
      "2.4"
    ]
  },
  {
    "id": "2.12",
    "claim": "Increases in insulin gaps were consistent across islet donors in the B3 and B4 studies.",
    "for": [
      "2.44L"
    ],
    "against": [
      "2.47L"
    ],
    "notes": [
      "2.44R",
      "2.45L",
      "2.45R",
      "2.46L",
      "2.47R",
      "2.48L",
      "2.48R",
      "2.49L",
      "2.46R",
      "2.49R",
      "2.43L",
      "2.43R",
      "2.80L",
      "2.80R"
    ],
    "related": [
      "2.2",
      "2.11"
    ]
  },
  {
    "id": "2.13",
    "claim": "Some gap positions outside insulin appeared in both islet copies and lung RNA read directly.",
    "for": [
      "2.50L",
      "2.51L",
      "2.52L"
    ],
    "against": [],
    "notes": [
      "2.50R",
      "2.51R",
      "2.52R",
      "2.53L",
      "2.53R"
    ],
    "related": []
  },
  {
    "id": "2.14",
    "claim": "Direct readings detected the proposed insulin joins in beta cells without viral exposure.",
    "for": [],
    "against": [
      "2.54L",
      "2.55L"
    ],
    "notes": [
      "2.54R",
      "2.55R"
    ],
    "related": []
  },
  {
    "id": "2.15",
    "claim": "One RNA variant was more common with the 59-letter gap than with the 93-letter gap in one sample.",
    "for": [
      "2.57L",
      "2.81L"
    ],
    "against": [],
    "notes": [
      "2.57R",
      "2.58L",
      "2.58R",
      "2.60L",
      "2.60R",
      "2.59L",
      "2.59R"
    ],
    "related": [
      "2.5",
      "1.7"
    ]
  },
  {
    "id": "2.16",
    "claim": "In the early broad searches, the gap rate rose after B4 exposure or inflammatory signals.",
    "for": [],
    "against": [
      "2.61L",
      "2.62R",
      "2.63L"
    ],
    "notes": [
      "2.61R",
      "2.62L",
      "2.63R"
    ],
    "related": []
  },
  {
    "id": "2.17",
    "claim": "Gaps in messages linked to insulin storage were more common after B4 exposure or a virus mimic.",
    "for": [
      "2.64L",
      "2.65L",
      "2.66L",
      "2.67L"
    ],
    "against": [],
    "notes": [
      "2.64R",
      "2.65R",
      "2.66R",
      "2.67R"
    ],
    "related": [
      "2.10"
    ]
  },
  {
    "id": "2.18",
    "claim": "The six insulin gaps appeared more often in whole islets under stress without a virus.",
    "for": [],
    "against": [
      "2.69L"
    ],
    "notes": [
      "2.69R",
      "2.70L",
      "2.70R"
    ],
    "related": [
      "1.5",
      "2.19"
    ]
  },
  {
    "id": "2.19",
    "claim": "In one comparison of RNA copies from cell nuclei, the total count of insulin gaps rose under stress.",
    "for": [
      "2.71L"
    ],
    "against": [],
    "notes": [
      "2.71R",
      "2.72L",
      "2.72R"
    ],
    "related": [
      "1.8",
      "2.18"
    ]
  },
  {
    "id": "2.20",
    "claim": "Direct RNA readings in the intestinal and flu studies matched a preselected list of joins.",
    "for": [
      "2.73L",
      "2.74L"
    ],
    "against": [],
    "notes": [
      "2.73R",
      "2.74R"
    ],
    "related": []
  },
  {
    "id": "2.21",
    "claim": "The lung-cell gap pattern persisted under different matching rules in a separate study.",
    "for": [],
    "against": [
      "2.75R"
    ],
    "notes": [
      "2.75L"
    ],
    "related": [
      "2.3"
    ]
  },
  {
    "id": "2.22",
    "claim": "The mixed samples contained more human–mouse joins than the comparison model predicted.",
    "for": [
      "4.16L"
    ],
    "against": [],
    "notes": [
      "4.16R"
    ],
    "related": [
      "2.7"
    ]
  },
  {
    "id": "2.23",
    "claim": "Mammals evolved a dedicated pathway to rejoin RNA after RNase L cuts it.",
    "for": [],
    "against": [
      "6.4R"
    ],
    "notes": [
      "6.4L"
    ],
    "related": []
  },
  {
    "id": "3",
    "claim": "The excised RNA pieces form closed rings.",
    "for": [],
    "against": [],
    "notes": [
      "3.2R",
      "3.15L",
      "3.15R",
      "3.1R",
      "3.12R",
      "3.16L",
      "3.16R"
    ],
    "related": [
      "3.1",
      "3.2",
      "3.3",
      "3.4",
      "3.5",
      "3.6",
      "3.7"
    ]
  },
  {
    "id": "3.1",
    "claim": "Reverse-order readings were more frequent in lung cells with the antiviral response active.",
    "for": [
      "3.1L",
      "3.6L",
      "3.7L"
    ],
    "against": [],
    "notes": [
      "3.6R",
      "3.7R",
      "3.8L",
      "3.8R"
    ],
    "related": [
      "3.4",
      "3.5",
      "3.6"
    ]
  },
  {
    "id": "3.2",
    "claim": "In activated HeLa cells, reverse-order readings with the expected ends clustered in RNA without a tail.",
    "for": [
      "3.2L",
      "3.11L",
      "3.12L"
    ],
    "against": [],
    "notes": [
      "3.11R"
    ],
    "related": []
  },
  {
    "id": "3.3",
    "claim": "A lab-grown beta-cell line showed higher rates of reverse-order readings after exposure to a virus or a virus mimic.",
    "for": [
      "3.3L",
      "3.9L"
    ],
    "against": [],
    "notes": [
      "3.9R"
    ],
    "related": [
      "3.7"
    ]
  },
  {
    "id": "3.4",
    "claim": "The ends of the missing RNA pieces are predicted to fold together unusually often.",
    "for": [],
    "against": [
      "3.4R"
    ],
    "notes": [
      "3.4L"
    ],
    "related": [
      "3.1"
    ]
  },
  {
    "id": "3.5",
    "claim": "The longer reverse-order readings in the follow-up check had matching forward gaps in the same sample.",
    "for": [],
    "against": [
      "3.5R"
    ],
    "notes": [
      "3.5L"
    ],
    "related": [
      "3.1"
    ]
  },
  {
    "id": "3.6",
    "claim": "Each of the 11 short RNA pieces in the stricter check can be traced to a single source gene.",
    "for": [],
    "against": [
      "3.13R"
    ],
    "notes": [
      "3.13L"
    ],
    "related": [
      "3.1"
    ]
  },
  {
    "id": "3.7",
    "claim": "The two possible backwards insulin joins in the beta-cell line match gaps among the six seen in human islets.",
    "for": [],
    "against": [
      "3.3R",
      "3.14R"
    ],
    "notes": [
      "3.14L"
    ],
    "related": [
      "3.3",
      "4.5"
    ]
  },
  {
    "id": "4",
    "claim": "Ribosomes read across rejoined RNA and stop where the new reading frame predicts.",
    "for": [],
    "against": [
      "4.4R"
    ],
    "notes": [
      "4.2R",
      "4.4L",
      "4.5R",
      "4.9L",
      "4.9R",
      "4.17L",
      "4.17R",
      "4.18L",
      "4.18R",
      "4.22R"
    ],
    "related": [
      "4.1",
      "4.2",
      "4.3",
      "4.4",
      "4.5",
      "4.6"
    ]
  },
  {
    "id": "4.1",
    "claim": "In lung cells, ribosome positions aligned better with stops in the expected frame than in a shifted frame.",
    "for": [
      "4.2L",
      "4.6L",
      "4.7L",
      "4.8L"
    ],
    "against": [],
    "notes": [
      "4.5L",
      "4.6R",
      "4.7R",
      "4.8R"
    ],
    "related": [
      "4.2",
      "4.3",
      "4.5"
    ]
  },
  {
    "id": "4.2",
    "claim": "At and just beyond a join, ribosome positions distinguish stop signals from similar instructions to keep reading.",
    "for": [
      "4.1L",
      "4.10L",
      "4.11L",
      "4.21L"
    ],
    "against": [
      "4.1R",
      "4.11R"
    ],
    "notes": [
      "4.10R",
      "4.12L",
      "4.12R",
      "4.21R"
    ],
    "related": [
      "4.1",
      "2.7"
    ]
  },
  {
    "id": "4.3",
    "claim": "Ribosomes protected slightly longer RNA fragments at predicted stops than at comparison positions.",
    "for": [
      "4.3L",
      "4.13L"
    ],
    "against": [],
    "notes": [
      "4.3R",
      "4.13R"
    ],
    "related": []
  },
  {
    "id": "4.4",
    "claim": "The flu study showed signs of ribosomes reading across RNA joins.",
    "for": [],
    "against": [
      "4.14L"
    ],
    "notes": [
      "4.14R"
    ],
    "related": []
  },
  {
    "id": "4.5",
    "claim": "The early-stop test used in lung cells can assess whether ribosomes read across the six insulin joins.",
    "for": [],
    "against": [
      "4.19R"
    ],
    "notes": [
      "4.19L",
      "4.22L"
    ],
    "related": [
      "4.6",
      "3.7"
    ]
  },
  {
    "id": "4.6",
    "claim": "Gaps in human islet RNA created new stop signals unusually often given the sequence of letters.",
    "for": [],
    "against": [
      "4.20R"
    ],
    "notes": [
      "4.20L"
    ],
    "related": []
  },
  {
    "id": "5",
    "claim": "Beta cells display fragments made from the proposed RNA joins on HLA class I.",
    "for": [],
    "against": [],
    "notes": [
      "5.2R"
    ],
    "related": [
      "5.1",
      "5.2",
      "5.3",
      "5.4",
      "5.5",
      "5.6"
    ]
  },
  {
    "id": "5.1",
    "claim": "Some insulin fragments that cross a proposed join rank highly for display on HLA class I.",
    "for": [
      "5.1L",
      "5.4L"
    ],
    "against": [],
    "notes": [
      "5.4R",
      "5.5L",
      "5.5R"
    ],
    "related": [
      "5.4",
      "5.5"
    ]
  },
  {
    "id": "5.2",
    "claim": "One of the three additional insulin gaps preserves the reading frame.",
    "for": [
      "5.6L"
    ],
    "against": [],
    "notes": [
      "5.6R"
    ],
    "related": []
  },
  {
    "id": "5.3",
    "claim": "Beta cells can display an unusual fragment made from an intact RNA message.",
    "for": [
      "5.2L"
    ],
    "against": [],
    "notes": [
      "5.13L",
      "5.13R"
    ],
    "related": [
      "6.1"
    ]
  },
  {
    "id": "5.4",
    "claim": "Islet or beta-cell searches detected fragments crossing the proposed insulin joins.",
    "for": [],
    "against": [
      "5.7L",
      "5.8L",
      "5.9L"
    ],
    "notes": [
      "5.3L",
      "5.7R",
      "5.8R",
      "5.9R",
      "5.17L",
      "5.17R"
    ],
    "related": [
      "5.1",
      "5.5",
      "5.6"
    ]
  },
  {
    "id": "5.5",
    "claim": "Some matches in the 84 human searches are genuine fragments crossing RNA joins.",
    "for": [],
    "against": [
      "5.1R",
      "5.12L",
      "5.12R",
      "5.14L",
      "5.14R"
    ],
    "notes": [
      "5.10L",
      "5.10R",
      "5.11L",
      "5.11R",
      "5.18L"
    ],
    "related": [
      "5.4",
      "5.6"
    ]
  },
  {
    "id": "5.6",
    "claim": "Searches in infected lung or intestinal cells confirmed a fragment crossing an RNA join.",
    "for": [],
    "against": [
      "5.3R",
      "5.15L"
    ],
    "notes": [
      "5.15R",
      "5.16L",
      "5.16R"
    ],
    "related": [
      "5.4",
      "5.5"
    ]
  },
  {
    "id": "6",
    "claim": "T cells recognise these particular fragments and drive beta-cell loss in type 1 diabetes.",
    "for": [],
    "against": [],
    "notes": [
      "6.1R",
      "6.2L",
      "6.2R",
      "6.12L",
      "6.12R",
      "6.3L",
      "6.3R"
    ],
    "related": [
      "6.1",
      "6.2",
      "6.3",
      "6.4",
      "6.5",
      "2.15",
      "5.4"
    ]
  },
  {
    "id": "6.1",
    "claim": "Human T cells can recognise unusual insulin products made by other routes.",
    "for": [
      "6.1L"
    ],
    "against": [],
    "notes": [
      "6.5L",
      "6.5R"
    ],
    "related": [
      "6.2",
      "5.3"
    ]
  },
  {
    "id": "6.2",
    "claim": "Some predicted fragments share part of their sequence with known insulin products.",
    "for": [
      "6.6L",
      "6.7L"
    ],
    "against": [],
    "notes": [
      "6.6R",
      "6.7R"
    ],
    "related": [
      "6.1",
      "5.1"
    ]
  },
  {
    "id": "6.3",
    "claim": "Prolonged enterovirus B shedding in children at risk is linked to early islet autoimmunity.",
    "for": [
      "6.8L"
    ],
    "against": [],
    "notes": [
      "6.8R"
    ],
    "related": [
      "6.4",
      "6.5"
    ]
  },
  {
    "id": "6.4",
    "claim": "Islet HLA class I can be high in donors with autoantibodies but no clinical diabetes.",
    "for": [
      "6.9L"
    ],
    "against": [],
    "notes": [
      "6.9R",
      "6.10L",
      "6.10R"
    ],
    "related": []
  },
  {
    "id": "6.5",
    "claim": "In one trial, the antiviral group had a higher C-peptide response after a year.",
    "for": [
      "6.11L"
    ],
    "against": [],
    "notes": [
      "6.11R"
    ],
    "related": []
  }
];
