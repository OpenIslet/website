import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const file = (path) => new URL('../' + path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const skip = !process.env.CI_REQUIRE_DIST && !existsSync(file('dist/index.html'));
const obsolete = /\b2030\b|australian terrier|optional companion project|canine islet-1|dog islet cells/i;

test('The current roadmap has no dated target or companion project', () => {
  for (const path of ['src/data/roadmap.ts', 'src/components/goal/GoalRoute.astro', 'src/pages/roadmap.astro']) {
    assert.doesNotMatch(read(path), obsolete, path);
  }
});

test('All seven stages are reachable from Home and the published roadmap', { skip }, () => {
  const home = read('dist/index.html');
  const roadmap = read('dist/roadmap/index.html');
  for (const html of [home, roadmap]) assert.doesNotMatch(html, obsolete);
  assert.doesNotMatch(read('dist/openislet-starter-pack.md'), /australian terrier|optional companion project|canine islet-1/i);
  for (let i = 0; i <= 6; i++) {
    assert.ok(home.includes('href="/roadmap#stage-' + i + '"'));
    assert.ok(roadmap.includes('href="#stage-' + i + '"'));
    assert.ok(roadmap.includes('id="stage-' + i + '"'));
  }
  assert.match(roadmap, /Animal studies and safety/);
  assert.match(roadmap, /roadmap-v3\.jpg/);
});

test('The Roadmap banner offers a timeline button and The future stays active in Explore', { skip }, () => {
  const banner = read('dist/roadmap/index.html').split('<main id="main">')[1].split('</header>')[0];
  const timelineLink = banner.match(/<a [^>]*href="\/future"[^>]*>[\s\S]*?<\/a>/g);
  assert.equal(timelineLink?.length, 1);
  assert.match(timelineLink[0], /class="btn /);
  assert.match(timelineLink[0], /See how we could shorten the timeline/);
  const directory = read('dist/future/index.html').match(/<nav[^>]*id="page-directory"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(directory, /<a href="\/future" aria-current="page"[^>]*>\s*<span[^>]*>The future<\/span>/);
});

test('The launch film links to the original transcript and the transcript links to current plans', { skip }, () => {
  for (const path of ['dist/index.html', 'dist/about/index.html']) {
    const page = read(path);
    assert.match(page, /id="film-date"[^>]*>[\s\S]*?datetime="2026-11"[\s\S]*?href="\/launch-film-transcript"[^>]*>Transcript<\/a>/);
    assert.doesNotMatch(page, /early ambition/i);
  }
  const transcript = read('dist/launch-film-transcript/index.html');
  assert.doesNotMatch(transcript, /early ambition/i);
  assert.match(transcript, /Explore our <a href="\/roadmap"[^>]*>current roadmap<\/a> for the latest plans\./);
  assert.match(transcript, /id="scene-164"[\s\S]*?first person by 2030/);
});

test('The future keeps its chapters, model controls and deep links in the static HTML', { skip }, () => {
  const html = read('dist/future/index.html');
  assert.match(html, /<title>The future · OpenIslet<\/title>/);
  assert.doesNotMatch(html, /The Future/);
  assert.equal((html.match(/\bdata-chapter\b(?=[ >])/g) ?? []).length, 5);
  for (const id of ['ai-and-labs', 'time-explorer', 'automated-nursery', 'strip-implant', 'pancreas-repair']) {
    assert.ok(html.includes('href="#' + id + '"'), id);
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  for (const id of ['why-push', 'timeline', 'fig-o2-h', 'gap-slider', 'highlight-safety', 'falsifiers', 'ruled-out']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.equal((html.match(/name="future-scenario"/g) ?? []).length, 3);
  assert.ok((html.match(/class="srclist__row"/g) ?? []).length >= 36);
});
