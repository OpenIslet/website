import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parse} from 'ultrahtml';
import {querySelectorAll as all} from 'ultrahtml/selector';
const dir=new URL('../',import.meta.url);
const read=src=>readFileSync(new URL(src,dir),'utf8');
const exists=src=>existsSync(new URL(src,dir));
const built={skip:!process.env.CI_REQUIRE_DIST && !exists('dist/contributions/index.html')};
const board=()=>parse(read('dist/contributions/index.html'));
const vals=(node,select,field)=>all(node,select).map(v=>v.attributes[field]);
test('all real contributor and IIP deep links survive the new project filters',built,()=>{
  const doc=board(), raw=JSON.parse(read('src/data/contributions.json'));
  const ids=vals(doc,'[id]','id');
  for(const id of [...new Set(raw.map(r=>r.contributor.handle)),...raw.map(r=>r.id.toLowerCase())]){
    assert.equal(ids.filter(k=>k===id).length,1,id);
  }
  assert.equal(all(doc,'#example .crow').length,0);
  assert.equal(all(doc,'#rows [data-choice]').length,0);
  for(const ref of vals(doc,'a[href]','href').filter(k=>k.startsWith('#')))assert.ok(ids.includes(ref.slice(1)),ref);
});
test('the two collections are separate and print files exist in three sizes',built,()=>{
  const doc=board();
  if(!all(doc,'#origins-badges').length)return;
  assert.equal(all(doc,'#islet-badges li').length,4);
  assert.equal(all(doc,'#art-view [data-sheet]').length,4);
  const links=vals(doc,'#origins-badges a[data-art]','href');
  assert.equal(new Set(links).size,4);
  for(const link of links)for(const width of [152,540,1600]){
    const name=link.replace('1600.webp',width+'.webp');
    assert.ok(exists('dist'+name),name);
  }
});
test('existing-candidate comment paths never open a new candidate proposal',built,()=>{
  if(!exists('dist/t1d-origins/index.html'))return;
  const doc=parse(read('dist/t1d-origins/index.html'));
  if(!all(doc,'#reader-discussion').length)return;
  assert.deepEqual(vals(doc,'#contribute button[data-start-contribution]','data-discuss-kind'),['finding','verification','correction','question']);
  assert.equal(all(doc,'#contribute button[data-propose]').length,0);
  assert.equal(all(doc,'#how-it-works button[data-propose]').length,1);
});
