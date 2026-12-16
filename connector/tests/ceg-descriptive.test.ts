import { describe, expect, it } from 'vitest';
import { bundle, readJson } from './helpers';
import { briefFinding } from '../src/core/search';
import { getStudy } from '../src/core/studies';
import { findingLine } from '../src/core/render';

const scope = 'descriptive_only';
const warning = '(figure-only readout; requires digitization)';
const placeholder = 'Descriptive only. Open the full study for the observation and its limitations.';
const data = bundle();

describe('CEG reporting boundaries', () => {
  it('keeps the number, time, groups and limitation together in every descriptive outcome', async () => {
    const graph = readJson('repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json');
    const findings = await data.findings();
    const index = await data.search();
    const scoped = findings.filter((f) => f.evidence_use === scope);
    const pmids = new Set(scoped.map((f) => f.pmid));
    expect(pmids.size).toBe(30);
    expect(scoped).toHaveLength(61);
    expect(Object.keys(graph.outcomes).filter((k) => graph.outcomes[k].evidence_use === scope).sort())
      .toEqual(scoped.map((f) => f.id).sort());
    for (const pmid of pmids) {
      expect(index.has('S:' + pmid)).toBe(true);
      const study = await getStudy(data, pmid);
      if (!study.found) throw new Error('Missing study ' + pmid);
      const arms = new Set(study.arms.map((a) => a.id));
      for (const f of scoped.filter((item) => item.pmid === pmid)) {
        const src = graph.outcomes[f.id];
        expect(index.has('F:' + f.id)).toBe(true);
        expect(f.stat).toEqual({type: 'descriptive', p: null});
        expect(f.comparator).toBeUndefined();
        expect(f.cert_eligible).toBe(false);
        expect(f.edge_attributions).toBeUndefined();
        expect(f.genes).toEqual([]);
        const text = ['Descriptive only', src.endpoint_name, src.timepoint, src.quantitative_summary].filter(Boolean).join(' — ');
        const detail = study.findings.find((item) => item.id === f.id);
        if (!detail) throw new Error('Missing finding ' + f.id);
        expect(detail.statistics).toEqual({statistic_type: 'descriptive'});
        expect(detail.outcome).toBe(text);
        expect(detail.outcome_truncated).toBe(false);
        expect(detail.location_in_paper).toContain(src.source_pin.span);
        expect(detail.quote_sha256).toBe(src.quote_sha256);
        const brief = briefFinding(f);
        expect(findingLine(brief)).toContain('descriptive only, excluded from scoring');
        for (const row of [f, brief, detail]) {
          expect(row.evidence_use).toBe(scope);
          expect(row.ranking).toBe(false);
          expect(row.pooling).toBe(false);
          expect(row.direction).toBe('descriptive');
          expect(row.outcome).toBe(row.outcome_truncated ? placeholder : text);
          expect(row.source_arm_ids).toEqual(src.source_arm_ids);
          expect(row.comparison_role).toBe(src.comparison_role);
          for (const arm of src.source_arm_ids) expect(arms.has(arm)).toBe(true);
        }
      }
    }
  });

  it('preserves full warnings and hides partial summary text in compact and brief responses', async () => {
    const findings = await data.findings();
    for (const f of findings) {
      const brief = briefFinding(f);
      if (f.requires_figure_digitization) {
        expect(f.outcome).toContain(warning);
        expect(brief.outcome).toContain(warning);
        expect(brief.requires_figure_digitization).toBe(true);
        expect(findingLine(brief)).toContain(warning);
      }
      if (f.summary_fallback) {
        expect(findingLine(brief)).toContain('verify at source');
        for (const r of [f,brief]) if (r.outcome_truncated) expect(r.outcome).toMatch(/^Outcome truncated\./);
      }
    }
  });
});
