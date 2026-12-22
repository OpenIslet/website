import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  cpSync(join(root, 'wrangler.site.jsonc'), join(dir, 'wrangler.site.jsonc'));

  const localDist = join(root, 'dist');
  const localMeta = join(root, 'connector', 'bundle', 'islet-1-draft', 'meta.json');
  const localR2Ceg = join(root, 'connector', 'bundle', 'islet-1-draft', 'repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const legacyDistCeg = join(localDist, 'downloads', 'data', 'extracted', 'context_evidence_graph_v1.json');
  const localPack = join(localDist, 'openislet-starter-pack.md');
  const snapshotPath = 'src/data/published-sources.json';
  const snapshot = JSON.parse(readFileSync(join(root, snapshotPath), 'utf8'));
  const localPackText = existsSync(localPack) ? readFileSync(localPack, 'utf8') : '';
  const localReady =
    existsSync(localDist) &&
    existsSync(localMeta) &&
    existsSync(localR2Ceg) &&
    !existsSync(legacyDistCeg) &&
    localPackText.includes(snapshot.generation) && localPackText.includes('## Open designs');

  if (localReady) {
    writeWithDir(join(dir, snapshotPath), JSON.stringify(snapshot));
    cpSync(localDist, join(dir, 'dist'), { recursive: true });
    cpSync(localMeta, join(dir, 'connector', 'bundle', 'islet-1-draft', 'meta.json'));
    const destCeg = join(dir, 'connector', 'bundle', 'islet-1-draft', 'repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json');
    mkdirSync(dirname(destCeg), { recursive: true });
    cpSync(localR2Ceg, destCeg);
    return dir;
  }

  // Self-contained clean-checkout fixture (for CI runs before `astro build` / `connector bundle`).
  const creditLinks = changelog
    .filter((entry) => entry.contribution)
    .map((entry) => `<a href="/contributions#${entry.contribution.toLowerCase()}">${entry.contribution}</a>`)
    .join('\n');
  const contribAnchors = changelog
    .filter((entry) => entry.contribution)
    .map((entry) => `<li id="${entry.contribution.toLowerCase()}">${entry.contribution}</li>`)
    .join('\n');
  const gen = 'gen-0123456789abcdef';
  writeWithDir(join(dir, snapshotPath), JSON.stringify({generation: gen, entries: []}));
  const syntheticCeg = Buffer.from('{"studies":{},"arms":{},"outcomes":{},"links":[]}\n', 'utf8');
  const syntheticSha = createHash('sha256').update(syntheticCeg).digest('hex');

  writeWithDir(
    join(dir, 'dist', 'submit', 'index.html'),
    '<form id="submit-form" method="post" action="#submit-form" data-open="true"><fieldset id="submit-fields" class="fields" disabled>Submit</fieldset></form>',
  );
  writeWithDir(join(dir, 'dist', 'index.html'), '<html><head><title>OpenIslet</title></head><body>Home</body></html>');
  writeWithDir(join(dir, 'dist', 'problem', 'index.html'), '<main><h1>The problem</h1></main>');
  writeWithDir(join(dir, 'dist', 'sitemap.xml'), '<urlset><url><loc>https://openislet.org/problem</loc></url></urlset>');
  writeWithDir(join(dir, 'dist', 'start', 'index.html'), '<main>https://mcp.openislet.org/mcp About 10 words</main>');
  writeWithDir(join(dir, 'dist', 'contributions', 'index.html'), `<main><ul>${contribAnchors}</ul></main>`);
  writeWithDir(join(dir, 'dist', 'blueprint', 'index.html'), `<main>${creditLinks}</main>`);
  writeWithDir(
    join(dir, 'dist', 'openislet-starter-pack.md'),
    `one two three four five six seven ${gen} /files/${gen}/catalog.json /source`,
  );

  // The standalone fixture needs all three players when there is no local connector bundle.
  for (const [slug, filename, key] of [
    ['islet-gaze-conjecture-26', 'Islet-GAZE.mp4', 'islet-gaze'],
    ['islet-gaze-conjecture-26-follow-up', 'Islet-GAZE-002-narrated.mp4', 'islet-gaze-002'],
    ['islet-gaze-conjecture-26-evidence', 'Islet-GAZE-003.mp4', 'islet-gaze-003'],
  ]) {
    const film = Buffer.from(`test video for ${slug}`);
    const hash = createHash('sha256').update(film).digest('hex').slice(0, 12);
    const folder = join(dir, 'dist', 'research', slug);
    writeWithDir(join(folder, filename), film);
    writeWithDir(join(folder, 'index.html'),
      `<video controls><source src="/media/${key}-${hash}.mp4"><source src="/research/${slug}/${filename}"></video>`);
  }

  const relCopy = { ...release, source_ceg_sha256: syntheticSha };
  writeFileSync(join(dir, 'src', 'data', 'release.json'), JSON.stringify(relCopy, null, 2));
  const dlCopy = JSON.parse(readFileSync(join(dir, 'src', 'data', 'downloads.json'), 'utf8'));
  dlCopy['data/extracted/context_evidence_graph_v1.json'] = syntheticCeg.length;
  writeFileSync(join(dir, 'src', 'data', 'downloads.json'), JSON.stringify(dlCopy, null, 2));

  writeWithDir(
    join(dir, 'connector', 'bundle', 'islet-1-draft', 'repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json'),
    syntheticCeg,
  );
  writeWithDir(
    join(dir, 'connector', 'bundle', 'islet-1-draft', 'meta.json'),
    JSON.stringify(
      {
        id: 'islet-1-draft',
        generation: gen,
        source: {
          evidence_database: 'context_evidence_graph_v1.json',
          ceg_sha256: syntheticSha,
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

describe('check-live-build.mjs R2-backed CEG byte-hash, static cap, and release pinning checks', () => {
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

  it('rejects a static video src overriding the seekable follow-up source', () => {
    const dir = makeFixtureCopy();
    try {
      const slug = 'islet-gaze-conjecture-26-follow-up';
      const page = join(dir, 'dist', 'research', slug, 'index.html');
      const html = readFileSync(page, 'utf8');
      writeFileSync(page, html.replace('<video ', `<video src="/research/${slug}/Islet-GAZE-002-narrated.mp4" `));
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /Expected a seekable .*islet-gaze-conjecture-26-follow-up/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects overriding the third research film and substituting unapproved oversize bytes', () => {
    const dir = makeFixtureCopy();
    try {
      const folder = join(dir, 'dist', 'research', 'islet-gaze-conjecture-26-evidence');
      const page = join(folder, 'index.html');
      const html = readFileSync(page, 'utf8');
      writeFileSync(page, html.replace('<video ', '<video src="Islet-GAZE-003.mp4" '));
      const direct = runCheck(dir);
      assert.notEqual(direct.status, 0);
      assert.match(direct.stderr, /Expected a seekable .*islet-gaze-conjecture-26-evidence/);
      const wrong = Buffer.alloc(20 * 1024 * 1024 + 17);
      const key = createHash('sha256').update(wrong).digest('hex').slice(0, 12);
      writeFileSync(join(folder, 'Islet-GAZE-003.mp4'), wrong);
      writeFileSync(page, html.replace(/islet-gaze-003-[a-f0-9]{12}/g, 'islet-gaze-003-' + key));
      const oversized = runCheck(dir);
      assert.notEqual(oversized.status, 0);
      assert.match(oversized.stderr, /Static asset .*Islet-GAZE-003[.]mp4 .*20 MiB static safety ceiling/);
      assert.doesNotMatch(oversized.stderr, /Expected a seekable/);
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

  it('fails when R2-backed CEG bytes are tampered even if release.json and meta.json declare matching hashes', () => {
    const dir = makeFixtureCopy();
    try {
      const cegPath = join(dir, 'connector', 'bundle', 'islet-1-draft', 'repo', 'files', 'data', 'extracted', 'context_evidence_graph_v1.json');
      const buf = Buffer.from(readFileSync(cegPath));
      // Flip 1 byte while preserving exact file length so only real SHA-256 hashing catches it.
      buf[buf.length - 2] = buf[buf.length - 2] === 0x20 ? 0x0a : 0x20;
      writeFileSync(cegPath, buf);
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /R2-backed CEG artifact SHA-256.*does not match/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when context_evidence_graph_v1.json accidentally leaks into static dist/downloads/', () => {
    const dir = makeFixtureCopy();
    try {
      writeWithDir(join(dir, 'dist', 'downloads', 'data', 'extracted', 'context_evidence_graph_v1.json'), '{}');
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /must not exist in dist\/.*served from R2/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when dist/openislet-starter-pack.md is not pinned to active published generation', () => {
    const dir = makeFixtureCopy();
    try {
      const metaPath = join(dir, 'src/data/published-sources.json');
      const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      meta.generation = 'gen-ffffffffffffffff';
      writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /not pinned to active published generation/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('fails when dist/contributions/index.html is missing', () => {
    const dir = makeFixtureCopy();
    try {
      rmSync(join(dir, 'dist', 'contributions', 'index.html'), { force: true });
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /not a finished build/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  for (const [file, content] of [
    ['problem/index.html', '<main>Missing heading</main>'],
    ['sitemap.xml', '<urlset><url><loc>https://openislet.org/</loc></url></urlset>'],
  ]) {
    it(`fails when ${file} omits The problem from the live site`, () => {
      const dir = makeFixtureCopy();
      try {
        writeWithDir(join(dir, 'dist', file), content);
        const res = runCheck(dir);
        assert.notEqual(res.status, 0);
        assert.match(res.stderr, /The problem is missing its page heading or sitemap entry/);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  it('fails when an intended public subpage is marked noindex', () => {
    const dir = makeFixtureCopy();
    try {
      writeWithDir(
        join(dir, 'dist', 'roadmap', 'index.html'),
        '<html><head><meta name="robots" content="noindex, nofollow"></head><body>Roadmap</body></html>',
      );
      const res = runCheck(dir);
      assert.notEqual(res.status, 0);
      assert.match(res.stderr, /roadmap\/index\.html is marked noindex/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
