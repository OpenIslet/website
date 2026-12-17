import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifyDownloadLinks } from '../scripts/download-links.mjs';

const get = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const original = JSON.parse(get('./download-original-edges.json'));

test('All original links and every supplementary Markdown file resolve in the actual download tree', () => {
  const base = fileURLToPath(new URL('../public/downloads/', import.meta.url));
  const files = new Map();
  for (const path of readdirSync(base, {recursive: true, withFileTypes: true})) {
    if (path.isDirectory()) continue;
    assert.ok(path.isFile());
    const name = path.parentPath.replace(/\/$/, '') + '/' + path.name;
    files.set(name.slice(base.length), readFileSync(name));
  }
  let count=0;
  for (const [from, target, n] of original) {
    assert.ok(files.get(from).toString().split('](' + target + ')').length - 1 >= n, from + ' ' + target);
    count += n;
  }
  assert.equal(count, 49);
  assert.ok(verifyDownloadLinks(files) >= count);
  for (const item of JSON.parse(get('../src/data/download-dependencies.json'))) {
    assert.ok(files.has(item.path), item.path);
    assert.equal(item.license,/^(scripts|schemas|tests)\//.test(item.path) ? 'Apache-2.0' : 'CC-BY-4.0');
  }
});
test('Unsafe or unresolved local references fail closed', () => {
  for (const bad of ['../not-a-file','sub/','b.md#absent','%2e%2e/escape','B.md','//wrong']) {
    assert.throws(() => verifyDownloadLinks(new Map([['a.md', Buffer.from('[target]('+bad+')')],['b.md', Buffer.from('ok')]])), /Broken/);
  }
});
test('Both blueprint routes retain attribution, third-party scope and separate licence links', () => {
  const source = get('../src/pages/blueprint.astro');
  for (const word of ['creativecommons.org/licenses/by/4.0/', 'apache.org/licenses/LICENSE-2.0','Third-party','Patent','earlier change notes','We shortened']) assert.ok(source.includes(word));
  assert.match(get('../src/pages/blueprint/reference.astro'), /blueprint\.astro/);
  for (const item of JSON.parse(get('../src/data/assets.json'))) {
    assert.equal(item.license, /^(scripts|schemas|tests)\//.test(item.path) ? 'Apache-2.0' : 'CC-BY-4.0');
  }
});

test('A public science checkout permits local preview without claiming source verification', t => {
  const repo = mkdtempSync(join(tmpdir(), 'public-sibling-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const marker = join(repo, '.openislet_public_bundle');
  const sync = (...args) => spawnSync(process.execPath,
    [fileURLToPath(new URL('../scripts/sync-data.mjs', import.meta.url)), ...args],
    { encoding: 'utf8', env: { ...process.env, OPENISLET_REPO: repo } });
  writeFileSync(marker, 'openislet_public_bundle_v0.8.0\n');
  const preview = sync('--soft');
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stderr, /packaged data without refreshing/);
  for (const args of [[], ['--check'], ['--check', '--soft']]) {
    const result = sync(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /requires the full science repository/);
    assert.doesNotMatch(result.stdout, /check OK|published/);
  }
  writeFileSync(marker, 'invalid');
  const bad = sync('--soft');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Invalid public bundle marker/);
  assert.deepEqual(readdirSync(repo), ['.openislet_public_bundle']);
});
