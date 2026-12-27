// A provider callback may land in a new tab with no sessionStorage. Use the
// browser bundle, simulated tabs and Web Crypto, with no provider/network access.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const code=(await build({
  entryPoints:[join(import.meta.dirname,'../src/scripts/discussion/account.ts')],
  format:'iife',globalName:'account',bundle:true,write:false,platform:'browser',
})).outputFiles[0].text;
const api='https://example.test';
const prefix='openislet.discussion.auth.';
const paper='/research/example-paper';
const portal='/t1d-origins';
const board=portal+'/proposals';
const draft='A private draft that must stay in this tab.';
class Storage {
  getItem(key) { return this[key] ?? null; }
  setItem(key,value) { this[key]=String(value); }
  removeItem(key) { delete this[key]; }
}
function browser(blocked=false,{origin=api,connector=api,authUrl}={}) {
  const shared=new Storage();
  const calls=[];
  let now=Date.now();
  let attempt=0;
  function tab(pathname,session=new Storage()) {
    const location={pathname,origin,hostname:new URL(origin).hostname,assign(url){this.assigned=url;},replace(url){this.replaced=url;}};
    const box={parentElement:{querySelector(){}},replaceChildren(h,p){this.h=h;this.p=p;},append(){}};
    const context={
      URL,location,crypto,TextEncoder,AbortController,window:{setTimeout,clearTimeout},
      Date:{now:()=>now},document:{createElement:()=>({})},sessionStorage:session,
      get localStorage(){if(blocked)throw Error('blocked');return shared;},
      fetch:async(url,opts)=>{
        const route=url.split('/').pop();
        calls.push({route,...JSON.parse(opts.body)});
        const github=route==='login';
        const state=(github?'rdg_':'rdo_')+String(++attempt).padStart(43,'0');
        const address=github?'https://github.com/login/oauth/authorize':'https://orcid.org/oauth/authorize';
        return {ok:true,json:async()=>({url:authUrl?authUrl(state):address+'?state='+state})};
      },
    };
    runInNewContext(code,context);
    return {
      session,location,box,
      consume:view=>context.account.consumeAuthorReturn(view),
      async start(view='preview',provider='login',author=false) {
        await context.account.connect(connector,provider,view,true,author);
        return new URL(location.assigned).searchParams.get('state');
      },
      async finish(state,params='code=simulated') {
        await context.account.completeResearch(connector,box,new URLSearchParams('state='+state+'&'+params));
      },
    };
  }
  return {tab,shared,calls,advance:ms=>now+=ms};
}
const sha256=text=>createHash('sha256').update(text).digest('hex');
const resume='openislet.discussion.return';
const draftKey='openislet.discussion.draft.example';
const cases=[[paper,'preview'],['/research/origins-001','preview'],['/research/origins-001/v2','preview'],['/research/origins-001/v2/','preview'],[portal,'preview'],[board,'profile'],[board+'/','mine']];

const staging='https://staging.openislet.org';
const stagingApi='https://mcp-staging.openislet.org';
const sandbox='https://sandbox.orcid.org/oauth/authorize';
function practiceUrl(state) {
  return sandbox+'?'+new URLSearchParams({state,redirect_uri:staging+'/submit/orcid',response_type:'code',scope:'/authenticate'});
}
test('the configured staging pair can start sandbox ORCID and resume a proposal board profile',async()=>{
  const b=browser(false,{origin:staging,connector:stagingApi,authUrl:practiceUrl});
  const source=b.tab(board);
  const state=await source.start('profile','orcid');
  assert.equal(source.location.assigned,practiceUrl(state));
  const returned=b.tab('/submit/orcid',source.session);
  await returned.finish(state);
  assert.equal(returned.location.replaced,board+'#reader-discussion');
  assert.equal(JSON.parse(returned.session[resume]).view,'profile');
  assert.deepEqual(b.calls.map(c=>c.route),['orcid','verify']);
  assert.deepEqual(Object.keys(b.shared),[]);
});

test('sandbox ORCID is limited to the exact staging site, connector, provider and return address',async()=>{
  for (const [origin,connector,transform=s=>s,provider='orcid'] of [
    ['https://openislet.org',stagingApi],['https://staging.openislet.org.example.org',stagingApi],
    ['http://127.0.0.1:4395','http://127.0.0.1:4395'],[staging,'https://mcp.openislet.org'],
    [staging,stagingApi,s=>s.replace('sandbox.orcid.org','sandbox.orcid.org.example.org')],
    [staging,stagingApi,s=>s.replace('/oauth/authorize','/oauth/authorize/other')],
    [staging,stagingApi,s=>s.replace('staging.openislet.org','openislet.org')],
    [staging,stagingApi,s=>s+'&redirect_uri='+encodeURIComponent(staging+'/submit/orcid')],
    [staging,stagingApi,s=>s.replace('https://sandbox','http://sandbox')],
    [staging,stagingApi,s=>s+'#unexpected'],[staging,stagingApi,s=>s,'login'],
  ]) {
    const b=browser(false,{origin,connector,authUrl:state=>transform(practiceUrl(state))});
    const source=b.tab(portal);
    await assert.rejects(source.start('profile',provider),/sign-in address/);
    assert.equal(source.location.assigned,undefined);
    assert.deepEqual(Object.keys(b.shared),[]);
    assert.deepEqual(Object.keys(source.session),[]);
  }
});

test('same-origin loopback demo still works and does not allow a different port',async()=>{
  const origin='http://127.0.0.1:4395';
  for (const target of [origin,'http://127.0.0.1:4396']) {
    const b=browser(false,{origin,connector:origin,authUrl:state=>target+'/__demo/orcid?state='+state});
    const start=b.tab(board).start('profile','orcid');
    if (target===origin) assert.match(await start,/^rdo_/);
    else await assert.rejects(start,/sign-in address/);
  }
});

for (const provider of ['login','orcid']) {
  const route=provider==='login'?'/submit/finish':'/submit/orcid';
  for (const [path,view] of cases) {
    test(provider+' in a fresh tab keeps '+path+' '+view+' private and consumes the only proof',async()=>{
      const browserA=browser(), browserB=browser();
      const original=browserA.tab(path);
      original.session.setItem(draftKey,draft);
      const state=await original.start(view,provider);
      const name=prefix+state;
      const proof=JSON.parse(browserA.shared[name]);
      assert.deepEqual(Object.keys(browserA.shared),[name]);
      assert.deepEqual(Object.keys(proof).sort(),['binding','path','until']);
      assert.equal(proof.path,path);
      assert.equal(sha256(proof.binding),browserA.calls[0].bindingHash);
      assert.equal(JSON.parse(original.session[name]).binding,undefined);
      assert.equal(JSON.stringify(browserA.shared).includes(draft),false);
      const outsider=browserB.tab(route);
      await outsider.finish(state);
      assert.equal(outsider.location.replaced,undefined);
      assert.equal(browserB.calls.length,0);
      const next=browserA.tab(route);
      await next.finish(state);
      assert.equal(next.location.replaced,path+'#reader-discussion');
      const result=JSON.parse(next.session[resume]);
      assert.equal(result.view,'public');
      assert.equal(result.connected,true);
      assert.match(result.message,/original tab/);
      assert.deepEqual(Object.keys(next.session),[resume]);
      assert.equal(original.session[draftKey],draft);
      assert.equal(browserA.shared[name],undefined);
      assert.deepEqual(browserA.calls.map(c=>c.route),[provider,provider==='login'?'finish':'verify']);
      assert.equal(browserA.calls[1].binding,proof.binding);
      assert.equal(JSON.stringify(browserA.calls).includes(draft),false);
      for (const session of [new Storage(),original.session]) {
        const replay=browserA.tab(route,session);
        await replay.finish(state);
        assert.equal(replay.location.replaced,undefined);
        assert.equal(browserA.calls.length,2);
      }
    });
  }
}
for (const blocked of [false,true]) {
  test('same-tab routing, shared storage '+(blocked?'blocked':'available'),async()=>{
    for (const [path,view] of [...cases,[paper,'mine'],[portal,'profile']]) {
      const b=browser(blocked);
      const original=b.tab(path);
      const state=await original.start(view);
      const returned=b.tab('/submit/finish/',original.session);
      await returned.finish(state);
      assert.equal(returned.location.replaced,path+'#reader-discussion');
      assert.deepEqual(JSON.parse(returned.session[resume]),{path,view,message:'',connected:true});
      assert.equal(returned.session[resume+'.proposal'],undefined);
      assert.equal(returned.session[prefix+state],undefined);
      assert.equal(b.shared[prefix+state],undefined);
      assert.equal(sha256(b.calls[1].binding),b.calls[0].bindingHash);
    }
  });
}

test('cancel consumes the proof, while unrelated and ambiguous callbacks do not',async()=>{
  const b=browser(), original=b.tab(portal);
  const state=await original.start('profile');
  const other=await original.start('mine');
  await b.tab('/submit/orcid').finish(state);
  await b.tab('/submit/finish').finish(state,'state='+other+'&code=simulated');
  await b.tab('/submit/finish').finish(state,'code=one&code=two');
  assert.equal(b.calls.length,2);
  assert.ok(b.shared[prefix+state]);
  const tab=b.tab('/submit/finish');
  await tab.finish(state,'error=access_denied');
  assert.match(JSON.parse(tab.session[resume]).message,/cancelled/);
  assert.equal(JSON.parse(tab.session[resume]).connected,false);
  assert.equal(b.shared[prefix+state],undefined);
  assert.ok(b.shared[prefix+other]);
  assert.equal(b.calls.length,2);
});

test('GitHub sign-in distinguishes cancellation from errors without displaying provider details',async()=>{
  for (const [params,cancelled] of [
    ['error=access_denied',true],
    ['error=redirect_uri_mismatch&error_description=untrusted-detail',false],
    ['error=access_denied&error=other',false],
    ['error=access_denied&code=ignored',false],
    ['',false],
  ]) {
    const b=browser(), author=b.tab(board);
    const state=await author.start('proposal','login',true);
    const callback=b.tab('/submit/finish',author.session);
    await callback.finish(state,params);
    assert.equal(callback.location.replaced,board+'#propose');
    const message=author.consume('proposal');
    assert.match(message,cancelled?/Sign-in cancelled/:/GitHub could not sign you in/);
    assert.match(message,/Nothing was submitted/);
    assert.doesNotMatch(message,/untrusted-detail|ignored|access_denied|redirect_uri_mismatch/);
    assert.equal(b.calls.length,1);
    assert.equal(b.shared[prefix+state],undefined);
  }
});

test('expired grants are refused in every tab, including session-only fallback',async()=>{
  for (const [blocked,sameTab] of [[true,true],[false,true],[false,false]]) {
    const b=browser(blocked), original=b.tab(paper);
    const state=await original.start();
    b.advance(600_000);
    const dest=b.tab('/submit/finish',sameTab?original.session:undefined);
    await dest.finish(state);
    assert.equal(dest.location.replaced,undefined);
    assert.equal(b.calls.length,1);
  }
});

test('a later sign-in prunes abandoned grants, never drafts, unrelated keys or active sign-ins',async()=>{
  const b=browser(), original=b.tab(paper);
  original.session.setItem(draftKey,draft);
  b.shared.setItem('openislet.submit.binding.example','unrelated');
  const first=await original.start();
  b.advance(600_000);
  b.shared.setItem(prefix+'rdo_'+'A'.repeat(43),'not-json');
  const second=await original.start();
  const third=await original.start();
  assert.equal(original.session[prefix+first],undefined);
  assert.equal(original.session[draftKey],draft);
  assert.deepEqual(Object.keys(b.shared),['openislet.submit.binding.example',prefix+second,prefix+third]);
});

test('bad records never redirect or reach the callback service',async()=>{
  for (const bad of [{path:'//example.org'}, {path:'/t1d-origins#propose'}, {path:board+'/other'},
    {path:board+'?draft=bad'}, {path:board+'-archive'}, {path:'/research'}, {binding:'invalid'}, {until:Number.MAX_SAFE_INTEGER},null]) {
    const b=browser(), original=b.tab(paper);
    const state=await original.start();
    const name=prefix+state;
    b.shared[name]=bad?JSON.stringify({...JSON.parse(b.shared[name]),...bad}):'{';
    const next=b.tab('/submit/finish');
    await next.finish(state);
    assert.equal(next.location.replaced,undefined);
    assert.equal(b.calls.length,1);
  }
  for (const path of [paper,portal,board]) {
    const b=browser(), original=b.tab(path);
    const state=await original.start(path===paper?'proposal':'unknown-view');
    const returned=b.tab('/submit/finish',original.session);
    await returned.finish(state);
    assert.equal(b.calls.length,1);
    assert.equal(returned.location.replaced,undefined);
  }
});

test('blocked tab storage halts sign-in before navigating or sharing a proof',async()=>{
  const b=browser();
  const source=b.tab(portal,{setItem(){throw Error('storage refused');}});
  await assert.rejects(source.start('profile'),/Allow storage/);
  assert.equal(source.location.assigned,undefined);
  assert.deepEqual(Object.keys(b.shared),[]);
});

for (const [path,view] of [[portal,'proposal'],[board,'proposal'],[paper,'posting'],[board,'posting']]) {
  test('author login and ORCID return to '+view+' on '+path+' without posting',async()=>{
    for (const provider of ['login','orcid']) {
      const b=browser(), tab=b.tab(path);
      const state=await tab.start(view,provider,provider==='login');
      assert.equal(b.calls[0].author,provider==='login'?true:undefined);
      const callback=b.tab(provider==='login'?'/submit/finish':'/submit/orcid',tab.session);
      await callback.finish(state);
      assert.deepEqual(b.calls.map(c=>c.route),[provider,provider==='login'?'finish':'verify']);
      assert.equal(callback.location.replaced,path+(view==='proposal'?'#propose':'#reader-discussion'));
      assert.equal(tab.consume(view==='posting'?'proposal':'posting'),undefined);
      assert.match(tab.consume(view),/signed in|verified/);
      assert.equal(tab.consume(view),undefined);
    }
  });
}
