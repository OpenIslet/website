import fs from 'node:fs';
import { createHash } from 'node:crypto';
import MiniSearch from 'minisearch';
import config from '../src/core/search-config.json';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundle, bundleDir, connect, readJson } from './helpers';
import { searchLiterature } from '../src/core/literature';
// @ts-expect-error The offline JavaScript builder has no TypeScript declarations.
import { buildLiterature, graphPath } from '../scripts/build-literature.mjs';

let s: Awaited<ReturnType<typeof connect>>;
beforeAll(async () => { s = await connect(); });
afterAll(async () => { await s.close(); });
const search = (params: Record<string, unknown> = {}) => s.call('search_literature', params);
const manifest = readJson('repo', 'files', 'manifest.json');
const expected = { publications: 10671, studies: 2878, reports: 1589, outcomes: 18776, findings: 4249, restricted: 69 };
const core = readJson('repo', 'files', 'data/extracted/context_evidence_graph_v1.json');
const graph = readJson('repo', 'files', graphPath);

describe('public CEG literature browser', () => {
  it('retains every core term, posting, field length and score with the low-memory loader', async () => {
    const original = MiniSearch.loadJSON(fs.readFileSync(path.join(bundleDir, 'search/index.json'), 'utf8'),
      { fields: config.fields, idField: config.idField });
    const current = await bundle().search();
    const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
    expect(hash(current)).toBe(hash(original));
    for (const term of ['graft survival', 'insulin', 'β-cell', 'immune']) {
      expect(hash(current.search(term))).toBe(hash(original.search(term)));
    }
  });

  it('checks the source before emitting any publication data', () => {
    const run = () => buildLiterature(graph, core, manifest.expanded_ceg, () => {});
    const rows = graph.literature.records;
    const held = rows.find((r: {status:string}) => r.status === 'hold_notice');
    const change = (x: Record<string, unknown>, field: string, value: unknown) => {
      const old = x[field];
      try {
        x[field] = value;
        expect(run).toThrow(/CEG literature/);
      } finally {
        if (old === undefined) delete x[field]; else x[field] = old;
      }
    };
    change(rows[0], 'key', rows[1].key);
    change(rows[0], 'url', 'file:///no');
    change(rows[0], 'audit_extraction', {});
    change(held.outcomes[0], 'text', 'invented number');
    change(held.outcomes[0], 'label', 'leaked result');
    change(graph.outcomes[held.outcomes[0].id], 'ranking_eligible', true);
    change(manifest.expanded_ceg, 'findings', 1);
    expect(run()).toMatchObject(expected);
  });

  it('pages through all records byte-for-byte with bounded whole-report responses', async () => {
    const b = bundle();
    const rows = graph.literature.records;
    const terms = await b.literatureTerms();
    expect(Array.from({ length: terms.length }, (_, i) => terms.row(i)).join('\n')).toEqual(fs.readFileSync(path.join(bundleDir,'literature/terms.txt'), 'utf8'));
    const source = new Map(rows.map((r: {key:string}) => [r.key, JSON.stringify(r)]));
    let cursor: string | undefined;
    let seen = 0, previous = '', restricted = 0, described = 0;
    do {
      const res = await searchLiterature(b, { limit: 10, cursor });
      expect(res.isError).not.toBe(true);
      expect(res.data.offset).toBe(seen);
      expect(res.data.total).toBe(10671);
      const results = res.data.results as typeof rows;
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(10);
      expect(Buffer.byteLength(JSON.stringify(res))).toBeLessThan(65536);
      for (const r of results) {
        if (r.key <= previous || JSON.stringify(r) !== source.get(r.key)) throw Error('Page mismatch ' + r.key);
        previous = r.key;
        seen++;
        for (const o of r.outcomes) {
          if (o.text) described++; else {
            expect(o).toMatchObject({ label: 'Outcome withheld', text: '', locator: '', hurdles: [] });
            restricted++;
          }
        }
      }
      cursor = res.data.next_cursor as string | undefined;
    } while (cursor);
    expect([seen, described, restricted]).toEqual([10671, 4249, 69]);
  });

  it('uses the public snapshot and keeps the core evidence and scores separate', async () => {
    const overview = await s.call('get_blueprint_overview');
    expect(overview.structuredContent?.counts.expandedCEG).toMatchObject(expected);
    expect(overview.structuredContent?.counts.cegStudies).toBe(1289);
    expect(overview.text).toContain('2,878');
    const evidence = await s.call('get_layer_atlas', { layer:'evidence' });
    expect(evidence.text).toContain('search_literature');
    expect(evidence.text).toContain('18,776');
    const absent = await s.call('get_study', { pmid:'22996144' });
    expect(absent.isError).toBe(true);
    expect(absent.text).toContain('search_literature');
    for (const [scope, total] of Object.entries({ all:10671, graph:2878, core:1289, descriptive:1589, bibliography:7793 })) {
      const res = await search({ scope, limit: 1 });
      expect(res.structuredContent).toMatchObject({ total, counts: expected, evidence_use:'discovery_only', ranking_eligible:false, pooling_eligible:false, odds_eligible:false, cert_eligible:false, primary_certification_eligible:false });
    }
    for (const name of ['read_repo_file', 'search_in_file']) {
      const r = await s.call(name, { path: graphPath, ...(name === 'search_in_file' ? { query:'test' } : {}) });
      expect(r.structuredContent?.access_mode).toBe('study_record_via_ceg');
      expect(r.structuredContent?.redirect_tools).toContain('search_literature');
      expect(r.structuredContent?.pinned_raw_url).toBe('https://openislet.org/files/' + readJson('meta.json').generation + '/' + graphPath);
      expect(r.structuredContent?.text).toBeUndefined();
    }
    const files = fs.readdirSync(path.join(bundleDir, 'literature'));
    for (const name of files.filter(x => x.startsWith('part-'))) {
      expect(fs.statSync(path.join(bundleDir,'literature',name)).size).toBeLessThan(97 * 1024);
    }
  });

  it('looks up both the recorded and the preferred edition, with restrictions preserved', async () => {
    const read = await search({ pmid:'PMID:22996144' });
    expect(read.structuredContent?.results[0].outcomes).toHaveLength(4);
    expect(read.text).toContain('https://pubmed.ncbi.nlm.nih.gov/22996144/');
    expect(read.structuredContent?.next_cursor).toBeNull();
    expect((await search({ query:'functioning grafts', pmid:'22996144' })).structuredContent?.total).toBe(1);
    const edition = await search({ key:'PMID:42147155' });
    expect(edition.text).toContain('https://pubmed.ncbi.nlm.nih.gov/43019179/');
    expect(edition.text).toContain('Result withheld');
    const linked = await search({ pmid:'17436850' });
    expect(linked.structuredContent?.results[0]).toMatchObject({ family_pmid:'28880675', status:'linked_report' });
    expect(linked.text).toContain('Result withheld');
    const h3 = await search({ hurdle:'H3' });
    expect(h3.structuredContent?.total).toBe(62);
    for (let reference = 1; reference <= 54; reference++) {
      const item = (await search({ reference })).structuredContent;
      expect(item?.total).toBe(1);
      expect(item?.results[0].paper_reference).toBe(String(reference));
    }
  });
  it('fails closed on invalid pagination and filters', async () => {
    const first = await search({ limit: 2 });
    const cursor = first.structuredContent?.next_cursor;
    expect((await search({ limit: 2, cursor })).structuredContent?.offset).toBe(2);
    for (const args of [{ cursor, limit:3 }, { cursor, limit:2, query:'dose' }, { cursor, limit:2, scope:'core' },
      { cursor:'1.' + '0'.repeat(64) }, { limit:11 }, { limit:0 }, { cursor:'../../a' }, { scope:'unknown' },
      { pmid:'123%' }, { hurdle:'H5' }, { query:' ' }, { key:' ' }, { query:'a b c d e f g h i j k l m n o p q' }]) {
      expect((await search(args)).isError, JSON.stringify(args)).toBe(true);
    }
  });
});
