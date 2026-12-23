// Withdrawing takes back the author's own words. It never takes down anyone else's.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { expireNotes, notes } from '../src/discussion/notes';
import papers from '../src/discussion/papers.json';
import type { Actor, Result } from '../src/discussion/types';

const NOW = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;
const PAPER = 'OI-RES-003';
const opener: Actor = { id: 1001, login: 'opening-author', orcid: '0000-0000-0000-0000', moderator: false, remembered: true };
const critic: Actor = { id: 1002, login: 'critic', moderator: false, remembered: false };
const editor: Actor = { id: 1003, login: 'editor', moderator: true, remembered: false };
const secret = {
  title: 'Opening title', body: 'Opening claim', links: ['https://example.test/opening'],
  sources: [{ type: 'data', label: 'Opening source' }], locator: 'Opening locator',
  section: papers.find(p => p.id === PAPER)!.sections[0],
};

type Input = Record<string, unknown>;
type Note = Input & { id: string; status?: string; replies?: Note[] };
let db: DatabaseSync;
let sql: SqlStorage;
beforeEach(() => {
  db = new DatabaseSync(':memory:');
  sql = {
    exec(query: string, ...bindings: SQLInputValue[]) {
      const rows = db.prepare(query).all(...bindings);
      return { toArray: () => rows };
    },
  } as unknown as SqlStorage;
});
afterEach(() => db.close());

const call = (route: string, user: Actor | null, input: Input, now = NOW): Result => notes(sql, user, route, input, now);
function submit(user: Actor, extra: Input = {}, now = NOW): string {
  const result = call('submit', user, {
    paper: PAPER, kind: 'question', title: 'Response title', body: 'Response text', links: [], showOrcid: false, ...extra,
    key: crypto.randomUUID(), consent: true, expectedLogin: user.login,
  }, now);
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  return (result.body.note as Note).id;
}
const publish = (id: string, now = NOW) => call('moderate', editor, { id, action: 'publish' }, now);
function published(user: Actor, extra: Input = {}, now = NOW): string {
  const id = submit(user, extra, now);
  expect(publish(id, now).status).toBe(200);
  return id;
}
const openThread = () => published(opener, { ...secret, showOrcid: true, expectedOrcid: opener.orcid });
const withdraw = (id: string, user = opener, now = NOW) => call('withdraw', user, { id }, now);
const thread = (id: string) => call('thread', null, { paper: PAPER, id });
const index = () => call('notes', null, { paper: PAPER }).body.notes as Note[];
const counts = () => call('counts', null, { paper: PAPER }).body;
const list = (route: string, user: Actor, now = NOW) => call(route, user, { paper: PAPER }, now).body.notes as Note[];

describe('withdrawing an opening note', () => {
  it('keeps every published response readable, listed and counted', () => {
    const root = openThread();
    const first = published(critic, { parent: root });
    const second = published({ ...critic, id: 1005, login: 'other-critic' }, { parent: root }, NOW + 1);
    expect(withdraw(root).status).toBe(200);
    for (const id of [root, first, second]) {
      expect(thread(id).status).toBe(200);
      expect((thread(id).body.note as Note).replies!.map(r => r.id)).toEqual([first, second]);
    }
    expect(index()).toMatchObject([{ id: root, withdrawn: true, responseCount: 2 }]);
    expect(counts()).toEqual({ threads: 1, responses: 2 });
    expect(list('mine', critic)).toMatchObject([{ id: first, status: 'published' }]);
    expect(list('mine', critic)[0]).not.toHaveProperty('reason');
  });

  it('removes every trace of the author and their text from public reads at once', () => {
    const root = openThread();
    published(critic, { parent: root });
    expect(call('moderate', editor, { id: root, action: 'verify' }).status).toBe(200);
    expect(withdraw(root).status).toBe(200);
    const everything = JSON.stringify([thread(root), index()]);
    for (const text of [...Object.values(secret).filter(v => typeof v === 'string'), ...secret.links, 'Opening source', opener.login, opener.orcid!]) {
      expect(everything).not.toContain(text);
    }
    expect(thread(root).body.note).toMatchObject({ withdrawn: true, verified: false, moderator: false, title: '', body: '', links: [], login: '' });
    expect(index()[0]).toMatchObject({ wordCount: 0, sourceCount: 0, body: '' });
  });

  it('leaves nothing public when no response has been published', () => {
    const alone = openThread();
    expect(withdraw(alone).status).toBe(200);
    const waiting = openThread();
    const response = submit(critic, { parent: waiting });
    expect(withdraw(waiting).status).toBe(200);
    for (const id of [alone, waiting, response]) expect(thread(id)).toEqual(thread(crypto.randomUUID()));
    expect(index()).toEqual([]);
    expect(counts()).toEqual({ threads: 0, responses: 0 });
  });

  it('still reviews a response that was already waiting, and says the opener has gone', () => {
    const root = openThread();
    const response = submit(critic, { parent: root });
    expect(list('review', editor)[0]).not.toHaveProperty('openerWithdrawn');
    expect(withdraw(root).status).toBe(200);
    expect(list('review', editor)).toMatchObject([{ id: response, status: 'pending', openerWithdrawn: true }]);
    expect(list('mine', critic)).toMatchObject([{ id: response, status: 'pending', openerWithdrawn: true }]);
    expect(publish(response).status).toBe(200);
    expect(thread(response).body.note).toMatchObject({ id: root, withdrawn: true, replies: [{ id: response }] });
  });

  it('closes the thread to new responses and cannot be undone or removed again', () => {
    const root = openThread();
    published(critic, { parent: root });
    expect(withdraw(root).status).toBe(200);
    const late = call('submit', critic, {
      paper: PAPER, kind: 'question', title: 'Late', body: 'Late', links: [], parent: root,
      key: crypto.randomUUID(), consent: true, showOrcid: false, expectedLogin: critic.login,
    });
    expect(late).toMatchObject({ status: 409, body: { error: 'thread_unavailable' } });
    expect(withdraw(root).status).toBe(409);
    for (const action of ['publish', 'verify', 'remove']) {
      expect(call('moderate', editor, { id: root, action, reason: 'reason' }).status).toBe(409);
    }
  });

  it('never reveals the thread through a withdrawn or pending response', () => {
    const root = openThread();
    const kept = published(critic, { parent: root });
    const gone = published(critic, { parent: root });
    const pending = submit(critic, { parent: root });
    expect(withdraw(root).status).toBe(200);
    expect(withdraw(gone, critic).status).toBe(200);
    for (const id of [gone, pending]) expect(thread(id)).toEqual(thread(crypto.randomUUID()));
    expect(withdraw(kept, critic).status).toBe(200);
    expect(thread(root).status).toBe(404);
    expect(index()).toEqual([]);
  });

  it('lets a moderator take down the whole thread, as before', () => {
    const root = openThread();
    const response = published(critic, { parent: root });
    expect(call('moderate', editor, { id: root, action: 'remove', reason: 'Private reason' }).status).toBe(200);
    expect(thread(response).status).toBe(404);
    expect(list('mine', critic)).toMatchObject([{ status: 'declined', reason: 'The original note is no longer available.' }]);
  });
});

describe('cleanup after an opening note is withdrawn', () => {
  const row = (id: string) => db.prepare('SELECT * FROM discussion_notes WHERE id=?').get(id);

  it('deletes the text and account after 30 days and keeps the responses', () => {
    const root = openThread();
    const response = published(critic, { parent: root });
    expect(withdraw(root).status).toBe(200);
    expireNotes(sql, NOW + 30 * DAY - 1);
    expect(row(root)).toMatchObject({ author: opener.id, body: secret.body });
    expect(list('mine', opener, NOW + 30 * DAY - 1)).toMatchObject([{ id: root, status: 'withdrawn', body: secret.body }]);
    expireNotes(sql, NOW + 30 * DAY);
    expect(row(root)).toMatchObject({
      author: 0, login: '', orcid: null, title: '', body: '', links: '[]', sources: null, section: null, locator: null, status: 'withdrawn',
    });
    expect(list('mine', opener, NOW + 30 * DAY)).toEqual([]);
    expireNotes(sql, NOW + 1000 * DAY);
    expect(thread(response).body.note).toMatchObject({ id: root, withdrawn: true, replies: [{ id: response }] });
  });

  it('deletes the empty row once its last response has gone', () => {
    const root = openThread();
    const response = published(critic, { parent: root });
    expect(withdraw(root).status).toBe(200);
    expireNotes(sql, NOW + 40 * DAY);
    expect(row(root)).toBeTruthy();
    expect(withdraw(response, critic, NOW + 41 * DAY).status).toBe(200);
    expireNotes(sql, NOW + 41 * DAY);
    expect(row(root)).toBeUndefined();
    expireNotes(sql, NOW + 71 * DAY);
    expect(row(response)).toBeUndefined();
  });

  it('survives two authors who reused the same submission key', () => {
    const key = crypto.randomUUID();
    const roots = [opener, critic].map(user => {
      const result = call('submit', user, {
        paper: PAPER, kind: 'question', title: 'Same key', body: 'Text', links: [], key, consent: true, showOrcid: false, expectedLogin: user.login,
      });
      const { id } = result.body.note as Note;
      expect(publish(id).status).toBe(200);
      published({ ...critic, id: 1009, login: 'third' }, { parent: id });
      expect(withdraw(id, user).status).toBe(200);
      return id;
    });
    expect(() => expireNotes(sql, NOW + 30 * DAY)).not.toThrow();
    for (const id of roots) expect(row(id)).toMatchObject({ author: 0, body: '' });
    expect(counts()).toEqual({ threads: 2, responses: 2 });
  });
});

it('reads the thread index through its own index rather than the whole table', () => {
  openThread();
  let query = '';
  let bindings: SQLInputValue[] = [];
  const spy = { exec(text: string, ...args: SQLInputValue[]) {
    if (/ORDER BY published DESC/.test(text)) { query = text; bindings = args; }
    return sql.exec(text, ...args);
  } } as unknown as SqlStorage;
  notes(spy, null, 'notes', { paper: PAPER }, NOW);
  const plan = db.prepare('EXPLAIN QUERY PLAN ' + query).all(...bindings).map(step => String(step.detail)).join('\n');
  expect(plan).toMatch(/discussion_notes USING INDEX discussion_notes_threads/);
  expect(plan).not.toMatch(/TEMP B-TREE|SCAN discussion_notes\b/);
});
