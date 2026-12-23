// Contract tests use the production GraphQL transport with a disposable signing
// key and an in-process responder. No credentials, external sockets, or live posts.
import { beforeAll, describe, expect, it } from 'vitest';
import { makeDiscussionFixture } from './discussion-fixture';
import { makeGitHubRemote } from '../src/discussion/github-api';
import type { BridgeEnv, Target } from '../src/discussion/github-types';

const target: Target = {
  paper: 'OI-RES-003', owner: 'example-org', repo: 'example', repositoryId: 12345,
  number: 12, discussionId: 'D_kw_TEST', botLogin: 'example-mirror[bot]',
};
const topic = {
  id: target.discussionId, number: target.number, url: 'https://github.com/example-org/example/discussions/12',
  repository: { databaseId: 12345, nameWithOwner: 'example-org/example', visibility: 'PUBLIC' },
  updatedAt: '2026-01-01T00:00:00Z',
};
const user = { __typename: 'User', login: 'researcher', databaseId: 17 };
const bot = { __typename: 'Bot', login: 'example-mirror' };
const config: BridgeEnv = {
  DISCUSSION_GITHUB_OPEN: 'true', DISCUSSION_GITHUB_APP_ID: '21', DISCUSSION_GITHUB_INSTALLATION_ID: '31',
};
beforeAll(async () => {
  const key = await crypto.subtle.generateKey({
    name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]),
  }, true, ['sign']);
  if (!("privateKey" in key)) throw new Error("Missing ephemeral key pair");
  const bytes = await crypto.subtle.exportKey('pkcs8', key.privateKey);
  const label = 'PRIVATE KEY';
  config.DISCUSSION_GITHUB_PRIVATE_KEY = ['-----BEGIN ' + label + '-----', Buffer.from(bytes).toString('base64'), '-----END ' + label + '-----'].join('\n');
});
function page(nodes: unknown[], totalCount = nodes.length, endCursor: string | null = null) {
  return { nodes, totalCount, pageInfo: { hasNextPage: endCursor !== null, endCursor } };
}
function comment(n: number, parent: number | null = null) {
  return {
    id: 'DC_' + n, databaseId: n, url: topic.url + '#discussioncomment-' + n, author: user,
    body: 'Message ' + n, editor: null, lastEditedAt: null, isMinimized: false, deletedAt: null,
    discussion: topic, replies: page([]), replyTo: parent === null ? null : { id: 'DC_' + parent },
  };
}
const node = (node: unknown) => ({ data: { node } });
const list = (...rows: unknown[]) => node({ ...topic, comments: page(rows) });
const failed = /^GitHub discussion sync could not be confirmed\.$/;
type RequestData = { query: string; variables: { id?: string; after?: string } };
function fixture(steps: unknown[], opts: {env?:BridgeEnv; token?:object; app?:object} = {}) {
  const calls: { path:string; init:RequestInit; data:RequestData }[] = [];
  const fetcher: typeof fetch = async (url, init = {}) => {
    const path = String(url).replace(/^https:\/\/api\.github\.com/, '');
    const data = init.body ? JSON.parse(String(init.body)) : null;
    calls.push({ path, init, data });
    if (path === '/app') return Response.json({ id: 21, slug: 'example-mirror', ...opts.app });
    if (path === '/app/installations/31/access_tokens') return Response.json({
      token: 'temporary-test-token', expires_at: new Date(Date.now() + 3600000).toISOString(),
      repositories: [{ id: target.repositoryId }], repository_selection: 'selected',
      permissions: { discussions: 'read', metadata: 'read' }, ...opts.token,
    }, { status: 201 });
    const next = steps.shift();
    if (!next || path !== '/graphql') throw new Error('Unexpected request');
    const result = typeof next === 'function' ? next(data) : next;
    return result instanceof Response ? result : Response.json(result);
  };
  const remote = makeGitHubRemote({ ...config, ...opts.env }, fetcher);
  return { remote, fetcher, calls, graph: () => calls.filter(c => c.path === '/graphql').map(c => c.data) };
}

describe('GitHub discussion installation', () => {
  it('uses one app JWT, restricts the token and keeps authorization away from every other host', async () => {
    const { remote, calls } = fixture([list(), list()]);
    await remote.snapshot(target);
    await remote.snapshot(target);
    expect(calls.map(c => c.path)).toEqual(['/app','/app/installations/31/access_tokens','/graphql','/graphql']);
    expect(calls[1].data).toEqual({ repository_ids:[12345], permissions: { discussions:'read' } });
    for (const [index, call] of calls.entries()) {
      expect(call.init.redirect).toBe('error');
      expect(call.init.signal).toBeDefined();
      const token = new Headers(call.init.headers).get('authorization')!;
      if (index < 2) {
        expect(token).toMatch(/^Bearer ey/);
        expect(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).iss).toEqual('21');
      } else expect(token).toBe('Bearer temporary-test-token');
    }
  });
  it.each([
    { DISCUSSION_GITHUB_OPEN:'false' }, { DISCUSSION_GITHUB_APP_ID:'' },
    { DISCUSSION_GITHUB_INSTALLATION_ID:'31?other' }, { DISCUSSION_GITHUB_PRIVATE_KEY:'bad-key' },
  ])('fails before any network calls when disabled or misconfigured', async env => {
    const f = fixture([list()], { env });
    await expect(f.remote.snapshot(target)).rejects.toThrow(failed);
    expect(f.calls).toHaveLength(0);
  });
  it.each([
    { app: { slug:'wrong-app' } }, { app: { id: 42 } }, { token:{ repositories:[{id:9}] } },
    { token:{ repositories:[{id:12345},{id:12346}] } }, { token:{ repository_selection:'all' } },
    { token:{ permissions:{ discussions:'write' } } }, { token:{ permissions:{ discussions:'read', contents:'read' } } }, { token:{ expires_at:'2000-01-01' } },
  ])('refuses an unconfirmed or oversized grant', async options => {
    const f = fixture([list()], options);
    await expect(f.remote.snapshot(target)).rejects.toThrow(failed);
    expect(f.graph()).toHaveLength(0);
  });
});

describe('complete discussion snapshots', () => {
  it('paginates both levels, returning Markdown and stable numeric user identities, and checks consistency', async () => {
    const root = { ...comment(1), replies:page([comment(2,1)],2,'more-replies') };
    const mirror = { ...comment(4), author:bot, body:'<!-- marker -->' };
    const f = fixture([
      node({ ...topic, comments:page([root],2,'more-threads') }),
      node({ id:'DC_1', discussion:topic, replies:page([comment(3,1)],2) }),
      node({ ...topic, comments:page([mirror],2) }),
      node(topic),
    ]);
    const result = await f.remote.snapshot(target);
    expect(result.map(r => [r.id,r.parent])).toEqual([['DC_1',null],['DC_2','DC_1'],['DC_3','DC_1'],['DC_4',null]]);
    expect(result[0]).toMatchObject({ login:'researcher',authorId:17,bot:false,hidden:false,url:comment(1).url });
    expect(result[3]).toMatchObject({ login:target.botLogin,authorId:0,bot:true,hidden:false,body:'<!-- marker -->' });
    expect(f.graph().map(g => g.variables)).toEqual([
      { id:topic.id, after:null }, { id:'DC_1',after:'more-replies' },
      { id:topic.id,after:'more-threads' }, { id:topic.id },
    ]);
    expect(f.graph()[0].query).toContain('... on User { databaseId }');
  });
  it('hides unavailable users, deleted or minimized comments and edits made by others', async () => {
    const f = fixture([list(
      { ...comment(1), author:null }, { ...comment(2), isMinimized:true }, { ...comment(3), deletedAt:topic.updatedAt },
      { ...comment(4), editor:{...user,databaseId:19},lastEditedAt:topic.updatedAt },
      { ...comment(5), editor:user,lastEditedAt:topic.updatedAt },
      { ...comment(6), editor:null,lastEditedAt:topic.updatedAt },
      { ...comment(7), author:{ ...user,databaseId:null } },
    )]);
    expect((await f.remote.snapshot(target)).map(r => r.hidden)).toEqual([true,true,true,true,false,true,true]);
  });
  it.each([
    [node({ ...topic, comments:page([],1) })],
    [list({ ...comment(1), replies:page([],2) })],
    [list(comment(1),comment(1))],
    [list(comment(1),{...comment(1),id:'DC_2'})],
    [list({ ...comment(1), replies:page([comment(2,3)]) })],
    [list({ ...comment(1), replies:null })], [list(null)], [node(null)],
    [list({ ...comment(1), author:{ __typename:'User',login:'missing-id' } })],
    [list({ ...comment(1), url:'https://example.org/fake' })],
    [node({ ...topic,comments:page([],501) })],
    [node({ ...topic,comments:page([comment(1)],2,'X') }), node({ ...topic,comments:page([comment(2)],3) })],
    [node({ ...topic,comments:page([comment(1)],3,'X') }), node({ ...topic,comments:page([comment(2)],3,'X') })],
    [node({ ...topic,comments:page([comment(1)],2,'X') }), node({ ...topic,comments:page([comment(2)],2) }), node({ ...topic, updatedAt:'2026-02-01T00:00:00Z' })],
    [node({ ...topic,comments:page([comment(1)],2,'X') }), { ...list(), errors:[{message:'do not echo'}] }],
  ].map(steps => ({steps})))('rejects an ambiguous, incomplete, unstable or malformed traversal', async ({steps}) => {
    await expect(fixture(steps).remote.snapshot(target)).rejects.toThrow(failed);
  });
  it('stops unbounded pagination', async () => {
    const f = fixture(Array.from({length:21},(_,i)=>node({ ...topic,comments:page([comment(i+1)],30,'after'+i) })));
    await expect(f.remote.snapshot(target)).rejects.toThrow(failed);
    expect(f.graph()).toHaveLength(20);
  });
  it('rejects an oversized response stream', async () => {
    const f = fixture([new Response(' '.repeat(8*1024*1024+1)+'{}')]);
    await expect(f.remote.snapshot(target)).rejects.toThrow(failed);
  });
  it.each([
    () => new Response('secret response', { status:403 }), () => new Response('{invalid token'),
    () => new Response('',{status:302,headers:{location:'https://example.org'}}),
    () => {throw new Error('private transport details');},
  ])('does not leak a provider error', async provider => {
    await expect(fixture([provider]).remote.snapshot(target)).rejects.toThrow(failed);
  });
});

describe('busy discussions and useful failures', () => {
  // Answer from a generated discussion exactly as many rows as each query asks for.
  function busy(threads: number, replies: number) {
    const answer = ({ query, variables: v }: RequestData) => {
      const from = v.after ? Number(v.after.slice(1)) : 0;
      const slice = (total: number, size: number, row: (i: number) => unknown) => {
        const nodes = Array.from({ length: Math.max(0, Math.min(size, total - from)) }, (_, i) => row(from + i));
        const end = from + nodes.length;
        return page(nodes, total, end < total ? 'c' + end : null);
      };
      const child = (root: number) => (i: number) => comment(root + i + 1, root);
      if (query.includes('ReplyPage')) return node({ id: v.id, discussion: topic, replies: slice(replies, 50, child(Number(v.id!.slice(3)))) });
      if (query.includes('CheckDiscussion')) return node(topic);
      const size = Number(/replies\(first:(\d+)/.exec(query)![1]);
      const first = (root: number) => page(Array.from({ length: Math.min(size, replies) }, (_, i) => child(root)(i)), replies, replies > size ? 'c' + size : null);
      return node({ ...topic, comments: slice(threads, 25, i => ({ ...comment((i + 1) * 1000), replies: first((i + 1) * 1000) })) });
    };
    return fixture(Array.from({ length: 60 }, () => answer));
  }

  it('reads many threads with several replies each, up to the published ceiling', async () => {
    for (const [threads, replies] of [[20, 6], [40, 11], [19, 25], [499, 0]]) {
      const { remote, graph } = busy(threads, replies);
      expect(await remote.snapshot(target)).toHaveLength(threads * (replies + 1));
      expect(graph().length).toBeLessThanOrEqual(21);
    }
  });

  it('names the failure without provider text, so an operator can act', async () => {
    await expect(busy(100, 6).remote.snapshot(target)).rejects.toMatchObject({ code: 'too_large' });
    await expect(busy(501, 0).remote.snapshot(target)).rejects.toMatchObject({ code: 'too_large' });
    const secret = Response.json({ message: 'private provider detail' }, { status: 403 });
    const error = await fixture([secret]).remote.snapshot(target).catch((e: Error) => e) as Error & { code: string };
    expect(error).toMatchObject({ code: 'github_403', message: 'GitHub discussion sync could not be confirmed.' });
    expect(JSON.stringify(error) + error.message).not.toContain('private');
  });
});

describe('read-only discussion access', () => {
  it('exposes only snapshot and individual source reads with fixed GraphQL queries', async () => {
    const f=fixture([list(comment(1)),node(comment(1)),node(null)]);
    expect(Object.keys(f.remote).sort()).toEqual(['one','snapshot']);
    const snapshot=await f.remote.snapshot(target);
    await expect(f.remote.one!(target,'DC_1')).resolves.toEqual(snapshot[0]);
    await expect(f.remote.one!(target,'DC_1')).resolves.toBeNull();
    expect(f.graph().map(g=>g.variables)).toEqual([{id:topic.id,after:null},{id:'DC_1'},{id:'DC_1'}]);
    for(const request of f.graph()) {
      expect(request.query).toMatch(/^query (DiscussionPage|CheckComment)\(/);
      expect(request.query).not.toMatch(/\bmutation\b/);
      expect(request.query).not.toContain(comment(1).body);
    }
  });
  it.each([
    { id:'another-topic' },{ number:99 },{url:topic.url+'?other'},
    { repository:{...topic.repository,databaseId:900} },{ repository:{...topic.repository,nameWithOwner:'example-org/other'} },
    { repository:{...topic.repository,visibility:'PRIVATE'} },
  ])('refuses a moved, nonpublic or mismatched discussion at the point of review', async patch => {
    const f = fixture([node({...comment(2),discussion:{...topic,...patch}})]);
    await expect(f.remote.one!(target,'DC_2')).rejects.toThrow(failed);
    expect(f.graph()).toHaveLength(1);
  });
  it.each([{...comment(1),id:'other'}, {...comment(1),databaseId:null},{...comment(1),url:comment(2).url}])(
    'rejects mismatched source identifiers', async bad => {
      const f=fixture([node(bad)]);
      await expect(f.remote.one!(target,'DC_1')).rejects.toThrow(failed);
      expect(f.graph()).toHaveLength(1);
    });
  it('does not make requests for an invalid node ID',async()=>{
    const f=fixture([]);
    await expect(f.remote.one!(target,'invalid identifier')).rejects.toThrow(failed);
    expect(f.calls).toHaveLength(0);
  });
});

describe('DiscussionRoom scheduled GitHub sync', () => {
  it('schedules one topic and imports consented text into private review only', async () => {
    const room = makeDiscussionFixture();
    const mock = fixture([list(
      { ...comment(1), body:'## A title\n\nFor review\n/openislet share CC-BY-4.0' },
      comment(2),
    )]);
    Object.assign(room.env, config, { DISCUSSION_GITHUB_TARGETS: JSON.stringify([target]) });
    room.transport.fetch = mock.fetcher;
    const read = (route:string) => room.fetch(new Request(
      'https://mcp.openislet.org/api/discussion/' + route + '?paper=' + target.paper,
      { headers: { origin:'https://openislet.org' } },
    ));
    try {
      expect((await read('counts')).status).toBe(200);
      expect(mock.calls).toHaveLength(0);
      expect(room.alarmAt()).toBe(room.now() + 60_000);
      await room.expire(room.alarmAt()!);
      expect(room.alarmAt()).toBe(room.now() + 60_000);
      expect(mock.graph().map(request => request.variables)).toEqual([{ id:topic.id, after:null }]);
      expect(room.db.prepare('SELECT paper,author,body,status FROM discussion_notes').all()).toEqual([
        { paper:target.paper,author:user.databaseId,body:'For review',status:'pending' },
      ]);
      expect(await (await read('counts')).json()).toMatchObject({threads:0,responses:0});
      expect(await (await read('notes')).json()).toMatchObject({notes:[]});
    } finally { room.close(); }
  });

  it.each([
    { DISCUSSION_GITHUB_OPEN:'false' }, { DISCUSSION_OPEN:'false' },
    { DISCUSSION_GITHUB_TARGETS:'invalid' }, { DISCUSSION_GITHUB_TARGETS:JSON.stringify([target,target]) },
  ])('keeps the daily maintenance alarm without polling for an invalid or disabled bridge', async override => {
    const room = makeDiscussionFixture();
    Object.assign(room.env, config, { DISCUSSION_GITHUB_TARGETS: JSON.stringify([target]) }, override);
    try {
      await room.expire(room.now() + 60_000);
      expect(room.calls).toHaveLength(0);
      expect(room.alarmAt()).toBe(room.now() + 86_400_000);
    } finally { room.close(); }
  });

  it('writes one plain line when the settings or a read fail, with no private values', async () => {
    const lines: unknown[][] = [], warn = console.warn;
    console.warn = (...args) => { lines.push(args); };
    const run = async (override: BridgeEnv, steps: unknown[] = []) => {
      const room = makeDiscussionFixture(), mock = fixture(steps);
      Object.assign(room.env, config, { DISCUSSION_GITHUB_TARGETS: JSON.stringify([target]) }, override);
      room.transport.fetch = mock.fetcher;
      try { await room.expire(room.now() + 60_000); } finally { room.close(); }
    };
    try {
      await run({ DISCUSSION_GITHUB_TARGETS: 'invalid' });
      await run({}, [Response.json({ message: 'private provider detail' }, { status: 401 })]);
      await run({ DISCUSSION_GITHUB_OPEN: 'false' });
    } finally { console.warn = warn; }
    expect(lines).toEqual([
      ['Research discussion sync off: check its settings'],
      ['Research discussion sync deferred', target.paper, 'github_401'],
    ]);
  });
});
