import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { AUDIT_ROUTES } from '../scripts/audit/routes.mjs';
import { originsPreview } from '../src/data/origins.ts';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const pages = new Map([['/t1d-origins', 'T1D Origins'], ['/just-diagnosed', 'Just diagnosed?']]);

async function site(indexable) {
  const bundle = await build({
    entryPoints: [fileURLToPath(file('src/data/site.ts'))], bundle: true, write: false,
    format: 'esm', platform: 'node', define: { 'import.meta.env': JSON.stringify({PUBLIC_INDEXABLE: String(indexable)}) },
  });
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
}

test('the preview uses the Origins shortcut while indexable pages follow approval', async () => {
  const { navItems } = await site(false);
  const live = await site(true);
  assert.equal(live.showOrigins, !originsPreview);
  assert.equal(live.navItems.some(link => link.href === '/t1d-origins'), !originsPreview);
  assert.equal(live.navItems.filter(link => link.href === '/just-diagnosed').length, 1);
  const header = read('src/components/Nav.astro');
  const shortcuts = header.match(/const shortcuts = \[([^\]]+)\]/)[1];
  assert.match(shortcuts, /'\/t1d-origins'/);
  assert.ok(shortcuts.includes("showOrigins ? '/t1d-origins' : '/just-diagnosed'"));
  assert.ok(read('src/components/Footer.astro').includes('{showOrigins && <a href="/t1d-origins"'));
  for (const [href, label] of pages) {
    assert.deepEqual(navItems.filter(link => link.href === href).map(link => link.label), [label]);
    assert.ok(read('src/components/Footer.astro').includes(`href="${href}">${label}</a>`));
    assert.ok(AUDIT_ROUTES.includes(href));
  }
});

test('rendered Origins and Just diagnosed pages expose correct menu landmarks, active links and sitemap entries', {
  skip: !process.env.CI_REQUIRE_DIST && !existsSync(file('dist/just-diagnosed/index.html')),
}, () => {
  const visible = !originsPreview || /content="[^"]*noindex/.test(read('dist/index.html'));
  assert.equal(existsSync(file('dist/t1d-origins/index.html')), visible);
  assert.equal(read('dist/sitemap.xml').includes('/t1d-origins</loc>'), visible);
  for (const href of pages.keys()) {
    if (!visible && href === '/t1d-origins') continue;
    const html = read(`dist${href}/index.html`);
    const primary = html.match(/<nav[^>]*aria-label="Primary"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const directory = html.match(/<nav[^>]*id="page-directory"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const footer = html.match(/<nav[^>]*aria-label="Footer"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const shortcuts = [...primary.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(shortcuts.slice(-2), ['/research', visible ? '/t1d-origins' : '/just-diagnosed']);
    for (const secondary of ['/checks', '/future']) {
      assert.ok(!shortcuts.includes(secondary));
      assert.equal(directory.split('href="' + secondary + '"').length - 1, 1);
    }
    assert.equal(primary.includes('href="/t1d-origins"'), visible);
    assert.equal(primary.includes('href="/just-diagnosed"'), !visible);
    assert.equal(primary.includes('aria-current="page"'), href === (visible ? '/t1d-origins' : '/just-diagnosed'));
    assert.ok(directory.includes(`href="${href}" aria-current="page"`));
    for (const target of pages.keys()) {
      if (!visible && target === '/t1d-origins') {
        assert.ok(!directory.includes('href="/t1d-origins"'));
        assert.ok(!footer.includes('href="/t1d-origins"'));
        continue;
      }
      assert.ok(directory.includes(`href="${target}"`));
      assert.ok(footer.includes(`href="${target}"`));
      assert.ok(read('dist/sitemap.xml').includes(`${target}</loc>`));
    }
  }
});
