// Round-2 full blueprint audit (DEC-167 / Workstream F) regression tests covering
// R2-MCP-01..12, R2-GY-02, R2-API-01..06, R2-OPS-10, R2-SURF-01/05/07, R2-REF-05,
// R2-SYNC-02/06, R2-FTO-01/03, R2-IIPC-03, R2-OXY-06/07, and R2-MAN-08.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { defaultConfig } from '../src/core/answer';
import { blueprintOverview, OVERVIEW_DESIGN_INPUTS, PUBLISHED_DESIGNS, PUBLISHED_DESIGN_INPUTS } from '../src/core/blueprint';
import { Bundle } from '../src/core/bundle';
import { checkExact, listModules } from '../src/core/graveyard';
import { layerAtlas } from '../src/core/layers';
import { openQuestions } from '../src/core/questions';
import { readRepoFile, searchInFile, searchRepoDocs } from '../src/core/repo';
import { formatStudyId } from '../src/core/render';
import { searchStudies } from '../src/core/search';
import { conflictingEvidence, getStudy } from '../src/core/studies';
import { parseStage } from '../src/core/queue/input';
import { GitHubClient, type GitHubSettings } from '../src/core/queue/github';
import { clearOpenQueueCache } from '../src/core/queue/service';
import { createConnectorServer } from '../src/server';
import { FsStore } from '../src/node/fs-store';
import type { CrossTestCoverage, Meta, OpenQuestion, StudyIndexRecord } from '../src/core/types';
import { bundleDir, connectorRoot, readJson } from './helpers';
import { callTool, Clock, FakeGitHub, installWorld, makeAppKey, makeWorld, restore } from './queue-fakes';
import { makeDraft, makeReview } from './fixtures';

vi.mock('agents/mcp', async () => import('agents/mcp/server'));

const store = new FsStore(path.dirname(bundleDir));
const bundle = new Bundle(store, path.basename(bundleDir));
const cfg = { ...defaultConfig, siteOrigin: 'https://openislet.org' };

async function openMcpClient() {
  const server = createConnectorServer({ store, config: cfg });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'round2-audit-test', version: '1.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

describe('Round-2 MCP bundle & tool regressions (R2-MCP-01..12, R2-GY-02)', () => {
  it('R2-MCP-01: enforces 0 effective certification eligibility mismatches across cross-test-coverage, studies/*.json, and findings.jsonl', async () => {
    const cov = readJson<CrossTestCoverage[]>('graph', 'cross-test-coverage.json');
    expect(cov.length).toBeGreaterThanOrEqual(400);

    const covByEdge = new Map<string, CrossTestCoverage>();
    for (const row of cov) {
      covByEdge.set(row.edge_id, row);
      expect(row.effective_cert_eligible).toBe(row.primary_certification_eligible);
      expect(row.cert_eligible).toBe(row.primary_certification_eligible);

      const study = readJson<{ blueprint_links?: Array<Record<string, unknown>> }>('studies', `${row.pmid}.json`);
      const link = study.blueprint_links?.find((l) => l.from === row.edge_id);
      expect(link, `missing blueprint_link ${row.edge_id} in studies/${row.pmid}.json`).toBeTruthy();
      expect(link?.primary_certification_eligible).toBe(row.primary_certification_eligible);
      expect(link?.effective_cert_eligible).toBe(row.effective_cert_eligible);
      expect(link?.cert_eligible).toBe(row.cert_eligible);
    }

    // Verify findings.jsonl edge_attributions match cross-test-coverage 100%
    const findings = await bundle.findings();
    let checkedAttributions = 0;
    for (const f of findings) {
      for (const a of f.edge_attributions ?? []) {
        const c = covByEdge.get(a.edge_id);
        if (!c) continue;
        checkedAttributions++;
        expect(a.primary_certification_eligible).toBe(c.primary_certification_eligible);
        expect(a.cert_eligible).toBe(c.cert_eligible);
      }
    }
    expect(checkedAttributions).toBeGreaterThan(500);

    // Explicit R1_0359:L1 (PMID 41710881) check: raw CEG true, effective false due to unvalidated_transfer
    const r359 = covByEdge.get('R1_0359:L1');
    expect(r359).toBeTruthy();
    expect(r359?.primary_certification_eligible).toBe(false);
    expect(r359?.effective_cert_eligible).toBe(false);
    expect(r359?.cert_eligible).toBe(false);
    expect(r359?.raw_edge_cert_eligible_before_transfer_filter).toBe(true);
    expect(r359?.source_ceg_primary_certification_eligible).toBe(true);
    expect(r359?.exclusion_reason).toContain('unvalidated_transfer');
  });

  it('R2-MCP-02: classifies all 9 metadata-only empirical records as Metadata_Only, excludes them from empirical search, and preserves mixed-pin Full_Text', async () => {
    const idx = readJson<StudyIndexRecord[]>('studies', 'index.json');
    const byQueueId = new Map(idx.filter((s) => s.queue_id).map((s) => [s.queue_id!, s]));
    const byPmid = new Map(idx.map((s) => [s.pmid, s]));

    const meta9 = ['M0144', 'M0147', 'M0148', 'M0333', 'M0334', 'M0349', 'M0551', 'R1_0040', 'R1_0395'];
    for (const qid of meta9) {
      const rec = byQueueId.get(qid);
      expect(rec, `missing ${qid}`).toBeTruthy();
      expect(rec?.kind).toBe('metadata_only');
      expect(rec?.source_text_type).toBe('Metadata_Only');
    }

    // R1_0381 (PMID 42430558) stays citation_only
    expect(byQueueId.get('R1_0381')?.kind).toBe('citation_only');

    // Five mixed-pin studies with results/table/figure pins must classify as Full_Text (not Abstract_Only)
    const mixed5 = [byPmid.get('10531307'), byPmid.get('16177096'), byQueueId.get('M2895'), byPmid.get('24222351'), byQueueId.get('R1_0378')];
    for (const rec of mixed5) {
      expect(rec).toBeTruthy();
      expect(rec?.source_text_type).toBe('Full_Text');
    }

    // Default empirical search excludes all 9 metadata-only records
    const meta9Ids = new Set(meta9.map((q) => byQueueId.get(q)!.pmid));
    const emp = await searchStudies(bundle, { source_scope: 'empirical', limit: 2000 });
    expect(emp.items.some((i) => meta9Ids.has(i.pmid))).toBe(false);

    // Specific lookup via getStudy surfaces metadata-only warning rather than abstract-only notice
    const m0144 = await getStudy(bundle, '41765034');
    expect(m0144.found).toBe(true);
    if (m0144.found) {
      expect(m0144.source_text_type).toBe('Metadata_Only');
      expect(m0144.notes.some((n) => /Only title or citation metadata/i.test(n))).toBe(true);
      expect(m0144.notes.some((n) => /Only the abstract of this paper was read/i.test(n))).toBe(false);
    }

    // R1_0395 (PMID 8171644) excluded from empirical conflictingEvidence on B2M
    const b2m = await conflictingEvidence(bundle, 'B2M', 100);
    expect(b2m.cross_test_coverage.some((c) => c.pmid === '8171644')).toBe(false);
  });

  it('R2-MCP-03: computes Test 2 distinct findings as exact union (3,021) instead of summing overlapping 2A + 2B (4,119)', async () => {
    const ov = await blueprintOverview(bundle, cfg, { section: 'tests' });
    const data = ov.data as {
      findings_per_test: Record<string, number>;
      test_2_distinct_findings: number;
      test_2_shared_2a_2b: number;
    };
    expect(data.test_2_distinct_findings).toBe(3021);
    expect(data.test_2_shared_2a_2b).toBe(1098);
    expect(data.findings_per_test['2A']).toBe(2304);
    expect(data.findings_per_test['2B']).toBe(1815);
    expect(ov.body).toContain('3,021');
    expect(ov.body).toContain('2,304 in 2A');
    expect(ov.body).toContain('1,815 in 2B');
    expect(ov.body).toContain('1,098 shared');
    expect(ov.body).not.toContain('4,119');
  });

  it('R2-MCP-04: keeps clinical elevation outcomes empirical (R1_0012:O1, R1_0012:O3, M0318:O2) while preserving Elevation CRISPR tool as modeled (M0930:O12)', async () => {
    const r1 = await getStudy(bundle, '11872651');
    expect(r1.found).toBe(true);
    if (r1.found) {
      expect(r1.findings.find((f) => f.id === 'R1_0012:O1')?.outcome_provenance).toBe('empirical');
      expect(r1.findings.find((f) => f.id === 'R1_0012:O3')?.outcome_provenance).toBe('empirical');
    }
    const m318 = await getStudy(bundle, '15331537');
    expect(m318.found).toBe(true);
    if (m318.found) {
      expect(m318.findings.find((f) => f.id === 'M0318:O2')?.outcome_provenance).toBe('empirical');
    }
    const m930 = await getStudy(bundle, '37626063');
    expect(m930.found).toBe(true);
    if (m930.found) {
      expect(m930.findings.find((f) => f.id === 'M0930:O12')?.outcome_provenance).toBe('modeled');
    }
  });

  it('R2-MCP-05: formats non-PMID records by actual identifier scheme instead of hardcoding PMID / PubMed', async () => {
    expect(formatStudyId({ pmid: 'NCT02239354', id_type: 'NCT', id_value: 'NCT02239354' })).toMatchObject({
      label: 'NCT02239354',
      linkLabel: 'ClinicalTrials.gov',
    });
    expect(formatStudyId({ pmid: 'M0333', id_type: 'DOI', id_value: '10.2337/db26-3016-lb' })).toMatchObject({
      label: 'DOI 10.2337/db26-3016-lb',
      linkLabel: 'DOI',
    });
    expect(formatStudyId({ pmid: 'M0335', id_type: 'SPL_SET_ID', id_value: '24610d9f-0c5a-4f55-93b3-d456300bfd5d' })).toMatchObject({
      linkLabel: 'DailyMed',
    });

    const { client, close } = await openMcpClient();
    try {
      const nct = await client.callTool({ name: 'get_study', arguments: { pmid: 'NCT02239354' } });
      expect(nct.isError).not.toBe(true);
      const nctText = (nct.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      expect(nctText).toContain('ClinicalTrials.gov');
      expect(nctText).not.toContain('PMID NCT02239354');
      expect(nctText).not.toContain('[PubMed]');

      const doiStudy = await client.callTool({ name: 'get_study', arguments: { pmid: 'M0333' } });
      expect(doiStudy.isError).not.toBe(true);
      const doiText = (doiStudy.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      expect(doiText).toContain('DOI 10.2337/db26-3016-lb');
      expect(doiText).not.toContain('PMID M0333');
      expect(doiText).not.toContain('[PubMed]');
    } finally {
      await close();
    }
  });

  it('R2-MCP-06: never maps control arm descriptors (none/vehicle/placebo/control) into edits[].gene', async () => {
    const s206 = await getStudy(bundle, '20651296');
    expect(s206.found).toBe(true);
    if (s206.found) {
      expect(s206.arms.length).toBeGreaterThan(0);
      for (const arm of s206.arms) {
        expect(arm.edits.some((e) => /^(?:none|vehicle|placebo|control)$/i.test(e.gene))).toBe(false);
      }
      expect(s206.arms[0].edits).toEqual([]);
    }

    const CONTROL_WORD = /^(?:none|vehicle|placebo|control|pbs|saline|untreated|mock|sham)$/i;
    const idx = readJson<StudyIndexRecord[]>('studies', 'index.json');
    let checkedArms = 0;
    for (const rec of idx.slice(0, 150)) {
      const s = await getStudy(bundle, rec.pmid);
      if (!s.found) continue;
      for (const arm of s.arms) {
        checkedArms++;
        for (const edit of arm.edits) {
          expect(CONTROL_WORD.test(edit.gene), `${rec.pmid} arm "${arm.label}" mapped control "${edit.gene}" into edits`).toBe(false);
        }
      }
    }
    expect(checkedArms).toBeGreaterThan(400);
  });

  it('R2-MCP-07: search_in_file returns all 6 GATE-52 occurrences on long lines and accurately flags omitted occurrences beyond cap', async () => {
    const realAns = await searchInFile(bundle, cfg, {
      path: 'ISLET-1-BLUEPRINT.md',
      query: 'GATE-52',
    });
    expect(realAns.isError).toBeFalsy();
    const real = realAns.data as {
      complete: boolean;
      omitted_occurrences_on_shown_lines: number;
      matches: Array<{ columns: number[]; windows: string[]; shown_occurrences_on_line: number; omitted_occurrences_on_line: number; line_complete: boolean }>;
    };
    expect(real.complete).toBe(true);
    expect(real.omitted_occurrences_on_shown_lines).toBe(0);
    const totalCols = real.matches.reduce((n, m) => n + m.columns.length, 0);
    expect(totalCols).toBeGreaterThanOrEqual(6);
    expect(real.matches.some((m) => m.columns.length >= 2 && m.windows.length >= 2)).toBe(true);

    // Synthetic long line with 10 widely spaced matches (> 8 per-line window cap) must NOT claim complete!
    const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
    const parts = Array.from({ length: 10 }, (_, i) => `${'x'.repeat(220)}TARGET_TOKEN_${i}`);
    const longLine = parts.join('');
    const lineSha = sha256(longLine);
    const catalogJson = JSON.stringify({
      schema: 'openislet-catalog/1',
      release_version: 'v0.8.0',
      manifest_sha256: lineSha,
      inventory_count: 1,
      total_catalog_entries: 1,
      max_chunk_bytes: 24576,
      counts: { openislet_source: 1, study_record_via_ceg: 0, shipped_in_r2: 1, searchable_chunks: 1 },
      entries: [
        {
          path: 'docs/long-line.md',
          slug: 'docs-long-line',
          kind: 'doc',
          title: 'Long Line',
          bytes: Buffer.byteLength(longLine),
          sha256: lineSha,
          access_mode: 'openislet_source',
          shipped_in_r2: true,
          chunk_count: 1,
          searchable: true,
          iip_ids: [],
          dec_ids: [],
          oq_ids: [],
          gy_ids: [],
          designs: [],
        },
      ],
    });
    const chunkManifestJson = JSON.stringify({
      path: 'docs/long-line.md',
      slug: 'docs-long-line',
      kind: 'doc',
      title: 'Long Line',
      bytes: Buffer.byteLength(longLine),
      sha256: lineSha,
      total_chunks: 1,
      chunks: [{ index: 0, locator: 'L1-L1', heading: 'Long Line', bytes: Buffer.byteLength(longLine), sha256: lineSha, line_start: 1, line_end: 1 }],
    });
    const synthFiles = new Map<string, string>([
      ['repo/catalog.json', catalogJson],
      ['repo/files/docs/long-line.md', longLine],
      ['repo/chunks/docs-long-line/manifest.json', chunkManifestJson],
    ]);
    const fileEntries = [...synthFiles.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([p, body]) => ({ path: p, bytes: Buffer.byteLength(body, 'utf8'), sha256: sha256(body) }));
    const synthFingerprint = sha256(fileEntries.map((f) => `${f.path}\t${f.sha256}`).join('\n'));
    const synthMetaJson = JSON.stringify({
      schema: 'openislet-bundle/1',
      id: 'test-bundle',
      name: 'Test',
      frozen: false,
      blueprint_release: 'v0.8.0',
      counts: { studies: 0, arms: 0, findings: 0, designs: 0, feasible: 0, blocked: 0, graveyard_rules: 0, open_questions: 0, genes: 0 },
      licence: { summary: 'CC BY 4.0', credit: 'OpenIslet' },
      quote_policy: { per_paper_verbatim_ceiling_characters: 0, withheld_quotes: 0, shown_quotes: 0, note: '' },
      mapping: { tests_from_outcome_domain: {}, tiers: {}, note: '' },
      files: fileEntries,
      fingerprint: synthFingerprint,
    });
    const fakeStore = {
      async read(_id: string, rel: string) {
        if (rel === 'meta.json') return synthMetaJson;
        return synthFiles.get(rel) ?? null;
      },
    };
    const synthBundle = new Bundle(fakeStore, 'test-bundle');
    const clippedAns = await searchInFile(synthBundle, cfg, {
      path: 'docs/long-line.md',
      query: 'TARGET_TOKEN_',
    });
    const clipped = clippedAns.data as typeof real;
    expect(clipped.matches).toHaveLength(1);
    expect(clipped.matches[0].columns).toHaveLength(10);
    expect(clipped.matches[0].shown_occurrences_on_line).toBe(8);
    expect(clipped.matches[0].omitted_occurrences_on_line).toBe(2);
    expect(clipped.omitted_occurrences_on_shown_lines).toBe(2);
    expect(clipped.complete).toBe(false);
    expect(clippedAns.body).not.toContain('COMPLETE (all occurrences shown)');
    expect(clippedAns.body).toMatch(/8 of 10 occurrence contexts shown; 2 additional occurrences clipped/i);
  });

  it('R2-MCP-08: read_repo_file resolves grouped registry keys (/versioning, /counts, /odds_snapshot) and array slice pointers (/graveyard_catalog/40)', async () => {
    for (const locator of ['/versioning', '/counts', '/odds_snapshot', '/graveyard_catalog/40']) {
      const res = await readRepoFile(bundle, cfg, {
        path: 'data/protocols/blueprint_spec_registry.json',
        locator,
      });
      expect(res.isError, `locator ${locator} should resolve cleanly`).toBeFalsy();
      const data = res.data as { bytes: number; locator: string; text: string };
      expect(data.bytes).toBeGreaterThan(0);
      expect(data.bytes).toBeLessThanOrEqual(24 * 1024);
      expect(data.text.length).toBeGreaterThan(20);
    }

    const bad = await readRepoFile(bundle, cfg, {
      path: 'data/protocols/blueprint_spec_registry.json',
      locator: '/definitely_nonexistent_pointer_xyz',
    });
    expect(bad.isError).toBe(true);
  });

  it('R2-MCP-09: search_repo_docs finds ordinary mid-chunk terms like "uncertainty" in ISLET-1-BLUEPRINT.md', async () => {
    const res = await searchRepoDocs(bundle, cfg, {
      query: 'uncertainty',
      path: 'ISLET-1-BLUEPRINT.md',
      limit: 10,
    });
    expect(res.isError).toBeFalsy();
    const data = res.data as { hits: Array<{ path: string; chunk: number }> };
    expect(data.hits.length).toBeGreaterThanOrEqual(4);
    expect(data.hits.every((h) => h.path === 'ISLET-1-BLUEPRINT.md')).toBe(true);
  });

  it('R2-GY-02: exposes grid_rule on graveyard rules and scopes nothing_found to the 10 grid-evaluated rules vs 34 off-grid rules', async () => {
    const listed = await listModules(bundle);
    expect(listed.grid_rules_count).toBe(10);
    expect(listed.off_grid_rules_count).toBe(34);
    expect(listed.rules.filter((r) => r.grid_rule).length).toBe(10);
    expect(listed.rules.filter((r) => !r.grid_rule).length).toBe(34);

    // Use a clean grid combination (zero triggered grid rules) from golden grid to verify nothing_found scoping
    const golden = JSON.parse(fs.readFileSync(path.join(connectorRoot, 'tests', 'golden', 'graveyard-grid.json'), 'utf8')) as {
      combos: Array<{ ids: string[]; triggered: unknown[] }>;
    };
    const cleanCombo = golden.combos.find((c) => c.triggered.length === 0)!;
    expect(cleanCombo).toBeTruthy();
    const exact = await checkExact(bundle, { modules: cleanCombo.ids });
    expect('problem' in exact).toBe(false);
    if (!('problem' in exact)) {
      expect(exact.verdict).toBe('nothing_found');
      expect(exact.evaluated_grid_rules).toBe(10);
      expect(exact.total_graveyard_rules).toBe(44);
      expect(exact.off_grid_rules_not_evaluated).toBe(34);
      expect(exact.scope_note).toContain('10 combinatorial-grid rules');
      expect(exact.scope_note).toContain('34 off-grid');
    }

    const { client, close } = await openMcpClient();
    try {
      const res = await client.callTool({ name: 'check_against_graveyard', arguments: { modules: cleanCombo.ids } });
      expect(res.isError).not.toBe(true);
      const text = (res.content as Array<{ text?: string }>).map((c) => c.text ?? '').join('\n');
      expect(text).toContain('10 grid-evaluated rules');
      expect(text).toContain('34 off-grid rules');
    } finally {
      await close();
    }
  });

  it('R2-MCP-11 & R2-SURF-07: syncs mcp_tool_schemas.json with [CLAIM] review template, 23 tools, canonical design enum docs, and connector README', () => {
    const schemasPath = path.resolve(connectorRoot, '..', 'mcp_tool_schemas.json');
    const schemas = JSON.parse(fs.readFileSync(schemasPath, 'utf8')) as {
      tools: Array<{ name: string; inputSchema: { properties?: Record<string, { description?: string; enum?: string[] }> } }>;
      gatekeeper_blind_review_prompt_template: string;
      stage1_lab_desk_and_layer_simulation_extension_schemas: { note: string };
    };
    expect(schemas.tools).toHaveLength(23);
    const credit = schemas.tools.find(t=>t.name==='get_research_contributions');
    expect(Object.keys(credit!.inputSchema.properties!).sort()).toEqual(['article','candidate','claim','contribution','page','person','program','version']);
    expect(schemas.stage1_lab_desk_and_layer_simulation_extension_schemas.note).toContain('its 23 tools');
    expect(schemas.gatekeeper_blind_review_prompt_template).toContain('[CLAIM]');
    expect(schemas.gatekeeper_blind_review_prompt_template).toContain('# Review:');

    const overviewTool = schemas.tools.find((t) => t.name === 'get_blueprint_overview');
    const designProp = overviewTool?.inputSchema.properties?.design;
    expect(designProp?.enum).toEqual([...OVERVIEW_DESIGN_INPUTS]);
    expect(designProp?.enum?.slice(0, 12)).toEqual([...PUBLISHED_DESIGNS]);
    expect(designProp?.description).toMatch(/12 canonical published IDs/i);
    expect(designProp?.description).toMatch(/held overview-only "Open-G"/i);
    for (const toolName of ['check_against_graveyard', 'get_open_questions', 'get_prelab_checks']) {
      const prop = schemas.tools.find((t) => t.name === toolName)?.inputSchema.properties?.design;
      expect(prop?.enum, toolName).toEqual([...PUBLISHED_DESIGN_INPUTS]);
    }

    const readme = fs.readFileSync(path.join(connectorRoot, 'README.md'), 'utf8');
    expect(readme).toContain('## The tools');
    expect(readme).toContain('`get_research_contributions`');
    expect(readme).toContain('`search_in_file`');
    expect(readme).toContain('`get_prelab_checks`');
  });

  it('R2-MCP-12: tissue layer atlas points directly to data/extracted/ws6_4a_openv3_results.json', async () => {
    const atlas = await layerAtlas(bundle, cfg, { layer: 'tissue' });
    expect(atlas.body).toContain('data/extracted/ws6_4a_openv3_results.json');
    expect(atlas.body).toContain('find_repo_sources');
  });
});

describe('Round-2 queue API, input validation, and seed hygiene regressions (R2-API-01..06, R2-OPS-10)', () => {
  afterEach(() => {
    clearOpenQueueCache();
    restore();
  });

  it('R2-API-01 & R2-API-02: paginates open submissions past 100 issues, preserves decision:needs-work, and updates safety_note', async () => {
    const world = await makeWorld();
    installWorld(world);

    for (let i = 1; i <= 125; i++) {
      world.github.issues.push({
        number: i,
        title: i === 5 ? '[IIP] Page-two deep target proposal for pagination check' : `[IIP] Proposal number ${i}`,
        body: 'Raw body must never leak.',
        labels: i === 5 ? ['submission', 'decision:needs-work', 'type:improvement'] : ['submission', 'type:improvement'],
        comments: [],
      });
    }

    const res = await world.call(new Request('https://mcp.openislet.org/api/queue/open', { headers: { host: 'mcp.openislet.org' } }));
    expect(res.status).toBe(200);
    const snap = (await res.json()) as {
      total_open: number;
      truncated?: boolean;
      items: Array<{ number: number; title: string; labels: string[] }>;
      safety_note: string;
    };
    expect(snap.total_open).toBe(125);
    expect(Boolean(snap.truncated)).toBe(false);
    expect(snap.items).toHaveLength(50);
    expect(snap.safety_note).toMatch(/review status varies/i);
    expect(snap.safety_note).not.toMatch(/unreviewed/i);

    const queryRes = await world.call(new Request('https://mcp.openislet.org/api/queue/open?q=Page-two', { headers: { host: 'mcp.openislet.org' } }));
    expect(queryRes.status).toBe(200);
    const querySnap = (await queryRes.json()) as typeof snap;
    expect(querySnap.total_open).toBe(125);
    const issue5 = querySnap.items.find((x) => x.number === 5);
    expect(issue5).toBeTruthy();
    expect(issue5?.labels).toContain('decision:needs-work');

    const toolRes = await callTool(world, 'list_open_submissions', { query: 'Page-two deep target' });
    expect(toolRes.result?.isError).toBeFalsy();
    const sc = toolRes.result?.structuredContent as { total_open: number; items: Array<{ number: number }> };
    expect(sc.total_open).toBe(125);
    expect(sc.items.map((i) => i.number)).toEqual([5]);
  });

  it('R2-API-01 (Link header & maxPages cap): follows Link rel="next" and sets truncated=true at maxPages', async () => {
    const clock = new Clock();
    const { pem, publicKey } = await makeAppKey();
    const gh = new FakeGitHub(clock);
    gh.publicKey = publicKey;
    const settings: GitHubSettings = {
      webBase: gh.web,
      apiBase: gh.api,
      clientId: gh.clientId,
      clientSecret: gh.clientSecret,
      appId: gh.appId,
      installationId: gh.installationId,
      privateKey: pem,
      owner: 'openislet',
      repo: 'openislet',
    };
    let pageCalls = 0;
    const customFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('/issues?')) {
        pageCalls++;
        const page = Number(new URL(url).searchParams.get('page') ?? '1');
        const body = [{ number: page, title: `[IIP] Page ${page}`, labels: [{ name: 'submission' }], html_url: `https://github.test/openislet/openislet/issues/${page}`, created_at: '2026-12-12T00:00:00Z' }];
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: {
            'content-type': 'application/json',
            link: `<${gh.api}/repos/openislet/openislet/issues?page=${page + 1}>; rel="next"`,
          },
        });
      }
      return gh.fetch(input, init);
    };
    const client = new GitHubClient(settings, {}, customFetch, clock.now);
    const out = await client.listOpenSubmissionsPaginated(2);
    expect(pageCalls).toBe(2);
    expect(out.truncated).toBe(true);
    expect(out.items.map((i) => i.number)).toEqual([1, 2]);
  });

  it('R2-API-03: worker home JSON reflects SUBMISSIONS_OPEN dynamically', async () => {
    const closedWorld = await makeWorld({ SUBMISSIONS_OPEN: 'false' });
    const closedRes = await closedWorld.call(new Request('https://mcp.openislet.org/', { headers: { host: 'mcp.openislet.org' } }));
    const closedBody = (await closedRes.json()) as { submissions_open: boolean; what: string };
    expect(closedBody.submissions_open).toBe(false);
    expect(closedBody.what).toMatch(/when submissions are open/i);

    const openWorld = await makeWorld({ SUBMISSIONS_OPEN: 'true' });
    const openRes = await openWorld.call(new Request('https://mcp.openislet.org/', { headers: { host: 'mcp.openislet.org' } }));
    const openBody = (await openRes.json()) as { submissions_open: boolean; what: string };
    expect(openBody.submissions_open).toBe(true);
    expect(openBody.what).not.toMatch(/when submissions are open/i);
    expect(openBody.what).toContain('and send in an Islet Improvement Proposal (IIP)');
  });

  it('R2-API-05 & R2-API-06: counts Unicode code points accurately and returns accurate ai_tools error wording', () => {
    const draft = makeDraft();
    const review = makeReview();

    // 200 astral Unicode code points (400 UTF-16 code units) must be accepted for ai_tools.draft (max 200)
    const ok200 = parseStage({ draft, review, ai_tools: { draft: '🧬'.repeat(200) } });
    expect(ok200.ok).toBe(true);

    // 201 astral Unicode code points must be rejected
    const bad201 = parseStage({ draft, review, ai_tools: { draft: '🧬'.repeat(201) } });
    expect(bad201.ok).toBe(false);

    // Non-object ai_tools error wording accurately says optional "draft" and "review" text entries
    const badShape = parseStage({ draft, review, ai_tools: 'not-an-object' });
    expect(badShape.ok).toBe(false);
    if (!badShape.ok) {
      expect(badShape.error.message).toMatch(/optional "draft" and "review" text entries/i);
    }
  });

  it('R2-OPS-10: seed-remote-r2.mjs creates temp dir inside try/finally after lock acquisition so lock never strands', () => {
    const src = fs.readFileSync(path.join(connectorRoot, 'scripts', 'seed-remote-r2.mjs'), 'utf8');
    const lockIdx = src.indexOf('await acquireSyncLock(');
    const tryIdx = src.indexOf('try {', lockIdx);
    const mkdtempIdx = src.indexOf('fs.mkdtempSync(', lockIdx);
    const releaseIdx = src.indexOf('lock.release()', lockIdx);
    expect(lockIdx).toBeGreaterThan(-1);
    expect(tryIdx).toBeGreaterThan(lockIdx);
    expect(mkdtempIdx).toBeGreaterThan(tryIdx);
    expect(releaseIdx).toBeGreaterThan(mkdtempIdx);
  });
});

describe('Round-2 blueprint overview, scores, open questions, and provenance metadata regressions', () => {
  it('R2-SURF-01 & R2-REF-05: scopes Track 2 v1 open_s_only into mega_wave_track2_v1_baseline and updates active Wave-6 Design Y/D single-arm marginals', async () => {
    const ov = readJson<{
      odds: {
        design_y_pct: number;
        design_d1_pct: number;
        design_y_wave6_active_pct: number;
        design_d1_wave6_active_pct: number;
        open_designs: Record<string, unknown>;
      };
      designs: Record<string, { hurdles_pct: number; hurdles_scope?: string; legacy_w_u3_route3p_hurdles_pct?: number }>;
    }>('blueprint', 'overview.json');

    expect('open_s_only_modular_pct' in ov.odds.open_designs).toBe(false);
    expect('open_s_only_locked_pct' in ov.odds.open_designs).toBe(false);
    const v1 = ov.odds.open_designs.mega_wave_track2_v1_baseline as Record<string, number>;
    expect(v1.open_s_only_modular_pct).toBe(43.77);
    expect(v1.open_s_only_locked_pct).toBe(39.04);

    expect(ov.designs.Y.hurdles_pct).toBe(45.78);
    expect(ov.designs.Y.legacy_w_u3_route3p_hurdles_pct).toBe(43);
    expect(ov.designs.D.hurdles_pct).toBe(44.78);
    expect(ov.designs.D.legacy_w_u3_route3p_hurdles_pct).toBe(28);
    expect(ov.odds.design_y_wave6_active_pct).toBe(45.78);
    expect(ov.odds.design_d1_wave6_active_pct).toBe(44.78);

    const summary = await blueprintOverview(bundle, cfg, { section: 'summary' });
    expect(summary.body).toContain('45.78%');
    expect(summary.body).toContain('44.78%');
  });

  it('R2-SYNC-02, R2-SYNC-06, R2-FTO-01/03, R2-IIPC-03, R2-OXY-06/07, R2-SURF-05, R2-MAN-08: verifies scores.json, open-questions.json, and meta.json', async () => {
    const scores = readJson<{ spread: Record<string, unknown> }>('blueprint', 'scores.json');
    expect(scores.spread.scale).toBe('pooled_pediatric_gate_logits');
    expect(scores.spread.n_observations).toBe(12960);
    expect(scores.spread.twice_covariance_pct).toBe(scores.spread.overlap_pct);
    expect(scores.spread.empirical_gene_signal_pct).toBe(scores.spread.published_findings_pct);

    const qs = readJson<OpenQuestion[]>('questions', 'open-questions.json');
    const byId = new Map(qs.map((q) => [q.id, q]));

    // R2-IIPC-03: OQ-001 and OQ-008 reflect companion Gate 38 conditional Hour-0 ceiling
    expect(byId.get('OQ-001')?.detail).toContain('385,784');
    expect(byId.get('OQ-008')?.plain).toContain('385,784');
    expect(byId.get('OQ-008')?.detail).toContain('BLOCK_GY018_CD47_HOUR0_CEILING_UNQUALIFIED');

    // R2-OXY-06 / R2-OXY-07: OQ-005 separates 350/390 um geometries & 3.166 mg pre-cure catalase cap
    const oq5 = byId.get('OQ-005')?.detail ?? '';
    expect(oq5).toContain('12.64-13.05 mmHg');
    expect(oq5).toContain('13.58-13.84 mmHg');
    expect(oq5).toContain('15.71-15.95 mmHg');
    expect(oq5).toContain('3.166 mg');
    expect(oq5).toContain('0.19-0.28 umol');

    // R2-SYNC-02 / R2-SYNC-06: OQ-007 pooled pediatric gate-logit scale & reconciled Design B endpoints
    const oq7 = byId.get('OQ-007')?.detail ?? '';
    expect(oq7).toContain('12,960 underlying pediatric gate-logit evaluations');
    expect(oq7).toContain('0.0390 to 0.1205');
    expect(oq7).toContain('0.4457');
    expect(oq7).toContain('#78');

    // R2-SURF-05: OQ-016 includes all 12 published designs including O-miR-Open and Arm-Z-Open-EP
    const oq16 = byId.get('OQ-016');
    expect(oq16?.designs).toContain('O-miR-Open');
    expect(oq16?.designs).toContain('Arm-Z-Open-EP');
    const oMirQs = await openQuestions(bundle, { design: 'O-miR-Open' });
    expect((oMirQs.data as { questions: OpenQuestion[] }).questions.some((q) => q.id === 'OQ-016')).toBe(true);
    const armZQs = await openQuestions(bundle, { design: 'Arm-Z-Open-EP' });
    expect((armZQs.data as { questions: OpenQuestion[] }).questions.some((q) => q.id === 'OQ-016')).toBe(true);

    // R2-FTO-01 / R2-FTO-03: OQ-021 distinguishes EP 2032/2033 vs US 2035/2036 UW expiry and marks B7-H3/PVR/NECTIN2 provisional
    const oq21 = byId.get('OQ-021')?.detail ?? '';
    expect(oq21).toContain('2032-04-18');
    expect(oq21).toContain('2033-03-15');
    expect(oq21).toContain('2035-05-09');
    expect(oq21).toContain('2036-08-28');
    expect(oq21).toMatch(/provisional non-FTO-13\/14 activating-ligand knockout comparators/i);
    expect(oq21).not.toMatch(/license-free activating-ligand knockouts/i);

    // R2-MAN-08: meta.json honestly reports digest availability & upstream verification status
    const meta = readJson<Meta>('meta.json');
    expect(meta.quote_policy.quote_index?.primary_digests_available).toBe(meta.counts.findings - (meta.quote_policy.quote_index?.missing_primary_digest ?? 0));
    expect(meta.quote_policy.quote_index?.source_text_verification_status).toBe('digest_presence_only_verified_upstream_in_science_repo');
    expect(meta.quote_policy.note).toMatch(/missing a primary digest/i);
    expect(meta.quote_policy.note).toMatch(/source_texts_checked = 0/i);
  });
});
