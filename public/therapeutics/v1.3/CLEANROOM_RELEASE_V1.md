# OpenIslet Foundry — Clean-Room Release v1.1 (Computational Research Dataset)

> [!IMPORTANT]
> **Scope & Status:** All designed sequences, structural models, and molecular dynamics trajectories in this release are **unvalidated computational hypotheses** published under `CC-BY-4.0` (data/docs) and `MIT` (OpenIslet scripts/viewer wrapper) for open Type 1 Diabetes research. **No wet-lab binding, specificity, cell-sorting, cofactor activity, or clinical efficacy has been measured.** Every pre-registered gate failure, off-peptide sample, residual off-target hit, clash count, and runtime-lineage scope limit is reported verbatim below and in [`metrics/sample_level_gate_audit.json`](metrics/sample_level_gate_audit.json).

---

## 1. Pre-Registered Gate Audit — `Islet-SHIELD` Primary Hypothesis (`QF09_pI2`)

Evaluated programmatically against [`configs/t1d_cleanroom_targets.json`](configs/t1d_cleanroom_targets.json) (`G_consensus`):

| Registered Gate | Threshold | Observed (`QF09_pI2`) | Verdict |
| :--- | :--- | :--- | :--- |
| Boltz-2 iPTM (>=0.60) | >= 0.60 | pair 0.957-0.974 (3/3, Boltz 2.2.1) | **PASS** |
| Protenix iPTM (>=0.60) | >= 0.60 | DQ2.5 9/12 (3/4 seeds); DQ8t 9/12 (3/4); DQ2.2 6/6 | **PARTIAL** |
| Cross-Engine Dock RMSD (<=3.5 A) | <= 3.5 A (whole binder) | full 5.88-7.90 A (min 36-pair 5.155 A); H1 1-20: 1.41-1.44 A | **FAIL** |
| Peptide-Contact Share (>=35%) | >= 35% | 0/12 (max 31.1% DQ2.5; 22.9% DQ8t) | **FAIL** |
| DQ-Beta Contact Share (<=90%) | <= 90% | 14.1%-30.7% across bound DQ2.5/DQ8t models | **PASS** |
| Seed Convergence (<=2.5 A CL) | 3/4 or 4/4 within 2.5 A complete-link | DQ2.5 PASS best-3-seed 1.205 A (all-9 3.61 A); DQ8t FAIL 3.395 A (all-9 5.29 A) | **FAIL** |
| Off-Target Ceiling (<=0.25) | <= 0.25 across all decoys | DQ8trans_Cpep_Nterm 0.580; Self_IGKV2_EAED 0.709; cel_glutenin_L1 0.823 | **FAIL** |
| Celiac 6/6 Rejected (<=0.25) | 6/6 celiac <= 0.25 | 5/6 clear <=0.25 (glutenin_L1 max 0.823) | **FAIL** |
| Scrambled NULL & Folded AAA | 0/6 >= 0.60 | NULL 0/6 (0.114); AAA 0/6 (0.146, 0% pep) | **PASS** |
| Explicit 10 ns MD (HIP11, n=1) | <= 3.5 A & >= 70% pep | 2.868 A post-eq (2.496 A vs input; max 3.487 A); 85.3% pep | **PASS (n=1)** |

### Program-Level Release Framing

| Program & Construct | Release Classification | Key Verified Metrics & Open Limitations |
| :--- | :--- | :--- |
| **`Islet-SHIELD` · `QF09_pI2`** (`local-pKa pI 7.02`; EMBOSS `iep` `7.55`; `~6.8-7.7` across scales) | Primary computational hypothesis (fails `5/10` registered gates; not a validated therapeutic lead) | `DQ2.5` `9/12 >= 0.60` (`s101/202/303 = 0.732-0.746`, `0/9` clashes; best 3-seed CL `1.205 A` PASS; `s404` off-peptide: `s404_s0` `568` MHC contacts, `s404_s1/s2` `321/323`); `DQ8-trans` `9/12` (`7/9` positive models have `<2.0 A` clashes; `3.395 A` best 3-seed CL FAIL); `DQ2.2` `6/6` (`2/6` clashes); `Boltz-2 (2.2.1)` whole-binder dock **FAILS** `<=3.5 A` (`5.88-7.90 A`, min `5.155 A`; local helix `1-20` `1.41-1.44 A`); `10.0 ns` MD (`n=1`, seed `101`) **PASS** on `HIP11` (`2.868 A` post-eq / `2.496 A` vs input, trace max `3.487 A`, `85.3%` pep retention) vs **FAIL** on matched-start `CLIP1` (`3.813 A`, `0.8%` native retention, `21` live replacement contacts — directionally supportive, single trajectory). |
| **`Islet-SHIELD` · `QF07`** (`pI 10.56`) | Historical comparator (superseded) | **FAIL** `DQ2.5` (`3/12`, `6/12` off-peptide); **PASS** `DQ8-trans` iPTM (`12/12`, `0.642`, `2.69 A` CL); **FAIL** `Boltz-2 (R1)` (`0/3` bound, `23-32 A` min / `41-52 A` centroid); **FAIL** `Self_CD43_EEE` (`3/6 >= 0.60`, `4/6` pep contact, max `0.768`); **FAIL** `10 ns` MD (`2.758 A`, `55.2% < 70%`). |
| **`Islet-SHIELD` · `QF09`** (`pI 10.71`) | Falsified cationic parent of `QF09_pI2` | **FAIL** `DQ2.5` (`3/12 >= 0.60`; `s101_s2` off-peptide); `Boltz-2 (R1)` `2/3` groove (`m2` `28.94 A` off-peptide); **FAIL** self-peptides (`C-pep 0.697`, `CD43_EEE 0.822`, `IGKV3 0.643`) & celiac (`gamma1`, `glutenin_L1`). |
| **`Islet-SORT` · `t003_seq10`** (`72 aa`, `0` NG) | Primary isolated I-domain hypothesis (2 seeds only; cell-sorting unmeasured) | **PARTIAL**: `6/6 >= 0.60` on iPTM (`0.739`, `0/6` glycan clash, `1/6` protein clash) with `3x Man3GlcNAc2 + Mg2+`, but seed `202` shifts `5.2-5.6 A` (`2/6`) and `16.9 A` (`1/6`, CA RMSD `19.8 A`) by centroid from seed `101` (`<=2.5 A` convergence NOT demonstrated). `N317Q` drops to `0.589` (`3/6`; test `+/- PNGase-F`). `ITGA2_full200` (`0.526`, `0/6 >= 0.60`, all `> 0.25`) vs `seq3`-matched `NULL` (`0.533`, `0/6 >= 0.60`, all `> 0.25`) is reported descriptively; `2M32` collagen overlap is non-selective (`35.0-46.6%` vs `NULL` `34.9-55.7%`). |
| **`Islet-SORT` · `t003_seq3`** (`72 aa`, `NG65`) | 4-seed sibling (superseded) | **PARTIAL**: `4`-seed `3xTri` `7/12` exact pre-rounding `>= 0.60` (`0.627`), `2/12` alt poses (`29-32 A`), `7/12` `< 2.0 A` clashes; **FAIL** `Boltz-2 (R1)` (`m0 = 0.526`, `0.83 A` to overlaid `Asn317` glycan); **FAIL** `10 ns` MD (`4.442 A > 3.5 A`; `NAG/BMA/MG` stripped). |
| **`Islet-GUARD` · `THBD M406L`** (`P07204[363..480] M406L`) | Qualified retrospective local Exosite-I geometry benchmark | `1DX5` `EGF5` (res `44-80`): `0.94-1.02 A` (`Protenix R1`), `1.23-1.27 A` (`Boltz-2 R1 m1`), `1.44-1.45 A` (`MD` final). Matched-MSA 4-seed (`7,447` identical non-query homologs + `1` query = `7,448` rows; effective `n=4` seeds) exposes bimodal docking (`WT 2/4 [6/12]`, `M406L 1/4 [3/12]`, `M406I 0/4 [0/12]`). **FAIL** `10 ns` MD (`5.487 A > 3.5 A`; `2` `NAG` stripped, `0` `Ca2+` modeled in input). |

---

## 2. Program 1: `Islet-SHIELD` (`HLA-DQ2.5 / DQ8-trans / DQ2.2 + HIP11`)

### 2.1 Distal Charge Neutralization (`QF09` -> `QF09_pI2`)
Round-1 self-peptide screening against native human proinsulin C-peptide N-terminus (`EAEDLQVGQVELGGG`) and naturally eluted human `HLA-DQ` acidic self-peptides (Bergseng *et al.*, *Immunogenetics* 2015, `PMID 25502872`, IEDB Ref `1029782`) falsified cationic `QF09` (`pI 10.71`, `+4.84`) and `QF07` (`pI 10.56`, `+4.83`). Neutralizing three distal backside basic residues on `QF09` (`K43Q`, `R51E`, `K56E`) produced **`QF09_pI2`** (`58 aa`, local-pKa `pI = 7.02` [EMBOSS `iep` defaults give `7.55`; `~6.8-7.7` across standard scales], `q7.4 = -0.16`, `0` Cys, `0` NG/NS, `0` DG/DS, `4` Met at `7/36/42/57`):

```text
APPHSPMFRAIQRLIESGEFRLYRKTLRENPQSAKMSSTEFMQLVEAGRIEEAIEEMK
```

### 2.2 Complete 29-Condition / 31-Job / 186-Model Audit (`QF09_pI2`)
All `186` Protenix-v1 models (`31` six-model jobs spanning `29` distinct conditions) are tabulated per sample in [`metrics/sample_level_gate_audit.json`](metrics/sample_level_gate_audit.json):
- **On-target heterodimers (`HIP11 = SLQPLALEAEDLQVG`, Wiles *et al.*, *Front. Immunol.* 2021, `PMID 34113344`):**
  - `HLA-DQ2.5 + HIP11` (`4` seeds, `n=12`): `9/12 >= 0.60` (`mean 0.590 +/- 0.270`; seeds `101/202/303 = 0.732-0.746`, `0/9` clashes `<2.0 A`; best 3-seed complete-link `1.205 A` **PASS**; all-9 bound complete-link `3.61 A`). Seed `404` (`3/12`) is **off-peptide** (`0` peptide contacts; binder–MHC contacts: `s404_s0 = 568`, `s404_s1 = 321`, `s404_s2 = 323`; shipped counterexample [`structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s404_detached_counterexample.cif`](structures/IsletSHIELD_QF09_pI2__DQ25_HIP11_protenix_s404_detached_counterexample.cif)).
  - `DR3/DR4 HLA-DQ8-trans + HIP11` (`4` seeds, `n=12`): `9/12 >= 0.60` (`mean 0.595`), but **fails** the `<=2.5 A` complete-link rule even under best 3-seed selection (`3.395 A`; all-9 max `5.29 A`) and `7/9` score-positive models carry `<2.0 A` clashes.
  - `HLA-DQ2.2 + HIP11` (`2` seeds, `n=6`): `6/6 >= 0.60` (`mean 0.792`; `2/6` carry `<2.0 A` clashes).
- **`Boltz-2 (2.2.1)` MIT Cross-Engine (`n=3`):** **FAILS** the registered `<=3.5 A` whole-binder docking gate (`6.645`, `7.902`, `5.875 A` vs `Protenix s101_s0`; min across all `36` Boltz×Protenix pairings = `5.155 A`; fold RMSD `3.51-5.73 A`). All `3/3` models dock on the groove (`B-Pep 0.957-0.974`, `0/3` clashes) with local N-terminal helix `1-20` agreement of `1.41-1.44 A`.
- **Static `6DFX` TCR Footprint Overlap:** Aligning `127` MHC Cα atoms (`groove_aln_rmsd = 0.384 A` Protenix, `0.432 A` Boltz-2; exact residue correspondences with crystal insertion codes & `R, t` transform archived in [`metrics/overlays_geometry_audit.json`](metrics/overlays_geometry_audit.json)) gives `80.5%` (`Protenix`) and `85.2%` (`Boltz-2`) of `QF09_pI2` heavy atoms `< 3.0 A` of the `T1D3` TCR in `6DFX` (`DQ8-InsB-R3`). This static overlap is not unique to `QF09_pI2` (`QF07/QF09` give `82.9%-84.3%`) and references a distinct pMHC-TCR crystal.
- **Negative Binder Controls (Modeled Residue Dependence):** Scrambled `NULL` scores `0/6 >= 0.60` (`mean 0.114`; low-confidence pLDDT `~0.4`, `3/6` make incidental peptide contacts). Folded `R21A/R24A/R28A` (`AAA`) scores `0/6 >= 0.60` (`mean 0.147`, `0/6` peptide contacts, relocating `52-57 A` to another MHC face). Because `AAA` also alters calculated net charge from `-0.16` to `-3.16`, this demonstrates modeled residue/charge dependence rather than an isolated steric mechanism proof.
- **Off-Target Sweep (`<= 0.25` Registered Ceiling):**
  - **Cleanly below `0.25` (`0/6` each):** `Cpep_Nterm_EAED` on `DQ2.5` (`0.162`, max `0.209`), `PI_49-64` (`DQ2.5 0.141`, `DQ8t 0.133`), `Self_CD43_EEE` (`0.169`), `Self_IGKV3_EPED` (`0.154`), `Self_LGMN_EAEVE` (`0.157`), `Self_CTRL_RPLP2` (`0.135`), all `3` viral (`EBV_EBNA1`, `Flu_HA_306`, `CMV_pp65`) + `2` human self (`CLIP1`, `GAD65_274`) controls (`0.128-0.166`), and `5/6` celiac peptides (`alpha1a, alpha2, omega1, gamma1, gamma2`: max `0.237`).
  - **Registered Ceiling Failures (`> 0.25` in `3/6` models each; must be assayed experimentally):**
    1. `Self_IGKV2_EAED` (`TLKISRVEAEDVGVY`, indexed in IEDB Ref `1029782` / Bergseng *et al.* `PMID 25502872` — note allele assignments differ between IEDB curation [`DQ2.5`, `DQ2.2`] and Bergseng supplementary tables [`DQ2.2`, `DQ7.5`]; shares verbatim `EAED` with `HIP11`): `3/6 >= 0.60` (seed `202` max `0.709`, same groove pose `2.4-4.3 A` from `HIP11`).
    2. `cel_glutenin_L1` (modeled `11-mer` `PFSEQEQPVLP`): `3/6 >= 0.60` (seed `202` max `0.823`, same groove pose `1.0-1.5 A` from `HIP11`). Fails `6/6` celiac gate (`5/6` pass).
    3. `DQ8-trans + Cpep_Nterm_EAED`: `0/6 >= 0.60`, but seed `101` (`3/6`) reaches `0.580 > 0.25`.
- **Single-Trajectory `10.0 ns` Explicit-Solvent `OpenMM 8.6.1` MD (`n=1` per condition, seed `101`, `0` stripped heterogens; raw 100-frame traces in [`metrics/md_traces/`](metrics/md_traces/)):**
  - On-target `DQ2.5 + HIP11`: **PASS (`n=1`)** — last-quarter post-eq drift `2.868 A` (`2.496 A` vs input; trace max `3.487 A`), native peptide residue-pair retention `85.3%` (`68` live atom contacts at `10 ns`, trace range `38-78`).
  - Matched-start `DQ2.5 + CLIP1` (binder pose superposed onto separately predicted `CLIP1` pMHC): **FAIL (`n=1`)** — drifted `3.813 A` (`4.048 A` vs input) and lost `99.2%` of its `5` initial native residue pairs (`0.8%` last-quarter retention, `0.0%` at `10 ns`), while retaining `11-27` live replacement peptide-atom contacts (`21` at `10 ns`). Treated as **directionally supportive, single trajectory** rather than definitive proof of specificity.

---

## 3. Program 2: `Islet-SORT` (`WT Human CD49a / ITGA1` Isolated I-Domain Hypothesis)

- **Scope:** Isolated `ITGA1` I-domain (`UniProt P56199[161..360]`) computational binding hypothesis only; heterodimer (`alpha1beta1`) accessibility and live beta-cell sorting are unmeasured.
- **`t003_seq10` (`72 aa`, `0` Cys, `0` NG/NS, `0` DG/DS, `1` Met):**
  - On `WT ITGA1 + 3x branched 5-sugar Man3GlcNAc2 + Mg2+` (`2` seeds, `n=6`): `6/6 >= 0.60` on iPTM (`mean 0.739`, `0.652-0.790`, `0/6` glycan clashes, `1/6` protein clash). **Pose-spread caveat:** seed `202` shifts `5.2-5.6 A` (`2/6`) and `16.9 A` (`1/6`, CA RMSD `19.8 A`) by centroid from `s101_s0`; `<=2.5 A` multi-seed convergence is **not** demonstrated.
  - **`N317Q` control (`2x Man3GlcNAc2`, matched `ITGA1` non-query MSA):** drops to `0.589` (`3/6 >= 0.60`; `t003_seq3` drops `0.639 -> 0.576`), flagging potential `Asn317` glycan-assisted binding that requires `+/- PNGase-F` testing.
  - **Full `200-aa` `ITGA2 + 1x Man3GlcNAc2 + Mg2+` & Scrambled `NULL` (Descriptive Comparison):** Both `ITGA2_full200` arms (`t003_seq10`: `0.526`, `0/6 >= 0.60`, `37-41 A` binder Cα RMSD relative to the `ITGA1` reference pose; `t003_seq3`: `0.487`, `0/6 >= 0.60`, `41-45 A` binder Cα RMSD) and the scrambled `NULL` (`0.533`, `0/6 >= 0.60`, composition-matched to `t003_seq3` only) score `> 0.25` in every sample.
  - **Non-Selective `2M32` Model-1 Collagen Footprint Overlap:** Using ALL `420` heavy atoms (`ATOM + HETATM`, including `HYP`, `ACE`, `NH2`) of `2M32` Model-1 chains `B/C/D`, `t003_seq10` overlaps `<3.5 A` on `35.0%-46.6%` of binder atoms (`s101_s0 = 38.18%`, `657` pairs `<2.5 A`), `t003_seq3` spans `7.0%-45.9%`, **and all `6/6` scrambled `NULL` models ALSO occupy the collagen footprint (`34.9%-55.7%`)**. Thus collagen overlap is modeled geometry only and is **not** selective over `NULL`.
- **Sibling `t003_seq3` (`NG65`):** `4`-seed `3xTri` has `7/12` exact pre-rounding `>= 0.60` (`s101_s2 = 0.5999963`), `2/12` alternate poses (`29-32 A`), and `7/12` models with `<2.0 A` clashes; **FAILS** `Boltz-2 (R1)` (`m0 = 0.526`, `0.83 A` to the overlaid `Asn317` glycan) and **FAILS** `10 ns` MD (`4.442 A > 3.5 A`, `NAG/BMA/MG` stripped).

---

## 4. Program 3: `Islet-GUARD` (`THBD EGF4-6` Local Exosite-I Geometry Benchmark)

- **Scope:** Qualified retrospective computational benchmark of `THBD EGF4-6` (`UniProt P07204[363..480]`; `M406L` differs at `1/118`) local docking on `1DX5`-derived α-thrombin heavy chain (`CC0 1.0`). Residue `44` (`M406` / mature `M388`) sits `7.07-9.86 A` from thrombin across all `36` matched-MSA models (`8.37-8.46 A` to thrombin protein heavy atoms across `1DX5` copies, excluding crystal waters); structures do **not** establish cofactor activity or oxidation resistance (sourced from Glaser *et al.*, *J. Clin. Invest.* 1992, `PMID 1334978`, and Clarke *et al.*, *J. Biol. Chem.* 1993, `PMID 8384206`, which experimentally tested both `M388L` and `M388I`).
- **4-Seed Matched-MSA Audit (`7,448` rows = `7,447` identical non-query homologs + `1` query; effective `n=4` independent seeds):** Native `1DX5` Exosite-I mode (`EGF5` construct res `44-80` `< 3.0 A`, `iPTM ~0.88-0.89`) vs off-site mode (`EGF5 ~21-22 A`, `iPTM ~0.70-0.75`): **`WT 2/4` seeds (`6/12`), `M406L 1/4` (`3/12`; R1 `3/4`), `M406I 0/4` (`0/12`)**. Both native and off-site `M406L` CIFs are shipped.
- **`1DX5` 4-Copy Geometry (`EGF4 = 1-43`, `EGF5 = 44-80`, `EGF6 = 81-118`; note UniProt canonical EGF-like 5 spans `404-440`):** Under these exact construct windows, `EGF5` aligns to `0.94-1.02 A` (`Protenix R1`), `1.23-1.27 A` (`Boltz-2 R1 m1`), and `1.44-1.45 A` (`MD` final). Full-chain `10 ns` MD **FAILED** the `<=3.5 A` gate (`5.487 A`; `2` `NAG` stripped, `0` `Ca2+` modeled in input despite `1DX5`'s EGF6 Ca²⁺), while its final frame moved closer to `1DX5` (`Full 5.25-5.57 A -> 3.04-3.30 A`).

---

## 5. Provenance, Licensing & Bundle Verification

- **Upstream Rights:** Every distributed HLA ectodomain (`1` Swiss-Prot + `5` TrEMBL), integrin I-domain, proinsulin C-peptide, and WT `THBD` sequence is verified `100%` verbatim against `UniProtKB` (`CC-BY-4.0`); α-thrombin heavy chain and structural templates are `wwPDB CC0 1.0`. Historical `IPD-IMGT/HLA` download files remain outside this release bundle. Canonical `MIT License` text, `3Dmol.js v3.0.0` (`BSD-3-Clause`), and all itemized embedded JS notices (`pako` MIT + Gailly/Adler Zlib, `iobuffer`, `netcdfjs`, `upng-js`, `kosua20/Rendu` FXAA, `EDTSurf`, and `Mol*/CIFTools.js` + `rcsb/mmtf-javascript`) are shipped in [`LICENSE.txt`](LICENSE.txt) and [`THIRD_PARTY_NOTICES.txt`](THIRD_PARTY_NOTICES.txt).
- **Runtime Lineage Scope:** `Protenix-v1` checkpoint SHA-256 (`e850a6b16b3d254ba9a7f67cefd9b59e111fb2036ae036d2703d050aff6ab611`), `Boltz-2` package version (`2.2.1`) & `use_msa_server`, and `OpenMM` version (`8.6.1`) were logged dynamically for **Round-2 runs only**; Round-1 runs predate version/SHA logging.
- **Verification:** Rebuilt deterministically by `pipelines/build_release_v1.py`; every file is checksummed in [`SHA256SUMS.txt`](SHA256SUMS.txt) and checked by `pipelines/check_quarantine.py`. Default `check_quarantine.py` verifies bundle hashes, templates, notices, and publication hygiene; private external-sequence separation requires the repository owner to supply `--quarantine-tsv <path>`. See [`REDTEAM_RESPONSE_LOG.md`](REDTEAM_RESPONSE_LOG.md).
