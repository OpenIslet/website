// Regression suite covering every evidence-connector ASTRA finding (ASTRA-01, 02, 03, 07, 08, 09, 24, 25, 26, 27, 28)
// directly against the built bundle and MCP server.
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Bundle } from '../src/core/bundle';
import { FsStore } from '../src/node/fs-store';
import { searchStudies } from '../src/core/search';
import { conflictingEvidence, getStudy } from '../src/core/studies';
import { bundleDir } from './helpers';

const bundle = new Bundle(new FsStore(path.dirname(bundleDir)), path.basename(bundleDir));

describe('ASTRA evidence-connector audit regressions', () => {
  it('ASTRA-01: human_only search excludes murine efficacy outcomes M0428:O4 & M0428:O5 while preserving Burke human findings', async () => {
    const res = await searchStudies(bundle, { query: 'murine model of lupus nephritis', human_only: true, limit: 5 });
    const allMatchedIds = res.items.flatMap((it) => it.matching_findings.map((f) => f.id));
    expect(allMatchedIds).not.toContain('M0428:O4');
    expect(allMatchedIds).not.toContain('M0428:O5');

    // Burke et al. (PMID 31341059) human observations still remain available under human_only
    const burke = await getStudy(bundle, '31341059');
    expect(burke.found).toBe(true);
    if (burke.found) {
      const o4 = burke.findings.find((f) => f.id === 'M0428:O4');
      const o5 = burke.findings.find((f) => f.id === 'M0428:O5');
      expect(o4?.outcome_tier).toBe('T5_Rodent_or_Xenogeneic_Only');
      expect(o5?.outcome_tier).toBe('T5_Rodent_or_Xenogeneic_Only');
      expect(burke.findings.some((f) => f.outcome_tier === 'T1_Human_Clinical' || f.outcome_tier === 'T4_Human_Islet_or_SC_Islet_InVitro')).toBe(true);
    }
  });

  it('ASTRA-02: null filter returns exact source-coded null outcomes (1,847) and M0096:O20 is mixed, not neutral', async () => {
    const all = await bundle.findings();
    const nullFindings = all.filter((f) => f.direction === 'null');
    const mixedFindings = all.filter((f) => f.direction === 'mixed');
    const unknownFindings = all.filter((f) => f.direction === 'unknown');
    const descriptiveFindings = all.filter((f) => f.direction === 'descriptive');
    expect(nullFindings.length).toBe(1847);
    expect(mixedFindings.length).toBe(3275);
    expect(unknownFindings.length).toBe(540);
    expect(descriptiveFindings.filter((f) => !f.evidence_use)).toHaveLength(68);
    expect(descriptiveFindings.filter((f) => f.evidence_use === 'descriptive_only')).toHaveLength(61);
    expect(all.filter((f) => f.direction === 'neutral').length).toBe(0);

    const chung = await getStudy(bundle, '33569400');
    expect(chung.found).toBe(true);
    if (chung.found) {
      const o20 = chung.findings.find((f) => f.id === 'M0096:O20');
      expect(o20?.direction).toBe('mixed');
      expect(o20?.result).toContain('mixed');
    }
  });

  it('ASTRA-03: PETITE-T1D single-arm trial has zero control arms and PMID 20463639 active arm stays non-control', async () => {
    const petite = await getStudy(bundle, '41196293');
    expect(petite.found).toBe(true);
    if (petite.found) {
      expect(petite.arms.filter((a) => a.is_control)).toHaveLength(0);
    }

    const sertoli = await getStudy(bundle, '20463639');
    expect(sertoli.found).toBe(true);
    if (sertoli.found) {
      const grpD = sertoli.arms.find((a) => a.id.includes('A4_groupD'));
      expect(grpD).toBeTruthy();
      expect(grpD?.is_control).toBe(false);
    }
  });

  it('ASTRA-07: get_study returns full untruncated outcome wording preserving qualifications past 260 chars', async () => {
    const m0474 = await getStudy(bundle, 'M0474');
    expect(m0474.found).toBe(true);
    if (m0474.found) {
      const o20 = m0474.findings.find((f) => f.id === 'M0474:O20');
      expect(o20?.outcome.length).toBeGreaterThan(300);
      expect(o20?.outcome).toMatch(/Not significantly different/i);
    }

    const p2986 = await getStudy(bundle, '29862647');
    expect(p2986.found).toBe(true);
    if (p2986.found) {
      const o2 = p2986.findings.find((f) => f.id === 'PMID:29862647:O2');
      expect(o2?.outcome.length).toBeGreaterThan(300);
      expect(o2?.outcome).toMatch(/confounding/i);
    }
  });

  it('ASTRA-08: get_study retains table column c6 without duplicating table_id and distinguishes missing primary quote digest', async () => {
    const m0639 = await getStudy(bundle, 'M0639');
    expect(m0639.found).toBe(true);
    if (m0639.found) {
      const o5 = m0639.findings.find((f) => f.id === 'M0639:O5');
      expect(o5?.location_in_paper).toContain('col c6');
      expect(o5?.location_in_paper).not.toMatch(/tbl1.*tbl1/);
    }

    const p3913 = await getStudy(bundle, '39137044');
    expect(p3913.found).toBe(true);
    if (p3913.found) {
      const o1 = p3913.findings.find((f) => f.id === 'PMID:39137044:O1');
      expect(o1?.quote_sha256).toBeNull();
      expect(o1?.quote_digest_available).toBe(false);
      expect(p3913.notes.join(' ')).toMatch(/no primary-sentence SHA-256 digest available/i);
    }
  });

  it('ASTRA-09: all six DOI-only empirical records return verified publisher first authors and real titles', async () => {
    const cases: Array<[string, string, RegExp]> = [
      ['DOI:10.1016/j.celbio.2026.100455', 'Brassard JA', /bioartificial organs/i],
      ['M0147', 'Achón Buil B', /dual safety switch/i],
      ['M0148', 'Jin J', /suicide gene system/i],
      ['M0333', 'Weizman OE', /B7-H4/i],
      ['M0334', 'Honoré C', /Mesenchymal Off-Target/i],
      ['M0349', 'Karbalaei-Heidari HR', /Architecture Matters/i],
    ];
    for (const [id, expectedAuthor, titleRe] of cases) {
      const st = await getStudy(bundle, id);
      expect(st.found, `missing ${id}`).toBe(true);
      if (st.found) {
        expect(st.authors.first).toBe(expectedAuthor);
        expect(st.title).toMatch(titleRe);
        expect(st.title).not.toMatch(/^(?:Preprint DOI|ADA 2026 Late-Breaking Abstract)/i);
      }
    }
  });

  it('ASTRA-24: rejects unassigned/legend/non-significant p values from structured fields while keeping attributable bounds', async () => {
    for (const [studyId, outcomeId] of [
      ['19459803', 'R1_0047:O14'],
      ['23274902', 'M0486:O21'],
      ['28620237', 'M0450:O13'],
    ]) {
      const st = await getStudy(bundle, studyId);
      expect(st.found).toBe(true);
      if (st.found) {
        const out = st.findings.find((f) => f.id === outcomeId);
        expect(out, `${studyId} ${outcomeId}`).toBeTruthy();
        expect(out?.statistics.p_value).toBeUndefined();
        expect(out?.statistics.p_value_bound).toBeUndefined();
        expect(out?.statistics.p_value_text).toBeTruthy();
      }
    }

    // Attributable p value survives
    const chung = await getStudy(bundle, '33569400');
    expect(chung.found).toBe(true);
    if (chung.found) {
      const o20 = chung.findings.find((f) => f.id === 'M0096:O20');
      expect(o20?.statistics.p_value_relation).toBe('<');
      expect(o20?.statistics.p_value_bound).toBe(0.0001);
    }
  });

  it('ASTRA-25: registry enrollment and non-mean scalars are never emitted as treatment_mean/control_mean', async () => {
    const all = await bundle.findings();
    const MEAN_TYPES = new Set(['mean_sem', 'mean_sd', 'mean_unspecified_spread']);
    for (const f of all) {
      if (f.stat.treatment_mean != null || f.stat.control_mean != null) {
        expect(MEAN_TYPES.has(f.stat.type), `${f.id} has mean with non-mean stat_type=${f.stat.type}`).toBe(true);
      }
    }
    const nct = await getStudy(bundle, 'NCT02064309');
    expect(nct.found).toBe(true);
    if (nct.found) {
      const o2 = nct.findings.find((f) => f.id === 'M0276:O2');
      expect(o2?.statistics.treatment_mean).toBeUndefined();
      expect(o2?.statistics.statistic_type).toBe('descriptive scalar');
      expect(String(o2?.statistics.intervention_value)).toBe('4.0');
    }
  });

  it('ASTRA-26: IFIH1 noninformative edge contributes 0 upgrades and MAFA domain-mismatched edge is flagged', async () => {
    const ifih1 = await conflictingEvidence(bundle, 'IFIH1', 15);
    expect(ifih1.found).toBe(true);
    expect(ifih1.counts.upgrade_only).toBe(0);
    expect(ifih1.counts.noninformative).toBeGreaterThanOrEqual(1);
    expect(ifih1.noninformative.some((x) => x.pmid === '26275108')).toBe(true);

    const mafa = await conflictingEvidence(bundle, 'MAFA', 20);
    expect(mafa.found).toBe(true);
    const o10 = mafa.improved.find((x) => x.id === 'R1_0108:O10');
    if (o10) {
      expect(o10.applicability).toBe('domain_mismatch');
      expect(o10.primary_certification_eligible).toBe(false);
    }
    expect(mafa.counts.domain_limited_studies).toBeGreaterThanOrEqual(1);
  });

  it('ASTRA-27: modeled outcomes return modeled, trial administration returns administrative, and source_scope exposes exact classes', async () => {
    const modelStudy = await getStudy(bundle, '27872862');
    expect(modelStudy.found).toBe(true);
    if (modelStudy.found) {
      const o1 = modelStudy.findings.find((f) => f.id === 'M0263:O1');
      expect(o1?.outcome_provenance).toBe('modeled');
    }

    const regStudy = await getStudy(bundle, 'NCT01967186');
    expect(regStudy.found).toBe(true);
    if (regStudy.found) {
      const o1 = regStudy.findings.find((f) => f.id === 'M0510:O1');
      expect(o1?.outcome_provenance).toBe('administrative');
    }

    const protocols = await searchStudies(bundle, { source_scope: 'protocols', limit: 25 });
    expect(protocols.total).toBe(11);
    expect(protocols.items.every((i) => i.record_class === 'trial_registry_protocol')).toBe(true);

    const models = await searchStudies(bundle, { source_scope: 'models', limit: 25 });
    expect(models.total).toBe(4);
    expect(models.items.every((i) => i.record_class === 'computational_model_or_simulation')).toBe(true);
  });

  it('ASTRA-28: B2M empirical cross-test studies keep topic coverage cross-reference without fabricating a causal synergy claim', async () => {
    const b2m = await conflictingEvidence(bundle, 'B2M', 10);
    expect(b2m.found).toBe(true);
    expect(b2m.tradeoffs).toHaveLength(0);
    const cov = b2m.cross_test_coverage.find((c) => c.pmid === '28504668');
    expect(cov).toBeTruthy();
    expect(cov?.note).toMatch(/not a measured causal/i);
  });
});
