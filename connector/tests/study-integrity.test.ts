import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { bundle, connect, connectorRoot, readJson } from './helpers';
import { conflictingEvidence } from '../src/core/studies';
// @ts-expect-error Node's bundle generator is a JavaScript module.
import { projectStudyFields, parsePValue } from '../scripts/study-statistics.mjs';

let session: Awaited<ReturnType<typeof connect>>;
beforeAll(async () => { session = await connect(); });
afterAll(async () => { await session.close(); });

// Includes the mapped list PMID:33722583:O3. None of these records
// supports a standalone scalar attached to the complete comparison.
const unlinked = new Set(`
  R1_0067:O1 R1_0067:O8 R1_0067:O10 R1_0067:O11 R1_0067:O12 R1_0067:O13 M0291:O2
  R1_0102:O3 R1_0104:O1 R1_0104:O2 M0450:O2 M0035:O1 PMID:29345283:O17 PMID:29345283:O19
  R1_0116:O1 R1_0122:O11 M0246:O9 M0105:O13 M0426:O1 R1_0145:O31 R1_0152:O6
  M0099:O8 M0099:O25 M1557:O6 M1557:O7 PMID:33722583:O3 M0416:O7 M0416:O8
  M0215:O15 M0412:O15 R1_0189:O15 M0211:O1 M0211:O6 M0211:O9 M0211:O10
  R1_0197:O15 M0398:O13 M0025:O5 R1_0218:O6 M0191:O2 M0191:O3 M0083:O2
  M0081:O7 M2110:O15 M2110:O31 R1_0259:O1 R1_0259:O2 R1_0259:O3 R1_0259:O4
  R1_0259:O11 R1_0259:O12 R1_0259:O13 R1_0259:O14 R1_0259:O15 R1_0259:O18 M1964:O5
  M1964:O6 M1917:O15 M1917:O16 M1917:O17 M0071:O10 M0167:O18 M0167:O19
  M1842:O2 M1842:O3 M1842:O4 R1_0318:O1 R1_0321:O5 M0064:O5 M1905:O27
  R1_0345:O17 M1423:O10 M1423:O11 M1423:O12 R1_0349:O10 R1_0349:O16 M1910:O11
  M1910:O12 M1910:O16 R1_0361:O4 R1_0361:O5 M0351:O1 M0160:O1 M0160:O2
`.trim().split(/\s+/));

it('keeps each label and statistic complete around former boundaries', () => {
  for (const token of ['−1.23e−14', '-2.31E-10', 'day 164', '👩🏽‍🔬', 'a\u0301']) {
    for (const delta of [-1, 0, 1, token.length - 1]) {
      const make = (size: number) => 'x'.repeat(size - token.length + delta) + token;
      const raw = {
        comparison_arms: make(140) + ' vs ' + make(120), p_value_or_ci: make(240),
        intervention_value: make(120), comparator_value: make(120), stat_type: 'qualitative_with_pvalue',
      };
      expect(projectStudyFields(raw)).toMatchObject({
        factor: make(140), comparator: make(120),
        stat: { p_text: make(240), intervention_value: make(120), comparator_value: make(120) },
      });
    }
  }
});

it('requires a complete statistic with an endpoint, contrast and scope', () => {
  const row = { endpoint_name: 'single endpoint', comparison_arms: 'A1 vs A2', stat_type: 'mean_sd', p_value_or_ci: 'p = 1e-7' };
  expect(parsePValue(row)).toMatchObject({ status: 'exact', p: 1e-7 });
  expect(parsePValue({ ...row, p_value_or_ci: 'p ≤ 0.005' })).toMatchObject({ status: 'bound', p_bound: 0.005, p_relation: '<=' });
  expect(parsePValue({ ...row, p_value_or_ci: '95% CI 0.5 to 0.9' }).status).toBe('ci_only');
  for (const change of [
    { comparison_arms: 'A1 vs A2 vs A3' }, { endpoint_name: '' }, { stat_type: 'qualitative_no_pvalue' },
    { stat_type: 'qualitative_statement_only' }, { p_value_or_ci: 'p = 0.1–0.3' }, { p_value_or_ci: 'p = .01, .03' },
    { p_value_or_ci: 'p < .05 selection threshold' }, { p_value_or_ci: 'p=.05 (omnibus only)' },
    { comparison_arms: 'A1 vs A1' }, { p_value_or_ci: '0.05' }, { quantitative_summary: 'compared across doses' }, { p_value_or_ci: 'p = 1e-500' }, { p_value_or_ci: 'p = .05 for another endpoint' },
  ]) {
    const stat = parsePValue({ ...row, ...change });
    expect(stat.p).toBeNull();
    expect(stat.p_bound).toBeUndefined();
  }
});

it('joins every exported outcome once through the transport, with no field or prose cuts', async () => {
  const raw = JSON.parse(fs.readFileSync(path.join(connectorRoot, 'export/data/extracted/context_evidence_graph_v1.json'), 'utf8')).outcomes;
  const b = bundle();
  const records = new Map((await b.findings()).map(f => [f.id, f]));
  const index = readJson('studies/index.json');
  const seen = new Set<string>();
  const descriptiveIds = new Set<string>(), descriptiveStudies = new Set<string>();
  const kinds = new Map<string, number>();
  const states = new Map<string, number>();
  const cut = new Set<string>();
  const atLimit: string[] = [];
  const split: string[] = [];
  const screened: string[] = [];
  let longer = 0, cohort = 0, withheldQualitative = 0, qualitativeMissing = 0;
  const visible = (v: unknown) => v == null || /^\[(Structured\s|REDACTED_)/i.test(String(v).trim()) ? '' : String(v).trim();
  const clean = (v: string) => v.replace(/_/g, ' ').trim().replace(/\s+/g, ' ').replace(/\bGate\s?(\d[AB]?)/gi, 'Test $1');
  const count = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const { pmid } of index) {
    const result = await session.call('get_study', { pmid });
    assert(!result.isError && result.structuredContent?.study, pmid);
    for (const f of result.structuredContent.study.findings) {
      const id = f.id;
      const o = raw[id], row = records.get(id), s = f.statistics;
      assert(!seen.has(id) && o && row && row.pmid === pmid, id);
      seen.add(id);
      assert(f.quote === null && f.quote_withheld, id);
      if (o.evidence_use === 'descriptive_only') {
        // These new context records have no statistical comparison. Check
        // the actual transport separately and retain every earlier control.
        descriptiveIds.add(id);
        descriptiveStudies.add(pmid);
        for (const item of [row, f]) {
          assert.equal(item.evidence_use, 'descriptive_only', id);
          assert.equal(item.ranking, false, id);
          assert.equal(item.pooling, false, id);
          assert.equal(item.cert_eligible, false, id);
          assert.equal(item.direction, 'descriptive', id);
        }
        assert.deepEqual(row.stat, { type: 'descriptive', p: null }, id);
        assert.deepEqual(s, { statistic_type: 'descriptive' }, id);
        assert.equal(f.compared_with, 'see the observation in context', id);
        assert.equal(f.outcome, ['Descriptive only', o.endpoint_name, o.timepoint, o.quantitative_summary].filter(Boolean).join(' — '), id);
        assert.equal(f.outcome_truncated, false, id);
        assert(result.text.includes(f.outcome), id);
        continue;
      }
      assert.notEqual(f.evidence_use, 'descriptive_only', id);
      assert.notEqual(row.evidence_use, 'descriptive_only', id);
      const parts = visible(o.comparison_arms).split(/\s+(?:vs\.?|versus)\s+/i);
      const factor = clean(parts[0] || o.focal_arm_id || o.outcome_id) || o.outcome_id;
      const comparator = clean(parts.slice(1).join(' vs ')) || 'see study arms';
      assert.equal(f.what_was_changed, factor, id);
      assert.equal(f.compared_with, comparator, id);
      assert(result.text.includes('**' + factor + '** compared with ' + comparator + ' →'), id);
      const type = o.stat_type ?? 'unspecified';
      const status = s.statistic_status;
      count(kinds, type);
      count(states, status);
      assert.equal(s.raw_statistic_type, type, id);
      assert.equal(status, row.stat.status, id);
      assert(result.text.includes(f.outcome), id);
      for (const [key, v] of Object.entries(s)) {
        const name = key === 'raw_statistic_type' ? 'source category' : key.replace(/_/g, ' ');
        assert(result.text.includes(name + ' ' + v), id + ' ' + key);
      }
      const p = visible(o.p_value_or_ci);
      const q = type === 'qualitative_with_pvalue';
      if (q) assert(!s.statistic_type, id);
      const emits = s.p_value !== undefined || s.p_value_bound !== undefined;
      assert.equal(s.p_value, row.stat.p ?? undefined, id);
      assert.equal(s.p_value_bound, row.stat.p_bound, id);
      assert.equal(s.p_value_relation, row.stat.p_relation, id);
      assert.equal(s.p_value_text, row.stat.p_text, id);
      if (emits) {
        assert(s.statistic_scope && p && !(s.p_value != null && s.p_value_bound != null), id);
        assert.equal(status, s.p_value != null ? 'exact' : 'bound', id);
      } else if (p) {
        assert(['narrative_or_context', 'ci_only'].includes(status ?? ''), id);
        assert.equal(s.p_value_text, p, id);
      } else {
        const item = String(o.p_value_or_ci ?? '').trim();
        assert.equal(status, item ? 'withheld_descriptor' : 'unavailable', id);
        assert.equal(s.p_value_text, undefined, id);
        if (item) assert(!result.text.includes(item), id);
        if (q && item) withheldQualitative++;
        if (q && !item) qualitativeMissing++;
      }
      if (unlinked.has(id) || ['qualitative_no_pvalue', 'qualitative_statement_only'].includes(type)) assert(!emits, id);
      if (q && /does not assert|no statistical test|no formal|not tested|not supplied|no endpoint-specific|no intervention\/comparator-specific|no numeric|no p[- ]?value|not reported for this/i.test(p)) {
        cohort++;
        if (emits) screened.push(id);
      }
      for (const [field, mean] of [['intervention_value', 'treatment_mean'], ['comparator_value', 'control_mean']]) {
        const value = visible(o[field]);
        if (['mean_sem','mean_sd','mean_unspecified_spread'].includes(type) && /^-?\d+(?:\.\d+)?$/.test(value)) {
          assert.equal(s[mean], Number(value), id);
        } else assert.equal(s[field], value || undefined, id);
      }
      const fields: [string | undefined, number][] = [[factor, 140], [comparator, 120], [s.intervention_value, 120], [s.comparator_value, 120], [s.p_value_text, 240]];
      for (const [text, n] of fields) if (text) {
        if (text.length === n) atLimit.push(id);
        // This additional long field was formerly incorrectly reduced to a bound.
        if (text.length > n && !(n === 240 && id === 'PMID:29345283:O19')) {
          longer++; cut.add(id);
          if (/\d\d/.test(text.slice(n - 1, n + 1))) split.push(id);
        }
      }
    }
  }
  expect([descriptiveStudies.size, descriptiveIds.size]).toEqual([30, 61]);
  expect([index.length, seen.size, records.size, Object.keys(raw).length]).toEqual([1289, 14458, 14458, 14458]);
  expect([index.length - descriptiveStudies.size, seen.size - descriptiveIds.size, records.size - descriptiveIds.size,
    Object.values(raw).filter((o: any) => o.evidence_use !== 'descriptive_only').length, kinds.size]).toEqual([1259, 14397, 14397, 14397, 15]);
  expect([longer, cut.size, atLimit.length, split.length]).toEqual([454, 416, 27, 9]);
  expect(split).toEqual(expect.arrayContaining(['M0406:O6', 'M0406:O7', 'M0471:O17']));
  expect(atLimit).toEqual(expect.arrayContaining(['M0277:O4', 'M0534:O3']));
  expect([kinds.get('qualitative_no_pvalue'), kinds.get('qualitative_statement_only'), withheldQualitative, qualitativeMissing]).toEqual([117,52,827,5491]);
  expect([states.get('withheld_descriptor'), states.get('unavailable')]).toEqual([1250,9126]);
  expect(cohort).toBe(310);
  expect(screened.sort()).toEqual(['M1475:O22', 'R1_0104:O22']);
  expect([...unlinked].filter(id => seen.has(id))).toHaveLength(84);
  const stat = (id: string) => records.get(id)!.stat;
  expect(stat('M1475:O22')).toMatchObject({ p: 0.675, scope: expect.stringMatching(/time-point/) });
  expect(stat('R1_0104:O22')).toMatchObject({ p: 0.096, scope: expect.stringMatching(/Between-exposure/) });
  for (const id of ['M0066:O11', 'M0066:O17']) expect(stat(id)).toMatchObject({ p_bound: 0.0001, scope: expect.stringMatching(/same group/) });
  expect(stat('M0295:O13').status).toBe('withheld_descriptor');
  expect(stat('R1_0044:O7').status).toBe('narrative_or_context');
  expect(stat('M0179:O2').scope).toMatch(/criterion/);
  expect(stat('M0385:O28_added').scope).toMatch(/Conflicting/);
  for (const id of ['M0191:O9', 'M0191:O11']) expect(stat(id).status).toBe('narrative_or_context');
}, 120000);

it('classifies all gene records before pagination and preserves each category', async () => {
  const b = bundle();
  const genes = (await b.targetGenes()).vocabulary;
  expect(genes).toHaveLength(79);
  for (const gene of genes) {
    const all = await conflictingEvidence(b, gene, Number.MAX_SAFE_INTEGER);
    const page = await session.call('get_conflicting_evidence', { gene, per_side: 15 });
    const c = all.counts;
    expect(page.structuredContent?.counts, gene).toEqual(c);
    expect(c.studies).toBe(c.improved + c.impaired + c.qualifying + c.mixed + c.upgrade_only + c.noninformative);
    expect(page.text).toContain(c.studies + ' primary empirical');
    for (const name of ['improved','impaired','qualifying'] as const) expect(page.structuredContent?.[name]).toEqual(all[name].slice(0,15));
    if (gene === 'CD274') {
      expect(all.impaired.some(f => f.pmid === '14991067' && f.edge_id === 'M0319:L1')).toBe(true);
      expect(all.qualifying.some(f => f.pmid === '14991067' && f.edge_id === 'M0319:L2')).toBe(true);
    }
  }
  const sample = (await b.findings()).find(f => f.pmid === '14991067' && f.edge_attributions?.length)!;
  for (let bits = 0; bits < 8; bits++) {
    const rel = (['supports','contradicts','scoping_qualification'] as const).filter((_, i) => bits & (1 << i));
    const rows = (rel.length ? rel : ['noninformative'] as const).map(relation => ({
      ...sample, edge_attributions: [{ ...sample.edge_attributions![0], genes: ['CD274'], relation }],
    }));
    b.findings = async () => rows;
    const a = await conflictingEvidence(b, 'CD274', 1);
    expect(a.counts).toMatchObject({ studies: 1, mixed: Number(rel.length > 1), improved: Number(bits === 1), impaired: Number(bits === 2), qualifying: Number(bits === 4), noninformative: Number(!bits) });
    expect([a.improved.length, a.impaired.length, a.qualifying.length]).toEqual([bits & 1, (bits >> 1) & 1, (bits >> 2) & 1]);
  }
});
