// A proposal follows the same GitHub snapshot, permission, reviewer and withdrawal
// path as a note. No web submission API, live sign-in, GitHub write or network.
import {createHash,randomBytes} from 'node:crypto';
import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {makeDiscussionFixture} from './discussion-fixture';
import {discussionURL,githubTargets} from '../src/discussion/github-store';
import {COOKIE,PREFIX} from '../src/discussion/http';
import type {RemoteComment,Target} from '../src/discussion/github-types';

const target:Target={paper:'OCP-BOARD',owner:'example',repo:'sample',repositoryId:41,
  discussionId:'D_proposals',number:6,botLogin:'reader[bot]'};
const site='https://example.org', board='?paper=OCP-BOARD';
const minute=60_000, day=1440*minute, reader=101, reviewer=103;
const share='\n\n/openislet share CC-BY-4.0';
const proposed=(title:string,body:string)=>'# '+title+'\n\n'+body+share;
type Note={id:string;revision:string;title:string;ocp?:string;body:string;githubUrl:string;replies:Note[]};
let app:ReturnType<typeof makeDiscussionFixture>;
let rows:RemoteComment[], cookies:Map<number,string>;
const source=(id:number,body:string,parent:string|null=null,authorId=reader):RemoteComment=>({
  id:'DC_'+id,url:discussionURL(target)+'#discussioncomment-'+id,
  body,authorId,login:'demo-'+authorId,parent,bot:false,hidden:false,
});
beforeEach(()=>{
  app=makeDiscussionFixture({siteOrigin:site});
  Object.assign(app.env,{
    DISCUSSION_GITHUB_OPEN:'true', DISCUSSION_GITHUB_TARGETS:JSON.stringify([target]),
    DISCUSSION_GITHUB_APP_ID:'31',DISCUSSION_GITHUB_INSTALLATION_ID:'42',
    DISCUSSION_GITHUB_PRIVATE_KEY:'fixture-only',DISCUSSION_MAX_AGE_MINUTES:'360',
  });
  cookies=new Map();
  for(const actor of [reader,reviewer]) {
    const token=randomBytes(32).toString('base64url');
    app.db.prepare('INSERT INTO discussion_sessions (digest,account,login,remember,expires) VALUES(?,?,?,0,?)')
      .run(createHash('sha256').update(token).digest('hex'),actor,'demo-'+actor,app.now()+200*day);
    cookies.set(actor,COOKIE+'='+token);
  }
  rows=[];
  app.transport.remote={snapshot:async()=>rows.map(row=>({...row}))};
});
afterEach(()=>{
  app.close();
  expect(app.calls).toEqual([]);
});
const poll=(ms=minute)=>app.expire(app.now()+ms);
const request=(path:string,actor=0,body?:object)=>app.fetch(new Request('https://api.example.org'+PREFIX+path,{
  headers:{origin:site,cookie:cookies.get(actor)??'','content-type':'application/json'},
  method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,
}));
async function get<T>(path:string,actor=0){
  const res=await request(path,actor);
  expect(res.status,path).toBe(200);
  return await res.json() as T;
}
const list=async(path='notes'+board,actor=0)=>(await get<{notes:Note[]}>(path,actor)).notes;
const review=()=>list('review'+board,reviewer);
const mine=()=>list('mine'+board,reader);
const thread=async(id:string)=>(await get<{note:Note}>('thread'+board+'&id='+id)).note;
const decision=(n:Note,action='publish')=>request('moderate',reviewer,{
  id:n.id,revision:n.revision,action,...(action==='decline'?{reason:'Please add a source.'}:{}),
});
const approve=async(n:Note)=>expect((await decision(n)).status).toBe(200);
const numbers=()=>app.db.prepare('SELECT * FROM discussion_ocp_numbers ORDER BY serial').all();

describe('GitHub proposal board',()=>{
  it('is a separately pinned destination with no implicit placement on any paper or candidate',async()=>{
    expect(githubTargets(app.env)).toEqual([target]);
    expect(await get('bridge'+board)).toEqual({});
    rows=[source(1,'GitHub only'),source(2,'Wrong surface'+share+' ORIGINS-001'),source(3,proposed('Example','Opening post'))];
    await poll();
    expect(await get('bridge'+board)).toEqual({url:discussionURL(target)});
    expect(numbers()).toEqual([{serial:1,remote:rows[2].id,url:rows[2].url}]);
    expect(await list()).toEqual([]);
    expect(await get('counts'+board)).toEqual({threads:0,responses:0});
    expect((await request('notes'+board+'&surface=ORIGINS-001')).status).toBe(400);
    expect(await list('review?paper=OI-RES-003',reviewer)).toEqual([]);
    const [offer]=await review();
    const ref={ocp:'OCP-0001',title:'OCP-0001 · Example',githubUrl:rows[2].url};
    expect(await list('review',reviewer)).toMatchObject([ref]);
    expect(await mine()).toMatchObject([ref]);
    expect((await request('thread'+board+'&id='+offer.id)).status).toBe(404);
    await approve(offer);
    expect(await list()).toMatchObject([ref]);
    expect(await thread(offer.id)).toMatchObject(ref);
    expect(await get('counts'+board)).toEqual({threads:1,responses:0});
    // Independent of the stale-source guard, no candidate or article can
    // retrieve a proposal by its board-specific contribution ID.
    delete app.env.DISCUSSION_MAX_AGE_MINUTES;
    for (const params of ['?paper=OI-RES-003','?paper=OI-RES-003&surface=ORIGINS-001']) {
      expect((await request('thread'+params+'&id='+offer.id)).status).toBe(404);
      expect(await list('notes'+params)).toEqual([]);
    }
    expect(app.db.prepare('SELECT * FROM discussion_origins').all()).toEqual([]);
    expect(app.db.prepare("SELECT 1 FROM sqlite_master WHERE name='origins_proposals'").all()).toEqual([]);
  });

  it('retains the assigned reference through pending and approved edits without weakening revision checks',async()=>{
    const root=source(1,proposed('OCP-8001 · Wrong reference','First draft'));
    rows=[root];
    await poll();
    const [first]=await review();
    expect(first.title).toBe('OCP-0001 · Wrong reference');
    root.body=proposed('OCP-0001 · Revised','Edit before first decision');
    expect((await decision(first)).status).toBe(409);
    await poll();
    expect((await decision(first)).status).toBe(409);
    const [second]=await review();
    expect(second).toMatchObject({id:first.id,ocp:'OCP-0001',title:'OCP-0001 · Revised'});
    await approve(second);
    root.body=proposed('Edit title','New text');
    await poll();
    const [edit]=await review();
    expect(edit).toMatchObject({ocp:'OCP-0001',title:'OCP-0001 · Edit title',approved:{title:second.title,body:second.body}});
    expect(await list()).toMatchObject([{title:second.title,body:second.body}]);
    await approve(edit);
    expect(await thread(first.id)).toMatchObject({title:edit.title,body:edit.body,ocp:'OCP-0001'});
    expect(numbers()).toHaveLength(1);
    rows.push(source(2,proposed('Second submission','A separate idea')));
    await poll();
    expect(await review()).toMatchObject([{ocp:'OCP-0002'}]);
  });

  it('gives each response a separate review, never allocates it a reference, and preserves it under a withdrawn opener',async()=>{
    const root=source(1,proposed('An idea','Opening post'));
    rows=[root,source(2,proposed('Response','A follow-up'),root.id,102)];
    await poll();
    const [opener]=await review();
    await approve(opener);
    await poll();
    const [reply]=await review();
    expect(reply).toMatchObject({title:'Response',parent:opener.id});
    expect(reply).not.toHaveProperty('ocp');
    expect((await thread(opener.id)).replies).toEqual([]);
    await approve(reply);
    expect(numbers()).toHaveLength(1);
    expect((await request('withdraw',reader,{id:opener.id,revision:opener.revision})).status).toBe(200);
    await poll();
    const placeholder=await thread(opener.id);
    expect(placeholder).toMatchObject({withdrawn:true,title:'',body:'',replies:[{title:'Response'}]});
    expect(placeholder).not.toHaveProperty('githubUrl');
    expect(placeholder).not.toHaveProperty('ocp');
    expect(await review()).toEqual([]);
  });

  it('does not recycle numbers after declines, text expiry, consent removal, or reoffers',async()=>{
    const root=source(1,proposed('First','Original'));
    rows=[root];
    await poll();
    const [original]=await review();
    expect((await decision(original,'decline')).status).toBe(200);
    root.body=proposed('First revised','Added source');
    await poll();
    expect((await mine()).map(n=>n.ocp)).toEqual(['OCP-0001','OCP-0001']);
    const [edit]=await review();
    await approve(edit);
    root.body='No sharing line';
    await poll();
    expect(await list()).toEqual([]);
    rows=[];
    await poll(31*day);
    expect(await mine()).toEqual([]);
    root.body=proposed('Restored','Still the original proposal');
    rows=[source(4,'Another submission'+share),root];
    await poll();
    expect((await review()).find(n=>n.githubUrl===root.url)).toMatchObject({ocp:'OCP-0001'});
    expect(numbers()).toEqual([{serial:1,remote:root.id,url:root.url},{serial:2,remote:rows[0].id,url:rows[0].url}]);
    expect(await list()).toEqual([]);
  });

  it('labels founder approval while keeping self-verification unavailable',async()=>{
    app.env.DISCUSSION_OWNER_ID=String(reviewer);
    rows=[source(1,proposed('Founding proposal','First post'),null,reviewer)];
    await poll();
    const [own]=await review();
    expect(await list()).toEqual([]);
    await approve(own);
    expect(await list()).toMatchObject([{ocp:'OCP-0001',ownerReviewed:true,verified:false}]);
    expect((await decision(own,'verify')).status).toBe(403);
    expect(await thread(own.id)).toMatchObject({ocp:'OCP-0001',ownerReviewed:true,verified:false});
  });

  it('observes the website staleness ceiling and requires a successful fresh snapshot to resume display',async()=>{
    rows=[source(1,'A brief submission'+share)];
    await poll();
    await approve((await review())[0]);
    expect((await list())[0].title).toBe('OCP-0001 · A brief submission');
    app.advance(360*minute);
    expect((await request('notes'+board)).status).toBe(503);
    await poll();
    expect((await list())[0].ocp).toBe('OCP-0001');
  });
});
