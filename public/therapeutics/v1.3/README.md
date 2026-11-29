# OpenIslet Foundry — Clean-Room Release v1.3

Open-weights computational research dataset for Type 1 Diabetes protein design across three programs: **`Islet-GUARD`**, **`Islet-SHIELD` (2-Component Autoimmune-Blockade Cocktail)**, and **`Islet-SORT`**.

Release `v1.3` preserves all locked `v1.1` Tier-1 open-weights data (`CC-BY-4.0` / `MIT`) and `v1.2` Tier-2 `boltz-2.1` cross-verification (`5` files carved out under `Boltz PBC API Terms of Service §4.3`), and upgrades **`Islet-SHIELD`** into a **two-component cocktail** by adding **Component 2 (`IsletSHIELD_Comp2_T006` targeting `HLA-DQ8 + native WT InsB:9-23`)** — built and verified **100% on open-weights Tier-1 engines** (`BindCraft-V2`, `SolubleMPNN`, `Protenix-v1 Apache-2.0`, local `Boltz-2 v2.2.1 MIT`, `OpenFold3 0.5.1 Apache-2.0`, and `OpenMM 8.6.1`).

## Quick Navigation
- **v1.3 Release Report (`Islet-SHIELD` 2-Component Cocktail & `OpenFold3`):** [`CLEANROOM_RELEASE_V1_3.md`](CLEANROOM_RELEASE_V1_3.md)
- **v1.3 Independent Red-Team Closure Ledger:** [`REDTEAM_RESPONSE_LOG_V1_3.md`](REDTEAM_RESPONSE_LOG_V1_3.md)
- **v1.2 Cross-Engine Verification Report & Audit Log:** [`CLEANROOM_RELEASE_V1_2.md`](CLEANROOM_RELEASE_V1_2.md) & [`REDTEAM_RESPONSE_LOG_V1_2.md`](REDTEAM_RESPONSE_LOG_V1_2.md)
- **v1.1 Open-Weights Baseline Report & Audit Log:** [`CLEANROOM_RELEASE_V1.md`](CLEANROOM_RELEASE_V1.md) & [`REDTEAM_RESPONSE_LOG.md`](REDTEAM_RESPONSE_LOG.md)
- **Interactive 7-Tab Offline 3D Viewer (Tier-1 Open-Weights Atlas):** [`viewer/openislet_foundry_3d_viewer.html`](viewer/openislet_foundry_3d_viewer.html)
- **Sequences (FASTA, CC-BY-4.0):** [`fasta/openislet_cleanroom_v1_3_all_leads.fasta`](fasta/openislet_cleanroom_v1_3_all_leads.fasta), [`fasta/IsletSHIELD_Comp2_T006.fasta`](fasta/IsletSHIELD_Comp2_T006.fasta), [`fasta/IsletSHIELD_Comp2_comparators.fasta`](fasta/IsletSHIELD_Comp2_comparators.fasta)
- **Islet-SHIELD Component 2 Full Audit JSON (Tier-1 CC-BY-4.0):** [`metrics/islet_shield_comp2_v1_3_audit.json`](metrics/islet_shield_comp2_v1_3_audit.json)
- **Shared Rollups & MD Traces (Tier-1 CC-BY-4.0):** [`metrics/cleanroom_developability_audit.json`](metrics/cleanroom_developability_audit.json), [`metrics/four_seed_consensus_summary.json`](metrics/four_seed_consensus_summary.json), [`metrics/openmm_10ns_summary.json`](metrics/openmm_10ns_summary.json), [`metrics/md_traces/`](metrics/md_traces/). *(Note: `metrics/sample_level_gate_audit.json` and `metrics/overlays_geometry_audit.json` remain `v1.1/v1.2`-scoped; all `v1.3` Component 2 sample-level and overlay metrics live in `metrics/islet_shield_comp2_v1_3_audit.json`.)*
- **Inherited v1.2 Tier-2 `boltz-2.1` Verification (Boltz PBC ToS §4.3):** [`metrics/boltz21_v1_2_verification_audit.json`](metrics/boltz21_v1_2_verification_audit.json), `structures/*_boltz21_s0.cif`
- **Provenance, Licenses & Cryptographic Manifest:** [`PROVENANCE.json`](PROVENANCE.json), [`LICENSE.txt`](LICENSE.txt), [`THIRD_PARTY_NOTICES.txt`](THIRD_PARTY_NOTICES.txt), [`SHA256SUMS.txt`](SHA256SUMS.txt)
