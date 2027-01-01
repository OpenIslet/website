import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { candidates } from '../src/data/origins.ts';
import { privateReview } from '../scripts/private-review-files.mjs';

const root = resolve(import.meta.dirname, '..');
const script = join(root, 'scripts', 'check-live-build.mjs');

function writeWithDir(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content);
}

const registry = 'connector/src/discussion/papers.json';
const originsPage = 't1d-origins/index.html';
const boardPage = 't1d-origins/proposals/index.html';
const originsSource = 'src/data/origins.ts';
const suggestion = 'https://github.com/example/example/discussions/1#discussioncomment-2';
const revision = { date: '2026-01-01', label: 'Update', reason: 'Explanation', contributors: ['Author'], href: suggestion };
function setOrigins(dir, preview, revisions = []) {
  const candidate = {...candidates[0], proposer: 'Group', revisions};
  writeWithDir(join(dir, originsSource),
    'export {validateOrigins} from ' + JSON.stringify(new URL('../' + originsSource, import.meta.url).href) + ';\n' +
    'export const originsPreview = ' + preview + ';\nexport const candidates = ' + JSON.stringify([candidate]) + ';');
}
const liveApi = 'https://mcp.openislet.org';
function discussion(paper, origins = false) {
  const surface = origins ? ' data-surface="ORIGINS-001"' : '';
  return '<a href="#reader-discussion">Read comments</a>' +
    `<section id="reader-discussion" data-paper="${paper}"${surface} data-api="${liveApi}"></section>`;
}

function makeFixtureCopy({ open = true, synthetic = true } = {}) {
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
  // A local QA build is deliberately non-indexable and can use mock endpoints.
  // Only use a candidate production build as the positive test fixture.
  const localHome = join(localDist, 'index.html');
  const localReady =
    existsSync(localHome) && !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(localHome, 'utf8')) &&
    existsSync(localMeta) &&
    existsSync(localR2Ceg) &&
    !existsSync(legacyDistCeg) &&
    localPackText.includes(snapshot.generation) && localPackText.includes('## Open designs');

  if (!synthetic && localReady) {
    cpSync(join(root,'src/data/origins-dossier.ts'),join(dir,'src/data/origins-dossier.ts'));
    cpSync(join(root, originsSource), join(dir, originsSource));
    if (open) cpSync(join(root, registry), join(dir, registry));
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
    '<form id="submit-form" method="post" action="#submit-form" data-api="https://mcp.openislet.org" data-open="true"><fieldset id="submit-fields" class="fields" disabled>Submit</fieldset></form>',
  );
  const policy = "default-src 'self'; script-src 'self'; connect-src 'self' https://mcp.openislet.org; object-src 'none'";
  const headers = ['/*', '  Content-Security-Policy: ' + policy];
  for (const route of ['finish', 'orcid']) {
    writeWithDir(join(dir, 'dist', 'submit', route, 'index.html'),
      `<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="script-src 'self'"><div id="result" data-api="https://mcp.openislet.org"></div>`);
    for (const suffix of ['', '/', '/index.html']) {
      headers.push('/submit/' + route + suffix, '  ! Content-Security-Policy', '  ! Referrer-Policy',
        '  Content-Security-Policy: ' + policy, '  Referrer-Policy: no-referrer', '  Cache-Control: private, no-store');
    }
  }
  writeWithDir(join(dir, 'dist', '_headers'), headers.join('\n'));
  writeWithDir(join(dir, 'dist', 'index.html'), '<html><head><title>OpenIslet</title></head><body>Home</body></html>');
  writeWithDir(join(dir, 'dist', 'problem', 'index.html'), '<main><h1>The problem</h1></main>');
  writeWithDir(join(dir, 'dist', 'sitemap.xml'), '<urlset><url><loc>https://openislet.org/problem</loc></url>' +
    '<url><loc>https://openislet.org/t1d-origins</loc></url>' +
    (open ? '<url><loc>https://openislet.org/t1d-origins/proposals</loc></url>' : '') + '</urlset>');
  writeWithDir(join(dir, 'dist', 'start', 'index.html'), '<main>https://mcp.openislet.org/mcp About 10 words</main>');
  writeWithDir(join(dir, 'dist', 'contributions', 'index.html'), `<main><ul>${contribAnchors}</ul></main>`);
  writeWithDir(join(dir, 'dist', 'blueprint', 'index.html'), `<main>${creditLinks}</main>`);
  writeWithDir(
    join(dir, 'dist', 'openislet-starter-pack.md'),
    `one two three four five six seven ${gen} /files/${gen}/catalog.json /source`,
  );

  // The standalone fixture needs all three players when there is no local connector bundle.
  const papers = [];
  for (const [slug, filename, key] of [
    ['islet-gaze-conjecture-26', 'Islet-GAZE.mp4', 'islet-gaze'],
    ['islet-gaze-conjecture-26-follow-up', 'Islet-GAZE-002-narrated.mp4', 'islet-gaze-002'],
    ['islet-gaze-conjecture-26-evidence', 'Islet-GAZE-003.mp4', 'islet-gaze-003'],
  ]) {
    const film = Buffer.from(`test video for ${slug}`);
    const hash = createHash('sha256').update(film).digest('hex').slice(0, 12);
    const folder = join(dir, 'dist', 'research', slug);
    const id = 'OI-RES-00' + (papers.length + 1);
    papers.push({ id, slug, sections: [] });
    writeWithDir(join(folder, filename), film);
    writeWithDir(join(folder, 'index.html'),
      `<video controls><source src="/media/${key}-${hash}.mp4"><source src="/research/${slug}/${filename}"></video>` +
      (open ? discussion(id) : ''));
  }
  if (open) writeWithDir(join(dir, registry), JSON.stringify(papers));
  writeWithDir(join(dir,'dist','contact','index.html'),open?
    '<section id="discussion-privacy">Public proposals. Anyone can read them immediately.</section>':'<main>Contact</main>');
  setOrigins(dir, false);
  const proposal = '<button data-propose>Propose</button>' +
    `<dialog id="op-dialog" data-api="${liveApi}">Public on GitHub</dialog>`;
  writeWithDir(join(dir, 'dist', originsPage), '<h1>Origins</h1><span data-origin-proposer>Group</span>' + (open
    ? discussion('OI-RES-003', true) + '<a href="/t1d-origins/proposals">Proposals</a>' + proposal
    : ''));
  if (open) writeWithDir(join(dir, 'dist', boardPage), discussion('OCP-BOARD') + proposal);
  writeWithDir(join(dir, 'dist', 'research/origins-000/index.html'),
    '<a href="mailto:hello@openislet.org?subject=ORIGINS-000%20v0.6">Contact</a>');
  for (const route of ['research/origins-001', 'research/origins-001/v2']) {
    writeWithDir(join(dir, 'dist', route, 'index.html'), '<h1>ORIGINS-001</h1>' +
      (open ? discussion('OI-RES-003', true) : ''));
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

function runCheck(cwd, mode = 'true', arg = 'dist') {
  const env = { ...process.env, PUBLIC_DISCUSSION_OPEN: mode };
  if (mode === null) delete env.PUBLIC_DISCUSSION_OPEN;
  try {
    const stdout = execFileSync(process.execPath, [script, arg], { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    return { status: err.status ?? 1, stdout: String(err.stdout ?? ''), stderr: String(err.stderr ?? '') };
  }
}

describe('discussion release contract', () => {
  function fixture(t, open = true) {
    const dir = makeFixtureCopy({ open });
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
  }

  it('requires an explicit true or false before Astro or release validation runs', t => {
    const dir = fixture(t);
    const build = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts['build:live'];
    assert.match(build, /^node scripts\/check-live-build.mjs --require-discussion-mode && .*astro build$/);
    for (const arg of ['--require-discussion-mode', 'dist']) {
      for (const mode of [null, '', 'FALSE', '1', 'enabled']) {
        const check = runCheck(dir, mode, arg);
        assert.notEqual(check.status, 0);
        assert.match(check.stderr, /PUBLIC_DISCUSSION_OPEN explicitly/);
      }
    }
    for (const mode of ['true', 'false']) assert.equal(runCheck(dir, mode, '--require-discussion-mode').status, 0);
  });

  it('allows unrelated closed releases only with the preview and unpublished links omitted', t => {
    const dir = fixture(t, false);
    setOrigins(dir, true);
    assert.match(runCheck(dir, 'true', '--require-discussion-mode').stderr, /must launch together/);
    assert.match(runCheck(dir, 'true').stderr, /must launch together/);
    const closed = () => runCheck(dir, 'false');
    assert.match(closed().stderr, /must omit the T1D Origins route/);
    rmSync(join(dir, 'dist/t1d-origins'), { recursive: true });
    assert.match(closed().stderr, /Origins sitemap/);
    writeWithDir(join(dir, 'dist/sitemap.xml'), '<url><loc>https://openislet.org/problem</loc></url>');
    assert.match(closed().stdout, /discussion closed/);
    writeWithDir(join(dir, 'dist/contact/index.html'), '<div data-privacy-draft></div>');
    assert.match(closed().stderr, /draft privacy notice/);
    writeWithDir(join(dir, 'dist/contact/index.html'), '<a href="/t1d-origins">Read</a>');
    assert.match(closed().stderr, /links to the hidden Origins preview/);
  });

  it('excludes private artifacts in source exports and blocks them in static outputs', t => {
    const dir = fixture(t, false);
    for (const path of ['review/notes.txt', 'nested/REVIEW/screens/image.png', 'Claude-review-findings/REVIEW.md',
      'changes.patch', 'out/independent-review.zip', 'dist-github/index.html', 'sub\\dist-staging\\index.html']) {
      assert.equal(privateReview(path), true, path);
    }
    for (const path of ['src/pages/research/index.astro', 'tests/discussion-preview.test.mjs', 'connector/src/review.ts']) {
      assert.equal(privateReview(path), false, path);
    }
    writeWithDir(join(dir, 'dist', 'private', 'review', 'notes.txt'), 'synthetic');
    assert.match(runCheck(dir, 'false').stderr, /Private review artifact/);
  });

  it('validates the proposer and every revision against the displayed credits', t => {
    const dir = fixture(t);
    const file = join(dir, 'dist', originsPage);
    const good = readFileSync(file, 'utf8') + '<li data-origin-revision><time datetime="2026-01-01">2026-01-01</time>' +
      '<h4>Update</h4><p data-revision-reason>Explanation</p><span data-revision-credit>Author</span>' +
      '<a data-revision-source href="' + suggestion + '">Source</a></li>';
    setOrigins(dir, false, [revision]);
    writeWithDir(file, good);
    assert.match(runCheck(dir).stdout, /Live build: OK/);
    for (const omitted of ['Group', 'Update', 'Explanation', 'Author', suggestion]) {
      writeWithDir(file, good.replace(omitted, ''));
      assert.match(runCheck(dir).stderr, /proposer credit|revision history/);
    }
    writeWithDir(file, good);
    for (const key of ['reason', 'contributors', 'href']) {
      setOrigins(dir, false, [{...revision, [key]: undefined}]);
      assert.match(runCheck(dir).stderr, /ORIGINS-001 revision 1 needs/);
    }
  });

  it('isolates the staging command, page targets, sitemap, crawler rules and Worker CSP', t => {
    const dir = fixture(t);
    const cmd = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts['build:discussion-staging'];
    const api = 'https://mcp-staging.openislet.org';
    assert.ok(cmd.includes('PUBLIC_QUEUE_API=' + api + ' '));
    assert.ok(cmd.includes('PUBLIC_MCP_ENDPOINT=' + api + '/mcp '));
    assert.ok(cmd.includes('--outDir dist-staging && node scripts/check-live-build.mjs --discussion-staging'));
    setOrigins(dir, true);
    const stage = join(dir, 'dist-staging');
    cpSync(join(dir, 'dist'), stage, { recursive: true });
    for (const path of readdirSync(stage, { recursive:true })) {
      if (!/index\.html$|sitemap\.xml$|_headers$/.test(path)) continue;
      const file = join(stage, path);
      writeFileSync(file, readFileSync(file,'utf8').replaceAll(liveApi, api)
        .replaceAll('https://openislet.org/', 'https://staging.openislet.org/'));
    }
    writeWithDir(join(stage, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
    writeWithDir(join(stage, 'index.html'), '<meta name="robots" content="noindex">');
    writeWithDir(join(stage, 'security-headers.json'), JSON.stringify({
      'Content-Security-Policy': "default-src 'self'; connect-src 'self' " + api + ';',
    }));
    const check = () => runCheck(dir, null, '--discussion-staging');
    assert.match(check().stdout, /Private staging controls: OK/);
    cpSync(join(dir,'dist',originsPage), join(stage, originsPage));
    assert.match(check().stderr, /exact staging data-api/);
    writeWithDir(join(stage, 'security-headers.json'), '{}');
    assert.match(check().stderr, /Incorrect staging Worker/);
  });

  it('blocks an open build with a draft or missing discussion privacy notice', t => {
    const dir=fixture(t);
    const file=join(dir,'dist','contact','index.html');
    for (const html of ['<main>Contact</main>','<li id="discussion-privacy" data-privacy-draft>Draft</li>']) {
      writeWithDir(file,html);
      assert.match(runCheck(dir).stderr,/approved discussion privacy notice/);
    }
    writeWithDir(file,'<section id="discussion-privacy">Private proposals. Only you and the moderator can see them.</section>');
    assert.match(runCheck(dir).stderr,/immediately public/);
  });

  it('accepts an explicitly closed site and identifies every missing open surface', t => {
    const dir = fixture(t, false);
    assert.match(runCheck(dir, 'false').stdout, /discussion closed/);
    const open = fixture(t);
    cpSync(join(open, registry), join(dir, registry));
    const result = runCheck(dir);
    for (const { slug } of JSON.parse(readFileSync(join(dir, registry), 'utf8'))) {
      assert.ok(result.stderr.includes('research/' + slug + '/index.html needs reader comments'));
    }
    assert.match(result.stderr, /t1d-origins\/index.html needs reader comments/);
    assert.match(result.stderr, /must show candidate proposal controls/);
    assert.match(runCheck(open, 'false').stderr, /unexpected discussion or proposal controls/);
    writeWithDir(join(dir, 'dist', originsPage), '<button data-propose>Propose</button>');
    assert.match(runCheck(dir, 'false').stderr, /unexpected discussion or proposal controls/);
  });

  it('requires the theory contact and rejects a borrowed discussion, control or registry entry', t => {
    const dir = fixture(t);
    const path = join(dir, 'dist', 'research/origins-000/index.html');
    const html = readFileSync(path, 'utf8');
    writeFileSync(path, html.replace('ORIGINS-000', 'ORIGINS-001'));
    assert.match(runCheck(dir).stderr, /needs the ORIGINS-000 correspondence link/);
    for (const extra of [discussion('OI-RES-003', true), '<button data-propose>Propose</button>',
      '<a href="/research/origins-001#reader-discussion">Comment</a>']) {
      writeFileSync(path, html + extra);
      assert.match(runCheck(dir).stderr, /must keep correspondence separate/);
    }
    writeFileSync(path, html);
    const file = join(dir, registry);
    const papers = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify([...papers, {id:'OI-RES-004', slug:'origins-000', sections:[]}]));
    assert.match(runCheck(dir).stderr, /invalid discussion registry/);
    writeFileSync(file, JSON.stringify(papers));
    rmSync(path);
    assert.match(runCheck(dir).stderr, /Missing required page research\/origins-000/);
  });

  it('keeps the synthesis and its fixed edition on the existing candidate discussion', t => {
    const dir = fixture(t);
    for (const route of ['research/origins-001', 'research/origins-001/v2']) {
      const path = join(dir, 'dist', route, 'index.html');
      const original = readFileSync(path, 'utf8');
      for (const invalid of [discussion('OI-RES-003'), discussion('OI-RES-002', true)]) {
        writeFileSync(path, invalid);
        assert.ok(runCheck(dir).stderr.includes(route + '/index.html needs reader comments'));
      }
      writeFileSync(path, original);
    }
    assert.equal(runCheck(dir).status,0);
  });

  it('checks every generated paper against its connector mapping in both directions', t => {
    const dir = fixture(t);
    const file = join(dir, registry);
    const rows = JSON.parse(readFileSync(file, 'utf8'));
    const extra = { id: 'OI-RES-004', slug: 'new-paper', sections: [] };
    writeFileSync(file, JSON.stringify([...rows, extra]));
    assert.match(runCheck(dir).stderr, /Missing required page research\/new-paper/);
    const page = join(dir, 'dist', 'research', extra.slug, 'index.html');
    writeWithDir(page, discussion('OI-RES-001'));
    assert.match(runCheck(dir).stderr, /new-paper\/index.html needs reader comments/);
    writeWithDir(page, discussion(extra.id));
    assert.match(runCheck(dir).stdout, /discussion open/);
    writeFileSync(file, JSON.stringify(rows));
    assert.match(runCheck(dir).stderr, /new-paper\/index.html has no matching/);
    writeFileSync(file, JSON.stringify([...rows, rows[0]]));
    assert.match(runCheck(dir).stderr, /invalid discussion registry/);
    rmSync(file);
    assert.match(runCheck(dir).stderr, /invalid discussion registry/);
  });

  it('rejects a preview, missing Origins page, wrong surface, absent entry points and duplicate controls', t => {
    const dir = fixture(t);
    const file = join(dir, 'dist', originsPage);
    const good = readFileSync(file, 'utf8');
    assert.match(runCheck(dir).stdout, /discussion open/);
    for (const [bad, expected] of [
      [good + '<span class="og-draft">Preview</span>', /Origins preview/],
      [good.replace('ORIGINS-001', 'ORIGINS-002'), /needs reader comments/],
      [good.replace('OI-RES-003', 'OI-RES-002'), /needs reader comments/],
      [good.replace('#reader-discussion', '#missing'), /needs reader comments/],
      [good.replace('href="/t1d-origins/proposals"', 'href="#"'), /link to the public proposal board/],
      [good.replace('data-propose', 'data-missing'), /candidate proposal controls/],
      [good.replaceAll(/<dialog.*?<\/dialog>/g, ''), /candidate proposal controls/],
      [good + '<div id="reader-discussion"></div>', /needs reader comments/],
      ['<!--' + good + '-->', /needs reader comments/],
      ['<script>' + good + '</script>', /needs reader comments/],
    ]) {
      writeFileSync(file, bad);
      assert.match(runCheck(dir).stderr, expected);
    }
    rmSync(file);
    assert.match(runCheck(dir).stderr, /Missing required page t1d-origins/);
  });

  it('checks the proposal board independently from the research registry and rejects the old intake', t => {
    const dir = fixture(t);
    const file = join(dir, 'dist', boardPage);
    const good = readFileSync(file, 'utf8');
    assert.ok(!readFileSync(join(dir, registry), 'utf8').includes('OCP-BOARD'));
    for (const [bad, expected] of [
      [good.replace('OCP-BOARD', 'OI-RES-003'), /needs reader comments/],
      [good.replace('data-paper=', 'data-surface="ORIGINS-001" data-paper='), /needs reader comments/],
      [good.replace(liveApi, 'https://example.org'), /exact production data-api/],
      [good.replace('data-propose', 'data-missing'), /candidate proposal controls/],
      [good.replace('Public on GitHub', 'Private, sent to the maintainer'), /public GitHub proposal composer/],
      [good.replace('Public on GitHub', 'Public on GitHub. Review is private.'), /public GitHub proposal composer/],
      [good.replace('</dialog>', '<form action="/propose"></form></dialog>'), /public GitHub proposal composer/],
    ]) {
      writeFileSync(file, bad);
      assert.match(runCheck(dir).stderr, expected);
    }
    rmSync(file);
    assert.ok(runCheck(dir).stderr.includes('Missing required page ' + boardPage));
    const closed = fixture(t, false);
    writeWithDir(join(closed, 'dist', boardPage), '<p>Stale page</p>');
    assert.match(runCheck(closed, 'false').stderr, /omit the proposal board/);
    writeWithDir(join(closed, 'dist', 'contact/index.html'), '<a href="/t1d-origins/proposals">Proposals</a>');
    assert.match(runCheck(closed, 'false').stderr, /links to the closed proposal board/);
    assert.match(runCheck(closed, 'true').stderr, /proposal board sitemap entry/);
  });

  it('requires exactly one production API on each of the two Origins controls', t => {
    const dir = fixture(t);
    const file = join(dir, 'dist', originsPage);
    const good = readFileSync(file, 'utf8');
    const attribute = 'data-api="' + liveApi + '"';
    for (const bad of [
      good.replace(liveApi, 'https://example.org'),
      good.replace('id="op-dialog" ' + attribute, 'id="op-dialog" data-api="http://localhost"'),
      good.replace(attribute, ''),
      good.replace(attribute, attribute + ' ' + attribute),
      good.replace(attribute, '') + '<aside ' + attribute + '></aside>',
    ]) {
      writeFileSync(file, bad);
      assert.match(runCheck(dir).stderr, /t1d-origins\/index.html must use the exact production data-api/);
    }
  });
});

describe('check-live-build.mjs R2-backed CEG byte-hash, static cap, and release pinning checks', () => {
  it('passes on a clean synced live build', () => {
    const open = process.env.PUBLIC_DISCUSSION_OPEN !== 'false';
    const dir = makeFixtureCopy({ open, synthetic: process.env.CI_REQUIRE_DIST !== '1' });
    try {
      const res = runCheck(dir, String(open));
      assert.equal(res.status, 0, `expected exit 0, got stderr:\n${res.stderr}`);
      assert.match(res.stdout, /Live build: OK/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects a non-production target on a callback, submission form or research discussion', () => {
    const dir = makeFixtureCopy();
    try {
      for (const [path, badApi] of [
        ['submit/index.html', 'http://127.0.0.1:4392'],
        ['submit/finish/index.html', 'https://mcp.openislet.org.invalid'],
        ['submit/orcid/index.html', 'https://mcp-staging.openislet.org'],
      ]) {
        const file = join(dir, 'dist', path);
        const good = readFileSync(file, 'utf8');
        writeFileSync(file, good.replace('data-api="https://mcp.openislet.org"', 'data-api="' + badApi + '"'));
        assert.ok(runCheck(dir).stderr.includes(path + ' must use the exact production data-api'));
        writeFileSync(file, good);
      }
      const extra = join(dir, 'dist', 'research', 'fixture', 'index.html');
      const papers = JSON.parse(readFileSync(join(dir, registry), 'utf8'));
      papers.push({ id: 'OI-RES-999', slug: 'fixture', sections: [] });
      writeFileSync(join(dir, registry), JSON.stringify(papers));
      writeWithDir(extra, discussion('OI-RES-999'));
      assert.equal(runCheck(dir).status, 0);
      for (const value of ['', 'data-api="http://127.0.0.1:4392"', 'data-api="https://mcp.openislet.org/other"']) {
        writeFileSync(extra, discussion('OI-RES-999').replace('data-api="' + liveApi + '"', value));
        assert.match(runCheck(dir).stderr, /research\/fixture\/index.html must use the exact production data-api/);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects missing callback controls and additional CSP destinations', () => {
    const dir = makeFixtureCopy();
    try {
      const file = join(dir, 'dist', '_headers');
      const headers = readFileSync(file, 'utf8');
      writeFileSync(file, headers.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:4392"));
      assert.match(runCheck(dir).stderr, /production connector and self in connect-src/);
      writeFileSync(file, headers.replace('Cache-Control: private, no-store', 'Cache-Control: public'));
      assert.match(runCheck(dir).stderr, /Missing callback privacy headers/);
      writeFileSync(file, headers);
      const page = join(dir, 'dist', 'submit', 'orcid', 'index.html');
      writeFileSync(page, '<link rel="preload">' + readFileSync(page, 'utf8'));
      assert.match(runCheck(dir).stderr, /Missing callback privacy controls/);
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
