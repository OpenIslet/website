# OpenIslet Foundry — Clean-Room Release v1.2 (Two-Tier Computational Research Dataset)

> [!IMPORTANT]
> **Scope & Two-Tier Licensing:** Release `v1.2` preserves the complete, locked `v1.1` Tier-1 open-weights clean-room baseline (`51` files; `CC-BY-4.0` / `MIT`; `Islet-SHIELD` pre-registered gates: `4` PASS, `1` PARTIAL, `5` FAIL out of `10` — unchanged) and adds a **Tier-2 16-complex / 48-model hosted cross-engine verification audit** run on the commercial-friendly **Boltz API (`boltz-2.1`)** governed by **Boltz PBC API Terms of Service §4.3** (explicitly carved out from `CC-BY-4.0` in [`LICENSE.txt`](LICENSE.txt) Section 3 because §4.3 prohibits using Boltz API outputs to train competing AI/ML models). **All designed sequences remain computational hypotheses; zero wet-lab measurements exist.** Zero non-commercial-only models (`AlphaFold 3`, `AlphaGenome`, or non-Apache-2.0 Protenix checkpoints) were used.

---

## 1. What Changed From v1.1 to v1.2

1. **Unchanged Tier-1 (`v1.1`) Open-Weights Core:** All six FASTA sequences, all 10 pre-registered `QF09_pI2` gates (`4` PASS, `1` PARTIAL, `5` FAIL — see [`CLEANROOM_RELEASE_V1.md`](CLEANROOM_RELEASE_V1.md)), all 186 `Protenix-v1` models, open `Boltz-2 (v2.2.1)`, all five `10.0 ns` `OpenMM 8.6.1` MD trajectories, and the standalone 6-tab Tier-1 3D HTML viewer remain strictly anchored to Tier-1 open-weights engines. No `v1.1` gate failure is overridden by `boltz-2.1`.
2. **Added Tier-2 (`v1.2`) Hosted Cross-Engine Verification (`16` complexes / `48` models on `boltz-2.1`):** Every primary complex, matched negative/variant control, and a minus-`Ca2+` THBD ablation (`V12_16`) was audited across 3 diffusion samples (`metrics/boltz21_v1_2_verification_audit.json`), with 4 representative `.cif` structures shipped in `structures/` under [`LICENSE.txt`](LICENSE.txt) Section 3.

---

## 2. Program 1 (`Islet-SHIELD` · `QF09_pI2`) — `boltz-2.1` 8-Complex / 24-Model Cross-Check

| Complex (`n=3` samples each) | `boltz-2.1` Binding Conf. | Binder `pLDDT` | Pep Contacts (`%`) | `iPAE (D<->pep)` | `iPAE (D<->DQa / DQb)` | `iPDE` | Clashes |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DQ8-trans + HIP11** *(on-target)* | `0.35197` | `88.5-92.0` | `44-49` (`17.5-21.8%`) | `1.96-2.43 A` | `2.08-2.57` / `2.97-3.68 A` | `0.28-0.32` | `0/3` |
| **DQ2.5 + HIP11** *(on-target)* | `0.02584` | `64.0-78.0` | `39-44` (`18.1-21.0%`) | `4.37-6.91 A` | `4.55-7.21` / `5.74-8.35 A` | `0.66-1.15` | `0/3` |
| DQ2.5 + `glutenin_L1` *(v1.1 Ptx 0.823)* | `0.00071` | `60.5-64.5` | `0` (`0.0%`) | `8.43-9.54 A` | `5.70-6.98` / `5.55-6.80 A` | `0.67-0.81` | `0/3` |
| DQ2.5 + `Self_IGKV2_EAED` *(v1.1 Ptx 0.709)* | `0.00128` | `62.9-65.8` | `0` (`0.0%`) | `9.36-10.35 A` | `6.42-7.24` / `6.36-7.08 A` | `0.83-0.93` | `0/3` |
| DQ8-trans + `Cpep_Nterm` *(v1.1 Ptx 0.580)* | `0.00003` | `60.5-62.5` | `0` (`0.0%`) | `5.52-6.64 A` | `2.37-3.17` / `2.35-3.22 A` | `0.36-0.48` | `0/3` |
| DQ2.5 + `CLIP1` *(neg. peptide ctrl)* | `0.00113` | `64.7-70.0` | `0` (`0.0%`) | `7.72-12.19 A` | `3.98-8.33` / `3.83-8.25 A` | `0.53-1.14` | `0/3` |
| DQ2.5 + HIP11 + scrambled `NULL` | `0.00025` | `32.5-36.5` | `0-9` (`0.0-1.7%`) | `4.47-11.60 A` | `2.01-9.53` / `1.91-9.54 A` | `0.34-1.42` | `0/3` |
| DQ2.5 + HIP11 + folded `AAA` | `0.00005` | `71.2-74.9` | `0` (`0.0%`) | `7.81-12.26 A` | `4.20-8.25` / `4.02-7.82 A` | `0.53-1.03` | `0/3` |

- **Where `boltz-2.1` agrees with `v1.1`:**
  - **`DQ2.5 + HIP11` binding-helix convergence:** All three models (`Protenix-v1`, open `Boltz-2 v2.2.1`, and `boltz-2.1`) place the N-terminal helix `1-20` over `HIP11` within `1.04-1.82 A` (`Protenix-v1`) and `1.01-1.21 A` (`Boltz-2 v2.2.1`), `0/3` clashes, static `6DFX` TCR overlap `86.2-87.3%` across all 3 samples (`DQ8-trans`: `87.1-88.3%`).
  - **Clean separation of peptide contacts in `boltz-2.1`'s own poses:** Only the two `HIP11` on-target complexes make substantial peptide contacts (`39-49` contacts; `17.5-21.8%` share); all three `v1.1`-flagged off-targets (`glutenin_L1`, `Self_IGKV2_EAED`, `DQ8-trans + C-peptide`) plus `CLIP1` and folded `AAA` make `0` peptide contacts (`0.0%`), and scrambled `NULL` makes `0-9` (`0.0-1.7%`).
- **Critical scientific caveats & cross-engine discrepancies (exposed by Round-1 red-team audit):**
  1. **2-residue peptide register flip on `DQ8-trans + HIP11` (`NOT` cross-engine pose convergence):** Although `boltz-2.1` gives `DQ8-trans + HIP11` its highest binding score (`0.35197`, `binder pLDDT 88.5-92.0`, internal 3-sample RMSD `2.12 A`, `0/3` clashes), aligning `V12_02 s0` onto `v1.1 Protenix-v1 DQ8-trans + HIP11` (`s101/202/303`) reveals a **2-residue groove register flip** (`peptide Cα RMSD 6.33-6.64 A`, full-binder Cα RMSD `4.90-5.26 A`, H1 `1-20` `1.14-2.63 A`): `Protenix-v1` uses the published `Wiles et al. 2021` `GSE.8E3` shifted `DQ8-trans` register (`LQPLALEAE`), whereas `boltz-2.1` places `HIP11` in the unshifted `DQ2.5` register (`PLALEAEDL`, `0`-residue shift vs `V12_01`).
  2. **Peptide register shifts confound ALL THREE off-target disagreements — `boltz-2.1` does NOT clear `Self_IGKV2_EAED` or `glutenin_L1`:**
     - `Self_IGKV2_EAED` (`V12_04` vs `Protenix s202`): `boltz-2.1` shifts the peptide `-1` residue (`orientation: parallel`), moving `EAED` out of the `HIP11` register; thus `0%` peptide contact in `boltz-2.1` does **not** falsify `EAED`-register cross-reactivity.
     - `glutenin_L1` (`V12_03` vs `Protenix s202`): `boltz-2.1` shifts the peptide `1` residue (`orientation: parallel`), likewise leaving celiac `glutenin_L1` an unresolved bench test.
     - `DQ8-trans + Cpep_Nterm` (`V12_05` vs `Protenix s101`): reveals that `v1.1 Protenix-v1 s101` (`0.580`) docked the peptide **`antiparallel_inverted` (N->C backwards!)**, whereas `boltz-2.1` docks it in canonical N->C orientation (`LQVGQVELG` register, putting `EAED` outside the groove).
  3. **Absolute `DQ2.5` binding call & MHC-stalk PAE calibration pathology:** On `DQ2.5 + HIP11`, `boltz-2.1` `binding_confidence` is **`0.02584` (`2.6%` — an absolute non-binding call, ~97.4% probability of non-binding)** with weak binder `pLDDT` (`64.0-78.0`, below `DQ8-trans` `88.5-92.0`) and full-binder Cα RMSD `7.60-8.59 A` vs `Protenix-v1` (`3.32-4.17 A` vs open `Boltz-2 v2.2.1`). Moreover, on the membrane-proximal MHC α2/β2 stalk, several non-binders achieve **tighter `iPAE(D<->DQa/DQb)` and `iPDE` than on-target `DQ2.5 + HIP11`**: `V12_05` (`2.35-3.22 A`, `iPDE 0.36-0.48`), folded `AAA` s1/s2 (`4.02-4.32 A`, `iPDE 0.53-0.57`), `CLIP1` s2 (`3.83-3.98 A`, `iPDE 0.53`), and unfolded scrambled `NULL` `V12_07` (`binder pLDDT 32.5-36.5`, yet `iPAE(D<->DQa/DQb) = 1.91-2.01 A` and `iPAE(D<->pep) = 4.47-4.72 A` overlapping on-target `DQ2.5` `4.37-6.91 A`). Wet-lab SPR/BLI selectivity testing against all three flagged off-targets remains mandatory.

---

## 3. Program 2 (`Islet-SORT` · `t003_seq10`) — `boltz-2.1` 4-Complex / 12-Model Cross-Check

*(Note: `binding_confidence` is `null` across all `Islet-SORT` and `Islet-GUARD` jobs because the `boltz-2.1` `protein_protein_binding` API rejects inputs containing non-protein entities such as ions or glycans.)*

| Complex (`n=3` samples each) | Protein `iPTM` | Complex `pLDDT` | `iPAE (A<->B)` | `iPDE` | Clashes & Min Glycan Dist |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **WT ITGA1 + 3xMan3 + Mg2+ + `t003_seq10`** | `0.879-0.941` | `0.819-0.841` | `4.08-6.14 A` | `0.91-1.51` | `0/3` prot · `0/3` gly (min `2.93-4.18 A`) |
| ITGA1 `N317Q` + 2xMan3 + Mg2+ + `t003_seq10` | `0.910-0.928` | `0.845-0.870` | `4.09-4.81 A` | `0.66-0.82` | `0/3` prot · `0/3` gly (min `7.90-9.56 A`) |
| Paralog `ITGA2_full200` + 1xMan3 + Mg2+ + `t003_seq10` | `0.578-0.928` | `0.825-0.869` | `4.02-12.90 A` | `0.61-2.79` | `0/3` prot · `0/3` gly (min `13.63-15.24 A`) |
| WT ITGA1 + 3xMan3 + Mg2+ + `t003_seq3`-NULL | `0.715-0.795` | `0.728-0.732` | `8.92-13.12 A` | `2.94-4.45` | `0/3` prot · `0/3` gly (min `2.67-3.38 A`) |

- **Glycan clearance & opposite `N317Q` trend:** On WT glycosylated `ITGA1 + 3xMan3GlcNAc2 + Mg2+`, `t003_seq10` clears all three 5-sugar trees (`0/3` glycan clashes, `0/3` protein clashes, min glycan distance `2.93-4.18 A`, where `s0`'s `2.93 A` proximity is to `Asn217` chain D rather than `Asn317` chain E at `4.29 A`; internal 3-sample max Cα RMSD `2.55 A`), though cross-engine Cα RMSD vs `Protenix-v1 s101` (`3.70-4.32 A`; centroid shift `3.08-3.50 A`) exceeds `3.5 A`. Removing `Asn317` (`N317Q`, `V12_13`) **improves** `boltz-2.1` confidence across every metric (`iPDE 0.91-1.51 -> 0.66-0.82`, `iPAE 4.08-6.14 -> 4.09-4.81 A`, `pLDDT 0.819-0.841 -> 0.845-0.870`) — the opposite direction to `Protenix-v1` (`0.739 -> 0.589`), keeping `+/- PNGase-F` a required wet-lab check.
- **Specificity risk sharpened (`ITGA2 s0` beats all WT `ITGA1` samples):**
  - `V12_09` (`ITGA2` paralog) sample 0 **outscores all 3 samples of on-target WT `ITGA1` on `iptm` (`0.936` vs `0.856-0.914`), `iPAE` (`4.02` vs `4.08-6.14 A`), `iPDE` (`0.608` vs `0.911-1.515`), `complex_plddt` (`0.869` vs `0.819-0.841`), and `structure_confidence` (`0.882` vs `0.826-0.847`)** (`prot_iptm 0.928` vs WT `0.879-0.941`) by docking directly on the `ITGA2` MIDAS face via **`B:GLU71.OE2`–`Mg2+` coordination (`2.54 A`)** (whereas on `ITGA1`, hydrophobic `B:TRP52.CZ3` sits `2.85-3.38 A` from `Mg2+`).
  - Note that scrambled `NULL` (`V12_10`) is **composition-matched to `t003_seq3` only** (7 AA composition differences vs `t003_seq10`, matching `v1.1` `R2SO_NULL`), and `2M32` collagen overlap remains non-selective (`t003_seq10` `40.2-43.7%` vs `NULL` `27.9-51.9%`). Screening a small 5-10 candidate batch against `ITGA1` vs `ITGA2` remains mandatory.

---

## 4. Program 3 (`Islet-GUARD` · `THBD EGF4-6`) — `boltz-2.1` Triad + Minus-`Ca2+` Ablation

| Variant (`n=3` samples each) | Native (`EGF5 <3 A`) | `1DX5` M/I `EGF5` RMSD | `1DX5` 4-Copy Full RMSD | `iPAE (A<->B)` | `Ca2+` to THBD | Pos 44 to Thrombin | Clashes (`A<->B`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **THBD `M406L` + Ca2+ + 2xNAG** | `3/3` | `1.08-1.36 A` | `4.47-4.92 A` | `7.86-8.11 A` | `2.36-2.38 A` | `6.59-7.12 A` | `0/3` |
| THBD `M406L` + 2xNAG *(no Ca2+ ablation)* | `3/3` | `1.19-1.53 A` | `4.45-6.37 A` | `8.36-8.94 A` | `no Ca2+` | `6.56-6.82 A` | `0/3` |
| THBD `WT` + Ca2+ + 2xNAG | `3/3` | `1.11-1.28 A` | `4.05-5.50 A` | `7.83-8.00 A` | `2.36-2.37 A` | `8.12-8.43 A` | `0/3` |
| THBD `M406I` + Ca2+ + 2xNAG | `3/3` | `0.92-1.38 A` | `3.87-4.77 A` | `7.34-7.72 A` | `2.36-2.39 A` | `7.40-8.26 A` | `0/3` |

- **De-confounded `Ca2+` vs engine attribution:** The minus-`Ca2+` ablation (`V12_16`, `M406L + 2xNAG` without `Ca2+`) **also** docks `3/3` native onto `1DX5` Exosite-I (`EGF5` `1.19-1.53 A`, full M/I `4.45-6.19 A`, `prot_iptm 0.846-0.853` vs `+Ca2+` `EGF5` `1.08-1.36 A`, full M/I `4.47-4.61 A`, `prot_iptm 0.862-0.872`). Therefore, eliminating the bimodal off-site mode relative to `v1.1` matched-MSA `Protenix-v1` (which already included `2xNAG`) is primarily an **engine effect** (`boltz-2.1`, whose training data includes `1DX5`), while `Ca2+` provides only a modest incremental tightening of full-chain geometry and `prot_iptm`.
- **Geometry details & scope:** `EGF5` internal 3-sample convergence is `<=2.5 A` across all four arms (`0.81-1.01 A`); full-THBD internal 3-sample spread is `1.57-2.34 A` with `Ca2+` vs `2.66 A` without `Ca2+`. `iPAE(A<->B)` reflects flexible EGF4/EGF6 tails (`7.34-8.11 A` with `Ca2+`; `8.36-8.94 A` without `Ca2+`), `NAG` glycans sit `>=16 A` clear of thrombin (`0` `NAG`-thrombin clashes), and `EGF5` RMSD uses `SequenceMatcher`-paired Cαs (`n=36` on `M406L`/`M406I` excluding mutated pos `44`, `n=37` on `WT`). Minor local Boltz-2.1 diffusion bond compression is present on non-interface `Asn20`/`Asn47` glycosidic linkages (`~1.08-1.15 A` on a subset of models). Oxidation resistance and cofactor gain remain grounded in experimental biochemistry (Glaser 1992 `PMID 1334978`; Clarke 1993 `PMID 8384206`), not proved by docking.

---

## 5. Provenance, Licensing & Bundle Verification

- **Two-tier licensing & Freedom-to-Operate:**
  - **Tier 1 (`v1.1` core — `CC-BY-4.0` / `MIT`):** All 6 FASTA sequences, Tier-1 structures, 186 `Protenix-v1` (`Apache-2.0`) & open `Boltz-2 v2.2.1` (`MIT`) audits, 5 `OpenMM 8.6.1` MD traces, and the standalone 6-tab HTML viewer.
  - **Tier 2 (`v1.2` cross-verification — Boltz PBC API Terms of Service §4.3):** `metrics/boltz21_v1_2_verification_audit.json` and the 4 `structures/*_boltz21_s0.cif` files (16 exact `prediction_id`s archived in `PROVENANCE.json`). Explicitly carved out from `CC-BY-4.0` in [`LICENSE.txt`](LICENSE.txt) Section 3 (usable for academic, non-profit, and commercial therapeutic R&D; prohibits training competing AI/ML models).
- **Verification:** Rebuilt deterministically by `pipelines/build_release_v1_2.py`, checksummed in [`SHA256SUMS.txt`](SHA256SUMS.txt), and verified by `pipelines/check_release_v1_2.py`. See [`REDTEAM_RESPONSE_LOG_V1_2.md`](REDTEAM_RESPONSE_LOG_V1_2.md).
