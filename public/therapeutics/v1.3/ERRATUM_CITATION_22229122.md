# Governed Citation & Coverage-Scope Erratum — Therapeutics Release `v1.3`

- **Applies To (Immutable Checksum-Locked Archive):** `public/therapeutics/v1.3/CLEANROOM_RELEASE_V1_3.md` (line 10) and `public/therapeutics/v1.3/REDTEAM_RESPONSE_LOG_V1_3.md` (line 18).
- **Archive Integrity Notice:** All 76 files listed in `public/therapeutics/v1.3/SHA256SUMS.txt` (manifest SHA-256 `aa3b25f43a04c975944b9c087e9034faa9e0da8528e0a393d6f3d83221875932`) are preserved byte-for-byte intact without retroactive mutation. This companion erratum formally supersedes the two historical citation and coverage-denominator statements below.

## 1. Quarantine of Erroneous `PMID 22229122` & Synchronized Replacements

Historical `v1.3` release notes misattributed `PMID 22229122` (an unrelated publication) to Noble & Valdes. `PMID 22229122` is permanently quarantined (`EXCLUDED / ERROR`) and replaced across active Website surfaces (`src/data/therapeutics.ts`) with the two verified primary HLA-DQ T1D genetics reviews carrying exact NCBI PubMed titles:

1. **Noble JA & Valdes AM (2011).** *Genetics of the HLA region in the prediction of type 1 diabetes.* *Curr. Diab. Rep.* `PMID 21912932`.
2. **Noble JA & Erlich HA (2012).** *Genetics of type 1 diabetes.* *Cold Spring Harb. Perspect. Med.* `PMID 22315720`.

## 2. Removal of Unsupported Ancestry-Specific `~90%` Patient/Risk-Allele Coverage Estimate

The historical `v1.3` text (`CLEANROOM_RELEASE_V1_3.md:10`, `REDTEAM_RESPONSE_LOG_V1_3.md:18`, and earlier `src/data/therapeutics.ts` lines 491, 497, and 509) cited an unsupported `~90%` European-ancestry HLA-DQ coverage figure while shifting between risk-allele and patient denominators. That unsubstantiated percentage is removed from active `src/data/therapeutics.ts` and formally superseded for the locked `v1.3` archive until an independently defined, ancestry-stratified patient coverage denominator is verified from primary cohort data. (Note: the structural `<=90%` DQ-beta heavy-atom contact-share design gate is an unrelated geometric metric and remains intact.)
