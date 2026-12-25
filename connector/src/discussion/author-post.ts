// Explicit user-to-server access for one confirmed GitHub comment. The reader
// installation, IIP bot and website moderation paths cannot post through this code.
import {creditSchema,postCredit,receipt} from './research-credit';
import { hmacHex } from '../core/queue/crypto';
import type { GitHubClient } from '../core/queue/github';
import { DEFAULTS, readQueueSettings, type QueueSettings } from '../core/queue/settings';
import { binding, creditDigest, discussionURL, githubTargets, mapping, normalizeGitHubLines, pinState } from './github-store';
import type { Target } from './github-types';
import { hideStale } from './health';
import type { DiscussionEnv, DiscussionRequest } from './http';
import { clean } from './notes';
import type { Actor, Result } from './types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const fail = (status:number,error:string,message:string):Result => ({status,body:{error,message}});
const ok = (url:string):Result => ({status:200,body:{url}});
const refused = () => fail(422,'post_refused','GitHub refused this post. Nothing was published.');
function rateLimit(period:'hour'|'day',now:number) {
  const interval=period==='day'?DAY:60*MINUTE;
  const reset=new Date((Math.floor(now/interval)+1)*interval).toISOString();
  const reason=period==='day'?'You’ve reached the daily limit of 10 posting attempts.':'OpenIslet has reached its hourly posting limit.';
  return fail(429,'rate_limited',reason+' Try again after '+reset.slice(0,10)+' at '+reset.slice(11,16)+' UTC.');
}
export const postingDisabled = () => fail(503,'posting_disabled','Direct posting is unavailable. You can post on GitHub yourself.');
export const authorChanged = () => fail(409,'account_changed','Your GitHub account changed. Check the author and confirm again.');
const reconnect = () => fail(401,'author_reconnect','Reconnect GitHub to post as yourself. Nothing was sent.');
const unavailable = () => fail(409,'source_unavailable','We could not confirm the public GitHub destination. Nothing was sent.');
const pending = () => fail(409,'post_pending','A post may already be on GitHub. Check the discussion before trying again.');
const unknown = () => fail(502,'post_unknown','GitHub may have published your post. Check the discussion before trying again.');
const invalid = () => fail(400,'invalid_request','Check the post and confirm public posting again.');

// The same OAuth callback handles ordinary sign-in and author sign-in. Only a
// server-issued state bound to this separate client may produce a writing grant.
export function authorSettings(env:DiscussionEnv, s:QueueSettings=readQueueSettings(env)) {
  const clientId=env.DISCUSSION_AUTHOR_CLIENT_ID, clientSecret=env.DISCUSSION_AUTHOR_CLIENT_SECRET;
  if (env.DISCUSSION_AUTHOR_OPEN!=='true' || env.DISCUSSION_OPEN!=='true' ||
      !clientId || !clientSecret || !/^[a-zA-Z0-9_-]{3,128}$/.test(clientId) || !/^[!-~]{1,256}$/.test(clientSecret) ||
      clientId===s.clientId || clientSecret===s.clientSecret || !s.signingKey ||
      s.invalid.some(key=>['GITHUB_WEB_BASE','GITHUB_API_BASE','SITE_ORIGIN'].includes(key)) ||
      s.githubWebBase!==DEFAULTS.githubWebBase || s.githubApiBase!==DEFAULTS.githubApiBase ||
      !githubTargets(env).length) return;
  return {...s,clientId,clientSecret};
}

type Grant = {
  account:number; login:string; token:string; until:number; clientId:string;
  client:Pick<GitHubClient,'getUser'|'revokeUserToken'>; busy:boolean;
};
type Destination={target:Target; parent?:string; parentUrl?:string};
type Receipt={request:string; fingerprint:string; url:string|null};
const topicFields='id number url locked repository { databaseId nameWithOwner visibility }';
const discussionQuery='query AuthorDiscussion($id:ID!) { node(id:$id) { ... on Discussion { '+topicFields+' } } }';
const parentQuery='query AuthorParent($id:ID!) { node(id:$id) { ... on DiscussionComment { id url isMinimized deletedAt replyTo { id } discussion { '+topicFields+' } } } }';
const postMutation=`mutation AuthorPost($input:AddDiscussionCommentInput!) {
  addDiscussionComment(input:$input) { comment {
    url databaseId author { __typename login ... on User { databaseId } }
    discussion { id } replyTo { id }
  } }
}`;
type Json=Record<string,unknown>;
function obj(value:unknown) {
  if (!value || typeof value!=='object' || Array.isArray(value)) throw Error('Unconfirmed GitHub response');
  return value as Json;
}
// Only a refusal of the mutation itself can release a duplicate guard. A
// nested GraphQL error can mean that the post succeeded but a field in the
// response could not be read. Never log free-form provider messages.
class PostRefusal extends Error {}
function refusalCode(status:number, payload:Json):string|undefined {
  if (status===401 || status===403 || status===422) {
    if (payload.data==null && typeof payload.message==='string' && payload.message.trim()) return String(status);
    return;
  }
  if (status!==200 || !Array.isArray(payload.errors) || !payload.errors.length ||
      obj(payload.data).addDiscussionComment!==null) return;
  const allowed=['FORBIDDEN','NOT_FOUND','UNPROCESSABLE'];
  for (const raw of payload.errors) {
    const {type,path}=obj(raw);
    if (typeof type!=='string' || !allowed.includes(type) ||
        (path!==undefined && (!Array.isArray(path) || path.length!==1 || path[0]!=='addDiscussionComment'))) return;
  }
  return payload.errors[0].type;
}

async function graphql(fetcher:typeof fetch, token:string, query:string, variables:Json):Promise<Json> {
  const res=await fetcher('https://api.github.com/graphql',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12_000),
    headers:{authorization:'Bearer '+token,accept:'application/vnd.github+json',
      'content-type':'application/json','user-agent':'OpenIslet-Discussion-Author'},
    body:JSON.stringify({query,variables}),
  });
  if (res.redirected) throw Error('Unexpected redirect');
  const data=obj(await res.json());
  if (query===postMutation) {
    const reason=refusalCode(res.status,data);
    if (reason) throw new PostRefusal(reason);
  }
  if (res.status!==200 || data.errors!==undefined) throw Error('Incomplete GitHub response');
  return obj(data.data);
}

async function checkDestination(fetcher:typeof fetch,token:string,d:Destination) {
  const {target:t,parent}=d;
  const data=await graphql(fetcher,token,parent?parentQuery:discussionQuery,{id:parent??t.discussionId});
  const node=obj(data.node);
  if (parent && (node.id!==parent || node.url!==d.parentUrl || node.isMinimized!==false ||
      node.deletedAt!==null || node.replyTo!==null)) return false;
  const topic=parent?obj(node.discussion):node;
  const repo=obj(topic.repository);
  return topic.id===t.discussionId && topic.number===t.number && topic.url===discussionURL(t) && topic.locked===false &&
    repo.databaseId===t.repositoryId && repo.nameWithOwner===t.owner+'/'+t.repo && repo.visibility==='PUBLIC';
}
async function write(fetcher:typeof fetch,g:Grant,d:Destination,text:string) {
  const {target,parent}=d;
  const input={discussionId:target.discussionId,body:text,...(parent?{replyToId:parent}:{})};
  const data=await graphql(fetcher,g.token,postMutation,{input});
  const comment=obj(obj(data.addDiscussionComment).comment), author=obj(comment.author);
  const id=comment.databaseId, url=comment.url;
  if (author.__typename!=='User' || author.databaseId!==g.account || author.login!==g.login ||
      obj(comment.discussion).id!==target.discussionId ||
      (parent?obj(comment.replyTo).id!==parent:comment.replyTo!==null) ||
      typeof id!=='number' || !Number.isSafeInteger(id) || id<=0 ||
      url!==discussionURL(target)+'#discussioncomment-'+id) throw Error('Unconfirmed result');
  return url;
}

function destination(sql:SqlStorage,env:DiscussionEnv,body:Json,now:number):Destination|undefined {
  const targets=githubTargets(env), target=targets.find(t=>t.paper===body.paper);
  if (!target || pinState(sql,target)!=='pinned' ||
      hideStale(sql,target.paper,targets,now,env.DISCUSSION_MAX_AGE_MINUTES)) return;
  if (body.parent===undefined) return {target};
  if (typeof body.parent!=='string' || !/^[a-f0-9-]{36}$/.test(body.parent)) return;
  const m=mapping(sql,body.parent);
  if (!m?.native || m.note!==m.canonical || !m.remote || !m.url || m.target!==binding(target) || m.paper!==target.paper) return;
  const [row]=sql.exec("SELECT id FROM discussion_notes WHERE paper=? AND id=? AND parent IS NULL AND status='published'",
    target.paper,body.parent).toArray();
  if (row) return {target,parent:m.remote,parentUrl:m.url};
}

function validate(actor:Actor|null,body:Json):Result|undefined {
  if (!actor) return reconnect();
  if (body.expectedLogin!==actor.login) return authorChanged();
  if (body.confirmed!==true || typeof body.requestId!=='string' || !/^[a-f0-9]{64}$/.test(body.requestId) ||
      typeof body.paper!=='string' || typeof body.text!=='string' || !clean(body.text,20200,true) ||
      body.text.length>20200 || Object.keys(body).some(k=>!['paper','text','parent','expectedLogin','confirmed','requestId','orcid','recognition'].includes(k)))
    return invalid();
  // Never add an identifier to the preview or let selected credit silently
  // change between preview and posting. A source URL alone is not a byline.
  const heading=/^\s*ORCID\s+iD\s*·/im;
  if (heading.test(body.text) || body.orcid!==undefined) {
    const lines=normalizeGitHubLines(body.text).split('\n');
    const index=lines.indexOf('ORCID iD · https://orcid.org/'+actor.orcid);
    // Remove one exact byline from the check. Any second heading, even
    // one split across two lines, is a conflicting attribution.
    if (index>=0) lines[index]='';
    if (!actor.orcid || actor.orcid!==body.orcid || index<0 || heading.test(lines.join('\n')))
      return fail(409,'orcid_changed','Check your linked ORCID iD and review the public text again.');
  }
}

// Only strip the two optional suffixes produced by the editors. This extra
// key is for duplicate prevention only. Neither request binding nor the
// verified ORCID proof may use it in place of the exact submitted text.
function contentOnly(text:string) {
  return text.replace(/\n\n\/openislet share CC-BY-4\.0(?: ORIGINS-001)?(?: AI)?$/,'')
    .replace(/\n\nORCID iD · https:\/\/orcid\.org\/\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/,'').trim();
}
function previous(sql:SqlStorage,request:string,fingerprint:string,content:string,now:number) {
  const [row]=sql.exec<Receipt>(`SELECT request,fingerprint,url FROM discussion_author_receipts
    WHERE expires>? AND (request=? OR fingerprint=? OR request IN
      (SELECT request FROM discussion_author_content WHERE content=?))
    ORDER BY (request=?) DESC LIMIT 1`,now,request,fingerprint,content,request).toArray();
  if (!row) return;
  if (row.request===request && row.fingerprint!==fingerprint)
    return fail(409,'post_changed','This request was used for another post. Check GitHub before trying again.');
  // The URL records a prior success. Its current visibility is unknown.
  return row.url ? {status:200,body:{url:row.url,alreadyPosted:true}} : pending();
}

export class AuthorPosts {
  // The Durable Object may be evicted at any time. Loss of this map requires
  // new permission. Neither the writer credential nor a draft enters SQLite.
  private grants=new Map<string,Grant>();
  constructor(private state:DurableObjectState, private env:DiscussionEnv,
      private actor:(session:string,now:number)=>Actor|null,private now:()=>number,private fetcher:typeof fetch,
      private reserve:(id:number,now:number)=>'day'|'hour'|undefined) {
    state.storage.sql.exec(`CREATE TABLE IF NOT EXISTS discussion_author_receipts(
      request TEXT PRIMARY KEY, fingerprint TEXT UNIQUE NOT NULL, url TEXT, expires INTEGER NOT NULL)`);
    state.storage.sql.exec('CREATE INDEX IF NOT EXISTS discussion_author_expiry ON discussion_author_receipts(expires)');
    state.storage.sql.exec('CREATE TABLE IF NOT EXISTS discussion_author_content(request TEXT PRIMARY KEY,content TEXT UNIQUE NOT NULL)');
    state.storage.sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_erase_author_content AFTER DELETE ON discussion_author_receipts
      BEGIN DELETE FROM discussion_author_content WHERE request=OLD.request; END`);
    // An opaque proof exists only for a confirmed post with a linked byline.
    // Its lifetime is exactly the existing duplicate-protection receipt.
    state.storage.sql.exec('CREATE TABLE IF NOT EXISTS discussion_author_credit(request TEXT PRIMARY KEY,proof TEXT UNIQUE NOT NULL)');
    state.storage.sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_erase_author_credit AFTER DELETE ON discussion_author_receipts
      BEGIN DELETE FROM discussion_author_credit WHERE request=OLD.request; END`);
  }

  allow(session:string,user:{id:number;login:string},token:string,clientId:string,client:GitHubClient) {
    this.grants.set(session,{account:user.id,login:user.login,token,clientId,client,until:this.now()+10*MINUTE,busy:false});
  }
  forget(session:string) {
    const grant=this.grants.get(session);
    if (!grant) return;
    this.grants.delete(session);
    this.state.waitUntil(Promise.resolve().then(()=>grant.client.revokeUserToken(grant.token)).catch(()=>undefined));
  }
  expire(now:number) {
    for (const [session,g] of this.grants) if (g.until<=now || !this.actor(session,now)) this.forget(session);
    this.state.storage.sql.exec('DELETE FROM discussion_author_receipts WHERE expires<=?',now);
  }
  private current(session:string,actor:Actor|null,now:number) {
    const g=this.grants.get(session);
    if (!g) return;
    if (g.until<=now || g.account!==actor?.id || g.login!==actor.login || g.clientId!==authorSettings(this.env)?.clientId) {
      this.forget(session);
      return;
    }
    return g;
  }
  flags(session:string,actor:Actor|null,now:number) {
    const g=this.current(session,actor,now);
    return authorSettings(this.env)?{authorEnabled:true,canPost:!!g&&!g.busy}:undefined;
  }

  async creditExpiry(url:string,digest:string):Promise<number> {
    const key=readQueueSettings(this.env).signingKey;
    if (!key) return 0;
    const proof=await hmacHex(key,'author-credit:'+digest);
    const [receipt]=this.state.storage.sql.exec<{expires:number}>(`SELECT r.expires FROM discussion_author_credit c
      JOIN discussion_author_receipts r ON r.request=c.request WHERE c.proof=? AND r.url=?`,proof,url).toArray();
    return receipt?.expires??0;
  }

  async send({session,body}:DiscussionRequest):Promise<Result> {
    const {storage}=this.state, {sql}=storage, s=authorSettings(this.env);
    if (!s) return postingDisabled();
    const actor=this.actor(session,this.now()), error=validate(actor,body);
    if (error || !actor) return error??reconnect();
    const prefs=body.recognition===undefined?undefined:postCredit(body.recognition,String(body.text));
    if(body.recognition!==undefined && (!prefs||this.env.DISCUSSION_CREDITS!=='true'||this.env.DISCUSSION_CREDIT_WRITE!=='true'))
      return fail(400,'credit_invalid','Review the credit choices or leave them off. Nothing has been posted.');
    const d=destination(sql,this.env,body,this.now());
    if (!d) return unavailable();
    const request=await hmacHex(s.signingKey!,JSON.stringify(['author-request',actor.id,body.requestId]));
    const outbound=normalizeGitHubLines(body.text as string);
    // Keep the original duplicate policy separate from exact attribution.
    const text=outbound.trim();
    const scope=[actor.id,binding(d.target),d.parent??null];
    const fingerprint=await hmacHex(s.signingKey!,JSON.stringify(['author-post',...scope,text]));
    const content=await hmacHex(s.signingKey!,JSON.stringify(['author-content',...scope,contentOnly(text)]));
    const prior=previous(sql,request,fingerprint,content,this.now());
    if (prior) return prior;
    const g=this.current(session,this.actor(session,this.now()),this.now());
    if (!g) return reconnect();
    if (g.busy) return pending();
    g.busy=true;
    let attempted=false;
    try {
      const user=await g.client.getUser(g.token);
      if (user.id!==actor.id || user.login!==actor.login) return authorChanged();
      if (!await checkDestination(this.fetcher,g.token,d)) return unavailable();
      // Network checks can race sign-out, an unlink, a target change, a reply
      // removal or another session posting the same text. Recheck atomically.
      const check=()=>{
        const now=this.now(), fresh=this.actor(session,now);
        if (this.current(session,fresh,now)!==g) return reconnect();
        const issue=validate(fresh,body);
        if (issue) return issue;
        const latest=destination(sql,this.env,body,now);
        if (!latest || binding(latest.target)!==binding(d.target) || latest.parent!==d.parent ||
            latest.parentUrl!==d.parentUrl) return unavailable();
      };
      const blocked=storage.transactionSync(()=>{
        const now=this.now();
        const stop=check()??previous(sql,request,fingerprint,content,now);
        if (stop) return stop;
        const limited=this.reserve(actor.id,now);
        if (limited) return rateLimit(limited,now);
        sql.exec('DELETE FROM discussion_author_receipts WHERE expires<=?',now);
        sql.exec('INSERT INTO discussion_author_receipts(request,fingerprint,expires) VALUES(?,?,?)',request,fingerprint,now+DAY);
        sql.exec('INSERT INTO discussion_author_content(request,content) VALUES(?,?)',request,content);
      });
      if (blocked) return blocked;
      // Persist a no-retry receipt BEFORE the one outbound write. If GitHub
      // commits but a response is lost, the next call can only ask for a check.
      await storage.sync?.();
      const stop=check();
      if (stop) {
        sql.exec('DELETE FROM discussion_author_receipts WHERE request=? AND url IS NULL',request);
        return stop;
      }
      attempted=true;
      const url=await write(this.fetcher,g,d,outbound);
      const key=prefs?await creditDigest(d.target,actor.id,actor.login,d.parent??null,url,outbound):undefined;
      const proof=body.orcid ? await hmacHex(s.signingKey!,'author-credit:'+
        await creditDigest(d.target,actor.id,actor.login,d.parent??null,url,outbound)) : undefined;
      storage.transactionSync(()=>{
        const saved=sql.exec('UPDATE discussion_author_receipts SET url=? WHERE request=? RETURNING request',url,request).toArray();
        if(saved.length && prefs && key){
          creditSchema(sql);
          receipt(sql,key,actor.id,prefs,this.now());
        }
        if (saved.length && proof) sql.exec('INSERT INTO discussion_author_credit(request,proof) VALUES(?,?)',request,proof);
      });
      return ok(url);
    } catch (error) {
      if (attempted && error instanceof PostRefusal) {
        sql.exec('DELETE FROM discussion_author_receipts WHERE request=? AND fingerprint=? AND url IS NULL',request,fingerprint);
        console.warn('discussion_post_refused',error.message);
        return refused();
      }
      return attempted?unknown():unavailable();
    } finally {
      if (this.grants.get(session)===g) this.forget(session);
    }
  }
}
