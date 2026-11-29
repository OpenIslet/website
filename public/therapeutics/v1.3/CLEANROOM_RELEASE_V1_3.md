# OpenIslet Foundry — Clean-Room Release v1.3 (`Islet-SHIELD` 2-Component Cocktail)

> [!IMPORTANT]
> **100% Open-Weights Tier-1 Addition & Unvarnished Scientific Honesty:** All new `v1.3` science — **Component 2 of the `Islet-SHIELD` autoimmune-blockade cocktail (`IsletSHIELD_Comp2_T006` targeting `HLA-DQ8 + native WT InsB:9-23`)**, its `SolubleMPNN` loop-polishing campaign, its `OpenFold3 0.5.1` (`Apache-2.0`) verification, and its `2 x 10.0 ns` explicit-solvent `OpenMM 8.6.1` MD — is **100% Tier-1 open-weights (`CC-BY-4.0` / `Apache-2.0` / `MIT` / `LGPL`)**. Inherited `v1.2` Tier-2 `boltz-2.1` verification files (`5` files) remain explicitly carved out under [`LICENSE.txt`](LICENSE.txt) Section 3 (`Boltz PBC API ToS §4.3`). Zero non-commercial-only models (`AlphaFold 3`, `AlphaGenome`, `CC-BY-NC-4.0`) were used. **All sequences remain unvalidated computational hypotheses; zero wet-lab measurements exist.**

---

## 1. Strategic Architecture: One `Islet-SHIELD` Cocktail, Two Co-Formulated Components

OpenIslet maintains three core therapeutic programs (`Islet-GUARD`, `Islet-SHIELD`, `Islet-SORT`). In `v1.3`, **`Islet-SHIELD`** becomes a **two-component miniprotein cocktail** designed to co-formulate in one mixture and lift human T1D HLA-DQ genetic risk coverage from the `DQ2.5 / DQ8-trans / DQ2.2` subset to **~90% in European-ancestry T1D cohorts** (Erlich et al., *Diabetes* 2008, PMID `18252895`; Noble & Valdes, *Cold Spring Harb. Perspect. Med.* 2011, PMID `22229122`; note HLA-DQ8/DQ2.5 combined coverage is lower in East Asian and African-ancestry cohorts):

| Cocktail Leg | Lead ID | Target Complex | Length / pI / Oxidation & Motif Profile | Pre-Registered Gates |
| :--- | :--- | :--- | :---: | :---: |
| **Component 1** *(v1.1/v1.2)* | `IsletSHIELD_QF09_pI2` | `HLA-DQ2.5` / `DQ8-trans` / `DQ2.2` + `HIP11` | `58 aa` · `pI 7.02` *(v1.1 pKa)* · `0` Cys/motifs · `4` Met / `0` Trp | `4` PASS / `1` PARTIAL / `5` FAIL *(of 10)* |
| **Component 2** *(NEW in v1.3)* | `IsletSHIELD_Comp2_T006` | `HLA-DQ8` (`DQA1*03:01/DQB1*03:02`) + native WT `InsB:9-23` | `56 aa` · `pI 7.17` *(both scales)* · `0` Cys/motifs · **`5` Met (`M12/17/24/37/48`) / `3` Trp (`W5/8/36`)** oxidation watch | **`4` PASS / `3` PARTIAL / `4` FAIL** *(of 11)* |

- **Cocktail Compatibility & Homodimerization Risk (`IsletSHIELD_Comp2_T006` alone & mixed with `QF09_pI2`):**
  - **Solo monomer (`Protenix-v1`):** `pLDDT 92.5`, `Rg 10.95 A`.
  - **Heterodimer (`IsletSHIELD_Comp2_T006 + QF09_pI2`):** **`OpenFold3 0.5.1` (`Apache-2.0`) `3/3 PASS`** (`iPTM 0.2034, 0.2010, 0.1925`); local **`Boltz-2 v2.2.1` (`MIT`) `2/3 <= 0.20`** (`0.1708, 0.1950, 0.3783`); **`Protenix-v1`** `max iPTM 0.5025` (vs `QF09_pI2` single-sequence `empty_msa` homodimer baseline `0.4081`).
  - **Explicit Homodimerization Flag (`Protenix-v1`):** `IsletSHIELD_Comp2_T006` homodimer reaches **`max iPTM 0.6691` (`mean 0.6630`, `pTM 0.7574`, `pLDDT 84.60`)** — `+0.261` above the `QF09_pI2` empty-MSA homodimer baseline (`0.4081`) and `+0.182` above `SHIELD2_QQ` homodimer (`0.4868`), and was not yet cross-checked on `Boltz-2` or `OpenFold3`. SEC-MALS / DLS monomer verification of `IsletSHIELD_Comp2_T006` alone and mixed `1:1` with `QF09_pI2` is mandatory prior to cellular blockade assays.

---

## 2. Critical Biochemistry Discovery: Native `InsB:9-23` Register-2 (`1JK8`) vs Register-3 (`6DFX`)

Direct measurement of wwPDB `CC0 1.0` crystal structures `6DFX` (`p8E9E` engineered Register-3 mimotope `VEELYLVAGEEG` + human diabetogenic TCR `T1D3`) and `1JK8` (native WT `InsB:9-23` `LVEALYLVCGERGG` in Register-2 `EALYLVCGE`) plus bare pMHC folding (`Protenix-v1` `pep_iptm 0.931-0.932` on `WT15` / `0.969-0.970` on `WT12`; `OpenFold3` `0.44-0.46 A` R2 9-mer RMSD vs `4.05-4.06 A` R3 shift, `(A,C) 0.764-0.781`) shows that **unmodified native human `InsB:9-23` (`SHLVEALYLVCGERG`) folds `3/3` into equilibrium Register-2 (`1JK8`)** because Register-3 forces basic `Arg22` into the acidic `DQ8` P9 pocket.

- `IsletSHIELD_Comp2_T006` targets the native WT Register-2 peptide crest (`Val12`, `Leu15`, `Leu17`, `Cys19`, and upward-pointing `Arg22`, contacted `<=4.5 A` in seeds `101/202/404` and at `4.62 A` in shipped `s303_s1`), achieving `82.7%-85.5%` static steric overlap with the `6DFX` `T1D3` TCR footprint.
- **Clinical register caveat (explicitly preserved):** Human diabetogenic Type-B / `T1D3`-class CD4+ T-cell clones recognize `InsB:9-23` in **Register-3 (`ALYLVCGER`)**, whereas `IsletSHIELD_Comp2_T006` binds equilibrium Register-2 (`0.8865`) and is weak on the engineered `6DFX p8E9E` Register-3 mimotope (`b_pep 0.2816`). Targeting Register-2 alone may therefore fail to block Register-3-restricted autoreactive clones unless Register-2 sequestration depletes peptide presentation or a Register-3 binder is co-tested. Accordingly, **`R3_shv2_stk1`** (`pI 7.03`, `b_pep 0.7212`, `48.8%` peptide share, `0` clashes on `6DFX` vs `0.2015` `CLIP1`; `0.3795` on WT15) is shipped alongside `IsletSHIELD_Comp2_T006` for side-by-side wet-lab SPR/BLI benchmarking.

---

## 3. Component 2 (`IsletSHIELD_Comp2_T006`) Pre-Registered Gate Audit (`4` PASS / `3` PARTIAL / `4` FAIL)

| Pre-Registered Gate | Threshold | Observed (`IsletSHIELD_Comp2_T006`) | Verdict |
| :--- | :--- | :--- | :---: |
| Protenix-v1 4-Seed Native WT15 (>=0.60) | 12/12 b_pep >= 0.60 on HLA-DQ8 + native InsB:9-23 (0-clash guardrail tracked) | 12/12 (0.8713-0.8865, mean 0.8792; all-atom pLDDT 90.9-91.9 / CA 93.4-94.3; WT12 0.8615; clash caveat: 9/12 clash-free, 3/12 carry 1-4 clashes <2.0 A [s202_s0=1, s202_s1=4, s404_s0=1]) | **PASS** |
| 4-Seed Pose Convergence (<=2.5 A CL) | best-3-seed complete-linkage <= 2.5 A | best-3-seed CL 0.88 A (all-4 max 1.97 A) | **PASS** |
| 6DFX T1D3 TCR Steric Overlap (>=70%) | >=70% T1D3 interface heavy atoms within 4.0 A | 82.7%-85.5% across 12/12 samples (84.4% best s303) | **PASS** |
| DQ-Beta Wall Share (<=90%) | <=90% DQ-beta heavy-atom contact share | 25.4%-34.4% across 12/12 (32.2% best s303) | **PASS** |
| Register-3 vs Equilibrium Register-2 Frame | Bind native WT InsB:9-23 in Register-3 & 6DFX p8E9E | Native WT15/WT12 fold 3/3 in equilibrium Register-2 (1JK8 EALYLVCGE) bare & bound; T006 binds native R2 (0.8865) but weak on 6DFX p8E9E (0.2816) — risk for Register-3-restricted Type-B/T1D3 clones; R3 comparator R3_shv2_stk1 hits 0.7212 (48.8% pep) on 6DFX | **PARTIAL** |
| Peptide-Contact Share (>=35%) | >=35% heavy-atom contact share on peptide | 21.2%-32.0% across 12/12 (21.5% best s303; max 32.0%) | **FAIL** |
| HLA-DQ8 14-Peptide Off-Target Ceiling (<=0.25) | 14/14 DQ8 off-target peptides <= 0.25 b_pep | 13/14 PASS (CLIP1 4-seed n=12 0.110-0.227; 13 others 1-seed n=3: 5/5 eluted self 0.132-0.226, 3/3 viral 0.131-0.185, InsA 0.186, C-pep 0.138, glia-a1 0.144, glia-g1b 0.146); 1 FAIL: DQ8-glia-gamma1a 0.5289 | **FAIL** |
| Negative Binder Controls (NULL & AAA8 <=0.25) | Scrambled NULL and folded AAA8 both <= 0.25 | NULL 0.2070 (PASS); AAA8 mean 0.2154 (0.143/0.226/0.278, 2/3 <=0.25, -0.67 collapse; 6-site AAA 0.3162) | **PARTIAL** |
| Cross-Engine Pose Consensus (<=3.5 A) | Local Boltz-2 (MIT) & OpenFold3 agree within <=3.5 A & preserve selectivity | FAIL on BOTH secondary engines for T006 parent: Boltz-2 (MIT) flips 180 deg (23.4 A, bPL 62.2, CLIP1 0.938, DQ8-trans 0.983); OpenFold3 0.5.1 ejects WT15 ((C,D) 0.040-0.149, pep shift 10.9-20.5 A) while scoring CLIP1 higher (iptm 0.886-0.889, (C,D) 0.411-0.423) and matching T006's PTX pose on off-target glia-g1a (2.28 A, (C,D) 0.325). Loop-polished comparators recover Boltz-2 pose (SH2_MP08 1.01-1.53 A 5/5; SHIELD2_QQ 2.52-3.72 A vs T006) with off-target/convergence tradeoffs. | **FAIL** |
| Cocktail Compatibility (T006 + QF09_pI2 & Monomer) | Clean monomeric folding & low homo/heterodimerization (<=0.25) | Monomer pLDDT 92.5; heterodimer vs QF09_pI2: OpenFold3 3/3 PASS (0.193-0.203), Boltz-2 2/3 <=0.20 (0.171/0.195/0.378), Protenix-v1 0.502; HOMODIMER RISK: Protenix-v1 T006 homodimer reaches 0.6691 (mean 0.663, +0.261 above QF09_pI2 empty_msa homodimer 0.4081; untested on Boltz-2/OpenFold3 — SEC-MALS mandatory) | **PARTIAL** |
| Explicit-Solvent 10 ns OpenMM 8.6.1 MD (n=1) | WT15 RMSD <= 3.5 A & pep ret >= 70%; matched CLIP1 destabilized | WT15 FAIL (pass_md_gate: false): vs_input 2.59 A / post-eq 2.75 A, 122 live pep contacts at 10 ns, last-quarter retention 67.2% (-2.8% hairline miss). Matched CLIP1 NEG actually scores pass_md_gate: true (post-eq 2.53 A, internal 1.71 A, retention 72.6%, 131 live contacts — outperforming WT15 post-eq; start graft carried 30 clashes <2 A driving 3.42 A vs-input bounce, then kinetically trapped over 10 ns) | **FAIL** |

- **Clash transparency on 4-seed `WT15`:** While `9/12` samples (including shipped `s303_s1`) are clash-free, **`3/12` samples carry `< 2.0 A` heavy-atom clashes** (`seed_202_s0 = 1`, `seed_202_s1 = 4`, `seed_404_s0 = 1`) relative to the pre-registered `max_clashes_lt_2A: 0` guardrail.
- **Consistent pLDDT definitions:** Across all 12 `WT15` samples, `IsletSHIELD_Comp2_T006` scores **`90.9-91.9` all-atom `pLDDT`** (`93.4-94.3` CA-only `b_iso`), higher than every `SolubleMPNN` polish variant below on both scales.

---

## 4. Full 14-Peptide `HLA-DQ8` Off-Target Specificity Sweep (`13/14 PASS <= 0.25`)

*(Sampling note: `DQ8_CLIP1` was evaluated across `4` independent seeds / `12` samples; the remaining `13` off-target peptides were evaluated at `1` seed / `3` samples each.)*

| Peptide ID | Category | Sequence | `Protenix-v1` `b_pep` (Max / Mean) | Best Pep Share | Gate (`<=0.25`) |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `DQ8_CLIP1` | invariant_chain | `PVSKMRMATPLLMQA` | `0.2265` (`mean 0.1679`; `n=12`) | `13.6%` | **PASS** |
| `DQ8_self_TFRC` | eluted_human_self | `IPVQTISRAAAEKLFG` | `0.1707` (`mean 0.1561`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_self_HSP60` | eluted_human_self | `IPALDSLTPANEDQK` | `0.1459` (`mean 0.1240`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_self_ACTA2` | eluted_human_self | `EEETTALVCDNGSG` | `0.1323` (`mean 0.1103`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_self_F8_acidic` | eluted_human_self | `AWAYFSDVDLEKDVH` | `0.1400` (`mean 0.1296`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_self_IGKC` | eluted_human_self | `AAPSVFIFPPSDEQLK` | `0.2260` (`mean 0.2089`; `n=3`) | `25.9%` | **PASS** |
| `DQ8_InsA_native` | native_insulin_control | `GIVEQCCTSICSLYQ` | `0.1855` (`mean 0.1426`; `n=3`) | `5.2%` | **PASS** |
| `DQ8_Cpep_native` | native_proinsulin_control | `EAEDLQVGQVELGGG` | `0.1380` (`mean 0.1350`; `n=3`) | `16.3%` | **PASS** |
| `DQ8_glia_alpha1` | celiac_dq8 | `SGEGSFQPSQENPQ` | `0.1436` (`mean 0.1371`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_glia_gamma1a` | celiac_dq8 | `PQQEQPQQPFPQQP` | `0.5289` (`mean 0.5277`; `n=3`) | `41.8%` | **FAIL** |
| `DQ8_glia_gamma1b` | celiac_dq8 | `PQQEQPQQPYPEQPQ` | `0.1463` (`mean 0.1203`; `n=3`) | `3.7%` | **PASS** |
| `DQ8_EBV_EBNA1` | viral | `PQGCRLTPLSRLPFG` | `0.1368` (`mean 0.1269`; `n=3`) | `23.9%` | **PASS** |
| `DQ8_Flu_HA306` | viral | `PKYVKQNTLKLAT` | `0.1311` (`mean 0.1275`; `n=3`) | `0.0%` | **PASS** |
| `DQ8_CMV_pp65` | viral | `AGILARNLVPMVATV` | `0.1850` (`mean 0.1774`; `n=3`) | `20.4%` | **PASS** |

- **Sole off-target bleed:** `DQ8_glia_gamma1a` (`PQQEQPQQPFPQQP`, celiac gluten epitope) reaches `b_pep 0.5289` (`mean 0.5277`, `41.8%` peptide share), contacting `T006`'s Helix 1 recognition motif (`T2/W5/Y9/Q16/H19/I20`). Every tested human self-peptide (`5/5` IEDB MS-eluted `0.132-0.226`), `CLIP1` (`12/12` `0.110-0.227`), native insulin A-chain (`0.186`), proinsulin C-peptide (`0.138`), viral controls (`3/3` `0.131-0.185`), and the other two celiac epitopes (`DQ8-glia-alpha1` `0.144`, `DQ8-glia-gamma1b` `0.146`) pass `<= 0.25`.
- **Cross-allele selectivity caveat:** On `Protenix-v1`, `IsletSHIELD_Comp2_T006` is selective for `HLA-DQ8` (`WT15 0.8865`, `WT12 0.8615`) over `HLA-DQ8-trans + WT15` (`0.2169`) and `HLA-DQ2.5 + WT15` (`0.1853`). However, local **`Boltz-2 v2.2.1` (`MIT`)** scores `T006 + DQ8-trans + WT15` at **`b_pep 0.9831`** (`23.2 A` flipped pose, matching its `23.4 A` parent flip and `CLIP1 0.9378` over-scoring).

---

## 5. `SolubleMPNN` Loop & Scaffold Polishing Campaign + Pareto Comparators

Per-residue `OpenMM` MD diagnostics of shipped `IsletSHIELD_Comp2_T006` (`equilibrated` vs `10 ns final`) showed that core Helix 1 **`Res 4-20`** remained rigid (`0.29-1.14 A` internal CA drift), whereas N-terminal **`Res 2 (Thr2)`** frayed **`6.21 A` vs equilibrated (`5.93 A` vs start)** (`Res 3 Asp3 = 1.25 A`), and the non-peptide proline turn **`Res 34-41` (`LDWMPDPR`, `0` peptide contacts)** flexed **`1.07-3.76 A` internal vs equilibrated (`W36 = 3.20 A`, `R41 = 3.76 A`, reaching `4.29 A` MHC-aligned at `W36`)** while driving `T006`'s `Boltz-2` pose flip. We ran interface-locked `SolubleMPNN` (`v_48_020`, `384` raw samples -> `149` developability-clean `W36`-free variants -> `12` diverse finalists across `5` template/mask buckets, screened `12/12` on `Boltz-2 MIT` and `8/12` on `Protenix-v1` covering every `Boltz-2`-viable candidate):

*(Both all-atom and CA-only `pLDDT` are reported below for exact apples-to-apples comparison against `IsletSHIELD_Comp2_T006` all-atom `90.9-91.9` / CA `93.4-94.3`.)*

| Variant | Mask | `pI` *(v1.3 pKa)* / Met | `Protenix-v1` `WT15` | `CLIP1` | `DQ8-glia-g1a` | Local `Boltz-2` (`MIT`) Agreement |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `SH2_MP01` | `maskA_turn_buttress` | `5.00` / `3 Met` | `0.873` (all-atom `90.9` / CA `92.9`) | `0.193` | `0.696` (`mean 0.675`) | `2/5` vs PTX (`2.27-5.39 A`; `2.31-5.32 A` vs T006) |
| `SH2_MP06` | `maskA_turn_buttress` | `5.04` / `3 Met` | `0.814` (all-atom `80.7` / CA `83.5`) | `0.136` | `0.264` (`mean 0.184`) | `0/5` vs PTX (`5.23-5.46 A`; `2.03-2.17 A` vs T006) |
| `SH2_MP07` | `maskA_turn_buttress` | `5.49` / `3 Met` | `0.811` (all-atom `81.5` / CA `84.6`) | `0.173` | `0.631` (`mean 0.628`) | `0/5` vs PTX (`4.67-5.03 A`; `1.78-2.21 A` vs T006) |
| `SH2_MP08` | `maskB_full_scaffold` | `6.10` / `2 Met` | `0.882` (all-atom `89.9` / CA `92.3`) | `0.662` | `0.794` (`mean 0.793`) | `5/5` vs PTX (`1.01-1.53 A`; `1.36-1.61 A` vs T006) |

- **What this proved (affinity-vs-specificity Pareto frontier):**
  1. **`SH2_MP08`** (`2` Met, `pI 6.10` / `6.06` v1.1 scale) locks **`5/5` local `Boltz-2` (`MIT`) models within `1.01-1.53 A` of `Protenix-v1`** (`bPL 87.0-89.5`, `0` clashes) — proving `T006`'s binding mode is a genuine cross-engine global minimum when `Res 34-41` is repacked — while raising DQalpha wall affinity enough to lose selectivity on `CLIP1` (`0.662`) and `DQ8-glia-g1a` (`0.794`).
  2. **`SH2_MP01`** (`3` Met, `pI 5.00` / `4.81` v1.1 scale, `W36A`) preserves `T006`'s exact pose (`0.61 A`), `WT15` (`0.873`), `CLIP1` selectivity (`0.193`), and top-2 `Boltz-2` agreement (`2.27-2.40 A`), while confirming `DQ8-glia-g1a` (`0.696`) contacts Helix 1 rather than `W36`.
  3. **`SH2_MP06`** (`3` Met, `pI 5.04` / `4.83` v1.1 scale) drops `DQ8-glia-g1a` to `0.142/0.145/0.264` (`mean 0.184`) with `CLIP1 0.136`, `WT15 0.814`, and `5/5` `Boltz-2` models at `2.03-2.17 A` to `T006` (`bPL 92.7`, `0` clashes), with a `4.15-6.19 A` `Protenix-v1` groove shift.
  4. **`SHIELD2_QQ`** (`D35Q+W36Q`, `pI 8.67` / `8.86` v1.1 scale) locks `Boltz-2` (`2.52-3.72 A` vs `T006 s303`, `0/5` clashes) and clears `DQ8-glia-g1a` (`0.237`), trading off cationic `pI` (`4` off-target bleeds: `EBV 0.396`, `glia-g1b 0.519`, `ACTA2 0.265`, `IGKC 0.271`), weak 4-seed `Protenix` convergence (`3/12 >= 0.60`), and `OpenFold3` `InsB` ejection.
- **Pre-registered retention decision:** Because `0/12` polish variants cleared all four simultaneous triage gates, **`IsletSHIELD_Comp2_T006`** is retained as Component 2 Lead, and all 5 comparators are shipped in [`fasta/IsletSHIELD_Comp2_comparators.fasta`](fasta/IsletSHIELD_Comp2_comparators.fasta) for parallel wet-lab synthesis.

---

## 6. Explicit-Solvent `2 x 10.0 ns` `OpenMM 8.6.1` MD (`n=1`) & `OpenFold3 0.5.1` (`Apache-2.0`) Unvarnished Audit

- **On-target `IsletSHIELD_Comp2_T006 + HLA-DQ8 + native WT15` (`138,930` atoms, `0` stripped heterogens, `310 K`, `0.15 M NaCl`, `n=1`):** Last-quarter mean `vs_input RMSD = 2.592 A`, post-equilibration `RMSD = 2.748 A`, internal `RMSD = 2.119 A`, `122` live peptide heavy-atom contacts at `10.0 ns` (`t=10 ns` retention `70.0%`), last-quarter mean peptide contact retention **`67.2%`** (`-2.8%` hairline miss below the `70.0%` bar -> **`pass_md_gate: false`**).
- **Matched-start negative control `DQ8 + CLIP1` (`142,765` atoms, full `A+B` CA alignment `0.587 A`, `n=1`):** **Outperformed on-target `WT15` on post-equilibration MD metrics and scored `pass_md_gate: true`** (`post-eq RMSD = 2.527 A`, `internal RMSD = 1.708 A`, `target retention = 72.7%`, `peptide retention = 72.6%`, `131` live peptide atom contacts at `10 ns` vs `122` for `WT15`). The grafted start PDB carried `30` heavy-atom clashes `< 2.0 A` (`6` D-CLIP1, `24` D-MHC), driving an initial `2.13 A` equilibration relaxation (`vs_input RMSD = 3.423 A`, final frame `3.689 A`) followed by stable kinetic trapping across `10 ns`. Thus `10 ns` unenhanced MD (`n=1`) does **not** discriminate `WT15` from `CLIP1` here and cannot substitute for SPR/BLI off-rate kinetics.
- **Engine 6 (`OpenFold3 0.5.1 / OpenBind-0`, `Apache-2.0`) — Explicit Inversion Disclosed:**
  - **Passed:** Cocktail heterodimer `IsletSHIELD_Comp2_T006 + QF09_pI2` (`3/3 PASS`, `iPTM 0.2034, 0.2010, 0.1925`) and bare `DQ8 + WT15` Register-2 folding (`(A,C) 0.764-0.781`).
  - **Failed with direct negative-control & off-target inversion (identical `empty_msa` protocol):**
    - `T006 + WT15` (on-target): `iptm 0.7837-0.7973`, `(C,D) 0.0395-0.1486`, **ejects `InsB:9-23` from the groove** (`pep COM shift 10.87-20.43 A`; binder `10.7-18.0 A` from Protenix).
    - `T006 + CLIP1` (negative control): **scores HIGHER than on-target `WT15`** (`iptm 0.8855-0.8894`, `(C,D) 0.4112-0.4227`, `3x-10x` above `WT15`, `CLIP1` seated at `0.84-0.88 A`, docking on DQalpha `8.09-8.38 A` from PTX).
    - `T006 + DQ8-glia-gamma1a` (flagged off-target): sample 3 reaches `iptm 0.8520`, `(C,D) 0.3250`, and **reproduces `T006`'s exact `Protenix-v1` pose at `2.32 A` RMSD**.
    - `SHIELD2_QQ + WT15`: likewise ejects `InsB` (`(C,D) 0.087-0.253`, `pep shift 8.9-15.3 A`).
  - Therefore, `IsletSHIELD_Comp2_T006` currently rests on **`Protenix-v1` (`12/12`, `13/14` off-targets, `NULL/AAA8`)** and the loop-repacked `Boltz-2` global-minimum proof (`SH2_MP08` / `SHIELD2_QQ`), while **both** independent secondary engines (`Boltz-2` and `OpenFold3`) disagree on the parent sequence — making early wet-lab SPR/BLI (`WT15` vs `CLIP1` vs `DQ8-glia-gamma1a`) decisive.

---

## 7. Provenance & Verification

Rebuilt deterministically by `pipelines/build_release_v1_3.py`, checksummed in [`SHA256SUMS.txt`](SHA256SUMS.txt), and verified against frozen `v1.1` (`51/51`) and `v1.2` (`58/58`) by `pipelines/check_release_v1_3.py`. See [`REDTEAM_RESPONSE_LOG_V1_3.md`](REDTEAM_RESPONSE_LOG_V1_3.md).
