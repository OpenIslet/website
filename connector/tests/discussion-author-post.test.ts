// Exercise the HTTP adapter, Durable Object, PKCE exchange and one-time GraphQL
// writer. Provider traffic stays in this process. No test may reach the network.
import { createHash, randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { discussionURL } from '../src/discussion/github-store';
import type { RemoteComment, Target } from '../src/discussion/github-types';
import { DiscussionRoom } from '../src/discussion/room';
import { PREFIX } from '../src/discussion/http';
import { exampleOrcid, makeDiscussionFixture } from './discussion-fixture';

const site='https://openislet.org', api='https://mcp.openislet.org'+PREFIX, minute=60000;
const target:Target={owner:'example',repo:'sample',repositoryId:43,discussionId:'D_board',number:5,
  botLogin:'reader[bot]',paper:'OCP-BOARD'};
const url=discussionURL(target), reader='test-reader';
const grant='\n\n/openislet share CC-BY-4.0';
const firstText='## An example\n\nOriginal text for the test'+grant;
const writer='author-app', key='only-for-the-simulated-provider';
const nonce=()=>randomBytes(32).toString('hex');
const digest=(text:string)=>createHash('sha256').update(text).digest('hex');
const draft=(text=firstText)=>({paper:target.paper,text,confirmed:true,expectedLogin:reader,requestId:nonce()});
type Input=Record<string,unknown>;
let app:ReturnType<typeof makeDiscussionFixture>, mutations:Input[], rows:RemoteComment[];
let repository:Input, topic:Input, failWrite:string, redirect:boolean;
let revokeCount:number, delayRead:(()=>Promise<void>)|undefined;
let author={id:101,login:reader};
const postUrl=(index:number)=>url+'#discussioncomment-'+index;
const roles=new Map<string,{id:number;login:string}>();
beforeEach(async()=>{
  vi.stubGlobal('fetch',vi.fn(()=>{throw Error('Network is disabled');}));
  vi.spyOn(console,'warn').mockImplementation(()=>{});
  app=makeDiscussionFixture();
  Object.assign(app.env,{
    DISCUSSION_AUTHOR_OPEN:'true',DISCUSSION_AUTHOR_CLIENT_ID:writer,DISCUSSION_AUTHOR_CLIENT_SECRET:key,
    DISCUSSION_GITHUB_OPEN:'true',DISCUSSION_GITHUB_APP_ID:'21',DISCUSSION_GITHUB_INSTALLATION_ID:'34',
    DISCUSSION_GITHUB_PRIVATE_KEY:'in-memory-fixture',DISCUSSION_GITHUB_TARGETS:JSON.stringify([target]),
    DISCUSSION_MAX_AGE_MINUTES:'360',
  });
  mutations=[];rows=[];failWrite='';redirect=false;revokeCount=0;delayRead=undefined;
  author={id:101,login:reader};
  roles.clear();
  repository={databaseId:target.repositoryId,nameWithOwner:target.owner+'/'+target.repo,visibility:'PUBLIC'};
  topic={id:target.discussionId,number:target.number,url,locked:false,repository};
  app.transport.remote={snapshot:async()=>rows.map(row=>({...row}))};
  app.transport.fetch=async(input,init={})=>{
    const dest=String(input), h=new Headers(init.headers), auth=h.get('authorization');
    if (dest.startsWith('https://orcid.org/')) return app.provider(input,init);
    const body=JSON.parse(String(init.body??'{}'));
    if (dest==='https://github.com/login/oauth/access_token' && body.client_id===writer) {
      expect(body.client_secret).toBe(key);
      const user=app.accounts.get(body.code);
      if (!user) return Response.json({error:'bad_verification_code'});
      const token='simulated-author-'+nonce();
      roles.set(token,user);
      return Response.json({access_token:token});
    }
    if (dest==='https://api.github.com/applications/'+writer+'/token') {
      expect(init.method).toBe('DELETE');
      expect(auth).toBe('Basic '+btoa(writer+':'+key));
      expect(roles.delete(body.access_token)).toBe(true);
      revokeCount++;
      return new Response(null,{status:204});
    }
    if (dest==='https://api.github.com/user' && auth?.startsWith('Bearer simulated-author-')) {
      const user=roles.get(auth.slice(7));
      return Response.json(user?.id===101?author:user);
    }
    if (dest!=='https://api.github.com/graphql') return app.provider(input,init);
    expect(init.method).toBe('POST');
    expect(roles.has(auth?.slice(7)??'')).toBe(true);
    const {query,variables}=body;
    if (query.startsWith('query Author')) {
      expect(query).toContain('locked');
      expect(query).not.toContain('isLocked');
      if (delayRead) await delayRead();
      if (redirect) return new Response(null,{status:302,headers:{location:'https://example.org'}});
      if (query.startsWith('query AuthorParent')) {
        const row=rows.find(row=>row.id===variables.id);
        return Response.json({data:{node:row?{id:row.id,url:row.url,replyTo:null,
          isMinimized:row.hidden,deletedAt:null,discussion:topic}:null}});
      }
      expect(variables.id).toBe(target.discussionId);
      return Response.json({data:{node:topic}});
    }
    expect(query).toContain('addDiscussionComment(input:$input)');
    const message=variables.input, index=100+mutations.length;
    mutations.push(message);
    if (/^http-/.test(failWrite)) return Response.json({message:'Do not echo access details'},{status:Number(failWrite.slice(5))});
    if (failWrite==='bad-json') return new Response('unknown',{status:403});
    if (failWrite==='conflict') return Response.json({data:{addDiscussionComment:{comment:{}}}},{status:422});
    if (failWrite==='missing-root') return Response.json({errors:[{type:'FORBIDDEN'}],data:{}});
    if (failWrite==='nested') return Response.json({data:{addDiscussionComment:null},
      errors:[{type:'NOT_FOUND',path:['addDiscussionComment','comment','author']}]});
    if (/^graphql-/.test(failWrite)) return Response.json({data:{addDiscussionComment:null},
      errors:failWrite.slice(8).split(',').map(type=>({type,path:['addDiscussionComment'],message:'Do not echo access details'}))});
    if (failWrite==='timeout') throw Error('Do not echo access details');
    if (failWrite==='errors') return Response.json({errors:[{message:'Do not echo access details'}]});
    if (failWrite==='malformed') return Response.json({data:{}});
    const comment={url:failWrite==='url'?'https://example.org':postUrl(index), databaseId:index,
      author:{__typename:failWrite==='bot'?'Bot':'User',databaseId:author.id,login:author.login},
      discussion:{id:message.discussionId},replyTo:message.replyToId?{id:message.replyToId}:null};
    return Response.json({data:{addDiscussionComment:{comment}}});
  };
  await app.expire(app.now());
});
afterEach(()=>{
  expect(fetch).not.toHaveBeenCalled();
  expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toMatch(/simulated-author|Do not echo|Original text/);
  app.close();vi.restoreAllMocks();vi.unstubAllGlobals();
});
const call=(path:string,body?:object,cookie='',origin=site)=>
  app.fetch(new Request(api+path,{method:body?'POST':'GET',
    headers:{cookie,origin,'content-type':'application/json'},body:body?JSON.stringify(body):undefined}));
const session=async(cookie='')=>(await call('session',undefined,cookie)).json();
const post=(cookie:string,data:Input)=>call('post',data,cookie);
const start=async(cookie='',authorMode=true,orcid=false)=>{
  const binding=nonce();
  const response=await call(orcid?'orcid':'login',{bindingHash:digest(binding),
    ...(!orcid?{remember:true,author:authorMode}:{})},cookie);
  expect(response.status).toBe(200);
  const location=new URL((await response.json() as {url:string}).url);
  return {location,binding,state:location.searchParams.get('state')!};
};
const login=async(cookie='',authorMode=true,code='researcher')=>{
  const {state,binding}=await start(cookie,authorMode);
  const response=await call('finish',{state,binding,code},cookie);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({authorEnabled:true,user:{canPost:authorMode}});
  return response.headers.get('set-cookie')!.split(';')[0];
};
const verify=async(cookie:string)=>{
  const {binding,state}=await start(cookie,false,true);
  expect((await call('verify',{state,binding,code:'orcid'},cookie)).status).toBe(200);
};

describe('separate, optional author access',()=>{
  it.each([
    ['DISCUSSION_AUTHOR_OPEN',undefined],['DISCUSSION_AUTHOR_OPEN','TRUE'],['DISCUSSION_AUTHOR_CLIENT_ID','test-client'],
    ['DISCUSSION_AUTHOR_CLIENT_SECRET','test-only'],['DISCUSSION_AUTHOR_CLIENT_SECRET',''],
    ['DISCUSSION_GITHUB_OPEN','false'],['GITHUB_API_BASE','https://example.org'],['GITHUB_WEB_BASE','https://example.org'],
  ])('fails closed if %s is unavailable or unsafe (%s)',async(name,value)=>{
    Object.assign(app.env,{[name!]:value});
    expect(await session()).toEqual({user:null});
    expect((await call('login',{remember:false,bindingHash:nonce(),author:true})).status).toBe(503);
    expect((await post('',draft())).status).toBe(503);
    expect(app.calls).toHaveLength(0);
  });
  it('uses a distinct PKCE client, consumes sign-in once and does not write on sign-in',async()=>{
    const {binding,state,location}=await start();
    expect(location.origin).toBe('https://github.com');
    expect(location.searchParams.get('client_id')).toBe(writer);
    expect(location.searchParams.get('redirect_uri')).toBe(site+'/submit/finish');
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(state).toMatch(/^rdg_[A-Za-z0-9_-]{43}$/);
    const proof={state,binding,code:'researcher'};
    const response=await call('finish',proof), cookie=response.headers.get('set-cookie')!.split(';')[0];
    expect(await response.json()).toEqual({authorEnabled:true,user:{login:reader,remembered:true,moderator:false,canPost:true}});
    const exchange=JSON.parse(String(app.calls[0].init.body));
    expect(location.searchParams.get('code_challenge')).toBe(createHash('sha256').update(exchange.code_verifier).digest('base64url'));
    expect((await call('finish',proof)).status).toBe(400);
    expect(await session(cookie)).toMatchObject({user:{canPost:true}});
    expect(mutations).toEqual([]);
    expect(app.db.prepare('SELECT * FROM discussion_author_states').all()).toEqual([]);
    expect((await call('logout',{},cookie)).status).toBe(200);
    expect(roles.size).toBe(0);
    expect(revokeCount).toBe(1);
    expect((await post(cookie,draft())).status).toBe(401);
  });
  it('does not silently upgrade an ordinary sign-in or cross account boundaries',async()=>{
    const cookie=await login('',false);
    expect((await post(cookie,draft())).status).toBe(401);
    const {binding,state}=await start(cookie);
    expect((await call('finish',{binding,state,code:'visitor'},cookie)).status).toBe(409);
    expect(await session(cookie)).toMatchObject({user:{login:reader,canPost:false}});
    expect(roles.size).toBe(0);
    const pending=await start(cookie);
    app.env.DISCUSSION_AUTHOR_OPEN='false';
    expect((await call('finish',{state:pending.state,binding:pending.binding,code:'researcher'},cookie)).status).toBe(503);
    expect(roles.size).toBe(0);
    expect(mutations).toEqual([]);
  });
  it('retains verified ORCID only for the same user and checks the previewed byline',async()=>{
    const first=await login('',false);
    await verify(first);
    const cookie=await login(first);
    expect(await session(first)).toEqual({user:null,authorEnabled:true});
    expect(await session(cookie)).toMatchObject({user:{orcid:exampleOrcid,canPost:true}});
    const data={...draft('A post\n\nORCID iD · https://orcid.org/'+exampleOrcid+grant),orcid:exampleOrcid};
    for (const change of [{orcid:undefined},{orcid:'0000-0000-0000-000X'},{text:'No byline'}])
      expect((await post(cookie,{...data,...change})).status).toBe(409);
    expect((await post(cookie,data)).status).toBe(200);
    expect(mutations).toEqual([{discussionId:target.discussionId,body:data.text}]);
    const otherCookie=await login(cookie,false,'visitor');
    expect(await session(otherCookie)).not.toMatchObject({user:{orcid:exampleOrcid}});
  });
  it('retains only the ordinary session when a new room opens the same database',async()=>{
    const cookie=await login();
    expect(await session(cookie)).toMatchObject({user:{canPost:true}});
    const state={storage:app.storage,waitUntil(){}} as unknown as DurableObjectState;
    const restarted=new DiscussionRoom(state,app.env);
    const stub={fetch:(url:string,init:RequestInit)=>restarted.fetch(new Request(url,init))};
    app.env.DISCUSSION={idFromName:(name:string)=>name,get:()=>stub} as unknown as DurableObjectNamespace;
    expect(await session(cookie)).toMatchObject({user:{login:reader,canPost:false}});
    expect(await (await post(cookie,draft())).json()).toMatchObject({error:'author_reconnect'});
    expect(mutations).toEqual([]);
    // An eviction cannot call the original grant's cleanup handler.
    expect(revokeCount).toBe(0);
  });
  it('expires writer access after ten minutes even with a seven-day sign-in',async()=>{
    const cookie=await login();
    app.advance(10*minute-1);
    expect(await session(cookie)).toMatchObject({authorEnabled:true,user:{canPost:true}});
    await app.expire(app.now()+1);
    expect(await session(cookie)).toMatchObject({user:{canPost:false}});
    expect((await post(cookie,draft())).status).toBe(401);
    expect(roles.size).toBe(0);
  });
});

describe('author-confirmed posts to pinned public destinations',()=>{
  it('enforces origin, input shape, expected account, exact consent and size limits',async()=>{
    const cookie=await login(), input=draft();
    expect((await call('post',input,cookie,'https://other.example.org')).status).toBe(403);
    for (const change of [{confirmed:'true'},{confirmed:false},{confirmed:undefined},{requestId:'bad'},
      {target:'D_other'},{text:'\u0000'},{text:' '.repeat(40)},{text:'a'.repeat(20201)}])
      expect((await post(cookie,{...input,...change})).status).toBe(400);
    expect((await post(cookie,{...input,text:'x'.repeat(140000)})).status).toBe(413);
    for (const change of [{expectedLogin:'other'},{parent:'DC_raw'},{paper:'OI-RES-003'}])
      expect((await post(cookie,{...input,...change})).status).toBe(409);
    expect(mutations).toEqual([]);
    expect((await post(cookie,draft('字'.repeat(20200)))).status).toBe(200);
  });
  it('rechecks the user and visible GitHub destination before posting',async()=>{
    let cookie=await login();
    author={id:102,login:reader};
    expect((await post(cookie,draft())).status).toBe(409);
    author={id:101,login:reader};
    for (const change of [{locked:true},{number:999},{repository:{...repository,visibility:'PRIVATE'}},
      {repository:{...repository,databaseId:104}},{url:'https://example.org'}]) {
      const prior=topic;topic={...topic,...change};
      cookie=await login();
      expect((await post(cookie,draft())).status).toBe(409);
      topic=prior;
    }
    redirect=true;
    expect((await post(await login(),draft())).status).toBe(409);
    redirect=false;
    app.advance(360*minute);
    expect((await post(await login(),draft())).status).toBe(409);
    expect(mutations).toEqual([]);
  });
  it('posts only the reviewed text, never mirroring it without a later import and approval',async()=>{
    const cookie=await login(), data=draft();
    const response=await post(cookie,data);
    expect(await response.json()).toEqual({url:postUrl(100)});
    expect(await session(cookie)).toMatchObject({user:{canPost:false}});
    expect(mutations).toEqual([{discussionId:target.discussionId,body:data.text}]);
    expect(roles.size).toBe(0);
    expect(app.db.prepare('SELECT * FROM discussion_notes').all()).toEqual([]);
    expect(app.db.prepare('SELECT * FROM discussion_ocp_numbers').all()).toEqual([]);
    const tables=app.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    for (const table of tables) {
      const saved=app.db.prepare('SELECT * FROM '+String(table.name)).all();
      expect(JSON.stringify(saved)).not.toMatch(/Original text|simulated-author-|only-for-the-simulated-provider/);
    }
    expect(await (await post(cookie,data)).json()).toEqual({url:postUrl(100),alreadyPosted:true});
    expect((await post(cookie,{...data,text:'Other text'})).status).toBe(409);
    expect(await (await post(cookie,draft())).json()).toEqual({url:postUrl(100),alreadyPosted:true});
    expect((await post(cookie,draft('New post'))).status).toBe(401);
    expect(mutations).toHaveLength(1);
    await app.expire(app.now()+1440*minute);
    expect(app.db.prepare('SELECT * FROM discussion_author_receipts').all()).toEqual([]);
  });
  it('accepts only a website-published root ID as a reply target, then verifies the matching GitHub root',async()=>{
    rows=[{id:'DC_first',url:postUrl(1),authorId:101,login:reader,bot:false,hidden:false,parent:null,body:firstText}];
    await app.expire(app.now()+minute);
    const cookie=await login(), moderator=await login('',false,'moderator');
    const queue=await (await call('review',undefined,moderator)).json() as {notes:{id:string;revision:string}[]};
    const {id,revision}=queue.notes[0], data={...draft('An unshared reply'),parent:id};
    expect((await post(cookie,data)).status).toBe(409);
    expect((await call('moderate',{id,revision,action:'publish'},moderator)).status).toBe(200);
    rows[0].hidden=true;
    expect((await post(cookie,data)).status).toBe(409);
    rows[0].hidden=false;
    expect(await (await post(await login(),data)).json()).toEqual({url:postUrl(100)});
    expect(mutations).toEqual([{discussionId:target.discussionId,replyToId:rows[0].id,body:data.text}]);
    expect(app.db.prepare('SELECT * FROM discussion_notes').all()).toHaveLength(1);
  });
  it('prevents concurrent duplicates, including after a separate session reconnects',async()=>{
    const a=await login(), b=await login();
    const results=await Promise.all([post(a,draft()),post(a,draft()),post(b,draft())]);
    expect(results.some(res=>res.status===200)).toBe(true);
    expect(results.every(res=>[200,409].includes(res.status))).toBe(true);
    expect(mutations).toHaveLength(1);
  });
  it.each(['http-401','http-403','http-422','graphql-FORBIDDEN','graphql-NOT_FOUND','graphql-UNPROCESSABLE'])(
    'reports an explicit refusal %s, frees the receipt and requires a fresh grant',async mode=>{
    const cookie=await login(), data=draft();
    failWrite=mode;
    const response=await post(cookie,data);
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({error:'post_refused',message:'GitHub refused this post. Nothing was published.'});
    expect(console.warn).toHaveBeenCalledWith('discussion_post_refused',mode.split('-')[1]);
    expect(app.db.prepare('SELECT * FROM discussion_author_receipts').all()).toEqual([]);
    expect((await post(cookie,data)).status).toBe(401);
    expect(mutations).toHaveLength(1);
    failWrite='';
    expect(await (await post(await login(),draft())).json()).toEqual({url:postUrl(101)});
    expect(mutations).toHaveLength(2);
  });
  it('distinguishes an earlier receipt from a new post even after a deletion',async()=>{
    const original=draft();
    expect(await (await post(await login(),original)).json()).toEqual({url:postUrl(100)});
    rows=[{id:'DC_deleted',url:postUrl(100),authorId:101,login:reader,bot:false,hidden:false,parent:null,body:original.text}];
    await app.expire(app.now()+minute);
    rows=[];
    await app.expire(app.now()+minute);
    expect(await (await post(await login(),draft())).json()).toEqual({url:postUrl(100),alreadyPosted:true});
    expect(mutations).toHaveLength(1);
  });
  it.each(['timeout','success'])('deduplicates changes to optional metadata after %s without relaxing request binding',async mode=>{
    const cookie=await login();
    await verify(cookie);
    const plain='## A post\n\nSome text\n\n## Sources\n\n[1] https://example.org';
    const data={...draft(plain+'\n\nORCID iD · https://orcid.org/'+exampleOrcid+grant+' ORIGINS-001 AI'),orcid:exampleOrcid};
    failWrite=mode;
    expect((await post(cookie,data)).status).toBe(mode==='timeout'?502:200);
    const again=await login();
    expect(await (await post(again,{...draft(plain),requestId:data.requestId})).json()).toMatchObject({error:'post_changed'});
    for (const text of [plain,plain+grant]) {
      const duplicate=await post(again,draft(text));
      expect(await duplicate.json()).toMatchObject(mode==='timeout'?{error:'post_pending'}:{url:postUrl(100),alreadyPosted:true});
    }
    expect(mutations).toHaveLength(1);
    expect(app.db.prepare('SELECT * FROM discussion_author_credit').all()).toHaveLength(mode==='timeout'?0:1);
    await app.expire(app.now()+1440*minute);
    failWrite='';
    expect(await (await post(await login(),draft(plain))).json()).toEqual({url:postUrl(101)});
  });
  it.each(['timeout','errors','malformed','url','bot','http-500','http-502','bad-json','conflict','missing-root',
    'nested','graphql-INTERNAL','graphql-FORBIDDEN,UNKNOWN'])('suppresses retries on ambiguous GitHub result %s',async(mode)=>{
    const cookie=await login(), data=draft();
    failWrite=mode;
    expect(await (await post(cookie,data)).json()).toMatchObject({error:'post_unknown'});
    expect(await (await post(cookie,data)).json()).toMatchObject({error:'post_pending'});
    expect(await (await post(await login(),draft())).json()).toMatchObject({error:'post_pending'});
    expect(mutations).toHaveLength(1);
    expect(app.db.prepare('SELECT url FROM discussion_author_receipts').get()).toEqual({url:null});
  });
  it('honours sign-out between the network preflight and the write',async()=>{
    const cookie=await login();
    delayRead=async()=>{await call('logout',{},cookie);};
    expect((await post(cookie,draft())).status).toBe(401);
    expect(mutations).toEqual([]);
  });
  it('limits per-account author posts even across fresh grants',async()=>{
    for (let i=0;i<10;i++) expect((await post(await login(),draft('Post '+i))).status).toBe(200);
    const response=await post(await login(),draft('One too many'));
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({error:'rate_limited',message:expect.stringMatching(/10.*00:00 UTC/)});
    expect(mutations).toHaveLength(10);
  });
  it('explains the earlier hourly boundary when the shared writer allowance is full',async()=>{
    const expires=(Math.floor(app.now()/(60*minute))+1)*60*minute;
    app.db.prepare('INSERT INTO discussion_limits(bucket, used, expires) VALUES(?,?,?)').run('author:all',100,expires);
    const response=await post(await login(),draft());
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({error:'rate_limited',message:expect.stringMatching(/hourly.*:00 UTC/)});
    expect(mutations).toEqual([]);
    expect(app.db.prepare("SELECT used FROM discussion_limits WHERE bucket='author:day:101'").get()?.used??0).toBe(0);
  });
});

// A byline in GitHub text is never, by itself, proof of a linked account.
// Feed the exact returned public comment back through the real reader alarm.
describe('verified ORCID credit on GitHub imports',()=>{
  const line='ORCID iD · https://orcid.org/'+exampleOrcid;
  const creditedText='## A new post\n\nSubmission\n\n## Sources\n\n[1] https://example.org/1\n\n'+line+grant;
  type Entry={id:string;revision:string;body:string;orcid?:string;replies?:Entry[]};
  const poll=(delay=minute)=>app.expire(app.now()+delay);
  const queue=async(mod:string)=>(await (await call('review',undefined,mod)).json() as {notes:Entry[]}).notes;
  const publicList=async()=>(await (await call('notes?paper='+target.paper)).json() as {notes:Entry[]}).notes;
  const publish=(mod:string,n:Entry)=>call('moderate',{action:'publish',id:n.id,revision:n.revision},mod);
  const offered=async(text=creditedText,parent?:Entry)=>{
    const cookie=await login();
    await verify(cookie);
    const res=await post(cookie,{...draft(text),parent:parent?.id,orcid:exampleOrcid});
    expect(res.status).toBe(200);
    const url=(await res.json() as {url:string}).url;
    const source:RemoteComment={id:'DC_'+mutations.length,url,authorId:101,login:reader,bot:false,
      hidden:false,parent:parent?rows[0].id:null,body:text};
    rows.push(source);
    return {cookie,source};
  };
  it('verifies an ORCID byline after Sources only on moderation, through stable edit matching and expiry',async()=>{
    const {source}=await offered();
    const moderator=await login('',false,'moderator');
    const receipts=app.db.prepare('SELECT * FROM discussion_author_receipts JOIN discussion_author_credit USING(request)').all();
    expect(receipts).toHaveLength(1);
    for (const field of [exampleOrcid,reader,'Submission','ORCID']) expect(JSON.stringify(receipts)).not.toContain(field);
    await poll();
    const [item]=await queue(moderator);
    expect(item).toMatchObject({orcid:exampleOrcid,verified:false});
    expect(await publicList()).toHaveLength(0);
    await poll(1440*minute);
    expect(app.db.prepare('SELECT * FROM discussion_author_credit').all()).toEqual([]);
    expect(await queue(moderator)).toMatchObject([{orcid:exampleOrcid,revision:item.revision}]);
    expect((await publish(moderator,item)).status).toBe(200);
    expect(await publicList()).toMatchObject([{orcid:exampleOrcid,verified:false}]);
    source.body=source.body.replace('Submission','Updated wording');
    await poll();
    const [edit]=await queue(moderator);
    expect(edit).not.toHaveProperty('orcid');
    expect(await publicList()).toMatchObject([{body:item.body,orcid:exampleOrcid}]);
    expect((await publish(moderator,edit)).status).toBe(200);
    const [updated]=await publicList();
    expect(updated.body).toContain(line);
    expect(updated).not.toHaveProperty('orcid');
    expect(app.db.prepare('SELECT * FROM discussion_github_credit').all()).toEqual([]);
  });
  it.each(['author','login','text','consent','url','expired','manual'])(
    'keeps an unmatched %s byline as ordinary text',async(change)=>{
    const {source}=await offered(change==='manual'?creditedText.replace(grant,''):creditedText);
    if(change==='author') source.authorId++;
    if(change==='login') source.login='test-other';
    if(change==='text') source.body=source.body.replace('Submission','Changed');
    if(change==='consent') source.body+='  ';
    if(change==='url') source.url=postUrl(222);
    if(change==='manual') source.body+=grant;
    await poll(change==='expired'?1440*minute:minute);
    const moderator=await login('',false,'moderator');
    const [item]=await queue(moderator);
    expect(item).not.toHaveProperty('orcid');
    expect(item.body).toContain(line);
    expect((await publish(moderator,item)).status).toBe(200);
    expect((await publicList())[0]).not.toHaveProperty('orcid');
  });
  it('refuses a changed sharing line at approval and clears the credential for the revised offer',async()=>{
    const {source}=await offered();
    await poll();
    const moderator=await login('',false,'moderator');
    const [pending]=await queue(moderator);
    source.body+=' ';
    expect((await publish(moderator,pending)).status).toBe(409);
    await poll();
    const [changed]=await queue(moderator);
    expect(changed.id).toBe(pending.id);
    expect(changed.revision).not.toBe(pending.revision);
    expect(changed).not.toHaveProperty('orcid');
    expect((await publish(moderator,pending)).status).toBe(409);
    expect((await publish(moderator,changed)).status).toBe(200);
    expect((await publicList())[0]).not.toHaveProperty('orcid');
  });
  it.each(['\r\n','\r'])('sends LF and preserves spaces for a verified post submitted with %j',async(ending)=>{
    const untrimmed=creditedText.replace('Submission','Submission  ')+'  ';
    const {source}=await offered(untrimmed.replace(/\n/g,ending));
    expect(mutations).toEqual([{discussionId:target.discussionId,body:untrimmed}]);
    source.body=untrimmed;
    await poll();
    const moderator=await login('',false,'moderator');
    const [pending]=await queue(moderator);
    expect(pending.orcid).toBe(exampleOrcid);
    expect((await publish(moderator,pending)).status).toBe(200);
  });
  it.each(['\r\n','\r'])('retains verified credit across %j transport changes but queues a space edit for fresh approval',async(ending)=>{
    const {source}=await offered();
    source.body=creditedText.replace(/\n/g,ending);
    await poll();
    const moderator=await login('',false,'moderator');
    const [pending]=await queue(moderator);
    expect(pending.orcid).toBe(exampleOrcid);
    source.body=creditedText;
    await poll();
    expect(await queue(moderator)).toMatchObject([{id:pending.id,revision:pending.revision,orcid:exampleOrcid}]);
    source.body=creditedText.replace(/\n/g,ending);
    expect((await publish(moderator,pending)).status).toBe(200);
    await poll(1440*minute);
    expect(await queue(moderator)).toEqual([]);
    source.body+=' ';
    await poll();
    const [edit]=await queue(moderator);
    expect(edit).not.toHaveProperty('orcid');
    expect(edit.id).not.toBe(pending.id);
    expect(await publicList()).toMatchObject([{orcid:exampleOrcid}]);
    await poll();
    expect(await queue(moderator)).toMatchObject([{id:edit.id,revision:edit.revision}]);
    expect((await publish(moderator,edit)).status).toBe(200);
    expect((await publicList())[0]).not.toHaveProperty('orcid');
    expect(app.db.prepare('SELECT * FROM discussion_github_credit').all()).toEqual([]);
  });
  it('counts canonical line endings when a long post is returned by GitHub as CRLF',async()=>{
    const text=creditedText.replace('Submission','Text\n'.repeat(3950)+'End');
    const {source}=await offered(text);
    source.body=text.replace(/\n/g,'\r\n');
    expect(source.body.length).toBeGreaterThan(20200);
    await poll();
    const moderator=await login('',false,'moderator');
    expect(await queue(moderator)).toMatchObject([{orcid:exampleOrcid}]);
  });
  it('rejects a second split ORCID heading even if the signed byline is present',async()=>{
    const cookie=await login();
    await verify(cookie);
    const text=creditedText.replace('Submission','ORCID\n iD · unverified');
    expect((await post(cookie,{...draft(text),orcid:exampleOrcid})).status).toBe(409);
    expect(mutations).toEqual([]);
  });
  it('requires independent reply proof and removes only withdrawn opening credit',async()=>{
    const {cookie}=await offered();
    await poll();
    const moderator=await login('',false,'moderator');
    const [root]=await queue(moderator);
    expect((await publish(moderator,root)).status).toBe(200);
    await offered(creditedText,root);
    await poll();
    const [response]=await queue(moderator);
    expect(response).toMatchObject({orcid:exampleOrcid,parent:root.id});
    expect((await publish(moderator,response)).status).toBe(200);
    expect((await call('withdraw',{id:root.id,revision:root.revision},cookie)).status).toBe(200);
    await poll();
    const {note}=await (await call('thread?paper='+target.paper+'&id='+root.id)).json() as {note:Entry};
    expect(note).toMatchObject({withdrawn:true,replies:[{orcid:exampleOrcid}]});
    expect(note).not.toHaveProperty('orcid');
    expect(app.db.prepare('SELECT note FROM discussion_github_credit').all()).toEqual([{note:response.id}]);
  });
  it('blocks alternate spacing and duplicate ORCID bylines without issuing a GitHub write',async()=>{
    const cookie=await login();
    await verify(cookie);
    for(const byline of ['Orcid   id · ','ORCID\tiD·','ORCID\niD ·','ORCID iD · '])
      expect((await post(cookie,draft('Public post\n\n'+byline+'https://orcid.org/'+exampleOrcid+grant))).status).toBe(409);
    expect((await post(cookie,{...draft(line+'\n\n'+creditedText),orcid:exampleOrcid})).status).toBe(409);
    expect(mutations).toEqual([]);
  });
});
