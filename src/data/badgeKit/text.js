// Text as vector outlines of IBM Plex (SIL Open Font License 1.1), so badges need no fonts in any renderer:
// a browser <img>, GitHub's image proxy, X's card crawler or a PNG converter all draw the same letters.

import { GLYPHS } from './glyphs.js';

export const fx = (n, p = 1) => {
  const k = 10 ** p;
  const v = Math.round(n * k) / k;
  return Object.is(v, -0) ? '0' : String(v);
};
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const chain = (...ms) => ms.reduce(mul);
const T = (x, y) => [1, 0, 0, 1, x, y];
const S = (sx, sy = sx) => [sx, 0, 0, sy, 0, 0];

function txPath(d, m, p) {
  let out = '';
  for (const [, cmd, args] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    out += cmd;
    if (cmd === 'Z') continue;
    const n = args.trim().split(/\s+/).map(Number);
    const pts = [];
    for (let i = 0; i < n.length; i += 2) pts.push(`${fx(m[0] * n[i] + m[2] * n[i + 1] + m[4], p)} ${fx(m[1] * n[i] + m[3] * n[i + 1] + m[5], p)}`);
    out += pts.join(' ');
  }
  return out;
}
const glyphsOf = (font, str) => [...String(str)].map((ch) => GLYPHS[font].g[ch] ?? GLYPHS[font].g['?']);

/** Width in px of `str` in `font` (mono500, mono600, sans400, sans400i, sans600) at `size`, plus `track` between letters. */
export function measure(str, font, size, track = 0) {
  const k = size / GLYPHS[font].upm;
  const gs = glyphsOf(font, str);
  return gs.reduce((w, g) => w + g[0] * k, 0) + track * Math.max(0, gs.length - 1);
}

/** One line of text as path data, its baseline at y. */
export function textD(str, font, size, x, y, { track = 0, anchor = 'start', p = 1 } = {}) {
  const k = size / GLYPHS[font].upm;
  const w = measure(str, font, size, track);
  let pen = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  let d = '';
  for (const g of glyphsOf(font, str)) {
    if (g[1]) d += txPath(g[1], chain(T(pen, y), S(k, -k)), p);
    pen += g[0] * k + track;
  }
  return d;
}

/** Cuts `str` to fit `max` px, ending in an ellipsis. */
export function fit(str, font, size, max, track = 0) {
  if (measure(str, font, size, track) <= max) return String(str);
  let s = String(str);
  while (s.length > 1 && measure(`${s.trimEnd()}…`, font, size, track) > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Breaks words into at most `lines` lines no wider than `max` px; a cut last line ends in an ellipsis. */
export function wrap(str, font, size, max, lines) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const out = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (measure(next, font, size) <= max) { line = next; continue; }
    if (out.length === lines - 1) { out.push(fit(`${next} ${words.slice(i + 1).join(' ')}`.trim(), font, size, max)); return out; }
    if (line) out.push(line);
    line = words[i];
  }
  if (line) out.push(fit(line, font, size, max));
  return out.slice(0, lines);
}
