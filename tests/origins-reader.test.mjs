import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import { summaries } from '../src/data/origins-summaries.ts';
import { candidates } from '../src/data/origins.ts';
import { claims } from '../src/data/origins-claims.ts';

const candidate=candidates[0];
const file=new URL('../dist/t1d-origins/index.html',import.meta.url);
const built={skip:!process.env.CI_REQUIRE_DIST && !existsSync(file)};

// Keep the evidence previously linked from the two short summaries reachable.
const shortRefs=[
  ['1.1a','1.3a','1.1b','1.7b'],
  ['2.2a','2.2b','2.1b','2.55b'],
  ['3.1a','3.1b'],
  ['4.2a','4.7a','4.19b','4.2b'],
  ['5.1b','5.9a','5.9b'],
  ['6.1a','6.1b'],
];

test('full summaries retain the earlier evidence and uncertainty references',()=>{
  assert.equal(summaries.length,candidate.steps.length);
  for(const [i,row] of summaries.entries()) {
    const items=claims.filter(c=>Number(c.id.split('.')[0])===i+1)
      .flatMap(c=>[...c.for,...c.against,...c.notes]);
    const refs=new Set([...row.paragraphs,row.context].flatMap(p=>p.refs));
    for(const ref of shortRefs[i]) {
      assert.equal(items.filter(item=>item.ref===ref).length,1,ref);
      assert.ok(refs.has('E'+ref),ref);
    }
    assert.ok(existsSync(new URL('../public/origins/step-'+(i+1)+'.webp',import.meta.url)));
  }
});

test('each round pairs the step list with one illustration and judgement per step',built,()=>{
  const doc=parse(readFileSync(file,'utf8'));
  const panels=all(doc,'[data-review-panel]');
  assert.ok(panels.length);
  for(const panel of panels) {
    const ids=candidate.steps.map(s=>candidate.id+'-step-'+s.step);
    assert.equal(all(panel,'.or-overview,.or-views').length,0);
    assert.deepEqual(all(panel,'.or-slots a').map(el=>el.attributes.href),ids.map(id=>'#'+id));
    const [chain]=all(panel,'.og-chain');
    const steps=all(chain,'.og-step');
    assert.deepEqual(steps.map(el=>el.attributes.id),ids);
    for (const [i,step] of steps.entries()) {
      assert.deepEqual(all(step,'.or-question .or-figure').map(el=>el.attributes.src),
        ['/origins/step-'+(i+1)+'.webp']);
    }
    const judgements=all(chain,'#step-assessments [data-rating]');
    assert.equal(judgements.length,ids.length);
    for (const [i,el] of judgements.entries()) {
      const target='#'+candidate.id+'-claim-'+(i+1)+'-review';
      assert.equal(el.attributes.href,target);
      assert.equal(el.attributes.id,candidate.id+'-rating-'+(i+1));
      assert.equal(el.attributes['data-rating'],String(i+1));
      assert.equal(all(el,'.od-line')[0].attributes['data-mark'],
        all(panel,target+' .od-line')[0].attributes['data-mark']);
    }
    const options=all(panel,'.or-index option').map(el=>el.attributes.value);
    assert.deepEqual(options,ids);
    assert.equal(all(panel,'.or-reader').length,ids.length);
    assert.equal(all(panel,'[data-dismiss]').length,ids.length);
    for(const [i,step] of steps.entries()) {
      assert.equal(all(step,'.or-brief,.oc-top').length,0);
      const [summary]=all(step,'.or-full');
      const refs=new Set(all(summary,'a').map(el=>el.attributes.href));
      for(const ref of shortRefs[i]) assert.ok(refs.has('#'+candidate.id+'-finding-'+ref.replace('.','-')),ref);
      const heads=all(step,'.oc-register .oc-head');
      assert.equal(heads.length,1);
      const [head]=heads;
      assert.notEqual(head.attributes['aria-hidden'],'true');
      const count=all(step,'.oc-claim[data-scope="claim"]').length;
      assert.equal(all(head,'.oc-title')[0].attributes['aria-label'],count+' claims in step '+(i+1));
      for(const selector of ['[data-wording]','[data-all-claims]','.oi-sort']) {
        assert.equal(all(head,selector).length,1);
        assert.equal(all(step,selector).length,1);
      }
    }
    const controls=all(panel,'.or-sources').map(el=>el.attributes['aria-controls']);
    assert.deepEqual(controls,all(panel,'.og-finding ul.og-source-list').map(el=>el.attributes.id));
    assert.equal(controls.length,new Set(controls).size);
    assert.equal(controls.length,claims.flatMap(c=>[...c.for,...c.against,...c.notes]).length);
  }
});
