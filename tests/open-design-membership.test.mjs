import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openRouteExample as m,openTrackDesignDetails,openTrackArmOdds} from '../src/data/openTrack.ts';
const get=p=>readFileSync(new URL('../src/components/'+p+'.astro',import.meta.url),'utf8');
const keys=['open-s','open-n','open-c','open-mir','open-z','open-g'];
test('Picker, historical route model and specification tables have different membership',()=>{
  const menu=get('OpenDesignPicker');
  assert.deepEqual(m.rows.map(d=>d.key),keys);
  assert.equal((menu.match(/role="group"/g)||[]).length,2);
  assert.ok(menu.includes('primaryRows(openRouteExample.rows)')&&menu.includes('primary.map')&&menu.includes('data-open-scen="open-c"')&&menu.includes('data-open-scen="open-m"'));
  assert.deepEqual(openTrackArmOdds.map(d=>d.id).sort(),keys.slice(0,5).sort());
  assert.deepEqual(openTrackDesignDetails.map(d=>d.id).sort(),[...keys.slice(0,5),'open-m'].sort());
  assert.equal(openTrackDesignDetails.find(d=>d.id==='open-mir').shortLabel,'Open-R');
  assert.equal(m.rows.find(r=>r.held).id,'Auto-GINS-Open');
  const compare=get('OpenDesignComparison');
  assert.ok(compare.includes('openRouteExample.rows.map')&&compare.includes('class="regional"'));
  for(const page of [menu,compare,get('OpenConceptBlueprint')]) assert.ok(page.includes('Early concept · on hold'));
});
test('Seven independent drawings and legacy R / G selectors',()=>{
 const draw=get('WiderAccessFigure'), symbols=get('WiderAccessSymbols');
 for(const key of [...keys,'open-m'])assert.ok(draw.includes("'"+key+"'"));
 for(const [legacy,alias] of [['o-mir-open','open-mir'],['open-r','open-mir'],['auto-gins-open','open-g']])assert.ok(draw.includes("['"+legacy+"', '"+alias+"']"));
 assert.doesNotMatch(draw,/STAGED_META|data-staged-proxy/);
 for(const k of ['gastric-art','mir-art','endo-art']) {
  assert.ok(symbols.includes('id="'+k+'"'));
  assert.ok(get('OpenDesignComparison').includes('#'+k));
 }
 assert.match(get('OpenConceptBlueprint'),/without using pluripotent stem cells/);
});
test('New estimates cannot silently become earlier model values',()=>{
 assert.deepEqual(m.rows.map(row=>row.singlePct.toFixed(2)),['57.71','55.29','53.16','52.89','49.87','49.55']);
 assert.equal(m.switchGain.toFixed(2),'1.25');
 assert.deepEqual([m.central,m.strict],[0.25,0.50]);
 const panel=get('OpenTrack').split('<div class="card ot-sum">')[1].split('<style>')[0];
 assert.doesNotMatch(panel,/\b\d+(?:\.\d+)?%/);
 assert.match(panel,/whole-mask product pairs/);
 assert.match(panel,/fixed-route counterexample/);
 assert.match(panel,/stricter assumptions, 2 of 39/);
 assert.ok(panel.includes('Both estimates assume all six routes are available'));
 assert.ok(panel.includes('The earlier five-design model used four routes'));
});

import {primaryRows,primaryWithoutG} from '../src/data/primaryPathway.ts';
test('Primary D includes held G and provisional Z, excluding C and M',()=>{
 const group=primaryRows(m.rows);
 assert.deepEqual(group.map(x=>x.key),['open-s','open-n','open-mir','open-z','open-g']);
 assert.deepEqual(group.filter(x=>x.held).map(x=>x.key),['open-g']);
 assert.deepEqual(primaryWithoutG,['open-s','open-n','open-mir','open-z']);
 assert.throws(()=>primaryRows(m.rows.filter(d=>!d.held)));
 assert.throws(()=>primaryRows(m.rows.map(d=>({...d,held:false}))));
 assert.throws(()=>primaryRows(m.rows.map(d=>d.key==='open-z'?{...d,id:'Arm-Z-Open-EP'}:d)));
 const scenarios=JSON.parse(readFileSync(new URL('../src/data/success-probability.json',import.meta.url),'utf8')).portfolioScenarios;
 assert.equal(scenarios.primaryOpenPathwayZeroLifelongIsPct,92.68);
 assert.equal(scenarios.primaryOpenPathwayExOpenGPct,92.37);
 const animation=get('RouteExplorer'),markup=get('OpenTrack');
 assert.match(animation,/primaryRows\(openRouteExample.rows\)/);
 assert.match(animation,/Five designs and four hurdles/);
 assert.deepEqual(group.map(d=>d.name),['Open-S','Open-N','Open-R','Open-Z','Open-G']);
 assert.ok(animation.includes('data-name={d.name}'));
 assert.ok(animation.includes("{d.name}{d.key==='open-z' && <small>Model variant</small>}"));
 assert.match(markup,/The Open-Z row uses a provisional variant/);
 assert.doesNotMatch(animation,/['"](?:[Pp]rovisional )?Z['"]|<Fragment>Z</);
 assert.match(markup,/followed by planned complete withdrawal — <strong>no lifelong anti-rejection drugs<\/strong>/);
 assert.doesNotMatch(markup,/model considers four cell designs|pairing four zero-licence Open designs/);
});

test('Odds opens with the model question and keeps treatment assumptions accessible',()=>{
 const markup=get('OpenTrack');
 const opening=markup.split('id="primary-open-pathway"')[1].split('<details')[0];
 assert.match(opening,/What are the odds that <strong>at least one of five cell designs<\/strong> can clear all four hurdles/);
 assert.match(opening,/of modelled scenarios/);
 assert.match(opening,/Four designs without Open-G <strong>\{primaryExcludingG\}%/);
 assert.match(markup,/primaryExcludingG = oddsPortfolioScenarios\.primaryOpenPathwayExOpenGPct\.toFixed\(2\)/);
 assert.match(opening,/Open-G, which is on hold/);
 assert.match(opening,/Untested in a lab — not a cure rate/);
 assert.doesNotMatch(opening,/immunosuppress|anti-rejection|calm the immune system/i);
 const assumptions=markup.split('id="primary-assumptions"')[1].split('</details>')[0];
 assert.match(assumptions,/followed by planned complete withdrawal — <strong>no lifelong anti-rejection drugs<\/strong>/);
 assert.match(assumptions,/short course of anti-rejection \(immune-calming\) drugs around the time of transplant/);
 assert.match(assumptions,/safely stop taking them and stay off them is unknown/);
 assert.ok(markup.indexOf('id="primary-assumptions"')<markup.indexOf('<RouteExplorer />'));
 assert.ok(markup.indexOf('<RouteExplorer />')<markup.indexOf('id="compare-pathways"'));
});

test('Reference animation follows both route groups of the six-design comparison',async()=>{
 const {referenceRows} = await import('../src/data/referenceRoutes.ts');
 const registry=JSON.parse(readFileSync(new URL('../public/downloads/data/protocols/blueprint_spec_registry.json', import.meta.url),'utf8'));
 const ref=registry.design_catalog.reference_track;
 const original=[...ref.core_3,...ref.staged_3];
 assert.deepEqual(referenceRows.map(r=>r.key),['A','B','X','Y','D1','Z']);
 for (const row of referenceRows) {
   const entry=original.find(r=>r.selector===row.key);
   assert.equal(row.name,'Design '+entry.canonical_id);
   assert.equal(row.home,entry.home_route);
   assert.deepEqual([row.home,row.alternate].sort(),[...entry.allowed_routes].sort());
   assert.equal(referenceRows[row.backup].home,row.alternate);
   assert.equal(row.singlePct,undefined);
 }
 assert.ok(get('Odds').includes('<RouteExplorer reference />'));
 assert.ok(get('RouteExplorer').includes('Design C joined the Reference group after this six-design comparison'));
});
