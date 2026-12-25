import {describe,it,expect,vi,afterEach} from 'vitest';
import {makeWorld,installWorld,restore,callTool} from './queue-fakes';
import {sandbox,preferences,nonce,grant,sample,lead} from './credit-sandbox';
vi.mock('agents/mcp',async()=>import('agents/mcp/server'));
const board='OCP-BOARD',paper='OI-RES-003';
const tool='get_research_contributions';
async function start(){
 const box=await sandbox();
 const owner=await box.login('researcher',true),editor=await box.login('moderator'),other=await box.login('reviewer');
 const row=box.add(paper,'researcher',sample);
 await box.poll();
 const note=await box.publish(editor,row);
 const record=await box.edit(owner,{op:'open',...note,choice:preferences});
 const awarded=await box.edit(editor,{op:'review',...record,decision:lead});
 const directory=()=>box.read('credit-list');
 const mine=async()=> (await box.read('credit-inbox',owner)).items[0].records[0];
 return {...box,owner,editor,other,row,record,awarded,directory,mine};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()});
describe('Research credit',()=>{
 it.each([paper,board])('matches the exact author post on %s with no private choices in GitHub',async paper=>{
   const b=await sandbox(),who=await b.login('researcher',true),mod=await b.login('moderator');
   const text=paper===board?'## A different explanation\n\nSome text.'+grant:sample;
   const draft={requestId:nonce(),text,paper,confirmed:true,expectedLogin:'test-reader',recognition:{...preferences,identity:'name',name:'Private choice',source:false}};
   await b.read('post',who,draft);await b.poll();
   expect(b.messages).toHaveLength(1);
   expect(JSON.stringify(b.messages)).not.toMatch(/Private choice|profile|recognition/);
   expect(b.messages[0].body).toBe(text);
   const first=(await b.read('credit-inbox',who)).items[0];
   expect(first.records[0].choice.name).toBe('Private choice');
   expect((await b.read('credit-inbox?view=review',mod)).items[0].records[0].choice).toBeUndefined();
   expect((await b.read('credit-list')).items).toEqual([]);
   const link=b.remote.get(paper)![0];
   await b.publish(mod,link);
   const item=(await b.read('credit-inbox',who)).items;
   expect(item.length).toBe(1);
   if(paper===board)expect(item[0].ocp).toBe('OCP-0001');
   b.app.close();
 });
 it('prevents opt-in from crossing an edit before import, and rejects an unshared post',async()=>{
   const b=await sandbox(),who=await b.login('researcher',true);
   const send={requestId:nonce(),paper,confirmed:true,expectedLogin:'test-reader',recognition:preferences};
   expect((await b.call('post',who,{...send,text:'GitHub only'})).status).toBe(400);
   expect(b.messages.length).toBe(0);
   await b.read('post',who,{...send,text:sample});
   b.remote.get(paper)![0].body='## Edited\n\nText changed'+grant+' ORIGINS-001';
   await b.poll();expect((await b.read('credit-inbox',who)).items[0].records).toEqual([]);
   b.app.close();
 });
 it('tracks one cross-post, private appeals, two reviewers and a separate publication decision',async()=>{
   const b=await start();
   expect((await b.directory()).items).toMatchObject([{source:b.row.url,role:lead.role,name:'@test-reader',badge:'Contributor'}]);
   const change={...lead,tier:'Shield',outcome:'partial',use:{version:'v2',change:'Clarified denominators.',reference:'https://openislet.org/t1d-origins#step-2'}};
   const cmd=await b.edit(b.editor,{op:'review',decision:change,...b.awarded});
   const bad=(cookie:string,expectedLogin:string,action:object)=>b.call('credit-edit',cookie,{expectedLogin,action});
   expect((await bad(b.editor,'test-editor',{op:'confirm',...cmd})).status).toBe(403);
   expect((await bad(b.owner,'test-reader',{op:'confirm',...cmd})).status).toBe(403);
   expect((await bad(b.owner,'test-reader',{op:'choose',...b.record,choice:preferences})).status).toBe(409);
   let state=await b.edit(b.other,{op:'confirm',...cmd});
   expect((await b.read('credit-list?scope=history&candidate=ORIGINS-001')).items[0].adoption.version).toBe('v2');
   const edition={paper,format:'website',version:'v2'};
   const read=async()=>(await b.read('credit-list?scope=edition&article='+paper+'&version=v2')).items;
   state=await b.edit(b.editor,{op:'proof',...state,edition,title:'Research update',description:'checked the new counts.'});
   const id=(await b.mine()).proofs[0].id;
   expect((await bad(b.editor,'test-editor',{op:'release',id,...state})).status).toBe(409);
   state=await b.edit(b.owner,{op:'answer',...state,id,answer:'approved'});
   expect(await read()).toEqual([]);
   state=await b.edit(b.editor,{op:'release',...state,id});
   expect(await read()).toEqual([{wording:'@test-reader checked the new counts.'}]);
   state=await b.edit(b.owner,{op:'challenge',...state,reason:'Please recheck.'});
   expect(await read()).toEqual([]);expect((await b.directory()).items).toEqual([]);
   expect((await bad(b.other,'test-reviewer',{op:'resolve',...state,reason:'Checked.'})).status).toBe(403);
   state=await b.edit(b.editor,{op:'resolve',...state,reason:'Resolved.'});
   expect((await b.directory()).items[0].badge).toBe('Shield');
   b.app.advance(3600001);
   expect((await b.call('credit-list')).status).toBe(503);
   b.app.env.DISCUSSION_CREDIT_WRITE='false';
   await b.edit(b.owner,{op:'choose',...state,choice:{...preferences,source:false,history:false,paper:false,profile:false,assistant:false,follow:false}});
   await b.poll();expect((await b.directory()).items).toEqual([]);
   b.app.close();
 });
 it('stops public credit on GitHub changes and preserves account boundaries',async()=>{
   const b=await start();
   const visitor=await b.login('visitor');
   expect((await b.read('credit-inbox',visitor)).items).toEqual([]);
   expect((await b.call('credit-inbox?view=review',visitor)).status).toBe(403);
   expect((await b.call('credit-lookup')).status).toBe(404);
   expect((await b.call('credit-edit',visitor,{expectedLogin:'test-visitor',action:{op:'choose',...b.awarded,choice:preferences}})).status).toBe(404);
   b.row.body=sample.replace('scope','source');
   await b.poll();expect((await b.directory()).items).toEqual([]);
   b.row.hidden=true;await b.poll();expect((await b.directory()).items).toEqual([]);
   b.app.close();
 });
 it('exposes only the opt-in projection through the real MCP Worker and disables it independently',async()=>{
   const b=await start();
   const w=await makeWorld({DISCUSSION_OPEN:'true'});
   Object.assign(w.env,{DISCUSSION:b.app.env.DISCUSSION,DISCUSSION_CREDITS:'true',DISCUSSION_CREDIT_PUBLIC:'true',DISCUSSION_CREDIT_MCP:'true'});
   installWorld(w);
   try{
     const lookup=async()=> (await callTool(w,tool,{candidate:'ORIGINS-001'})).result;
     const first=await lookup();
     expect(first?.structuredContent?.items).toMatchObject([{role:lead.role,badge:'Contributor'}]);
     expect(JSON.stringify(first)).not.toMatch(/"choice"|expectedLogin|test-editor|test-reviewer|research_event/);
     await b.edit(b.owner,{op:'choose',...b.awarded,choice:{...preferences,assistant:false}});
     expect((await lookup())?.structuredContent?.items).toEqual([]);
     expect((await b.directory()).items).toHaveLength(1);
     w.env.DISCUSSION_CREDIT_MCP='false';
     expect((await lookup())?.structuredContent).toBeUndefined();
   }finally{restore();b.app.close()}
 });
});

describe('Consent remains attached to actual work',()=>{
 it('keeps withdrawal available when new credit decisions and public listings are paused',async()=>{
   const b=await start();
   try{
    b.app.env.DISCUSSION_CREDIT_PUBLIC='false';
    b.app.env.DISCUSSION_CREDIT_WRITE='false';
    expect((await b.call('credit-list')).status).toBe(503);
    expect((await b.call('credit-edit',b.editor,{expectedLogin:'test-editor',action:{op:'review',...b.awarded,decision:lead}})).status).toBe(503);
    await b.edit(b.owner,{op:'choose',...b.awarded,choice:{...preferences,profile:false,source:false,assistant:false,paper:false,history:false,follow:false}});
    b.app.env.DISCUSSION_CREDIT_PUBLIC='true';
    expect((await b.directory()).items).toEqual([]);
   }finally{b.app.close()}
 });
 it('starts the private retention period when an old source is withdrawn and never republishes it',async()=>{
   const b=await start();
   try{
    const day=86400000;
    const saved=()=>b.app.sql.exec('SELECT blocked FROM research_work').toArray();
    b.app.sql.exec('UPDATE research_work SET changed=?',b.app.now()-40*day);
    b.row.hidden=true;
    await b.poll();
    expect((await b.directory()).items).toEqual([]);
    expect(saved()).toHaveLength(1);
    await b.poll(29*day);
    expect(saved()).toHaveLength(1);
    await b.poll(2*day);
    expect(saved()).toHaveLength(0);
   }finally{b.app.close()}
 });
 it('does not revive a citation after an edited version is declined',async()=>{
   const b=await start();
   b.row.body=sample.replace('scope','scope and date');await b.poll();
   const edit=(await b.read('review',b.editor)).notes[0];
   await b.read('moderate',b.editor,{id:edit.id,revision:edit.revision,action:'decline',reason:'Needs context.'});
   await b.poll();expect((await b.directory()).items).toEqual([]);
   b.app.close();
 });
 it('handles an author reply, manual opt-in after nomination, a new role and an opt-out independently',async()=>{
   const b=await start(),visitor=await b.login('visitor');
   const reply=b.add(paper,'visitor','Please check this response.'+grant,b.row.id);
   await b.poll();const note=await b.publish(b.editor,reply);
   const nomination=await b.edit(b.editor,{op:'open',...note});
   const first=await b.edit(b.editor,{op:'review',...nomination,decision:lead});
   expect((await b.directory()).items).toMatchObject([{name:'@test-visitor',source:reply.url},{name:'@test-reader'}]);
   const named=await b.edit(visitor,{op:'choose',...first,choice:{...preferences,identity:'name',name:'A. Reader',source:false}});
   const extra=await b.edit(b.editor,{op:'open',...note,part:'followup'});
   expect(extra.ref).not.toBe(named.ref);
   const list=await b.directory();expect(list.items.length).toBe(2);
   const publicAlias=list.items.find((x:any)=>x.name==='A. Reader');
   expect(publicAlias.source).toBeUndefined();expect(publicAlias.person).toBeUndefined();
   b.row.hidden=true;await b.poll();expect((await b.directory()).items).toEqual([]);
   b.app.close();
 });
 it('exports only the released words for the exact edition, and withdraws them on preference changes',async()=>{
   const b=await start(),url='credit-export?format=pdf&version=v3&paper='+paper;
   const edition={paper,version:'v3',format:'pdf'};
   let state=await b.edit(b.editor,{op:'proof',...b.awarded,edition,title:'New edition',description:'flagged a question.'});
   const id=(await b.mine()).proofs[0].id;
   expect((await b.call(url,b.owner)).status).toBe(403);
   state=await b.edit(b.owner,{op:'answer',...state,id,answer:'approved'});
   expect((await b.read(url,b.editor)).lines).toEqual([]);
   state=await b.edit(b.editor,{op:'release',...state,id});
   expect((await b.read(url,b.editor)).lines).toMatchObject([{wording:'@test-reader flagged a question.'}]);
   expect((await b.read(url.replace('pdf','zenodo-file'),b.editor)).lines).toEqual([]);
   await b.edit(b.owner,{op:'choose',...state,choice:{...preferences,paper:false}});
   expect((await b.read(url,b.editor)).lines).toEqual([]);
   expect((await b.directory()).items.length).toBe(1);
   b.app.close();
 });
 it('rejects unrecognised finding IDs, checks programme boundaries and suppresses founder awards',async()=>{
   const b=await start();
   for(const decision of [{...lead,claim:'E2.999a'},{...lead,article:'OI-RES-001'},{...lead,tier:'Catalyst'}]){
     const response=await b.call('credit-edit',b.editor,{expectedLogin:'test-editor',action:{op:'review',...b.awarded,decision}});
     expect(response.status).toBe(400);
   }
   b.app.env.DISCUSSION_FOUNDER_IDS='101';
   expect((await b.directory()).items[0].badge).toBeUndefined();
   b.app.close();
 });
});

describe('Public recognition of reviewed GitHub work',()=>{
 const hidden={...preferences,profile:false,assistant:false,source:false,history:false,paper:false,follow:false};
 const signal={...lead,tier:'Signal',outcome:'partial',check:'Private assessment',limits:'Private details'};
 it('lists two distinct public awards once each, including earlier editor decisions, with no private or assistant fields',async()=>{
   const b=await sandbox();
   try{
     const who=await b.login('researcher'),editor=await b.login('moderator');
     const first=b.add(paper,'researcher',sample),second=b.add(paper,'researcher','## New evidence\n\nAn independent check.'+grant);
     await b.poll();
     const get=async()=> (await b.read('credit-list?scope=directory')).items;
     for (const [i,post] of [first,second].entries()){
       const note=await b.publish(editor,post);
       const award=await b.edit(editor,{op:'open',...note});
       expect(await get()).toHaveLength(i);
       await b.edit(editor,{op:'review',...award,decision:{...signal,claim:i?'2.15':'2.12'}});
     }
     // The previous version stored no default policy. Simulate its records.
     b.app.sql.exec("UPDATE research_work SET doc=json_remove(doc,'$.directoryDefault')");
     const list=await get();
     expect(list).toHaveLength(2);
     expect(new Set(list.map((item:any)=>item.person)).size).toBe(1);
     expect(list).toMatchObject([{name:'@test-reader',badge:'Signal',role:'New evidence',claim:'2.15'},
       {badge:'Signal',name:'@test-reader',claim:'2.12',source:first.url}]);
     expect(JSON.stringify(list)).not.toMatch(/Private|choice|actor|generation|assistant|limits|checked|suggested comparing/i);
     expect((await b.read('credit-list?scope=history')).items).toEqual([]);
     expect((await b.read('credit-list?scope=edition&article=OI-RES-003&version=v1')).items).toEqual([]);
     expect((await b.read('credit-inbox',who)).items[0].records[0]).toMatchObject({directoryDefault:true});
     expect((await b.read('credit-inbox',who)).items[0].records[0].choice).toBeUndefined();
     const w=await makeWorld({DISCUSSION_OPEN:'true'});
     Object.assign(w.env,{DISCUSSION:b.app.env.DISCUSSION,DISCUSSION_CREDITS:'true',DISCUSSION_CREDIT_PUBLIC:'true',DISCUSSION_CREDIT_MCP:'true'});
     installWorld(w);
     try{expect((await callTool(w,tool,{candidate:'ORIGINS-001'})).result?.structuredContent?.items).toEqual([])}
     finally{restore()}
     b.app.env.DISCUSSION_FOUNDER_IDS='101';expect(await get()).toEqual([]);
     b.app.env.DISCUSSION_FOUNDER_IDS='';
     first.hidden=true;await b.poll();expect(await get()).toHaveLength(1);
     second.body=second.body.replace('independent','updated');await b.poll();expect(await get()).toEqual([]);
   }finally{b.app.close()}
 });
 it('respects an explicit stop through re-review and expiry, including an old withdrawal',async()=>{
   const b=await sandbox();
   try{
     const who=await b.login('researcher'),editor=await b.login('moderator');
     const row=b.add(paper,'researcher',sample);await b.poll();
     const rec=await b.edit(editor,{op:'open',...await b.publish(editor,row)});
     const approved=await b.edit(editor,{op:'review',...rec,decision:signal});
     expect((await b.read('credit-list')).items).toHaveLength(1);
     const next=await b.edit(who,{op:'choose',...approved,choice:hidden});
     b.app.sql.exec("UPDATE research_work SET doc=json_remove(doc,'$.directoryDefault')");
     await b.edit(editor,{op:'review',...next,decision:signal});
     expect((await b.read('credit-list')).items).toEqual([]);
     await b.poll(366*86400000);
     expect((await b.read('credit-list')).items).toEqual([]);
   }finally{b.app.close()}
 });
 it('preserves a private choice made before the post is reviewed',async()=>{
   const b=await sandbox();
   try{
     const who=await b.login('researcher',true),editor=await b.login('moderator');
     await b.read('post',who,{requestId:nonce(),paper,confirmed:true,expectedLogin:'test-reader',recognition:hidden,text:sample});
     await b.poll();
     await b.publish(editor,b.remote.get(paper)![0]);
     const rec=(await b.read('credit-inbox?view=review',editor)).items[0].records[0];
     await b.edit(editor,{op:'review',ref:rec.ref,generation:rec.generation,decision:signal});
     expect((await b.read('credit-list')).items).toEqual([]);
   }finally{b.app.close()}
 });
});
