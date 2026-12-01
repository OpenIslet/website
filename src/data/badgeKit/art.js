// OpenIslet Stage 0 badges, "Orphic × Cut-out": Sonia Delaunay's painted discs, cut from paper by hand, on Matisse's
// grounds. The tier is how many of the mark's three cells are painted: none for every Islet-1 contributor, one for
// Signal, two for Shield, all three for Catalyst. Each tier also has one cut-paper image that says what it is: a cluster
// of cells (Contributor), waves (Signal), a shield between laurels (Shield), a burst (Catalyst).
// Each badge has two drawings: the full artwork, and a bolder, simpler one for icon sizes (about 96 px and under).
// Pure functions that return SVG markup; no dependencies.

// ------------------------------------------------------------------------------------------------ helpers

// The official mark (src/components/Logo.astro): three circles sized 60 : 30 : 10 by area. Used exactly, scaled about
// the centre of the smallest circle that encloses it.
const MARK = { cx: 19.545, cy: 16.255, r: 17.19, cells: [[14, 19, 11], [25.5, 10, 7.8], [26, 26, 4.5]] };
const cellsAt = (cx, cy, R) => {
  const s = R / MARK.r;
  return MARK.cells.map(([x, y, r]) => ({ x: cx + (x - MARK.cx) * s, y: cy + (y - MARK.cy) * s, r: r * s, s }));
};
const f = (n) => String(Math.round(n * 10) / 10);
const rad = (d) => (d * Math.PI) / 180;
const P = (cx, cy, r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function smooth(pts) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}
/** A circle cut by hand. */
function blob(cx, cy, r, seed, amp = 0.012, n = 44) {
  const R = prng(seed);
  const h = [2, 3, 4, 5, 7].map((k) => [k, ((R() * 2 - 1) * amp * 2.2) / k, R() * Math.PI * 2]);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    let k = 1;
    for (const [m, a, p] of h) k += a * Math.sin(m * t + p);
    pts.push([cx + r * k * Math.cos(t), cy + r * k * Math.sin(t)]);
  }
  return smooth(pts);
}
/** A ring sector cut by hand: wavering arcs, straight scissor cuts across. */
function cutSector(cx, cy, ro, ri, a0, a1, seed) {
  const R = prng(seed), n = Math.max(6, Math.round((a1 - a0) / 5));
  const ph = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const wob = (a, k) => 1 + 0.011 * Math.sin(rad(a) * 3 + ph[k]) + 0.007 * Math.sin(rad(a) * 7 + ph[k + 1]);
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(P(cx, cy, ro * wob(a, 0), a)); }
  if (ri < 1) pts.push([cx, cy]);
  else for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; pts.push(P(cx, cy, ri * wob(a, 2), a)); }
  return poly(pts);
}
/** Delaunay's rhythm cut from paper: rings in halves and quarters, each laid a little off true. */
function cutRhythm(c, rings, pal, turn, seed, hole = 0) {
  const R = prng(seed);
  let s = `<path d="${blob(c.x, c.y, c.r, seed + 7)}" fill="${pal[pal.length - 1]}"/>`;
  for (let j = 0; j < rings; j++) {
    const ro = c.r * (1 - j / rings) - 1.5, ri = Math.max(hole, c.r * (1 - (j + 1) / rings) + 1.5);
    if (ro <= ri) break;
    const dx = (R() - 0.5) * 3.2, dy = (R() - 0.5) * 3.2, parts = j % 2 ? 2 : 4, rot = turn + j * 33 + R() * 20;
    for (let q = 0; q < parts; q++) {
      const a0 = rot + (q * 360) / parts;
      s += `<path d="${cutSector(c.x + dx, c.y + dy, ro, j === rings - 1 && !hole ? 0 : ri, a0, a0 + 360 / parts, seed + j * 10 + q)}" fill="${pal[(j * 2 + q) % (pal.length - 1)]}"/>`;
    }
  }
  return s;
}
/** A leaf cut by hand, from (x, y) along `angle`. */
function leaf(x0, y0, len, wid, angle, seed) {
  const R = prng(seed), pts = [], n = 14;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t * len, Math.sin(Math.PI * t) ** 0.85 * wid * (1 + (R() - 0.5) * 0.2)]); }
  for (let i = n - 1; i > 0; i--) { const t = i / n; pts.push([t * len, -(Math.sin(Math.PI * t) ** 0.85) * wid * (1 + (R() - 0.5) * 0.2)]); }
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle));
  return smooth(pts.map(([x, y]) => [x0 + x * c - y * s, y0 + x * s + y * c]));
}
/** A strip cut along an arc. */
function arcStrip(cx, cy, r1, r2, a0, a1, seed) {
  const R = prng(seed), pts = [], n = 18;
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push(P(cx, cy, r2 + (R() - 0.5) * 3, a)); }
  for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; pts.push(P(cx, cy, r1 + (R() - 0.5) * 3, a)); }
  return smooth(pts);
}
/** A star cut with scissors: uneven points. */
function cutStar(cx, cy, r, seed) {
  const R = prng(seed), n = 5 + Math.floor(R() * 3), rot = R() * 360, pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(P(cx, cy, i % 2 ? r * (0.32 + R() * 0.16) : r * (0.78 + R() * 0.32), rot + (i * 180) / n + (R() - 0.5) * 14));
  return poly(pts);
}
/** A burst cut with scissors: irregular rays around a centre. */
function cutBurst(cx, cy, n, valley, tipMin, tipMax, seed, rot = 0) {
  const R = prng(seed), pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i * 360) / n;
    pts.push(P(cx, cy, valley * (0.94 + R() * 0.1), a - 180 / n + (R() - 0.5) * 4));
    pts.push(P(cx, cy, tipMin + R() * (tipMax - tipMin), a + (R() - 0.5) * 6));
  }
  return poly(pts);
}
// Paper grain: sparse soft specks over everything.
const grainDef = (id, seed) =>
  `<filter id="${id}" x="0" y="0" width="512" height="512" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="${seed}"/>` +
  `<feColorMatrix type="matrix" values="0 0 0 0 .12  0 0 0 0 .1  0 0 0 0 .07  1.7 0 0 0 -1.02"/></filter>`;

// ------------------------------------------------------------------------------------------------ the cells

/**
 * The mark's three cells. Beta is painted from Signal up, alpha from Shield up, delta for Catalyst. `gap` is the colour
 * of the cut between the cells (the mark's white edge), `plain` the colours of unpainted cells, `rings` how many rings
 * each painted cell has (fewer in the icon drawing).
 */
function cells(cx, cy, R, painted, pal, gap, plain, seed, rings = [6, 4, 2]) {
  const [b, a, d] = cellsAt(cx, cy, R);
  const s0 = b.s;
  let s = painted >= 1 ? cutRhythm(b, rings[0], pal, 15, seed) : `<path d="${blob(b.x, b.y, b.r, seed + 20)}" fill="${plain.beta}"/>`;
  s += `<path d="${blob(a.x, a.y, a.r + 0.9 * s0, seed + 21)}" fill="${gap}"/>`;
  s += painted >= 2
    ? cutRhythm({ ...a, r: a.r - 0.75 * s0 }, rings[1], [...pal.slice(0, -1)].reverse().concat(pal.at(-1)), 60, seed + 31)
    : `<path d="${blob(a.x, a.y, a.r - 0.75 * s0, seed + 22)}" fill="${plain.alpha}"/>`;
  if (painted >= 3) {
    s += `<path d="${blob(d.x, d.y, d.r + 1.1 * s0, seed + 23)}" fill="${pal[0]}"/>`;
    s += cutRhythm({ ...d, r: d.r + 1.1 * s0 }, rings[2], plain.deltaPal, 30, seed + 41, d.r - s0);
  } else {
    s += `<path d="${blob(d.x, d.y, d.r + 1.1 * s0, seed + 23)}" fill="${plain.delta}"/>`;
  }
  s += `<path d="${blob(d.x, d.y, d.r - s0, seed + 24, 0.014)}" fill="${gap}"/>`;
  return s;
}
/** A cut-paper outline around all three cells, so they sit on the picture as one piece of paper. */
function halo(cx, cy, R, w, color, seed) {
  return cellsAt(cx, cy, R).map((c, i) => `<path d="${blob(c.x, c.y, c.r + (i === 2 ? 1.1 * c.s : 0) + w, seed + i)}" fill="${color}"/>`).join('');
}

// ------------------------------------------------------------------------------------------------ the four pieces

export const COLOURS = { ink: '#141414', cream: '#f4efe3', ultramarine: '#1d3bb0', green: '#2b6a4c', pink: '#f0d3cb', yellow: '#f6c518', red: '#d8442c', orange: '#e8862a' };
const { ink: INK, cream: CREAM, ultramarine: ULTRA, green: GREEN, pink: PINK, yellow: YELLOW, red: RED, orange: ORANGE } = COLOURS;

/** Contributor: the mark's three cells, unpainted, inside a cluster of small cut-paper cells, on green. */
function contributor(lo) {
  let s = `<rect width="512" height="512" fill="${GREEN}"/>`;
  const R = prng(lo ? 905 : 901), cols = [CREAM, YELLOW, PINK, ULTRA, CREAM, RED, ORANGE, INK], placed = [];
  const want = lo ? 10 : 58, keep = lo ? 214 : 196, edge = lo ? 34 : 20;
  for (let tries = 0; placed.length < want && tries < 20000; tries++) {
    const r = lo ? 17 + R() * 7 : 5 + R() ** 1.6 * 13, x = edge + r + R() * (512 - 2 * (edge + r)), y = edge + r + R() * (512 - 2 * (edge + r));
    if (Math.hypot(x - 256, y - 256) < keep + r) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + r + (lo ? 16 : 7))) continue;
    placed.push({ x, y, r });
  }
  placed.forEach((p, i) => {
    const c = cols[i % cols.length];
    s += `<path d="${blob(p.x, p.y, p.r, 950 + i, 0.03, 18)}" fill="${c}"/>`;
    if (!lo && i % 5 === 2) s += `<path d="${blob(p.x, p.y, p.r * 0.45, 990 + i, 0.03, 14)}" fill="${GREEN}"/>`;
  });
  s += cells(256, 256, lo ? 196 : 172, 0, [], GREEN, { beta: CREAM, alpha: YELLOW, delta: CREAM }, 11);
  return s;
}

/** Signal: one painted cell on cream; waves cut in blue spread out to every corner. */
function signal(lo) {
  let s = `<rect width="512" height="512" fill="${CREAM}"/>`;
  [225, 315, 45, 135].forEach((c, i) => {
    if (lo) { s += `<path d="${arcStrip(256, 258, 262, 292, c - 15, c + 15, 70 + i)}" fill="${ULTRA}"/>`; return; }
    s += `<path d="${arcStrip(256, 258, 256, 271, c - 18, c + 18, 70 + i)}" fill="${ULTRA}"/>`;
    s += `<path d="${arcStrip(256, 258, 283, 296, c - 12, c + 12, 80 + i)}" fill="${ULTRA}"/>`;
  });
  s += cells(256, 258, lo ? 200 : 196, 1, [ULTRA, '#9db7ef', INK, '#3f63d9', CREAM, '#2f8a7a', '#0f1c55'], CREAM, { alpha: ULTRA, delta: INK }, 11, lo ? [3, 2, 2] : [6, 4, 2]);
  return s;
}

/** The heraldic shield, cut by hand; `i` insets it (for the cream line inside). */
function shieldPath(i, seed) {
  const R = prng(seed), L = 92 + i, Rt = 420 - i, T = 56 + i, S = 262, B = 478 - 1.7 * i;
  const right = [], pts = [];
  for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([L + (Rt - L) * t, T - 8 * Math.sin(Math.PI * t)]); }
  for (let k = 1; k <= 6; k++) pts.push([Rt, T + ((S - T) * k) / 6]);
  for (let k = 1; k <= 16; k++) {
    const t = k / 16;
    right.push([(1 - t * t) * Rt + t * t * 256, (1 - t) ** 2 * S + 2 * (1 - t) * t * (S + 150) + t * t * B]);
  }
  pts.push(...right);
  for (let k = right.length - 2; k >= 0; k--) pts.push([512 - right[k][0], right[k][1]]);
  pts.push([512 - Rt, S]);
  for (let k = 5; k >= 1; k--) pts.push([L, T + ((S - T) * k) / 6]);
  return poly(pts.map(([x, y]) => [x + (R() - 0.5) * 2.2, y + (R() - 0.5) * 2.2]));
}
/** A laurel branch sweeping up the shield's flank: leaves in turn on either side of a slim stem. */
function laurel(mirror, seed, lo) {
  const X = (x) => (mirror ? 512 - x : x);
  const p0 = [210, 468], p1 = [18, 440], p2 = [48, 100];
  const at = (t) => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
  const tan = (t) => { const [x1, y1] = at(t - 0.01), [x2, y2] = at(t + 0.01); return (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI; };
  const stem = [];
  for (let k = 0; k <= 30; k++) stem.push(at(k / 30));
  let s = `<path d="M${stem.map(([x, y]) => `${f(X(x))} ${f(y)}`).join('L')}" fill="none" stroke="${GREEN}" stroke-width="${lo ? 10 : 5}" stroke-linecap="round"/>`;
  const n = lo ? 5 : 9;
  for (let k = 0; k < n; k++) {
    const t = lo ? 0.16 + k * 0.17 : 0.14 + k * 0.1, [x, y] = at(t), a = tan(t), side = k % 2 ? 1 : -1;
    const ang = a + side * 38, A = mirror ? 180 - ang : ang;
    s += `<path d="${leaf(X(x), y, lo ? 74 : 58 - k * 1.5, lo ? 21 : 14, A, seed + k)}" fill="${GREEN}"/>`;
  }
  s += `<path d="${leaf(X(at(1)[0]), at(1)[1], lo ? 58 : 46, lo ? 17 : 12, mirror ? 180 - tan(0.99) : tan(0.99), seed + 20)}" fill="${GREEN}"/>`;
  return s;
}

/** Shield: two painted cells held inside a black shield, between two laurel branches, on Matisse's pink. */
function shield(lo) {
  let s = `<rect width="512" height="512" fill="${PINK}"/>`;
  s += laurel(false, 300, lo) + laurel(true, 340, lo);
  s += `<path d="${shieldPath(0, 7)}" fill="${INK}"/>`;
  s += `<path d="${shieldPath(lo ? 20 : 15, 8)}" fill="none" stroke="${CREAM}" stroke-width="${lo ? 9 : 4.5}" stroke-linejoin="round"/>`;
  s += cells(256, 240, lo ? 142 : 146, 2, [GREEN, CREAM, ULTRA, '#8e9496', '#e9b3a6', GREEN, '#0b3326'], INK, { delta: CREAM }, 51, lo ? [3, 2, 2] : [6, 4, 2]);
  return s;
}

/** Catalyst: all three cells painted, and a burst cut in yellow and orange flaring out behind them, on ultramarine. */
function catalyst(lo) {
  let s = `<rect width="512" height="512" fill="${ULTRA}"/>`;
  if (!lo) [225, 315, 45, 135].forEach((c, i) => { const [x, y] = P(256, 256, 312, c); s += `<path d="${cutStar(x, y, 20 + (i % 2) * 4, 700 + i)}" fill="${YELLOW}"/>`; });
  s += lo ? `<path d="${cutBurst(256, 258, 9, 182, 246, 268, 61, 6)}" fill="${ORANGE}"/>` : `<path d="${cutBurst(256, 258, 14, 168, 232, 262, 61, 6)}" fill="${ORANGE}"/>`;
  s += lo ? `<path d="${cutBurst(256, 258, 12, 176, 220, 250, 62, -4)}" fill="${YELLOW}"/>` : `<path d="${cutBurst(256, 258, 22, 160, 196, 244, 62, -4)}" fill="${YELLOW}"/>`;
  s += halo(256, 258, 180, lo ? 11 : 7, ULTRA, 70);
  s += cells(256, 258, 180, 3, [RED, INK, CREAM, ULTRA, ORANGE, '#a8241a', INK], ULTRA, { deltaPal: [YELLOW, INK, RED, CREAM, INK] }, 81, lo ? [3, 2, 2] : [6, 4, 2]);
  return s;
}

const ART = { contributor, signal, shield, catalyst };
const GRAIN_SEED = { contributor: 37, signal: 41, shield: 43, catalyst: 47 };

/** SVG body for a tier on the 512 x 512 canvas: lod 'hi' (the artwork, with paper grain) or 'lo' (the icon drawing). */
export function artBody(tier, lod, u) {
  if (lod === 'lo') return ART[tier](true);
  return `<defs>${grainDef(`${u}g`, GRAIN_SEED[tier])}</defs>${ART[tier](false)}<rect width="512" height="512" filter="url(#${u}g)" opacity=".5"/>`;
}
