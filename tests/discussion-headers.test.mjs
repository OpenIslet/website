import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import integration from '../scripts/security-headers.mjs';

const renderHeaders = folder => integration().hooks['astro:build:done']({
  dir: pathToFileURL(folder), logger: { info() {} },
});

async function fixture(t, api) {
  const dir = await mkdtemp(join(tmpdir(), 'oi-headers-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'index.html'), '<script>ordinaryPage()</script>');
  for (const page of ['finish', 'orcid']) {
    const path = join(dir, 'submit', page);
    await mkdir(path, { recursive: true });
    await writeFile(join(path, 'index.html'),
      '<head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><link rel="preload">' +
      '<script type="module" src="/_astro/client.js"></script></head>' +
      '<div data-api="' + api + '"></div><script type="module">' + page + '()</script>');
  }
  return dir;
}

for (const api of ['https://mcp.openislet.org', 'https://mcp-staging.openislet.org', 'http://127.0.0.1:4392']) {
  test('callbacks suppress analytics and referrers while permitting only the built scripts and connector ' + api, async t => {
    const dir = await fixture(t, api);
    await renderHeaders(dir);
    const headers = await readFile(join(dir, '_headers'), 'utf8');
    const global = JSON.parse(await readFile(join(dir, 'security-headers.json'), 'utf8'));
    assert.match(global['Content-Security-Policy'], /static\.cloudflareinsights\.com/);
    assert.equal(global['Referrer-Policy'], 'strict-origin-when-cross-origin');
    assert.equal(await readFile(join(dir, 'index.html'), 'utf8'), '<script>ordinaryPage()</script>');
    for (const page of ['finish', 'orcid']) {
      const hash = createHash('sha256').update(page + '()').digest('base64');
      const policy = "script-src 'self' 'sha256-" + hash + "'";
      const callback = await readFile(join(dir, 'submit', page, 'index.html'), 'utf8');
      const early = callback.split('<link')[0];
      assert.ok(early.includes('<meta name="referrer" content="no-referrer">'));
      assert.ok(early.includes('<meta http-equiv="Content-Security-Policy" content="' + policy + '">'));
      for (const suffix of ['', '/', '/index.html']) {
        const rule = headers.split(/\n(?=\/)/).find(block => block.startsWith('/submit/' + page + suffix + '\n'));
        assert.ok(rule?.includes('! Content-Security-Policy'));
        assert.ok(rule.includes('! Referrer-Policy'));
        assert.ok(rule.includes('Referrer-Policy: no-referrer'));
        assert.ok(rule.includes('Cache-Control: private, no-store'));
        assert.ok(rule.includes(policy + ';'));
        assert.ok(rule.includes("connect-src 'self' " + api + ';'));
        assert.doesNotMatch(rule, /cloudflareinsights/);
      }
    }
  });
}

test('an early callback asset before no-referrer fails the build check', async t => {
  const dir = await fixture(t, 'https://mcp.openislet.org');
  const path = join(dir, 'submit', 'finish', 'index.html');
  await writeFile(path, '<script src="/early.js"></script>' + await readFile(path, 'utf8'));
  await assert.rejects(renderHeaders(dir), /Missing early no-referrer policy on \/submit\/finish/);
});
