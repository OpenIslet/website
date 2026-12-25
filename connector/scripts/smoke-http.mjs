#!/usr/bin/env node
// Connects to a running connector over HTTP, the way an AI assistant would, and asks it a few things.
//
//   npm run smoke                          the local Worker (npm run dev)
//   npm run smoke -- https://example/mcp   any deployment
import fs from 'node:fs';
import { checkOverview } from './check-overview.mjs';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const url = new URL(process.argv[2] ?? 'http://localhost:8787/mcp');
const client = new Client({ name: 'openislet-smoke', version: '1.0.0' });
await client.connect(new StreamableHTTPClientTransport(url));

// The first planned lock, read from the website's version plan so the date lives in one place.
const versionsFile = fs.readFileSync(new URL('../../src/data/versions.ts', import.meta.url), 'utf8');
const firstLock = /lock:\s*'(\d{4}-\d{2}-\d{2})'/.exec(versionsFile)?.[1];
const firstLockText = firstLock ? new Date(`${firstLock}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

const failures = [];
const expect = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};
const text = (r) => r.content.map((c) => c.text).join('\n');

const { tools } = await client.listTools();
const research = tools.find(t=>t.name==='get_research_contributions');
const expectResearch=process.env.PUBLIC_RESEARCH_CREDITS==='true';
const baseTools=tools.filter(t=>t!==research);
expect(new Set(baseTools.map(t=>t.name)).size===22 && baseTools.length===22 && (!expectResearch || !!research), `lists ${tools.length} tools (${tools.map((t) => t.name).join(', ')})`);

if(research){
  expect(research.annotations?.readOnlyHint===true,'Research credit is read-only');
  const page=await client.callTool({name:research.name,arguments:{candidate:'ORIGINS-001',page:1}});
  expect(!page.isError && Array.isArray(page.structuredContent?.items) &&
    page.structuredContent.scope==='Public, contributor-approved assistant listing only','Research credit serves the permitted assistant view');
}
let r = await client.callTool({ name: 'get_blueprint_overview', arguments: {} });
const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const localMeta = read('../bundle/islet-1-draft/meta.json');
checkOverview(r, client.getInstructions(), read('../../src/data/release.json'),
  read('../../src/data/success-probability.json'), localMeta);
console.log('ok   MCP facts match the website and local bundle', localMeta.generation);

r = await client.callTool({ name: 'search_literature', arguments: { pmid: '22996144' } });
expect(!r.isError && r.structuredContent?.total === 1 && r.structuredContent?.results?.[0]?.outcomes?.length === 4 &&
  r.structuredContent?.ranking_eligible === false, 'search_literature returns the descriptive report, excluded from ranking');

r = await client.callTool({ name: 'search_in_file', arguments: { path: 'scripts/wetlab_contract.py', query: 'iip0020_eval_summary' } });
expect(
  !r.isError && r.structuredContent?.complete === true && r.structuredContent?.matches?.some((m) => m.line === 6908),
  'search_in_file finds exhaustive occurrences in wetlab_contract.py (line 6908)',
);

r = await client.callTool({ name: 'search_studies', arguments: { gene: 'CD47', limit: 3 } });
expect(!r.isError && r.structuredContent.total > 5 && r.structuredContent.results.length === 3, 'search_studies finds CD47 studies');

r = await client.callTool({ name: 'get_study', arguments: { pmid: '38508139' } });
expect(!r.isError && text(r).includes('pubmed.ncbi.nlm.nih.gov/38508139'), 'get_study reads one study');

r = await client.callTool({ name: 'check_against_graveyard', arguments: { design: 'A' } });
expect(!r.isError && r.structuredContent.triggered.map((t) => t.id).join() === 'GY-009,GY-010', 'check_against_graveyard gives Design A its two risks');

r = await client.callTool({ name: 'check_against_graveyard', arguments: { design: 'Open-S' } });
expect(!r.isError && r.structuredContent?.mode === 'off_grid_arm_lookup' && r.structuredContent?.combinatorial_grid_evaluated === false, 'check_against_graveyard handles off-grid arm Open-S honestly');

r = await client.callTool({ name: 'get_prelab_checks', arguments: {} });
expect(!r.isError && r.structuredContent?.package_id === 'IIP-0084' && r.structuredContent?.live_odds_delta_pp === 0 && r.structuredContent?.release_authorizing === false, 'get_prelab_checks serves IIP-0084 immutable /checks v1 snapshot');

r = await client.callTool({ name: 'list_versions', arguments: {} });
expect(!r.isError && firstLockText !== '' && text(r).includes(firstLockText), 'list_versions shows the first planned lock');

// Keep this check read-only. Submission negatives run against the offline test server.
await client.close();
console.log(failures.length ? `\n${failures.length} check(s) failed.` : '\nAll checks passed.');
process.exit(failures.length ? 1 : 0);
