// In-process test accounts and fake GraphQL. Never imported by the Worker.
import {createHash,randomBytes} from 'node:crypto';
import {makeDiscussionFixture} from './discussion-fixture';
import {discussionURL} from '../src/discussion/github-store';
import type {RemoteComment,Target} from '../src/discussion/github-types';
import {PREFIX} from '../src/discussion/http';

export const preferences={policy:'2026-12-25',identity:'handle',profile:true,assistant:true,history:true,paper:true,follow:true,source:true};
export const lead={tier:'Contributor',outcome:'lead',role:'Suggested comparing two versions of the evidence table.',check:'The editors opened a review of the two tables.',limits:'The check is still in progress.',reuse:'na',candidate:'ORIGINS-001',claim:'2'};
export const grant='\n\n/openislet share CC-BY-4.0';
export const sample='## Comparing the evidence tables\n\nCould you check the scope of the counts in the two tables?'+grant+' ORIGINS-001';
export const nonce=()=>randomBytes(32).toString('hex');

export async function sandbox(site='https://openislet.org',repo='t1d-origins'){
 const app=makeDiscussionFixture({siteOrigin:site});
 const accounts=app.accounts;
 accounts.set('reviewer',{id:104,login:'test-reviewer'});
 const targets:Target[]=['OI-RES-003','OCP-BOARD','OI-RES-001','OI-RES-002'].map((paper,i)=>({
    paper,owner:'example',repo,repositoryId:478,number:[3,4,1,2][i],discussionId:'D_local'+i,botLogin:'reader[bot]'}));
 const remote=new Map(targets.map(t=>[t.paper,[] as RemoteComment[]]));
 Object.assign(app.env,{
    DISCUSSION_CREDITS:'true',DISCUSSION_CREDIT_WRITE:'true',DISCUSSION_CREDIT_PUBLIC:'true',DISCUSSION_CREDIT_MCP:'true',
    DISCUSSION_MODERATORS:'103,104',DISCUSSION_AUTHOR_OPEN:'true',DISCUSSION_AUTHOR_CLIENT_ID:'local-only',DISCUSSION_AUTHOR_CLIENT_SECRET:'simulated-only',
    DISCUSSION_GITHUB_OPEN:'true',DISCUSSION_GITHUB_APP_ID:'21',DISCUSSION_GITHUB_INSTALLATION_ID:'34',
    DISCUSSION_GITHUB_PRIVATE_KEY:'in-memory-fixture',DISCUSSION_GITHUB_TARGETS:JSON.stringify(targets),DISCUSSION_MAX_AGE_MINUTES:'60'
 });
 const snapshot=async(t:Target)=>remote.get(t.paper)!.map(c=>({...c}));
 app.transport.remote={snapshot};
 const tokens=new Map<string,{login:string;id:number}>();
 const messages:Record<string,string>[]=[];
 let serial=200;
 function add(paper:string,code:string,body:string,parent:string|null=null){
    const t=targets.find(v=>v.paper===paper)!;
    const user=accounts.get(code)!;
    const id=++serial;
    const row={id:'DC_'+id,parent,url:discussionURL(t)+'#discussioncomment-'+id,authorId:user.id,login:user.login,bot:false,hidden:false,body};
    remote.get(paper)!.push(row);
    return row;
 }
 app.transport.fetch=async(input,init={})=>{
   const dest=String(input),auth=new Headers(init.headers).get('authorization')?.slice(7)??'';
   if(dest.startsWith('https://orcid.org/'))return app.provider(input,init);
   const b=JSON.parse(String(init.body??'{}'));
   if(dest==='https://github.com/login/oauth/access_token'&&b.client_id==='local-only'){
     const user=accounts.get(b.code);
     if(!user)return Response.json({error:'bad_verification_code'});
     const token=nonce();tokens.set(token,user);return Response.json({access_token:token});
   }
   if(dest==='https://api.github.com/applications/local-only/token'){
     tokens.delete(b.access_token);return new Response(null,{status:204});
   }
   if(!tokens.has(auth))return app.provider(input,init);
   const actor=tokens.get(auth)!;
   if(dest==='https://api.github.com/user')return Response.json(actor);
   if(dest!=='https://api.github.com/graphql')throw Error('unexpected connection');
   const v=b.variables,reply=b.query.startsWith('query AuthorParent');
   const t=targets.find(t=>reply?remote.get(t.paper)!.some(c=>c.id===v.id):t.discussionId===(v.input?.discussionId??v.id))!;
   const repository={databaseId:t.repositoryId,nameWithOwner:t.owner+'/'+t.repo,visibility:'PUBLIC'};
   const topic={id:t.discussionId,number:t.number,url:discussionURL(t),locked:false,repository};
   if(reply){
     const row=remote.get(t.paper)!.find(c=>c.id===v.id)!;
     return Response.json({data:{node:{id:row.id,url:row.url,replyTo:null,isMinimized:row.hidden,deletedAt:null,discussion:topic}}});
   }
   if(b.query.startsWith('query Author'))return Response.json({data:{node:topic}});
   if(!b.query.includes('addDiscussionComment(input:$input)'))throw Error('Unexpected mutation');
   messages.push(v.input);
   const code=[...accounts].find(([,a])=>a.id===actor.id)![0];
   const row=add(t.paper,code,v.input.body,v.input.replyToId??null);
   return Response.json({data:{addDiscussionComment:{comment:{url:row.url,databaseId:serial,author:{__typename:'User',databaseId:actor.id,login:actor.login},
     discussion:{id:t.discussionId},replyTo:row.parent?{id:row.parent}:null}}}});
 };
 const poll=async(dt=1000)=>{app.advance(dt);for(const _ of targets)await app.expire(app.now());};
 const call=(route:string,cookie='',body?:object)=>app.fetch(new Request(site+PREFIX+route,{
    method:body?'POST':'GET',headers:{cookie,origin:site,'content-type':'application/json'},
    body:body?JSON.stringify(body):undefined}));
 async function read(route:string,cookie='',body?:object){
    const res=await call(route,cookie,body);
    const result=await res.json() as Record<string,any>;
    if(!res.ok)throw Error(route+' '+res.status+' '+JSON.stringify(result));
    return result;
 }
 async function login(code:string,author=false,prior=''){
    const binding=nonce(),bindingHash=createHash('sha256').update(binding).digest('hex');
    const start=await read('login',prior,{bindingHash,remember:true,author});
    const state=new URL(start.url).searchParams.get('state');
    const res=await call('finish',prior,{state,binding,code});
    if(!res.ok)throw Error('login failed '+res.status);
    return res.headers.get('set-cookie')!.split(';')[0];
 }
 const notes=()=>app.sql.exec<{id:string;revision:string;remote:string}>('SELECT g.note AS id,g.remote,g.revision FROM discussion_github g').toArray();
 async function publish(editor:string,row:RemoteComment){
    const {id,revision}=notes().find(x=>x.remote===row.id)!;
    await read('moderate',editor,{id,revision,action:'publish'});
    return {note:id,revision};
 }
 const edit=(cookie:string,action:object)=>read('session',cookie).then(({user})=>read('credit-edit',cookie,{expectedLogin:user.login,action}));
 await poll();
 return {app,site,targets,remote,add,notes,call,read,edit,poll,login,messages,publish};
}
