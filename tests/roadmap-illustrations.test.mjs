import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import sharp from 'sharp';

const page = new URL('../dist/roadmap/index.html', import.meta.url);
const built = { skip: !process.env.CI_REQUIRE_DIST && !existsSync(page) };

test('Each roadmap illustration links to its own stage, with one current stage', built, () => {
  const doc = parse(readFileSync(page, 'utf8'));
  const links = all(doc, '#stage-map a');
  const stages = all(doc, 'article.stage');
  assert.equal(links.length, 7);
  assert.equal(stages.length, links.length);
  assert.deepEqual(links.filter(a => a.attributes['aria-current'] === 'step').map(a => a.attributes.href), ['#stage-0']);
  const names = ['blueprint', 'dish', 'oxygen', 'mouse', 'batches', 'trial', 'match'];
  for (const [i, stage] of stages.entries()) {
    const link = links[i];
    assert.equal(link.attributes.href, '#' + stage.attributes.id);
    const small = all(link, 'img')[0].attributes;
    const full = all(stage, 'img')[0].attributes;
    assert.equal(small.src, '/roadmap-art/' + names[i] + '-small.webp');
    assert.equal(small.alt, '', 'The stage name already labels the link');
    assert.equal(full.src, '/roadmap-art/' + names[i] + '.webp');
    assert.ok(full.alt.trim());
    assert.equal(full.loading, 'lazy');
    assert.equal(all(stage, 'a.back')[0].attributes.href, '#stage-map');
  }
});

test('Roadmap illustrations reserve their actual dimensions and keep transparency', built, async () => {
  const doc = parse(readFileSync(page, 'utf8'));
  const images = all(doc, 'main img').filter(el => el.attributes.src.startsWith('/roadmap-art/'));
  assert.equal(images.length, 15);
  for (const img of images) {
    const { src, width, height } = img.attributes;
    const meta = await sharp(readFileSync(new URL('../dist' + src, import.meta.url))).metadata();
    assert.deepEqual([meta.width, meta.height], [Number(width), Number(height)], src);
    assert.equal(meta.format, 'webp', src);
    assert.ok(meta.hasAlpha, src);
  }
});
