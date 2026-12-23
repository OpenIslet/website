// Exercise the HTTP and alarm paths with a simulated provider, never a live token.
import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createHash, randomBytes } from 'node:crypto';
import { makeDiscussionFixture } from './discussion-fixture';
import { COOKIE, PREFIX } from '../src/discussion/http';
import { simulatedOffers } from './discussion-offers-fixture';
import { notes } from '../src/discussion/notes';
import { syncPaper } from '../src/discussion/github-sync';
import { binding, discussionURL } from '../src/discussion/github-store';
import type { Target } from '../src/discussion/github-types';

const site = 'https://example.org';
const target: Target = {
  owner:'example', repo:'demo', repositoryId:11, paper:'OI-RES-003', botLogin:'demo[bot]',
  number:8, discussionId:'D_demo',
};
const topic = {
  id: target.discussionId, number: target.number, url: discussionURL(target),
  repository:{databaseId:target.repositoryId,nameWithOwner:'example/demo',visibility:'PUBLIC'},
  updatedAt:'2026-01-01T00:00:00Z',
};
const sample = () => ({
  id:'DC_12', databaseId:12, url:topic.url+'#discussioncomment-12',
  body:'## The header\n\nTry a larger font.\n/openislet share CC-BY-4.0',
  discussion:topic, replyTo:null, isMinimized:false, deletedAt:null, lastEditedAt:null, editor:null,
  author:{__typename:'User',login:'reader',databaseId:110},
  replies:{nodes:[], totalCount:0, pageInfo:{hasNextPage:false,endCursor:null}},
});

let key:string;
let app:ReturnType<typeof makeDiscussionFixture>;
let log:unknown[][];
beforeAll(async () => {
  const pair = await crypto.subtle.generateKey({
    name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),
  },true,['sign']);
  if (!('privateKey' in pair)) throw new Error('Missing ephemeral key pair');
  const der = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  const label='PRIVATE KEY';
  key = ['-----BEGIN '+label+'-----',Buffer.from(der).toString('base64'),'-----END '+label+'-----'].join('\n');
});
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Network disabled'); }));
  app = makeDiscussionFixture({siteOrigin:site});
  log = [];
  vi.spyOn(console,'warn').mockImplementation((...args)=>{log.push(args);});
});
afterEach(() => {
  app.close();
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function call(path:string, cookie='', body?:object) {
  return app.fetch(new Request('https://api.example.org'+PREFIX+path, {
    headers:{origin:site, cookie, 'content-type':'application/json'},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  }));
}
function account(id:number) {
  const token=randomBytes(32).toString('base64url');
  app.db.prepare('INSERT INTO discussion_sessions (digest,account,login,remember,expires) VALUES(?,?,?,0,?)')
    .run(createHash('sha256').update(token).digest('hex'),id,'user-'+id,app.now()+3600000);
  return COOKIE+'='+token;
}
const draft=(id:number)=>({
  paper:target.paper, title:'Title', body:'Private text', kind:'context', links:[], expectedLogin:'user-'+id,
  key:crypto.randomUUID(),showOrcid:false,consent:true,
});
async function session(cookie:string) {
  return (await (await call('session',cookie)).json() as {user:Record<string,unknown> | null}).user;
}

describe('Private moderation and diagnostics',()=>{
  it('logs one fixed event for an HTTP dispatch failure without exposing an account or pending text',async()=>{
    const cookie=account(103);
    app.env.DISCUSSION!.get=(()=>{throw new Error('private detail');});
    expect((await call('moderate',cookie,{action:'decline',reason:'sensitive feedback'})).status).toBe(503);
    expect(log).toEqual([['discussion_failure','moderate',503]]);
  });
  it('logs a room exception without revealing IP, query, errors or the cookie',async()=>{
    const cookie=account(103);
    app.db.exec('DROP TABLE discussion_sessions');
    expect((await call('session',cookie)).status).toBe(503);
    expect(log).toEqual([['discussion_failure','session',503]]);
  });
  it('logs unsuccessful sign-in by route and status only', async()=>{
    const binding='a'.repeat(64);
    const start=await call('login','',{bindingHash:createHash('sha256').update(binding).digest('hex'),remember:false});
    const state=new URL((await start.json() as {url:string}).url).searchParams.get('state');
    app.transport.fetch=async()=>{throw new Error('sensitive data');};
    expect((await call('finish','',{binding,state,code:'private-code'})).status).toBe(502);
    expect(log).toEqual([['discussion_failure','finish',502]]);
  });
  it('counts only active waiting submissions and reveals totals only to moderators', async()=>{
    const mod=account(103), contributor=account(101);
    await simulatedOffers(app).offer(101,'user-101');
    const board={...target,paper:'OCP-BOARD',discussionId:'D_proposals',number:9};
    const original={
      id:'DC_33',url:discussionURL(board)+'#discussioncomment-33',authorId:101,login:'user-101',
      body:'## Sorting\n\nAdd date sorting.\n\n/openislet share CC-BY-4.0',hidden:false,bot:false,parent:null,
    };
    await syncPaper(app.storage,board,{snapshot:async()=>[original]},[103],app.now);
    expect(await session(mod)).toMatchObject({waitingNotes:1,waitingProposals:1});
    expect(await session(contributor)).toEqual({login:'user-101',moderator:false,remembered:false});
    expect(await session('')).toBeNull();
    app.advance(61*86400000);
    expect(await session(account(103))).toMatchObject({waitingNotes:0,waitingProposals:0});
  });
  it('requires one explicit moderator and an exact owner match',async()=>{
    const mod=account(103);
    for (const [moderators,owner] of [['103',''],['103','104'],['103','0103'],['103','103 '],
      ['103,104','103'],['103,103','103'],['103,typo','103'],['103,','103'],['104','103']]) {
      app.env.DISCUSSION_OWNER_ID=owner;
      app.env.DISCUSSION_MODERATORS=moderators;
      expect(await session(mod)).not.toHaveProperty('ownerReview');
    }
    app.env.DISCUSSION_MODERATORS='103';
    const user=await session(mod);
    expect(user).toMatchObject({ownerReview:true,moderator:true});
    expect(user).not.toHaveProperty('unreviewable');
    expect(await session(account(101))).not.toHaveProperty('ownerReview');
    expect((await call('submit',mod,{...draft(103),owner:true})).status).toBe(404);
    const note=await simulatedOffers(app).offer(103,'user-103');
    expect(note.status).toBe('pending');
    const publish=()=>call('moderate',mod,{id:note.id,revision:note.revision,action:'publish'});
    app.env.DISCUSSION_OWNER_ID='104';
    expect((await publish()).status).toBe(403);
    app.env.DISCUSSION_OWNER_ID='103';
    expect((await publish()).status).toBe(200);
    const thread=await call('thread?paper='+target.paper+'&id='+note.id);
    expect(await thread.json()).toMatchObject({note:{ownerReviewed:true}});
  });
});

function install() {
  Object.assign(app.env,{
    DISCUSSION_GITHUB_OPEN:'true', DISCUSSION_GITHUB_TARGETS:JSON.stringify([target]),
    DISCUSSION_GITHUB_APP_ID:'21',DISCUSSION_GITHUB_INSTALLATION_ID:'31',DISCUSSION_GITHUB_PRIVATE_KEY:key,
  });
  const state={
    current:sample() as object|null, onCheck:()=>{}, code:200, mints:0, checks:0, polls:0,
  };
  app.transport.fetch=async(url,init)=>{
    if (url==='https://api.github.com/app') return Response.json({id:21,slug:'demo'});
    if (url==='https://api.github.com/app/installations/31/access_tokens') {
      state.mints++;
      return Response.json({
        token:'simulated',expires_at:new Date(Date.now()+3600000).toISOString(),
        repositories:[{id:11}],repository_selection:'selected',permissions:{discussions:'read'},
      },{status:201});
    }
    if (url!=='https://api.github.com/graphql') throw new Error('Unknown request');
    const {query,variables}=JSON.parse(String(init?.body));
    if (state.code!==200) return Response.json({private:'detail'},{status:state.code});
    if (query.includes('CheckComment') && variables.id==='DC_12') {
      state.checks++;
      state.onCheck();
      return Response.json({data:{node:state.current}});
    }
    if (!query.includes('DiscussionPage')) throw new Error('Unknown query');
    state.polls++;
    return Response.json({data:{node:{...topic,comments:{
      totalCount:1,nodes:[sample()],pageInfo:{hasNextPage:false,endCursor:null},
    }}}});
  };
  return state;
}

async function pending() {
  const provider=install();
  const mod=account(103);
  await app.expire(app.now()+60000);
  const review=await call('review',mod);
  const [{id,revision}]=(await review.json() as {notes:{id:string;revision:string}[]}).notes;
  const publish=(cookie=mod,rev=revision)=>call('moderate',cookie,{id,revision:rev,action:'publish'});
  const publicEntries=async()=>(await (await call('notes?paper='+target.paper)).json() as {notes:unknown[]}).notes;
  return {provider,mod,id,publish,publicEntries};
}

describe('The final permission check at the real moderation boundary',()=>{
  it('reuses the same scoped client until expiry and drops a refused grant without retrying a write',async()=>{
    const start=Date.now(), clock=vi.spyOn(Date,'now').mockReturnValue(start);
    const provider=install();
    const poll=()=>app.expire(app.now()+60000);
    await poll(); await poll();
    expect(provider.polls).toBe(2);
    expect(provider.mints).toBe(1);
    clock.mockReturnValue(start+59*60000);
    await poll();
    expect(provider.mints).toBe(2);
    provider.code=401;await poll(); provider.code=200;await poll();
    expect(provider.mints).toBe(3);
  });
  it('refuses to promote a legacy pending site note and ignores any old outbound queue entry',async()=>{
    const mod=account(103);
    // Recreate the older schema before any queue read. New databases
    // reject native=0 independently, earlier staging databases did not.
    app.db.exec("CREATE TABLE discussion_github ("+
      "note TEXT PRIMARY KEY, canonical TEXT NOT NULL, paper TEXT NOT NULL, target TEXT NOT NULL, native INTEGER NOT NULL,"+
      "remote TEXT, url TEXT, fingerprint TEXT, revision TEXT, attempted INTEGER)");
    const legacy=app.storage.transactionSync(()=>notes(app.sql,{
      id:101,login:'user-101',moderator:false,remembered:false,
    },'submit',draft(101),app.now()));
    const {id}=legacy.body.note as {id:string};
    const publish=()=>call('moderate',mod,{id,action:'publish'});
    expect((await publish()).status).toBe(409);
    app.db.prepare('INSERT INTO discussion_github(note,canonical,paper,target,native) VALUES(?,?,?,?,0)')
      .run(id,id,target.paper,binding(target));
    expect((await publish()).status).toBe(409);
    const provider=install();
    // Even a pre-existing published row with an old delivery mapping must not trigger an outbound post.
    app.db.prepare("UPDATE discussion_notes SET status='published', published=? WHERE id=?").run(app.now(),id);
    await app.expire(app.now()+60000);
    expect(provider.polls).toBe(1);
    const queries=app.calls.filter(c=>c.url.endsWith('/graphql')).map(c=>JSON.parse(String(c.init.body)).query);
    expect(queries).toHaveLength(1);
    expect(queries[0]).toMatch(/^query DiscussionPage/);
    const token=app.calls.find(c=>c.url.endsWith('/access_tokens'));
    expect(JSON.parse(String(token?.init.body)).permissions).toEqual({discussions:'read'});
    expect(app.db.prepare('SELECT attempted FROM discussion_github WHERE note=?').get(id)).toMatchObject({attempted:null});
  });
  it('logs a fixed signal for a bad target and still checks unrelated discussions',async()=>{
    const provider=install();
    app.env.DISCUSSION_GITHUB_TARGETS=JSON.stringify([target,{paper:'bad',discussionId:'private-detail'}]);
    await app.expire(app.now()+60000);
    expect(log).toEqual([['Research discussion sync skipped invalid settings']]);
    expect(provider.polls).toBe(1);
  });
  it('directly reads the source once, checks user access first, then publishes',async()=>{
    const {provider,mod,publish,publicEntries}=await pending();
    expect((await publish(account(101))).status).toBe(403);
    expect((await publish(mod,crypto.randomUUID())).status).toBe(409);
    expect(provider.checks).toBe(0);
    expect((await publish()).status).toBe(200);
    expect(provider).toMatchObject({checks:1,polls:1,mints:1});
    expect(await publicEntries()).toHaveLength(1);
  });
  it.each([null,{...sample(),body:'No permission.'},{...sample(),body:'Changed\n/openislet share CC-BY-4.0'},
    {...sample(),body:sample().body+' ORIGINS-001'},{...sample(),author:{...sample().author,databaseId:111}},
    {...sample(),isMinimized:true},{...sample(),id:'DC_wrong'},{...sample(),discussion:{...topic,number:77}},
  ].map((replacement,i)=>({i,replacement})))('blocks stale approval between polls, case $i',async({replacement})=>{
    const {provider,publish,publicEntries}=await pending();
    provider.current=replacement;
    expect([409,503]).toContain((await publish()).status);
    expect(await publicEntries()).toEqual([]);
  });
  it('keeps unconfirmed offers private and allows a later explicit retry',async()=>{
    const {provider,publish,publicEntries}=await pending();
    provider.code=403;
    expect((await publish()).status).toBe(503);
    expect(log).toEqual([['discussion_failure','moderate',503]]);
    expect(await publicEntries()).toEqual([]);
    provider.code=200;
    expect((await publish()).status).toBe(200);
  });
  it('leaves a queued offer private if the connection is switched off',async()=>{
    const {provider,publish,publicEntries}=await pending();
    app.env.DISCUSSION_GITHUB_OPEN='false';
    expect((await publish()).status).toBe(503);
    expect(provider.checks).toBe(0);
    expect(await publicEntries()).toEqual([]);
  });
  it('honours sign-out while the moderator waits for the source check',async()=>{
    const {provider,publish,publicEntries}=await pending();
    provider.onCheck=()=>{app.db.exec('DELETE FROM discussion_sessions');};
    expect((await publish()).status).toBe(401);
    expect(await publicEntries()).toEqual([]);
  });
  it('rechecks session and moderator permissions after the network wait',async()=>{
    const {provider,publish,publicEntries}=await pending();
    provider.onCheck=()=>{app.env.DISCUSSION_MODERATORS='104';};
    expect((await publish()).status).toBe(403);
    expect(await publicEntries()).toEqual([]);
  });
});
