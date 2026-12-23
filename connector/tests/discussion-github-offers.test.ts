import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {makeDiscussionFixture} from './discussion-fixture';
import {notes} from '../src/discussion/notes';
import {syncPaper,verifyOffer} from '../src/discussion/github-sync';
import {discussionURL,githubTargets} from '../src/discussion/github-store';
import type {Remote,RemoteComment,Target} from '../src/discussion/github-types';
import type {Actor} from '../src/discussion/types';

const paper='OI-RES-003';
const target:Target={paper,owner:'example',repo:'sample',number:5,repositoryId:99,discussionId:'D_80',botLogin:'example-app[bot]'};
const user:Actor={id:101,login:'reader',moderator:false,remembered:false};
const editor:Actor={id:103,login:'editor',moderator:true,remembered:false};
const marker='/openislet share CC-BY-4.0';
const both=marker+' ORIGINS-001';
const text=(value:string,command=marker)=>'## Topic\n\n'+value+'\n\n'+command;
let f:ReturnType<typeof makeDiscussionFixture>;
let rows:RemoteComment[];
let remote:Remote;
type Item={id:string;body:string;revision:string;placement?:string;githubReturned?:boolean};
function add(body:string,parent:string|null=null) {
  const number=rows.length+1;
  const row={id:'DC_'+number,parent,url:discussionURL(target)+'#discussioncomment-'+number,
    body,authorId:user.id,login:user.login,bot:false,hidden:false};
  rows.push(row);
  return row;
}
const poll=()=>syncPaper(f.storage,target,remote,[editor.id],f.now);
const route=(who:Actor|null,key:string,input:Record<string,unknown>)=>f.storage.transactionSync(()=>
  notes(f.sql,who,key,input,f.now(),{targets:[target]}));
const queue=()=>route(editor,'review',{paper}).body.notes as Item[];
const approve=(n:Item)=>expect(route(editor,'moderate',{id:n.id,revision:n.revision,action:'publish'}).status).toBe(200);
const decline=(n:Item)=>expect(route(editor,'moderate',{id:n.id,revision:n.revision,action:'decline',reason:'More detail'}).status).toBe(200);
const check=(n:Item)=>verifyOffer(f.sql,target,remote,n.id,n.revision);
const advance=(days:number)=>f.advance(days*86400000);
beforeEach(()=>{
  f=makeDiscussionFixture();
  rows=[];
  remote={snapshot:async()=>rows.map(r=>({...r}))};
});
afterEach(()=>f.close());

describe('GitHub sharing permission and reoffers',()=>{
  it('recognises exact directives with case variations, optional full stop and CRLF only',async()=>{
    add(text('Simple',marker.toLowerCase()));
    add(text('Full stop',marker+'.'));
    add(text('Both',both.toUpperCase()+'.').replace(/\n/g,'\r\n'));
    for (const line of [marker+'..', '>'+marker, ' '+marker, marker+' extra',marker+'\n'+both,
        '<!--\n'+marker, '<pre>\n'+marker, '<CODE>\n'+marker, marker+'\n'+marker, '~~~\n'+marker,'```txt\n'+marker, '/openislet hold\n'+marker]) add(text('Ignore',line));
    await poll();
    expect(queue().map(n=>n.body).sort()).toEqual(['Both','Full stop','Simple']);
    expect(queue().find(n=>n.body==='Both')!.placement).toBe('both');
  });

  it('checks permission again at publication, including destination, login, parent and visibility',async()=>{
    const row=add(text('A shared opener',both));
    await poll();
    const [n]=queue();
    expect(await check(n)).toBe(true);
    for (const edit of [{body:text('A shared opener')},{body:text('An edit',both)},{body:row.body+'\nLater'},
      {hidden:true},{bot:true},{authorId:999},{login:'other'},{parent:'DC_12'},{id:'DC_12'},{url:row.url+'2'}]) {
      remote.one=async()=>({...row,...edit});
      expect(await check(n)).toBe(false);
    }
    remote.one=async()=>null;
    expect(await check(n)).toBe(false);
    remote.one=async()=>({...row});
    expect(await check(n)).toBe(true);
    row.body=text('Updated',both);
    await poll();
    expect(await check(n)).toBe(false);
  });

  it('keeps destinations pinned even on pause, after erasure and after a changed sharing command',async()=>{
    const row=add(text('Shared',both));
    await poll(); approve(queue()[0]);
    row.body+='\nEdited later';
    await poll();
    expect(route(null,'notes',{paper,surface:'ORIGINS-001'}).body.notes).toHaveLength(1);
    row.body=text('Shared');
    await poll(); await poll();
    expect(queue()).toHaveLength(0);
    expect(route(null,'notes',{paper}).body.notes).toHaveLength(0);
    advance(31);
    await poll();
    expect(queue()).toHaveLength(0);
    row.body=text('Shared',both);
    await poll();
    expect(queue()).toMatchObject([{placement:'both'}]);
    expect(route(null,'notes',{paper}).body.notes).toHaveLength(0);
  });

  it('rechecks restored permission without resetting the decision token on every poll',async()=>{
    const row=add(text('Shared',both));
    await poll(); approve(queue()[0]);
    row.hidden=true; await poll();
    row.hidden=false; await poll();
    const [offer]=queue();
    await poll();
    expect(queue()).toMatchObject([{id:offer.id,revision:offer.revision,placement:'both',githubReturned:true}]);
    expect(await check(offer)).toBe(true);
    approve(offer);
    expect(queue()).toHaveLength(0);
  });

  it('keeps a prior reason private and supersedes a pending rewrite if it reverts to refused text',async()=>{
    const row=add(text('First'));
    await poll(); decline(queue()[0]);
    row.body=text('Better');
    await poll();
    expect(queue()).toMatchObject([{body:'Better'}]);
    expect(JSON.stringify(route(user,'mine',{paper}).body)).toContain('More detail');
    expect(JSON.stringify(route(null,'notes',{paper}).body)).not.toContain('More detail');
    row.body=text('First');
    await poll();
    expect(queue()).toHaveLength(0);
    row.body=text('Best');
    await poll();
    expect(queue()).toMatchObject([{body:'Best'}]);
  });

  it('reoffers an unreviewed edit once, keeping the published version until a new review',async()=>{
    const row=add(text('Original'));
    await poll(); const [n]=queue(); approve(n);
    row.body=text('New');
    await poll(); const [edit]=queue();
    advance(61);
    await poll(); await poll();
    expect(queue()).toMatchObject([{body:'New'}]);
    expect(queue()[0].id).not.toBe(edit.id);
    expect(await check(queue()[0])).toBe(true);
    advance(61);
    await poll(); await poll();
    expect(queue()).toHaveLength(0);
    expect(route(null,'thread',{paper,id:n.id}).body.note).toMatchObject({body:'Original'});
  });

  it('respects author withdrawal and moderator removal even after erasure and remote disappearance',async()=>{
    const a=add(text('Mine')), b=add(text('Other'));
    await poll(); const drafts=queue(); drafts.forEach(approve);
    const mine=drafts.find(n=>n.body==='Mine')!, other=drafts.find(n=>n.body==='Other')!;
    expect(route(user,'withdraw',{id:mine.id,revision:mine.revision}).status).toBe(200);
    expect(route(editor,'moderate',{id:other.id,revision:other.revision,action:'remove',reason:'Not suitable'}).status).toBe(200);
    advance(31); rows=[]; await poll();
    a.body=b.body=text('Revised'); rows=[a,b];
    await poll();
    expect(queue()).toHaveLength(0);
  });

  it('labels the owner decision only on the reviewed website copy, leaving source attribution intact',async()=>{
    const owner={...editor,owner:true};
    const row=add(text('By the owner'));
    Object.assign(row,{authorId:owner.id,login:owner.login});
    const original={...row};
    await poll();
    const [n]=queue();
    expect(await check(n)).toBe(true);
    expect(route(null,'notes',{paper}).body.notes).toEqual([]);
    expect(route(owner,'moderate',{id:n.id,revision:n.revision,action:'publish'}).status).toBe(200);
    await poll();
    expect(rows).toEqual([original]);
    expect(route(null,'thread',{paper,id:n.id}).body.note).toMatchObject({ownerReviewed:true,githubUrl:original.url});
  });

  it('checks the binding again when a competing read finishes first',async()=>{
    const alternate={...target,discussionId:'D_alternate'};
    const slower={...remote,snapshot:async()=>{
      await syncPaper(f.storage,alternate,remote,[editor.id],f.now);
      return [add(text('Wrong target'))];
    }};
    await expect(syncPaper(f.storage,target,slower,[editor.id],f.now)).rejects.toMatchObject({code:'pin_conflict'});
    expect(queue()).toHaveLength(0);
  });

  it('isolates malformed and conflicting settings, including duplicate aliases',()=>{
    const another={...target,paper:'OI-RES-002',number:7,discussionId:'D_90'};
    const parse=(...items:unknown[])=>githubTargets({DISCUSSION_GITHUB_OPEN:'true',DISCUSSION_GITHUB_APP_ID:'1',
      DISCUSSION_GITHUB_INSTALLATION_ID:'2',DISCUSSION_GITHUB_PRIVATE_KEY:'fake',DISCUSSION_GITHUB_TARGETS:JSON.stringify(items)});
    expect(parse(null,another,{...target,repositoryId:0},'bad')).toEqual([another]);
    expect(parse(another,target,{...target,paper:'OI-RES-001',discussionId:'D_88',owner:'other'})).toEqual([another]);
    expect(parse(target,target,another)).toEqual([another]);
  });
});
