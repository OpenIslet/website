// Website UI/UX & plain-English anti-bloat guardrail.
// Public cards on /blueprint must stay short, balanced and readable for non-specialist human visitors.
// Technical audit details (exact 4-decimal sweeps, p_hold/p5b grids, Booking A, Delta K, receipt chains,
// raw SHA-256 digests and script paths) belong strictly in downloads, the collapsible spec, and the MCP connector.
// See docs/NOTE-FOR-ALL-AGENTS-WEBSITE-UI-UX-GATE.md.
import test from 'node:test';
import { openTrackArmOdds, openTrackDesigns, openTrackDesignDetails, openTrackHurdles } from '../src/data/openTrack.ts';
import { gates } from '../src/data/gates.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const readJson = (rel) => JSON.parse(read(rel));

const BANNED_PUBLIC_JARGON = [
  /\bOpen80\b/i,
  /\bWS7\b/i,
  /\bBooking A\b/i,
  /\bMega-Wave\b/i,
  /\bDelta K\b|ΔK\s*=/i,
  /\bp_hold\b/i,
  /\bp5b\s*=/i,
  /\bphi_inc\b/i,
  /\bAUDIT-REF\b/,
  /\bAstra §2\.7\b/i,
  /\bMW-C5[ab]?\b/i,
  /\bISLET1_DESIGN_/i,
  /\bT2C-3\b|\bnoFTO13\b/i,
  /\bB-0a\b/i,
  /\bHunks 1/i,
  /\bZero-LIMS-Touch\b/i,
  /\bOFFGRID_GUARD_\d/i,
  /\bBonferroni\b/i,
  /\buncalibrated cond\./i,
  /\bh_weq\b/i,
  /\b(?:2,304|3,072|768)-state\b/i,
  /\bscripts\/verify_[a-z0-9_]+\.py\b/i,
  /\bCheck D-[12]\b/i,
  /\bred-team\b/i,
];

function stripTagsAndExprs(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{[^}]+\}/g, 'XX.XX')
    .replace(/\s+/g, ' ')
    .trim();
}

function assertPlainEnglish(label, text, maxLen) {
  assert.ok(
    text.length <= maxLen,
    `${label} is too long (${text.length} chars > ${maxLen} max) — trim to plain English and move technical detail to downloads/spec`,
  );
  for (const re of BANNED_PUBLIC_JARGON) {
    assert.ok(
      !re.test(text),
      `${label} contains internal audit jargon matching ${re} — rewrite in plain English (see docs/NOTE-FOR-ALL-AGENTS-WEBSITE-UI-UX-GATE.md)`,
    );
  }
}

test('Blueprint #odds stays crisp, plain English, and keeps a clean 2x2 notes grid (no orphan 5th wall)', () => {
  const src = read('src/components/Odds.astro');
  const markup = src.slice(0, src.indexOf('<style>'));

  const subMatch = /<p class="odds__herosub">([\s\S]*?)<\/p>/.exec(markup);
  assert.ok(subMatch, 'expected .odds__herosub in Odds.astro');
  assertPlainEnglish('Odds.astro hero subtitle', stripTagsAndExprs(subMatch[1]), 190);

  const titleMatch = /<div class="odds__herotitle">[\s\S]*?<p class="res__k">([\s\S]*?)<\/p>/.exec(markup);
  assert.ok(titleMatch, 'expected .odds__herotitle .res__k in Odds.astro');
  assertPlainEnglish('Odds.astro hero title', stripTagsAndExprs(titleMatch[1]), 80);

  const statsMatch = /<dl class="odds__stats">([\s\S]*?)<\/dl>/.exec(markup);
  assert.ok(statsMatch, 'expected .odds__stats in Odds.astro');
  const tileSpans = [...statsMatch[1].matchAll(/<dd[^>]*>[\s\S]*?<span>([\s\S]*?)<\/span>/g)];
  assert.equal(tileSpans.length, 4, 'Odds.astro hero stat grid must have exactly 4 tiles');
  tileSpans.forEach((m, i) => {
    assertPlainEnglish(`Odds.astro stat tile #${i + 1}`, stripTagsAndExprs(m[1]), 95);
  });

  const notesMatch = /<div class="notes">([\s\S]*?)<\/div>/.exec(markup);
  assert.ok(notesMatch, 'expected .notes 2x2 grid in Odds.astro');
  const paragraphs = [...notesMatch[1].matchAll(/<p>([\s\S]*?)<\/p>/g)];
  assert.equal(
    paragraphs.length,
    4,
    `Odds.astro .notes must have strictly 4 short paragraphs (2x2 grid), found ${paragraphs.length}`,
  );
  paragraphs.forEach((m, i) => {
    assertPlainEnglish(`Odds.astro .notes paragraph #${i + 1}`, stripTagsAndExprs(m[1]), 470);
  });
});

test('Hurdle 1-4 cards in success-probability.json stay balanced and free of internal audit jargon', () => {
  const data = readJson('src/data/success-probability.json');
  for (const gate of data.gates) {
    assertPlainEnglish(`success-probability.json gate "${gate.id}"`, gate.plain, 520);
  }
});

test('Blueprint "The environment around the cells" cards stay balanced and plain English', () => {
  const bp = read('src/data/blueprint.ts');
  const nicheMatch = /export const niche = \[([\s\S]*?)\];/.exec(bp);
  assert.ok(nicheMatch, 'expected niche array in src/data/blueprint.ts');
  const rows = [...nicheMatch[1].matchAll(/\{\s*k:\s*'([^']+)',\s*v:\s*'([^']+)'\s*\}/g)];
  assert.equal(rows.length, 6, 'expected 6 environment cards in blueprint.ts niche');
  for (const [, k, v] of rows) {
    assertPlainEnglish(`blueprint.ts niche "${k}"`, v, 490);
  }
});

test('New changelog entries (from 2026-12-06 onward) stay short and plain English', () => {
  const entries = readJson('src/data/changelog.json');
  for (const e of entries) {
    if (e.date >= '2026-12-06') {
      assertPlainEnglish(`changelog ${e.contribution || e.title} title`, e.title, 115);
      assertPlainEnglish(`changelog ${e.contribution || e.title} summary`, e.summary, 420);
      for (const [i, ch] of (e.changes || []).entries()) {
        assertPlainEnglish(`changelog ${e.contribution || e.title} change #${i + 1}`, ch.text, 290);
      }
    }
  }
});

test('New contributions entries (from 2026-12-06 onward) stay short and plain English for Home and /contributions', () => {
  const recs = readJson('src/data/contributions.json');
  for (const r of recs) {
    if (r.date >= '2026-12-06') {
      assertPlainEnglish(`contributions ${r.id} title`, r.title, 115);
      assertPlainEnglish(`contributions ${r.id} summary`, r.summary, 360);
      if (r.outcome?.note) {
        assertPlainEnglish(`contributions ${r.id} outcome.note`, r.outcome.note, 340);
      }
    }
  }
});

test('Patent-Free Track (src/data/openTrack.ts & OpenTrack.astro) stays plain English, anti-bloat, and has no hardcoded percentages', () => {
  const ts = read('src/data/openTrack.ts');
  for (const re of BANNED_PUBLIC_JARGON) {
    assert.ok(!re.test(ts), `src/data/openTrack.ts contains banned internal audit jargon matching ${re}`);
  }
  const astro = read('src/components/OpenTrack.astro');
  const markup = astro.slice(0, astro.indexOf('<style>'));
  assert.ok(!/\b\d{2}(?:\.\d{2})?\s*%/.test(markup), 'OpenTrack.astro must pull percentages from successProbability.ts instead of typing them inline');
  assert.ok(!/\bpre-G48-08\b|\bc1_psc\b|\bClass[- ]0\b/i.test(markup), 'OpenTrack.astro must not leak internal audit tags (pre-G48-08, c1_psc, Class 0)');

  const heroTitleMatch = /<div class="ot-herotitle">[\s\S]*?<p class="ot-k">([\s\S]*?)<\/p>/.exec(markup);
  assert.ok(heroTitleMatch, 'expected .ot-herotitle .ot-k in OpenTrack.astro');
  assertPlainEnglish('OpenTrack.astro hero title', stripTagsAndExprs(heroTitleMatch[1]), 80);

  const heroSubMatch = /<p class="ot-herosub">([\s\S]*?)<\/p>/.exec(markup);
  assert.ok(heroSubMatch, 'expected .ot-herosub in OpenTrack.astro');
  assertPlainEnglish('OpenTrack.astro hero subtitle', stripTagsAndExprs(heroSubMatch[1]), 185);

  const statsMatch = /<dl class="ot-stats">([\s\S]*?)<\/dl>/.exec(markup);
  assert.ok(statsMatch, 'expected .ot-stats in OpenTrack.astro');
  const tileSpans = [...statsMatch[1].matchAll(/<dd[^>]*>[\s\S]*?<span>([\s\S]*?)<\/span>/g)];
  assert.equal(tileSpans.length, 4, 'OpenTrack.astro hero stat grid must have exactly 4 tiles');
  tileSpans.forEach((m, i) => {
    assertPlainEnglish(`OpenTrack.astro stat tile #${i + 1}`, stripTagsAndExprs(m[1]), 95);
  });

  const notesMatch = /<div class="ot-notes">([\s\S]*?)<\/div>/.exec(markup);
  assert.ok(notesMatch, 'expected .ot-notes in OpenTrack.astro');
  const otParagraphs = [...notesMatch[1].matchAll(/<p>([\s\S]*?)<\/p>/g)];
  assert.equal(otParagraphs.length, 4, `OpenTrack.astro .ot-notes must have strictly 4 balanced paragraphs, found ${otParagraphs.length}`);
  otParagraphs.forEach((m, i) => {
    assertPlainEnglish(`OpenTrack.astro .ot-notes paragraph #${i + 1}`, stripTagsAndExprs(m[1]), 450);
  });

  const hurdlesMatch = /export const openTrackHurdles:[\s\S]*?\n\];/.exec(ts);
  assert.ok(hurdlesMatch, 'expected openTrackHurdles array in src/data/openTrack.ts');
  const hurdlePlains = [...hurdlesMatch[0].matchAll(/plain:\s*'([^']+)'/g)];
  assert.equal(hurdlePlains.length, 4, 'openTrackHurdles must contain strictly 4 hurdle cards');
  hurdlePlains.forEach((m, i) => {
    assertPlainEnglish(`openTrack.ts hurdle #${i + 1}`, m[1], 380);
  });

  const nicheMatch = /export const openTrackNiche = \[([\s\S]*?)\];/.exec(ts);
  assert.ok(nicheMatch, 'expected openTrackNiche array in src/data/openTrack.ts');
  const nicheRows = [...nicheMatch[1].matchAll(/\{\s*k:\s*'([^']+)',\s*v:\s*'([^']+)'\s*\}/g)];
  assert.equal(nicheRows.length, 6, 'expected 6 environment cards in openTrackNiche');
  for (const [, k, v] of nicheRows) {
    assertPlainEnglish(`openTrack.ts niche "${k}"`, v, 250);
  }

  const swapsMatch = /export const openTrackSwaps:[\s\S]*?\n\];/.exec(ts);
  assert.ok(swapsMatch, 'expected openTrackSwaps array in src/data/openTrack.ts');
  const swapChoices = [...swapsMatch[0].matchAll(/openChoice:\s*'([^']+)'/g)];
  assert.equal(swapChoices.length, 6, 'expected 6 swap rows in openTrackSwaps');
  swapChoices.forEach((m, i) => {
    assertPlainEnglish(`openTrack.ts swap #${i + 1}`, m[1], 200);
  });
});

test('Blueprint Reference staged cards, download titles, technical sources, and badge kit stay free of banned public jargon', () => {
  const bp = read('src/data/blueprint.ts');
  const yBlock = bp.slice(bp.indexOf('const designYStaged'), bp.indexOf('const designZStaged'));
  for (const re of [/\bMega-Wave\b/i, /\bWave-6\b/i, /\bISLET1_DESIGN_/i, /\bOpen80\b/i]) {
    assert.ok(!re.test(yBlock), `src/data/blueprint.ts Design Y/D staged cards leak ${re}`);
  }
  const assets = readJson('src/data/assets.json');
  const assetJargon = BANNED_PUBLIC_JARGON.filter((re) => !String(re).includes('verify_'));
  const walkAssets = (node) => {
    if (Array.isArray(node)) return node.forEach(walkAssets);
    if (node && typeof node === 'object') {
      for (const k of ['title', 'what', 'label', 'summary']) {
        if (typeof node[k] === 'string') {
          for (const re of assetJargon) {
            assert.ok(!re.test(node[k]), `assets.json ${k} leaks ${re}: ${node[k]}`);
          }
        }
      }
      Object.values(node).forEach(walkAssets);
    }
  };
  walkAssets(assets);
  const techSources = readJson('src/data/technical-sources.json');
  for (const row of techSources) {
    for (const re of BANNED_PUBLIC_JARGON) {
      assert.ok(!re.test(row.part), `technical-sources.json part leaks ${re}: ${row.part}`);
    }
  }
  const badgeKit = read('src/data/badgeKit/kit.js');
  assert.doesNotMatch(badgeKit, /\bred-team\b/i, 'badgeKit/kit.js must not use internal "red-team" jargon');
});

test('Open comparisons separate the central and stricter settings and identify staged follow-ons', () => {
  const page = read('src/components/OpenTrack.astro');
  assert.match(page, /central setting[^.]*\{open80ModCentralExact\}[^.]*\{openStagedPhi025Exact\}[^.]*\{mainHeadlineExact\}%\./);
  assert.match(page, /stricter coupling[^.]*\{open80ModStrictExact\}[^.]*\{openStagedPhi050Exact\}[^.]*\. At that stricter setting[^.]*three-design[^.]*two routes[^.]*\{openNoPdl1Phi050Exact\}/);
  assert.match(page, /const stagedArms = .*group === 'staged'/);
  const codes = (group) => openTrackArmOdds.filter((a) => a.group === group).map((a) => a.code);
  assert.deepEqual(codes('core'), ['Open-S', 'Open-N', 'Open-C']);
  assert.deepEqual(codes('staged'), ['O-miR-Open', 'Arm-Z-Open-EP']);
  assert.deepEqual(codes('regional'), []);
});

test('Open design claims distinguish pending patent review and external human evidence', () => {
  for (const id of ['open-s', 'open-n']) {
    const status = openTrackDesigns.find((d) => d.id === id).status;
    const aim = openTrackDesignDetails.find((d) => d.id === id).aim;
    for (const text of [status, aim]) {
      assert.match(text, /Kyoto\/CiRA HLA-C licence/);
      assert.match(text, /written patent review/i);
      assert.doesNotMatch(text, /university licen[cs]es/i);
    }
    assert.match(status, /pending under Gate 46/);
  }
  const cloak = openTrackHurdles.find((h) => h.id === 'cloak');
  assert.equal(cloak.badgeKind, 'unknown');
  assert.equal(cloak.badge, 'Untested in people');
  assert.match(cloak.plain, /separate study.*UP421.*one person.*CD47/);
});

test('Test 5 and the specification table scope the safety switch example to Design A', () => {
  const summary = gates.find((g) => g.n === 5).explain.join(' ');
  const row = read('src/data/spec-template.md').split('\n').find((line) => line.includes('**5. Oxygen and safety**'));
  for (const text of [summary, row]) {
    assert.match(text, /Design A [^.]*iCasp9[^.]*AAVS1/);
    assert.match(text, /Design D uses iCasp8/);
    assert.match(text, /OpenSwitch-2/);
  }
});
