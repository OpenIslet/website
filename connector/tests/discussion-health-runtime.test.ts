// End-to-end through the room alarm and HTTP adapter with a local source only.
// Exercise private diagnostics, public visibility, and permission changes.
import { createHash, randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COOKIE, PREFIX } from '../src/discussion/http';
import { discussionURL } from '../src/discussion/github-store';
import { SyncProblem, type RemoteComment, type Target } from '../src/discussion/github-types';
import type { Health } from '../src/discussion/health';
import { makeDiscussionFixture } from './discussion-fixture';

const site = 'https://example.org', minute = 60_000;
const target: Target = {
  owner:'example', repo:'sample', repositoryId:1, paper:'OI-RES-003',
  number:9, discussionId:'D_test', botLogin:'sample[bot]',
};
const paper = '?paper=' + target.paper;
const grant = '\n\n/openislet share CC-BY-4.0';
const both = grant + ' ORIGINS-001';
const publicBody = 'Sample approved comment';
const reviewer = 103, author = 101, other = 102;
type Entry = {id:string; revision:string; body:string};
type Queue = {notes: Entry[]; health: Health[]};
type Issue = {url:string; reason:string};
let app:ReturnType<typeof makeDiscussionFixture>;
let cookies: Map<number, string>;
let rows:RemoteComment[];
let failure:string|null;
let logs:unknown[][];

function comment(index:number, body:string, authorId=author, parent:string|null=null):RemoteComment {
  return {
    id:'DC_'+index, url:discussionURL(target)+'#discussioncomment-'+index, body, authorId,
    login:'demo-'+authorId, parent, bot:false, hidden:false,
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Network disabled'); }));
  app = makeDiscussionFixture({siteOrigin:site});
  logs=[];
  vi.spyOn(console,'warn').mockImplementation((...args)=>{logs.push(args);});
  cookies=new Map();
  for (const id of [reviewer, author, other]) {
    const token=randomBytes(32).toString('base64url');
    app.db.prepare('INSERT INTO discussion_sessions (digest,account,login,remember,expires) VALUES(?,?,?,0,?)')
      .run(createHash('sha256').update(token).digest('hex'),id,'demo-'+id,app.now()+2*86_400_000);
    cookies.set(id,COOKIE+'='+token);
  }
  Object.assign(app.env, {
    DISCUSSION_GITHUB_OPEN:'true', DISCUSSION_GITHUB_TARGETS:JSON.stringify([target]),
    DISCUSSION_GITHUB_APP_ID:'21', DISCUSSION_GITHUB_INSTALLATION_ID:'31',
    DISCUSSION_GITHUB_PRIVATE_KEY:'in-process-fixture-only',
  });
  rows=[];
  failure=null;
  app.transport.remote={
    snapshot:async()=>{
      if (failure) throw new SyncProblem(failure);
      return rows.map(row=>({...row}));
    },
  };
});
afterEach(()=>{
  app.close();
  expect(fetch).not.toHaveBeenCalled();
  expect(app.calls).toHaveLength(0);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function request(path:string, actor=0, body?:object) {
  return app.fetch(new Request('https://api.example.org'+PREFIX+path, {
    headers:{origin:site,cookie:cookies.get(actor)??'', 'content-type':'application/json'},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
  }));
}
async function get<T>(path:string,actor=0):Promise<T> {
  const response=await request(path,actor);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  return await response.json() as T;
}
const queue=()=>get<Queue>('review',reviewer);
const mine=(id:number)=>get<{notes:Entry[];offerIssues?:Issue[]}>('mine'+paper,id);
const poll=()=>app.expire(app.now()+minute);
async function publish() {
  const {notes}=await queue();
  expect(notes).toHaveLength(1);
  const {id,revision}=notes[0];
  const response=await request('moderate',reviewer,{id,revision,action:'publish'});
  expect(response.status).toBe(200);
  return {id,revision};
}
async function shared() {
  rows=[comment(1,publicBody+both)];
  await poll();
  return publish();
}
async function expectHidden(id:string) {
  for (const destination of [paper,paper+'&surface=ORIGINS-001']) {
    for (const path of ['counts'+destination,'notes'+destination,'thread'+destination+'&id='+id]) {
      const response=await request(path);
      expect(response.status,path).toBe(503);
      const reason=await response.json();
      expect(reason).toMatchObject({error:'source_stale'});
      expect(JSON.stringify(reason)).not.toContain(publicBody);
    }
  }
}

describe('moderator checks at the HTTP boundary',()=>{
  it('reports the failed poll, hides stale copies at the configured time and recovers after a complete read',async()=>{
    app.env.DISCUSSION_MAX_AGE_MINUTES='2';
    const {id}=await shared(), lastSuccess=app.now();
    expect(await get('counts'+paper)).toEqual({threads:1,responses:0});
    expect(await get('thread'+paper+'&id='+id)).toMatchObject({note:{body:publicBody}});
    failure='github_503';
    rows[0].body=publicBody; // the remote author withdrew permission during the outage
    await poll();
    expect((await queue()).health).toEqual([{
      paper:target.paper,lastSuccess,count:1,failure,warning:false,hidden:false,
    }]);
    expect(await get('counts'+paper)).toEqual({threads:1,responses:0});
    expect(app.alarmAt()).toBe(app.now()+minute);
    await poll();
    await expectHidden(id);
    expect((await queue()).health[0]).toMatchObject({hidden:true,lastSuccess,failure});
    expect((await mine(author)).notes).toHaveLength(1);
    failure=null;
    await poll();
    expect((await queue()).health[0]).toMatchObject({hidden:false,lastSuccess:app.now(),failure:null});
    expect(await get('counts'+paper)).toEqual({threads:0,responses:0});
    expect((await request('thread'+paper+'&id='+id)).status).toBe(404);
  });

  it('isolates a failed first check from a healthy discussion when rotating papers',async()=>{
    const second={...target,paper:'OI-RES-001',discussionId:'D_second',number:10};
    app.env.DISCUSSION_GITHUB_TARGETS=JSON.stringify([target,second]);
    app.env.DISCUSSION_MAX_AGE_MINUTES='3';
    const {id}=await shared();
    failure='github_403';
    await poll();
    expect((await queue()).health).toEqual([
      {paper:second.paper,lastSuccess:null,count:null,failure,warning:false,hidden:true},
      {paper:target.paper,lastSuccess:app.now()-minute,count:1,failure:null,warning:false,hidden:false},
    ]);
    expect((await request('counts?paper='+second.paper)).status).toBe(503);
    expect(await get('thread'+paper+'&id='+id)).toMatchObject({note:{body:publicBody}});
  });

  it('does not refresh a stale source when publishing a single rechecked comment',async()=>{
    app.env.DISCUSSION_MAX_AGE_MINUTES='2';
    rows=[comment(1,publicBody+both)];
    await poll();
    const lastSuccess=app.now();
    app.advance(2*minute);
    const one=vi.fn(async()=>rows[0]);
    app.transport.remote!.one=one;
    const {id}=await publish();
    expect(one).toHaveBeenCalledTimes(1);
    await expectHidden(id);
    expect((await queue()).health[0]).toMatchObject({lastSuccess,hidden:true});
    await poll();
    expect(await get('thread'+paper+'&id='+id)).toMatchObject({note:{body:publicBody}});
    expect(await get('counts'+paper+'&surface=ORIGINS-001')).toEqual({threads:1,responses:0});
  });

  it('keeps previously pinned checks visible to the reviewer after switch-off and allows immediate author withdrawal',async()=>{
    app.env.DISCUSSION_MAX_AGE_MINUTES='1';
    const {id,revision}=await shared(), lastSuccess=app.now();
    app.env.DISCUSSION_GITHUB_OPEN='false';
    await poll();
    expect((await queue()).health[0]).toMatchObject({paper:target.paper,lastSuccess,failure:'disabled',hidden:true});
    await expectHidden(id);
    expect((await request('withdraw',author,{id,revision})).status).toBe(200);
    app.env.DISCUSSION_GITHUB_OPEN='true';
    await poll();
    expect(await get('counts'+paper)).toEqual({threads:0,responses:0});
  });

  it('counts unshared comments and replies, warns at 400, and never uses an oversized or partial read as a complete check',async()=>{
    rows=Array.from({length:400},(_,i)=>comment(i+1,'Off-site text',author,i?'DC_1':null));
    await poll();
    expect(await queue()).toMatchObject({
      notes:[],health:[{count:400,warning:true,lastSuccess:app.now(),failure:null}],
    });
    rows.push(...Array.from({length:100},(_,i)=>comment(i+401,'Off-site text')));
    await poll();
    const lastSuccess=app.now();
    expect((await queue()).health[0]).toMatchObject({count:500,warning:true,failure:null,lastSuccess});
    rows.push(comment(501,'Never import an oversize result'+grant));
    await poll();
    expect(await queue()).toMatchObject({
      notes:[],health:[{count:500,warning:true,failure:'too_large',lastSuccess}],
    });
    failure='unconfirmed';
    rows=[comment(1,'Partial result'+grant)];
    await poll();
    expect(await queue()).toMatchObject({
      notes:[],health:[{count:500,warning:true,failure:'unconfirmed',lastSuccess}],
    });
    failure=null;
    rows=[];
    await poll();
    expect((await queue()).health[0]).toMatchObject({count:0,warning:false,failure:null,lastSuccess:app.now()});
  });

  it('keeps status private and retains visibility during a failure when no maximum was configured',async()=>{
    const {id}=await shared();
    failure='github_403';
    await poll();
    expect((await queue()).health[0].failure).toBe('github_403');
    expect((await request('review',author)).status).toBe(403);
    expect((await request('review')).status).toBe(401);
    for (const path of ['notes'+paper,'thread'+paper+'&id='+id,'counts'+paper,'mine'+paper,'bridge'+paper]) {
      const data=await get(path,author);
      expect(data).not.toHaveProperty('health');
      expect(JSON.stringify(data)).not.toContain('github_403');
    }
    expect(logs).toContainEqual(['Research discussion sync deferred',target.paper,'github_403']);
  });
});

describe('GitHub offer feedback to its author only',()=>{
  it('returns the reason and public link privately for a typo, an edit after the command, and a reply awaiting a parent',async()=>{
    rows=[
      comment(1,'Ignorable plain text'),
      comment(2,'Bad spelling\n/openislet shar CC-BY-4.0'),
      comment(3,'Extra line'+grant+'\nEdit below'),
      comment(4,'Response'+grant,author,'DC_1'),
      comment(5,'Other author\n/openislet shar CC-BY-4.0',other),
    ];
    await poll();
    const result=await mine(author);
    expect(result.notes).toEqual([]);
    expect(result.offerIssues).toEqual([
      {url:rows[1].url,reason:expect.stringMatching(/sharing line/i)},
      {url:rows[2].url,reason:expect.stringMatching(/last line/i)},
      {url:rows[3].url,reason:expect.stringMatching(/opening comment/i)},
    ]);
    expect((await mine(other)).offerIssues).toEqual([{url:rows[4].url,reason:expect.any(String)}]);
    expect(await mine(reviewer)).not.toHaveProperty('offerIssues');
    expect(await queue()).not.toHaveProperty('offerIssues');
    expect(await get('mine?paper=OI-RES-001',author)).not.toHaveProperty('offerIssues');
    expect((await request('mine'+paper)).status).toBe(401);
    expect((await request('mine'+paper+'&author='+author,other)).status).toBe(400);
    expect(await get('notes'+paper)).toEqual({notes:[]});
    expect((await queue()).notes).toHaveLength(0);
    expect(JSON.stringify(result)).not.toContain('Bad spelling');
    failure='unconfirmed';
    await poll();
    expect((await mine(author)).offerIssues).toEqual(result.offerIssues);
    app.advance(86_400_000);
    expect(await mine(author)).not.toHaveProperty('offerIssues');
  });

  it('removes pending drafts spoiled by a trailing edit, keeping only already-approved text visible',async()=>{
    const {id}=await shared();
    rows.push(comment(2,'Draft'+grant));
    await poll();
    expect((await queue()).notes).toMatchObject([{body:'Draft'}]);
    for (const row of rows) row.body+='\nUnsubmitted changes';
    await poll();
    const issues=(await mine(author)).offerIssues;
    expect(issues).toEqual(rows.map(row=>({url:row.url, reason:expect.stringMatching(/last line/i)})));
    expect((await queue()).notes).toHaveLength(0);
    expect(await get('counts'+paper)).toEqual({threads:1,responses:0});
    const thread=await get('thread'+paper+'&id='+id);
    expect(thread).toMatchObject({note:{body:publicBody}});
    expect(JSON.stringify(thread)).not.toContain('Unsubmitted changes');
  });

  it('explains a pending parent and puts the reply in review only after a new poll following approval',async()=>{
    rows=[comment(1,'Opening note'+grant,other),comment(2,'Reply'+grant,author,'DC_1')];
    await poll();
    expect((await mine(author)).offerIssues).toEqual([
      {url:rows[1].url,reason:expect.stringMatching(/opening comment/i)},
    ]);
    expect((await queue()).notes).toMatchObject([{body:'Opening note'}]);
    expect(await get('counts'+paper)).toEqual({threads:0,responses:0});
    await publish();
    expect((await queue()).notes).toHaveLength(0);
    await poll();
    expect(await mine(author)).not.toHaveProperty('offerIssues');
    expect((await queue()).notes).toMatchObject([{body:'Reply'}]);
    expect(await get('counts'+paper)).toEqual({threads:1,responses:0});
  });

  it('describes a mismatched reply destination and clears the issue only once a corrected offer enters review',async()=>{
    rows=[comment(1,'Opening note'+grant,other)];
    await poll();
    const {id}=await publish();
    rows.push(comment(2,'Reply'+both,author,'DC_1'));
    await poll();
    expect((await mine(author)).offerIssues).toEqual([
      {url:rows[1].url,reason:expect.stringMatching(/paper-only/i)},
    ]);
    expect((await queue()).notes).toHaveLength(0);
    rows[1].body='Reply'+grant;
    await poll();
    expect(await mine(author)).not.toHaveProperty('offerIssues');
    expect((await queue()).notes).toMatchObject([{body:'Reply'}]);
    expect(await get('thread'+paper+'&id='+id)).toMatchObject({note:{replies:[]}});
    expect(await get('counts'+paper)).toEqual({threads:1,responses:0});
  });
});
