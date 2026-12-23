// Synthetic notes, in-memory SQLite and a simulated discussion only.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeDiscussionFixture } from './discussion-fixture';
import { expireNotes, notes } from '../src/discussion/notes';
import { discussionURL } from '../src/discussion/github-store';
import { syncPaper } from '../src/discussion/github-sync';
import type { Remote, RemoteComment, Target } from '../src/discussion/github-types';
import type { Actor } from '../src/discussion/types';

const paper = 'OI-RES-003';
const origins = { surface: 'ORIGINS-001' };
const target: Target = {
  paper, owner: 'example', repo: 'sample', repositoryId: 11,
  discussionId: 'D_test', number: 7, botLogin: 'example-app[bot]',
};
const actor = (id: number, moderator = false): Actor => ({ id, login: 'reader-' + id, moderator, remembered: false });
const reader = actor(101), responder = actor(102), editor = actor(103, true);
type Entry = { id: string; revision?: string; placement?: string; replies: Entry[]; body: string };
type Fields = Record<string, unknown>;
let f: ReturnType<typeof makeDiscussionFixture>;
beforeEach(() => { f = makeDiscussionFixture(); });
afterEach(() => f.close());

const call = (user: Actor | null, route: string, fields: Fields) => f.storage.transactionSync(
  () => notes(f.sql, user, route, fields, f.now(), { targets: [target] }));
const read = (route: string, fields: Fields = {}) => call(null, route, { paper, ...fields });
const queue = () => call(editor, 'review', {}).body.notes as Entry[];
const post = (fields: Fields = {}, user = reader) => call(user, 'submit', {
  paper, title: 'Example', kind: 'context', body: 'Example text', links: [], consent: true,
  key: crypto.randomUUID(), showOrcid: false, expectedLogin: user.login, ...fields,
});
function send(fields: Fields = {}, user = reader) {
  const result = post(fields, user);
  expect(result.status).toBe(200);
  return result.body.note as Entry;
}
function publish(n: Entry) {
  const result = call(editor, 'moderate', { id: n.id, action: 'publish', ...('revision' in n ? { revision: n.revision } : {}) });
  expect(result.status).toBe(200);
}
const list = (fields: Fields = {}) => (read('notes', fields).body.notes as Entry[]).map(n => n.id);
const mine = (fields: Fields = {}) =>
  (call(reader, 'mine', { paper, ...fields }).body.notes as Entry[]).map(n => n.id);
const get = (id: string, extra: Fields = {}) => read('thread', { id, ...extra }).body.note as Entry;

describe('one reviewed discussion with two destinations', () => {
  it('keeps pending notes private, reviews once, and projects only the selected notes and responses', () => {
    const local = send(), both = send({ placement: 'both' }), candidate = send({ placement: 'origins' });
    expect(local).not.toHaveProperty('placement');
    expect(both.placement).toBe('both');
    expect(candidate.placement).toBe('origins');
    expect(queue().map(n => n.placement)).toEqual(expect.arrayContaining(['both', 'origins', undefined]));
    expect(queue()).toHaveLength(3);
    expect(mine().sort()).toEqual([local.id, both.id].sort());
    expect(mine(origins).sort()).toEqual([candidate.id, both.id].sort());
    expect(list()).toEqual([]);
    expect(list(origins)).toEqual([]);
    expect(read('counts', origins).body).toEqual({ threads: 0, responses: 0 });
    expect(read('thread', { ...origins, id: both.id }).status).toBe(404);
    [local, both, candidate].forEach(publish);
    expect(list().sort()).toEqual([both.id, local.id].sort());
    expect(list(origins).sort()).toEqual([both.id, candidate.id].sort());
    expect(read('thread', { ...origins, id: local.id }).status).toBe(404);
    expect(read('thread', { id: candidate.id }).status).toBe(404);
    const reply = send({ parent: both.id }, responder);
    const other = send({ parent: candidate.id }, responder);
    expect(reply.placement).toBe('both');
    expect(other.placement).toBe('origins');
    expect(read('counts', origins).body).toEqual({ threads: 2, responses: 0 });
    expect(get(both.id).replies).toEqual([]);
    publish(reply);
    publish(other);
    expect(get(reply.id, origins)).toEqual(get(both.id));
    expect(get(both.id).replies).toMatchObject([{ id: reply.id, placement: 'both' }]);
    expect(read('thread', { id: other.id }).status).toBe(404);
    expect(get(other.id, origins).replies).toMatchObject([{ id: other.id, placement: 'origins' }]);
    expect(read('counts').body).toEqual({ threads: 2, responses: 1 });
    expect(read('counts', origins).body).toEqual({ threads: 2, responses: 2 });
    expect(call(editor, 'moderate', { id: both.id, action: 'remove', reason: 'Test' }).status).toBe(200);
    expect(read('counts', origins).body).toEqual({ threads: 1, responses: 1 });
    expect(read('counts').body).toEqual({ threads: 1, responses: 0 });
  });

  it('rejects unsupported surfaces, consent changes on retry and placement overrides on replies or decisions', () => {
    const key = crypto.randomUUID(), n = send({ key, placement: 'both' });
    expect(send({ key, placement: 'both' }).id).toBe(n.id);
    expect(post({ key }).status).toBe(409);
    expect(post({ key, placement: 'origins' }).status).toBe(409);
    for (const placement of [null, 1, false, 'paper', '', 'ORIGINS-001', ['both']]) {
      expect(post({ placement }).status).toBe(400);
    }
    expect(post({ paper: 'OI-RES-002', placement: 'both' }).status).toBe(400);
    expect(post({ ...origins, placement: 'both' }).status).toBe(400);
    expect(read('notes', { ...origins, paper: 'OI-RES-002' }).status).toBe(400);
    expect(read('counts', { surface: 'ORIGINS-002' }).status).toBe(400);
    expect(call(editor, 'review', { paper, ...origins }).status).toBe(400);
    expect(call(editor, 'moderate', { id: n.id, action: 'publish', placement: 'origins' }).status).toBe(400);
    publish(n);
    expect(post({ parent: n.id, placement: 'origins' }).status).toBe(400);
    expect(post({ parent: n.id, placement: 'both' }).status).toBe(400);
  });

  it('passes through the HTTP adapter and room, including private author history, using simulated identity only', async () => {
    function request(path: string, body?: Fields, cookie = '') {
      return f.fetch(new Request('https://example.test/api/discussion/' + path, {
        headers: { origin: 'https://openislet.org', cookie, 'content-type': 'application/json' },
        method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      }));
    }
    const binding = 'a'.repeat(64);
    const login = await request('login', { bindingHash: createHash('sha256').update(binding).digest('hex'), remember: false });
    const state = new URL((await login.json() as { url: string }).url).searchParams.get('state');
    const auth = await request('finish', { code: 'researcher', binding, state });
    const cookie = auth.headers.get('set-cookie')!.split(';')[0];
    const result = await request('submit', {
      paper, title: 'Example', kind: 'context', body: 'Sample', links: [], consent: true,
      placement: 'origins', key: crypto.randomUUID(), showOrcid: false, expectedLogin: 'test-reader',
    }, cookie);
    expect(result.status).toBe(404);
    // Existing records remain readable after removing website authoring.
    const n = send({ placement:'origins' });
    const query = '?paper=' + paper + '&surface=ORIGINS-001';
    expect((await request('mine' + query)).status).toBe(401);
    expect(await (await request('mine' + query, undefined, cookie)).json()).toMatchObject({ notes: [{ id: n.id, placement: 'origins' }] });
    expect(await (await request('mine?paper=' + paper, undefined, cookie)).json()).toEqual({ notes: [] });
    expect((await request('notes' + query + '&surface=ORIGINS-001')).status).toBe(400);
    expect(await (await request('counts' + query)).json()).toEqual({ threads: 0, responses: 0 });
    publish(n);
    expect(await (await request('counts' + query)).json()).toEqual({ threads: 1, responses: 0 });
    expect(await (await request('notes' + query)).json()).toMatchObject({ notes: [{ id: n.id }] });
    expect((await request('thread' + query + '&id=' + n.id)).status).toBe(200);
    expect((await request('thread?paper=' + paper + '&id=' + n.id)).status).toBe(404);
  });

  it('filters before paging and binds cursors to their original destination', () => {
    const roots: string[] = [];
    for (let i = 0; i < 6; i++) {
      const n = send({ placement: 'both' });
      roots.unshift(n.id);
      publish(n);
      f.advance(10);
    }
    for (let i = 0; i < 6; i++) {
      publish(send({}, responder));
      f.advance(10);
    }
    const cursor = read('notes', origins).body.next;
    expect(list(origins)).toEqual(roots.slice(0, 5));
    expect(list({ ...origins, cursor })).toEqual(roots.slice(5));
    expect(read('notes', { cursor }).status).toBe(400);
    expect(read('notes', { ...origins, cursor: read('notes').body.next }).status).toBe(400);
  });

  it('keeps scoped placeholders after withdrawal and expiry, then clears placement on final deletion', () => {
    const root = send({ placement: 'origins' });
    publish(root);
    const key = crypto.randomUUID();
    const child = send({ parent: root.id, key }, responder);
    publish(child);
    expect(call(reader, 'withdraw', { id: root.id }).status).toBe(200);
    const check = () => {
      expect(list()).toEqual([]);
      expect(get(child.id, origins)).toMatchObject({
        id: root.id, withdrawn: true, placement: 'origins', login: '', body: '', replies: [{ id: child.id, placement: 'origins' }],
      });
    };
    check();
    f.advance(31 * 86400000);
    expireNotes(f.sql, f.now());
    check();
    expect(call(responder, 'withdraw', { id: child.id }).status).toBe(200);
    expect(list(origins)).toEqual([]);
    expect(send({ parent: root.id, key }, responder)).toMatchObject({ id: child.id, status: 'withdrawn', placement: 'origins' });
    f.advance(31 * 86400000);
    expireNotes(f.sql, f.now());
    expect(f.sql.exec('SELECT note FROM discussion_origins').toArray()).toEqual([]);
  });
});

function simulation(t = target) {
  const rows: RemoteComment[] = [];
  function add(body: string, parent: string | null = null, bot = false) {
    const i = rows.length + 1;
    const c: RemoteComment = {
      id: 'DC_' + i, url: discussionURL(t) + '#discussioncomment-' + i, body,
      login: bot ? t.botLogin : reader.login, authorId: bot ? 0 : reader.id, bot, parent, hidden: false,
    };
    rows.push(c);
    return c;
  }
  const remote: Remote = {
    snapshot: async () => rows.map(c => ({ ...c })),
  };
  return { rows, add, poll: () => syncPaper(f.storage, t, remote, [editor.id], f.now) };
}
const command = '\n\n/openislet share CC-BY-4.0';
const bothCommand = command + ' ORIGINS-001';
describe('one GitHub discussion', () => {
  it('never enqueues or exports a website note while reading a discussion', async () => {
    const { rows, poll } = simulation();
    await poll();
    expect(post({ placement:'both', mirror:discussionURL(target) }).status).toBe(400);
    const existing = send({ placement:'both' });
    publish(existing);
    await poll();
    await poll();
    expect(rows).toEqual([]);
    expect(f.sql.exec('SELECT note FROM discussion_github WHERE native=0').toArray()).toEqual([]);
  });

  it('requires the exact cross-post command on a configured paper, and inherits the opener on replies', async () => {
    const { add, poll } = simulation();
    const root = add('Shared' + bothCommand);
    add('Local' + command);
    add('Unapproved' + bothCommand + ' trailing');
    await poll();
    expect(queue()).toHaveLength(2);
    const shared = queue().find(n => n.body === 'Shared')!;
    expect(shared.placement).toBe('both');
    queue().forEach(publish);
    add('Response' + command, root.id);
    await poll();
    expect(queue()).toMatchObject([{ body: 'Response', placement: 'both' }]);
    publish(queue()[0]);
    expect(list(origins)).toEqual([shared.id]);
    expect(get(shared.id, origins)).toEqual(get(shared.id));
    expect(get(shared.id).replies).toMatchObject([{ placement: 'both', body: 'Response' }]);
    expect(list()).toHaveLength(2);
  });

  it('does not recognise an Origins command on another paper', async () => {
    const { add, poll } = simulation({ ...target, paper: 'OI-RES-002' });
    add('Unsupported' + bothCommand);
    await poll();
    expect(queue()).toEqual([]);
  });

  it('reviews revisions once across pages, rejects stale revisions and never moves reply destinations on command edits', async () => {
    const { add, poll } = simulation();
    const root = add('First' + bothCommand);
    await poll();
    const original = queue()[0];
    root.body = 'Second' + bothCommand;
    await poll();
    expect(call(editor, 'moderate', { id: original.id, action: 'publish', revision: original.revision }).status).toBe(409);
    publish(queue()[0]);
    const child = add('Response' + command, root.id);
    await poll();
    publish(queue()[0]);
    root.body = 'Third' + bothCommand;
    await poll();
    expect(queue()).toMatchObject([{ placement: 'both', body: 'Third', githubEdit: true }]);
    expect(get(original.id, origins).body).toBe('Second');
    publish(queue()[0]);
    expect(get(original.id).body).toBe('Third');
    expect(get(original.id, origins)).toEqual(get(original.id));
    child.body = 'Revised response' + command;
    await poll();
    expect(queue()).toMatchObject([{ placement: 'both', githubEdit: true }]);
    publish(queue()[0]);
    root.body = 'Third' + command;
    await poll();
    expect(queue()).toEqual([]);
    expect(get(original.id, origins)).toMatchObject({
      withdrawn: true, placement: 'both', body: '', replies: [{ placement: 'both', body: 'Revised response' }],
    });
    expect(get(original.id)).toEqual(get(original.id, origins));
  });
});

describe('issue reports and general comments on GitHub', () => {
  it.each(['Issue found', 'General comment'])('keeps %s and the step in the reviewed copy and honours opt-in', async label => {
    const { add, poll } = simulation();
    const body = label + ' · ORIGINS-001 · Step 2 · Example\n\nThe link returns a 404.';
    const text = '## Source link\n\n' + body;
    add(text);
    await poll();
    expect(queue()).toEqual([]);
    const source = add(text + bothCommand);
    await poll();
    expect(queue()).toMatchObject([{ title: 'Source link', body, githubUrl: source.url, placement: 'both' }]);
    expect(list()).toEqual([]);
    expect(list(origins)).toEqual([]);
    const [pending] = queue();
    publish(pending);
    expect(get(pending.id, origins)).toMatchObject({ title: 'Source link', body, githubUrl: source.url });
    expect(get(pending.id)).toEqual(get(pending.id, origins));
  });
});
