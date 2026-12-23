// Run the browser controller against an in-memory session, clipboard and draft.
// Only the proposal controls have a DOM double. No provider or network calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const src=join(import.meta.dirname,'../src');
const markup=readFileSync(join(src,'components/origins/Proposal.astro'),'utf8');
const js=(await build({entryPoints:[join(src,'scripts/origins/proposal.ts')],
  bundle:true,write:false,format:'iife',globalName:'controller',platform:'browser'})).outputFiles[0].text;
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const storageKey='openislet.discussion.draft.public-ocp';
const retired='openislet.discussion.draft.origins';
const proposalLine='/openislet share CC-BY-4.0';
const boardURL='https://github.com/example/demo/discussions/4';
const orcid='0000-0001-2345-6789';
const draft={title:'New heading',summary:'New summary',steps:'First\nSecond',test:'A check',links:['https://example.org/reference']};
const mock=data=>({ok:true,json:async()=>data});
const unavailable={ok:false,status:503,json:async()=>({message:'Unavailable'})};
const {prepareProposal}=runInNewContext(js+'\ncontroller',{URL});

class Control {
  children=[]; dataset={}; value=''; classList={toggle(){},remove(){},add(){}};
  constructor(tag) { this.tag=tag; }
  set textContent(value) { this.children=[value]; }
  get textContent() { return this.children.map(c=>typeof c==='string'?c:c.textContent).join(''); }
  get childElementCount() {return this.children.length;}
  get nextElementSibling() {return this.parent.children[this.parent.children.indexOf(this)+1];}
  replaceChildren(...items) {this.children=[];this.append(...items);}
  append(...items) {
    this.children.push(...items);
    for (const child of items) if (typeof child!=='string') child.parent=this;
  }
  remove() {this.parent.children=this.parent.children.filter(child=>child!==this);}
  querySelectorAll(tag) {
    return this.children.flatMap(item=>typeof item==='string'?[]:item.tag===tag?[item]:item.querySelectorAll(tag));
  }
  setAttribute(key,value) {this[key]=value;}
  removeAttribute(key) {delete this[key];}
  addEventListener(event,handler) {this['on'+event]=handler;}
  setCustomValidity(message) { this.validationMessage=message; }
  select() {this.selected=true;}
  toggleAttribute(key,on) {if (on) this[key]=true;else delete this[key];}
  checkValidity() {return true;}
  focus() { this.focusCount=(this.focusCount||0)+1; }
  showModal() {this.open=true;}
  close() {this.open=false;this.onclose?.();}
}

async function browser({prior=draft,hash='',session,bridge,blocked=false,clipboard,orcidEnabled=true}={}) {
  const ids=new Map(Array.from(markup.matchAll(/ id="op-([^"]+)"/g),m=>[m[1],new Control('div')]));
  const get=id=>ids.get(id);
  for (const match of markup.matchAll(/key: '(\w+)', label: '.*?', limit: (\d+)/g)) {
    const field=new Control('input');
    field.dataset.limit=match[2];
    ids.set(match[1],field);
    ids.set(match[1]+'-meter',new Control('span'));
  }
  if (!orcidEnabled) ids.delete('orcid');
  get('dialog').dataset.api='https://example.test';
  const propose=new Control('button');
  const storage=new Map([[retired,JSON.stringify({...draft,title:'Unpublished earlier draft',consent:true,orcid})]]);
  if (prior) storage.set(storageKey,JSON.stringify(prior));
  const copies=[],requests=[],handlers={};
  const window={setTimeout,clearTimeout,addEventListener:(event,handler)=>{handlers[event]=handler;},removeEventListener(){}};
  const context={URL,URLSearchParams,crypto,Event,AbortController,window,location:{hash,pathname:'/t1d-origins',search:''},
    sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>{if (blocked) throw Error();storage.set(key,value);},removeItem:key=>storage.delete(key)},
    navigator:{clipboard:{writeText:clipboard??(async text=>copies.push(text))}},
    document:{createElement:tag=>new Control(tag),getElementById:id=>get(id.slice(3)),
      addEventListener(){},querySelectorAll:selector=>selector==='[data-propose]'?[propose]:[]},
    fetch:async(url,opts)=>{
      requests.push([url,opts.method,opts.body]);
      if (url.endsWith('/session')) return session?session():mock({user:null});
      if (url.endsWith('/bridge?paper=OCP-BOARD')) return bridge?bridge():mock({url:boardURL});
      throw Error('Unexpected request');
    }};
  runInNewContext(js,context);
  context.controller.startProposals(get('dialog'));
  const click=button=>button.onclick({preventDefault(){}});
  if (!hash) click(propose);
  await tick();
  return {get,click,requests,copies,handlers,storage,
    reopen:async()=>{click(get('close'));click(propose);await tick();},
    toggle:id=>{const input=get(id);input.checked=!input.checked;input.onchange();},
    preview:async()=>{get('form').onsubmit({preventDefault(){}});await tick();}};
}

test('the public handoff explicitly identifies the author action and uses no web submission route',()=>{
  assert.match(markup,/Anyone can read your proposal immediately on GitHub/);
  assert.match(markup,/top-level comment/);
  assert.match(markup,/checks?|review/i);
  assert.match(markup,/CC BY 4\.0/);
  assert.match(markup,/id="op-transfer"[^>]*readonly/);
  assert.match(markup,/id="op-github"[^>]*rel="noopener noreferrer nofollow"[^>]*hidden/);
  assert.doesNotMatch(markup,/\bprivate(ly)?\b|\s(?:form)?action=|my proposals|review-proposals/i);
});

test('drafting needs no login and the GitHub handoff uses only safe lookups and the clipboard',async()=>{
  const b=await browser({hash:'#propose'});
  assert.ok(b.get('dialog').open);
  await b.preview();
  assert.equal(b.get('github').href,boardURL);
  assert.equal(b.get('github').hidden,false);
  assert.equal(b.get('consent').disabled,false);
  assert.equal(b.get('example').querySelectorAll('h3')[0].textContent,draft.title);
  assert.equal(b.get('example').querySelectorAll('h4').length,4);
  const text=b.get('transfer').value;
  for (const field of Object.values(draft)) assert.ok(text.includes(String(field)));
  assert.doesNotMatch(text,/\/openislet|ORCID/);
  await b.click(b.get('send'));
  assert.deepEqual(b.copies,[text]);
  b.toggle('consent');
  assert.match(b.get('status').textContent,/Copy the updated/);
  await b.click(b.get('send'));
  assert.deepEqual(b.copies,[text,text+'\n\n'+proposalLine]);
  assert.match(b.get('status').textContent,/post it yourself/);
  assert.deepEqual(b.requests,[
    ['https://example.test/api/discussion/session','GET',undefined],
    ['https://example.test/api/discussion/bridge?paper=OCP-BOARD','GET',undefined],
  ]);
  assert.equal(b.get('github').href,boardURL);
});

test('the proposal body has exactly one optional sharing line with no implicit AI or cross-post grant',()=>{
  const raw={...draft,links:['doi: 10.1234/abc'],consent:true,ai:true,orcid};
  const plain=prepareProposal(raw,false);
  assert.match(plain,/^## New heading\n\n/);
  assert.ok(plain.includes('https://doi.org/10.1234/abc'));
  assert.doesNotMatch(plain,/ORCID|\/openislet/i);
  assert.equal(prepareProposal(raw,true),plain+'\n\n'+proposalLine);
  assert.ok(prepareProposal(raw,true,orcid).includes('https://orcid.org/'+orcid));
  assert.throws(()=>prepareProposal(raw,true,'unknown'),/ORCID/);
  for (const field of ['title','summary','steps','test']) {
    for (const value of ['\u200b','Text\u202d','Text\n\n'+proposalLine]) {
      assert.throws(()=>prepareProposal({...draft,[field]:value},true));
    }
  }
  for (const title of ['OCP-0001 · reserved','OCP-10000','a\nb','a'.repeat(121)])
    assert.throws(()=>prepareProposal({...draft,title},true));
  for (const steps of ['<!--', '<pre>', '~~~\nIncomplete']) assert.throws(()=>prepareProposal({...draft,steps},true));
  for (const links of [[],['10.1234/abc','https://doi.org/10.1234/abc'],['javascript:bad'],['https://user@example.org'],
    ['a','b','c','d','e'].map(x=>'https://example.org/'+x)]) assert.throws(()=>prepareProposal({...draft,links},true));
});

test('retired drafts are never loaded, copied or silently migrated',async()=>{
  const b=await browser({prior:null});
  assert.equal(b.get('title').value,'');
  assert.ok(b.storage.has(retired));
  assert.equal(b.storage.has(storageKey),false);
  assert.deepEqual(b.copies,[]);
  assert.equal(b.get('links').querySelectorAll('input').length,1);
});

test('stored opt-ins are ignored and editing, closing and reopening always reset sharing',async()=>{
  const b=await browser({prior:{...draft,consent:true,orcid,ai:true},session:()=>mock({user:{orcid}})});
  for (const next of [()=>b.click(b.get('edit')),()=>b.reopen()]) {
    await b.preview();
    assert.equal(b.get('consent').checked,false);
    assert.equal(b.get('orcid').checked,false);
    assert.doesNotMatch(b.get('transfer').value,/ORCID|\/openislet/);
    b.toggle('consent');
    b.toggle('orcid');
    assert.equal(b.get('consent').checked,false);
    assert.ok(b.get('transfer').value.includes(orcid));
    b.toggle('consent');
    await next();
    assert.equal(b.get('transfer').value,'');
    assert.equal(b.get('github').href,undefined);
    b.get('form').oninput();
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  }
});

test('session outage or disabled ORCID does not prevent posting with GitHub credit',async()=>{
  for (const orcidEnabled of [false,true]) {
    const b=await browser({orcidEnabled,session:()=>unavailable});
    await b.preview();
    assert.equal(b.get('github').href,boardURL);
    assert.doesNotMatch(b.get('transfer').value,/ORCID/);
    assert.equal(b.requests.length,orcidEnabled?2:1);
  }
});

test('an unavailable or unsafe GitHub link allows copying without offering and supports retry',async()=>{
  for (const bad of [unavailable,mock({}),mock({url:boardURL+'?body=unexpected'}),mock({url:'https://example.org/discussions/4'})]) {
    let reply=bad;
    const b=await browser({bridge:()=>reply});
    await b.preview();
    assert.equal(b.get('retry').hidden,false);
    assert.equal(b.get('github').hidden,true);
    assert.equal(b.get('github').href,undefined);
    assert.equal(b.get('consent').disabled,true);
    assert.match(b.get('offer').textContent,/unavailable/i);
    await b.click(b.get('send'));
    assert.doesNotMatch(b.copies[0],/\/openislet/);
    reply=mock({url:boardURL});
    b.click(b.get('retry'));
    await tick();
    assert.equal(b.get('github').href,boardURL);
    assert.equal(b.get('consent').disabled,false);
    assert.equal(b.get('consent').checked,false);
  }
});

test('a stale GitHub check cannot change a newer preview or its explicit consent',async()=>{
  const wait=Promise.withResolvers();
  let reply=wait.promise;
  const b=await browser({bridge:()=>reply});
  await b.preview();
  assert.equal(b.get('consent').disabled,true);
  b.click(b.get('edit'));
  reply=mock({url:boardURL});
  await b.preview();
  b.toggle('consent');
  wait.resolve(unavailable);
  await tick();
  assert.equal(b.get('github').href,boardURL);
  assert.equal(b.get('consent').checked,true);
  assert.ok(b.get('transfer').value.endsWith(proposalLine));
});

test('clipboard denial selects the exact handoff and storage failure keeps writing in memory',async()=>{
  const b=await browser({blocked:true,clipboard:async()=>{throw Error('blocked');}});
  b.get('title').value='Revised heading';
  b.get('form').oninput();
  assert.match(b.get('draft').textContent,/Storage unavailable/);
  await b.preview();
  await b.click(b.get('send'));
  assert.equal(b.get('raw').open,true);
  assert.equal(b.get('transfer').selected,true);
  assert.match(b.get('transfer').value,/^## Revised heading/);
  assert.match(b.get('status').textContent,/manually/);
});

test('account changes clear optional credit and consent, logout also clears the active draft',async()=>{
  let user={orcid};
  const b=await browser({session:()=>mock({user})});
  await b.preview();
  b.toggle('orcid');
  b.toggle('consent');
  user=null;
  b.handlers['oi-discussion-session']({detail:{}});
  await tick();
  assert.equal(b.get('byline').hidden,true);
  assert.equal(b.get('consent').checked,false);
  assert.doesNotMatch(b.get('transfer').value,/ORCID|\/openislet/);
  b.handlers['oi-discussion-session']({detail:{logout:true}});
  assert.equal(b.get('dialog').open,false);
  assert.equal(b.get('transfer').value,'');
  assert.equal(b.storage.has(storageKey),false);
});

test('discarding a draft is reversible until confirmed',async()=>{
  const b=await browser();
  b.click(b.get('discard'));
  b.click(b.get('keep'));
  assert.equal(b.get('title').value,draft.title);
  b.click(b.get('discard'));
  b.click(b.get('clear'));
  assert.equal(b.get('title').value,'');
  assert.equal(b.storage.has(storageKey),false);
});

test('proposal field borders have at least 3:1 contrast on white',()=>{
  const css=readFileSync(join(src,'styles/origins-proposal.css'),'utf8');
  const hex=css.match(/#op-dialog :is\(input:not[^}]*?border: 1px solid #([a-f\d]{6});/i)[1];
  const [r,g,b]=hex.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const ratio=1.05/(.2126*r+.7152*g+.0722*b+.05);
  assert.ok(ratio>=3,hex+' contrast '+ratio.toFixed(2));
});
