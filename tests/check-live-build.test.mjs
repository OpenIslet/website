import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const script = join(root, 'scripts', 'check-live-build.mjs');

function writeWithDir(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content);
}

function makeFixtureCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'oi-check-live-'));
  const changelog = JSON.parse(readFileSync(join(root, 'src', 'data', 'changelog.json'), 'utf8'));
  const release = JSON.parse(readFileSync(join(root, 'src', 'data', 'release.json'), 'utf8'));

  cpSync(join(root, 'src', 'data', 'changelog.json'), join(dir, 'src', 'data', 'changelog.json'));
  cpSync(join(root, 'src', 'data', 'release.json'), join(dir, 'src', 'data', 'release.json'));
  cpSync(join(root, 'src', 'data', 'downloads.json'), join(dir, 'src', 'data', 'downloads.json'));

  const localDist = join(root, 'dist');
  const localMeta = join(root, 'connector', 'bundle', 'islet-1-draft', 'meta.json');
  if (existsSync(localDist) && existsSync(localMeta)) {
    cpSync(localDist, join(dir, 'dist'), { recursive: true });
    cpSync(localMeta, join(dir, 'connector', 'bundle', 'islet-1-draft', 'meta.json'));
    return dir;
  }

  // Self-contained clean-checkout fixture (for CI runs before `astro build` / `connector bundle`).
  // Uses the real committed public CEG download, release.json, downloads.json, and changelog.json.
  const creditLinks = changelog
    .filter((entry) => entry.contribution)
    .map((entry) => `<a href="/contributions#${entry.contribution.toLowerCase()}">${entry.contribution}</a>`)
    .join('\n');
  writeWithDir(join(dir, 'dist', 'submit', 'index.html'), '<main data-open="true">Submit</main>');
  writeWithDir(join(dir, 'dist', 'index.html'), '<html><head><title>OpenIslet</title></head><body>Home</body></html>');
  writeWithDir(join(dir, 'dist', 'start', 'index.html'), '<main>https://mcp.openislet.org/mcp About 10 words</main>');
  writeWithDir(join(dir, 'dist', 'contributions', 'index.html'), '<main>Contributions</main>');
  writeWithDir(join(dir, 'dist', 'blueprint', 'index.html'), `<main>${creditLinks}</main>`);
  writeWithDir(join(dir, 'dist', 'openislet-starter-pack.md'), 'one two three four five six seven eight nine ten');

  const cegRel = join('downloads', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const publicCeg = join(root, 'public', cegRel);
  const distCeg = join(dir, 'dist', cegRel);
  mkdirSync(dirname(distCeg), { recursive: true });
  cpSync(publicCeg, distCeg);

  writeWithDir(
    join(dir, 'connector', 'bundle', 'islet-1-draft', 'meta.json'),
    JSON.stringify(
      {
        id: 'islet-1-draft',
        source: {
          evidence_database: 'context_evidence_graph_v1.json',
          ceg_sha256: release.source_ceg_sha256,
        },
      },
      null,
      2,
    ),
  );
  return dir;
}

function runCheck(cwd) {
  try {
    const stdout = execFileSync(process.execPath, [script, 'dist'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    return { status: err.status ?? 1, stdout: String(err.stdout ?? ''), stderr: String(err.stderr ?? '') };
  }
}

describe('check-live-build.mjs staged CEG byte-hash and metadata verification', () => {
  it('passes on a clean synced live build', () => {
    const dir = makeFixtureCopy();
    try {
      const res = runCheck(dir);
      assert.equal(res.status, 0, `expected exit 0, got stderr:\n${res.stderr}`);
      assert.match(res.stdout, /Live build: OK/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when release.json omits source_ceg_sha256', () => {
    const dir = makeFixtureCopy();
    try {
      const relPath = join(dir, 'src', 'data', 'release.json');
      const rel = JSON.parse(readFileSync(relPath, 'utf8'));
      delete rel.source_ceg_sha256;
      writeFileSync(relPath, JSON.stringify(rel, null, 2));
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /missing a valid 64-hex source_ceg_sha256/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when connector meta.json omits source.ceg_sha256', () => {
    const dir = makeFixtureCopy();
    try {
      const metaPath = join(dir, 'connector', 'bundle', 'islet-1-draft', 'meta.json');
      const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      delete meta.source.ceg_sha256;
      writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /missing a valid 64-hex source\.ceg_sha256/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when staged CEG download bytes are tampered even if release.json and meta.json declare matching hashes', () => {
    const dir = makeFixtureCopy();
    try {
      const cegPath = join(dir, 'dist', 'downloads', 'data', 'extracted', 'context_evidence_graph_v1.json');
      const buf = Buffer.from(readFileSync(cegPath));
      // Flip 1 byte while preserving exact file length so only real SHA-256 hashing catches it!
      buf[buf.length - 2] = buf[buf.length - 2] === 0x20 ? 0x0a : 0x20;
      writeFileSync(cegPath, buf);
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /Staged CEG download SHA-256.*does not match/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
