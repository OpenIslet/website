// The Stage 0 badge kit: the badge itself, a GitHub README pill and a 1200 x 630 share card, for each of the four tiers.
// Built on art.js (the artworks) and text.js (IBM Plex as outlines). Pure functions returning SVG strings, so the same
// code runs in a browser, in Node or in a Cloudflare Worker. Every id is prefixed with `uid`.

import { artBody, COLOURS } from './art.js';
import { fx, esc, measure, textD, fit, wrap } from './text.js';

const K = COLOURS; // short names for the palette (art.js keeps its own)

/** The four tiers, in order. `painted` is how many of the mark's three cells the artwork paints. */
export const TIERS = {
  contributor: {
    name: 'Islet-1 Contributor', word: 'Contributor', painted: 0,
    earns: 'Every contributor credited in Islet-1, Stage 0.',
    image: 'The mark’s three cells, unpainted, in a cluster of cut-paper cells: one more cell of Islet-1.',
    ground: K.green, accent: K.green,
    pill: { bg: K.green, line: '#24583f', text: K.cream, word: K.yellow, quiet: '#bcd3c4' },
  },
  signal: {
    name: 'Signal', word: 'Signal', painted: 1,
    earns: 'Accepted evidence, an open question or a useful dead end.',
    image: 'One painted cell, and blue waves cut from paper spreading to every corner.',
    ground: K.cream, accent: K.ultramarine,
    pill: { bg: K.cream, line: '#d6cdb9', text: K.ink, word: K.ultramarine, quiet: '#6b6457' },
  },
  shield: {
    name: 'Shield', word: 'Shield', painted: 2,
    earns: 'A critical flaw catch or a safety refinement that makes the blueprint stronger.',
    image: 'Two painted cells held in a hand-cut shield, between two laurel branches.',
    ground: K.pink, accent: K.ink,
    pill: { bg: K.pink, line: '#d9b0a5', text: K.ink, word: K.green, quiet: '#7a5f58' },
  },
  catalyst: {
    name: 'Catalyst', word: 'Catalyst', painted: 3,
    earns: 'A change to the Islet-1 design, its gates or its architecture.',
    image: 'All three cells painted, over a burst cut in yellow and orange.',
    ground: K.ultramarine, accent: K.red,
    pill: { bg: K.ultramarine, line: '#162f8f', text: K.cream, word: K.yellow, quiet: '#c3ccf3' },
  },
};
export const TIER_KEYS = Object.keys(TIERS);

/** Which drawing suits a badge shown `px` wide: 'lo' (the icon drawing) up to 96 px, 'hi' (the artwork) above. */
export const lodFor = (px) => (px <= 96 ? 'lo' : 'hi');

// ------------------------------------------------------------------------------------------------ the badge

/**
 * A badge as a standalone SVG.
 * lod 'auto' carries both drawings and lets the SVG choose by its own rendered width when it is used as an <img> or a
 * CSS background (GitHub, X, the site): the icon drawing up to 96 px, the artwork above. 'hi' or 'lo' forces one: use
 * that for inline SVG (where media queries follow the page, not the badge) and for PNG converters (see lodFor).
 */
export function badge({ tier = 'contributor', size = 512, lod = 'auto', iip = null, uid } = {}) {
  const u = uid ?? `oi-${tier.slice(0, 3)}-`;
  const label = `OpenIslet Stage 0 · ${TIERS[tier].name}${iip ? ` · ${iip}` : ''}`;
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>`;
  if (lod === 'hi' || lod === 'lo') return `${head}${artBody(tier, lod, u)}</svg>`;
  return (
    `${head}<style>.${u}lo{display:none}@media (max-width:96px){.${u}hi{display:none}.${u}lo{display:inline}}</style>` +
    `<g class="${u}hi">${artBody(tier, 'hi', u)}</g><g class="${u}lo">${artBody(tier, 'lo', u)}</g></svg>`
  );
}

// ------------------------------------------------------------------------------------------------ the pill

/** A GitHub README pill, 28 px tall, in the tier's own paper: the icon, OPENISLET, the tier and the IIP number. */
export function pill({ tier = 'contributor', iip = null, uid } = {}) {
  const u = uid ?? `oi-p-${tier.slice(0, 3)}-`;
  const t = TIERS[tier], c = t.pill;
  const H = 28, FS = 11, TR = 1.15;
  const a = 'OPENISLET', b = t.name.toUpperCase(), n = iip ? String(iip).toUpperCase() : '';
  const wa = measure(a, 'mono600', FS, TR), wb = measure(b, 'mono600', FS, TR), wn = n ? measure(n, 'mono500', FS, TR) : 0;
  const tile = 20, padL = 4, gap = 8, sepPad = 9, padR = 11, dotGap = 8;
  const xa = padL + tile + gap, xsep = xa + wa + sepPad, xb = xsep + sepPad, xn = xb + wb + dotGap * 2 + 3;
  const W = Math.ceil((n ? xn + wn : xb + wb) + padR);
  const base = H / 2 + (FS * 0.698) / 2;
  const label = `OpenIslet Stage 0 · ${t.name}${n ? ` · ${n}` : ''}`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>`;
  s += `<defs><clipPath id="${u}c"><rect x="${padL}" y="${(H - tile) / 2}" width="${tile}" height="${tile}" rx="3.5"/></clipPath></defs>`;
  s += `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${c.bg}" stroke="${c.line}"/>`;
  s += `<g clip-path="url(#${u}c)"><svg x="${padL}" y="${(H - tile) / 2}" width="${tile}" height="${tile}" viewBox="0 0 512 512">${artBody(tier, 'lo', `${u}i`)}</svg></g>`;
  s += `<path d="${textD(a, 'mono600', FS, xa, base, { track: TR, p: 2 })}" fill="${c.text}"/>`;
  s += `<path d="M${fx(xsep, 2)} 8V20" stroke="${c.quiet}" stroke-opacity=".55"/>`;
  s += `<path d="${textD(b, 'mono600', FS, xb, base, { track: TR, p: 2 })}" fill="${c.word}"/>`;
  if (n) {
    s += `<circle cx="${fx(xb + wb + dotGap + 1.5, 2)}" cy="${H / 2}" r="1.3" fill="${c.quiet}"/>`;
    s += `<path d="${textD(n, 'mono500', FS, xn, base, { track: TR, p: 2 })}" fill="${c.quiet}"/>`;
  }
  return `${s}</svg>`;
}

// ------------------------------------------------------------------------------------------------ the share card

/**
 * The 1200 x 630 share card (X, Open Graph): the artwork full bleed on the left, and beside it a label as in a gallery:
 * the contributor, what the IIP did, its title, number and date, and the address of its proof page.
 * Every field is measured and fitted, so no input breaks the layout. All fields but `tier` and `handle` are optional.
 */
export function card({ tier = 'contributor', handle = '@contributor', iip = null, date = null, outcome = null, title = null, url = null, uid } = {}) {
  const u = uid ?? `oi-c-${tier.slice(0, 3)}-`;
  const t = TIERS[tier];
  const W = 1200, H = 630, A = 630, x0 = A + 64, maxW = W - 64 - x0;
  const num = iip ? Number(String(iip).replace(/\D/g, '')) : null;
  const link = url ?? (num ? `openislet.org/iip/${num}` : 'openislet.org/contributions');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${handle}: OpenIslet Stage 0 · ${t.name}`)}">`;
  s += `<defs><filter id="${u}pg" x="${A}" y="0" width="${W - A}" height="${H}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="5"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 .12  0 0 0 0 .1  0 0 0 0 .07  1.7 0 0 0 -1.02"/></filter></defs>`;
  // the artwork
  s += `<svg x="0" y="0" width="${A}" height="${A}" viewBox="0 0 512 512">${artBody(tier, 'hi', `${u}a`)}</svg>`;
  // the label
  s += `<rect x="${A}" width="${W - A}" height="${H}" fill="${K.cream}"/><rect x="${A}" width="${W - A}" height="${H}" filter="url(#${u}pg)" opacity=".45"/>`;
  s += `<svg x="${x0}" y="80" width="30" height="30" viewBox="0 0 34 34"><circle cx="14" cy="19" r="11" fill="#0B1B26"/><circle cx="25.5" cy="10" r="7.8" fill="#2A3FD6" stroke="${K.cream}" stroke-width="1.5"/><circle cx="26" cy="26" r="4.5" fill="${K.cream}" stroke="#0B1B26" stroke-width="2"/></svg>`;
  s += `<path d="${textD('OpenIslet', 'sans600', 25, x0 + 40, 104)}" fill="${K.ink}"/>`;
  s += `<path d="${textD(`STAGE 0 · ${t.name.toUpperCase()}`, 'mono500', 15, x0, 190, { track: 2.6 })}" fill="${t.accent}"/>`;
  let hs = 54;
  while (hs > 30 && measure(handle, 'sans600', hs) > maxW) hs -= 2;
  s += `<path d="${textD(fit(handle, 'sans600', hs, maxW), 'sans600', hs, x0 - hs * 0.04, 262)}" fill="${K.ink}"/>`;
  let y = 262;
  if (outcome) { y += 50; s += `<path d="${textD(fit(outcome, 'sans400', 27, maxW), 'sans400', 27, x0, y)}" fill="#2a2622"/>`; }
  if (title) {
    y += 52;
    wrap(`“${title}”`, 'sans400i', 23, maxW, 3).forEach((ln, i) => { s += `<path d="${textD(ln, 'sans400i', 23, x0, y + i * 32)}" fill="#5a5446"/>`; });
  }
  s += `<path d="M${x0} 518H${W - 64}" stroke="#cfc6b3"/>`;
  const foot = [iip, date].filter(Boolean).join(' · ').toUpperCase();
  const linkW = measure(link, 'mono500', 15, 0.3);
  if (foot) s += `<path d="${textD(fit(foot, 'mono500', 15, maxW - linkW - 24, 1.2), 'mono500', 15, x0, 558, { track: 1.2 })}" fill="#5a5446"/>`;
  s += `<path d="${textD(link, 'mono500', 15, W - 64, 558, { anchor: 'end', track: 0.3 })}" fill="${t.accent}"/>`;
  return `${s}</svg>`;
}
