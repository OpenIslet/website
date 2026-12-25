// Only this narrow set of browser operations can reach the discussion store. A
// discussion cookie, OAuth state or code never enters the proposal queue.
import { hmacHex, sha256Hex } from '../core/queue/crypto';
import { type QueueEnv, readQueueSettings } from '../core/queue/settings';
import { readCapped } from '../queue-http';

import type { BridgeEnv } from './github-types';
import type { PanelEnv } from './panel-providers';
export interface DiscussionEnv extends QueueEnv, BridgeEnv, PanelEnv {
  DISCUSSION_CREDITS?:string;
  DISCUSSION_CREDIT_WRITE?:string;
  DISCUSSION_CREDIT_PUBLIC?:string;
  DISCUSSION_CREDIT_MCP?:string;
  DISCUSSION_FOUNDER_IDS?:string;
  DISCUSSION_AUTHOR_OPEN?: string;
  DISCUSSION_AUTHOR_CLIENT_ID?: string;
  DISCUSSION_AUTHOR_CLIENT_SECRET?: string;
  DISCUSSION_MAX_AGE_MINUTES?: string;
  DISCUSSION_CLOSE_DAYS?: string;
  DISCUSSION_DECISION_DAYS?: string;
  DISCUSSION_AI_MAX_MODE?: string;
  DISCUSSION_AI_DAILY_LIMIT?: string;
  DISCUSSION?: DurableObjectNamespace;
  DISCUSSION_OPEN?: string;
  DISCUSSION_MODERATORS?: string;
  DISCUSSION_OWNER_ID?: string;
}

export interface DiscussionRequest {
  route: string;
  body: Record<string, unknown>;
  caller: string;
  session: string;
}

export const COOKIE = '__Secure-oi-discussion';
export const PREFIX = '/api/discussion/';

const reads = new Map([
  ['credit-list',['scope','candidate','article','claim','contribution','version','program','person','page']],
  ['credit-export',['paper','version','format','page']],
  ['credit-inbox',['view','page','note']],
  ['bridge', ['paper']], ['counts', ['paper', 'surface']],
  ['session', []], ['notes', ['paper', 'cursor', 'surface']], ['thread', ['paper', 'id', 'surface']],
  ['mine', ['paper', 'cursor', 'surface']], ['review', ['paper', 'cursor']],
]);
const writes = new Map([
  ['credit-edit',['expectedLogin','action']],
  ['review-mode', ['mode','generation']],
  ['post', ['paper','text','parent','expectedLogin','confirmed','requestId','orcid','recognition']],
  ['login', ['remember', 'bindingHash','author']], ['finish', ['code', 'state', 'binding']],
  ['logout', []], ['orcid', ['bindingHash']], ['verify', ['code', 'state', 'binding']], ['unlink', []],
  ['withdraw', ['id', 'revision']], ['moderate', ['id', 'action', 'reason', 'revision']],
]);

// Both HTTP and the room use this closed set. An explicit post can only
// create a GitHub comment. There is no route to create a website note.
export const discussionOperation = (route: string) => reads.has(route) || writes.has(route);

/** Reject the entire list on a typo, including a name, a wildcard, or a rounded number. */
export function moderatorIds(env: DiscussionEnv): number[] {
  const values = (env.DISCUSSION_MODERATORS ?? '').split(',').map(s => s.trim());
  return values.every(s => /^[1-9][0-9]*$/.test(s) && Number.isSafeInteger(Number(s))) ? values.map(Number) : [];
}

// The route is an allowlisted operation, never a URL or a request parameter.
// Each failure is reported at the boundary that handled it.
export function discussionFailure(route: string, status: number) {
  console.warn('discussion_failure', discussionOperation(route) ? route : 'internal', status);
}

function sessionToken(request: Request): string | null {
  const matches = (request.headers.get('cookie') ?? '').split(';')
    .map(item => item.trim()).filter(item => item.startsWith(COOKIE + '='));
  if (matches.length > 1) return null;
  const token = matches[0]?.slice(COOKIE.length + 1) ?? '';
  return /^[a-zA-Z0-9_-]{43}$/.test(token) ? token : '';
}

export async function handleDiscussion(request: Request, env: DiscussionEnv): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname.slice(PREFIX.length);
  const s = readQueueSettings(env);
  const origin = request.headers.get('origin');
  const headers = new Headers({ vary: 'Origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  const fail = (status: number, error: string, message: string) => Response.json({ error, message }, { status, headers });
  const invalid = () => fail(400, 'invalid_request', 'Check the fields and try again.');
  const unavailable = () => {
    discussionFailure(route, 503);
    return fail(503, 'discussion_unavailable', 'Discussion is unavailable. Please try again later.');
  };

  // The proposal API also supports non-browser callers. This API uses cookies
  // and requires the single configured site origin even on reads and logout.
  const site = new URL(s.siteOrigin);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname);
  if (s.invalid.includes('SITE_ORIGIN') || (!local && site.protocol !== 'https:') ||
      origin !== s.siteOrigin || !s.allowedOrigins.includes(origin)) {
    return fail(403, 'origin_not_allowed', 'Open discussion from the research page.');
  }
  headers.set('access-control-allow-origin', origin);
  headers.set('access-control-allow-credentials', 'true');
  const fields = reads.get(route) ?? writes.get(route);
  if (!fields) return fail(404, 'not_found', 'This discussion address does not exist.');
  const method = reads.has(route) ? 'GET' : 'POST';
  headers.set('allow', method + ', OPTIONS');
  if (request.method === 'OPTIONS') {
    const requested = request.headers.get('access-control-request-method');
    if (requested && requested !== method) return fail(405, 'method_not_allowed', 'Use ' + method + '.');
    headers.set('access-control-allow-methods', method);
    headers.set('access-control-allow-headers', 'content-type');
    headers.set('access-control-max-age', '600');
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== method) return fail(405, 'method_not_allowed', 'Use ' + method + '.');
  if (env.DISCUSSION_OPEN !== 'true') return fail(503, 'discussion_closed', 'Discussion is currently closed.');
  if (!env.DISCUSSION || !s.signingKey) return unavailable();

  try {
    let body: Record<string, unknown>;
    if (method === 'GET') {
      if (url.search.length > 1024) return invalid();
      body = Object.fromEntries(url.searchParams);
      if (Object.keys(body).length !== Array.from(url.searchParams).length) return invalid();
    } else {
      if (url.search) return invalid();
      if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        return fail(415, 'json_required', 'Use a JSON request.');
      }
      // A public GitHub post may contain 20,200 escaped UTF-16 code units.
      const bytes = await readCapped(request, route==='post'?128*1024:route==='credit-edit'?12*1024:4096);
      if (!bytes) return fail(413, 'too_large', 'This request is too large.');
      try {
        body = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes));
      } catch {
        return invalid();
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid();
    }
    for (const [key, value] of Object.entries(body)) {
      if (!fields.includes(key)) return invalid();
      if ((key==='action'&&route==='credit-edit')||(key==='recognition'&&route==='post')) {
        if(!value||typeof value!=='object'||Array.isArray(value))return invalid();
      } else if (key === 'generation' && route==='review-mode') {
        if (typeof value!=='number' || !Number.isSafeInteger(value) || value<0) return invalid();
      } else if (typeof value !== 'string' && typeof value !== 'boolean') return invalid();
    }
    // The article header reads public totals only, regardless of sign-in.
    const token = route === 'credit-list' || route === 'counts' || route === 'bridge' ? '' : sessionToken(request);
    if (token === null) return fail(400, 'ambiguous_session', 'Clear discussion cookies and sign in again.');
    const call: DiscussionRequest = {
      route, body,
      caller: await hmacHex(s.signingKey, 'discussion:ip:' + (request.headers.get('cf-connecting-ip') ?? 'unknown')),
      session: token ? await sha256Hex(token) : '',
    };
    const stub = env.DISCUSSION.get(env.DISCUSSION.idFromName('research'));
    const result = await stub.fetch('https://discussion/', { method: 'POST', body: JSON.stringify(call) });
    if (!result.headers.get('content-type')?.startsWith('application/json')) return unavailable();
    const cookie = result.headers.get('set-cookie');
    if (cookie) headers.set('set-cookie', cookie);
    headers.set('content-type', 'application/json; charset=utf-8');
    return new Response(result.body, { status: result.status, headers });
  } catch {
    // Never echo a provider response, database error, code, credential or note.
    return unavailable();
  }
}
