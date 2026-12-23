import { validLink } from '../discussion/display';
import { normalizeLink } from '../discussion/sources';
import type { Draft } from './proposal';

function isDraft(value:unknown):value is Draft {
  if (!value || typeof value!=='object' || Array.isArray(value)) return false;
  const d=value as Record<string,unknown>;
  const fields={title:120,summary:1500,steps:6000,test:3000};
  if (Object.keys(d).sort().join(',')!=='links,steps,summary,test,title') return false;
  for (const [key,limit] of Object.entries(fields)) {
    const v=d[key];
    if (typeof v!=='string' || v.length>limit || !/[^\s\p{Default_Ignorable_Code_Point}]/u.test(v) ||
        /^\s*(?:\/openislet\b|ORCID\s+iD\s*·)/im.test(v) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(v)) return false;
    if (key==='title' && (/^OCP-\d+\b/i.test(v.trim()) || /[\r\n\t\u2028\u2029]/.test(v))) return false;
  }
  return Array.isArray(d.links) && d.links.length>0 && d.links.length<=4 &&
    d.links.every(v=>typeof v==='string' && v.length<=500 && validLink(normalizeLink(v))) &&
    new Set(d.links.map(normalizeLink)).size===d.links.length;
}

// The only credential here is a short-lived draft link. Remove its fragment
// before I/O, do not follow redirects, and never attach a sign-in cookie.
export function clearProposalFragment() {
  if (!location.hash.startsWith('#ocp-draft=')) return;
  const key=location.hash.slice('#ocp-draft='.length);
  history.replaceState(null,'',location.pathname+location.search);
  return key;
}

export async function takeProposalDraft(api:string):Promise<Draft|undefined> {
  const key=clearProposalFragment();
  if (key===undefined) return;
  if (!/^[A-Za-z0-9_-]{43}$/.test(key)) throw Error('This draft link is incomplete. Ask your assistant for a fresh link.');
  try {
    const response=await fetch(api+'/api/origins/draft',{
      method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
      headers:{'content-type':'application/json'},body:JSON.stringify({key}),signal:AbortSignal.timeout(15000),
    });
    if (response.ok) {
      const data=await response.json();
      if (isDraft(data?.draft)) return data.draft;
    }
  } catch { /* Never reflect a key, a draft or a provider error. */ }
  throw Error('This draft link may have expired. Reopen it in a moment or ask your assistant for a new link. Nothing was posted.');
}
