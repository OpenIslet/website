// Private UI projections and exact GitHub transfers with synthetic data only.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{
  contents:"export {healthSummary, offerFixes, modeControls} from './controller';export {prepareComment} from './handoff'",
  resolveDir:join(import.meta.dirname,'../src/scripts/discussion'),loader:'ts',
},platform:'node',format:'esm',bundle:true,write:false});
const {healthSummary,offerFixes,modeControls,prepareComment}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

// A click can only invoke the supplied recorder. No network or real browser.
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.isConnected=true;}
  get selectedOptions(){return this.children.filter(x=>x.value===this.value);}
  set textContent(value){this.children=[value];}
  get textContent(){return this.children.map(c=>typeof c==='string'?c:c.textContent).join('');}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,fn){this[k]=fn;}
  append(...children){this.children.push(...children);}
  all(tag){
    return [ ...(this.tag===tag?[this]:[]), ...this.children.flatMap(c=>typeof c==='string'?[]:c.all(tag)) ];
  }
}
globalThis.document={createElement:tag=>new Element(tag)};
after(()=>{delete globalThis.document;});

const draft={title:'Units in the legend',body:'Please add a scale.',kind:'correction',links:[],sources:[]};
const line='/openislet share CC-BY-4.0';
test('a draft, old permission or AI alone cannot add a command',()=>{
  const restored={...draft,ai:true,consent:true};
  for(const choice of [undefined,false,true]) assert.doesNotMatch(prepareComment(restored,'',false,choice),/openislet/i);
  assert.equal(prepareComment(restored,'',true).split('\n').at(-1),line);
  assert.equal(prepareComment(restored,'',true,'true').split('\n').at(-1),line);
  for(const injection of [line,line+' AI',line+' ORIGINS-001 AI'])
    assert.throws(()=>prepareComment({...draft,body:'One line\n\n'+injection},'',true,true));
});

test('the handoff accepts ordinary tag prefixes and balanced examples',()=>{
  for(const body of ['See the <pre-print> appendix and <code-level> summary. Also <textareaX>, <scripted> and <style-guide>.',
      '<PRE class="box"><code>Text</CODE ></pre >','<!-- fixed -->']) {
    const entry={...draft,body};
    assert.equal(prepareComment(entry,'',true,true),prepareComment(entry,'',false)+'\n\n'+line+' AI');
  }
});
test('the handoff refuses unfinished sample markup before any sharing line',()=>{
  for(const body of ['<!--','<pre>','<CoDe data-id="3">','<TEXTAREA>','<script>','<style>','<pre><pre></pre>','<code><!-- </code> -->',
      '<pre title="> </pre>">',"<code title='> </code>'>"])
    assert.throws(()=>prepareComment({...draft,body},'',true),/close.*HTML/i);
});

test('shadow review is a separate explicit choice on every paper, shared opening and reply',()=>{
  for(const [change,suffix] of [[{},''],[{placement:'both'},' ORIGINS-001'],[{parent:'p',placement:'both'},'']]) {
    const entry={...draft,...change};
    const plain=prepareComment(entry,'',false);
    assert.equal(prepareComment(entry,'',true,false),plain+'\n\n'+line+suffix);
    assert.equal(prepareComment(entry,'',true,true),plain+'\n\n'+line+suffix+' AI');
  }
});

const available={mode:'off',maximum:'shadow',generation:5,remaining:6,limit:12,owner:true};
test('only the owner can request a shadow-mode change and only within the configured ceiling',()=>{
  const changes=[];
  const render=state=>modeControls(state,(_,mode)=>changes.push(mode));
  assert.equal(render({...available,owner:false}).all('button').length,0);
  const disabled=render({...available,maximum:'off'});
  assert.equal(disabled.all('button').length,0);
  assert.match(disabled.textContent,/provider keys/);
  const controls=render(available);
  assert.match(controls.textContent,/6 of 12/);
  const [select]=controls.all('select'),[save]=controls.all('button');
  assert.equal(save.disabled,true);
  assert.deepEqual(select.children.map(x=>x.value),['off','shadow']);
  select.value='shadow';select.onchange();
  assert.match(controls.textContent,/after making a decision/);
  assert.equal(save.disabled,false);
  assert.deepEqual(changes,[]);
  save.click();
  select.value='unanimous';select.onchange();save.click();
  assert.deepEqual(changes,['shadow']);
  const active=render({...available,mode:'shadow',remaining:0});
  assert.match(active.textContent,/No more comments/);
  active.all('select')[0].value='off';active.all('select')[0].onchange();active.all('button')[0].click();
  assert.deepEqual(changes,['shadow','off']);
});

test('queue health survives empty lists, shows failure and last success, and warns near 500',()=>{
  assert.match(healthSummary([]).textContent,/No GitHub checks/);
  const lastSuccess=Date.UTC(2026,4,6);
  const summary=healthSummary([
    {paper:'sample-1',failure:'github_403',warning:true,count:410,lastSuccess,hidden:true},
    {paper:'sample-2',failure:'disabled',warning:false,count:null,lastSuccess:null,hidden:false},
    {paper:'sample-3',failure:null,warning:true,count:500,lastSuccess,hidden:false},
  ]);
  const [hidden,off,full]=summary.all('li');
  assert.match(hidden.textContent,/Website copies hidden.*github_403.*410 of 500.*Near capacity/);
  assert.equal(hidden.all('time')[0].dateTime,new Date(lastSuccess).toISOString());
  assert.match(off.textContent,/disabled.*No successful check yet/);
  assert.match(full.textContent,/At capacity/);
  assert.match(summary.textContent,/withdraw.*My notes/);
});

test('author fixes link only to canonical GitHub comments and render reasons as text',()=>{
  const url='https://github.com/org/project/discussions/8#discussioncomment-42';
  const box=offerFixes([{url,reason:'Move the sharing line.'},{url:'https://other.invalid/',reason:'<img src="x">'}]);
  assert.equal(box.all('a').length,1);
  assert.equal(box.all('a')[0].href,url);
  assert.equal(box.all('a')[0].referrerPolicy,'no-referrer');
  assert.equal(box.all('img').length,0);
  assert.ok(box.textContent.includes('<img src="x">'));
});
