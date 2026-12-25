import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const future = read('src/data/future.ts');
const start = read('src/pages/start.astro');
const server = read('connector/src/server.ts');
const tools = server.split('server.registerTool(').slice(1).map(part => ({
  name: part.match(/^\s*'([a-z_]+)'/)[1], body: part,
}));
const built = !!process.env.CI_REQUIRE_DIST || existsSync(file('dist/index.html'));
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Archived timings distinguish endpoints, rounded labels and paired changes', () => {
  const first = [23.45617984026252, 26.13306331519231, 32.80189927423189];
  const later = [34.54956247831753, 37.572816600641815, 44.75154760612732];
  for (const group of [first, later]) assert.ok(future.includes(group.map(v => v.toFixed(4)).join('/')));
  const range = ([lo, , hi]) => lo.toFixed(1) + '–' + hi.toFixed(1);
  assert.ok(future.includes(first[1].toFixed(1) + ' months (' + range(first) + ')'));
  assert.ok(future.includes(later[1].toFixed(1) + ' months'));
  assert.ok(future.includes(range(later) + ' months (middle 80%)'));
  assert.ok(future.includes((1593 / 175).toFixed(2) + ' times'));
  for (const n of [1593, 175]) assert.ok(future.includes((100 * n / 40000).toFixed(2) + '%'));
  assert.equal(8494 - 7507, 987);
  for (const value of ['seed 2026111613', 'seed 2026111602', '38/42/52', '20/22/25', '84 days',
    '4.5 months', '33.416', '42-day', 'rho = 0.35', '8,494', '7,507', '987 (9.87%',
    '0.016174 months', 'median delay within pairs was zero', 'same time in every pair',
    'same quantiles and repeat flags', 'all projects finish']) assert.ok(future.includes(value), value);
  assert.equal(future.match(/\bpairedTiming\b/g).length, 3);
  assert.doesNotMatch(future, /24(?:\.0)?–31|0\.005 mo|35–45 months|cutting the ~18%|restarts stay rare/);
  const row = future.split("id: 'stage-row-4'")[1].split('...UNBUILT')[0];
  for (const value of ["evidenceClass: 'Assumption'", "12%", "18%", "every overlap path",
    "comparability or bridging delay", "does not require a full restart", "No study has measured"])
    assert.ok(row.includes(value), value);
  const board = read('src/components/future/TimelineExplorer.astro');
  for (const key of ['sentinelMonths', 'review60Months', 'readoutRange'])
    assert.equal(board.split('{s.' + key + '}').length, 3);
  assert.match(board, /cannot estimate the chance of success/);
});

test('Each private calculation is described honestly and private paths are absent', () => {
  for (const source of [future, read('src/pages/future.astro'), read('src/components/future/RuledOut.astro')])
    assert.doesNotMatch(source, /receiptRef|open (?:script|receipt|physics)|[\w_]+\.(?:json|py)\b/i);
  assert.equal(future.split("availability: 'Archived calculation unavailable publicly.'").length, 6);
  assert.match(future, /Computed: 'A model result based on assumptions/);
  assert.match(read('src/components/future/RuledOut.astro'), /it\.availability/);
});

function problemScope(body) {
  for (const value of ['regular targeted injections', 'before transplant', 'nearby blood vessels',
    'temporary source of oxygen', 'stay on', 'in response to inflammation', 'Open-S', 'own cells',
    'Open-M', 'Stage 6 option only after approval']) assert.ok(body.includes(value), value);
  assert.doesNotMatch(body, /no drugs should be needed|starts from one universal design/i);
}
test('The same scoped comparison serves both routes', () => problemScope(read('src/components/ProblemSection.astro')));

test('Every connector tool appears on Start and in the guide with its version semantics', () => {
  const guide = read('connector/README.md');
  const names = tools.map(t => t.name).sort();
  assert.equal(new Set(names).size, 23);
  assert.equal(names.length, 23);
  assert.ok(names.includes('get_research_contributions'));
  assert.match(read('connector/src/discussion/research-credit.ts'),/version:slug\.optional\(\)/);
  for (const body of [start, guide]) assert.match(body,/get_research_contributions.{0,30}version.{0,30}filters/);
  const rows = start.split('const tools:')[1].split('\n];')[0];
  assert.deepEqual([...rows.matchAll(/\[\s*'([a-z_]+)',/g)].map(m => m[1]).sort(), names);
  assert.deepEqual([...guide.matchAll(/^\| `([a-z_]+)` \|/gm)].map(m => m[1]).filter(x => names.includes(x)).sort(), names);
  const versioned = tools.filter(t => t.body.includes('version: versionArg'));
  assert.equal(versioned.length, 13);
  for (const tool of versioned) assert.match(tool.body, /serve\(version,/, tool.name);
  assert.match(tools.find(t => t.name === 'get_contributions').body, /serve\(undefined,[\s\S]*getContributions/);
  const noVersion = tools.filter(t => !versioned.includes(t) && !['get_contributions','get_research_contributions'].includes(t.name));
  assert.equal(noVersion.length, 8);
  for (const body of [start, guide]) {
    assert.match(body, /13 tools select a data bundle/);
    assert.match(body, /version only filters the list/);
    const list = body.split('Eight tools take no version argument.')[1].split('.')[0];
    for (const { name } of noVersion) assert.ok(list.includes(name), name);
    assert.doesNotMatch(body, /Every read tool takes/);
  }
});

function specScope(spec) {
  for (const term of ['zero chronic systemic immunosuppression', 'No-InvVax',
    'reactivity in 17 of 50 T-cell lines or clones tested (236 generated from nine donors with type 1 diabetes) ([Babon 2016](#ref-27798614))',
    'Six-Design Zero-Drug Open Model']) assert.ok(spec.includes(term), term);
  const summary = spec.split('\n').find(line => line.startsWith('The blueprint spans '));
  assert.ok(summary, 'Missing registry and topology summary');
  assert.equal(JSON.parse(read('src/data/release.json')).publishedDesignsTotal, 10);
  assert.ok(summary.includes('{{publishedDesignsTotal}} published designs'));
  const [registry, topology] = summary.split('The 12 topology entries include those ten plus two staged Open follow-ons ');
  assert.ok(topology, 'Missing the 10 + 2 topology distinction');
  assert.deepEqual([...registry.matchAll(/\*\*(?:Design )?(Open-[SNCM]|[ABXYDZ])\*\*/g)].map(m => m[1]),
    ['Open-S', 'Open-N', 'Open-C', 'Open-M', 'A', 'B', 'X', 'Y', 'D', 'Z']);
  assert.ok(registry.includes('fallback **Open-M**'));
  assert.ok(registry.includes('three staged Reference designs'));
  assert.ok(topology.startsWith('(**Open-R** `O-miR-Open` and **Open-Z** `Arm-Z-Open-EP`). ' +
    'The earlier five-design Open baseline combines those two with Open-S, Open-C and Open-N. ' +
    'The six-design zero-drug Open model also includes the held **Open-G** (`Auto-GINS-Open`) option. Neither includes Open-M.'));
  assert.doesNotMatch(spec, /title: .*drug-free|50\/236|Wave-5 strict zero-drug/);
}
test('Design counts follow explicit, separate memberships', () => {
  specScope(read('src/data/spec-template.md'));
  for (const body of [read('src/data/versions.ts'), read('connector/src/core/blueprint.ts')]) {
    const open = ['Open-S', 'Open-N', 'Open-C', 'Open-M'];
    const staged = ['O-miR-Open', 'Arm-Z-Open-EP'];
    const ref = ['A', 'B', 'X', 'Y', 'D', 'Z'];
    const registries = [open, staged, ...(body.includes('STAGED_REFERENCE_DESIGNS') ? [ref.slice(0,3), ref.slice(3)] : [ref])];
    for (const ids of registries) assert.ok(body.includes("['" + ids.join("', '") + "'] as const"));
    assert.match(body, /filter\(id => id !== 'Open-M'\).+Auto-GINS-Open/);
    assert.match(body, /registry\.length/);
    assert.match(body, /(?:topology|PUBLISHED_DESIGNS)\.length/);
    assert.match(body, /frontier\.length/);
  }
  for (const body of [start, read('src/data/roadmap.ts')]) assert.match(body, /\+ designScope/);
  assert.match(server, /DESIGN_SCOPE \+/);
});

test('Rendered comparison, chart, table and generated specification retain scope', { skip: !built }, () => {
  for (const route of ['index.html', 'problem/index.html']) problemScope(text(read('dist/' + route)));
  specScope(read('src/content/blueprint-spec.md'));
  const html = text(read('dist/future/index.html'));
  for (const endpoint of ['23.5–32.8', '34.5–44.8']) assert.ok(html.split(endpoint).length >= 3);
  assert.doesNotMatch(html, /24(?:\.0)?–31|open script receipts/i);
  const page = text(read('dist/start/index.html'));
  const directory = read('dist/contributions/index.html').includes('data-credits="directory"');
  if (process.env.PUBLIC_RESEARCH_CREDITS !== undefined) assert.equal(directory, process.env.PUBLIC_RESEARCH_CREDITS === 'true');
  for (const tool of tools) assert.equal(page.includes(tool.name),
    tool.name !== 'get_research_contributions' || directory, tool.name);
  for (const count of ['10 design families', '12 options', '6 options']) assert.ok(page.includes(count));
});
