import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const guide = read('src/pages/ceg.astro');
const counts = JSON.parse(read('src/data/release.json')).counts;
const data = read('public/ceg/library-data.js').trim();
const prefix = 'const OPENISLET_CEG_LIBRARY = ';
assert.ok(data.startsWith(prefix) && data.endsWith(';'), 'Expected library as a single data declaration');
const entries = JSON.parse(data.slice(prefix.length, -1));

test('The guide reports the graph separately from the bibliography and the scoring set', () => {
  const linked = entries.filter(r => r.graph_key);
  const core = linked.filter(r => r.status === 'core');
  const descriptive = linked.filter(r => r.status !== 'core');
  const endpoints = descriptive.flatMap(r => r.outcomes);
  assert.ok(descriptive.every(r => r.outcomes.length > 0));
  assert.equal(entries.length, counts.cegBibliography);
  assert.equal(new Set(linked.map(r => r.graph_key)).size, linked.length);
  assert.equal(linked.length, counts.cegRecords);
  assert.equal(core.length, counts.cegStudies);
  assert.equal(descriptive.length, counts.cegDescriptiveReports);
  assert.equal(descriptive.filter(r => r.outcomes.some(o => o.text)).length, counts.cegDescriptiveSources);
  assert.equal(counts.cegOutcomes + endpoints.length, counts.cegEndpoints);
  assert.equal(counts.cegArms + descriptive.length, counts.cegContexts);
  assert.equal(counts.cegLinks + descriptive.length, counts.cegEvidenceLinks);
  assert.equal(endpoints.filter(o => o.text).length, counts.cegDescribed);
  assert.equal(endpoints.filter(o => !o.text).length, counts.cegRestricted);
  assert.ok(counts.studies < counts.cegRecords && counts.cegRecords < counts.cegBibliography);
});

test('The worked example links to the same report and keeps its outcomes distinct', () => {
  const record = entries.find(r => r.pmid === '22996144');
  assert.ok(record?.graph_key);
  assert.ok(guide.includes('/ceg/library.html#pmid=' + record.pmid));
  assert.ok(guide.includes(record.url));
  const at = id => record.outcomes.find(o => o.id === record.graph_key + ':' + id);
  assert.match(at('E01').text, /At three years, 19 of 23 .*functioning grafts/i);
  assert.match(at('E02').text, /At three years, 10 of 23 .*independent of insulin .*43%/i);
  assert.match(at('E02').limit, /same people .*graft function count.*cannot be added/i);
  assert.match(guide, /'Graft still functioning', count: 19/);
  assert.match(guide, /'No insulin treatment needed', count: 10/);
});

test('The public guide connects readers to the standalone paper, code and expanded graph', () => {
  for (const name of ['library.html', 'library.js', 'library.css', 'context-evidence-graph.pdf']) {
    assert.ok(existsSync(file('public/ceg/' + name)), name);
  }
  assert.ok(guide.includes('https://github.com/openislet/ceg'));
  assert.ok(read('src/data/site.ts').includes('https://raw.githubusercontent.com/openislet/openislet/main/data/extracted/context_evidence_graph.json'));
  for (const page of [guide, read('src/pages/blueprint.astro')]) {
    assert.ok(page.includes('/ceg/context-evidence-graph.pdf'));
    assert.ok(page.includes('/ceg/library.html'));
    assert.ok(page.includes('href={cegGraphUrl}'));
    assert.doesNotMatch(page, /scope of this revision|(?:v\d+\.\d+|version \d+) (?:paper|pdf)/i);
  }
});

test('The paper card introduces the method and leaves evaluation results in the paper', () => {
  const card = guide.split('id="sources"')[1].split('class="card pair__card"')[1];
  assert.match(card, /compare findings across multiple studies/);
  assert.match(card, /traced back to the evidence/);
  assert.doesNotMatch(card, /synthetic cases|sentence patterns|(?:passed|rejected|accepted) (?:all |only )?[\d,]+|\d+ of \d+ (?:cases|sentences)/i);
  assert.match(guide, /context window/i);
  assert.doesNotMatch(guide, /A percentage makes sense only|The developers knew the sentence patterns/i);
  assert.ok(guide.includes('<details class="quickstart"'));
  assert.ok(guide.includes('<details class="coverage"'));
});

test('Reader instructions and the MCP reference expose the full tool inventory', () => {
  const tools = JSON.parse(read('mcp_tool_schemas.json')).tools.map(t => t.name);
  const table = read('src/pages/start.astro').split('const tools:')[1].split('];')[0];
  const rendered = [...table.matchAll(/\[\s*'([a-z_]+)'\s*,/g)].map(m => m[1]);
  assert.deepEqual(rendered.sort(), tools.sort());
  for (const name of ['search_literature','search_studies','get_study']) {
    assert.ok(tools.includes(name));
    assert.ok(read('src/pages/openislet-starter-pack.md.ts').includes(name));
    assert.ok(read('src/data/prompts.ts').includes(name));
  }
});

test('The rendered guide and starter pack agree with the public library', { skip: process.env.CI_REQUIRE_DIST !== '1' && !existsSync(file('dist/ceg/index.html')) }, () => {
  const html = read('dist/ceg/index.html');
  for (const key of ['cegRecords','cegBibliography','cegEndpoints','cegDescribed','cegRestricted']) {
    assert.ok(html.includes(counts[key].toLocaleString('en-US')), key);
  }
  const graph = 'https://raw.githubusercontent.com/openislet/openislet/main/data/extracted/context_evidence_graph.json';
  assert.ok(html.includes(graph));
  for (const path of ['dist/blueprint/index.html', 'dist/blueprint/reference/index.html']) {
    const downloads = read(path).split('id="data"')[1];
    assert.ok(downloads.includes(graph), path);
    assert.ok(downloads.includes('/ceg/library.html'), path);
  }
  assert.ok(read('dist/sitemap.xml').includes('/ceg/library.html</loc>'));
  assert.equal(read('dist/ceg/library-data.js'), read('public/ceg/library-data.js'));
  assert.ok(read('dist/openislet-starter-pack.md').includes('search_literature'));
  assert.ok(read('dist/start/index.html').includes('search_literature'));
});
