import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { parse } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';

const file = rel => new URL('../' + rel, import.meta.url);
const home = file('dist/index.html');
const built = { skip: !process.env.CI_REQUIRE_DIST && !existsSync(home) };
const readHome = () => parse(readFileSync(home, 'utf8'));
const art = node => all(node, 'img').filter(i => i.attributes.src.startsWith('/research-art/'));
const names = node => art(node).map(i => i.attributes.src.split('/').pop().replace('.webp', ''));

test('The five homepage chapters keep each drawing beside its explanation', built, () => {
  const doc = readHome();
  const chapters = all(doc, '.guide-row');
  assert.equal(chapters.length, 5);
  assert.deepEqual(names(chapters[0]), ['culture','contact','medication','local','scarring','diffusion',
    'inflammation','response','one-design','options']);
  assert.equal(all(chapters[0], '.compare__row figcaption').length, 8);
  const panels = all(chapters[1], '[data-panel]');
  assert.deepEqual(panels.map(names), [[], ['donor','debris'], ['killer','phagocyte','clot'],
    ['inside','surface'], ['supply','switch']]);
  const [chart] = all(panels[0], '[role="img"]');
  assert.match(chart.attributes['aria-label'], /blood sugar.*insulin release.*three minutes/i);
  assert.deepEqual(all(chapters[2], '.cell-sources img').map(i => i.attributes.src),
    ['/blueprint-art/own.webp','/blueprint-art/bank.webp']);
  assert.deepEqual(names(chapters[3]), ['source','archive','weigh','credit','studies','sequence',
    'protein','simulation','patient']);
  assert.deepEqual(names(chapters[4]), ['papers','robot','people','open','safety','versions']);
  assert.equal(all(chapters[4], '.goal__route a').length, 7);
});

test('Homepage art is lazy, decodable, correctly sized and labelled', built, async () => {
  const doc = readHome();
  const paths = new Set();
  for (const image of art(doc)) {
    const { src, alt, width, height, loading } = image.attributes;
    assert.equal(loading, 'lazy', src);
    assert.equal(typeof alt, 'string', src);
    paths.add(src.split('/').pop());
    const actual = await sharp(readFileSync(file('dist' + src))).metadata();
    assert.equal(actual.format, 'webp', src);
    assert.deepEqual([+width, +height], [actual.width, actual.height], src);
    assert.ok(actual.hasAlpha, src);
  }
  assert.deepEqual([...paths].sort(), readdirSync(file('public/research-art')).filter(f => f.endsWith('.webp')).sort());
  for (const chapter of all(doc, '.guide-row').slice(0,2)) {
    for (const image of art(chapter)) assert.ok(image.attributes.alt.trim(), image.attributes.src);
  }
});

