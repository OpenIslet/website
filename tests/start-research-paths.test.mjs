import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parse, renderSync } from 'ultrahtml';
import { querySelectorAll } from 'ultrahtml/selector';
import { theory } from '../src/data/origins-papers/theory.ts';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const page = path => read('dist' + path + '/index.html');
const built = { skip: !process.env.CI_REQUIRE_DIST && !existsSync(file('dist/start/index.html')) };

test('Start offers a choice but existing IIP deep links and browser history retain their intent', () => {
  const source = read('src/pages/start.astro');
  const script = [...source.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)]
    .find(([,body]) => body.includes("getElementById('start-choice')"))?.[1];
  assert.ok(script);
  const events = {}, location = new URL('https://openislet.org/start');
  const nodes = { 'start-choice': {}, 'iip-guide': {} };
  runInNewContext(script, {document: {getElementById: id => nodes[id]}, URLSearchParams, location,
    addEventListener: (type,fn) => {events[type] = fn;}});
  const check = isGuide => {
    assert.equal(nodes['start-choice'].hidden, isGuide, location.href);
    assert.equal(nodes['iip-guide'].hidden, !isGuide, location.href);
  };
  check(false);
  for (const href of ['?guide=iip', '?path=ai', '?path=lab', '?route=paste', '?route=mcp#step-1',
    '#step-2', '#step-6-title', '#reference', '#ready-prompts', '#what-is-mcp', '#s4-draft', '#iip-guide']) {
    location.href = 'https://openislet.org/start' + href;
    events[href.startsWith('#') ? 'hashchange' : 'pageshow']();
    check(true);
    location.href = 'https://openislet.org/start';
    events.popstate();
    check(false);
  }
  location.search = '?utm_source=announcement';
  events.pageshow();
  check(false);
});

test('Start and the dedicated Origins paths follow the availability of public discussions', built, () => {
  const start = page('/start');
  const enabled = existsSync(file('dist/t1d-origins/index.html')) &&
    page('/t1d-origins').includes('id="op-dialog"');
  assert.equal(start.includes('id="start-choice"'), enabled);
  for (const path of ['/start/ocp','/start/feedback']) {
    assert.equal(existsSync(file('dist'+path+'/index.html')), enabled);
    assert.equal(start.includes('href="'+path+'"'), enabled);
  }
  if (!enabled) return;
  assert.ok(start.includes('href="/start?guide=iip#iip-guide"'));
  const ocp = page('/start/ocp');
  assert.ok(ocp.includes('href="/t1d-origins#propose"'));
  assert.ok(!ocp.includes('href="/start?route=mcp'));
  const origins = page('/t1d-origins');
  assert.equal(origins.includes('href="/start/ocp#connect"'), ocp.includes('id="connect"'));
  if (ocp.includes('id="connect"')) {
    for (const name of ['get_origins_proposal_template','prepare_origins_proposal']) assert.ok(ocp.includes(name));
    assert.ok(ocp.split('name="ocp-client"').length - 1 >= 7);
    assert.doesNotMatch(origins, /href="\/start\?route=mcp/);
  }
  for (const label of ['Preview proposal','Continue with GitHub','Offer a copy to OpenIslet for review','Post publicly on GitHub'])
    assert.ok(ocp.includes(label) && origins.includes(label),label);
});

test('The feedback chooser lists every paper in research order with the same feedback destination', built, () => {
  if (!existsSync(file('dist/start/feedback/index.html'))) return;
  const rows = querySelectorAll(parse(page('/start/feedback')), 'section[aria-labelledby="papers-title"] a.item');
  const actions = querySelectorAll(parse(page('/research')), 'article a.note-link');
  const destinations = rows.map(row => row.attributes.href);
  assert.deepEqual(destinations, actions.map(a => a.attributes.href));
  assert.equal(destinations[0], theory.feedback);
  assert.equal(new Set(destinations).size, destinations.length);
  const first = renderSync(rows[0]);
  assert.ok(first.includes('ORIGINS-000 · ' + theory.version));
  assert.ok(first.includes(theory.title));
  assert.ok(first.includes('Send feedback'));
  assert.equal(querySelectorAll(rows[0], 'time')[0].attributes.datetime, theory.date);
});

test('Each item with public comments leads straight to one reader discussion on its own page', built, () => {
  if (!existsSync(file('dist/start/feedback/index.html'))) return;
  const picker = page('/start/feedback');
  const paths = [...picker.matchAll(/href="(\/[^"#]+)#reader-discussion"/g)].map(m => m[1]);
  for (const path of ['/research/origins-001','/research/islet-gaze-conjecture-26',
    '/research/islet-gaze-conjecture-26-evidence','/research/islet-gaze-conjecture-26-follow-up','/t1d-origins'])
    assert.ok(paths.includes(path), path);
  assert.equal(new Set(paths).size, paths.length);
  assert.match(picker, /share one discussion/);
  for (const path of paths) {
    assert.equal(page(path).split('id="reader-discussion"').length-1, 1, path);
    if (path.startsWith('/research/')) assert.ok(page('/research').includes('href="'+path+'#reader-discussion"'), path);
  }
});

test('The problem shows all four illustrated hurdles before the evidence, with the interactive plates last', built, () => {
  const problem = page('/problem');
  let position = -1;
  for (const id of ['causes','hurdles','hurdle-1','hurdle-2','hurdle-3','hurdle-4','origins','evidence','aim','patents','zenodo','biology']) {
    const at = problem.indexOf('id="'+id+'"');
    assert.ok(at > position, id);
    position = at;
  }
  const list = problem.slice(problem.indexOf('id="hurdles"'), problem.indexOf('id="case-title"'));
  assert.doesNotMatch(list,/<details| hidden[ >]/);
  for (const plate of ['sugar','rejection','autoimmunity','oxygen','human-islet','insulin-release','recognition','protection']) {
    const path = '/problem/'+plate+'.webp';
    assert.ok(existsSync(file('dist'+path)),path);
    const img = problem.match(/<img [^>]+>/g).find(tag => tag.includes('src="'+path+'"'));
    assert.match(img || '', /alt="[^"]+"/, path);
  }
  assert.ok(problem.includes('10.3389/fendo.2025.1734431/full'));
  assert.ok(page('/blueprint').includes('id="four-hurdles"'));
  assert.ok(problem.includes('href="/blueprint#four-hurdles"'));
  for (const study of ['2642862','31180194','40544428'])
    assert.ok(problem.includes('https://pubmed.ncbi.nlm.nih.gov/'+study+'/'));
});
