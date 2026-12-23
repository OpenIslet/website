import { createHash, randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { simulatedOffers } from './discussion-offers-fixture';
import { notes } from '../src/discussion/notes';
import { COOKIE, PREFIX } from '../src/discussion/http';
import { exampleOrcid, makeDiscussionFixture } from './discussion-fixture';

vi.mock('agents/mcp', () => ({ createMcpHandler: () => { throw new Error('Unexpected MCP operation'); } }));
import worker, { type Env } from '../src/worker';

const site = 'https://openislet.org';
const host = 'mcp.openislet.org';
const base = 'https://' + host + PREFIX;
const HOUR = 3_600_000;
const paper = 'OI-RES-003';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const binding = () => randomBytes(32).toString('hex');
const reader = { login: 'test-reader', remembered: false, moderator: false };
let app: ReturnType<typeof makeDiscussionFixture>;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Network disabled'); }));
  app = makeDiscussionFixture();
});
afterEach(() => {
  app.close();
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

function call(path: string, body?: unknown, cookie = '', extra: Record<string, string> = {}) {
  return app.fetch(new Request(base + path, {
    headers: { host, origin: site, cookie, 'content-type': 'application/json', 'cf-connecting-ip': '192.0.2.11', ...extra },
    method: body === undefined ? 'GET' : 'POST',
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  }));
}

async function start(route: 'login' | 'orcid', cookie = '', remember = false, author = false) {
  const nonce = binding();
  const res = await call(route, { bindingHash: hash(nonce), ...(route === 'login' ? { remember, ...(author ? { author } : {}) } : {}) }, cookie);
  expect(res.status).toBe(200);
  const url = new URL(((await res.json()) as { url: string }).url);
  return { url, proof: { binding: nonce, state: url.searchParams.get('state')!, code: route === 'login' ? 'researcher' : 'orcid' } };
}

async function login(code = 'researcher', remember = false, prior = '') {
  const { proof } = await start('login', prior, remember);
  const response = await call('finish', { ...proof, code }, prior);
  expect(response.status).toBe(200);
  return response.headers.get('set-cookie')!.split(';')[0];
}

const proposal = () => ({
  title:'New proposal',summary:'An example.',steps:'Describe a page.',test:'Review the result.',
  links:['https://example.org/demo'],key:crypto.randomUUID(),showOrcid:false,consent:true,expectedLogin:'test-reader',
});
const submission = () => ({
  paper, kind: 'question', title: 'Question', body: 'One question.', links: [], key: crypto.randomUUID(),
  showOrcid: false, consent: true, expectedLogin: 'test-reader',
});

describe('Worker dispatch, origin and request boundaries', () => {
  it('serves only public totals on an anonymous, origin-checked, read-only article header request', async () => {
    const path = 'counts?paper=' + paper;
    for (const url of ['counts', 'counts?paper=', 'counts?paper=unknown', path + '&paper=' + paper, path + '&cursor=a']) {
      expect((await call(url)).status).toBe(400);
    }
    expect((await call('counts', { paper })).status).toBe(405);
    expect((await call(path, undefined, '', { origin: 'https://other.example' })).status).toBe(403);
    const empty = await call(path);
    expect(empty.status).toBe(200);
    expect(empty.headers.get('cache-control')).toBe('no-store');
    expect(empty.headers.has('set-cookie')).toBe(false);
    expect(await empty.json()).toEqual({ threads: 0, responses: 0 });
    expect(app.calls).toHaveLength(0);
    const author = await login();
    const editor = await login('moderator');
    const source=simulatedOffers(app);
    const first=await source.offer(101,'test-reader');
    const parent={id:first.id, revision:first.revision};
    expect(await (await call('counts?paper=' + paper, undefined, editor)).json()).toEqual({ threads: 0, responses: 0 });
    expect((await call('moderate', { ...parent, action: 'publish' }, editor)).status).toBe(200);
    const second=await source.offer(101,'test-reader','Response',first.remoteId);
    const child={id:second.id,revision:second.revision};
    expect(await (await call(path)).json()).toEqual({ threads: 1, responses: 0 });
    expect((await call('moderate', { ...child, action:'publish' }, editor)).status).toBe(200);
    expect(await (await call(path)).json()).toEqual({ threads: 1, responses: 1 });
    expect((await call('withdraw', parent, author)).status).toBe(200);
    expect(await (await call(path)).json()).toEqual({ threads: 1, responses: 1 });
    expect((await call('withdraw', child, author)).status).toBe(200);
    expect(await (await call(path)).json()).toEqual({ threads: 0, responses: 0 });
    await source.poll();
    expect(await (await call(path)).json()).toEqual({ threads: 0, responses: 0 });
    expect(source.originals).toHaveLength(2);
    app.env.DISCUSSION_OPEN = 'false';
    expect((await call(path)).status).toBe(503);
  });

  it('answers just the trusted Worker hostname over HTTPS and bypasses all queue bindings', async () => {
    const env = { ...app.env, BUNDLE: {}, SUBMISSIONS_OPEN: 'false' } as Env;
    const invoke = (url: string, header = host) => worker.fetch(new Request(url, {
      headers: { host: header, origin: site },
    }), env, {} as ExecutionContext);
    expect(await (await invoke(base + 'session')).json()).toEqual({ user: null });
    expect((await invoke(base + 'session', 'mcp-staging.openislet.org')).status).toBe(403);
    expect((await invoke(base.replace('https:', 'http:') + 'session')).status).toBe(403);
    expect((await invoke(base.replace(host, 'invalid.example') + 'session')).status).toBe(403);
    expect((await invoke(base + 'complete')).status).toBe(404);
    expect((await invoke(base + 'begin')).status).toBe(404);
  });

  it('requires the independent exact open flag and fails closed without storage or the existing signing key', async () => {
    for (const flag of [undefined, 'false', 'yes', 'TRUE']) {
      app.env.DISCUSSION_OPEN = flag;
      const response = await call('session');
      expect(response.status).toBe(503);
      expect(await response.json()).toMatchObject({ error: 'discussion_closed' });
    }
    app.env.DISCUSSION_OPEN = 'true';
    app.env.STATE_SIGNING_KEY = 'short';
    expect((await call('session')).status).toBe(503);
    app.env.STATE_SIGNING_KEY = 'a'.repeat(48);
    delete app.env.DISCUSSION;
    expect((await call('session')).status).toBe(503);
    expect(app.alarmAt()).toBeNull();
  });

  it('requires exact site Origin even for reads, logout and preflight', async () => {
    app.env.ALLOWED_ORIGINS = site + ',https://sibling.openislet.org';
    for (const origin of [undefined, 'null', 'https://sibling.openislet.org', site + '.invalid', 'http://openislet.org']) {
      for (const method of ['GET', 'POST', 'OPTIONS']) {
        const res = await app.fetch(new Request(base + (method === 'GET' ? 'session' : 'logout'), {
          method, headers: origin ? { origin } : {},
        }));
        expect(res.status).toBe(403);
        expect(res.headers.has('access-control-allow-origin')).toBe(false);
      }
    }
    const response = await app.fetch(new Request(base + 'login', { method: 'OPTIONS', headers: {
      origin: site, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type',
    } }));
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-methods')).toBe('POST');
    expect(response.headers.get('access-control-allow-headers')).toBe('content-type');
    for (const res of [response, await call('session'), await call('logout', {})]) {
      expect(res.headers.get('access-control-allow-origin')).toBe(site);
      expect(res.headers.get('access-control-allow-credentials')).toBe('true');
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('vary')).toBe('Origin');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    }
  });

  it('rejects unsupported routes, methods, malformed bodies, duplicate query fields and large streams', async () => {
    for (const path of ['constructor', '../discussion/__proto__', 'notes/', 'orcid/complete']) expect((await call(path)).status).toBe(404);
    expect((await call('logout')).status).toBe(405);
    expect((await call('mine', {})).status).toBe(405);
    expect((await call('login', {}, '', { 'content-type': 'text/plain' })).status).toBe(415);
    for (const payload of ['[1]', 'null', '', '{broken', { bindingHash: {} }, { remember: 'true', bindingHash: hash('a') }]) {
      expect((await call('login', payload)).status).toBe(400);
    }
    expect((await call('notes?paper=a&paper=b')).status).toBe(400);
    expect((await call('mine?paper=' + 'x'.repeat(1030))).status).toBe(400);
    expect((await call('login?state=x', {})).status).toBe(400);
    expect((await call('moderate', 'x'.repeat(4097))).status).toBe(413);
    expect((await call('verify', {}, '', { 'content-length': '5000' })).status).toBe(413);
    expect((await call('logout', {}, COOKIE + '=a; ' + COOKIE + '=b')).status).toBe(400);
    expect(app.calls).toHaveLength(0);
  });

  it('rejects authoring, editing and retrying comments even for an authenticated owner', async () => {
    app.env.DISCUSSION_OWNER_ID='103';
    const reader=await login(), owner=await login('moderator');
    const note={...submission(),links:['https://example.org/x'],sources:[{type:'paper',label:'Source'}]};
    const stub=app.env.DISCUSSION!.get(app.env.DISCUSSION!.idFromName('research'));
    for (const cookie of ['',reader,owner]) {
      for (const route of ['submit','edit','retry','resubmit','reply','create']) {
        expect((await call(route, note, cookie)).status).toBe(404);
        expect((await call(route, undefined, cookie)).status).toBe(404);
        const session=cookie?hash(cookie.split('=')[1]):'';
        const result=await stub.fetch('https://discussion/',{method:'POST',body:JSON.stringify({
          route, body:note, caller:'test', session,
        })});
        expect(result.status).toBe(404);
      }
    }
    for (const route of ['moderate','withdraw']) {
      expect((await call(route,note,owner)).status).toBe(400);
    }
    expect(await (await call('review',undefined,owner)).json()).toEqual({
      notes:[],health:[],automation:{mode:'off',maximum:'off',owner:true,generation:0,limit:0,remaining:0},
    });
    expect(await (await call('notes?paper='+paper)).json()).toEqual({notes:[]});
  });

  it('rejects even a previously valid large Unicode submission before reading it as a note', async () => {
    const cookie=await login();
    const data={...proposal(),title:'字'.repeat(120),summary:'字'.repeat(1500),steps:'字'.repeat(6000),
      test:'字'.repeat(3000),links:Array(4).fill('https://example.test/'.padEnd(500,'字'))};
    const encoded=JSON.stringify(data).replaceAll('字','\\u5b57');
    expect(encoded.length).toBeGreaterThan(70_000);
    expect((await call('propose',encoded,cookie)).status).toBe(404);
    expect((await call('my-proposals',undefined,cookie)).status).toBe(404);
    expect((await call('moderate',encoded,cookie)).status).toBe(413);
    expect(await (await call('notes?paper='+paper)).json()).toEqual({notes:[]});
  });
});

describe('bound GitHub sign-in and session lifetime', () => {
  it('uses the existing callback, PKCE and real client, revokes the token and stores only an opaque session digest', async () => {
    const { url, proof } = await start('login');
    expect(url.origin + url.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(url.searchParams.get('client_id')).toBe('test-client');
    expect(url.searchParams.get('redirect_uri')).toBe(site + '/submit/finish');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.has('scope')).toBe(false);
    expect(proof.state).toMatch(/^rdg_[a-zA-Z0-9_-]{43}$/);
    expect(url.href).not.toContain(proof.binding);
    const res = await call('finish', proof);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: reader });
    const cookie = res.headers.get('set-cookie')!;
    expect(cookie).toMatch(/^__Secure-oi-discussion=[a-zA-Z0-9_-]{43}; Path=\/api\/discussion\/; HttpOnly; Secure; SameSite=Strict$/);
    expect(app.calls.map(c => [c.init.method, c.url])).toEqual([
      ['POST', 'https://github.com/login/oauth/access_token'], ['GET', 'https://api.github.com/user'],
      ['DELETE', 'https://api.github.com/applications/test-client/token'],
    ]);
    const tokenRequest = JSON.parse(String(app.calls[0].init.body));
    expect(tokenRequest.redirect_uri).toBe(site + '/submit/finish');
    expect(createHash('sha256').update(tokenRequest.code_verifier).digest('base64url')).toBe(url.searchParams.get('code_challenge'));
    expect(app.db.prepare('SELECT digest FROM discussion_sessions').get()).toEqual({ digest: hash(cookie.split(';')[0].split('=')[1]) });
    expect(app.db.prepare('SELECT * FROM discussion_grants').all()).toEqual([]);
    const saved = app.db.prepare('SELECT * FROM discussion_limits').all();
    expect(JSON.stringify(saved)).not.toContain('192.0.2.11');
    expect(await (await call('session', undefined, cookie.split(';')[0])).json()).toEqual({ user: reader });
  });

  it('rejects mismatched state, binding, prefix, expired and replayed callbacks before exchange', async () => {
    const { proof } = await start('login');
    for (const invalid of [
      { ...proof, state: proof.state.slice(4) }, { ...proof, state: proof.state.replace('rdg_', 'rdo_') },
      { ...proof, binding: 'A'.repeat(64) }, { ...proof, code: '' }, { ...proof, binding: binding() }, proof,
    ]) expect((await call('finish', invalid)).status).toBe(400);
    const second = await start('login');
    app.advance(600_000);
    expect((await call('finish', second.proof)).status).toBe(400);
    expect(app.calls).toHaveLength(0);
    const third = await start('login');
    const responses = await Promise.all([call('finish', third.proof), call('finish', third.proof)]);
    expect(responses.map(r => r.status).sort()).toEqual([200, 400]);
    expect(app.calls).toHaveLength(3);
  });

  it('limits unremembered sessions to 12 hours and remembered sessions to seven days without sliding expiry', async () => {
    const short = await login();
    const { proof } = await start('login', '', true);
    const res = await call('finish', proof);
    expect(res.headers.get('set-cookie')).toMatch(/; Max-Age=604800$/);
    const long = res.headers.get('set-cookie')!.split(';')[0];
    app.advance(12 * HOUR - 1);
    expect(await (await call('session', undefined, short)).json()).toEqual({ user: reader });
    app.advance(1);
    expect(await (await call('session', undefined, short)).json()).toEqual({ user: null });
    expect(await (await call('session', undefined, long)).json()).toEqual({ user: { ...reader, remembered: true } });
    app.advance((7 * 24 - 12) * HOUR);
    expect(await (await call('session', undefined, long)).json()).toEqual({ user: null });
    expect((await call('unlink', {}, long)).status).toBe(401);
  });

  for (const remembered of [true, false]) {
    it('rotates the cookie for one post without changing the original deadline or remember choice ('+remembered+')', async () => {
      const first = await login('researcher', remembered);
      const lifetime = (remembered ? 7 * 24 : 12) * HOUR;
      const startAt = app.now();
      app.advance(2 * HOUR + 250);
      Object.assign(app.env, {
        DISCUSSION_AUTHOR_OPEN: 'true', DISCUSSION_AUTHOR_CLIENT_ID: 'writer-client', DISCUSSION_AUTHOR_CLIENT_SECRET: 'writer-test',
        DISCUSSION_GITHUB_OPEN: 'true', DISCUSSION_GITHUB_APP_ID: '21', DISCUSSION_GITHUB_INSTALLATION_ID: '34',
        DISCUSSION_GITHUB_PRIVATE_KEY: 'in-memory-fixture',
        DISCUSSION_GITHUB_TARGETS: JSON.stringify([{ owner:'example', repo:'sample', repositoryId:43, discussionId:'D_board',
          number:5, botLogin:'reader[bot]', paper:'OCP-BOARD' }]),
      });
      // A writer consent screen has no "remember me" control. Even a changed
      // preference in the request must not replace the existing session policy.
      const { proof } = await start('login', first, !remembered, true);
      const res = await call('finish', proof, first);
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ user:{ ...reader, remembered, canPost:true } });
      const header = res.headers.get('set-cookie')!;
      if (remembered) expect(header).toMatch(/; Max-Age=597599$/);
      else expect(header).not.toContain('Max-Age');
      const next = header.split(';')[0];
      expect(next).not.toBe(first);
      expect(await (await call('session', undefined, first)).json()).toMatchObject({user:null});
      expect(app.db.prepare('SELECT expires FROM discussion_sessions').all()).toEqual([{ expires:startAt+lifetime }]);
      app.advance(600_000);
      expect(await (await call('session', undefined, next)).json()).toMatchObject({user:{remembered,canPost:false}});
      app.advance(startAt+lifetime-app.now());
      expect(await (await call('session', undefined, next)).json()).toMatchObject({user:null});
    });
  }

  it('says when nobody else can review, without revealing who the moderators are', async () => {
    const own = await login('moderator'), other = await login('researcher');
    const user = async (cookie: string) => (await (await call('session', undefined, cookie)).json() as { user: object }).user;
    expect(await user(own)).toEqual({ login: 'test-editor', moderator: true, remembered: false, unreviewable: true, waitingNotes: 0, waitingProposals: 0 });
    expect(await user(other)).toEqual(reader);
    app.env.DISCUSSION_MODERATORS = '103,104';
    expect(await user(own)).not.toHaveProperty('unreviewable');
    // A list with a typing mistake is refused whole, so nobody can review anything.
    app.env.DISCUSSION_MODERATORS = '103,';
    expect(await user(other)).toEqual({ ...reader, unreviewable: true });
    app.env.DISCUSSION_MODERATORS = '103';
  });

  it('rotates the old cookie after sign-in, invalidates sign-out server-side and issues a deletion cookie', async () => {
    const old = await login();
    const fresh = await login('visitor', true, old);
    expect(fresh).not.toEqual(old);
    expect(await (await call('session', undefined, old)).json()).toEqual({ user: null });
    expect(await (await call('session', undefined, fresh)).json()).toMatchObject({ user: { login: 'test-visitor' } });
    const pending = await start('login', fresh);
    const logout = await call('logout', {}, fresh);
    expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(await logout.json()).toEqual({ user: null });
    expect(await (await call('session', undefined, fresh)).json()).toEqual({ user: null });
    expect((await call('finish', pending.proof, fresh)).status).toBe(400);
  });

  it('rejects invalid provider identity, revokes tokens on error and returns no upstream details', async () => {
    app.accounts.set('researcher', { login: 'test-editor', id: -103 });
    const { proof } = await start('login');
    const failed = await call('finish', proof);
    expect(failed.status).toBe(502);
    expect(failed.headers.has('set-cookie')).toBe(false);
    expect(await failed.text()).not.toMatch(/test-editor|fake-|test-only|researcher|test-client/);
    expect(app.calls.at(-1)?.init.method).toBe('DELETE');
    expect(app.db.prepare('SELECT * FROM discussion_sessions').all()).toEqual([]);
    const again = await start('login');
    expect((await call('finish', { ...again.proof, code: 'unknown' })).status).toBe(400);
    app.env.GITHUB_API_BASE = 'https://somewhere.invalid';
    expect((await call('login', { remember: false, bindingHash: hash(binding()) })).status).toBe(503);
  });
});

describe('optional, session-bound ORCID', () => {
  it.each([
    ['https://staging.openislet.org', 200],
    ['https://preview.example.org', 503],
    ['https://staging.openislet.org.example.org', 503],
    ['http://127.0.0.1:4395', 503],
  ] as const)('issues sandbox authorizations only on the configured staging site (%s)', async (origin, status) => {
    Object.assign(app.env, { SITE_ORIGIN: origin, ALLOWED_ORIGINS: origin, ORCID_BASE:'https://sandbox.orcid.org' });
    const token = randomBytes(32).toString('base64url');
    app.db.prepare('INSERT INTO discussion_sessions (digest,account,login,remember,expires) VALUES(?,?,?,0,?)')
      .run(hash(token),101,'test-reader',app.now()+HOUR);
    const response = await app.fetch(new Request('https://mcp-staging.openislet.org'+PREFIX+'orcid',{
      headers:{origin, cookie: COOKIE+'='+token, 'content-type':'application/json'},
      method:'POST',body:JSON.stringify({bindingHash:hash(binding())}),
    }));
    expect(response.status).toBe(status);
    expect(app.calls).toHaveLength(0);
    if (status===200) {
      const url=new URL((await response.json() as {url:string}).url);
      expect(url.origin+url.pathname).toBe('https://sandbox.orcid.org/oauth/authorize');
      expect(url.searchParams.getAll('redirect_uri')).toEqual([origin+'/submit/orcid']);
      expect(url.searchParams.getAll('scope')).toEqual(['/authenticate']);
    } else {
      expect(app.db.prepare('SELECT * FROM discussion_grants').all()).toEqual([]);
    }
  });

  it('requires GitHub first, uses /authenticate only, revokes immediately and never accepts a stated iD', async () => {
    expect((await call('orcid', { bindingHash: hash(binding()) })).status).toBe(401);
    const cookie = await login();
    const another = await login();
    const wrong = await start('orcid', cookie);
    expect((await call('verify', wrong.proof, another)).status).toBe(400);
    const { url, proof } = await start('orcid', cookie);
    expect(proof.state).toMatch(/^rdo_[a-zA-Z0-9_-]{43}$/);
    expect(url.origin + url.pathname).toBe('https://orcid.org/oauth/authorize');
    expect(url.searchParams.get('redirect_uri')).toBe(site + '/submit/orcid');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('/authenticate');
    expect((await call('finish', proof, cookie)).status).toBe(400);
    expect((await call('verify', { ...proof, orcid: exampleOrcid }, cookie)).status).toBe(400);
    expect((await call('propose', { ...proposal(), showOrcid: true, expectedOrcid: exampleOrcid }, cookie)).status).toBe(404);
    const verified = await call('verify', proof, cookie);
    expect(await verified.json()).toEqual({ user: { ...reader, orcid: exampleOrcid } });
    expect((await call('verify', proof, cookie)).status).toBe(400);
    expect(app.calls.slice(-2).map(c => c.url)).toEqual(['https://orcid.org/oauth/token', 'https://orcid.org/oauth/revoke']);
    expect(new URLSearchParams(String(app.calls.at(-2)!.init.body)).get('redirect_uri')).toBe(site + '/submit/orcid');
    expect(await (await call('session', undefined, another)).json()).toEqual({ user: reader });
    // Linking a session iD does not grant permission to attach it to GitHub imports.
    const note = await simulatedOffers(app).offer(101,reader.login);
    const own = await call('mine?paper='+paper, undefined, cookie);
    expect(await own.json()).toMatchObject({ notes:[{ id:note.id }] });
    const editor = await login('moderator');
    const review = await call('review', undefined, editor);
    expect(await review.text()).not.toContain(exampleOrcid);
    expect((await call('moderate',{id:note.id,revision:note.revision,action:'publish'},editor)).status).toBe(200);
    const thread = await call('thread?paper='+paper+'&id='+note.id);
    expect(thread.status).toBe(200);
    expect(await thread.text()).not.toContain(exampleOrcid);
    expect(await (await call('unlink', {}, cookie)).json()).toEqual({ user: reader });
    expect((await call('propose', { ...proposal(), showOrcid: true, expectedOrcid: exampleOrcid }, cookie)).status).toBe(404);
  });

  it.each(['logout', 'unlink'])('respects %s during provider I/O', async route => {
    const cookie = await login();
    const { proof } = await start('orcid', cookie);
    let markReached!: () => void;
    let release!: () => void;
    const reached = new Promise<void>(resolve => { markReached = resolve; });
    const resume = new Promise<void>(resolve => { release = resolve; });
    app.transport.fetch = async (input, init) => {
      if (String(input).endsWith('/oauth/token')) {
        markReached();
        await resume;
      }
      return app.provider(input, init);
    };
    const pending = call('verify', proof, cookie);
    await reached;
    expect((await call(route, {}, cookie)).status).toBe(200);
    release();
    expect((await pending).status).toBe(400);
    expect(app.calls.at(-1)?.url).toBe('https://orcid.org/oauth/revoke');
    expect(await (await call('session', undefined, cookie)).json()).toEqual({ user: route === 'logout' ? null : reader });
  });

  it('refuses a wrong provider scope, practice identity and missing ORCID settings without affecting GitHub', async () => {
    const cookie = await login();
    const { proof } = await start('orcid', cookie);
    app.transport.fetch = async (input, init) => String(input).endsWith('/oauth/token')
      ? Response.json({ access_token: 'unused', orcid: exampleOrcid, scope: '/person/update' }) : app.provider(input, init);
    expect((await call('verify', proof, cookie)).status).toBe(502);
    expect(app.calls.at(-1)?.url).toBe('https://orcid.org/oauth/revoke');
    for (const base of ['https://sandbox.orcid.org', 'http://127.0.0.1:19090']) {
      app.env.ORCID_BASE = base;
      expect((await call('orcid', { bindingHash: hash(binding()) }, cookie)).status).toBe(503);
    }
    delete app.env.ORCID_BASE;
    delete app.env.ORCID_CLIENT_SECRET;
    expect((await call('orcid', { bindingHash: hash(binding()) }, cookie)).status).toBe(503);
    expect(await (await call('session', undefined, cookie)).json()).toEqual({ user: reader });
  });
});

describe('roles, abuse limits and retention', () => {
  it('requires a different moderator to publish every thread and response, even after a login change', async () => {
    const editor = await login('moderator');
    app.accounts.set('moderator', { id: 103, login: 'renamed-editor' });
    const renamed = await login('moderator');
    app.env.DISCUSSION_MODERATORS = '102,103';
    const reviewer = await login('visitor');
    const index = async () => (await call('notes?paper=' + paper)).json();
    const source=simulatedOffers(app);
    let root:string|undefined;
    let parent:string|null=null;
    for (const title of ['A new thread','A response']) {
      const note=await source.offer(103,'test-editor',title,parent);
      expect(note.status).toBe('pending');
      expect(await (await call('review',undefined,renamed)).json()).toMatchObject({notes:[{
        id:note.id,revision:note.revision,isAuthor:true,githubOrigin:true,
      }]});
      const action={id:note.id,revision:note.revision,action:'publish'};
      for (const account of [editor, renamed]) {
        const rejected = await call('moderate', action, account);
        expect(rejected.status).toBe(403);
        expect(await rejected.json()).toMatchObject({ error: 'self_publish' });
      }
      expect((await call('thread?paper=' + paper + '&id=' + note.id)).status).toBe(404);
      expect(await index()).toMatchObject({ notes: root ? [{ id: root, responseCount: 0 }] : [] });
      expect((await call('moderate', action, reviewer)).status).toBe(200);
      expect((await call('thread?paper=' + paper + '&id=' + note.id)).status).toBe(200);
      expect(await index()).toMatchObject({ notes: [{ id: root ?? note.id, responseCount: root ? 1 : 0, verified: false }] });
      root ??= note.id;
      parent ??= note.remoteId;
    }
  });

  it('moderates via numeric ID only, checks each request and never grants authority from a recycled login', async () => {
    const author = await login();
    const editor = await login('moderator');
    expect((await call('review', undefined, author)).status).toBe(403);
    expect((await call('moderate', { moderator: true }, author)).status).toBe(400);
    expect((await call('moderate', { expectedLogin:'test-editor' }, author)).status).toBe(400);
    const note=await simulatedOffers(app).offer(101,'test-reader');
    expect(await (await call('review',undefined,editor)).json()).toMatchObject({notes:[{id:note.id,isAuthor:false}]});
    expect(await (await call('notes?paper='+paper)).json()).toEqual({notes:[]});
    const action={id:note.id,revision:note.revision,action:'publish'};
    expect((await call('moderate', action, author)).status).toBe(403);
    app.accounts.set('visitor', { id: 102, login: 'test-editor' });
    const recycled = await login('visitor');
    expect((await call('moderate', action, recycled)).status).toBe(403);
    app.env.DISCUSSION_MODERATORS = '102';
    expect((await call('moderate', action, editor)).status).toBe(403);
    expect(await (await call('session', undefined, editor)).json()).toMatchObject({ user: { moderator: false } });
    expect((await call('moderate', action, recycled)).status).toBe(200);
    expect(await (await call('notes?paper=' + paper)).json()).toMatchObject({ notes: [{ id: note.id, verified: false }] });
    for (const list of ['', '102,test-editor', '102.0', '9007199254740993', '0', '*']) {
      app.env.DISCUSSION_MODERATORS = list;
      expect((await call('review', undefined, recycled)).status).toBe(403);
      expect((await call('moderate', action, recycled)).status).toBe(403);
    }
    expect((await call('withdraw', { id: note.id, revision:note.revision }, author)).status).toBe(200);
  });

  it('caps reads and writes by caller, writes by account, and allows logout even at the cap', async () => {
    const cookie = await login();
    for (let i = 0; i < 180; ++i) expect((await call(i % 2 ? 'counts?paper=' + paper : 'session')).status).toBe(200);
    expect((await call('counts?paper=' + paper)).status).toBe(429);
    expect((await call('session')).status).toBe(429);
    for (let i = 0; i < 58; ++i) expect((await call('unlink', {}, cookie)).status).toBe(200);
    expect((await call('unlink', {}, cookie)).status).toBe(429);
    const other = { 'cf-connecting-ip': '192.0.2.12' };
    for (let i = 0; i < 2; ++i) expect((await call('unlink', {}, cookie, other)).status).toBe(200);
    expect((await call('unlink', {}, cookie, other)).status).toBe(429);
    expect((await call('logout', {}, cookie)).status).toBe(200);
    app.advance(60_000);
    expect(await (await call('session', undefined, cookie)).json()).toEqual({ user: null });
  });

  it('caps sign-in starts by address and globally even across many callers', async () => {
    const begin = (ip: number) => call('login', { remember: false, bindingHash: hash(binding()) }, '', { 'cf-connecting-ip': '192.0.2.' + ip });
    for (let ip = 1; ip <= 10; ip++) {
      for (let i = 0; i < 20; i++) expect((await begin(ip)).status).toBe(200);
      expect((await begin(ip)).status).toBe(429);
    }
    const warning = vi.spyOn(console,'warn').mockImplementation(()=>{});
    try {
      const blocked = await begin(11);
      expect(blocked.status).toBe(429);
      const retryAt = new Date((Math.floor(app.now()/HOUR)+1)*HOUR).toISOString().slice(11,16);
      expect(await blocked.json()).toMatchObject({ error:'rate_limited', message:expect.stringContaining(retryAt+' UTC') });
      expect((await begin(12)).status).toBe(429);
      expect(warning.mock.calls).toEqual([['discussion_sign_in_limit']]);
    } finally {
      warning.mockRestore();
    }
    app.advance(HOUR);
    expect((await begin(1)).status).toBe(200);
    expect(app.calls).toHaveLength(0);
  });

  it('arms a daily alarm and removes expired grants, limits, sessions and old pending notes', async () => {
    expect(app.alarmAt()).toBeNull();
    const cookie = await login('researcher', true);
    await start('orcid', cookie);
    // Legacy pending entries still expire when the connection is off.
    const result=app.storage.transactionSync(()=>notes(app.sql,{
      id:101, login:'test-reader', moderator:false, remembered:true,
    },'submit',submission(),app.now()));
    expect(result.status).toBe(200);
    expect(app.alarmAt()).toBe(app.now() + 24 * HOUR);
    const count = (table: string) => app.db.prepare('SELECT COUNT(*) AS n FROM discussion_' + table).get()!.n;
    expect(count('grants')).toBe(1);
    await app.expire(app.alarmAt()!);
    expect(count('grants')).toBe(0);
    expect(count('limits')).toBe(0);
    expect(count('sessions')).toBe(1);
    expect(count('notes')).toBe(1);
    expect(app.alarmAt()).toBe(app.now() + 24 * HOUR);
    await app.expire(app.now() + 59 * 24 * HOUR);
    expect(count('sessions')).toBe(0);
    expect(count('notes')).toBe(0);
  });
});
