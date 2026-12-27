import { sha256Hex } from '../submit';

const key = 'openislet.discussion.';
export const draftsPrefix = key+'draft.';
export const resumeKey = key+'return';
export const sessionChannel = key+'change';
export function notifyOtherTabs() {
  try {
    const channel=new BroadcastChannel(sessionChannel);
    channel.postMessage('refresh');
    channel.close();
  } catch { /* Returning tabs also check their session. */ }
}
export type ReturnView = 'preview'|'profile'|'mine'|'public'|'proposal'|'posting';
export class RequestError extends Error {
  constructor(public status:number, message:string, public code?:string) { super(message); }
}
export async function request<T>(api:string, route:string, body?:object):Promise<T> {
  const timer = new AbortController();
  const timeout = window.setTimeout(()=>timer.abort(), 24000);
  try {
    const response = await fetch(api+'/api/discussion/'+route,{
      method: body ? 'POST':'GET', mode:'cors', credentials:/^(counts|bridge|credit-list)\?/.test(route)?'omit':'include', cache:'no-store',
      referrerPolicy:'strict-origin', redirect:'error', signal:timer.signal,
      ...(body ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new RequestError(response.status, data.message || 'Please try again in a moment.', data.error);
    return data as T;
  } catch (e) {
    if (e instanceof RequestError) throw e;
    throw new RequestError(0,'Couldn’t reach the discussion service. Check your connection and try again.');
  } finally {
    window.clearTimeout(timeout);
  }
}

const statePattern = /^(rdg_|rdo_)[a-zA-Z0-9_-]{43}$/;
export const researchState = (state:string|null) => !!state && statePattern.test(state);
const originKey = key+'auth.';
const storageFailure = 'This sign-in expired, was already used, or started in another browser.';
const grantLifetime = 10 * 60_000; // Same upper bound as discussion_grants.

function current(until:unknown, now:number) {
  return typeof until==='number' && until>now && until<=now+grantLifetime;
}
function prune(store:Storage, now:number) {
  for (const name of Object.keys(store)) {
    if (!name.startsWith(originKey) || !researchState(name.slice(originKey.length))) continue;
    try { if (current(JSON.parse(store.getItem(name) || 'null')?.until,now)) continue; }
    catch { /* Remove damaged records too. */ }
    store.removeItem(name);
  }
}

// A provider app may return to a fresh tab. Give this browser one proof, not
// one per tab. The editor, consent, draft and return view stay tab-local.
function rememberOrigin(state:string, binding:string, view:ReturnView) {
  const name=originKey+state;
  const now=Date.now();
  const grant={binding,path:location.pathname,until:now+grantLifetime};
  prune(sessionStorage,now);
  sessionStorage.setItem(name,JSON.stringify({view,until:grant.until}));
  try {
    prune(localStorage,now);
    localStorage.setItem(name,JSON.stringify(grant));
  } catch {
    // Shared storage is optional. This attempt can still finish in this tab.
    sessionStorage.setItem(name,JSON.stringify({...grant,view}));
  }
}

function takeOrigin(state:string) {
  const name=originKey+state;
  const raw=sessionStorage.getItem(name);
  sessionStorage.removeItem(name);
  const tab=raw ? JSON.parse(raw) : null;
  let grant=tab;
  if (!tab?.binding) {
    const shared=localStorage.getItem(name);
    localStorage.removeItem(name);
    grant=shared ? JSON.parse(shared) : null;
  }
  // The service atomically claims the grant even if two tabs finish at once.
  if (!current(grant?.until,Date.now()) || typeof grant.binding!=='string' ||
      !/^[a-f0-9]{64}$/.test(grant.binding) || typeof grant.path!=='string') throw new Error(storageFailure);
  const origins=/^\/t1d-origins(?:\/proposals)?\/?$/.test(grant.path);
  // The published v2 edition has an extra path segment. Keep other return paths unchanged.
  const edition = /^\/research\/origins-001\/v2\/?$/.test(grant.path);
  if (!origins && !edition && !/^\/research\/[a-z0-9-]+\/?$/.test(grant.path)) throw new Error(storageFailure);
  if (raw!==null && (!tab || tab.until!==grant.until ||
      !['preview','profile','mine','proposal','posting'].includes(tab.view) || (tab.view==='proposal' && !origins)))
    throw new Error(storageFailure);
  return {path:grant.path as string,binding:grant.binding as string,view:(tab ? tab.view : 'public') as ReturnView};
}

export async function connect(api:string, provider:'login'|'orcid', view:ReturnView, remember=false, author=false) {
  const binding = Array.from(crypto.getRandomValues(new Uint8Array(32)), b=>b.toString(16).padStart(2,'0')).join('');
  const bindingHash=await sha256Hex(binding);
  const reply=await request<{url:string}>(api,provider,{bindingHash,...(provider==='login'?{remember,...(author?{author:true}:{})}:{})});
  const url=new URL(reply.url);
  const state=url.searchParams.get('state');
  const github=provider==='login';
  const remote=github ? 'https://github.com/login/oauth/authorize' : 'https://orcid.org/oauth/authorize';
  // A practice identity belongs only to the isolated staging site and connector.
  const sandbox=!github && location.origin==='https://staging.openislet.org' &&
    api==='https://mcp-staging.openislet.org' && url.origin+url.pathname==='https://sandbox.orcid.org/oauth/authorize' &&
    url.searchParams.getAll('redirect_uri').length===1 && url.searchParams.get('redirect_uri')===location.origin+'/submit/orcid';
  const local=location.hostname==='127.0.0.1' && location.origin===api && url.origin===api &&
    url.pathname===(github?'/__demo/github':'/__demo/orcid');
  if (!state || !researchState(state) || url.searchParams.getAll('state').length!==1 || !state.startsWith(github?'rdg_':'rdo_') ||
    url.username || url.password || url.hash || (!local && !sandbox && url.origin+url.pathname!==remote))
    throw new Error('The sign-in address could not be confirmed. Please try again.');
  try {
    rememberOrigin(state,binding,view);
  } catch { throw new Error('Allow storage for this site to sign in.'); }
  location.assign(url.href);
}

// The registered IIP return URLs also serve research. No contribution text
// travels through the provider. Only the browser that started the flow may finish it.
export async function completeResearch(api:string, box:HTMLElement, params:URLSearchParams) {
  const state=params.get('state') || '';
  const github=state.startsWith('rdg_');
  const heading=document.createElement('h1');
  heading.className='h2';
  heading.textContent=github?'Signing in to the discussion…':'Checking your ORCID iD…';
  const text = document.createElement('p');
  text.textContent='You’ll return here before anything is submitted.';
  box.replaceChildren(heading,text);
  const parent=box.parentElement!;
  parent.querySelector('.eyebrow')?.replaceChildren('Research discussion');
  parent.querySelector('aside')?.setAttribute('hidden','');
  document.title='Research discussion · OpenIslet';
  let path = '/research';
  try {
    if (!researchState(state) || params.getAll('state').length!==1 || params.getAll('code').length>1 ||
        location.pathname.replace(/\/$/,'')!==(github?'/submit/finish':'/submit/orcid')) throw new Error(storageFailure);
    const rec=takeOrigin(state);
    path=rec.path;
    const code=params.get('code');
    let message='';
    let connected=false;
    if (params.has('error') || !code) {
      // Never echo the provider's error description or infer a cancellation
      // from a setup problem, a missing code or a conflicting callback.
      const denied=params.getAll('error').length===1 && params.get('error')==='access_denied' && !params.has('code');
      if (!github) message='ORCID was not connected. Nothing was submitted.';
      else message=denied?'Sign-in cancelled. Nothing was submitted.':'GitHub could not sign you in. Nothing was submitted. Please try again.';
    } else {
      try {
        await request(api,github?'finish':'verify',{code,state,binding:rec.binding});
        connected=true;
        notifyOtherTabs();
      } catch (error) {
        message=error instanceof RequestError?error.message:'Please try signing in again.';
      }
    }
    if (rec.view==='public') {
      if (!message) message=github?'You’re signed in.':'Your ORCID iD is connected.';
      message+=' If you started a draft, return to the original tab to continue writing.';
    }
    // Keep author returns separate from the lazily loaded comments controller.
    // A redirect can only reopen a preview. It cannot carry an offer or publish.
    if (rec.view==='proposal' || rec.view==='posting') {
      sessionStorage.setItem(authorKey,JSON.stringify({path,view:rec.view,until:Date.now()+120000,
        message:message || (github?'You’re signed in. Check your draft before posting.':'Your ORCID iD is verified. Choose whether to include it.')}));
      location.replace(path+(rec.view==='proposal'?'#propose':'#reader-discussion'));
    } else {
      sessionStorage.setItem(resumeKey,JSON.stringify({path,view:rec.view,message,connected}));
      location.replace(path+'#reader-discussion');
    }
  } catch {
    heading.textContent='Please return to the previous page';
    text.textContent=storageFailure+' Nothing was submitted. Return to the original tab and try again.';
    const a=document.createElement('a');
    a.className='btn btn--primary';
    a.href=path==='/research'?path:path+'#reader-discussion';
    a.textContent='Back to research';
    box.append(a);
  }
}

const authorKey=key+'author-return';
export function consumeAuthorReturn(view:'posting'|'proposal'):string|undefined {
  try {
    const record=JSON.parse(sessionStorage.getItem(authorKey)||'null');
    if (!record || record.view!==view) return;
    sessionStorage.removeItem(authorKey);
    if (record.path===location.pathname && current(record.until,Date.now()) &&
        typeof record.message==='string' && record.message.length<=500) return record.message;
  } catch { /* The form still works when tab storage is unavailable. */ }
}
