// Exercise the actual author form with a small in-memory DOM. No credentials,
// network, Web Worker, real GitHub discussion or persistent storage involved.
import {test, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:"export {composer} from './composer';export {content} from './display';export {prepareComment} from './handoff';",
  resolveDir:join(import.meta.dirname,'../src/scripts/discussion'),loader:'ts'},platform:'node',format:'esm',bundle:true,write:false});
const {composer,content,prepareComment}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

class Field {
  constructor(tag) { this.localName=tag; this.dataset={}; this.className=''; this.value=''; this.childNodes=[]; this.classList={toggle(){}}; }
  set textContent(t) { this.childNodes=[t]; }
  get textContent() { return this.childNodes.map(n=>typeof n==='string'?n:n.textContent).join(''); }
  append(...nodes) { this.childNodes.push(...nodes); }
  replaceChildren(...nodes) { this.childNodes=nodes; }
  setAttribute(key,val) { this[key]=val; }
  all(name) {
    const found=this.localName===name||this.className.split(' ').includes(name)?[this]:[];
    return found.concat(this.childNodes.flatMap(n=>typeof n==='string'?[]:n.all(name)));
  }
  querySelector(tag) { return this.all(tag)[0]; }
  reset() {} add() {} focus() {} setSelectionRange() {}
  addEventListener(key,handler) { this[key]=handler; }
  setCustomValidity(value) { this.error=value; }
  reportValidity() { return !field('rd-body').error && !field('rd-subject').error; }
}
const fields=new Map();
const field=id=>{
  if (!fields.has(id)) fields.set(id,new Field('div'));
  return fields.get(id);
};
globalThis.document={createElement:tag=>new Field(tag),getElementById:field,querySelectorAll:()=>[]};
globalThis.window={addEventListener(){},removeEventListener(){}};
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{setItem(){},removeItem(){}}});
globalThis.CSS={supports:()=>true};
globalThis.Option=class {};
after(()=>{ for (const key of ['window','document','sessionStorage','CSS','Option']) delete globalThis[key]; });

function setup(extra={},surface) {
  fields.clear();
  const paper='OI-RES-003';
  const editor=composer(paper,surface);
  field('rd-section').selectedOptions=[{text:'↳ Appendix'}];
  editor.open({paper,kind:'question',title:'A new idea',body:'Compare [1] with https://example.org/b.',refs:[
    {label:'Table',url:'doi:10.1234/sample',type:'data'},
    {label:'',url:'https://example.org/b',type:'note'},
  ],...extra});
  editor.preview();
  return {editor,box:field('rd-example')};
}

test('the preview uses the imported text, section, numbered sources and safe GitHub renderer',()=>{
  const {editor,box}=setup({section:'appendix',locator:'Table 2'});
  const draft=editor.note();
  const text=prepareComment(draft,editor.sectionTitle,false);
  for (const ai of [true,false]) {
    const offered=prepareComment(draft,editor.sectionTitle,true,ai);
    assert.equal(offered.slice(0,offered.lastIndexOf('\n')).trimEnd(),text);
  }
  assert.match(text,/^## A new idea\n\nResearch question · Appendix · Table 2/);
  const [rendered]=box.all('rd-body');
  assert.ok(rendered.textContent.includes('Research question · Appendix · Table 2'));
  assert.equal(box.all('rd-reference').length,0);
  assert.equal(box.all('rd-sources').length,0);
  assert.equal(box.all('rd-citation').length,0);
  assert.ok(rendered.textContent.includes('[1] Table — https://doi.org/10.1234/sample'));
  assert.ok(rendered.textContent.includes('[2] https://example.org/b'));
  assert.deepEqual(rendered.all('a').map(a=>a.href),['https://example.org/b','https://doi.org/10.1234/sample','https://example.org/b']);
  for (const a of rendered.all('a')) assert.equal(a.rel,'noopener noreferrer nofollow');
  const imported=content({paper:draft.paper,title:'A new idea',body:text.split('\n').slice(1).join('\n').trim(),links:[],githubOrigin:true},'/sample','h3');
  assert.equal(rendered.textContent,imported.textContent);
  assert.match(box.textContent,/Your GitHub post/i);
  assert.doesNotMatch(box.textContent,/if approved|sharing line|Added to your post/i);
  assert.equal(editor.consent.checked,false);
});

test('a shared suggestion has one title and one context line, never the permission line',()=>{
  const {box}=setup({kind:'correction',locator:'ORIGINS-001 · Suggested change',body:'<img src=x> **One**',refs:[]},'ORIGINS-001');
  const [rendered]=box.all('rd-body');
  assert.equal(rendered.textContent,'A new ideaORIGINS-001 · Suggested change<img src=x> One');
  assert.equal(rendered.all('img').length,0);
  assert.equal(rendered.all('strong').length,1);
  assert.doesNotMatch(box.textContent,/\/openislet|CC-BY/);
});

test('responses keep their own heading without a spurious contribution type',()=>{
  const {box}=setup({parent:'root',parentTitle:'First note',body:'A short reply',refs:[]});
  assert.equal(box.all('rd-body')[0].textContent,'A new ideaA short reply');
});

test('a reserved line clears an older preview and leaves editing available',()=>{
  const {editor,box}=setup();
  field('rd-body').value='Please check.\n/openislet share CC-BY-4.0';
  editor.preview();
  assert.equal(box.all('rd-body').length,0);
  assert.doesNotMatch(box.textContent,/A new idea/);
  assert.equal(editor.note().body,field('rd-body').value);
});

test('the visible preview calls out each added line and clears them when unchecked',()=>{
  const {editor,box}=setup({},'ORIGINS-001');
  editor.preview(null,'0000-0000-0000-0000',true,true);
  const footer=field('rd-added');
  assert.match(footer.textContent,/Added to your post/);
  assert.doesNotMatch(box.textContent,/Added to your post|CC-BY|ORCID/);
  assert.deepEqual(footer.all('code').map(c=>c.textContent),[
    'ORCID iD · https://orcid.org/0000-0000-0000-0000','/openislet share CC-BY-4.0 ORIGINS-001 AI',
  ]);
  assert.doesNotMatch(box.all('rd-body')[0].textContent,/ORCID|CC-BY/);
  editor.preview(null,undefined,true,false);
  assert.deepEqual(footer.all('code').map(c=>c.textContent),['/openislet share CC-BY-4.0 ORIGINS-001']);
  editor.preview();
  assert.equal(footer.textContent,'');
  assert.doesNotMatch(box.textContent,/ORCID|CC-BY/);
});

test('a step-specific issue needs no fix or supporting link, and keeps its target through preview and recovery',()=>{
  const locator='ORIGINS-001 · Step 2 · Example';
  const {editor,box}=setup({},'ORIGINS-001');
  editor.open(undefined,undefined,locator,'issue');
  assert.equal(field('rd-kind').value,'issue');
  assert.equal(field('rd-writing').textContent,'Report an issue');
  assert.match(field('rd-tip').textContent,/don’t need to propose a fix/);
  field('rd-outline').onclick();
  assert.deepEqual(field('rd-body').value.trim().split(/\n+/),['## Where I spotted the issue','## What seems wrong']);
  field('rd-subject').value='Source link';
  field('rd-body').value='The link returns a 404.';
  field('rd-form').input({target:field('rd-body')});
  assert.equal(editor.validate(),true);
  const saved=editor.restore();
  editor.open(saved);
  const draft=editor.note(), text='## Source link\n\nIssue found · '+locator+'\n\nThe link returns a 404.';
  assert.equal(draft.kind,'issue');
  assert.deepEqual(draft.links,[]);
  assert.equal(prepareComment(draft,'',false),text);
  assert.equal(prepareComment(draft,'',true),text+'\n\n/openislet share CC-BY-4.0 ORIGINS-001');
  editor.preview();
  assert.equal(box.all('rd-body')[0].textContent,'Source linkIssue found · '+locator+'The link returns a 404.');
  editor.open(undefined,undefined,locator);
  assert.equal(field('rd-kind').value,'context');
});

test('switching from a suggestion removes only the automatic suggestion label',()=>{
  const {editor}=setup({},'ORIGINS-001');
  const kind=field('rd-kind');
  const choose=value=>{kind.value=value; field('rd-form').input({target:kind});};
  editor.open(undefined,undefined,'ORIGINS-001 · Suggested change');
  assert.equal(kind.value,'correction');
  choose('issue');
  assert.equal(editor.note().locator,'ORIGINS-001');
  assert.match(prepareComment(editor.note(),'',false),/Issue found · ORIGINS-001/);
  choose('correction');
  assert.equal(editor.note().locator,'ORIGINS-001 · Suggested change');
  field('rd-locator').value='Figure 6';
  choose('general');
  assert.equal(editor.note().locator,'Figure 6');
  assert.match(prepareComment(editor.note(),'',false),/General comment · Figure 6/);
});

test('general comments work on paper pages and replies omit the contribution type',()=>{
  const {editor,box}=setup({kind:'general',refs:[],body:'I can help check the figures.'});
  assert.equal(editor.note().kind,'general');
  assert.match(box.textContent,/General commentI can help check the figures\./);
  const reply=prepareComment({...editor.note(),parent:'root'},'',true);
  assert.doesNotMatch(reply,/General comment/);
  assert.ok(reply.endsWith('/openislet share CC-BY-4.0'));
});
