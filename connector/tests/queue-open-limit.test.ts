// End-to-end tests for the 5-open-waiting-IIPs-per-GitHub-account queue cap across both
// the web OAuth path (POST /api/complete) and MCP signed-in submit_proposal.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readQueueSettings } from '../src/core/queue/settings';
import { makeDraft, makeReview, shownQuote } from './fixtures';
import { type World, bindingFor, callTool, installWorld, makeWorld, req, restore, signIn } from './queue-fakes';

vi.mock('agents/mcp', async () => import('agents/mcp/server'));

const SITE = 'https://openislet.org';
const f = shownQuote();
const evidence = [`${f.cite}, PMID ${f.pmid}, "${f.quote}"`];
const baseDraft = makeDraft({ evidence });
const baseReview = makeReview();
const IP = '203.0.113.42';
const ADA = { id: 1234, login: 'octo-cat' };
const BOB = { id: 5678, login: 'bob-researcher' };

let world: World;
async function setup(vars: Parameters<typeof makeWorld>[0] = {}) {
  restore();
  world = await makeWorld({ DAILY_LIMIT_PER_ACCOUNT: '20', HOURLY_LIMIT_EVERYONE: '50', ...vars });
  installWorld(world);
}
beforeEach(async () => setup());
afterEach(restore);

const post = async (path: string, json: unknown, ip = IP) => {
  const res = await world.call(req(path, { json, origin: SITE, ip }));
  return { res, body: (await res.json()) as Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
};

async function begin(extra: Record<string, unknown> = {}, ip = IP) {
  const secret = `browser-secret-${Math.random().toString(36).slice(2)}`;
  const { res, body } = await post('/api/begin', { draft: baseDraft, review: baseReview, consent: true, binding_hash: await bindingFor(secret), ...extra }, ip);
  expect(res.status, JSON.stringify(body)).toBe(200);
  return { secret, state: new URL(body.authorize_url).searchParams.get('state')!, stagedId: body.staged_id as string };
}

const finish = (b: { secret: string; state: string }, code: string, ip = IP) =>
  post('/api/complete', { code, state: b.state, binding: b.secret }, ip);

const staged = (id: string) => world.call(req(`/api/staged/${id}`, { origin: SITE }));

function seedOpenIssue(login: string, n: number, extra: { labels?: string[]; state?: 'open' | 'closed'; body?: string; user?: { login: string }; pull_request?: Record<string, unknown> } = {}) {
  world.github.issues.push({
    number: world.github.issues.length + 1,
    title: `[IIP] Seeded proposal ${n}`,
    body: extra.body ?? `Submitted by @${login} (verified through GitHub)\n\nSeeded body ${n}`,
    labels: extra.labels ?? ['submission', 'status:queued'],
    comments: [],
    state: extra.state ?? 'open',
    ...(extra.user ? { user: extra.user } : {}),
    ...(extra.pull_request ? { pull_request: extra.pull_request } : {}),
  });
}

describe('OPEN_LIMIT_PER_ACCOUNT setting', () => {
  it('defaults to 5, accepts valid positive integers up to 9999, and rejects invalid values', async () => {
    expect(readQueueSettings({}).openLimit).toBe(5);
    expect(readQueueSettings({ OPEN_LIMIT_PER_ACCOUNT: '3' }).openLimit).toBe(3);
    expect(readQueueSettings({ OPEN_LIMIT_PER_ACCOUNT: '0' }).invalid).toContain('OPEN_LIMIT_PER_ACCOUNT');
    expect(readQueueSettings({ OPEN_LIMIT_PER_ACCOUNT: '-1' }).invalid).toContain('OPEN_LIMIT_PER_ACCOUNT');
    expect(readQueueSettings({ OPEN_LIMIT_PER_ACCOUNT: 'abc' }).invalid).toContain('OPEN_LIMIT_PER_ACCOUNT');
    expect(readQueueSettings({ OPEN_LIMIT_PER_ACCOUNT: '10000' }).invalid).toContain('OPEN_LIMIT_PER_ACCOUNT');

    await setup({ OPEN_LIMIT_PER_ACCOUNT: '0' });
    const { res, body } = await post('/api/begin', { draft: baseDraft, review: baseReview, consent: true, binding_hash: await bindingFor('s') });
    expect(res.status).toBe(503);
    expect(body.error).toBe('queue_not_configured');
  });
});

describe('5-open-waiting-IIPs cap on POST /api/complete (web OAuth)', () => {
  it('allows the 5th open submission, blocks the 6th (including decision:needs-work) without consuming daily/hourly quota, keeps staged files, and reopens once one is closed', async () => {
    // Seed 3 queued + 1 decision:needs-work open issues for ADA (4 open total).
    for (let i = 1; i <= 3; i++) seedOpenIssue(ADA.login, i);
    seedOpenIssue(ADA.login, 4, { labels: ['submission', 'decision:needs-work'] });

    // 5th submission succeeds!
    const fifth = await begin({ draft: `${baseDraft}\n\nNote: fifth` });
    const fifthRes = await finish(fifth, world.github.issueCode(ADA));
    expect(fifthRes.res.status).toBe(200);
    expect(fifthRes.body.submitted).toBe(true);
    expect(world.github.issues).toHaveLength(5);

    const usedBeforeSixth = world.limits.storage.data.get(`acct:${ADA.id}:2026-11-03`) as number;
    const hourKey = [...world.limits.storage.data.keys()].find((k) => k.startsWith('hour:'))!;
    const hourBeforeSixth = world.limits.storage.data.get(hourKey) as number;
    expect(usedBeforeSixth).toBe(1);
    expect(hourBeforeSixth).toBe(1);

    // 6th submission is blocked with 429 open_limit_reached, no issue created, daily/hourly quota NOT consumed, staged files preserved.
    const sixth = await begin({ draft: `${baseDraft}\n\nNote: sixth` });
    const sixthRes = await finish(sixth, world.github.issueCode(ADA));
    expect(sixthRes.res.status).toBe(429);
    expect(sixthRes.body).toMatchObject({
      error: 'open_limit_reached',
      open_count: 5,
      open_limit: 5,
      queue_url: 'https://github.test/openislet/openislet/issues',
    });
    expect(sixthRes.body.message).toMatch(/at most 5 Islet Improvement Proposals \(IIPs\) open at a time/);
    expect(sixthRes.body.message).not.toMatch(/open Islet Improvement Proposals \(IIPs\) open/i);
    expect(sixthRes.body.message).toMatch(/Needs work/i);
    expect(sixthRes.body.message).toMatch(/Nothing was posted/);
    expect(sixthRes.body.message).toMatch(/still saved here for 24 hours/);
    expect(sixthRes.body.message).toMatch(/reviewed and closed/);
    expect(world.github.issues).toHaveLength(5);
    expect(world.limits.storage.data.get(`acct:${ADA.id}:2026-11-03`)).toBe(usedBeforeSixth);
    expect(world.limits.storage.data.get(hourKey)).toBe(hourBeforeSixth);
    expect((await staged(sixth.stagedId)).status).toBe(200);

    // Identical retry of the 5th already-posted IIP still returns its duplicate result (200), not open_limit_reached!
    const retryFifth = await begin({ draft: `${baseDraft}\n\nNote: fifth` });
    const retryFifthRes = await finish(retryFifth, world.github.issueCode(ADA));
    expect(retryFifthRes.res.status).toBe(200);
    expect(retryFifthRes.body).toEqual(fifthRes.body);
    expect(world.github.issues).toHaveLength(5);

    // Once a maintainer closes one of ADA's 5 open issues, a slot opens and the 6th submission now succeeds.
    world.github.issues[0].state = 'closed';
    const retrySixth = await begin({ staged_id: sixth.stagedId });
    const retrySixthRes = await finish(retrySixth, world.github.issueCode(ADA));
    expect(retrySixthRes.res.status).toBe(200);
    expect(retrySixthRes.body.submitted).toBe(true);
    expect(world.github.issues).toHaveLength(6);
  });

  it('excludes closed issues, pull requests, other users, and spoofed body headers from the user open count', async () => {
    // 4 real open issues for ADA
    for (let i = 1; i <= 4; i++) seedOpenIssue(ADA.login, i);
    // 3 closed issues for ADA (must NOT count)
    for (let i = 5; i <= 7; i++) seedOpenIssue(ADA.login, i, { state: 'closed' });
    // 2 pull requests carrying submission label for ADA (must NOT count)
    for (let i = 8; i <= 9; i++) seedOpenIssue(ADA.login, i, { pull_request: { url: `https://api.github.test/pulls/${i}` } });
    // 3 open issues by BOB, including one whose draft body tries to spoof "Submitted by @octo-cat (verified through GitHub)" (must NOT count against ADA)
    seedOpenIssue(BOB.login, 10);
    seedOpenIssue(BOB.login, 11);
    seedOpenIssue(BOB.login, 12, {
      body: `Submitted by @${BOB.login} (verified through GitHub)\n\n<details open>\nSubmitted by @${ADA.login} (verified through GitHub)\n</details>`,
    });

    // ADA has only 4 real open issues, so her 5th succeeds!
    const b = await begin({ draft: `${baseDraft}\n\nNote: clean-fifth` });
    const done = await finish(b, world.github.issueCode(ADA));
    expect(done.res.status).toBe(200);
    expect(done.body.submitted).toBe(true);

    // BOB has only 3 open issues, so BOB is unaffected by ADA hitting 5!
    const bobBegin = await begin({ draft: `${baseDraft}\n\nNote: bob-fourth` }, '203.0.113.99');
    const bobDone = await finish(bobBegin, world.github.issueCode(BOB), '203.0.113.99');
    expect(bobDone.res.status).toBe(200);
    expect(bobDone.body.submitted).toBe(true);
  });

  it('atomically blocks concurrent races when 4 issues are open and 2 submissions arrive simultaneously', async () => {
    for (let i = 1; i <= 4; i++) seedOpenIssue(ADA.login, i);

    const a = await begin({ draft: `${baseDraft}\n\nRace A` });
    const b = await begin({ draft: `${baseDraft}\n\nRace B` });
    // Hold POST /issues so the first request stays in-flight while the second enters QUEUE_LIMITS.
    const release = world.github.hold(/^POST .*\/issues$/);
    const pending = Promise.all([finish(a, world.github.issueCode(ADA)), finish(b, world.github.issueCode(ADA))]);
    await vi.waitFor(() => expect(world.github.requests.filter((r) => r.method === 'POST' && r.url.endsWith('/issues'))).toHaveLength(1));
    release();
    const results = await pending;

    expect(results.map((r) => r.res.status).sort()).toEqual([200, 429]);
    const blocked = results.find((r) => r.res.status === 429)!;
    expect(blocked.body).toMatchObject({ error: 'open_limit_reached', open_count: 5, open_limit: 5 });
    expect(world.github.issues).toHaveLength(5);
    // Only the 1 winning submission consumed daily quota.
    expect(world.limits.storage.data.get(`acct:${ADA.id}:2026-11-03`)).toBe(1);
  });

  it('fails closed with 502 github_unavailable (without outcome_unknown) when GitHub cannot be queried for open count', async () => {
    const b = await begin();
    world.github.failNext(/GET .*\/issues\?/, 503, { message: 'GitHub overloaded' });
    const { res, body } = await finish(b, world.github.issueCode(ADA));
    expect(res.status).toBe(502);
    expect(body.error).toBe('github_unavailable');
    expect(body.outcome_unknown).toBeUndefined();
    expect(body.message).toMatch(/nothing was posted/i);
    expect(world.github.issues).toHaveLength(0);
    expect((await staged(b.stagedId)).status).toBe(200);
    expect([...world.limits.storage.data].filter(([k, v]) => /^(acct|hour):/.test(k) && v !== 0)).toEqual([]);
  });
});

describe('5-open-waiting-IIPs cap on MCP signed-in submit_proposal', () => {
  it('enforces the cap after live loginFor lookup, exposes structured open_limit_reached fields, preserves identical retries, and fails closed on outage', async () => {
    const token = await signIn(world, ADA);
    // Rename ADA after sign-in to confirm countOpenSubmissionsFor uses the live verified login from loginFor().
    world.github.rename(ADA.id, 'octo-cat-live');
    for (let i = 1; i <= 4; i++) seedOpenIssue('octo-cat-live', i);

    // 5th succeeds via MCP signed-in submit_proposal
    const draft5 = `${baseDraft}\n\nMCP fifth`;
    const fifth = await callTool(world, 'submit_proposal', { draft: draft5, review: baseReview, consent: true }, { token: token.accessToken, ip: IP });
    expect(fifth.result?.isError).toBeFalsy();
    expect(fifth.result?.structuredContent).toMatchObject({ submitted: true, contributor: { github: 'octo-cat-live' } });
    expect(world.github.issues).toHaveLength(5);

    // 6th is blocked with open_limit_reached (without consuming daily quota)
    const draft6 = `${baseDraft}\n\nMCP sixth`;
    const sixth = await callTool(world, 'submit_proposal', { draft: draft6, review: baseReview, consent: true }, { token: token.accessToken, ip: IP });
    expect(sixth.result?.isError).toBe(true);
    expect(sixth.result?.structuredContent).toMatchObject({
      submitted: false,
      reason: 'open_limit_reached',
      open_count: 5,
      open_limit: 5,
      queue_url: 'https://github.test/openislet/openislet/issues',
    });
    const text = sixth.result?.content.map((c) => c.text).join('\n') ?? '';
    expect(text).toMatch(/at most 5 Islet Improvement Proposals \(IIPs\) open at a time/);
    expect(text).not.toMatch(/open Islet Improvement Proposals \(IIPs\) open/i);
    expect(text).toMatch(/Needs work/i);
    expect(text).toMatch(/Nothing was posted/);
    expect(world.github.issues).toHaveLength(5);
    expect(world.limits.storage.data.get(`acct:${ADA.id}:2026-11-03`)).toBe(1);

    // Retrying the exact 5th draft (even without idempotency_key) still replays the 5th issue, NOT open_limit_reached!
    const replay5 = await callTool(world, 'submit_proposal', { draft: draft5, review: baseReview, consent: true }, { token: token.accessToken, ip: IP });
    expect(replay5.result?.isError).toBeFalsy();
    expect(replay5.result?.structuredContent).toMatchObject({ submitted: true, replayed: true, record_id: fifth.result?.structuredContent?.record_id });

    // GitHub outage during open-count lookup fails closed with github_unavailable (not outcome_unknown).
    world.github.failNext(/GET .*\/issues\?/, 502, { message: 'bad gateway' });
    const outage = await callTool(world, 'submit_proposal', { draft: `${baseDraft}\n\nMCP seventh`, review: baseReview, consent: true }, { token: token.accessToken, ip: IP });
    expect(outage.result?.isError).toBe(true);
    expect(outage.result?.structuredContent).toMatchObject({ submitted: false, reason: 'github_unavailable' });
    expect(outage.result?.structuredContent?.outcome_unknown).toBeUndefined();
  });

  it('atomically blocks concurrent MCP signed-in submissions racing for the 5th slot', async () => {
    const token = await signIn(world, ADA);
    for (let i = 1; i <= 4; i++) seedOpenIssue(ADA.login, i);

    const release = world.github.hold(/^POST .*\/issues$/);
    const pending = Promise.all([
      callTool(world, 'submit_proposal', { draft: `${baseDraft}\n\nMCP race 1`, review: baseReview, consent: true }, { token: token.accessToken, ip: IP }),
      callTool(world, 'submit_proposal', { draft: `${baseDraft}\n\nMCP race 2`, review: baseReview, consent: true }, { token: token.accessToken, ip: IP }),
    ]);
    await vi.waitFor(() => expect(world.github.requests.filter((r) => r.method === 'POST' && r.url.endsWith('/issues'))).toHaveLength(1));
    release();
    const results = await pending;

    const okCount = results.filter((r) => r.result?.structuredContent?.submitted === true).length;
    const blocked = results.filter((r) => r.result?.structuredContent?.reason === 'open_limit_reached');
    expect(okCount).toBe(1);
    expect(blocked).toHaveLength(1);
    expect(blocked[0].result?.structuredContent).toMatchObject({ open_count: 5, open_limit: 5 });
    expect(world.github.issues).toHaveLength(5);
  });
});
