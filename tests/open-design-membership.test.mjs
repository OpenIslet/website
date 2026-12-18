import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openRouteExample as m,openTrackDesignDetails,openTrackArmOdds} from '../src/data/openTrack.ts';
const get=p=>readFileSync(new URL('../src/components/'+p+'.astro',import.meta.url),'utf8');
const keys=['open-s','open-n','open-c','open-mir','open-z','open-g'];
test('Picker, current model and historical tables have different membership',()=>{
  const menu=get('OpenDesignPicker');
  assert.deepEqual(m.rows.map(d=>d.key),keys);
  assert.equal((menu.match(/role="group"/g)||[]).length,2);
  assert.ok(menu.includes('openRouteExample.rows.map')&&menu.includes('data-open-scen="open-m"'));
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
