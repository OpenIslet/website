import { strict as assert } from 'node:assert';
import { it } from 'vitest';
import { connect } from './helpers';
import { OPEN_DESIGNS, STAGED_OPEN_DESIGNS } from '../src/core/blueprint';

const unqualified = /(?:exclud(?:es|ing)|without|no)\s+(?:the\s+)?Kyoto\/CiRA(?:\s+completely|[\s.;,)]|$)(?!HLA-C licence expected)|excludes? (?:it|Open-C and its licence) completely|Gate 46\s*\(2-arm No-X|Gate 46,\s*66\.87%|(?:completely|Kyoto\/CiRA)(?:the |excluding|excludes)|\b(?:review|licence)(?:under|remains|stays)\b/i;
const fallback = /\b(?:2[- ]arm no[- ]x|two-arm modular estimate without Open-C|two-arm fallback|2-arm fallback excluding X-Open-v2|2-design fallback|without Open-C)\b|\b61\.88%/gi;

function checkScope(text: string, label: string) {
  assert(!unqualified.test(text), label + ' contains a blanket exclusion or broken join');
  let n = 0;
  for (const match of text.matchAll(fallback)) {
    n++;
    const i = match.index;
    const near = text.slice(Math.max(0, i - 250), i + 385);
    for (const pattern of [/FTO-14/i, /FTO-07/i, /HLA-C/i, /Kyoto\/CiRA/i, /reprogramming/i, /source-line/i, /(?:stays|remains|still) open/i, /Gate 46/i]) {
      assert(pattern.test(near), label + ' lacks ' + pattern.source + ' near ' + match[0] + ' at ' + i);
    }
  }
  return n;
}

function fields(value: unknown, label: string): void {
  if (typeof value === 'string') checkScope(value, label);
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) fields(item, label + '.' + key);
  }
}

it('distinguishes the excluded Open-C assumption from the outstanding source-line review', async () => {
  for (const scenarioScores of [false, true]) {
    const s = await connect({ scenarioScores });
    try {
      for (const detail of ['plain','full']) {
        const views = [
          ...['summary','odds','edits','designs','roadmap'].map(section => ({ section })),
          ...[...OPEN_DESIGNS, ...STAGED_OPEN_DESIGNS].map(design => ({ design })),
        ];
        for (const args of views) {
          const name = JSON.stringify({ ...args, detail, scenarioScores });
          const r = await s.call('get_blueprint_overview', { ...args, detail });
          assert(!r.isError && r.structuredContent, name);
          const n = checkScope(r.text, name);
          fields(r.structuredContent, name + '.data');
          if ('design' in args || ['summary', 'odds'].includes(args.section)) {
            assert(n > 0, name + ' lost the two-arm comparison');
            const d = r.structuredContent;
            assert(typeof d.no_x_scope === 'string' && checkScope(d.no_x_scope, name + '.scope') > 0, name);
            const open = d.open_track_odds ?? d.odds.open_designs;
            assert(r.text.includes(open.without_open_c_modular_pct.toFixed(2) + '%'), name + ' missing two-arm modular figure');
            if ('section' in args || detail === 'full') {
              assert(r.text.includes(open.without_open_c_locked_pct.toFixed(2) + '%'), name + ' missing two-arm locked figure');
              assert(/2-arm no-x/i.test(r.text), name + ' missing explicit fallback');
            }
          }
        }
        for (const id of ['OQ-016','OQ-021']) {
          const r = await s.call('get_open_questions', { id, detail });
          assert(!r.isError && r.structuredContent?.shown === 1, id);
          const n = checkScope(r.text, id);
          fields(r.structuredContent, id);
          if (detail === 'full' || id === 'OQ-016') assert(n > 0, id + ' missing fallback');
        }
      }
    } finally { await s.close(); }
  }
});
