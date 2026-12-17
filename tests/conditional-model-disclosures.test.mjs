import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openTrackHurdles, openTrackH1UnionPct } from '../src/data/openTrack.ts';

const source = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const track = source('src/components/OpenTrack.astro');
const spec = source('src/data/spec-template.md');

test('Open H1 separates the conditional union, clinical precedent and locked input', () => {
  const h1 = openTrackHurdles.find(h => h.number === 1);
  assert.equal(openTrackH1UnionPct, 95.937684);
  assert.equal(h1.portfolioPct, 96);
  assert.equal(h1.badge, 'Model estimate');
  assert.notEqual(h1.badgeKind, 'shown');
  const caption = [h1.plain, h1.evidence, h1.next].join(' ');
  assert.match(caption, /at least one of six/i);
  assert.match(caption, /portal vein/i);
  assert.match(caption, /immune suppression|anti-rejection drugs/i);
  assert.match(caption, /Gate 28-A.*88%/);
  assert.match(track, /openTrackH1UnionPct/);
  assert.match(track, /uncalibrated discounts/);
});

test('Flexible routing bound and deterministic cases retain model assumptions', () => {
  const starter = source('src/pages/openislet-starter-pack.md.ts');
  const changes = JSON.parse(source('src/data/changelog.json')).find(c => c.contribution === 'IIP-0085');
  for (const text of [track, spec, starter, JSON.stringify(changes)]) {
    assert.doesNotMatch(text, /\bno-pump\b/i);
    assert.match(text, /deterministic stress cases/);
    assert.match(text, /stricter coupling \(phi_inc = 0\.50\)/);
    assert.match(text, /39\/39/);
    assert.match(text, /phi_inc = 0\.25/);
    const bounds = text.split('\n').filter(line => /80\.42%|open80WmPwFlexExact\}|FlexWmPwPct\.toFixed\(2\)\}%/.test(line));
    assert.ok(bounds.length);
    for (const line of bounds) assert.match(line, /full 6×6 routing.*whole-mask product pairs/i);
  }
  assert.match(source('scripts/spec-render.mjs'), /[Ff]ull 6×6 routing with whole-mask product pairs.*wm_pw_exact_pct/);
  assert.match(track, /no extra pump credit/i);
  assert.match(track, /all 12.*stricter coupling/i);
});

test('Fixed sample size limits are scoped and sequential choice is separate', () => {
  assert.ok(spec.includes('3.67% worst-case unconditional one-sided McNemar null size at n = 24 (q = 0.96335), '
    + 'and 3.33%–4.36% across fixed n = 24–29 (peaking at 4.36% for n = 28 at q = 1.0). '
    + 'Here q is total discordance. Choosing n sequentially requires separate analysis.'));
});

test('Checks cards show the claim, horizon and legacy cap with the correct update count', () => {
  const claim = source('src/components/checks/Claim.astro');
  assert.match(claim, /c\.claim_statement/);
  assert.match(claim, /c\.context_horizon/);
  const timing = source('src/components/checks/Timing.astro');
  assert.ok(timing.includes('239-update cap (240 states incl. t=0) reached at 0.5 s steps (stops at 119.5 s)'));
  const flag = 'hardcoded_240_step_cap_triggered_at_dt_0p5s';
  assert.ok(timing.includes(flag));
  assert.ok(source('src/data/checks.ts').includes(flag + ': boolean'));
});
