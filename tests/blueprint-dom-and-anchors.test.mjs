// Guardrail #3: Built DOM visibility, hidden-ancestor, duplicate-ID, and anchor resolution checks
// across BOTH /blueprint (Open track) and /blueprint/reference (Reference track).
// Uses a streaming HTML tag-stack parser (not blind regex) so hidden ancestors and nesting are verified accurately.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const openHtmlPath = join(root, 'dist/blueprint/index.html');
const refHtmlPath = join(root, 'dist/blueprint/reference/index.html');

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
  'path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'ellipse', 'stop', 'use', 'feGaussianBlur',
]);
const RAW_TEXT_TAGS = new Set(['script', 'style']);

function parseAttrs(raw) {
  const attrs = new Map();
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const m of raw.matchAll(re)) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    attrs.set(name, val);
  }
  return attrs;
}

/**
 * Lightweight HTML/SVG tag-stack parser that records every element's tag, attributes,
 * whether it or any ancestor carries `hidden`, its ancestor IDs, all duplicate IDs,
 * and all in-page `href="#..."` and `data-spec="..."` targets.
 */
function parseHtmlDom(html) {
  const stack = [];
  const elements = [];
  const byId = new Map();
  const duplicateIds = [];
  const inPageHrefs = [];
  const dataSpecRefs = [];

  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) break;

    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end < 0 ? n : end + 3;
      continue;
    }
    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const end = html.indexOf('>', lt + 2);
      i = end < 0 ? n : end + 1;
      continue;
    }

    // Find tag end respecting quoted attribute strings
    let j = lt + 1;
    let quote = null;
    while (j < n) {
      const ch = html[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j++;
    }
    if (j >= n) break;

    const inner = html.slice(lt + 1, j).trim();
    i = j + 1;

    if (!inner) continue;
    if (inner[0] === '/') {
      const closeTag = inner.slice(1).trim().toLowerCase();
      for (let k = stack.length - 1; k >= 0; k--) {
        if (stack[k].tag === closeTag) {
          stack.length = k;
          break;
        }
      }
      continue;
    }

    const selfClosing = inner.endsWith('/');
    const body = selfClosing ? inner.slice(0, -1).trim() : inner;
    const spaceIdx = body.search(/[\s/]/);
    const tag = (spaceIdx < 0 ? body : body.slice(0, spaceIdx)).toLowerCase();
    const attrStr = spaceIdx < 0 ? '' : body.slice(spaceIdx);
    const attrs = parseAttrs(attrStr);

    const hasOwnHidden = attrs.has('hidden');
    const hasHiddenAncestor = stack.some((anc) => anc.hasOwnHidden || anc.hasHiddenAncestor);
    const ancestorIds = new Set(stack.map((anc) => anc.id).filter(Boolean));
    const id = attrs.get('id') || null;
    const classes = new Set((attrs.get('class') || '').split(/\s+/).filter(Boolean));

    const node = { tag, id, attrs, classes, hasOwnHidden, hasHiddenAncestor, ancestorIds };
    elements.push(node);

    if (id) {
      if (byId.has(id)) duplicateIds.push(id);
      else byId.set(id, node);
    }

    const href = attrs.get('href');
    if (href && href.startsWith('#') && href.length > 1) {
      inPageHrefs.push(href.slice(1));
    }
    const specRef = attrs.get('data-spec');
    if (specRef) {
      dataSpecRefs.push(specRef);
    }

    if (RAW_TEXT_TAGS.has(tag) && !selfClosing) {
      const closeRe = new RegExp(`</${tag}\\s*>`, 'i');
      const m = closeRe.exec(html.slice(i));
      i = m ? i + m.index + m[0].length : n;
      continue;
    }

    if (!selfClosing && !VOID_TAGS.has(tag)) {
      stack.push(node);
    }
  }

  return { elements, byId, duplicateIds, inPageHrefs, dataSpecRefs };
}

const REQUIRED_SPEC_ANCHORS = [
  'spec-open-s',
  'spec-open-m',
  'spec-open-c',
  'spec-open-n',
  'spec-open-mir',
  'spec-open-z',
  'spec-designa',
  'spec-designb',
  'spec-designx',
  'spec-designy',
  'spec-designd',
  'spec-designz',
  'spec-osh12',
  'spec-openswitch2',
  'spec-openfoki',
  'spec-zwit',
  'spec-omentum',
  'spec-active-o2',
];

function assertVisibleContainer(dom, label, node) {
  assert.ok(node, `Missing expected element: ${label}`);
  assert.equal(node.hasOwnHidden, false, `${label} must NOT have its own hidden attribute`);
  assert.equal(node.hasHiddenAncestor, false, `${label} must NOT sit inside a hidden ancestor`);
}

test('both /blueprint and /blueprint/reference visibly mount #spec with all 10-design + Track 2 v2 anchors and zero duplicate/dangling IDs', (t) => {
  if (!existsSync(openHtmlPath) || !existsSync(refHtmlPath)) {
    if (process.env.CI_REQUIRE_DIST === '1') {
      assert.fail('Missing dist/blueprint/index.html or dist/blueprint/reference/index.html — run npm run build:live first');
    }
    t.skip('dist/ not built yet (build:live runs this test in full CI)');
    return;
  }

  for (const [pageLabel, htmlPath] of [
    ['/blueprint (Open track)', openHtmlPath],
    ['/blueprint/reference (Reference track)', refHtmlPath],
  ]) {
    const html = readFileSync(htmlPath, 'utf8');
    const dom = parseHtmlDom(html);

    // 1. Zero duplicate element IDs
    assert.deepEqual(dom.duplicateIds, [], `${pageLabel} has duplicate element IDs: ${dom.duplicateIds.join(', ')}`);

    // 2. <details id="spec"> visibly mounted with ZERO hidden ancestor
    const specNode = dom.byId.get('spec');
    assertVisibleContainer(dom, `${pageLabel} #spec`, specNode);
    assert.equal(specNode.tag, 'details', `${pageLabel} #spec must be a <details> drawer`);

    // 3. All 10 design anchors + Track 2 v2 & environment anchors exist INSIDE #spec
    for (const anchorId of REQUIRED_SPEC_ANCHORS) {
      const target = dom.byId.get(anchorId);
      assert.ok(target, `${pageLabel} is missing #${anchorId}`);
      assert.ok(target.ancestorIds.has('spec'), `${pageLabel} #${anchorId} must live inside #spec`);
      assert.equal(target.hasHiddenAncestor, false, `${pageLabel} #${anchorId} must not sit under a hidden ancestor`);
    }

    // 4. Every in-page href="#..." and data-spec="..." resolves to an existing ID on that same page
    const brokenHrefs = [...new Set(dom.inPageHrefs.filter((id) => !dom.byId.has(id)))];
    assert.deepEqual(brokenHrefs, [], `${pageLabel} has dangling in-page href="#..." targets: ${brokenHrefs.join(', ')}`);

    const brokenDataSpec = [...new Set(dom.dataSpecRefs.filter((id) => !dom.byId.has(id)))];
    assert.deepEqual(brokenDataSpec, [], `${pageLabel} has dangling data-spec="..." targets: ${brokenDataSpec.join(', ')}`);
  }
});

test('/blueprint visibly renders sticky .subnav, Open dot-matrix, Best for/Main risk, DNA cassettes, and Open odds', (t) => {
  if (!existsSync(openHtmlPath)) {
    if (process.env.CI_REQUIRE_DIST === '1') assert.fail('Missing dist/blueprint/index.html');
    t.skip('dist/ not built yet');
    return;
  }

  const html = readFileSync(openHtmlPath, 'utf8');
  const dom = parseHtmlDom(html);

  const subnav = dom.elements.find((e) => e.classes.has('subnav'));
  assertVisibleContainer(dom, '/blueprint .subnav', subnav);

  const openDesigns = dom.byId.get('open-designs');
  assertVisibleContainer(dom, '/blueprint #open-designs', openDesigns);

  const openSCard = dom.elements.find((e) => e.tag === 'div' && e.attrs.get('data-open-scen') === 'open-s' && e.ancestorIds.has('open-designs'));
  assertVisibleContainer(dom, '/blueprint #open-designs div[data-open-scen="open-s"]', openSCard);

  const visibleMatrix = dom.elements.find((e) => e.classes.has('matrix') && e.ancestorIds.has('open-designs') && !e.hasHiddenAncestor);
  assert.ok(visibleMatrix, '/blueprint #open-designs must visibly render .matrix');

  const visibleDotP = dom.elements.find((e) => e.classes.has('dot--p') && e.ancestorIds.has('open-designs') && !e.hasHiddenAncestor);
  assert.ok(visibleDotP, '/blueprint #open-designs must visibly render .dot--p marks');

  assert.ok(html.includes('What this design aims to do'), '/blueprint must render "What this design aims to do" card');
  assert.ok(html.includes('Main risk'), '/blueprint must render "Main risk" card');

  const openEdits = dom.byId.get('open-edits');
  assertVisibleContainer(dom, '/blueprint #open-edits', openEdits);

  const visibleStrip = dom.elements.find((e) => e.classes.has('strip') && e.ancestorIds.has('open-edits') && !e.hasHiddenAncestor);
  assert.ok(visibleStrip, '/blueprint #open-edits must visibly render .strip DNA cassettes');

  const openOddsH = dom.byId.get('ot-odds-h');
  assertVisibleContainer(dom, '/blueprint #ot-odds-h', openOddsH);

  const openHurdleCards = dom.elements.filter((e) => e.classes.has('ot-odd') && e.ancestorIds.has('open-odds'));
  assert.equal(openHurdleCards.length, 4, '/blueprint #open-odds must visibly render 4 illustrated Open hurdle cards');
  for (const [idx, card] of openHurdleCards.entries()) {
    assertVisibleContainer(dom, `/blueprint .ot-odd #${idx + 1}`, card);
  }
  const openHurdleBars = dom.elements.filter(
    (e) => e.classes.has('ot-odd__scen') && e.attrs.get('data-open-scen') === 'open-s' && !e.hasOwnHidden && !e.hasHiddenAncestor,
  );
  assert.equal(openHurdleBars.length, 4, '/blueprint #open-odds must visibly render 4 active Open-S hurdle bars');

  assert.ok(html.includes('82.91%'), '/blueprint must render apples-to-apples 82.91% (about 83%) Open staged headline');
  assert.ok(html.includes('81.40%'), '/blueprint must keep stricter 81.40% Open 6-arm staged figure visible');
  assert.ok(html.includes('69.94%'), '/blueprint must keep prior 69.94% Open 5-design baseline visible');
  assert.ok(html.includes('63.71%'), '/blueprint must keep stricter 63.71% Open locked core visible');
  assert.ok(html.includes('66.87%'), '/blueprint must keep stricter 66.87% Open prior 5-design baseline visible');
});

test('/blueprint/reference visibly renders sticky .subnav, all 6 design switchers, #designs dot-matrix, #odds, and #edits', (t) => {
  if (!existsSync(refHtmlPath)) {
    if (process.env.CI_REQUIRE_DIST === '1') assert.fail('Missing dist/blueprint/reference/index.html');
    t.skip('dist/ not built yet');
    return;
  }

  const html = readFileSync(refHtmlPath, 'utf8');
  const dom = parseHtmlDom(html);

  const subnav = dom.elements.find((e) => e.classes.has('subnav'));
  assertVisibleContainer(dom, '/blueprint/reference .subnav', subnav);

  for (const id of ['A', 'B', 'X', 'Y', 'D1', 'Z']) {
    const btn = dom.elements.find((e) => e.tag === 'button' && e.attrs.get('data-scen') === id);
    assertVisibleContainer(dom, `/blueprint/reference switcher button[data-scen="${id}"]`, btn);
  }

  assertVisibleContainer(dom, '/blueprint/reference #designs', dom.byId.get('designs'));
  const visibleRefMatrix = dom.elements.find((e) => e.classes.has('matrix') && e.ancestorIds.has('designs') && !e.hasHiddenAncestor);
  assert.ok(visibleRefMatrix, '/blueprint/reference #designs must visibly render .matrix');

  assertVisibleContainer(dom, '/blueprint/reference #odds', dom.byId.get('odds'));
  assertVisibleContainer(dom, '/blueprint/reference #edits', dom.byId.get('edits'));
});

test('Blueprint offers seven drawings, six model cards plus separate Open-M, six tables plus held Open-G, and keeps chapter navigation outside each track', (t) => {
  if (!process.env.CI_REQUIRE_DIST && (!existsSync(openHtmlPath) || !existsSync(refHtmlPath))) {
    return t.skip('Build the site first');
  }
  const openHtml = readFileSync(openHtmlPath, 'utf8');
  const open = parseHtmlDom(openHtml);
  const reference = parseHtmlDom(readFileSync(refHtmlPath, 'utf8'));
  for (const dom of [open, reference]) {
    const nav = dom.elements.find((e) => e.classes.has('subnav'));
    assert.ok(nav && !nav.ancestorIds.has('panel-track-main') && !nav.ancestorIds.has('panel-track-open'));
    assert.ok(dom.elements.some((e) => e.tag === 'a' && e.attrs.get('href') === '/therapeutics' && e.ancestorIds.has('main')));
  }

  const orderedSeven = ['open-s', 'open-n', 'open-c', 'open-mir', 'open-z', 'open-g', 'open-m'];
  const orderedModelSix = ['open-s', 'open-n', 'open-c', 'open-mir', 'open-z', 'open-g'];

  // Seven unique drawing tabs, seven unique drawing panels, seven grouped header selectors in order
  const drawingTabs = open.elements.filter((e) => e.tag === 'a' && e.attrs.has('data-plate-tab'));
  assert.deepEqual(drawingTabs.map((e) => e.attrs.get('data-plate-tab')), orderedSeven);

  const drawingPanels = open.elements.filter((e) => e.tag === 'section' && e.attrs.has('data-plate'));
  assert.deepEqual(drawingPanels.map((e) => e.id), orderedSeven);

  const pickerOptions = open.elements.filter((e) => e.tag === 'button' && e.attrs.has('data-open-scen') && e.attrs.has('data-label'));
  // Preserve the drawing order for legacy links. The picker groups the five primary
  // designs first, then the Reference and regional options outside this estimate.
  const primaryFive = ['open-s', 'open-n', 'open-mir', 'open-z', 'open-g'];
  assert.deepEqual(pickerOptions.map((e) => e.attrs.get('data-open-scen')), [...primaryFive, 'open-c', 'open-m']);
  for (const [dom, track, ids] of [[open, 'open', primaryFive], [reference, 'reference', ['A','B','X','Y','D1','Z']]]) {
    const explorers = dom.elements.filter(e => e.attrs.has('data-explorer'));
    assert.deepEqual(explorers.map(e => e.attrs.get('data-track')), [track]);
    const rows = dom.elements.filter(e => e.tag === 'tr' && e.attrs.has('data-row'));
    assert.deepEqual(rows.map(e => e.attrs.get('data-key')), ids);
    assert.equal(dom.elements.filter(e => e.attrs.has('data-criterion')).length, ids.length * 4);
    assert.ok(!dom.elements.some(e => e.attrs.has('data-outcome')));
  }

  // Seven detail containers inside #open-designs (six engineering tables + honest held Open-G explanation)
  const detailPanels = open.elements.filter((e) => e.tag === 'div' && e.attrs.has('data-open-scen') && e.ancestorIds.has('open-designs'));
  assert.equal(new Set(detailPanels.map((e) => e.attrs.get('data-open-scen'))).size, 7);

  // Six distinct model cards + separate Open-M regional fallback in Compare
  const modelCards = open.elements.filter((e) => e.tag === 'article' && e.attrs.has('data-model-design') && e.ancestorIds.has('open-designs'));
  assert.deepEqual(modelCards.map((e) => e.attrs.get('data-model-design')), orderedModelSix);
  const regionalCard = open.elements.find((e) => e.tag === 'aside' && e.classes.has('regional') && e.ancestorIds.has('open-designs'));
  assert.ok(regionalCard, '/blueprint Compare must render separate Open-M regional aside');

  const comparison = open.elements.filter((e) => e.tag === 'a' && e.ancestorIds.has('open-designs'));
  const table = open.elements.indexOf(open.byId.get('open-table'));
  const choices = comparison.filter((e) => e.attrs.has('data-view-design'));
  assert.equal(choices.length, 6);
  for (const id of ['open-s', 'open-n', 'open-c', 'open-mir', 'open-z', 'open-m']) {
    const link = choices.find((e) => e.attrs.get('data-view-design') === id);
    assert.ok(link && open.elements.indexOf(link) < table, id);
    assert.equal(link.attrs.get('href'), `?design=${id}#open-table`);
  }
  assert.ok(comparison.some((e) => e.attrs.get('href') === '?design=open-g#open-g'), 'Open-G card must link to Open-G drawing');
  assert.ok(comparison.some((e) => e.attrs.get('href') === '?design=open-g#open-odds'), 'Open-G card must link to Compare odds');
  assert.ok(comparison.some((e) => e.attrs.get('href') === '/blueprint/reference#reference-comparison'));
  assert.ok(reference.byId.has('reference-comparison'));
  assert.ok(openHtml.includes('Early concept · on hold'), 'Open-G held badge must be visible on /blueprint');
});

test('Blueprint changelog links display contributor handles with an @ prefix', (t) => {
  if (!process.env.CI_REQUIRE_DIST && (!existsSync(openHtmlPath) || !existsSync(refHtmlPath))) {
    return t.skip('Build the site first');
  }
  for (const page of [openHtmlPath, refHtmlPath]) {
    const html = readFileSync(page, 'utf8');
    const credits = [...html.matchAll(/class="cl__credit"[^>]*>[^<]*<a [^>]*>([^<]+)<\/a>/g)];
    assert.ok(credits.length > 0);
    for (const [, handle] of credits) assert.match(handle, /^@\S+$/);
  }
});
