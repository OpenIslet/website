import test from 'node:test';
import assert from 'node:assert/strict';
import { build, transform } from 'esbuild';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import {
  badgeForOutcome as cliBadgeForOutcome,
  profileBadgeForContributor as cliProfileBadgeForContributor,
  verifyLiveBadgeUrl,
} from '../scripts/format-iip-close-comment.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const sharpFileUrl = pathToFileURL(require.resolve('sharp')).href;
let importId = 0;

async function loadTs(relative, { env = {}, overrides = {} } = {}) {
  const result = await build({
    entryPoints: [join(root, relative)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    define: {
      'import.meta.env': JSON.stringify(env),
    },
    plugins: [
      {
        name: 'badge-test-overrides',
        setup(builder) {
          builder.onResolve({ filter: /^sharp$/ }, () => ({
            path: sharpFileUrl,
            external: true,
          }));
          builder.onResolve({ filter: /.*/ }, (args) =>
            Object.hasOwn(overrides, args.path) ? { path: args.path, namespace: 'test-input' } : undefined,
          );
          builder.onLoad({ filter: /.*/, namespace: 'test-input' }, (args) => ({
            contents: overrides[args.path],
            loader: 'ts',
          }));
        },
      },
    ],
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(`${result.outputFiles[0].text}\n// ${++importId}`).toString('base64')}`
  );
}

function makeItem(id, handle, outcome, extra = {}) {
  return {
    id,
    date: '2026-11-15',
    title: `Title ${id}`,
    summary: `Summary ${id}`,
    type: 'Improvement',
    status: outcome ? 'merged' : 'queued',
    contributor: {
      handle,
      kind: 'person',
      verified: { github: true, orcid: false },
    },
    models: ['Test model'],
    outcome,
    ...extra,
  };
}

test('badgeArt re-exports the 4-tier Orphic x Cut-out kit cleanly with zero placeholder art', async () => {
  const { TIERS, TIER_KEYS, BADGE_TIER_ORDER, badge, pill, card, lodFor } = await loadTs('src/data/badgeArt.ts');

  assert.deepEqual([...TIER_KEYS], ['contributor', 'signal', 'shield', 'catalyst']);
  assert.deepEqual([...BADGE_TIER_ORDER], ['contributor', 'signal', 'shield', 'catalyst']);
  assert.equal(TIERS.contributor.painted, 0);
  assert.equal(TIERS.signal.painted, 1);
  assert.equal(TIERS.shield.painted, 2);
  assert.equal(TIERS.catalyst.painted, 3);
  assert.equal(lodFor(44), 'lo');
  assert.equal(lodFor(96), 'lo');
  assert.equal(lodFor(97), 'hi');
  assert.equal(lodFor(512), 'hi');

  for (const tier of TIER_KEYS) {
    const autoSvg = badge({ tier, uid: `t-${tier}-` });
    assert.match(autoSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512"/);
    assert.match(autoSvg, /@media \(max-width:96px\)/);
    assert.ok(autoSvg.includes(`id="t-${tier}-g"`), `grain filter id prefixed for ${tier}`);

    const loSvg = badge({ tier, size: 44, lod: 'lo', uid: `lo-${tier}-` });
    assert.match(loSvg, /width="44" height="44"/);
    assert.doesNotMatch(loSvg, /<filter/);

    const pillSvg = pill({ tier, iip: 'IIP-0002', uid: `p-${tier}-` });
    assert.match(pillSvg, /height="28"/);
    assert.ok(pillSvg.includes(`id="p-${tier}-c"`));

    const cardSvg = card({
      tier,
      handle: '@sample',
      iip: 'IIP-0002',
      date: '2 Nov 2026',
      outcome: 'Added evidence',
      title: 'Test title',
      url: 'openislet.org',
      uid: `c-${tier}-`,
    });
    assert.match(cardSvg, /width="1200" height="630"/);
    assert.ok(cardSvg.includes(`id="c-${tier}-pg"`));
  }
});

test('badgeForOutcome enforces all 7 outcomes, 4 tiers, explicit overrides, key_change, and anti-gaming blocks', async () => {
  const { badgeForOutcome } = await loadTs('src/data/badges.ts');

  // Null / undefined never earn a badge
  assert.equal(badgeForOutcome(null), null);
  assert.equal(badgeForOutcome(undefined), null);

  // Non-credited outcomes NEVER earn a badge, even if key_change or badge are accidentally set
  for (const kind of ['later', 'not_taken_up', 'already_covered']) {
    assert.equal(badgeForOutcome({ kind, note: 'fixture' }), null, `${kind} default`);
    assert.equal(badgeForOutcome({ kind, note: 'fixture', key_change: true }), null, `${kind} + key_change`);
    for (const tier of ['contributor', 'signal', 'shield', 'catalyst']) {
      assert.equal(badgeForOutcome({ kind, note: 'fixture', badge: tier }), null, `${kind} + badge:${tier}`);
    }
  }

  // Credited defaults (conservative: no straw-man dead-end Shields, no typo-Catalysts)
  assert.equal(badgeForOutcome({ kind: 'evidence', note: 'fixture' }), 'signal');
  assert.equal(badgeForOutcome({ kind: 'open_question', note: 'fixture' }), 'signal');
  assert.equal(badgeForOutcome({ kind: 'dead_end', note: 'fixture' }), 'signal');
  assert.equal(badgeForOutcome({ kind: 'changed_blueprint', note: 'fixture' }), 'shield');

  // Explicit badge overrides across all 4 tiers on credited outcomes
  assert.equal(badgeForOutcome({ kind: 'evidence', note: 'fixture', badge: 'contributor' }), 'contributor');
  assert.equal(badgeForOutcome({ kind: 'dead_end', note: 'fixture', badge: 'shield' }), 'shield');
  assert.equal(badgeForOutcome({ kind: 'changed_blueprint', note: 'fixture', badge: 'signal' }), 'signal');
  assert.equal(badgeForOutcome({ kind: 'changed_blueprint', note: 'fixture', badge: 'catalyst' }), 'catalyst');
  assert.equal(badgeForOutcome({ kind: 'evidence', note: 'fixture', badge: 'shield' }), 'shield');

  // key_change === true ALWAYS awards catalyst on credited outcomes (even over an explicit lower badge)
  for (const kind of ['evidence', 'open_question', 'dead_end', 'changed_blueprint']) {
    assert.equal(badgeForOutcome({ kind, note: 'fixture', key_change: true }), 'catalyst', `${kind} + key_change`);
    assert.equal(
      badgeForOutcome({ kind, note: 'fixture', key_change: true, badge: 'signal' }),
      'catalyst',
      `${kind} + key_change beats explicit badge`,
    );
  }
});

test('profileBadgeForContributor enforces Option A (shared Contributor crest + Peak Impact ONLY, zero volume promotion)', async () => {
  const { profileBadgeForContributor } = await loadTs('src/data/badges.ts');

  // 0 credited items -> null (empty, uncredited, undecided, or founding-only)
  assert.equal(profileBadgeForContributor([]), null);
  assert.equal(
    profileBadgeForContributor([
      makeItem('IIP-0001', 'founder', { kind: 'changed_blueprint', note: 'founding' }, { founding: true }),
      makeItem('IIP-0013', 'founder', { kind: 'not_taken_up', note: 'no' }),
      makeItem('IIP-0014', 'founder', { kind: 'already_covered', note: 'dup' }),
      makeItem('IIP-0015', 'founder', { kind: 'later', note: 'later' }),
      makeItem('IIP-0016', 'founder', null),
    ]),
    null,
  );

  // Founding contributor with additional credited IIPs -> excluded (founders do not receive badges)
  assert.equal(
    profileBadgeForContributor([
      makeItem('IIP-0001', 'founder', null, { founding: true }),
      makeItem('IIP-0004', 'founder', { kind: 'changed_blueprint', note: 'fixture', key_change: true }),
    ]),
    null,
  );

  // Explicit contributor-only credited item -> hasContributorCrest: true, tier: 'contributor'
  assert.deepEqual(
    profileBadgeForContributor([
      makeItem('IIP-0901', 'member', { kind: 'evidence', note: 'fixture', badge: 'contributor' }),
    ]),
    {
      stage: 'stage-0',
      hasContributorCrest: true,
      tier: 'contributor',
      creditedCount: 1,
      counts: { contributor: 1, signal: 0, shield: 0, catalyst: 0 },
      handle: 'member',
    },
  );

  // 10 Signals remain tier: 'signal' with creditedCount: 10 + hasContributorCrest: true (never promoted by volume!)
  const tenSignals = Array.from({ length: 10 }, (_, i) =>
    makeItem(`IIP-100${i}`, 'steady-contributor', { kind: i % 2 === 0 ? 'evidence' : 'dead_end', note: 'fixture' }),
  );
  assert.deepEqual(profileBadgeForContributor(tenSignals), {
    stage: 'stage-0',
    hasContributorCrest: true,
    tier: 'signal',
    creditedCount: 10,
    counts: { contributor: 0, signal: 10, shield: 0, catalyst: 0 },
    handle: 'steady-contributor',
  });

  // 1 Shield + 5 Signals + 2 uncredited -> tier: 'shield', creditedCount: 6, hasContributorCrest: true
  const mixedShield = [
    makeItem('IIP-2001', 'builder', { kind: 'changed_blueprint', note: 'fixture' }),
    ...Array.from({ length: 5 }, (_, i) =>
      makeItem(`IIP-201${i}`, 'builder', { kind: 'open_question', note: 'fixture' }),
    ),
    makeItem('IIP-2090', 'builder', { kind: 'not_taken_up', note: 'ignored' }),
    makeItem('IIP-2091', 'builder', { kind: 'already_covered', note: 'ignored' }),
  ];
  assert.deepEqual(profileBadgeForContributor(mixedShield), {
    stage: 'stage-0',
    hasContributorCrest: true,
    tier: 'shield',
    creditedCount: 6,
    counts: { contributor: 0, signal: 5, shield: 1, catalyst: 0 },
    handle: 'builder',
  });

  // 1 Catalyst + 0 others -> tier: 'catalyst', creditedCount: 1, hasContributorCrest: true
  const singleCatalyst = [
    makeItem('IIP-3001', 'breakthrough', { kind: 'changed_blueprint', note: 'fixture', key_change: true }),
  ];
  assert.deepEqual(profileBadgeForContributor(singleCatalyst), {
    stage: 'stage-0',
    hasContributorCrest: true,
    tier: 'catalyst',
    creditedCount: 1,
    counts: { contributor: 0, signal: 0, shield: 0, catalyst: 1 },
    handle: 'breakthrough',
  });
});

test('badge URLs and GitHub README Markdown embeds match Option A spec', async () => {
  const {
    tierBadgeUrl,
    iipBadgeUrl,
    iipCardUrl,
    profileBadgeUrl,
    contributorProofUrl,
    readmeEmbedMarkdown,
    contributorCrestEmbedMarkdown,
  } = await loadTs('src/data/badges.ts');

  assert.equal(tierBadgeUrl('contributor'), 'https://openislet.org/badge/contributor.svg');
  assert.equal(tierBadgeUrl('catalyst'), 'https://openislet.org/badge/catalyst.svg');
  assert.equal(iipBadgeUrl('IIP-0002'), 'https://openislet.org/badge/iip-0002.svg');
  assert.equal(iipCardUrl('IIP-0002'), 'https://openislet.org/badge/card-iip-0002.png');
  assert.equal(profileBadgeUrl('MarissaFamularo'), 'https://openislet.org/badge/u/MarissaFamularo.svg');
  assert.equal(contributorProofUrl('MarissaFamularo'), 'https://openislet.org/contributions#MarissaFamularo');
  assert.equal(
    readmeEmbedMarkdown('MarissaFamularo', 'signal'),
    '[![OpenIslet Stage 0 · Signal](https://openislet.org/badge/u/MarissaFamularo.svg)](https://openislet.org/contributions#MarissaFamularo)',
  );
  assert.equal(
    readmeEmbedMarkdown('ljschumacher', 'shield'),
    '[![OpenIslet Stage 0 · Shield](https://openislet.org/badge/u/ljschumacher.svg)](https://openislet.org/contributions#ljschumacher)',
  );
  assert.equal(
    readmeEmbedMarkdown('a b/c', 'catalyst'),
    '[![OpenIslet Stage 0 · Catalyst](https://openislet.org/badge/u/a%20b%2Fc.svg)](https://openislet.org/contributions#a%20b%2Fc)',
  );
  assert.equal(
    contributorCrestEmbedMarkdown('MarissaFamularo'),
    '[![OpenIslet Stage 0 · Islet-1 Contributor](https://openislet.org/badge/contributor.svg)](https://openislet.org/contributions#MarissaFamularo)',
  );
});

test('SVG renderers escape XML special characters and preserve kit accessibility', async () => {
  const {
    escapeXml,
    renderTierBadgeSvg,
    renderIipBadgeSvg,
    renderProfileBadgeSvg,
    renderIipCardSvg,
  } = await loadTs('src/data/badges.ts');

  assert.equal(escapeXml(`<script>alert("x")&'y'</script>`), '&lt;script&gt;alert(&quot;x&quot;)&amp;&#39;y&#39;&lt;/script&gt;');

  const tierSvg = renderTierBadgeSvg('contributor');
  assert.match(tierSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512"/);
  assert.match(tierSvg, /<title>OpenIslet Stage 0 · Islet-1 Contributor<\/title>/);

  const iipSvg = renderIipBadgeSvg({ id: 'IIP-0002', tier: 'signal' });
  assert.match(iipSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(iipSvg, /height="28"/);
  assert.match(iipSvg, /role="img"/);
  assert.match(iipSvg, /<title>OpenIslet Stage 0 · Signal · IIP-0002<\/title>/);

  const profileSvg = renderProfileBadgeSvg({ tier: 'catalyst' });
  assert.match(profileSvg, /height="28"/);
  assert.match(profileSvg, /<title>OpenIslet Stage 0 · Catalyst<\/title>/);

  const xssHandle = `evil<script>"&'`;
  const cardSvg = renderIipCardSvg({
    id: 'IIP-0002',
    tier: 'shield',
    handle: xssHandle,
    date: '2026-11-02',
    outcomeLabel: 'Changed the blueprint',
    title: 'Checks <script> safety',
  });
  assert.doesNotMatch(cardSvg, /<script>/i);
  assert.match(cardSvg, /width="1200" height="630"/);
  assert.ok(cardSvg.includes('aria-label="@evil&lt;script&gt;&quot;&amp;&#39;: OpenIslet Stage 0 · Shield"') || cardSvg.includes('@evil&lt;script&gt;&quot;&amp;'));
});

test('static badge routes emit zero paths when PUBLIC_SHOW_BADGES is off and all expected SVG/PNG assets when on', async () => {
  const tierRouteOff = await loadTs('src/pages/badge/[tier].svg.ts', { env: {} });
  const iipRouteOff = await loadTs('src/pages/badge/iip-[id].svg.ts', { env: {} });
  const userRouteOff = await loadTs('src/pages/badge/u/[handle].svg.ts', { env: {} });
  const cardRouteOff = await loadTs('src/pages/badge/card-iip-[id].png.ts', { env: {} });
  assert.deepEqual(await tierRouteOff.getStaticPaths(), []);
  assert.deepEqual(await iipRouteOff.getStaticPaths(), []);
  assert.deepEqual(await userRouteOff.getStaticPaths(), []);
  assert.deepEqual(await cardRouteOff.getStaticPaths(), []);

  const tierRouteOn = await loadTs('src/pages/badge/[tier].svg.ts', { env: { PUBLIC_SHOW_BADGES: 'true' } });
  const iipRouteOn = await loadTs('src/pages/badge/iip-[id].svg.ts', { env: { PUBLIC_SHOW_BADGES: 'true' } });
  const userRouteOn = await loadTs('src/pages/badge/u/[handle].svg.ts', { env: { PUBLIC_SHOW_BADGES: 'true' } });
  const cardRouteOn = await loadTs('src/pages/badge/card-iip-[id].png.ts', { env: { PUBLIC_SHOW_BADGES: 'true' } });

  const tierPaths = await tierRouteOn.getStaticPaths();
  assert.deepEqual(
    tierPaths.map((p) => p.params.tier),
    ['contributor', 'signal', 'shield', 'catalyst'],
  );
  const contribRes = await tierRouteOn.GET({ props: tierPaths[0].props });
  assert.equal(contribRes.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.match(await contribRes.text(), /Islet-1 Contributor/);

  const iipPaths = await iipRouteOn.getStaticPaths();
  const userPaths = await userRouteOn.getStaticPaths();
  const cardPaths = await cardRouteOn.getStaticPaths();

  const iipIds = new Set(iipPaths.map((p) => p.params.id));
  assert.ok(iipIds.has('0002'), 'credited IIP-0002 should generate /badge/iip-0002.svg');
  assert.ok(iipIds.has('0003'), 'credited IIP-0003 should generate /badge/iip-0003.svg');
  assert.ok(!iipIds.has('0001'), 'founding IIP-0001 must not generate a badge');
  assert.ok(!iipIds.has('0004'), 'founder IIP-0004 must not generate a community badge');
  assert.ok(!iipIds.has('0013'), 'uncredited not_taken_up IIP-0013 must not generate a badge');
  assert.ok(!iipIds.has('0014'), 'uncredited already_covered IIP-0014 must not generate a badge');
  assert.ok(!iipIds.has('example-1'), 'example items stay excluded unless PUBLIC_SHOW_SAMPLE_LEADERBOARDS=true');

  assert.deepEqual(
    cardPaths.map((p) => p.params.id),
    iipPaths.map((p) => p.params.id),
    'card PNG paths match credited IIP SVG paths 1-to-1',
  );

  const handles = new Set(userPaths.map((p) => p.params.handle));
  assert.ok(handles.has('MarissaFamularo'));
  assert.ok(handles.has('ljschumacher'));
  assert.ok(handles.has('frafra013'));
  assert.ok(!handles.has('agent-kev'), 'founder handle must not generate a community profile badge');
  assert.ok(!handles.has('example-researcher'));

  // IIP pill SVG endpoint
  const iip0002 = iipPaths.find((p) => p.params.id === '0002');
  const iipRes = await iipRouteOn.GET({ props: iip0002.props });
  assert.equal(iipRes.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.match(await iipRes.text(), /OpenIslet Stage 0 · Signal · IIP-0002/);

  // Profile pill SVG endpoint
  const marissa = userPaths.find((p) => p.params.handle === 'MarissaFamularo');
  const userRes = await userRouteOn.GET({ props: marissa.props });
  assert.equal(userRes.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.match(await userRes.text(), /OpenIslet Stage 0 · Signal/);

  // Share card PNG endpoint emits valid 1200x630 PNG bytes
  const card0002 = cardPaths.find((p) => p.params.id === '0002');
  const cardRes = await cardRouteOn.GET({ props: card0002.props });
  assert.equal(cardRes.headers.get('Content-Type'), 'image/png');
  const pngBytes = Buffer.from(await cardRes.arrayBuffer());
  assert.deepEqual([...pngBytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(pngBytes.readUInt32BE(16), 1200);
  assert.equal(pngBytes.readUInt32BE(20), 630);
});

test('format-iip-close-comment.mjs matches badges.ts across every IIP and outputs Option A comments', async () => {
  const { badgeForOutcome, profileBadgeForContributor } = await loadTs('src/data/badges.ts');
  const all = JSON.parse(await readFile(join(root, 'src/data/contributions.json'), 'utf8'));

  // 100% parity between badges.ts and format-iip-close-comment.mjs on real ledger
  for (const rec of all) {
    assert.equal(cliBadgeForOutcome(rec.outcome), badgeForOutcome(rec.outcome), `tier parity on ${rec.id}`);
  }
  const byHandle = new Map();
  for (const rec of all) {
    const list = byHandle.get(rec.contributor.handle) ?? [];
    list.push(rec);
    byHandle.set(rec.contributor.handle, list);
  }
  for (const [handle, list] of byHandle) {
    assert.deepEqual(
      cliProfileBadgeForContributor(list),
      profileBadgeForContributor(list),
      `profile parity on @${handle}`,
    );
  }

  // Credited IIP-0002 (and case-insensitive iip-0002)
  const credited = spawnSync(
    process.execPath,
    [join(root, 'scripts/format-iip-close-comment.mjs'), 'iip-0002', '--skip-live-check'],
    { encoding: 'utf8' },
  );
  assert.equal(credited.status, 0, credited.stderr);
  assert.match(credited.stdout, /@MarissaFamularo/);
  assert.match(credited.stdout, /Added evidence/);
  assert.match(credited.stdout, /!\[OpenIslet Stage 0 · Signal — IIP-0002\]\(https:\/\/openislet\.org\/badge\/iip-0002\.svg\)/);
  assert.match(credited.stdout, /Islet-1 Contributor/);
  assert.match(credited.stdout, /Peak Impact profile badge/);
  assert.match(credited.stdout, /https:\/\/openislet\.org\/badge\/card-iip-0002\.png/);
  assert.match(
    credited.stdout,
    /\[!\[OpenIslet Stage 0 · Signal\]\(https:\/\/openislet\.org\/badge\/u\/MarissaFamularo\.svg\)\]\(https:\/\/openislet\.org\/contributions#MarissaFamularo\)/,
  );
  assert.match(
    credited.stdout,
    /\[!\[OpenIslet Stage 0 · Islet-1 Contributor\]\(https:\/\/openislet\.org\/badge\/contributor\.svg\)\]\(https:\/\/openislet\.org\/contributions#MarissaFamularo\)/,
  );
  assert.match(credited.stdout, /https:\/\/openislet\.org\/contributions#MarissaFamularo/);

  // Uncredited IIP-0013 (not_taken_up) -> clean closing comment with NO badge section
  const uncredited = spawnSync(
    process.execPath,
    [join(root, 'scripts/format-iip-close-comment.mjs'), 'IIP-0013', '--skip-live-check'],
    { encoding: 'utf8' },
  );
  assert.equal(uncredited.status, 0, uncredited.stderr);
  assert.match(uncredited.stdout, /@frafra013/);
  assert.match(uncredited.stdout, /Not taken up/);
  assert.doesNotMatch(uncredited.stdout, /\/badge\//);
  assert.doesNotMatch(uncredited.stdout, /Stage 0/);

  // Unknown IIP fails cleanly
  const unknown = spawnSync(
    process.execPath,
    [join(root, 'scripts/format-iip-close-comment.mjs'), 'IIP-9999', '--skip-live-check'],
    { encoding: 'utf8' },
  );
  assert.notEqual(unknown.status, 0);
  assert.match(unknown.stderr, /not found/i);
});

test('verifyLiveBadgeUrl checks HTTP 200, falls back to GET on 405, and fails cleanly on non-200', async () => {
  const methods = [];
  await verifyLiveBadgeUrl('https://openislet.org/badge/iip-0002.svg', async (_url, opts) => {
    methods.push(opts.method);
    return { status: 200 };
  });
  assert.deepEqual(methods, ['HEAD']);

  const fallbackMethods = [];
  await verifyLiveBadgeUrl('https://openislet.org/badge/iip-0002.svg', async (_url, opts) => {
    fallbackMethods.push(opts.method);
    return { status: opts.method === 'HEAD' ? 405 : 200 };
  });
  assert.deepEqual(fallbackMethods, ['HEAD', 'GET']);

  await assert.rejects(
    verifyLiveBadgeUrl('https://openislet.org/badge/iip-0002.svg', async () => ({ status: 404 })),
    /HTTP 404/,
  );
});

test('contributions.astro wires Option A badges and anchor #<handle> opens row while clearing hiding filters', async () => {
  const source = await readFile(join(root, 'src/pages/contributions.astro'), 'utf8');
  assert.match(source, /<details class="crow__details" id=\{c\.handle\}>/);
  assert.match(source, /Copy GitHub badge/);
  assert.match(source, /Copy Contributor crest/);
  assert.match(source, /\/badge\/card-/);
  assert.match(source, /badge\(\{ tier, size: 88, lod: 'hi', uid:/);
  assert.match(source, /badge\(\{ tier: profile\.tier, size: 68, lod: 'hi', uid:/);
  for (const tier of ['contributor', 'signal', 'shield', 'catalyst']) {
    assert.match(
      source,
      new RegExp(`badge\\(\\{ tier: '${tier}', size: 76, lod: 'hi', uid: 'criteria-${tier}-' \\}\\)`),
      `#badge-criteria card should render square 76x76 hi-detail artwork for ${tier}`,
    );
  }
  assert.match(source, /3 percentage points/);
  assert.match(source, /founders are excluded/);

  const script = source.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);

  const log = { opened: 0, scrolled: 0 };
  const item = { dataset: { outcome: 'evidence' }, hidden: false };
  const details = {
    id: 'MarissaFamularo',
    classList: { contains: (c) => c === 'crow__details' },
    setAttribute(name) {
      if (name === 'open') log.opened += 1;
    },
    scrollIntoView() {
      log.scrolled += 1;
    },
  };
  const row = {
    dataset: { name: 'MarissaFamularo', last: '2026-11-02', kind: 'person', outcomes: 'evidence', search: 'marissa' },
    hidden: false,
    querySelectorAll: () => [item],
  };
  details.closest = (sel) => (sel === '#rows > li' ? row : null);

  const control = (value) => ({ value, form: null, blur() {}, addEventListener() {} });
  const els = {
    q: control(''),
    kind: control('lab'),
    outcome: control('all'),
    sort: control('recent'),
    count: { textContent: '' },
    empty: { hidden: true },
    rows: { appendChild() {}, addEventListener() {} },
    MarissaFamularo: details,
  };
  const document = { querySelectorAll: () => [row], getElementById: (id) => els[id] };
  vm.runInNewContext((await transform(script, { loader: 'ts', format: 'iife' })).code, {
    document,
    window: { addEventListener() {} },
    location: { hash: '#MarissaFamularo' },
  });

  assert.equal(els.kind.value, 'all');
  assert.equal(row.hidden, false);
  assert.equal(log.opened, 1);
  assert.equal(log.scrolled, 1);
});
