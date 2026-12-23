// Exercise the real HTTP, room, sync, provider adapters and publication path.
// All identities, discussion originals, model outputs and times are fixtures.
import { createHash, randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeDiscussionFixture } from './discussion-fixture';
import { simulatedOffers } from './discussion-offers-fixture';
import { COOKIE, PREFIX } from '../src/discussion/http';
import { proposals } from '../src/discussion/proposals';
import { DiscussionRoom } from '../src/discussion/room';
import type { Remote, RemoteComment } from '../src/discussion/github-types';

const paper = 'OI-RES-003', site = 'https://example.org';
const share = '/openislet share CC-BY-4.0';
const ai = share + ' AI', sharedAI = share + ' ORIGINS-001 AI';
const config = {
  DISCUSSION_OWNER_ID: '103', DISCUSSION_AI_DAILY_LIMIT: '10', DISCUSSION_AI_MAX_MODE: 'shadow',
  DISCUSSION_OPENAI_API_KEY: 'mock-openai', DISCUSSION_OPENAI_MODEL: 'gpt-6.2-sol',
  DISCUSSION_ANTHROPIC_API_KEY: 'mock-anthropic', DISCUSSION_ANTHROPIC_MODEL: 'claude-sonnet-5-5',
  DISCUSSION_GEMINI_API_KEY: 'mock-gemini', DISCUSSION_GEMINI_MODEL: 'gemini-helium',
};
const endpoints = {
  openai: 'https://api.openai.com/v1/responses',
  anthropic: 'https://api.anthropic.com/v1/messages',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/interactions',
};
type Provider = keyof typeof endpoints;
type Mode = 'off' | 'shadow';
type Status = { mode: Mode; maximum: Mode; generation: number; remaining: number; limit: number; owner: boolean };
type Item = { id: string; revision: string; title: string; body: string; autoReviewed?: boolean };
type Outcome = 'allow' | 'hold' | 'failed' | 'missing';
let app: ReturnType<typeof makeDiscussionFixture>;
let feed: ReturnType<typeof simulatedOffers>;
let owner: string, reader: string;
let results: Record<Provider, Outcome>;
let onVote: (() => Promise<void> | void) | undefined;
let checks: string[];
let inputs: { provider: Provider; data: unknown }[];
let unexpected: string[];

function account(id: number) {
  const token = randomBytes(32).toString('base64url');
  app.db.prepare('INSERT INTO discussion_sessions (digest,account,login,remember,expires) VALUES(?,?,?,0,?)')
    .run(createHash('sha256').update(token).digest('hex'), id, 'user-' + id, app.now() + 3600000);
  return COOKIE + '=' + token;
}

function response(provider: Provider, outcome: Outcome) {
  if (outcome === 'failed') throw new Error('simulated failure, never log provider content');
  if (outcome === 'missing') return Response.json({ status: 'completed' });
  const text = JSON.stringify({ verdict: outcome });
  return Response.json({
    openai: { model: 'gpt-6.2-sol', status: 'completed', output: [{
      type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text }],
    }] },
    anthropic: { model: 'claude-sonnet-5-5', type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text }] },
    gemini: { model: 'gemini-helium', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] },
  }[provider]);
}

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Network disabled'); }));
  app = makeDiscussionFixture({ siteOrigin: site });
  // Keep quota assertions independent of the local wall clock crossing midnight.
  app.advance(43200000 - (app.now() % 86400000));
  feed = simulatedOffers(app);
  Object.assign(app.env, config);
  owner = account(103);
  reader = account(101);
  results = { openai: 'allow', anthropic: 'allow', gemini: 'allow' };
  checks = [];
  inputs = [];
  unexpected = [];
  onVote = undefined;
  // Simulate an authoritative read of the current source independently of the snapshot.
  app.transport.remote!.one = async (_, id) => {
    checks.push(id);
    const source = feed.originals.find(c => c.id === id);
    return source ? { ...source } : null;
  };
  app.transport.fetch = async (url, init = {}) => {
    const provider = (Object.keys(endpoints) as Provider[]).find(p => endpoints[p] === String(url));
    if (!provider || init.method !== 'POST' || init.redirect !== 'error') {
      unexpected.push(String(url));
      throw new Error('Unexpected provider request');
    }
    const payload = JSON.parse(String(init.body));
    const raw = provider === 'openai' ? payload.input[0].content[0].text :
      provider === 'anthropic' ? payload.messages[0].content[0].text : payload.input;
    inputs.push({ provider, data: JSON.parse(raw) });
    // Consume this hook once even when all three votes are requested concurrently.
    const hook = onVote;
    onVote = undefined;
    if (hook) await hook();
    return response(provider, results[provider]);
  };
  await alarm();
});
afterEach(() => {
  app.close();
  expect(unexpected).toEqual([]);
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

function offer(command = ai, text = 'Please enlarge the menu.', id = 101, title = 'Navigation') {
  const n = feed.originals.length + 1;
  const c: RemoteComment = {
    id: 'DC_' + n, url: 'https://github.com/example/demo/discussions/7#discussioncomment-' + n,
    body: '## ' + title + '\n\n' + text + '\n\n' + command, authorId: id, login: 'user-' + id,
    parent: null, bot: false, hidden: false,
  };
  feed.originals.push(c);
  return c;
}
const alarm = () => app.expire(app.now() + 60000);
function call(path: string, cookie = '', body?: object) {
  return app.fetch(new Request('https://api.example.org' + PREFIX + path, {
    headers: { origin: site, cookie, 'content-type': 'application/json' },
    method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
  }));
}
async function review() {
  const res = await call('review', owner);
  expect(res.status).toBe(200);
  return await res.json() as { automation: Status; notes: Item[] };
}
async function mode(next: Mode) {
  const { automation } = await review();
  expect(automation).toBeDefined();
  const res = await call('review-mode', owner, { mode: next, generation: automation.generation });
  expect(res.status).toBe(200);
  return (await review()).automation;
}
async function published(extra = '') {
  const res = await call('notes?paper=' + paper + extra);
  expect(res.status).toBe(200);
  return (await res.json() as { notes: Item[] }).notes;
}
const bridge = async () => (await call('bridge?paper=' + paper)).json();

describe('owner control at the HTTP and room boundaries', () => {
  it('requires a new owner choice for a saved panel that omitted the effort and token limit', async () => {
    await mode('shadow');
    const previous=JSON.stringify([103,10,config.DISCUSSION_OPENAI_MODEL,
      config.DISCUSSION_ANTHROPIC_MODEL,config.DISCUSSION_GEMINI_MODEL]);
    app.db.prepare('UPDATE discussion_panel_mode SET config=? WHERE slot=1').run(previous);
    expect((await review()).automation).toMatchObject({mode:'off',maximum:'shadow'});
    offer();
    await alarm();
    expect(inputs).toEqual([]);
    expect((await mode('shadow')).mode).toBe('shadow');
    await alarm();
    expect(inputs).toEqual([]);
  });
  it('disables shadow and leaves the queue manual if a model drifts', async () => {
    await mode('shadow');
    app.env.DISCUSSION_ANTHROPIC_MODEL='claude-sonnet-5-6';
    expect((await review()).automation).toMatchObject({mode:'off',maximum:'off'});
    offer();
    await alarm();
    expect(inputs).toEqual([]);
    expect((await review()).notes).toHaveLength(1);
    expect(await published()).toEqual([]);
  });
  it('cannot run the panel in the installed room, even with keys and a persisted shadow setting', async () => {
    await mode('shadow');
    // Replace the fixture subclass with the real class on the same DB. Only
    // GitHub's read-only source is simulated. No panel transport is supplied.
    const room = new DiscussionRoom({ storage: app.storage } as DurableObjectState, app.env);
    const clock = vi.spyOn(Date, 'now').mockImplementation(app.now);
    const github = vi.spyOn(room as unknown as { discussionRemote(): Remote }, 'discussionRemote')
      .mockReturnValue(app.transport.remote!);
    app.env.DISCUSSION!.get = (() => ({
      fetch: (url: string, init: RequestInit) => room.fetch(new Request(url, init)),
    })) as unknown as DurableObjectNamespace['get'];
    try {
      const { automation } = await review();
      expect(automation).toMatchObject({ maximum: 'off', mode: 'off', remaining: 0, limit: 0 });
      expect((await call('review-mode', owner, { mode: 'shadow', generation: automation.generation })).status).toBe(403);
      expect(await bridge()).not.toHaveProperty('automation');
      offer();
      await room.alarm();
      expect((await review()).notes).toHaveLength(1);
      expect(votes()).toEqual([]);
      expect(inputs).toEqual([]);
      expect(checks).toEqual([]);
      expect(await published()).toEqual([]);
    } finally {
      github.mockRestore();
      clock.mockRestore();
    }
  });

  it('starts off, restricts changes to the sole named owner and rejects stale or malformed requests', async () => {
    const { automation } = await review();
    expect(automation).toMatchObject({ mode: 'off', maximum: 'shadow', remaining: 10, limit: 10, owner: true });
    expect(Number.isSafeInteger(automation.generation)).toBe(true);
    const request = { mode: 'shadow', generation: automation.generation };
    expect((await call('review', reader)).status).toBe(403);
    expect((await call('review-mode', '', request)).status).toBe(401);
    expect((await call('review-mode', reader, request)).status).toBe(403);
    for (const body of [{ ...request, owner: true }, { ...request, mode: 'publish' }, { mode: 'shadow' },
      { ...request, generation: String(request.generation) }, { ...request, generation: 1.5 }]) {
      expect((await call('review-mode', owner, body)).status).toBe(400);
    }
    expect((await call('review-mode', owner, request)).status).toBe(200);
    expect((await call('review-mode', owner, request)).status).toBe(409);
    expect(await bridge()).toMatchObject({ automation: 'shadow' });
    const status = await mode('off');
    expect(status.mode).toBe('off');
    app.env.DISCUSSION_OWNER_ID = '999';
    expect((await call('review-mode', owner, { ...request, generation: status.generation })).status).toBe(403);
  });

  it.each(['assist', 'unanimous'])('rejects the unavailable %s mode, even when configured', async mode => {
    const status = (await review()).automation;
    expect((await call('review-mode', owner, { mode, generation: status.generation })).ok).toBe(false);
    Object.assign(app.env, { DISCUSSION_AI_MAX_MODE: mode });
    expect((await call('review-mode', owner, { mode, generation: status.generation })).ok).toBe(false);
    expect((await review()).automation.mode).toBe('off');
  });

  it.each(['DISCUSSION_GEMINI_API_KEY', 'DISCUSSION_OPENAI_MODEL', 'DISCUSSION_AI_DAILY_LIMIT', 'DISCUSSION_AI_MAX_MODE'])(
    'cannot start automation without %s', async name => {
      Object.assign(app.env, { [name]: '' });
      const { automation } = await review();
      expect(automation.mode).toBe('off');
      const res = await call('review-mode', owner, { mode: 'shadow', generation: automation.generation });
      expect(res.ok).toBe(false);
      offer();
      await alarm();
      expect(inputs).toEqual([]);
      expect(await published()).toEqual([]);
    },
  );
});

const votes = () => app.db.prepare('SELECT note,revision,result,openai,anthropic,gemini FROM discussion_panel_results').all();
const publish = (n: Item) => call('moderate', owner, { id: n.id, revision: n.revision, action: 'publish' });
const noResultsShown = (value: unknown) => {
  expect(JSON.stringify(value)).not.toMatch(/mock-|one\.fixed|three\.fixed|two\.fixed|openai|anthropic|gemini|unanimous|verdict|automated-review/i);
};

describe('shadow screening and separate human publication', () => {
  it.each(['typo', 'removed'])('repairs a %s footer on an unscreened draft as one new offer', async kind => {
    await mode('shadow');
    const source=offer(), original=source.body;
    await feed.poll();
    const [first]=(await review()).notes;
    source.body=original.replace(ai,kind==='typo'?share+'x AI':'');
    await alarm();
    expect((await review()).notes).toEqual([]);
    expect(inputs).toHaveLength(0);
    source.body=original;
    await alarm();
    const {notes}=await review();
    expect(notes).toHaveLength(1);
    const [fresh]=notes;
    expect(fresh.id).not.toBe(first.id);
    expect(fresh.revision).not.toBe(first.revision);
    expect(fresh).not.toHaveProperty('githubEdit');
    expect(fresh).not.toHaveProperty('githubReturned');
    expect(await (await call('mine?paper='+paper,reader)).json()).toMatchObject({notes:[{id:fresh.id,status:'pending'}]});
    expect(inputs).toHaveLength(3);
    expect((await publish(first)).ok).toBe(false);
    expect(await published()).toEqual([]);
    expect((await publish(fresh)).status).toBe(200);
  });

  it('never buys a second panel for a restored draft or reuses its earlier votes', async () => {
    await mode('shadow');
    const source=offer(), original=source.body;
    await alarm();
    expect(inputs).toHaveLength(3);
    const budget=()=>app.db.prepare('SELECT * FROM discussion_panel_budget').get();
    const spent=budget();
    for (const command of ['', share+'x AI', share]) {
      source.body=original.replace(ai,command);
      await alarm();
      source.body=original;
      await alarm();
    }
    const {notes,automation}=await review();
    expect(notes).toHaveLength(1);
    expect(notes[0]).not.toHaveProperty('githubEdit');
    expect(inputs).toHaveLength(3);
    expect(automation.remaining).toBe(9);
    expect(budget()).toEqual(spent);
    const result=await publish(notes[0]);
    expect(result.status).toBe(200);
    expect(await result.json()).not.toHaveProperty('comparison');
  });

  it('keeps an author’s explicit withdrawal of an unpublished note closed after a footer repair', async () => {
    await mode('shadow');
    const source=offer(), original=source.body;
    await feed.poll();
    const [item]=(await review()).notes;
    expect((await call('withdraw',reader,{id:item.id,revision:item.revision})).status).toBe(200);
    source.body=original.replace(ai,'');
    await alarm();
    source.body=original.replace('menu','navigation');
    await alarm();
    expect((await review()).notes).toEqual([]);
    expect(await published()).toEqual([]);
    expect(inputs).toHaveLength(0);
  });

  it('screens changed draft text once, even when an earlier version comes back in place', async () => {
    await mode('shadow');
    const source=offer(), original=source.body;
    await alarm();
    source.body=original.replace('menu','title');
    await alarm();
    source.body=original;
    await alarm();
    expect(inputs).toHaveLength(6);
    expect((await review()).automation.remaining).toBe(8);
  });

  it('keeps the original link on genuine returns and respects an explicit withdrawal', async () => {
    await mode('shadow');
    const source=offer(share), original=source.body;
    await alarm();
    const [first]=(await review()).notes;
    expect((await publish(first)).status).toBe(200);
    source.body=original.replace(share,'');
    await alarm();
    expect(await published()).toEqual([]);
    source.body=original.replace(share,ai);
    await alarm();
    const {notes}=await review();
    expect(notes).toMatchObject([{githubEdit:true,githubReturned:true}]);
    expect(await published()).toEqual([]);
    expect(inputs).toHaveLength(0);
    expect((await publish(notes[0])).status).toBe(200);
    expect(await published()).toMatchObject([{id:first.id}]);
    const mine=await (await call('mine?paper='+paper,reader)).json() as {notes:Item[]};
    expect((await call('withdraw',reader,{id:first.id,revision:mine.notes[0].revision})).status).toBe(200);
    source.body=original.replace(share,'');
    await alarm();
    source.body=original.replace(share,ai);
    await alarm();
    expect((await review()).notes).toEqual([]);
    expect(await published()).toEqual([]);
    expect(inputs).toHaveLength(0);
  });

  it('keeps even unanimous votes private, rechecks the source and spends only once', async () => {
    await mode('shadow');
    const source = offer(sharedAI);
    await alarm();
    await alarm();
    expect(inputs.map(c => c.provider).sort()).toEqual(['anthropic', 'gemini', 'openai']);
    for (const { data } of inputs) expect(data).toEqual({ title: 'Navigation', body: 'Please enlarge the menu.' });
    expect(checks).toContain(source.id);
    expect(await published()).toEqual([]);
    expect(await published('&surface=ORIGINS-001')).toEqual([]);
    const state = await review();
    expect(state.notes).toHaveLength(1);
    const [item] = state.notes;
    expect(state.automation.remaining).toBe(9);
    expect(votes()).toEqual([{ note: item.id, revision: item.revision, result: 'unanimous', openai: 'allow', anthropic: 'allow', gemini: 'allow' }]);
    // The decision table is created lazily on the first human action.
    if (app.db.prepare("SELECT 1 FROM sqlite_schema WHERE name='discussion_decisions'").get()) {
      expect(app.db.prepare('SELECT * FROM discussion_decisions').all()).toHaveLength(0);
    }
    noResultsShown([state, await bridge(), await (await call('mine?paper=' + paper, reader)).json()]);
    const decision=await publish(item);
    expect(decision.status).toBe(200);
    expect(await decision.json()).toMatchObject({comparison:{openai:'allow',anthropic:'allow',gemini:'allow'}});
    noResultsShown(await review());
    noResultsShown(await (await publish(item)).json());
    const entries = await published();
    expect(entries).toMatchObject([{ verified: false, placement: 'both', title: 'Navigation' }]);
    expect(entries[0]).not.toHaveProperty('autoReviewed');
    expect(await published('&surface=ORIGINS-001')).toEqual(entries);
    expect(app.db.prepare('SELECT moderator, action FROM discussion_decisions').all()).toEqual([{ moderator: 103, action: 'publish' }]);
    noResultsShown(entries);
  });

  it('shows a private comparison on decline once and excludes it from the author and all later reads', async () => {
    await mode('shadow');
    results.gemini='hold';
    offer();
    await alarm();
    const [note]=(await review()).notes;
    const request={id:note.id,revision:note.revision,action:'decline',reason:'Please supply a source.'};
    const decide=async(cookie:string)=>(await call('moderate',cookie,request)).json();
    noResultsShown(await decide(reader));
    expect(await decide(owner)).toMatchObject({comparison:{openai:'allow',anthropic:'allow',gemini:'hold'}});
    noResultsShown([await decide(owner),await review(),await (await call('mine?paper='+paper,reader)).json()]);
    expect(await published()).toEqual([]);
  });

  it('sends no byline for a comment without a heading', async () => {
    await mode('shadow');
    const c = offer();
    c.body = 'Please revisit the table layout.\n\n' + ai;
    await alarm();
    expect(inputs).toHaveLength(3);
    expect(JSON.stringify(inputs)).not.toContain(c.login);
    expect(await published()).toEqual([]);
  });

  it('lets the owner decide independently even when a provider would hold the note', async () => {
    await mode('shadow');
    results.openai = 'hold';
    offer();
    await alarm();
    expect(votes()).toMatchObject([{ result: 'hold' }]);
    const state = await review();
    noResultsShown(state);
    expect((await publish(state.notes[0])).status).toBe(200);
    expect(await published()).toMatchObject([{ verified: false }]);
    expect(app.db.prepare('SELECT moderator FROM discussion_decisions').all()).toEqual([{ moderator: 103 }]);
  });

  it('excludes same-millisecond backlog, ordinary sharing, legacy drafts, personal addresses, and moderator authors', async () => {
    offer(ai, 'Prior submission.');
    await alarm();
    expect((await review()).notes).toHaveLength(1);
    await mode('shadow');
    const proposal = {
      title: 'Sorting', summary: 'Private suggestion.', steps: 'Open menu', test: 'Check order',
      links: ['https://example.org/demo'], expectedLogin: 'user-101', key: crypto.randomUUID(), showOrcid: false, consent: true,
    };
    expect((await call('propose', reader, proposal)).status).toBe(404);
    // A draft left over from staging must never enter the comparison panel.
    const actor = { id:101, login:'user-101', moderator:false, remembered:false };
    const legacy = app.storage.transactionSync(()=>proposals(app.sql,actor,'propose',proposal,app.now()));
    expect(legacy.status).toBe(200);
    offer(share, 'Manual review.');
    offer(ai, 'Write to sample@example.org.');
    offer(ai, 'Readable text.', 120, 'Write to sample@example.org');
    offer(ai, 'Moderator text.', 103);
    const malformed = offer(ai, 'No paragraph.');
    malformed.body = malformed.body.replace('\n\n' + ai, '\n' + ai);
    offer(share + ' AI ORIGINS-001', 'Wrong argument order.');
    for (let i = 0; i < 7; i++) await alarm();
    expect(inputs).toHaveLength(0);
    expect(await published()).toEqual([]);
    expect((await review()).notes.map(n => n.body)).toEqual(expect.arrayContaining(['Manual review.', 'Prior submission.']));
  });

  it('selects at most one new submission per target per alarm and enforces the daily ceiling', async () => {
    Object.assign(app.env, { DISCUSSION_AI_DAILY_LIMIT: '2' });
    await mode('shadow');
    for (const text of ['First.', 'Second.', 'Third.']) offer(ai, text);
    await alarm();
    expect(inputs).toHaveLength(3);
    expect(await published()).toHaveLength(0);
    await alarm();
    await alarm();
    expect(inputs).toHaveLength(6);
    expect(await published()).toHaveLength(0);
    expect(votes().filter(row => row.result === 'unanimous')).toHaveLength(2);
    expect((await review()).automation.remaining).toBe(0);
    expect((await review()).notes).toHaveLength(3);
    // A full daily allowance leaves the final note in the queue, with no vote.
    expect(votes()).toHaveLength(2);
    app.advance(86400000);
    owner = account(103);
    await alarm();
    expect(inputs).toHaveLength(9);
    expect((await review()).automation.remaining).toBe(1);
    expect((await review()).notes).toHaveLength(3);
    expect(await published()).toEqual([]);
  });

  it('holds the next offer for a person when one simulated provider reaches its cap', async () => {
    await mode('shadow');
    offer();
    await alarm();
    const used = () => app.db.prepare('SELECT openai_used, anthropic_used, gemini_used FROM discussion_panel_budget').get();
    expect(used()).toEqual({openai_used:1000, anthropic_used:2000, gemini_used:3000});
    app.db.exec('UPDATE discussion_panel_budget SET gemini_used=gemini_cap');
    const prior=used();
    offer(ai, 'A second offer.');
    await alarm();
    expect(used()).toEqual(prior);
    expect(inputs).toHaveLength(3);
    expect((await review()).notes).toHaveLength(2);
    expect((await review()).automation.remaining).toBe(9);
    expect(await published()).toEqual([]);
  });

  it('keeps edits awaiting a person, preserving the original published copy', async () => {
    await mode('shadow');
    const source = offer();
    await alarm();
    expect((await publish((await review()).notes[0])).status).toBe(200);
    expect(await published()).toHaveLength(1);
    source.body = source.body.replace('enlarge', 'rearrange');
    await alarm();
    await alarm();
    expect(inputs).toHaveLength(3);
    expect((await review()).notes).toMatchObject([{ body: 'Please rearrange the menu.', githubEdit: true }]);
    expect(await published()).toMatchObject([{ body: 'Please enlarge the menu.' }]);
  });
});

describe('fail closed when a vote or consent is uncertain', () => {
  it.each(['hold', 'failed', 'missing'] as const)('holds a %s vote without retries or accidental publication', async result => {
    results.anthropic = result;
    await mode('shadow');
    offer();
    await alarm();
    results.anthropic = 'allow';
    await alarm();
    expect(inputs).toHaveLength(3);
    expect(await published()).toEqual([]);
    expect((await review()).notes).toHaveLength(1);
    expect((await review()).automation.remaining).toBe(9);
    expect(votes()).toMatchObject([{ result: result === 'hold' ? 'hold' : 'error', anthropic: result === 'hold' ? 'hold' : 'error' }]);
    noResultsShown(await review());
  });

  it.each(['text', 'permission', 'hidden', 'author', 'destination'])('rechecks changed source %s before publishing', async change => {
    await mode('shadow');
    const c = offer();
    const initial = { ...c };
    onVote = () => {
      if (change === 'text') c.body = c.body.replace('enlarge', 'rearrange');
      if (change === 'permission') c.body = c.body.replace(ai, share);
      if (change === 'hidden') c.hidden = true;
      if (change === 'author') c.authorId = 199;
      if (change === 'destination') c.body = c.body.replace(ai, sharedAI);
    };
    await alarm();
    expect(onVote).toBeUndefined();
    expect(await published()).toEqual([]);
    expect((await review()).notes).toHaveLength(1);
    expect(votes().filter(v => v.result === 'unanimous')).toEqual([]);
    Object.assign(c, initial);
    await alarm();
    expect(inputs).toHaveLength(3);
    expect(await published()).toEqual([]);
  });

  it('never dispatches from pending work after a failed snapshot', async () => {
    await mode('shadow');
    offer();
    await feed.poll();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      app.transport.remote!.snapshot = async () => { throw new Error('Simulated failed snapshot'); };
      await alarm();
    } finally {
      warn.mockRestore();
    }
    expect(inputs).toEqual([]);
    expect((await review()).notes).toHaveLength(1);
    expect(await published()).toEqual([]);
  });

  it('does not send text when the source has already revoked its permission at the preflight check', async () => {
    await mode('shadow');
    const c = offer();
    app.transport.remote!.one = async () => ({ ...c, body: c.body.replace(ai, share) });
    await alarm();
    expect(inputs).toEqual([]);
    expect(await published()).toEqual([]);
    expect(votes().filter(v => v.result === 'unanimous')).toEqual([]);
  });

  it('cannot overwrite a human decision taken while a vote is in progress', async () => {
    await mode('shadow');
    offer();
    let manualStatus: number | undefined;
    onVote = async () => {
      const [item] = (await review()).notes;
      manualStatus = (await publish(item)).status;
    };
    await alarm();
    expect(manualStatus).toBe(200);
    expect(await published()).toMatchObject([{ verified: false }]);
    expect((await published())[0]).not.toHaveProperty('autoReviewed');
    expect(app.db.prepare('SELECT moderator FROM discussion_decisions').all()).toEqual([{ moderator: 103 }]);
    expect((await review()).notes).toEqual([]);
  });

  it('respects a mode change while votes are pending even if the owner re-enables the same mode', async () => {
    const start = await mode('shadow');
    offer();
    const transitions: number[] = [];
    onVote = async () => {
      for (const next of ['off', 'shadow']) {
        const status = (await review()).automation;
        transitions.push((await call('review-mode', owner, { mode: next, generation: status.generation })).status);
      }
    };
    await alarm();
    await alarm();
    expect(transitions).toEqual([200, 200]);
    expect(votes().filter(v => v.result === 'unanimous')).toEqual([]);
    expect((await review()).automation.generation).toBeGreaterThan(start.generation);
    expect(inputs).toHaveLength(3);
    expect(await published()).toEqual([]);
    expect((await review()).notes).toHaveLength(1);
  });
});
