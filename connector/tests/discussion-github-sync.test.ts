// Run the production synchronizer against SQLite and an in-memory discussion.
// No network, user session, installation key, account or public repository.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeDiscussionFixture } from './discussion-fixture';
import { notes } from '../src/discussion/notes';
import { syncPaper } from '../src/discussion/github-sync';
import { discussionURL } from '../src/discussion/github-store';
import { SyncProblem, type Remote, type RemoteComment, type Target } from '../src/discussion/github-types';
import type { Actor } from '../src/discussion/types';

const target:Target = {
  paper:'OI-RES-003', owner:'example', repo:'example-discussion', repositoryId:33,
  discussionId:'D_test', number:6, botLogin:'example-app[bot]',
};
const paper=target.paper;
const mirror=discussionURL(target);
const actor=(id:number,moderator=false):Actor=>({id,login:'user-'+id,moderator,remembered:false});
const reader=actor(101), reviewer=actor(103,true), other=actor(104,true);
const optIn=(text:string)=>'## Sample table\n\n'+text+'\n\n/openislet share CC-BY-4.0';
type Entry={id:string;revision?:string;githubUrl?:string;body:string;replies:Entry[]};
let fixture:ReturnType<typeof makeDiscussionFixture>;
let comments:Map<string,RemoteComment>;
let remote:Remote;
let next:number;

function github(body:string, options:Partial<RemoteComment>={}) {
  const key=++next;
  const c:RemoteComment={
    id:'DC_'+key,url:mirror+'#discussioncomment-'+key,body,login:reader.login,authorId:reader.id,
    bot:false,hidden:false,parent:null,...options,
  };
  comments.set(c.id,c);
  return c;
}

beforeEach(()=>{
  fixture=makeDiscussionFixture();
  comments=new Map();
  next=100;
  remote={snapshot:async()=>Array.from(comments.values(),c=>({...c}))};
});
afterEach(()=>fixture.close());

const poll=(source=remote,t=target)=>syncPaper(fixture.storage,t,source,[reviewer.id,other.id],fixture.now);
const call=(user:Actor|null,route:string,body:Record<string,unknown>)=>fixture.storage.transactionSync(
  ()=>notes(fixture.sql,user,route,body,fixture.now(),{targets:[target]}));
const queue=()=>call(reviewer,'review',{paper}).body.notes as Entry[];
const published=()=>call(null,'notes',{paper}).body.notes as Entry[];
const find=(id:string)=>call(null,'thread',{paper,id});
const thread=(id:string)=>find(id).body.note as Entry;
const decision=(n:Entry,action='publish',user=reviewer)=>call(user,'moderate',{
  id:n.id,action,...(n.revision?{revision:n.revision}:{}),...(action==='decline'?{reason:'Private explanation'}:{}),
});
const approve=(n:Entry,user=reviewer)=>expect(decision(n,'publish',user).status).toBe(200);
function respond(body:string,source:RemoteComment) {
  return github(optIn(body),{parent:source.id,authorId:102,login:'user-102'});
}

describe('read-only source and approved website copies',()=>{
  it('refuses to reassign a pinned discussion to another article even when only that article is configured',async()=>{
    await poll();
    const changed={...target,paper:'OI-RES-002'};
    const source=github(optIn('Belongs to the original article'));
    let snapshots=0;
    await poll({...remote,snapshot:async()=>{++snapshots;return [source];}},changed);
    expect(snapshots).toBe(0);
    const request=(route:string,user:Actor|null)=>fixture.storage.transactionSync(
      ()=>notes(fixture.sql,user,route,{paper:changed.paper},fixture.now(),{targets:[changed]}));
    expect(request('bridge',null).body.url).toBeUndefined();
    expect(request('review',reviewer).body.notes).toEqual([]);
    await poll();
    expect(queue()).toMatchObject([{paper,body:'Belongs to the original article'}]);
  });

  it('preserves source links, leaves GitHub untouched and only approves individual replies',async()=>{
    const root=github(optIn('The opener'));
    const child=respond('A response',root);
    const input=[{...root},{...child}];
    await poll();
    expect(queue()).toHaveLength(1);
    const [n]=queue();
    approve(n);
    await poll();
    expect(thread(n.id)).toMatchObject({githubOrigin:true,githubUrl:root.url,replies:[]});
    expect(thread(n.id)).not.toHaveProperty('mirrorable');
    expect(queue()).toMatchObject([{githubUrl:child.url}]);
    approve(queue()[0]);
    expect(thread(n.id)).toMatchObject({githubUrl:root.url,replies:[{githubUrl:child.url}]});
    expect(call(reader,'withdraw',{id:n.id,revision:n.revision}).status).toBe(200);
    await poll();
    expect([...comments.values()]).toEqual(input);
    expect(queue()).toHaveLength(0);
    expect(thread(n.id)).toMatchObject({withdrawn:true,replies:[{githubUrl:child.url}]});
  });

  it('keeps a public GitHub comment with no sharing directive completely outside review',async()=>{
    const root=github('Just on GitHub');
    respond('A reply on an unshared opener',root);
    await poll();
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
    expect(fixture.sql.exec('SELECT body FROM discussion_notes').toArray()).toEqual([]);
  });
});

describe('permission given again on GitHub',()=>{
  const share='/openislet share CC-BY-4.0';
  async function live(text='Approved text',options:Partial<RemoteComment>={}) {
    const source=github(optIn(text),options);
    await poll();
    const n=queue().find(e=>e.body===text)!;
    approve(n);
    return {source,n};
  }

  it('keeps the approved version when the author adds a line below the sharing line',async()=>{
    const {source,n}=await live();
    source.body=optIn('Approved text')+'\n\nEdit: fixed a typo';
    await poll(); await poll();
    expect(thread(n.id).body).toBe('Approved text');
    expect(queue()).toEqual([]);
    source.body='## Sample table\n\nApproved text\n\nEdit: fixed a typo\n\n'+share;
    await poll();
    expect(queue()).toMatchObject([{githubEdit:true}]);
    approve(queue()[0]);
    expect(thread(n.id).body).toContain('Edit: fixed a typo');
  });

  it('brings a paused contribution back to review, never straight to the page, and keeps its link',async()=>{
    const {source,n}=await live();
    source.body='Approved text';
    await poll();
    expect(find(n.id).status).toBe(404);
    source.body=optIn('Approved text');
    await poll(); await poll();
    expect(find(n.id).status).toBe(404);
    expect(published()).toEqual([]);
    expect(queue()).toMatchObject([{githubEdit:true,githubReturned:true,body:'Approved text'}]);
    expect(queue()).toHaveLength(1);
    approve(queue()[0]);
    expect(thread(n.id)).toMatchObject({id:n.id,body:'Approved text',verified:false,githubUrl:source.url});
    await poll();
    expect(queue()).toEqual([]);
    expect(thread(n.id).body).toBe('Approved text');
  });

  it('restores a comment a maintainer hid by mistake, and reopens its thread to responses',async()=>{
    const {source,n}=await live();
    respond('A GitHub response',source); await poll(); const [response]=queue();
    approve(response);
    source.hidden=true;
    await poll();
    expect(thread(n.id)).toMatchObject({withdrawn:true,replies:[{id:response.id}]});
    source.hidden=false;
    await poll();
    // Other people's responses stay visible while the opener waits.
    expect(thread(n.id)).toMatchObject({withdrawn:true,replies:[{id:response.id}]});
    approve(queue()[0]);
    expect(thread(n.id)).toMatchObject({body:'Approved text',replies:[{id:response.id}]});
    expect(thread(n.id)).not.toHaveProperty('withdrawn');
    respond('Another response',source); await poll(); expect(queue()).toMatchObject([{body:'Another response'}]);
  });

  it('does not offer a refused version twice, and withdraws the offer with the permission',async()=>{
    const {source}=await live();
    source.body='Approved text';
    await poll();
    source.body=optIn('Approved text');
    await poll();
    expect(decision(queue()[0],'decline').status).toBe(200);
    await poll(); await poll();
    expect(queue()).toEqual([]);
    source.body=optIn('A better version');
    await poll();
    expect(queue()).toMatchObject([{body:'A better version'}]);
    source.body='A better version';
    await poll();
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
  });

  it('never revives what its author withdrew here, or what a moderator removed',async()=>{
    const {source,n}=await live('First');
    expect(call(reader,'withdraw',{id:n.id,revision:thread(n.id).revision}).status).toBe(200);
    const {source:second,n:m}=await live('Second');
    expect(call(reviewer,'moderate',{id:m.id,action:'remove',reason:'Private explanation',revision:thread(m.id).revision}).status).toBe(200);
    for (const text of ['Third','Fourth']) {
      source.body=second.body=text;
      await poll();
      source.body=second.body=optIn(text);
      await poll(); await poll();
    }
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
  });

  it('refuses another account, and a moderator still cannot approve their own return',async()=>{
    const {source}=await live('Mine',{authorId:101});
    source.body='Mine';
    await poll();
    Object.assign(source,{body:optIn('Mine'),authorId:102,login:'user-102'});
    await poll();
    expect(queue()).toEqual([]);
    const own=github(optIn('By a moderator'),{authorId:reviewer.id,login:reviewer.login});
    await poll();
    approve(queue()[0],other);
    own.body='By a moderator';
    await poll();
    own.body=optIn('By a moderator');
    await poll();
    expect(decision(queue()[0]).status).toBe(403);
    expect(decision(queue()[0],'publish',other).status).toBe(200);
  });

  it('gives a returned opener 30 days for review, then lets go of it without an error',async()=>{
    const {source,n}=await live();
    respond('Keeps the thread open',source); await poll(); const [response]=queue();
    approve(response);
    source.body='Approved text';
    await poll();
    fixture.advance(29*86_400_000);
    source.body=optIn('Approved text');
    await poll();
    fixture.advance(29*86_400_000);
    expect(queue()).toHaveLength(1);
    const [offer]=queue();
    fixture.advance(2*86_400_000);
    // The opener's text and account have now been erased, but its responses remain.
    expect(decision(offer).status).toBe(409);
    await poll();
    expect(queue()).toEqual([]);
    expect(thread(n.id)).toMatchObject({withdrawn:true,login:'',body:'',replies:[{id:response.id}]});
  });

  it('treats a return after the 30-day erasure as a new contribution',async()=>{
    const {source,n}=await live();
    source.body='Approved text';
    await poll();
    fixture.advance(31*86_400_000);
    await poll();
    source.body=optIn('Approved text');
    await poll(); await poll();
    expect(queue()).toHaveLength(1);
    expect(queue()[0].id).not.toBe(n.id);
    approve(queue()[0]);
    expect(published()).toHaveLength(1);
  });
});

describe('GitHub revisions and independent review',()=>{
  it('ignores untagged posts, non-final directives, bots, hidden comments and zero author IDs',async()=>{
    github('Ordinary GitHub discussion #OpenIslet');
    github(optIn('Not the end')+'\nAnother line');
    github(optIn('Automated'),{bot:true});
    github(optIn('Hidden'),{hidden:true});
    github(optIn('Unknown'),{authorId:0});
    await poll();
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
  });

  it('deduplicates polls, rejects stale and missing revision tokens and keeps published content immutable until an edit is approved',async()=>{
    const source=github(optIn('Initial'));
    await poll(); await poll();
    expect(queue()).toHaveLength(1);
    const [initial]=queue();
    expect(published()).toEqual([]);
    expect(find(initial.id).status).toBe(404);
    source.body=optIn('Revised before approval');
    await poll();
    const [changed]=queue();
    expect(changed.revision).toBeTruthy();
    expect(changed.revision).not.toBe(initial.revision);
    expect(decision(initial).status).toBe(409);
    expect(decision({...changed,revision:undefined}).status).toBe(409);
    approve(changed);
    expect(decision(changed,'verify').status).toBe(200);
    source.body=optIn('Edit awaiting review');
    await poll(); await poll();
    const [edit]=queue();
    expect(edit).toMatchObject({githubEdit:true,githubOrigin:true,body:'Edit awaiting review'});
    expect(find(edit.id).status).toBe(404);
    expect(thread(changed.id)).toMatchObject({body:'Revised before approval',verified:true});
    expect(decision(edit,'decline').status).toBe(200);
    await poll();
    expect(queue()).toEqual([]);
    expect(thread(changed.id)).toMatchObject({body:'Revised before approval',verified:true});
    source.body=optIn('Independent update');
    await poll();
    approve(queue()[0]);
    await poll();
    expect(queue()).toEqual([]);
    expect(thread(changed.id)).toMatchObject({body:'Independent update',verified:false,githubUrl:source.url});
    expect(decision(changed,'verify').status).toBe(409);
  });

  it('gives only the reviewer the approved version beside an edit',async()=>{
    const source=github(optIn('Approved wording'));
    await poll(); const [n]=queue();
    expect(n).not.toHaveProperty('approved');
    approve(n);
    source.body=optIn('Edited wording');
    await poll();
    expect(queue()).toMatchObject([{body:'Edited wording',approved:{title:'Sample table',body:'Approved wording'}}]);
    const mine=call(reader,'mine',{paper}).body.notes as Entry[];
    for (const entry of [...mine,thread(n.id),...published()]) expect(entry).not.toHaveProperty('approved');
    approve(queue()[0]);
    expect(thread(n.id).body).toBe('Edited wording');
  });

  it('does not publish an edit superseded while the review queue was open',async()=>{
    const source=github(optIn('Original'));
    await poll(); const [n]=queue(); approve(n);
    source.body=optIn('Draft two');
    await poll(); const [stale]=queue();
    source.body=optIn('Draft three');
    await poll();
    expect(decision(stale).status).not.toBe(200);
    expect(thread(n.id).body).toBe('Original');
    expect(queue()).toHaveLength(1);
    approve(queue()[0]);
    expect(thread(n.id).body).toBe('Draft three');
  });

  it('keeps the approved version when a consented GitHub edit exceeds 20,000 characters, then queues a valid edit',async()=>{
    const source=github(optIn('Approved version'));
    await poll();
    const [n]=queue(); approve(n);
    source.body=optIn('Unapproved draft');
    await poll();
    const [superseded]=queue();
    source.body=optIn('x'.repeat(20_100));
    await poll(); await poll();
    expect(queue()).toEqual([]);
    expect(decision(superseded).status).not.toBe(200);
    expect(find(n.id).status).toBe(200);
    expect(thread(n.id).body).toBe('Approved version');
    source.body=optIn('Shorter revision');
    await poll(); await poll();
    expect(queue()).toMatchObject([{body:'Shorter revision',githubEdit:true}]);
    expect(thread(n.id).body).toBe('Approved version');
    approve(queue()[0]);
    expect(thread(n.id).body).toBe('Shorter revision');
  });

  it('refuses incomplete snapshots without dropping approved notes or pending versions',async()=>{
    const source=github(optIn('An approved comment'));
    await poll(); const [n]=queue(); approve(n);
    source.body=optIn('Revised');
    await poll();
    const waiting=queue();
    await expect(poll({...remote,snapshot:async()=>{throw new Error('Partial response');}})).rejects.toThrow();
    await expect(poll({...remote,snapshot:async()=>[{...source,parent:'DC_missing'}]})).rejects.toThrow();
    await expect(poll({...remote,snapshot:async()=>[source,source]})).rejects.toThrow();
    expect(thread(n.id).body).toBe('An approved comment');
    expect(queue()).toEqual(waiting);
    source.body='Opted out';
    await poll();
    expect(queue()).toEqual([]);
    expect(find(n.id).status).toBe(404);
    expect(comments.get(source.id)?.body).toBe('Opted out');
  });

  it('defers replies until the root is approved and enforces reviewer conflicts even after the opener is scrubbed',async()=>{
    const source=github(optIn('An opener'),{authorId:reviewer.id,login:reviewer.login});
    github(optIn('A reply'),{parent:source.id});
    await poll();
    expect(queue()).toHaveLength(1);
    const [n]=queue();
    expect(decision(n).status).toBe(403);
    approve(n,other);
    await poll();
    const [response]=queue();
    expect(response).toMatchObject({parent:n.id,ownThread:true});
    expect(decision(response).status).toBe(403);
    approve(response,other);
    source.hidden=true;
    await poll();
    fixture.advance(31*86_400_000);
    await poll();
    expect(thread(n.id)).toMatchObject({withdrawn:true,login:'',replies:[{body:'A reply'}]});
    expect(decision(response,'verify').status).toBe(403);
    expect(decision(response,'verify',other).status).toBe(200);
  });

  it('only reoffers changed declined originals and retries an expired pending original once',async()=>{
    const refused=github(optIn('Decline'));
    await poll();
    expect(decision(queue()[0],'decline').status).toBe(200);
    github(optIn('Let expire'));
    await poll();
    expect(queue()).toHaveLength(1);
    fixture.advance(61*86_400_000);
    await poll(); await poll();
    expect(queue().map(n=>n.body)).toEqual(['Let expire']);
    refused.body=optIn('Later version');
    await poll(); await poll();
    expect(queue().map(n=>n.body).sort()).toEqual(['Later version','Let expire']);
    const later=queue().find(n=>n.body==='Later version')!;
    expect(decision(later,'decline').status).toBe(200);
    refused.body=optIn('Decline');
    fixture.advance(61*86_400_000);
    await poll(); await poll();
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
  });
});

describe('settings and recovery',()=>{
  it('leaves a mistyped discussion correctable, and offers a copy only once the real one was read',async()=>{
    const wrong={...target,discussionId:'D_mistyped'};
    const bridge=(t:Target)=>fixture.storage.transactionSync(
      ()=>notes(fixture.sql,null,'bridge',{paper},fixture.now(),{targets:[t]})).body.url;
    expect(bridge(wrong)).toBeUndefined();
    await expect(poll({...remote,snapshot:async()=>{throw new SyncProblem('unconfirmed');}},wrong)).rejects.toMatchObject({code:'unconfirmed'});
    expect(bridge(target)).toBeUndefined();
    github(optIn('After the correction'));
    await poll();
    expect(bridge(target)).toBe(mirror);
    expect(queue()).toHaveLength(1);
    // Once real contributions depend on it, moving it still needs a deliberate migration.
    expect(await poll(remote,wrong)).toBe('pin_conflict');
    expect(bridge(wrong)).toBeUndefined();
  });
});
