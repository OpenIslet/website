import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { AUDIT_ROUTES } from '../scripts/audit/routes.mjs';

const file = (path) => new URL('../' + path, import.meta.url);
const read = (path) => readFileSync(file(path),'utf8');
const snapshot = JSON.parse(read('src/data/checks_v1_public_snapshot.json'));
const sections = snapshot.display_sections;
const live = sections.unresolved_live_concerns;
const retros = sections.where_models_still_miss_and_retrospective_cases;
const effects = sections.exact_matches_and_verified_transport;
const examples = sections.refusal_boundary_demonstrations;
const cards = [...live.claims,...retros.retrospective_cases.map(c=>c.claim_card),...effects.claims,...examples.claims];
const built = 'dist/checks/index.html';
const verify = { skip: !existsSync(file(built)) && !process.env.CI_REQUIRE_DIST };
const strip = (s) => s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();

test('Checks is in Explore and browser audits, with the original URL', verify, () => {
  const page = read(built);
  assert.ok(AUDIT_ROUTES.includes('/checks'));
  const directory = page.match(/<nav[^>]*id="page-directory"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.match(directory, /<a href="\/checks" aria-current="page"[^>]*>\s*<span[^>]*>Checks<\/span>/);
  assert.match(page, /<a href="\/checks"[^>]*>Check-0<\/a>/);
  assert.equal(strip(page.match(/<h1\b[^>]*>.*?<\/h1>/s)[0]), 'Check-0 — Pre-lab testing for biology');
  assert.ok(read('dist/sitemap.xml').includes('/checks</loc>'));
});

test('Pre-lab limits, adverse-first order and evidence denominators stay visible or inspectable without JS',verify,()=>{
  const page = read(built);
  const main = page.split('<main id="main">')[1].split('</main>')[0];
  const intro = main.split('class="machine"')[0].replaceAll('&#39;',"'");
  assert.match(strip(intro), /Pre-lab testing for biology/);
  assert.match(strip(intro), /can’t prove a biological design will work/);
  assert.doesNotMatch(strip(page), /None of OpenIslet(?:['’]|&#39;)s candidate designs has been tested in a wet lab or clinical trial yet/i);
  const [overview, ledger] = main.split('class="container ledger"');
  assert.ok(ledger && overview.includes('How we use Check-0'));
  assert.doesNotMatch(strip(overview), /No release authority|\+0\.00 pp|cannot authorise a release/i);
  assert.ok(main.includes(snapshot.ui_policy_invariants.replay_banner_required));
  assert.ok(main.includes(retros.original_misses_logged + ' original misses permanently logged'));
  assert.match(main,/0 independent wins/);
  assert.doesNotMatch(main, /chip--pass|role="progressbar"|<progress\b|onclick=|javascript:/i);
  const ids = [...main.matchAll(/<section id="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids,['unresolved','missing-withheld','where-models-miss','design-families','exact-transport','refusal-probes']);
  const audit = main.split('id="audit"')[1];
  assert.equal(snapshot.release_authorizing, false);
  assert.equal(snapshot.live_odds_delta_pp, 0);
  assert.equal(snapshot.odds_mutation_permitted, false);
  assert.ok(audit.includes('release_authorizing: false'));
  assert.ok(audit.includes('Change to live computational odds · +' + snapshot.live_odds_delta_pp.toFixed(2) + ' pp'));
  assert.ok(audit.includes('Ring-1 corpus: <b>'+snapshot.study_denominators.ring1_raw_studies+'</b>'));
  assert.ok(audit.includes('(CEG): <b>'+snapshot.study_denominators.ceg_studies+'</b>'));
  for (const curve of retros.transport_model_limitations_and_counterexample.bpr15_equal_half_time_counterexample.curves) {
    assert.ok(main.includes(curve.t90_min.toFixed(2)+' min'));
    assert.ok(main.includes(curve.nadir_mM.toFixed(6)+' mM'));
  }
});

test('Every claim has an editorial summary and a separate, exact, addressable technical record', verify,()=>{
  const page = read(built);
  const details = new Map([...page.matchAll(/<details id="(clm-[^"]+)"[^>]*>([\s\S]*?)<\/details>/g)].map(m=>[m[1],m[2]]));
  assert.equal(cards.length, snapshot.claim_summary_counts.total_claims);
  assert.equal(details.size,cards.length);
  assert.equal((page.match(/ data-claim\b/g) || []).length, cards.length);
  for (const c of cards) {
    const card = details.get(c.claim_id.toLowerCase());
    assert.ok(card, c.claim_id);
    const [summary,record] = card.split('</summary>');
    assert.doesNotMatch(strip(summary), /CLM-|[a-z]_[a-z]|awaiting editorial review/i);
    for (const value of [c.claim_id,c.subject_id,c.run_key,c.assessment_key]) assert.ok(record.includes(value),value);
  }
  for (const miss of retros.original_misses) assert.ok(page.includes(miss.miss_id));
  for (const m of page.matchAll(/href="#([^"]+)"/g)) assert.ok(page.includes('id="'+m[1]+'"'),m[1]);
});

test('The tunnel opens on all eleven stations and reserves the cluster callout for Tissue',verify,()=>{
  const tunnel = read(built).split('id="check-0"')[1].split('</section>')[0];
  assert.match(tunnel,/data-view="overview"/);
  assert.match(tunnel,/<div\b[^>]* data-overview\b[^>]*>\s*<h2[^>]*>Pick a station to explore<\/h2>/);
  assert.match(tunnel,/<button\b[^>]* data-start\b[^>]*>Start with 01/);
  assert.match(tunnel,/<button\b[^>]* data-reset\b[^>]*>Show all 11 stations/);
  const buttons = tunnel.match(/<button\b[^>]* data-station\b[^>]*>/g);
  assert.equal(buttons.length,11);
  buttons.forEach((button,i)=>{
    assert.ok(button.includes('aria-label="'+String(i+1).padStart(2,'0')+' '));
    assert.ok(button.includes('aria-pressed="false"'));
    assert.ok(button.includes('tabindex="'+(i===0 ? 0 : -1)+'"'));
  });
  const readings = tunnel.match(/<div\b[^>]* data-reading\b[^>]*>/g);
  assert.equal(readings.length,11);
  assert.ok(readings.every(panel=>panel.includes(' hidden')));
  const notes = tunnel.split('</svg>')[0].split(/<g\b[^>]* data-note\b/).slice(1);
  assert.equal(notes.length,11);
  assert.ok(notes.every(note=>note.split('>')[0].includes('opacity="0"')));
  assert.deepEqual(notes.map((note,i)=>note.includes('Cluster centre') ? i+1 : null).filter(Boolean),[6]);
  assert.ok(buttons[5].includes('aria-label="06 Tissue"'));
  const guide = tunnel.split('<noscript')[1].split('</noscript>')[0];
  assert.equal((guide.match(/<h3\b/g) || []).length,11);
  assert.equal((guide.match(/<a\b/g) || []).length,11);
});

test('Tube stays continuous in overview, at every station, mid-transition and on small phones',async()=>{
  const result = await build({entryPoints:[fileURLToPath(file('src/components/checks/geometry.ts'))],write:false,bundle:true,format:'esm'});
  const {tube,focus,width,count} = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
  const overview = focus(null);
  assert.equal(count,11);
  assert.deepEqual(overview,Array(count).fill(0));
  for (let i=0; i<count; i++) {
    assert.ok(existsSync(file('public/checks/'+String(i+1).padStart(2,'0')+'.webp')));
    for (const display of [304,344,374,600,1080,1280]) {
      const overviewCells = tube(overview,display).cells;
      assert.ok(overviewCells.every(c=>Math.abs(c.w-(width-32)/count)<1e-6));
      assert.ok(tube(focus(i),display).cells[i].w>overviewCells[i].w);
      for (const next of [focus((i+1)%count),overview]) for (const phase of [0,.25,.5,.75,1]) {
        const {cells,paths} = tube(focus(i).map((v,j)=>v*(1-phase)+next[j]*phase),display);
        assert.ok(Math.abs(cells.at(-1).x+cells.at(-1).w-(width-16)) < 1e-5);
        assert.ok(cells.every(c=>c.w*display/width >= 24));
        assert.ok(cells.every((c,j)=>!j || Math.abs(c.left-cells[j-1].right)<1e-6));
        assert.doesNotMatch(paths.join(''),/NaN|undefined|Infinity/);
      }
    }
  }
});
