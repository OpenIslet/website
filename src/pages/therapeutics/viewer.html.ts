import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';

// Only the hosted frame gets site navigation, deep links and responsive styling. The downloadable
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
    .stage-col {min-width:0;container-type:inline-size;}
    #viewer-toolbar {display:grid;grid-template-columns:3fr 2fr 3fr;gap:.75rem;padding:.625rem;}
    #viewer-toolbar [role=separator] {display:none;}
    #viewer-toolbar [role=group] {display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:.24rem;}
    #viewer-toolbar button {min-height:2.75rem;padding:.3rem .12rem;font-size:.84rem;}
    @container (max-width:40rem) {
      #viewer-toolbar {grid-template-columns:2fr 3fr;gap:.4rem .75rem;}
      #viewer-toolbar [role=group]:first-child {grid-column:1/-1;}
    }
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
  for (const marker of [label, 'v.addLabel(lb.text, {', '    selectTab(0);']) {
    if (!original.includes(marker)) throw new Error(`Missing standalone viewer marker: ${marker}`);
  }
  const page = original.replace('<head>', '<head><base href="/therapeutics/v1.3/viewer/">')
    .replace('>Cartoon</button>', '>Ribbon</button>')
    .replace('>Cartoon + Surface</button>', ' aria-label="Surface over ribbon">Surface</button>')
    .replace('>All Sticks</button>', '>Sticks</button>')
    .replace('>Key Labels</button>', ' aria-label="Labels for key features">Labels</button>')
    .replace('>Auto-Spin</button>', ' aria-label="Spin automatically">Spin</button>')
    .replace('>Zoom Interface</button>', ' aria-label="Zoom to interface">Zoom</button>')
    .replace('>Reset View</button>', ' aria-label="Reset view">Reset</button>')
    .replace('>Copy Sequence</button>', ' aria-label="Copy sequence">Copy</button>')
    .replace(
      '~90% combined T1D HLA-DQ risk in European-ancestry cohorts',
      'earlier population coverage estimate withdrawn — see coverage correction on /therapeutics',
    )
    .replace(
      'FAIL (-2.8% ret)',
      'FAIL (2.8 percentage points / 4.0% relative below 70.0% cutoff)',
    )
    .replace(
      '2.28 A PTX match',
      '2.32 \\u00c5 PTX match on sample 3 only — see correction notice',
    )
    .replace('v.addLabel(lb.text, {', 'v.addLabel(lb.text, { alignment: document.getElementById("viewer-canvas").clientWidth < 480 ? "topCenter" : "topLeft",')
    .replace('    selectTab(0);', `
      // The hosted link uses a stable tab ID, independent of display order.
      function openLinkedModel() {
        const idx = tabs.findIndex(tab => '#' + tab.id === location.hash);
        if (idx < 0) return false;
        selectTab(idx);
        tabs[idx].scrollIntoView({block: 'nearest', inline: 'nearest'});
        return true;
      }
      if (!openLinkedModel()) selectTab(0);
      window.addEventListener('hashchange', openLinkedModel);`)
    .replace('</head>', frame + '</head>')
    .replace('<body>', '<body><a class="viewer-skip" href="/therapeutics/viewer.html#viewer-canvas">Skip to the 3D model</a>')
    .replace(/<div id="lead-tablist"[^>]*><\/div>/, '<nav aria-label="Choose a structure">$&</nav>')
    .replace('<div class="brand">', '<div class="brand"><a class="viewer-return" href="/therapeutics#viewer">← Therapeutics</a>')
    .replace(label, 'Computer model · <a href="/therapeutics#gates" style="color:inherit">Read the computer test results</a>');
  return new Response(page, {headers:{'Content-Type':'text/html; charset=utf-8'}});
};
