// A temporary draft transfer only. No account, posting permission or consent
// travels with the draft. Anyone holding the fragment can open it until expiry.
import {base64url, hmacHex, sha256Hex, utf8} from './core/queue/crypto';
import type {QueueKV} from './core/queue/kv';
import {HOUR_SECONDS, IP_LIMITS, SHARED_IP_MULTIPLIER} from './core/queue/service';
import {readQueueSettings, type QueueEnv, type QueueSettings} from './core/queue/settings';
import {clean, safeLink} from './discussion/notes';
import {callerOf, readCapped} from './queue-http';
import {OriginsStageError} from './origins-tools';

export interface OriginsEnv extends QueueEnv {
  QUEUE_KV?: QueueKV;
  DISCUSSION_OPEN?: string;
  ORIGINS_MCP_OPEN?: string;
}
export interface OriginsDraft {
  title:string;
  summary:string;
  steps:string;
  test:string;
  links:string[];
}
const ttl=30*60;
// A newly issued draft can reach an edge with a slightly slower clock.
// The upper age limit and storage TTL still use the original creation time.
const maxClockSkewMs=60_000;
const prefix='origins:draft:v1:';
const fields={title:120,summary:1500,steps:6000,test:3000};

export function validateOriginsDraft(value:unknown):value is OriginsDraft {
  if (!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==5) return false;
  const draft=value as Record<string,unknown>;
  for (const [name,limit] of Object.entries(fields)) {
    if (!Object.hasOwn(draft,name)) return false;
    const text=clean(draft[name],limit,name!=='title');
    if (!text || /^\s*\/openislet\b/im.test(text) || /^\s*ORCID\s+iD\s*·/im.test(text) ||
        (name==='title' && /^OCP-\d+\b/i.test(text))) return false;
  }
  if (!Object.hasOwn(draft,'links') || !Array.isArray(draft.links) ||
      draft.links.length<1 || draft.links.length>4) return false;
  const seen=new Set<string>();
  for (const item of draft.links) {
    // Match normalizeLink in the editor, including duplicate DOI and URL forms.
    const link=clean(item,500)?.replace(/^doi:\s*/i,'');
    if (!link) return false;
    const url=/^10\.\d{4,9}\/\S+$/.test(link)?'https://doi.org/'+link:link;
    if (!safeLink(url) || seen.has(url)) return false;
    seen.add(url);
  }
  return true;
}

function allowedSite(s:QueueSettings) {
  const site=new URL(s.siteOrigin);
  return !s.invalid.includes('SITE_ORIGIN') && s.allowedOrigins.includes(s.siteOrigin) &&
    (site.protocol==='https:' || ['localhost','127.0.0.1','[::1]'].includes(site.hostname));
}
function enabled(env:OriginsEnv,s:QueueSettings) {
  return env.DISCUSSION_OPEN==='true' && env.ORIGINS_MCP_OPEN==='true' && !!s.signingKey &&
    !s.invalid.includes('IP_LIMIT_MULTIPLIER') && allowedSite(s);
}

export function originsDraftReady(env:OriginsEnv):boolean {
  return !!env.QUEUE_KV && enabled(env,readQueueSettings(env));
}

// Same approximate hourly limits as the queue, with separate rotating digests
// and key prefixes. A draft never debits an IIP submission or sign-in limit.
async function retryAfter(kv:QueueKV,s:QueueSettings,request:Request,op:'stage'|'fetch') {
  const seconds=Math.floor(Date.now()/1000);
  const hour=Math.floor(seconds/HOUR_SECONDS);
  const wait=HOUR_SECONDS-seconds%HOUR_SECONDS;
  const digest=await hmacHex(s.signingKey!,'origins:'+op+':'+hour+':'+(callerOf(request).ip??'unknown'));
  const key='rl:origins:'+op+':'+digest;
  const stored=await kv.get(key);
  const count=Number(stored);
  const limit=op==='stage'?IP_LIMITS.begin*SHARED_IP_MULTIPLIER:IP_LIMITS.check;
  if (stored!==null && (!Number.isSafeInteger(count) || count<0 || String(count)!==stored)) throw Error(unavailable);
  if (count>=limit*s.ipLimitMultiplier) return wait;
  await kv.put(key,String(count+1),{expirationTtl:wait+60});
  return 0;
}

function decode(value:string) {
  const base=value.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base.padEnd(Math.ceil(base.length/4)*4,'=')),ch=>ch.charCodeAt(0));
}
function cipher(iv:Uint8Array,site:string) {
  return {name:'AES-GCM',iv,additionalData:utf8(prefix+site)};
}
const unavailable='Draft transfer is unavailable. Try again later.';

/** Called only by the MCP tool. The configured site determines the destination. */
export async function stageOriginsDraft(env:OriginsEnv,request:Request,draft:OriginsDraft):Promise<string> {
  const s=readQueueSettings(env);
  const kv=env.QUEUE_KV;
  if (!kv || !enabled(env,s)) throw Error(unavailable);
  if (!validateOriginsDraft(draft)) throw new OriginsStageError('invalid_draft');
  const {title,summary,steps,test,links}=draft;
  const data=utf8(JSON.stringify({created:Date.now(),draft:{title,summary,steps,test,links:[...links]}}));
  let wait:number;
  try {
    wait=await retryAfter(kv,s,request,'stage');
    if (!wait) {
      const secret=crypto.getRandomValues(new Uint8Array(32));
      const token=base64url(secret);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt']);
      const encrypted=await crypto.subtle.encrypt(cipher(iv,s.siteOrigin),key,data);
      await kv.put(prefix+await sha256Hex(token),base64url(iv)+'.'+base64url(new Uint8Array(encrypted)),{expirationTtl:ttl});
      return s.siteOrigin+'/t1d-origins#ocp-draft='+token;
    }
  } catch {
    // Never send a storage or cryptography exception back to the tool.
    throw Error(unavailable);
  }
  throw new OriginsStageError('rate_limited',wait);
}

async function openDraft(stored:string,secret:Uint8Array,site:string) {
  try {
    if (stored.length>65536 || !/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(stored)) return;
    const [iv,data]=stored.split('.');
    const encrypted=decode(data);
    if (base64url(encrypted)!==data) return;
    const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);
    const bytes=await crypto.subtle.decrypt(cipher(decode(iv),site),key,encrypted);
    const {created,draft}=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(bytes));
    // Validate the authenticated timestamp even on an eventually consistent read.
    const age=Date.now()-created;
    if (Number.isSafeInteger(created) && age>=-maxClockSkewMs && age<ttl*1000 && validateOriginsDraft(draft)) return draft;
  } catch {
    // Damaged, expired and absent drafts receive the same response.
  }
}

/** Exchange the fragment in a bounded JSON request. Ignore cookies and account identity. */
export async function fetchOriginsDraft(env:OriginsEnv,request:Request):Promise<Response> {
  const s=readQueueSettings(env);
  const url=new URL(request.url);
  const headers=new Headers({vary:'Origin','cache-control':'no-store','x-content-type-options':'nosniff'});
  const fail=(status:number,error:string,message:string)=>Response.json({error,message},{status,headers});
  const invalid=()=>fail(400,'invalid_request','Check your draft link.');
  const busy=()=>fail(503,'draft_unavailable',unavailable);
  if (!allowedSite(s) || request.headers.get('origin')!==s.siteOrigin)
    return fail(403,'origin_not_allowed','Open the draft from the Origins page.');
  headers.set('access-control-allow-origin',s.siteOrigin);
  if (url.pathname!=='/api/origins/draft') return fail(404,'not_found','Unknown draft address.');
  if (url.search) return invalid();
  headers.set('allow','POST, OPTIONS');
  const method=()=>fail(405,'method_not_allowed','Use POST.');
  if (request.method==='OPTIONS') {
    const requested=request.headers.get('access-control-request-method');
    if (requested && requested!=='POST') return method();
    headers.set('access-control-allow-methods','POST');
    headers.set('access-control-allow-headers','content-type');
    headers.set('access-control-max-age','600');
    return new Response(null,{status:204,headers});
  }
  if (request.method!=='POST') return method();
  const kv=env.QUEUE_KV;
  if (!kv || !enabled(env,s)) return busy();
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
    return fail(415,'json_required','Use a JSON request.');
  try {
    const bytes=await readCapped(request,512);
    if (!bytes) return fail(413,'too_large','This request is too large.');
    let body;
    try {
      body=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(bytes));
    } catch { return invalid(); }
    if (!body || typeof body!=='object' || Array.isArray(body) || Object.keys(body).length!==1 ||
        typeof body.key!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(body.key)) return invalid();
    const secret=decode(body.key);
    if (secret.length!==32 || base64url(secret)!==body.key) return invalid();
    const wait=await retryAfter(kv,s,request,'fetch');
    if (wait) {
      headers.set('retry-after',String(wait));
      return fail(429,'rate_limited','Too many requests. Try again later.');
    }
    const stored=await kv.get(prefix+await sha256Hex(body.key));
    const draft=stored && await openDraft(stored,secret,s.siteOrigin);
    if (!draft) return fail(404,'draft_not_found','The draft is unavailable or has expired.');
    return Response.json({draft},{headers});
  } catch { return busy(); }
}
