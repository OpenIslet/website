// Tests for the shared verified release catalog, bounded MCP discovery & chunk reading,
// zero-inline-third-party-quote preservation, and 4-way/16-way concurrent RAM/latency ceilings.
import { createHash } from 'node:crypto';
import questions from '../data/open-questions.json';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { defaultConfig } from '../src/core/answer';
import { Bundle } from '../src/core/bundle';
import { searchInFile } from '../src/core/repo';
import { createConnectorServer } from '../src/server';
import { FsStore } from '../src/node/fs-store';
import type { Meta, RepoCatalogFile, RepoChunkManifest } from '../src/core/types';
import { bundleDir, forceGc, readJson } from './helpers';

const meta = readJson<Meta>('meta.json');
const catalog = readJson<RepoCatalogFile>('repo', 'catalog.json');
const sha = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');

async function openClient() {
  const server = createConnectorServer({
    store: new FsStore(path.dirname(bundleDir)),
    config: { ...defaultConfig, siteOrigin: 'https://openislet.org' },
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'repo-access-test', version: '1.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

describe('shared release catalog & bounded chunk invariants', () => {
  it('only tags registered questions and graveyard rules, even with split source accessions', () => {
    const known = new Set(questions.map((q) => q.id));
    const tagged = new Set(catalog.entries.flatMap((entry) => entry.oq_ids));
    expect(tagged.has('OQ-021')).toBe(true);
    expect([...tagged].filter((id) => !known.has(id))).toEqual([]);
    const rules = readJson<{ id: string; graveyard_id: string }[]>('graveyard', 'rules.json');
    const registered = new Set(rules.filter((r) => r.graveyard_id).map((r) => r.id));
    const ruleTags = new Set(catalog.entries.flatMap((entry) => entry.gy_ids));
    expect(ruleTags.has('GY-044')).toBe(true);
    expect([...ruleTags].filter((id) => !registered.has(id))).toEqual([]);
  });

  it('catalogs every authorized public export artifact plus manifest.json with valid SHA-256 pins', () => {
    expect(catalog.schema).toBe('openislet-catalog/1');
    expect(catalog.inventory_count).toBeGreaterThanOrEqual(870);
    expect(catalog.total_catalog_entries).toBe(catalog.inventory_count + 1);
    const paths = new Set(catalog.entries.map((e) => e.path));
    expect(paths.size).toBe(catalog.total_catalog_entries);
    expect(paths.has('ISLET-1-BLUEPRINT.md')).toBe(true);
    expect(paths.has('docs/STAGE-0-EXECUTION-PLAYBOOK.md')).toBe(true);
    expect(paths.has('docs/GATE-31-CAO2-BEAD-HALFLIFE-BARRIER-COUPLED-PROTOCOL.md')).toBe(true);
    expect(paths.has('data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json')).toBe(true);
    expect(paths.has('data/extracted/context_evidence_graph_v1.json')).toBe(true);
    expect(paths.has('manifest.json')).toBe(true);

    // Every R2-shipped raw file matches its catalog SHA-256 and byte length
    for (const e of catalog.entries.filter((x) => x.shipped_in_r2)) {
      const disk = path.join(bundleDir, 'repo', 'files', e.path);
      expect(fs.existsSync(disk), `missing repo/files/${e.path}`).toBe(true);
      const buf = fs.readFileSync(disk);
      expect(buf.length).toBe(e.bytes);
      expect(sha(buf)).toBe(e.sha256);
    }

    // ASTRA-11: manifest.json must be shipped in R2 so whole-file raw & plain-text downloads succeed
    const mfEntry = catalog.entries.find((e) => e.path === 'manifest.json');
    expect(mfEntry?.shipped_in_r2).toBe(true);
  });

  it('ASTRA-35: every JSON chunk locator resolves strictly under RFC 6901 against the original pinned JSON document', () => {
    const resolveRfc6901 = (doc: unknown, ptr: string): { ok: boolean } => {
      if (ptr === '') return { ok: true };
      if (!ptr.startsWith('/')) return { ok: false };
      let cur: unknown = doc;
      for (const rawTok of ptr.slice(1).split('/')) {
        if (/~(?![01])/.test(rawTok)) return { ok: false };
        const tok = rawTok.replace(/~1/g, '/').replace(/~0/g, '~');
        if (Array.isArray(cur)) {
          if (!/^(?:0|[1-9]\d*)$/.test(tok)) return { ok: false };
          const idx = Number(tok);
          if (idx < 0 || idx >= cur.length) return { ok: false };
          cur = cur[idx];
        } else if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, tok)) {
          cur = (cur as Record<string, unknown>)[tok];
        } else {
          return { ok: false };
        }
      }
      return { ok: true };
    };

    let jsonFilesChecked = 0;
    let jsonChunksChecked = 0;
    for (const e of catalog.entries) {
      if (e.access_mode !== 'openislet_source' || !e.path.endsWith('.json')) continue;
      const rawDisk = path.join(bundleDir, 'repo', 'files', e.path);
      const doc = JSON.parse(fs.readFileSync(rawDisk, 'utf8'));
      const cm = readJson<RepoChunkManifest>('repo', 'chunks', e.slug, 'manifest.json');
      jsonFilesChecked++;
      for (const ch of cm.chunks) {
        jsonChunksChecked++;
        expect(resolveRfc6901(doc, ch.locator).ok, `${e.path} chunk ${ch.index} invalid RFC 6901 locator: ${JSON.stringify(ch.locator)}`).toBe(true);
      }
    }
    expect(jsonFilesChecked).toBeGreaterThanOrEqual(70);
    expect(jsonChunksChecked).toBeGreaterThanOrEqual(900);
  });

  it('enforces <= 24 KiB hard byte limit on every precomputed chunk and excludes all study_record_via_ceg files', () => {
    expect(catalog.max_chunk_bytes).toBe(24 * 1024);
    for (const e of catalog.entries) {
      if (e.access_mode !== 'openislet_source') {
        expect(e.chunk_count, `${e.path} should never be chunked`).toBe(0);
        expect(e.searchable, `${e.path} should never be indexed in repo search`).toBe(false);
        expect(fs.existsSync(path.join(bundleDir, 'repo', 'chunks', e.slug))).toBe(false);
        continue;
      }
      expect(e.chunk_count, `${e.path} missing chunks`).toBeGreaterThanOrEqual(1);
      const cm = readJson<RepoChunkManifest>('repo', 'chunks', e.slug, 'manifest.json');
      expect(cm.total_chunks).toBe(e.chunk_count);
      for (const ch of cm.chunks) {
        expect(ch.bytes, `${e.path} chunk ${ch.index} > 24 KiB`).toBeLessThanOrEqual(24 * 1024);
        const disk = path.join(bundleDir, 'repo', 'chunks', e.slug, `${ch.index}.txt`);
        const buf = fs.readFileSync(disk);
        expect(buf.length).toBe(ch.bytes);
        expect(sha(buf)).toBe(ch.sha256);
      }
    }
  });
});

describe('bounded MCP repo discovery and reading tools', () => {
  it('resolves IIP-0042 crosswalk by exact IIP ID and reads a bounded JSON Pointer chunk with pinned URL', async () => {
    const { client, close } = await openClient();
    try {
      const found = await client.callTool({ name: 'find_repo_sources', arguments: { iip: 'IIP-0042' } });
      expect(found.isError).not.toBe(true);
      const data = found.structuredContent as { generation: string; matches: Array<Record<string, unknown>> };
      expect(data.generation).toBe(meta.generation);
      const crosswalk = data.matches.find((m) => m.path === 'data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json');
      expect(crosswalk).toBeTruthy();
      expect(String(crosswalk?.pinned_raw_url)).toBe(
        `https://openislet.org/files/${meta.generation}/data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json`,
      );
      expect(String(crosswalk?.pinned_source_url)).toMatch(new RegExp(`^https://openislet\\.org/source/${meta.generation}/`));

      const chunkRes = await client.callTool({
        name: 'read_repo_file',
        arguments: {
          path: 'data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json',
          locator: '/headline_live_eligible_scenarios_strict_no_r3b/phi_0p25_central',
        },
      });
      expect(chunkRes.isError).not.toBe(true);
      const chunkData = chunkRes.structuredContent as { bytes: number; locator: string; text: string; pinned_raw_url: string; release: string };
      expect(chunkData.bytes).toBeLessThanOrEqual(24 * 1024);
      expect(chunkData.locator).toContain('phi_0p25_central');
      expect(chunkData.text.length).toBeGreaterThan(100);
      expect(chunkData.release).toBe(meta.blueprint_release);
      expect(chunkData.pinned_raw_url).toContain(String(meta.generation));
    } finally {
      await close();
    }
  });

  it('supports topic search via search_repo_docs and returns bounded citations without third-party study quotes', async () => {
    const { client, close } = await openClient();
    try {
      const res = await client.callTool({ name: 'search_repo_docs', arguments: { query: 'Gate 31 CaO2 planar barrier', limit: 5 } });
      expect(res.isError).not.toBe(true);
      const data = res.structuredContent as { hits: Array<{ path: string; locator: string; snippet: string; citation_url: string }> };
      expect(data.hits.length).toBeGreaterThan(0);
      expect(data.hits.some((h) => h.path.includes('GATE-31'))).toBe(true);
      for (const h of data.hits) {
        expect(h.snippet.length).toBeLessThanOrEqual(240);
        expect(h.citation_url).toContain(String(meta.generation));
        expect(h.path).not.toMatch(/^data\/extracted\/\d+\.json$/);
        expect(h.path).not.toBe('data/extracted/context_evidence_graph_v1.json');
      }
    } finally {
      await close();
    }
  });

  it('redirects 23 MiB single-line context_evidence_graph_v1.json to search_studies/get_study instead of loading it raw', async () => {
    const { client, close } = await openClient();
    try {
      const res = await client.callTool({
        name: 'read_repo_file',
        arguments: { path: 'data/extracted/context_evidence_graph_v1.json' },
      });
      expect(res.isError).not.toBe(true);
      const data = res.structuredContent as { access_mode: string; redirect_tools: string[]; text?: string; pinned_raw_url: string };
      expect(data.access_mode).toBe('study_record_via_ceg');
      expect(data.redirect_tools).toEqual(expect.arrayContaining(['search_studies', 'get_study']));
      expect(data.text).toBeUndefined();
      expect(data.pinned_raw_url).toBe(`https://openislet.org/files/${meta.generation}/data/extracted/context_evidence_graph_v1.json`);

      const bad = await client.callTool({ name: 'read_repo_file', arguments: { path: '../private-config.txt' } });
      expect(bad.isError).toBe(true);
    } finally {
      await close();
    }
  });

  it('stays fast and bounded in memory under 16-way concurrent discovery, search, and chunk reads', async () => {
    const { client, close } = await openClient();
    try {
      // Warm once so shared immutable generation cache is populated
      await client.callTool({ name: 'search_repo_docs', arguments: { query: 'Islet-SHIELD', limit: 4 } });
      // The memory bound is on what these calls leave in use, so collect garbage before each heap reading.
      forceGc();
      const heapBefore = process.memoryUsage().heapUsed;
      const t0 = performance.now();
      const tasks = Array.from({ length: 16 }, (_, i) => {
        if (i % 3 === 0) return client.callTool({ name: 'search_repo_docs', arguments: { query: 'CD47 hypoxia TSP-1', limit: 5 } });
        if (i % 3 === 1) return client.callTool({ name: 'find_repo_sources', arguments: { iip: 'IIP-0042' } });
        return client.callTool({
          name: 'read_repo_file',
          arguments: { path: 'data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json', chunk: i % 5 },
        });
      });
      const results = await Promise.all(tasks);
      const elapsedMs = performance.now() - t0;
      forceGc();
      const heapDeltaMb = (process.memoryUsage().heapUsed - heapBefore) / (1024 * 1024);
      for (const r of results) expect(r.isError).not.toBe(true);
      expect(elapsedMs).toBeLessThan(5000);
      expect(heapDeltaMb).toBeLessThan(64);
    } finally {
      await close();
    }
  });

  it('ASTRA-11, ASTRA-34, ASTRA-36: preserves chunk selector in citations, never pins main for non-R2 files, and indexes full-file IIP tags', async () => {
    const { client, close } = await openClient();
    try {
      // ASTRA-34: read_repo_file on chunk 2 must include ?chunk=2 in citation_url and pinned_source_url
      const mfRead = await client.callTool({ name: 'read_repo_file', arguments: { path: 'manifest.json', chunk: 2 } });
      expect(mfRead.isError).not.toBe(true);
      const mfData = mfRead.structuredContent as { chunk: number; citation_url: string; pinned_source_url: string; pinned_raw_url: string };
      expect(mfData.chunk).toBe(2);
      expect(mfData.citation_url).toBe(`https://openislet.org/source/${meta.generation}/manifest?chunk=2`);
      expect(mfData.pinned_source_url).toBe(`https://openislet.org/source/${meta.generation}/manifest?chunk=2`);
      expect(mfData.pinned_raw_url).toBe(`https://openislet.org/files/${meta.generation}/manifest.json`);

      // ASTRA-34: search_repo_docs hits include ?chunk=<hit.chunk>
      const sRes = await client.callTool({ name: 'search_repo_docs', arguments: { query: 'public verification', limit: 5 } });
      expect(sRes.isError).not.toBe(true);
      const sData = sRes.structuredContent as { hits: Array<{ chunk: number; citation_url: string }> };
      expect(sData.hits.length).toBeGreaterThan(0);
      for (const h of sData.hits) {
        expect(h.citation_url).toContain(`?chunk=${h.chunk}`);
      }

      // ASTRA-11: archived study not in R2 must have pinned_raw_url === null (never mutable /main/)
      const archRes = await client.callTool({ name: 'find_repo_sources', arguments: { path: 'data/extracted/10202046.json' } });
      expect(archRes.isError).not.toBe(true);
      const archData = archRes.structuredContent as { matches: Array<{ pinned_raw_url: string | null; latest_raw_url: string }> };
      expect(archData.matches[0]?.pinned_raw_url).toBeNull();
      expect(archData.matches[0]?.latest_raw_url).toContain('/main/data/extracted/10202046.json');

      // ASTRA-36: full-file IIP tag indexing finds IIP-0004 inside ISLET-1-BLUEPRINT.md (beyond 8,192 chars)
      const bpRes = await client.callTool({ name: 'find_repo_sources', arguments: { path: 'ISLET-1-BLUEPRINT.md', iip: 'IIP-0004' } });
      expect(bpRes.isError).not.toBe(true);
      const bpData = bpRes.structuredContent as { count: number; matches: Array<{ path: string }> };
      expect(bpData.count).toBe(1);
      expect(bpData.matches[0]?.path).toBe('ISLET-1-BLUEPRINT.md');
    } finally {
      await close();
    }
  });

  it('search_in_file exhaustively finds all occurrences in large multi-chunk wetlab_contract.py with exact line numbers and chunk citations', async () => {
    const { client, close } = await openClient();
    try {
      // Exact IIP-0060 regression: finds line 6908 where iip0020_eval_summary is attached to resolved_arch
      const evalRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary', context_lines: 1 },
      });
      expect(evalRes.isError).not.toBe(true);
      const evalData = evalRes.structuredContent as {
        total_lines: number;
        total_matching_lines: number;
        complete: boolean;
        matching_chunks: number[];
        matches: Array<{ line: number; text: string; chunk: number | null; citation_url: string; before: Array<{ line: number; text: string }>; after: Array<{ line: number; text: string }> }>;
      };
      expect(evalData.total_lines).toBeGreaterThan(15_000);
      expect(evalData.complete).toBe(true);
      expect(evalData.total_matching_lines).toBeGreaterThanOrEqual(4);
      const attachHit = evalData.matches.find((m) => m.text.includes('biomaterial_antigen_humoral_and_human_cuff_evaluation'));
      expect(attachHit).toBeTruthy();
      expect(attachHit?.line).toBe(6908);
      expect(attachHit?.chunk).not.toBeNull();
      expect(attachHit?.citation_url).toBe(`https://openislet.org/source/${meta.generation}/wetlab-contract?chunk=${attachHit?.chunk}`);
      expect(evalData.matching_chunks).toContain(attachHit?.chunk);

      // Exact IIP-0060 regression #2: finds lines 7187-7188 where iip0020_hold_status binds lot_maturation_status
      const holdRes = await client.callTool({
        name: 'search_in_file',
        arguments: { slug: 'wetlab-contract', query: 'iip0020_hold_status', case_sensitive: true, whole_word: true },
      });
      expect(holdRes.isError).not.toBe(true);
      const holdData = holdRes.structuredContent as { complete: boolean; matches: Array<{ line: number; text: string }> };
      expect(holdData.complete).toBe(true);
      expect(holdData.matches.some((m) => m.line === 7187 || m.line === 7188)).toBe(true);

      // Verified absence across all lines
      const missRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'NONEXISTENT_SYMBOL_ZZZ_99999' },
      });
      expect(missRes.isError).not.toBe(true);
      const missData = missRes.structuredContent as { total_matching_lines: number; complete: boolean; total_lines: number };
      expect(missData.total_matching_lines).toBe(0);
      expect(missData.complete).toBe(true);
      expect(missData.total_lines).toBe(evalData.total_lines);

      // Pagination & case sensitivity + whole_word behavior
      const page1 = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'resolved_arch', limit: 5, offset: 0, context_lines: 0 },
      });
      const p1Data = page1.structuredContent as { total_matching_lines: number; shown: number; complete: boolean; next_offset: number | null; matches: Array<{ line: number }> };
      expect(p1Data.total_matching_lines).toBeGreaterThan(20);
      expect(p1Data.shown).toBe(5);
      expect(p1Data.complete).toBe(false);
      expect(p1Data.next_offset).toBe(5);

      const page2 = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'resolved_arch', limit: 5, offset: 5, context_lines: 0 },
      });
      const p2Data = page2.structuredContent as { matches: Array<{ line: number }> };
      expect(p2Data.matches[0]?.line).toBeGreaterThan(p1Data.matches[4]!.line);

      // Case-sensitive mismatch vs case-insensitive match
      const csMiss = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'IIP0020_EVAL_SUMMARY', case_sensitive: true },
      });
      expect((csMiss.structuredContent as { total_matching_lines: number }).total_matching_lines).toBe(0);
      const ciHit = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'IIP0020_EVAL_SUMMARY', case_sensitive: false },
      });
      expect((ciHit.structuredContent as { total_matching_lines: number }).total_matching_lines).toBe(evalData.total_matching_lines);
    } finally {
      await close();
    }
  });

  it('search_in_file safely clips long JSON lines, refuses study archives & binary assets, and blocks path traversal', async () => {
    const { client, close } = await openClient();
    try {
      // Pretty-printed JSON with long lines (chunk start_line is null)
      const jsonRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'data/extracted/layer2_regulatory_and_perturbation_atlas.json', query: 'HLA-E', limit: 5 },
      });
      expect(jsonRes.isError).not.toBe(true);
      const jsonData = jsonRes.structuredContent as { total_matching_lines: number; matches: Array<{ line: number; text: string }> };
      expect(jsonData.total_matching_lines).toBeGreaterThan(0);
      for (const m of jsonData.matches) {
        expect(m.text.length).toBeLessThanOrEqual(262);
      }

      // Study archive must redirect and never leak raw text or matches
      const cegRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'data/extracted/context_evidence_graph_v1.json', query: 'CD47' },
      });
      expect(cegRes.isError).not.toBe(true);
      const cegData = cegRes.structuredContent as { access_mode: string; redirect_tools: string[]; matches?: unknown };
      expect(cegData.access_mode).toBe('study_record_via_ceg');
      expect(cegData.redirect_tools).toEqual(expect.arrayContaining(['search_studies', 'get_study']));
      expect(cegData.matches).toBeUndefined();

      // Path traversal, whitespace-only query, and multiline query fail closed
      const badPath = await client.callTool({ name: 'search_in_file', arguments: { path: '../secrets.txt', query: 'key' } });
      expect(badPath.isError).toBe(true);
      const badQuery = await client.callTool({ name: 'search_in_file', arguments: { path: 'scripts/wetlab_contract.py', query: '   ' } });
      expect(badQuery.isError).toBe(true);
      const multiLine = await client.callTool({ name: 'search_in_file', arguments: { path: 'scripts/wetlab_contract.py', query: 'line1\nline2' } });
      expect(multiLine.isError).toBe(true);
    } finally {
      await close();
    }
  });

  it('search_repo_docs supports exact path filtering, auto-routes script paths, and reports total_matches', async () => {
    const { client, close } = await openClient();
    try {
      // Without manually setting include_scripts: true, targeting scripts/wetlab_contract.py auto-uses the scripts index
      const res = await client.callTool({
        name: 'search_repo_docs',
        arguments: { query: 'iip0020 cuff humoral', path: 'scripts/wetlab_contract.py', limit: 4 },
      });
      expect(res.isError).not.toBe(true);
      const data = res.structuredContent as { include_scripts: boolean; total_matches: number; count: number; hits: Array<{ path: string }> };
      expect(data.include_scripts).toBe(true);
      expect(data.count).toBeGreaterThan(0);
      expect(data.total_matches).toBeGreaterThanOrEqual(data.count);
      for (const h of data.hits) {
        expect(h.path).toBe('scripts/wetlab_contract.py');
      }
    } finally {
      await close();
    }
  });

  it('stays fast and bounded in memory under 16-way concurrent search_in_file scans on wetlab_contract.py', async () => {
    const { client, close } = await openClient();
    try {
      const queries = ['iip0020_eval_summary', 'iip0020_hold_status', 'ALLOWED_CUFF_SERUM_CHALLENGE_STRATA', 'lot_release_readiness_tier'];
      // The memory bound is on what these calls leave in use, so collect garbage before each heap reading.
      forceGc();
      const heapBefore = process.memoryUsage().heapUsed;
      const t0 = performance.now();
      const tasks = Array.from({ length: 16 }, (_, i) =>
        client.callTool({
          name: 'search_in_file',
          arguments: { path: 'scripts/wetlab_contract.py', query: queries[i % queries.length], limit: 10 },
        }),
      );
      const results = await Promise.all(tasks);
      const elapsedMs = performance.now() - t0;
      forceGc();
      const heapDeltaMb = (process.memoryUsage().heapUsed - heapBefore) / (1024 * 1024);
      for (const r of results) expect(r.isError).not.toBe(true);
      expect(elapsedMs).toBeLessThan(5000);
      expect(heapDeltaMb).toBeLessThan(64);
    } finally {
      await close();
    }
  });

  it('REM-31 / ASTRA-10: search_in_file pagination handles 0, exact limit, and limit+1 matches without printing next_offset: null or offset null', async () => {
    const { client, close } = await openClient();
    try {
      // 1. 0 matches
      const zeroRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'ZERO_MATCHES_REM31_TOKEN_999', limit: 4, offset: 0 },
      });
      expect(zeroRes.isError).not.toBe(true);
      const zeroText = (zeroRes.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      const zeroData = zeroRes.structuredContent as { total_matching_lines: number; next_offset: number | null; has_more: boolean; complete: boolean };
      expect(zeroData.total_matching_lines).toBe(0);
      expect(zeroData.next_offset).toBeNull();
      expect(zeroData.has_more).toBe(false);
      expect(zeroData.complete).toBe(true);
      expect(zeroText).not.toContain('next_offset: null');
      expect(zeroText).not.toContain('offset null');

      // Find exact total count for iip0020_eval_summary (>= 4 matches)
      const fullRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary', limit: 50, offset: 0, context_lines: 0 },
      });
      const total = (fullRes.structuredContent as { total_matching_lines: number }).total_matching_lines;
      expect(total).toBeGreaterThanOrEqual(4);

      // 2. Exact limit == total (all matches fit in 1 page)
      const exactRes = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary', limit: total, offset: 0, context_lines: 0 },
      });
      const exactText = (exactRes.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      const exactData = exactRes.structuredContent as { shown: number; next_offset: number | null; has_more: boolean; complete: boolean };
      expect(exactData.shown).toBe(total);
      expect(exactData.next_offset).toBeNull();
      expect(exactData.has_more).toBe(false);
      expect(exactData.complete).toBe(true);
      expect(exactText).toContain('**COMPLETE (all occurrences shown)**');
      expect(exactText).not.toContain('next_offset: null');
      expect(exactText).not.toContain('offset null');

      // 3. limit + 1 total matches: page 1 (limit = total - 1) has next_offset; terminal page 2 (offset = total - 1) has next_offset === null
      const pageLimit = total - 1;
      const firstPage = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary', limit: pageLimit, offset: 0, context_lines: 0 },
      });
      const firstText = (firstPage.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      const firstData = firstPage.structuredContent as { shown: number; next_offset: number | null; has_more: boolean; complete: boolean };
      expect(firstData.shown).toBe(pageLimit);
      expect(firstData.next_offset).toBe(pageLimit);
      expect(firstData.has_more).toBe(true);
      expect(firstData.complete).toBe(false);
      expect(firstText).toContain(`**PARTIAL (next_offset: ${pageLimit})**`);

      const lastPage = await client.callTool({
        name: 'search_in_file',
        arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary', limit: pageLimit, offset: pageLimit, context_lines: 0 },
      });
      const lastText = (lastPage.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      const lastData = lastPage.structuredContent as { shown: number; next_offset: number | null; has_more: boolean; complete: boolean };
      expect(lastData.shown).toBe(1);
      expect(lastData.next_offset).toBeNull();
      expect(lastData.has_more).toBe(false);
      expect(lastData.complete).toBe(false);
      expect(lastText).toContain('**END OF RESULTS');
      expect(lastText).not.toContain('**PARTIAL (next_offset: null)**');
      expect(lastText).not.toContain('next_offset: null');
      expect(lastText).not.toContain('call again with offset null');
    } finally {
      await close();
    }
  });

  it('LOW-07: searchInFile direct-TS NaN/Infinity inputs fall back cleanly to finite defaults', async () => {
    const bundle = new Bundle(new FsStore(path.dirname(bundleDir)), path.basename(bundleDir));
    const cfg = { ...defaultConfig, siteOrigin: 'https://openislet.org' };
    const ans = await searchInFile(bundle, cfg, {
      path: 'scripts/wetlab_contract.py',
      query: 'iip0020_eval_summary',
      context_lines: Number.NaN,
      limit: Number.NaN,
      offset: Number.POSITIVE_INFINITY,
    });
    const data = ans.data as {
      total_matching_lines: number;
      total_occurrences: number;
      shown: number;
      offset: number;
      matches: Array<{ before: unknown[]; after: unknown[] }>;
    };
    expect(data.total_matching_lines).toBeGreaterThan(0);
    expect(data.total_occurrences).toBeGreaterThan(0);
    expect(data.shown).toBeGreaterThan(0);
    expect(data.shown).toBeLessThanOrEqual(25);
    expect(Number.isFinite(data.offset) && data.offset === 0).toBe(true);
    expect(data.matches[0].before.length).toBeLessThanOrEqual(1);
    expect(data.matches[0].after.length).toBeLessThanOrEqual(1);
  });
});
