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
const pendingKey='openislet.discussion.inflight.public-ocp';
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

async function browser({prior=draft,hash='',session,bridge,blocked=false,clipboard,orcidEnabled=true,post,authorize,loadDraft,resume,uncertain=false,until,fromLink=false}={}) {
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
  if (uncertain) storage.set(pendingKey,'1');
  if (until) storage.set(pendingKey+'.until',String(until));
  if (fromLink) storage.set(storageKey+'.linked','1');
  if (resume) storage.set('openislet.discussion.author-return',JSON.stringify({
    path:'/t1d-origins',message:resume,until:Date.now()+10_000,view:'proposal',
  }));
  const copies=[],requests=[],handlers={},navigation=[],historyCalls=[],events=[],broadcasts=[];
  const timers=new Map();
  const window={setTimeout(fn,ms){timers.set(fn,ms);return fn;},clearTimeout(fn){timers.delete(fn);},addEventListener:(event,handler)=>{handlers[event]=handler;},
    dispatchEvent(event) {events.push(event.type);handlers[event.type]?.(event);return true;},removeEventListener(){}};
  const context={URL,URLSearchParams,crypto,Event,AbortController,AbortSignal,TextEncoder,window,
    BroadcastChannel:class {
      constructor(name){this.name=name;}
      postMessage(value){broadcasts.push([this.name,value]);}
      close(){}
    },
    history:{replaceState(...args){historyCalls.push(args);context.location.hash='';}},
    location:{hash,assign:url=>navigation.push(url),pathname:'/t1d-origins',search:''},
    sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>{if (blocked) throw Error();storage.set(key,value);},removeItem:key=>storage.delete(key)},
    navigator:{clipboard:{writeText:clipboard??(async text=>copies.push(text))}},
    document:{createElement:tag=>new Control(tag),getElementById:id=>get(id.slice(3)),
      addEventListener:(event,handler)=>{handlers[event]=handler;},querySelectorAll:selector=>selector==='[data-propose]'?[propose]:[]},
    fetch:async(url,opts)=>{
      requests.push([url,opts.method,opts.body]);
      if (url.endsWith('/post') && post) return post(JSON.parse(opts.body));
      if (url.endsWith('/draft') && loadDraft) return loadDraft(opts);
      if (authorize && /\/(login|orcid)$/.test(url)) return authorize(url,JSON.parse(opts.body));
      if (url.endsWith('/session')) return session?session():mock({user:null});
      if (url.endsWith('/bridge?paper=OCP-BOARD')) return bridge?bridge():mock({url:boardURL});
      throw Error('Unexpected request');
    }};
  runInNewContext(js,context);
  context.controller.startProposals(get('dialog'));
  const click=button=>button.onclick({preventDefault(){}});
  if (!hash) click(propose);
  await tick();
  return {get,click,requests,copies,handlers,storage,navigation,historyCalls,events,broadcasts,
    elapse:ms=>{for(const [fn,delay] of timers) if(delay<=ms){timers.delete(fn);fn();}},
    fragment:value=>{context.location.hash=value; handlers.hashchange(); return context.location.hash;},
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
  const b=await browser({prior:{...draft,consent:true,orcid,ai:true},session:authorSession});
  for (const next of [()=>b.click(b.get('edit')),()=>b.reopen()]) {
    await b.preview();
    assert.equal(b.get('consent').checked,false);
    assert.equal(b.get('orcid').checked,false);
    assert.doesNotMatch(b.get('transfer').value,/ORCID|\/openislet/);
    b.toggle('consent');
    b.toggle('orcid');
    assert.equal(b.get('consent').checked,true);
    assert.ok(b.get('transfer').value.includes(orcid));
    assert.ok(b.get('transfer').value.endsWith(proposalLine));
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
    assert.equal(b.requests.length,2); // Check posting capability even if ORCID is off.
    assert.equal(b.get('session-status').hidden,false);
    assert.match(b.get('session-status').textContent,/couldn’t check your sign-in.*copy/i);
    assert.equal(b.get('post').hidden,true);
    assert.equal(b.get('manual').open,true);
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
  let user={login:'writer',canPost:true,orcid};
  const b=await browser({session:()=>mock({authorEnabled:true,user})});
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

const authorSession=()=>mock({authorEnabled:true,user:{login:'writer',canPost:true,orcid}});
const signedOut=()=>mock({authorEnabled:true,user:null});
const publicURL=boardURL+'#discussioncomment-445';
const statePrefix='a'.repeat(43);
const keyHash='#ocp-draft='+statePrefix;
const posts=b=>b.requests.filter(([url])=>url.endsWith('/post'));

test('direct posting is off without the author flag and unavailable without a pinned board',async()=>{
  for (const options of [
    {session:()=>mock({user:{login:'writer',canPost:true}})},
    {session:signedOut},
    {session:authorSession,bridge:()=>mock({url:'https://example.org/discussions/4'})},
  ]) {
    const b=await browser(options);
    await b.preview();
    assert.equal(b.get('post').hidden,true);
    assert.equal(b.get('post').disabled,true);
    await b.click(b.get('post'));
    assert.deepEqual(posts(b),[]);
  }
});

test('GitHub authorization is explicit, never includes a draft, and requests author access only when enabled',async()=>{
  for (const enabled of [true,false]) {
    const b=await browser({session:()=>mock({authorEnabled:enabled,user:null}),
      authorize:()=>mock({url:'https://github.com/login/oauth/authorize?state=rdg_'+statePrefix})});
    await b.preview();
    assert.equal(b.get('login').hidden,!enabled);
    assert.equal(b.get('manual').open,!enabled);
    await b.click(b.get('login'));
    if (!enabled) {
      assert.deepEqual(b.navigation,[]);
      assert.equal(b.requests.some(([url])=>url.endsWith('/login')),false);
      continue;
    }
    assert.equal(b.navigation.length,1);
    assert.deepEqual(posts(b),[]);
    const payload=JSON.parse(b.requests.find(([url])=>url.endsWith('/login'))[2]);
    assert.equal(payload.author,true);
    assert.equal(payload.remember,false);
    assert.match(payload.bindingHash,/^[a-f0-9]{64}$/);
    assert.doesNotMatch(JSON.stringify(b.requests),/New heading|New summary|\/openislet share/);
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  }
});

test('ORCID verification reuses the signed-in account with no implicit publishing or inclusion',async()=>{
  const b=await browser({session:()=>mock({authorEnabled:true,user:{login:'writer',canPost:true}}),
    authorize:()=>mock({url:'https://orcid.org/oauth/authorize?state=rdo_'+statePrefix})});
  await b.preview();
  assert.equal(b.get('connect').hidden,false);
  assert.equal(b.get('byline').hidden,true);
  await b.click(b.get('connect'));
  assert.equal(b.navigation.length,1);
  assert.match(b.navigation[0],/^https:\/\/orcid\.org\//);
  assert.equal(b.requests.at(-1)[0],'https://example.test/api/discussion/orcid');
  assert.deepEqual(posts(b),[]);
  assert.doesNotMatch(JSON.stringify(b.requests),/New heading|New summary|\/openislet share/);
});

test('return from login, verification or cancellation restores preview with no posting or consent',async()=>{
  for (const resume of ['Signed in.','Connected.','Sign-in cancelled.']) {
    const b=await browser({hash:'#propose',prior:{...draft,orcid,consent:true},session:authorSession,resume});
    assert.equal(b.get('dialog').open,true);
    assert.equal(b.get('preview-panel').hidden,false);
    assert.equal(b.get('post').hidden,false);
    assert.ok(b.get('notice').textContent.startsWith(resume));
    assert.match(b.get('notice').textContent,/Sharing is off/);
    assert.equal(b.get('consent').checked,false);
    assert.equal(b.get('orcid').checked,false);
    assert.equal(b.storage.has('openislet.discussion.author-return'),false);
    assert.doesNotMatch(b.get('transfer').value,/\/openislet|ORCID/);
    assert.deepEqual(posts(b),[]);
  }
});

test('storage denial blocks OAuth navigation and keeps the proposal copyable',async()=>{
  const b=await browser({session:signedOut,blocked:true});
  await b.preview();
  await b.click(b.get('login'));
  assert.equal(b.navigation.length,0);
  assert.match(b.get('post-error').textContent,/cannot save/);
  assert.equal(b.requests.some(([url])=>url.endsWith('/login')),false);
  await b.click(b.get('send'));
  assert.match(b.copies[0],/New heading/);
});

test('one explicit publish sends the exact approved text once, retains the public link and clears the draft',async()=>{
  const pending=Promise.withResolvers();
  const b=await browser({session:authorSession,post:()=>pending.promise});
  await b.preview();
  assert.match(b.get('account').textContent,/@writer/);
  assert.equal(b.get('post').disabled,false);
  assert.deepEqual(posts(b),[]);
  b.toggle('orcid');
  b.toggle('consent');
  const text=b.get('transfer').value;
  assert.equal(text,prepareProposal(draft,true,orcid));
  const sending=b.click(b.get('post'));
  assert.equal(b.storage.get(pendingKey),'1');
  assert.equal(b.get('post').disabled,true);
  assert.equal(b.get('close').disabled,true);
  await b.click(b.get('post'));
  let prevented=false;
  b.get('dialog').oncancel({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);
  assert.equal(posts(b).length,1);
  const payload=JSON.parse(posts(b)[0][2]);
  assert.match(payload.requestId,/^[a-f0-9]{64}$/);
  assert.deepEqual(payload,{paper:'OCP-BOARD',text,expectedLogin:'writer',orcid,confirmed:true,requestId:payload.requestId});
  pending.resolve(mock({url:publicURL}));
  await sending;
  assert.equal(b.storage.has(pendingKey),false);
  assert.deepEqual(b.events,['oi-ocp-author-used']);
  assert.deepEqual(b.broadcasts,[['openislet.discussion.change','refresh']]);
  assert.equal(b.get('done-link').href,publicURL);
  assert.equal(b.get('done').hidden,false);
  assert.match(b.get('receipt').textContent,/@writer.+review/);
  assert.equal(b.storage.has(storageKey),false);
  assert.equal(b.get('close').disabled,false);
  await b.click(b.get('post'));
  assert.equal(posts(b).length,1);
});

test('GitHub-only direct post omits optional credit and review, even when identity is linked',async()=>{
  const b=await browser({session:authorSession,post:()=>mock({url:publicURL})});
  await b.preview();
  await b.click(b.get('post'));
  const payload=JSON.parse(posts(b)[0][2]);
  assert.equal(payload.orcid,undefined);
  assert.equal(payload.text,prepareProposal(draft,false));
  assert.match(b.get('receipt').textContent,/GitHub alone/);
});

test('identity changes clear consent, block stale publishing during recheck, and display the new account',async()=>{
  let session=authorSession;
  const b=await browser({session:()=>session()});
  await b.preview();
  b.toggle('orcid');
  b.toggle('consent');
  const wait=Promise.withResolvers();
  session=()=>wait.promise;
  b.handlers['oi-discussion-session']({detail:{}});
  assert.equal(b.get('post').disabled,true);
  await b.click(b.get('post'));
  wait.resolve(mock({authorEnabled:true,user:{login:'another',canPost:true,orcid}}));
  await tick();
  assert.match(b.get('account').textContent,/changed/i);
  assert.equal(b.get('post').hidden,true);
  assert.match(b.get('confirm-account').textContent,/@another/);
  await b.click(b.get('post'));
  assert.deepEqual(posts(b),[]);
  await b.click(b.get('confirm-account'));
  assert.match(b.get('account').textContent,/@another/);
  assert.equal(b.get('post').hidden,false);
  assert.equal(b.get('orcid').checked,false);
  assert.equal(b.get('consent').checked,false);
  assert.doesNotMatch(b.get('transfer').value,/\/openislet|ORCID/);
  assert.deepEqual(posts(b),[]);
});

test('expired contributor session forces sign-in again, keeping the draft without either credit or permission',async()=>{
  const b=await browser({session:authorSession,post:()=>({ok:false,status:401,json:async()=>({message:'Sign in again.'})})});
  await b.preview();
  b.toggle('orcid');
  b.toggle('consent');
  await b.click(b.get('post'));
  assert.equal(b.get('login').hidden,false);
  assert.equal(b.get('post').hidden,true);
  assert.equal(b.get('orcid').checked,false);
  assert.equal(b.get('consent').checked,false);
  assert.match(b.get('post-error').textContent,/Sign in again/);
  assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  assert.equal(posts(b).length,1);
});

test('ambiguous failures and mismatched receipts require checking the pinned board, never auto-retry',async()=>{
  for (const result of [unavailable,mock({url:'https://github.com/example/demo/discussions/6#discussioncomment-1'})]) {
    const b=await browser({session:authorSession,post:()=>result});
    await b.preview();
    await b.click(b.get('post'));
    assert.equal(b.get('check-github').href,boardURL);
    assert.equal(b.get('check-github').hidden,false);
    assert.equal(b.get('post').hidden,true);
    assert.equal(b.get('manual').hidden,true);
    await b.click(b.get('post'));
    assert.equal(posts(b).length,1);
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  }
});

test('MCP drafts open as editable text with no account, permission, preview or post inherited',async()=>{
  const b=await browser({prior:null,hash:keyHash,session:authorSession,loadDraft:opts=>{
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.referrerPolicy,'no-referrer');
    assert.deepEqual(JSON.parse(opts.body),{key:statePrefix});
    return mock({draft});
  }});
  assert.deepEqual(b.historyCalls,[[null,'','/t1d-origins']]);
  assert.equal(b.get('form').hidden,false);
  assert.equal(b.get('preview-panel').hidden,true);
  assert.equal(b.get('title').value,draft.title);
  assert.equal(b.get('consent').checked,false);
  assert.equal(b.get('orcid').checked,false);
  assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  assert.deepEqual(posts(b),[]);
  assert.equal(b.copies.length,0);
});

test('MCP replacement requires an explicit choice, preserving the earlier draft on cancellation',async()=>{
  for (const replace of [false,true]) {
    const next={...draft,title:'Different heading'};
    const b=await browser({hash:keyHash,loadDraft:()=>mock({draft:next})});
    assert.equal(b.get('import-choice').hidden,false);
    assert.equal(b.get('panels').inert,true);
    assert.equal(b.get('title').value,draft.title);
    b.click(b.get(replace?'replace':'preserve'));
    assert.equal(b.get('panels').inert,false);
    assert.equal(b.get('preview-panel').hidden,true);
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),replace?next:draft);
    assert.deepEqual(posts(b),[]);
  }
});

test('invalid and expired MCP drafts never overwrite writing or import identity or permission',async()=>{
  for (const reply of [unavailable,mock({draft:{...draft,consent:true}}),mock({draft:{...draft,orcid}}),
    mock({draft:{...draft,summary:'One line\n'+proposalLine}})]) {
    const b=await browser({hash:keyHash,loadDraft:()=>reply});
    assert.equal(b.get('error').hidden,false);
    assert.equal(b.get('panels').inert,false);
    assert.equal(b.get('title').value,draft.title);
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
    assert.deepEqual(posts(b),[]);
  }
});

test('reserved ORCID bylines require the verified opt-in, ordinary references remain usable',()=>{
  for (const field of ['title','summary','steps','test']) {
    for (const byline of ['ORCID iD · https://orcid.org/'+orcid,'  orcid ID· other','Text\n  ORCID iD · arbitrary']) {
      assert.throws(()=>prepareProposal({...draft,[field]:byline},false),/ORCID byline/);
      assert.throws(()=>prepareProposal({...draft,[field]:byline},true,orcid),/ORCID byline/);
    }
  }
  const credited=prepareProposal({...draft,summary:'See https://orcid.org/'+orcid},true,orcid);
  assert.equal(credited.match(/^ORCID iD · /gm).length,1);
});

test('an uncertain POST survives editing, reopening, reload and sign-in until the author checks GitHub',async()=>{
  const b=await browser({session:authorSession,post:()=>unavailable});
  await b.preview();
  await b.click(b.get('post'));
  assert.equal(b.storage.get(pendingKey),'1');
  assert.deepEqual(b.events,['oi-ocp-author-used']);
  assert.deepEqual(b.broadcasts,[['openislet.discussion.change','refresh']]);
  async function verifyHold(view) {
    assert.equal(view.get('warning').hidden,false);
    assert.equal(view.get('checked').checked,false);
    assert.equal(view.get('check-github').href,boardURL);
    assert.equal(view.get('manual').hidden,true);
    assert.equal(view.get('raw').hidden,true);
    assert.equal(view.get('send').disabled,true);
    assert.equal(view.get('post').hidden,true);
    assert.equal(view.get('login').hidden,true);
    await view.click(view.get('post'));
    await view.click(view.get('send'));
    assert.deepEqual(view.copies,[]);
  }
  await verifyHold(b);
  b.click(b.get('edit'));
  b.get('title').value='An edited draft';
  b.get('form').oninput();
  await b.preview();
  await verifyHold(b);
  await b.reopen();
  await b.preview();
  await verifyHold(b);
  assert.equal(posts(b).length,1);
  const after=await browser({session:authorSession,prior:JSON.parse(b.storage.get(storageKey)),
    hash:'#propose',uncertain:b.storage.has(pendingKey),resume:'Signed in.'});
  await verifyHold(after);
  assert.deepEqual(posts(after),[]);
  after.toggle('checked');
  assert.equal(after.get('post').hidden,true);
  assert.equal(after.get('login').hidden,true);
  assert.equal(after.get('manual').open,true);
  await after.click(after.get('login'));
  await after.click(after.get('post'));
  assert.deepEqual(posts(after),[]);
  assert.equal(after.requests.some(([url])=>url.endsWith('/login')),false);
  assert.equal(after.get('manual').hidden,false);
  assert.equal(after.get('raw').hidden,false);
  await after.click(after.get('send'));
  assert.equal(after.copies.length,1);
  assert.match(after.copies[0],/An edited draft/);
  after.click(after.get('edit'));
  after.click(after.get('discard'));
  after.click(after.get('clear'));
  assert.equal(after.storage.has(pendingKey),false);
});

test('a definite rejection spends the one-shot permission without inventing a pending post',async()=>{
  const b=await browser({session:authorSession,post:()=>({ok:false,status:429,json:async()=>({message:'Please wait.'})})});
  await b.preview();
  await b.click(b.get('post'));
  assert.equal(b.storage.has(pendingKey),false);
  assert.equal(b.get('warning').hidden,true);
  assert.equal(b.get('post').hidden,true);
  assert.equal(b.get('login').hidden,false);
  assert.equal(b.get('manual').hidden,false);
  assert.deepEqual(b.events,['oi-ocp-author-used']);
  assert.deepEqual(b.broadcasts,[['openislet.discussion.change','refresh']]);
  assert.match(b.get('post-error').textContent,/wait/);
  await b.click(b.get('post'));
  assert.equal(posts(b).length,1);
});

test('M1, M6, L9: replacing a draft keeps a lost-response hold, displays the incoming title and carries the source notice through reload', async()=>{
  const next={...draft,title:'Another draft'};
  const b=await browser({hash:keyHash,uncertain:true,session:authorSession,loadDraft:()=>mock({draft:next})});
  assert.match(b.get('replace-question').textContent,/Another draft/);
  assert.equal(b.get('panels').inert,true);
  assert.equal(b.get('panels').hidden,true);
  b.click(b.get('replace'));
  assert.equal(b.get('panels').hidden,false);
  assert.equal(b.get('linked-origin').hidden,false);
  assert.equal(b.get('edit-hold').hidden,false);
  assert.equal(b.storage.get(storageKey+'.linked'),'1');
  assert.equal(b.storage.get(pendingKey),'1');
  await b.preview();
  assert.equal(b.get('linked-confirm').hidden,false);
  assert.equal(b.get('warning').hidden,false);
  b.toggle('checked');
  b.toggle('consent');
  await b.click(b.get('post'));
  assert.deepEqual(posts(b),[]);
  const restored=await browser({prior:next,fromLink:true,hash:'#propose',resume:'Signed in.',session:authorSession});
  assert.equal(restored.get('linked-confirm').hidden,false);
  restored.click(restored.get('edit'));
  assert.equal(restored.get('linked-origin').hidden,false);
  restored.click(restored.get('clear'));
  assert.equal(restored.get('linked-origin').hidden,true);
  assert.equal(restored.storage.has(storageKey+'.linked'),false);
});

test('H2: a legacy hold is time-limited and an expired hold cannot force manual posting',async()=>{
  const legacy=await browser({uncertain:true,session:authorSession});
  assert.ok(Number(legacy.storage.get(pendingKey+'.until'))>Date.now());
  const elapsed=await browser({uncertain:true,until:Date.now()-1,session:authorSession});
  await elapsed.preview();
  assert.equal(elapsed.get('post').hidden,false);
  assert.equal(elapsed.get('warning').hidden,true);
  assert.equal(elapsed.storage.has(pendingKey),false);
  assert.equal(elapsed.storage.has(pendingKey+'.until'),false);
});

test('M2, M3, L3, L4: preview exposes target, mention, added lines and exact text in order', async()=>{
  const b=await browser({session:authorSession,prior:{...draft,summary:'Thanks @example-person'}});
  await b.preview();
  b.toggle('consent');
  b.toggle('orcid');
  assert.equal(b.get('raw').open,true);
  assert.equal(b.get('target').href,boardURL);
  assert.match(b.get('mentions').textContent,/@example-person/);
  assert.equal(b.get('mentions').hidden,false);
  const text=b.get('transfer').value;
  assert.ok(text.indexOf(orcid)>text.indexOf('## Sources'));
  assert.ok(text.endsWith(proposalLine));
  assert.ok(b.get('added').textContent.includes(orcid));
  assert.ok(b.get('added').textContent.includes(proposalLine));
  assert.ok(b.get('example').textContent.includes(proposalLine));
  b.toggle('orcid');
  assert.ok(b.get('transfer').value.endsWith(proposalLine));
  assert.ok(!b.get('added').textContent.includes(orcid));
  b.toggle('consent');
  assert.equal(b.get('added').hidden,true);
  assert.match(markup,/Offer a copy to OpenIslet for review \(optional\)/);
  assert.match(markup,/10 minutes/);
  assert.match(markup,/verified credit.*within 24 hours/i);
});

test('M4: an earlier receipt identifies an existing link without asserting a new post or deleting the draft',async()=>{
  const b=await browser({session:authorSession,post:()=>mock({url:publicURL,alreadyPosted:true})});
  await b.preview();
  await b.click(b.get('post'));
  assert.equal(b.get('done').hidden,true);
  assert.equal(b.get('post-error').hidden,false);
  assert.match(b.get('post-error').textContent,/earlier/i);
  assert.equal(b.get('post-error').querySelectorAll('a')[0].href,publicURL);
  assert.equal(b.storage.has(pendingKey),false);
  assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  assert.equal(posts(b).length,1);
});

test('H1, M5, L8: certain refusals and disabled posting open the copy controls, a lost response shows one warning',async()=>{
  for (const [error,status] of [['posting_disabled',503],['discussion_closed',503],['post_refused',403],['post_unknown',502]]) {
    const b=await browser({session:authorSession,post:()=>({ok:false,status,json:async()=>({error,message:'Example failure'})})});
    await b.preview();
    await b.click(b.get('post'));
    const unknown=error==='post_unknown';
    assert.equal(b.get('warning').hidden,!unknown);
    assert.equal(b.get('post-error').hidden,unknown);
    assert.equal(b.storage.has(pendingKey),unknown);
    if (unknown) assert.ok(b.get('warning').focusCount);
    else {
      assert.equal(b.get('manual').open,true);
      assert.equal(b.get('send').disabled,false);
    }
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
  }
});

test('M7: loss of posting permission and a failed account check give distinct guidance and reset sharing',async()=>{
  for(const [next,expected] of [[mock({authorEnabled:true,user:{login:'writer',canPost:false,orcid}}),/permission ended/i],[unavailable,/check your sign-in/i]]) {
    let session=authorSession();
    const b=await browser({session:()=>session});
    await b.preview();
    b.toggle('consent');
    session=next;
    b.handlers['oi-discussion-session']({detail:{}});
    await tick();
    assert.match(b.get('status').textContent,expected);
    assert.match(b.get('status').textContent,/sharing/i);
    assert.doesNotMatch(b.get('status').textContent,/account changed/i);
    assert.equal(b.get('consent').checked,false);
    assert.equal(b.get('post').hidden,true);
    assert.deepEqual(posts(b),[]);
  }
});

test('L3, L11: offers point to My notes and explain what can remove verified credit',async()=>{
  const b=await browser({session:authorSession,post:()=>mock({url:publicURL})});
  await b.preview();
  b.toggle('orcid');
  b.toggle('consent');
  await b.click(b.get('post'));
  assert.match(b.get('receipt').textContent,/My notes/);
  assert.match(b.get('receipt').textContent,/edit.*verified credit/i);
});

test('M1 and M6: browser-history restoration refreshes the pending check and linked origin with the active draft',async()=>{
  const b=await browser({session:authorSession});
  b.storage.set(storageKey+'.linked','1');
  b.storage.set(pendingKey,'1');
  b.storage.set(pendingKey+'.until',String(Date.now()+60_000));
  b.handlers.pageshow({persisted:true});
  await b.reopen();
  await b.preview();
  assert.equal(b.get('linked-confirm').hidden,false);
  assert.equal(b.get('warning').hidden,false);
  assert.equal(b.get('post').hidden,true);
  b.storage.delete(storageKey+'.linked');
  b.storage.delete(pendingKey);
  b.handlers.pageshow({persisted:true});
  await b.reopen();
  await b.preview();
  assert.equal(b.get('linked-confirm').hidden,true);
  assert.equal(b.get('warning').hidden,true);
  assert.equal(b.get('post').hidden,false);
  assert.deepEqual(posts(b),[]);
});

test('M5: a stale session refresh cannot collapse the manual fallback or enable direct posting after a definite closure',async()=>{
  for (const error of ['posting_disabled','discussion_closed']) {
    let session=authorSession;
    const b=await browser({session:()=>session(),post:()=>({ok:false,status:503,json:async()=>({error,message:'Posting is unavailable.'})})});
    await b.preview();
    await b.click(b.get('post'));
    b.toggle('consent');
    for (const refreshed of [authorSession,()=>mock({authorEnabled:true,user:{login:'writer',canPost:false,orcid}}),signedOut]) {
      session=refreshed;
      b.handlers['oi-discussion-session']({detail:{}});
      await tick();
      assert.equal(b.get('manual').open,true);
      assert.equal(b.get('manual').hidden,false);
      assert.equal(b.get('login').hidden,true);
      assert.equal(b.get('post').hidden,true);
      assert.equal(b.get('send').disabled,false);
      assert.equal(b.get('consent').checked,refreshed!==signedOut);
      await b.click(b.get('post'));
      await b.click(b.get('login'));
      assert.equal(posts(b).length,1);
      assert.equal(b.requests.some(([url])=>url.endsWith('/login')),false);
    }
    session=authorSession;
    await b.reopen();
    await b.preview();
    // Reopening allows authorisation again, but cannot renew a spent grant.
    assert.equal(b.get('login').hidden,false);
    assert.equal(b.get('post').hidden,true);
    assert.equal(posts(b).length,1);
    const renewed=await browser({session:authorSession,resume:'Connected.'});
    await renewed.preview();
    assert.equal(renewed.get('post').hidden,false);
  }
});

test('Neon M2: copy mode, missing target and pending attempts never invite identity or ORCID actions',async()=>{
  for (const config of [{session:()=>mock({user:{login:'writer',orcid}})},{session:authorSession,bridge:()=>unavailable},
    {session:authorSession,uncertain:true},{session:()=>unavailable}]) {
    const b=await browser(config);
    await b.preview();
    for (const id of ['identity','login','connect','byline']) assert.equal(b.get(id).hidden,true,id);
    assert.equal(b.get('identifier').textContent,'');
    b.toggle('orcid');
    assert.equal(b.get('orcid').checked,false);
    assert.doesNotMatch(b.get('transfer').value,/ORCID/);
    await b.click(b.get('connect'));
    await b.click(b.get('login'));
    assert.deepEqual(b.requests.filter(([url])=>/\/(orcid|login)$/.test(url)),[]);
  }
});

test('Neon M2: only confirmed writers see optional credit and account confirmation clears preselected choices',async()=>{
  for (const linked of [undefined,orcid]) {
    let session=mock({authorEnabled:true,user:{login:'writer',canPost:false,orcid:linked}});
    const b=await browser({session:()=>session});
    await b.preview();
    assert.equal(b.get('login').hidden,false);
    assert.equal(b.get('byline').hidden,true);
    assert.equal(b.get('connect').hidden,true);
    session=mock({authorEnabled:true,user:{login:'second',canPost:true,orcid:linked}});
    b.handlers['oi-discussion-session']({});
    await tick();
    assert.equal(b.get('confirm-account').hidden,false);
    assert.equal(b.get('connect').hidden,true);
    assert.equal(b.get('byline').hidden,true);
    assert.equal(b.get('identifier').textContent,'');
    b.toggle('consent');
    b.toggle('orcid');
    await b.click(b.get('confirm-account'));
    assert.equal(b.get('consent').checked,false);
    assert.equal(b.get('orcid').checked,false);
    assert.doesNotMatch(b.get('transfer').value,/ORCID|\/openislet/);
    assert.match(b.get('notice').textContent,/Sharing is off/);
    assert.equal(b.get('connect').hidden,!!linked);
    assert.equal(b.get('byline').hidden,!linked);
  }
});

test('Neon M3: definite failures call out a lost offer beside the fallback until the author chooses again',async()=>{
  for (const [status,error] of [[503,'posting_disabled'],[503,'discussion_closed'],[422,'post_refused'],[429,'rate_limited'],[401,'sign_in_required'],[409,'account_changed'],[200]]) {
    const b=await browser({session:authorSession,post:()=>status===200?mock({url:publicURL,alreadyPosted:true}):
      {ok:false,status,json:async()=>({error,message:'Example failure'})}});
    await b.preview();
    b.toggle('consent');
    b.toggle('orcid');
    await b.click(b.get('post'));
    assert.equal(b.get('manual').open,true);
    assert.equal(b.get('consent').checked,false);
    assert.doesNotMatch(b.get('transfer').value,/\/openislet|ORCID/);
    assert.equal(b.get('reset').hidden,false);
    assert.match(b.get('send')['aria-describedby'],/op-reset/);
    assert.match(b.get('reset').textContent,/sharing is off.*offer.*before copying/i);
    assert.equal(b.get('byline').hidden,true);
    assert.equal(b.get('connect').hidden,true);
    if (status===503) assert.equal(b.get('identity').hidden,true);
    b.toggle('consent');
    assert.equal(b.get('reset').hidden,true);
    assert.doesNotMatch(b.get('send')['aria-describedby'],/op-reset/);
    assert.ok(b.get('transfer').value.includes(proposalLine));
  }
});

test('Neon M5: reject reserved ORCID lines with spaces, line breaks and tabs at field validation',async()=>{
  for (const byline of ['ORCID  iD · text','ORCID\tiD · text','ORCID\niD · text']) {
    const b=await browser({prior:{...draft,summary:byline}});
    assert.match(b.get('summary').validationMessage,/ORCID byline/);
    assert.throws(()=>prepareProposal({...draft,summary:byline},false),/ORCID byline/);
  }
});

test('Neon L1: a second fragment is stripped immediately without reading it or interrupting import or publication',async()=>{
  const link='#ocp-draft='+'b'.repeat(43);
  const choosing=await browser({hash:keyHash,loadDraft:()=>mock({draft:{...draft,title:'First draft'}})});
  assert.equal(choosing.get('import-choice').hidden,false);
  assert.equal(choosing.fragment(link),'');
  assert.equal(choosing.requests.filter(([url])=>url.endsWith('/draft')).length,1);
  await choosing.click(choosing.get('replace'));
  assert.equal(choosing.get('title').value,'First draft');
  const waiting=Promise.withResolvers();
  const busy=await browser({session:authorSession,post:()=>waiting.promise});
  await busy.preview();
  const task=busy.click(busy.get('post'));
  assert.equal(busy.fragment(link),'');
  assert.equal(busy.requests.some(([url])=>url.endsWith('/draft')),false);
  busy.handlers.visibilitychange();
  busy.elapse(6000);
  assert.equal(busy.get('close').disabled,true);
  waiting.resolve(mock({url:publicURL}));
  await task;
  assert.equal(busy.get('done-link').href,publicURL);
});

test('Neon L4: recover a stopped GitHub or ORCID navigation on timeout or tab return without a post',async()=>{
  for (const [button,url,session] of [
    ['login','https://github.com/login/oauth/authorize?state=rdg_',signedOut],
    ['connect','https://orcid.org/oauth/authorize?state=rdo_',()=>mock({authorEnabled:true,user:{login:'writer',canPost:true}})]
  ]) {
    const b=await browser({session,authorize:()=>mock({url:url+statePrefix})});
    await b.preview();
    await b.click(b.get(button));
    assert.equal(b.navigation.length,1);
    assert.equal(b.get('panels').inert,true);
    if (button==='login') b.elapse(6000);
    else b.handlers.visibilitychange();
    await tick();
    assert.equal(b.get('panels').inert,false);
    assert.equal(b.get('close').disabled,false);
    assert.match(b.get('notice').textContent,/try again/i);
    assert.deepEqual(JSON.parse(b.storage.get(storageKey)),draft);
    assert.deepEqual(posts(b),[]);
    let prevented=false;
    b.get('dialog').oncancel({preventDefault(){prevented=true;}});
    assert.equal(prevented,false);
  }
});

test('Neon L5: describe only visible mention and linked-draft warnings to assistive technology',async()=>{
  for(const fromLink of [false,true]) for(const mention of [false,true]) {
    const b=await browser({session:authorSession,fromLink,prior:{...draft,summary:mention?'For @reader':draft.summary}});
    await b.preview();
    const ids=(b.get('post')['aria-describedby']||'').split(' ');
    assert.deepEqual(ids,['op-destination','op-public','op-offer',...(mention?['op-mentions']:[]),...(fromLink?['op-linked-confirm']:[])]);
  }
  const css=readFileSync(join(src,'styles/origins-proposal.css'),'utf8');
  assert.match(css,/#op-connect\s*\{[^}]*margin-top:/);
  assert.match(css,/#op-dialog button:disabled\s*\{[^}]*cursor: default/);
});

test('Neon M4 parity: a silent refresh cannot restore a rejected OCP identity, verified iD or spent grant',async()=>{
  for (const [status,error,hide] of [[401,'sign_in_required',true],[409,'account_changed',true],[409,'orcid_changed',true],
    [401,'author_reconnect',false],[422,'post_refused',false],[429,'rate_limited',false],[200,'alreadyPosted',false]]) {
    let session=authorSession;
    const b=await browser({session:()=>session(),post:()=>status===200?mock({url:publicURL,alreadyPosted:true}):
      {ok:false,status,json:async()=>({error,message:'Posting failed.'})}});
    await b.preview();
    b.toggle('orcid');
    b.toggle('consent');
    await b.click(b.get('post'));
    for (const canPost of [false,true]) {
      session=()=>mock({authorEnabled:true,user:{login:'writer',canPost,orcid}});
      b.handlers.visibilitychange();
      await tick();
      assert.equal(b.get('account').textContent.includes('@writer'),!hide,error);
      assert.equal(b.get('login').hidden,false,error);
      assert.equal(b.get('post').hidden,true,error);
      assert.equal(b.get('byline').hidden,true,error);
      assert.equal(b.get('connect').hidden,true,error);
      assert.equal(b.get('reset').hidden,false,error);
      assert.equal(b.get('send').disabled,false,error);
      assert.doesNotMatch(b.get('transfer').value,/\/openislet|ORCID/);
      await b.click(b.get('post'));
      assert.equal(posts(b).length,1,error);
    }
    session=()=>mock({authorEnabled:true,user:{login:'second',canPost:true}});
    b.handlers['oi-discussion-session']({});
    await tick();
    assert.match(b.get('confirm-account').textContent,/@second/);
    assert.equal(b.get('post').hidden,true);
    await b.click(b.get('confirm-account'));
    assert.equal(b.get('post').hidden,false);
    assert.equal(b.get('connect').hidden,false);
  }
});

test('Neon M4 parity: a stale session cannot silently reuse a grant after a successful post',async()=>{
  const b=await browser({session:authorSession,post:()=>mock({url:publicURL})});
  await b.preview();
  await b.click(b.get('post'));
  await b.reopen();
  for (const field of ['title','summary','steps','test']) b.get(field).value=draft[field];
  b.get('links').querySelectorAll('input')[0].value=draft.links[0];
  await b.preview();
  assert.equal(b.get('post').hidden,true);
  assert.equal(b.get('login').hidden,false);
  assert.equal(b.get('byline').hidden,true);
  await b.click(b.get('post'));
  assert.equal(posts(b).length,1);
});
