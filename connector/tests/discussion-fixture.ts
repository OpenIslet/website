// Local-only integration fixture. The real HTTP adapter, SQLite object and
// identity clients run unchanged. Only provider HTTP responses and the clock
// are substituted. Nothing in the Worker imports this file.
import { DatabaseSync } from 'node:sqlite';
import { type DiscussionEnv, handleDiscussion } from '../src/discussion/http';
import { DiscussionRoom } from '../src/discussion/room';
import type { Remote } from '../src/discussion/github-types';

export const exampleOrcid = '0000-0000-0000-0001';

export function makeDiscussionFixture({ siteOrigin = 'https://openislet.org' } = {}) {
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(query: string, ...args: (string | number | null)[]) {
      const rows = db.prepare(query).all(...args);
      return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() };
    },
  } as unknown as SqlStorage;

  let alarmAt: number | null = null;
  let now = Date.now();
  const state = {
    waitUntil() {},
    storage: {
      sql, getAlarm: async () => alarmAt,
      setAlarm: async (ts: number) => { alarmAt = ts; },
      transactionSync<T>(fn: () => T): T {
        db.exec('BEGIN');
        try {
          const result = fn();
          db.exec('COMMIT');
          return result;
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      },
    },
  } as unknown as DurableObjectState;
  const env: DiscussionEnv = {
    DISCUSSION_OPEN: 'true', DISCUSSION_MODERATORS: '103', SITE_ORIGIN: siteOrigin, ALLOWED_ORIGINS: siteOrigin,
    GITHUB_CLIENT_ID: 'test-client', GITHUB_CLIENT_SECRET: 'test-only', STATE_SIGNING_KEY: 'x'.repeat(48),
    ORCID_CLIENT_ID: 'APP-AAAAAAAAAAAAAAAA', ORCID_CLIENT_SECRET: '00000000-0000-0000-0000-000000000000',
  };
  const accounts = new Map([
    ['researcher', { id: 101, login: 'test-reader' }],
    ['visitor', { id: 102, login: 'test-visitor' }],
    ['moderator', { id: 103, login: 'test-editor' }],
  ]);
  const calls: { url: string; init: RequestInit }[] = [];
  const provider: typeof fetch = async (input, init = {}) => {
    const url = String(input);
    if (url === 'https://github.com/login/oauth/access_token') {
      const { code } = JSON.parse(String(init.body));
      return accounts.has(code) ? Response.json({ access_token: 'fake-' + code }) : Response.json({ error: 'bad_verification_code' });
    }
    if (url === 'https://api.github.com/user') {
      const code = new Headers(init.headers).get('authorization')?.split('Bearer fake-')[1];
      return Response.json(accounts.get(code ?? '') ?? {});
    }
    if (url === 'https://orcid.org/oauth/token') {
      return new URLSearchParams(String(init.body)).get('code') === 'orcid'
        ? Response.json({ access_token: 'fake-orcid', scope: '/authenticate', orcid: exampleOrcid, name: 'Ignored' })
        : Response.json({ error: 'invalid_grant' }, { status: 400 });
    }
    if (url === 'https://api.github.com/applications/test-client/token' || url === 'https://orcid.org/oauth/revoke') {
      return new Response(null, { status: 204 });
    }
    throw new Error('Unexpected provider request');
  };
  const transport: { fetch: typeof fetch; remote?: Remote } = { fetch: provider };
  class LocalRoom extends DiscussionRoom {
    // Fictional amounts for testing, never provider prices or account balances.
    protected simulatedPanel = {
      transport: ((input,init) => transport.fetch(input,init)) as typeof fetch,
      allowance: {openai:100_000_000, anthropic:100_000_000, gemini:100_000_000},
      upper: {openai:1_000, anthropic:2_000, gemini:3_000},
    };
    protected now() { return now; }
    protected discussionRemote() { return transport.remote ?? super.discussionRemote(); }
    protected providerFetch: typeof fetch = async (input, init = {}) => {
      calls.push({ url: String(input), init });
      return transport.fetch(input, init);
    };
  }
  const room = new LocalRoom(state, env);
  env.DISCUSSION = {
    idFromName(name: string) { return name; },
    get(name: string) {
      if (name !== 'research') throw new Error('Unexpected object');
      return { fetch: (url: string, init: RequestInit) => room.fetch(new Request(url, init)) };
    },
  } as unknown as DurableObjectNamespace;
  return {
    db, sql, storage:state.storage, env, accounts, calls, transport, provider,
    now: () => now, advance(ms: number) { now += ms; }, alarmAt: () => alarmAt,
    async expire(ts: number) { now = ts; await room.alarm(); },
    fetch: (request: Request) => handleDiscussion(request, env),
    close: () => db.close(),
  };
}
