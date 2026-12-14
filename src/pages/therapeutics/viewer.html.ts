import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';

// Only the hosted frame gets site navigation and responsive styling. The downloadable
// Foundry viewer, its scripts, seven complexes and release manifest stay byte-for-byte original.
const frame = `
  <style>
    :root {
      /* The standalone frame does not load the site stylesheet. Use its navy and blue here too. */
      --text-light:#0b1b26;
      --muted-light:#4b5d69;
      --bg-light:#f5f7f8;
      --bg-dark:#0b1b26;
      --panel-dark:#13293a;
      --accent-dark:#c9d3ff;
      --accent-light:#2a3fd6;
      --good-light:#006445;
      --warn-light:#884300;
      --fail-light:#af1717;
    }
    .app-shell {grid-template-columns:minmax(0,1fr);}
    .viewer-skip {position:fixed;inset:.5rem auto auto .5rem;z-index:10;background:var(--panel);color:var(--accent);padding:.7rem 1rem;transform:translateY(-180%);}
    .viewer-skip:focus {transform:none;outline:3px solid var(--accent);}
    .app-shell nav {min-width:0;}
    .brand {gap:.5rem 1rem;align-items:center;min-width:0;}
    .brand h1 {font-size:1rem;letter-spacing:-.02em;line-height:1.35;}
    .brand .badge {font-weight:500;border:none;border-radius:0;padding:0;color:var(--muted);line-height:1.4;font-size:.81rem;}
    .brand .badge-caution {font-size:.84rem;padding:.27rem .52rem;border-radius:.42rem;line-height:1.5;}
    .viewer-return {display:inline-flex;align-items:center;min-height:2.75rem;font-weight:600;color:var(--accent);text-underline-offset:.22em;}
    .status-line {font-size:.84rem;line-height:1.4;overflow-wrap:anywhere;}
    .tablist button {min-height:2.85rem;}
    [role=toolbar] button {min-height:2.5rem;font-size:.84rem;}
    [role=toolbar] button[aria-pressed=true] {color:var(--bg);}
    .metric {font-size:.825rem;line-height:1.38;gap:.45rem;}
    .metric .k {flex-shrink:1;}
    .metric .v {overflow-wrap:anywhere;}
    .card-sub,.legend-row,.notes-box,.seq-box {font-size:.84rem;line-height:1.45;overflow-wrap:anywhere;}
    @media (max-width:960px), (max-height:560px) {
      header {display:block;padding:.55rem 1rem;}
      .brand {align-items:flex-start;flex-direction:column;gap:.4rem;}
      .status-line {margin:.55rem 0 0;max-width:none;}
      .app-shell {height:auto;min-height:100dvh;}
      main {grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto;}
      main .stage-col {grid-template-rows:auto minmax(20rem,52svh);}
      aside {overflow:visible;min-width:0;}
      .tablist {padding-inline:.45rem;}
      [role=toolbar] {padding:.6rem;gap:.35rem;}
      [role=toolbar] [role=group] {flex-wrap:wrap;max-width:100%;}
      [role=toolbar] [role=separator] {display:none;}
      [role=toolbar] button {min-height:2.75rem;}
      .metric {align-items:flex-start;}
    }
    @media (max-width:31rem) {
      .metric {display:grid;grid-template-columns:minmax(0,1fr);gap:.2rem;}
      .metric .v {text-align:left;}
    }
  </style>
`;

export const GET: APIRoute = () => {
  const original = readFileSync('public/therapeutics/v1.3/viewer/openislet_foundry_3d_viewer.html', 'utf8');
  const label = 'Unvalidated Computational Hypotheses · See Gate Audit';
  if (!original.includes(label)) throw new Error('The standalone viewer label has changed');
  const page = original.replace('<head>', '<head><base href="/therapeutics/v1.3/viewer/">')
    .replace('</head>', frame + '</head>')
    .replace('<body>', '<body><a class="viewer-skip" href="/therapeutics/viewer.html#viewer-canvas">Skip to the 3D model</a>')
    .replace(/<div id="lead-tablist"[^>]*><\/div>/, '<nav aria-label="Choose a structure">$&</nav>')
    .replace('<div class="brand">', '<div class="brand"><a class="viewer-return" href="/therapeutics#viewer">← Therapeutics</a>')
    .replace(label, 'Computer model · <a href="/therapeutics#gates" style="color:inherit">Read the gate audit</a>');
  return new Response(page, {headers:{'Content-Type':'text/html; charset=utf-8'}});
};
