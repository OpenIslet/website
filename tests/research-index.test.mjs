import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const built = path => new URL('../dist' + path, import.meta.url);
const page = path => readFileSync(built(path + '/index.html'), 'utf8').split('<main id="main">')[1].split('</main>')[0];
const skip = !process.env.CI_REQUIRE_DIST && !existsSync(built('/research/index.html'));

test('Research lists the Islet-GAZE papers newest first with cover thumbnails and direct PDF, film and DOI links', { skip }, () => {
  const index = page('/research');
  assert.doesNotMatch(index, /<(?:img|video)\b/);
  const rows = [...index.matchAll(/<article aria-labelledby="(OI-RES-\d+)"[^>]*>([\s\S]*?)<\/article>/g)];
  const series = rows.filter(([, id]) => ['OI-RES-003', 'OI-RES-002', 'OI-RES-001'].includes(id));
  assert.deepEqual(series.map(([, id]) => id), ['OI-RES-003', 'OI-RES-002', 'OI-RES-001']);
  for (const [, id, row] of series) {
    const path = row.match(/<h2[^>]*><a href="(\/research\/[^"]+)"/)[1];
    const paper = page(path);
    const title = row.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1];
    const poster = paper.match(/<video\b[^>]*poster="([^"]+)"/)[1];
    assert.match(title, /<svg class="thumbnail"[^>]*aria-hidden="true"/);
    assert.ok(title.includes('<image href="' + poster + '"') && existsSync(built(poster)));
    const pdf = path + '/' + id + '.pdf';
    const doi = row.match(/href="(https:\/\/doi\.org\/10\.5281\/zenodo\.\d+)"/)[1];
    assert.match(row, /<time datetime="\d{4}-\d{2}-\d{2}"/);
    assert.ok(row.includes('href="' + pdf + '" download') && existsSync(built(pdf)));
    assert.ok(row.includes('href="' + path + '#explainer"'));
    assert.ok(paper.includes('href="' + doi + '"'));
    assert.equal(paper.match(/id="explainer"/g)?.length, 1);
    assert.match(paper, /id="explainer"[^>]*>\s*<video\b/);
  }
});

test('The film update starts collapsed and links to the full dated correction in the paper', { skip }, () => {
  const paper = page('/research/islet-gaze-conjecture-26-evidence');
  const [, attrs, note] = paper.match(/<details([^>]*id="film-update"[^>]*)>([\s\S]*?)<\/details>/);
  assert.doesNotMatch(attrs, /\bopen\b/);
  assert.match(note, /<summary[^>]*>Evidence update <time datetime="2026-12-23"/);
  assert.match(note, /href="#post-publication-stress-test-update"/);
  assert.match(paper, /<h2 id="post-publication-stress-test-update">Post-Publication Stress-Test Update<\/h2>/);
  assert.match(paper, /<video [^>]*aria-describedby="film-labels"/);
  assert.equal(paper.match(/id="film-labels"/g)?.length, 1);
  assert.match(paper, /<track default kind="captions"/);
});
