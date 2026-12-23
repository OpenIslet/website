// Real SQL in an isolated memory database. No production Durable Object, network or provider credentials.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { expireNotes, notes } from '../src/discussion/notes';
import papers from '../src/discussion/papers.json';
import type { Actor, Result } from '../src/discussion/types';

const NOW = Date.UTC(2026, 11, 1, 23, 59);
const HOUR = 3600_000;
const DAY = 24 * HOUR;
const PAPER = 'OI-RES-003';
const OTHER = 'OI-RES-002';
const author: Actor = { id: 1001, login: 'reader', orcid: '0000-0000-0000-0000', moderator: false, remembered: true };
const viewer: Actor = { id: 1002, login: 'visitor', moderator: false, remembered: false };
const editor: Actor = { id: 1003, login: 'editor', moderator: true, remembered: false };
const reviewer: Actor = { id: 1004, login: 'reviewer', moderator: true, remembered: false };
const text = { paper: PAPER, title: 'Check the counts', body: '**Question**\n- Is the total `n`?', kind: 'question', links: ['https://example.test/data'] };

type Input = Record<string, unknown>;
type Note = { id: string; status?: string; replies?: Note[] } & Input;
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

function call(route: string, user: Actor | null, input: Input, now = NOW): Result {
  db.exec('BEGIN');
  try {
    const result = notes(sql, user, route, input, now);
    db.exec('COMMIT');
    return result;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
function payload(user = author, extra: Input = {}) {
  return { ...text, key: crypto.randomUUID(), consent: true, expectedLogin: user.login, showOrcid: false, ...extra };
}
function submit(extra: Input = {}, user = author, now = NOW): Note {
  const result = call('submit', user, payload(user, extra), now);
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  return result.body.note as Note;
}
function decide(id: string, action = 'publish', reason?: unknown, now = NOW, user = editor) {
  return call('moderate', user, { id, action, ...(reason === undefined ? {} : { reason }) }, now);
}
function published(extra: Input = {}, user = author, now = NOW): string {
  const { id } = submit(extra, user, now);
  expect(decide(id, 'publish', undefined, now)).toEqual({ status: 200, body: { ok: true } });
  return id;
}
function list(route = 'notes', user: Actor | null = null, query: Input = { paper: PAPER }) {
  const result = call(route, user, query);
  expect(result.status).toBe(200);
  return result.body as { notes: Note[]; next?: string };
}
function mine(user = author, paper = PAPER) {
  return list('mine', user, { paper }).notes;
}
const thread = (id: string, paper = PAPER) => call('thread', null, { id, paper });
const ids = (rows: Note[]) => rows.map(r => r.id);

describe('discussion permissions and projections', () => {
  it('counts only public threads and public responses to visible roots on one paper, including older pages', () => {
    const counts = (paper: string = PAPER) => call('counts', null, { paper }).body;
    const empty = { threads: 0, responses: 0 };
    expect(counts()).toEqual(empty);
    const pending = submit().id;
    expect(counts()).toEqual(empty);
    expect(decide(pending, 'decline', 'Private reason').status).toBe(200);
    expect(counts()).toEqual(empty);
    const parent = published();
    const response = submit({ parent }, viewer).id;
    expect(counts()).toEqual({ threads: 1, responses: 0 });
    expect(call('counts', editor, { paper: PAPER }).body).toEqual(counts());
    expect(decide(response).status).toBe(200);
    expect(counts()).toEqual({ threads: 1, responses: 1 });
    expect(call('withdraw', viewer, { id: response }).status).toBe(200);
    expect(counts()).toEqual({ threads: 1, responses: 0 });
    published({ parent }, viewer);
    published({ parent }, viewer);
    const other = published({ paper: OTHER });
    for (let i = 1; i <= 5; i++) published({}, author, NOW + i);
    expect(list().notes).toHaveLength(5);
    expect(counts()).toEqual({ threads: 6, responses: 2 });
    expect(counts(OTHER)).toEqual({ threads: 1, responses: 0 });
    expect(decide(parent, 'remove', 'Private reason').status).toBe(200);
    expect(counts()).toEqual({ threads: 5, responses: 0 });
    expect(call('withdraw', author, { id: other }).status).toBe(200);
    expect(counts(OTHER)).toEqual(empty);
  });

  it('excludes orphaned and cross-paper response rows even if their own status is published', () => {
    const parent = published();
    const response = published({ parent }, viewer);
    const alter = db.prepare('UPDATE discussion_notes SET paper=? WHERE id=?');
    alter.run(OTHER, response);
    expect(call('counts', null, { paper: PAPER }).body).toEqual({ threads: 1, responses: 0 });
    expect(call('counts', null, { paper: OTHER }).body).toEqual({ threads: 0, responses: 0 });
    alter.run(PAPER, response);
    db.prepare("UPDATE discussion_notes SET status='declined' WHERE id=?").run(parent);
    expect(call('counts', null, { paper: PAPER }).body).toEqual({ threads: 0, responses: 0 });
  });

  it('keeps the public endpoints anonymous and the pending queue moderator-only', () => {
    expect(list()).toEqual({ notes: [] });
    for (const route of ['mine', 'review', 'submit', 'withdraw', 'moderate']) {
      expect(call(route, null, payload()).status).toBe(401);
    }
    for (const route of ['review', 'moderate']) {
      expect(call(route, { ...viewer, login: editor.login }, { moderator: true }).status).toBe(403);
    }
    for (const route of ['notes', 'thread', 'review', 'mine', 'submit']) {
      expect(call(route, editor, { paper: 'OI-RES-999' }).status).toBe(400);
    }
    expect(call('mine', author, {}).status).toBe(400);
    expect(call('notes', null, {}).status).toBe(400);
    expect(thread('bad-id').status).toBe(400);
  });

  it('exposes only a pending private note to the owner ID and reviewers before a separate publish decision', () => {
    const note = submit();
    const common = { ...text, id: note.id, login: author.login, moderator: false, verified: false };
    expect(note).toStrictEqual({ ...common, created: new Date(NOW).toISOString(), expiresAt: new Date(NOW + 60 * DAY).toISOString(), status: 'pending' });
    expect(list()).toEqual({ notes: [] });
    expect(thread(note.id)).toEqual(thread(crypto.randomUUID()));
    expect(thread(note.id).status).toBe(404);
    expect(mine({ ...author, login: 'new-name' })).toEqual([note]);
    expect(mine({ ...viewer, login: author.login })).toEqual([]);
    expect(mine(editor)).toEqual([]);
    expect(mine(author, OTHER)).toEqual([]);
    expect(list('review', editor, {}).notes).toEqual([{ ...note, isAuthor: false }]);
    expect(list('review', editor, { paper: OTHER }).notes).toEqual([]);
    expect(decide(note.id, 'publish', undefined, NOW + 1000).status).toBe(200);
    const visible = { ...common, published: new Date(NOW + 1000).toISOString(), replies: [] };
    expect(list()).toStrictEqual({ notes: [{
      ...common, published: visible.published, links: [], sourceCount: 1, responseCount: 0, wordCount: 6, bodyTruncated: false,
    }] });
    expect(thread(note.id).body).toStrictEqual({ note: visible });
    expect(thread(note.id, OTHER).status).toBe(404);
    expect(list('review', editor, {})).toEqual({ notes: [] });
    expect(mine()).toStrictEqual([{ ...common, created: new Date(NOW).toISOString(), status: 'published', published: visible.published }]);
    expect(db.prepare('SELECT orcid FROM discussion_notes').get()?.orcid).toBeNull();
  });

  it('checks the expected byline against the active session and snapshots ORCID only on explicit consent', () => {
    for (const extra of [
      { expectedLogin: undefined }, { expectedLogin: viewer.login }, { showOrcid: true },
      { showOrcid: true, expectedOrcid: 'not-the-linked-orcid' },
    ]) expect(call('submit', author, payload(author, extra))).toMatchObject({ status: 409, body: { error: 'identity_changed' } });
    expect(call('submit', viewer, payload(viewer, { showOrcid: true, expectedOrcid: author.orcid })).status).toBe(409);
    expect(call('submit', author, payload(author, { expectedOrcid: author.orcid })).status).toBe(400);
    const id = published({ showOrcid: true, expectedOrcid: author.orcid });
    expect(list().notes[0].orcid).toBe(author.orcid);
    expect(mine({ ...author, orcid: undefined })[0].orcid).toBe(author.orcid);
    expect(thread(id).body.note).toMatchObject({ login: author.login, orcid: author.orcid });
    expect(submit({}, { ...author, orcid: undefined })).not.toHaveProperty('orcid');
  });
});

describe('discussion input and evidence links', () => {
  it('rejects incomplete, forged and malformed submissions without consuming a place', () => {
    for (const extra of [
      { title: 'x'.repeat(121) }, { title: 'a\nb' }, { title: 42 },
      { body: 'x'.repeat(20_001) }, { body: '\t  \r\n' }, { body: '\u200B' }, { body: 'bad\u0000text' }, { body: '\uD800' }, { body: 'bad\u202Etext' },
      { kind: 'announcement' }, { kind: null }, { links: [true] }, { links: 'https://example.test' },
      { key: '' }, { key: 'abc' }, { parent: null }, { parent: '' }, { parent: 'bad-id' }, { showOrcid: 'false' },
      { consent: false }, { consent: 'true' }, { consent: undefined }, { upload: {} }, { verified: true }, { moderator: true },
      { login: 'someone-else' }, { orcid: author.orcid }, { author: 1234 }, { status: 'published' }, { published: NOW },
    ]) {
      expect(call('submit', author, payload(author, extra)), JSON.stringify(extra)).toMatchObject({
        status: 400, body: { error: 'invalid', message: expect.any(String) },
      });
    }
    expect(mine()).toEqual([]);
  });

  it('requires a title for every kind of thread and every response', () => {
    const root = published();
    for (const parent of [undefined, root]) {
      for (const title of [undefined, '', '  ', '\u200b']) {
        for (const kind of ['verification', 'finding', 'alternative', 'correction', 'question', 'context', 'issue', 'general']) {
          expect(call('submit', viewer, payload(viewer, { parent, kind, title })).status).toBe(400);
        }
      }
      expect(call('submit', viewer, payload(viewer, { parent, body: '🔍'.repeat(10_000) + '!' })).status).toBe(400);
    }
    expect(mine(viewer)).toEqual([]);
  });

  it('accepts exactly the field limits and all eight note kinds, retaining plain text and normalising line endings', () => {
    const link = 'https://example.test/'.padEnd(500, 'x');
    const max = { title: 'A'.repeat(120), body: '字'.repeat(20_000), links: Array(8).fill(link) };
    expect(submit(max)).toMatchObject(max);
    for (const kind of ['verification', 'finding', 'alternative', 'correction', 'question', 'context', 'issue', 'general']) {
      expect(submit({ kind, body: '  **β** < 3\r\n- 🔬  ' })).toMatchObject({ kind, body: '**β** < 3\n- 🔬', verified: false });
    }
    const links = ['https://example.test:8443/notes?q=a%20b#id', 'HTTPS://example.test/me@host'];
    expect(submit({ links })).toMatchObject({ links });
  });

  it('requires up to eight explicit HTTPS URLs without credentials', () => {
    for (const links of [
      Array(9).fill('https://example.test'), ['https://example.test/'.padEnd(501, 'x')], [''], ['http://example.test'],
      ['//example.test'], ['https:example.test'], ['https:///example.test'], ['https://'], ['https://[bad'],
      ['https://user:pass@example.org'], ['https://user@example.org'], ['https://@example.test/'],
      ['https://example.test/space here'], ['https://example.test/a\nb'], ['https://example.test/\\file'],
      ['data:text/plain,hello'], ['javascript:void(0)'], ['mailto:reader@example.org'],
    ]) expect(call('submit', author, payload(author, { links })), JSON.stringify(links)).toMatchObject({ status: 400 });
    expect(mine()).toEqual([]);
  });
});

describe('discussion moderation and withdrawal', () => {
  it('separates approval, type and verification, even for moderator bylines', () => {
    const { id } = submit({ kind: 'verification' }, editor);
    expect(decide(id, 'verify').status).toBe(409);
    expect(decide(id, 'remove', 'reason').status).toBe(409);
    expect(decide(id, 'withdraw').status).toBe(400);
    expect(decide(id, 'publish', undefined, NOW, { ...editor, login: 'renamed' })).toMatchObject({
      status: 403, body: { error: 'self_publish' },
    });
    expect(list()).toEqual({ notes: [] });
    expect(thread(id).status).toBe(404);
    expect(mine(editor)[0].status).toBe('pending');
    expect(list('review', { ...editor, login: 'renamed' }).notes[0]).toMatchObject({ id, isAuthor: true });
    expect(list('review', { ...reviewer, login: editor.login }).notes[0]).toMatchObject({ id, isAuthor: false });
    expect(decide(id, 'publish', undefined, NOW, reviewer).status).toBe(200);
    expect(list().notes[0]).toMatchObject({ verified: false, moderator: true });
    expect(decide(id, 'publish').status).toBe(409);
    expect(decide(id, 'decline', 'reason').status).toBe(409);
    expect(decide(id, 'verify', undefined, NOW, { ...editor, login: 'renamed' }).status).toBe(403);
    expect(decide(id, 'verify', undefined, NOW, reviewer).status).toBe(200);
    expect(list().notes[0].verified).toBe(true);
    expect(mine(editor)[0].verified).toBe(true);
    expect(decide(id, 'unverify', undefined, NOW, reviewer).status).toBe(200);
    expect(list().notes[0].verified).toBe(false);
  });

  it.each(['decline', 'remove'])('requires a private reason for %s and prevents reopening', action => {
    const id = action === 'remove' ? published() : submit().id;
    if (action === 'remove') expect(decide(id, 'verify').status).toBe(200);
    for (const reason of [undefined, [], '', '  ', '\u200B', 'x'.repeat(501)]) expect(decide(id, action, reason).status).toBe(400);
    const reason = 'Private feedback'.padEnd(500, '!');
    expect(decide(id, action, reason).status).toBe(200);
    expect(mine()[0]).toMatchObject({ status: 'declined', reason, verified: false });
    expect(mine(viewer)).toEqual([]);
    expect(list()).toEqual({ notes: [] });
    expect(thread(id).status).toBe(404);
    expect(list('review', editor, {})).toEqual({ notes: [] });
    expect(decide(id, 'publish').status).toBe(409);
    expect(decide(id, 'verify').status).toBe(409);
    expect(call('withdraw', author, { id }).status).toBe(409);
  });

  it.each(['pending', 'published'])('only the owning GitHub ID can withdraw a %s note', status => {
    const id = status === 'pending' ? submit().id : published();
    for (const actor of [editor, { ...viewer, login: author.login }]) {
      expect(call('withdraw', actor, { id })).toEqual(call('withdraw', actor, { id: crypto.randomUUID() }));
      expect(call('withdraw', actor, { id }).status).toBe(404);
    }
    expect(call('withdraw', author, { id, action: 'publish' }).status).toBe(400);
    expect(call('withdraw', { ...author, login: 'changed' }, { id }).status).toBe(200);
    expect(mine()[0]).toMatchObject({ status: 'withdrawn', verified: false });
    expect(mine()[0]).not.toHaveProperty('reason');
    expect(list().notes).toHaveLength(0);
    expect(thread(id).status).toBe(404);
    expect(decide(id).status).toBe(409);
  });
});

describe('discussion threads', () => {
  it('cuts index previews between Unicode code points and counts the whole contribution', () => {
    const ending = 'x'.repeat(299) + '🔍';
    const exact = published({ body: ending, links: [] });
    const longer = published({ body: ending + '🔬\n\nTwo\twords' });
    const allPairs = published({ body: '📕'.repeat(301) });
    const previews = list().notes;
    expect(previews.find(n => n.id === exact)).toMatchObject({
      body: ending, bodyTruncated: false, sourceCount: 0, wordCount: 1,
    });
    expect(previews.find(n => n.id === longer)).toMatchObject({
      body: ending + '…', bodyTruncated: true, wordCount: 3,
    });
    expect(previews.find(n => n.id === allPairs)).toMatchObject({
      body: '📕'.repeat(300) + '…', bodyTruncated: true, wordCount: 1,
    });
  });

  it('keeps the index small for long threads and never emits response text or source details', () => {
    const body = '字'.repeat(20_000);
    const parent = published({ body, sources: [{ type: 'data', label: 'Table name' }] });
    for (let i = 1; i < 5; i++) published({ body });
    const replies = Array.from({ length: 25 }, (_, i) =>
      published({ parent, body: '補'.repeat(20_000) }, { ...viewer, id: 2000 + i }, NOW + i));
    const page = list();
    const json = JSON.stringify(page);
    expect(Buffer.byteLength(json)).toBeLessThan(10_000);
    expect(json).not.toMatch(/補|Table name|example\.test|isAuthor|replies/);
    expect(page.notes.find(n => n.id === parent)).toMatchObject({
      responseCount: 25, bodyTruncated: true, sourceCount: 1, lastResponseAt: new Date(NOW + 24).toISOString(),
    });
    const full = thread(replies[24]).body.note as Note;
    expect(full.body).toBe(body);
    expect(full.sources).toEqual([{ type: 'data', label: 'Table name' }]);
    expect(ids(full.replies!)).toEqual(replies);
    expect(full.replies![24].body).toBe('補'.repeat(20_000));
  });

  it('only accepts one-level replies to public roots of the same paper and keeps pending replies private', () => {
    const { id: parent } = submit();
    const reply = payload(viewer, { parent });
    expect(call('submit', viewer, reply).status).toBe(409);
    expect(call('submit', viewer, { ...reply, parent: crypto.randomUUID() }).status).toBe(409);
    expect(decide(parent).status).toBe(200);
    expect(call('submit', viewer, { ...reply, paper: OTHER }).status).toBe(409);
    const first = submit({ parent, title: 'A second look' }, editor);
    const second = submit({ parent, title: 'Related work' }, viewer);
    expect(decide(first.id).status).toBe(403);
    expect(thread(first.id)).toEqual(thread(crypto.randomUUID()));
    expect(list().notes[0].responseCount).toBe(0);
    expect(list().notes[0]).not.toHaveProperty('lastResponseAt');
    expect(thread(parent).body.note).toMatchObject({ replies: [] });
    expect(decide(second.id, 'publish', undefined, NOW + 1).status).toBe(200);
    expect(list().notes[0]).toMatchObject({ responseCount: 1, lastResponseAt: new Date(NOW + 1).toISOString() });
    expect(decide(first.id, 'publish', undefined, NOW + 2, reviewer).status).toBe(200);
    expect(call('submit', viewer, { ...reply, parent: first.id }).status).toBe(409);
    expect(list().notes[0]).toMatchObject({ responseCount: 2, lastResponseAt: new Date(NOW + 2).toISOString() });
    const root = thread(parent).body.note as Note;
    expect(root.replies).toStrictEqual([
      { ...text, id: second.id, parent, title: second.title, login: viewer.login, moderator: false, verified: false, published: new Date(NOW + 1).toISOString(), replies: [] },
      { ...text, id: first.id, parent, title: first.title, login: editor.login, moderator: true, verified: false, published: new Date(NOW + 2).toISOString(), replies: [] },
    ]);
    expect(thread(first.id)).toEqual(thread(parent));
    expect(thread(second.id).body).toEqual({ note: root });
    expect(thread(second.id, OTHER).status).toBe(404);
    expect(call('withdraw', viewer, { id: second.id }).status).toBe(200);
    expect(thread(second.id).status).toBe(404);
    expect(ids((thread(parent).body.note as Note).replies!)).toEqual([first.id]);
    expect(list().notes[0].responseCount).toBe(1);
    expect(decide(first.id, 'remove', 'Invalidated').status).toBe(403);
    expect(decide(first.id, 'remove', 'Invalidated', NOW, reviewer).status).toBe(200);
    expect(list().notes[0].responseCount).toBe(0);
    expect(list().notes[0]).not.toHaveProperty('lastResponseAt');
  });

  it('closes public and pending replies when a moderator removes the root, without disclosing the reason', () => {
    const parent = published();
    const first = published({ parent }, viewer);
    const second = submit({ parent }, viewer).id;
    const third = submit({ parent }, viewer).id;
    const independent = published();
    expect(decide(first, 'verify').status).toBe(200);
    expect(decide(third, 'decline', 'Earlier feedback').status).toBe(200);
    expect(decide(parent, 'remove', 'Private to root author').status).toBe(200);
    expect(ids(list().notes)).toEqual([independent]);
    for (const id of [first, second, third, parent]) expect(thread(id).status).toBe(404);
    expect(decide(second).status).toBe(409);
    expect(call('submit', viewer, payload(viewer, { parent })).status).toBe(409);
    expect(list('review', editor, {}).notes).toEqual([]);
    const replies = mine(viewer);
    expect(replies).toHaveLength(3);
    for (const row of replies) {
      expect(row).toMatchObject({
        status: 'declined', verified: false,
        reason: row.id === third ? 'Earlier feedback' : 'The original note is no longer available.',
      });
    }
  });

  it('rolls the root decision back if the database cannot finish closing replies in the same transaction', () => {
    const parent = published();
    const child = published({ parent }, viewer);
    db.exec(`CREATE TRIGGER fail_reply_close BEFORE UPDATE ON discussion_notes WHEN OLD.parent IS NOT NULL
             BEGIN SELECT raise(ABORT, 'simulated write error'); END`);
    expect(() => decide(parent, 'remove', 'Private decision')).toThrow('simulated write error');
    expect(thread(child).body.note).toMatchObject({ id: parent, replies: [{ id: child }] });
    expect(mine()[0].status).toBe('published');
    expect(mine()[0]).not.toHaveProperty('reason');
  });

  it('reserves the 25 slots only for published replies and rechecks the limit at approval', () => {
    const parent = published();
    const ids = Array.from({ length: 25 }, (_, i) => {
      const user = { ...viewer, id: 2000 + i };
      return i % 2 ? published({ parent }, user) : submit({ parent }, user).id;
    });
    const last = payload(author, { parent });
    const result = call('submit', author, last);
    expect(result.status).toBe(200);
    expect(list().notes[0].responseCount).toBe(12);
    expect((thread(parent).body.note as Note).replies).toHaveLength(12);
    expect(list('review', editor).notes).toHaveLength(14);
    const queued = result.body.note as Note;
    for (let i = 0; i < 25; i += 2) expect(decide(ids[i]).status).toBe(200);
    expect(decide(queued.id)).toMatchObject({ status: 409, body: { error: 'thread_full' } });
    expect(call('submit', viewer, payload(viewer, { parent })).status).toBe(429);
    expect(list().notes[0].responseCount).toBe(25);
    expect(list('review', editor).notes).toMatchObject([{ id: queued.id }]);
    expect(decide(ids[1], 'remove', 'Removed').status).toBe(200);
    expect(decide(queued.id).status).toBe(200);
    expect((thread(parent).body.note as Note).replies).toHaveLength(25);
  });
});

describe('discussion idempotency and limits', () => {
  it('binds a key to one account and one submission and returns its current status without re-posting', () => {
    const input = payload();
    const result = call('submit', author, input);
    const { id } = result.body.note as Note;
    expect(call('submit', author, input, NOW + 1)).toEqual(result);
    for (const extra of [
      { paper: OTHER }, { kind: 'correction' }, { title: 'Different title' }, { body: 'New text' },
      { links: [] }, { parent: crypto.randomUUID() }, { showOrcid: true, expectedOrcid: author.orcid },
    ]) {
      expect(call('submit', author, { ...input, ...extra })).toMatchObject({ status: 409, body: { error: 'key_reused' } });
    }
    expect(mine()).toHaveLength(1);
    const other = submit({ key: input.key }, viewer);
    expect(other.id).not.toBe(id);
    expect(decide(id).status).toBe(200);
    expect(call('submit', author, input).body.note).toMatchObject({ id, status: 'published' });
    expect(call('withdraw', author, { id }).status).toBe(200);
    expect(call('submit', author, input).body.note).toMatchObject({ id, status: 'withdrawn' });
    expect(mine()).toHaveLength(1);
    expect(list().notes).toEqual([]);
  });

  it('counts 10 successful submissions per rolling day, including closed ones, and caps outstanding posts at 20', () => {
    const first = payload();
    const accepted = call('submit', author, first);
    const id = (accepted.body.note as Note).id;
    for (let i = 1; i < 10; i++) submit({ paper: i % 2 ? PAPER : OTHER });
    expect(call('submit', author, first)).toEqual(accepted);
    expect(call('withdraw', author, { id }).status).toBe(200);
    expect(call('submit', { ...author, login: 'renamed' }, payload({ ...author, login: 'renamed' }), NOW + DAY - 1).status).toBe(429);
    for (let i = 0; i < 10; i++) submit({}, author, NOW + DAY);
    const twentieth = submit({}, author, NOW + 2 * DAY);
    const extra = payload();
    expect(call('submit', author, extra, NOW + 2 * DAY).status).toBe(429);
    expect(decide(twentieth.id, 'publish', undefined, NOW + 2 * DAY).status).toBe(200);
    expect(call('submit', author, extra, NOW + 2 * DAY).status).toBe(200);
  });

  it('limits the whole discussion to 100 accepted notes per rolling hour', () => {
    for (let i = 0; i < 100; i++) submit({ paper: i % 2 ? OTHER : PAPER }, { ...author, id: 3000 + i });
    const next = payload(viewer);
    expect(call('submit', viewer, next, NOW + HOUR - 1).status).toBe(429);
    expect(call('submit', viewer, next, NOW + HOUR).status).toBe(200);
  });
});

describe('discussion pagination, direct links and expiry', () => {
  it('paginates newest published roots despite ties, intervening changes and removed cursor rows', () => {
    const tied = Array.from({ length: 6 }, () => published()).sort().reverse();
    const newest = published({}, author, NOW + 1);
    const reply = published({ parent: tied[5] }, viewer, NOW + 2);
    const first = list();
    expect(ids(first.notes)).toEqual([newest, ...tied.slice(0, 4)]);
    expect(first.next).toEqual(expect.any(String));
    expect(thread(reply).body.note).toMatchObject({ id: tied[5] });
    expect(call('withdraw', author, { id: tied[3] }, NOW + 3).status).toBe(200);
    published({}, author, NOW + 4);
    const second = list('notes', null, { paper: PAPER, cursor: first.next });
    expect(ids(second.notes)).toEqual(tied.slice(4));
    expect(second.notes[1].responseCount).toBe(1);
    expect(second).not.toHaveProperty('next');
    for (const cursor of ['', '!!', 'a', 'b'.repeat(201), btoa('bad'), btoa('notes/OI-RES-003|nan|' + newest)]) {
      expect(call('notes', null, { paper: PAPER, cursor }).status).toBe(400);
    }
    expect(call('notes', null, { paper: OTHER, cursor: first.next }).status).toBe(400);
    expect(call('review', editor, { paper: PAPER, cursor: first.next }).status).toBe(400);
  });

  it('paginates pending review oldest first with optional paper filter, never confusing public and private cursors', () => {
    const oldest = submit({ paper: OTHER }, viewer, NOW - 1).id;
    const tied = Array.from({ length: 22 }, (_, i) => submit({}, { ...author, id: 4000 + i }).id).sort();
    const all = list('review', editor, {});
    expect(ids(all.notes)).toEqual([oldest, ...tied.slice(0, 19)]);
    expect(call('review', viewer, { cursor: all.next }).status).toBe(403);
    expect(call('review', editor, { paper: PAPER, cursor: all.next }).status).toBe(400);
    expect(call('notes', null, { paper: PAPER, cursor: all.next }).status).toBe(400);
    const perPaper = list('review', editor, { paper: PAPER });
    expect(ids(perPaper.notes)).toEqual(tied.slice(0, 20));
    expect(decide(tied[18]).status).toBe(200);
    const rest = list('review', editor, { cursor: all.next });
    expect(ids(rest.notes)).toEqual(tied.slice(19));
    expect(rest).not.toHaveProperty('next');
    expect(ids(list('review', editor, { paper: PAPER, cursor: perPaper.next }).notes)).toEqual(tied.slice(20));
  });

  it('paginates private notes across tied timestamps and lets the owner withdraw an older contribution', () => {
    const tied = Array.from({ length: 5 }, () => published()).sort().reverse();
    const later = Array.from({ length: 49 }, (_, i) => published({}, author, NOW + (i + 1) * DAY)).reverse();
    published({ paper: OTHER }, author, NOW + 50 * DAY);
    published({}, viewer);
    const first = list('mine', author);
    expect(ids(first.notes)).toEqual([...later, tied[0]]);
    expect(first.next).toEqual(expect.any(String));
    expect(atob(first.next!.replace(/-/g, '+').replace(/_/g, '/'))).toBe(`mine/${PAPER}|${NOW}|${tied[0]}`);
    const cursor = first.next;
    expect(call('mine', author, { paper: OTHER, cursor }).status).toBe(400);
    expect(call('mine', { ...viewer, login: author.login }, { paper: PAPER, cursor }).status).toBe(400);
    expect(call('mine', null, { paper: PAPER, cursor }).status).toBe(401);
    expect(call('review', editor, { paper: PAPER, cursor }).status).toBe(400);
    expect(call('notes', null, { paper: PAPER, cursor }).status).toBe(400);
    expect(call('mine', author, { paper: PAPER, cursor: list().next }).status).toBe(400);
    expect(call('mine', author, { paper: PAPER, cursor: 'not-a-cursor' }).status).toBe(400);
    published({}, author, NOW + 51 * DAY);
    const second = list('mine', { ...author, login: 'new-name' }, { paper: PAPER, cursor });
    expect(ids(second.notes)).toEqual(tied.slice(1));
    expect(second).not.toHaveProperty('next');
    const id = second.notes[3].id;
    expect(thread(id).status).toBe(200);
    expect(call('withdraw', author, { id }, NOW + 51 * DAY).status).toBe(200);
    expect(thread(id).status).toBe(404);
    expect(list('mine', author, { paper: PAPER, cursor }).notes[3].status).toBe('withdrawn');
  });

  it('returns no private cursor at exactly 50 and fails closed when a cursor note expires', () => {
    published();
    const anchor = submit({}, author, NOW + 1);
    for (let i = 1; i <= 48; i++) published({}, author, NOW + i * DAY);
    expect(list('mine', author)).not.toHaveProperty('next');
    published({}, author, NOW + 49 * DAY);
    const first = list('mine', author);
    expect(first.notes[49].id).toBe(anchor.id);
    expect(first.next).toEqual(expect.any(String));
    expireNotes(sql, NOW + 61 * DAY);
    expect(call('mine', author, { paper: PAPER, cursor: first.next }).status).toBe(400);
    expect(list('mine', author).notes).toHaveLength(50);
  });

  it('refuses publication at the 60-day boundary even when no alarm has run', () => {
    const before = submit().id;
    const expired = submit().id;
    const deadline = NOW + 60 * DAY;
    expect(decide(before, 'publish', undefined, deadline - 1).status).toBe(200);
    expect(decide(expired, 'publish', undefined, deadline)).toEqual(thread(crypto.randomUUID()));
    expect(thread(expired).status).toBe(404);
    expect(ids(list().notes)).toEqual([before]);
  });

  it.each(['mine', 'review', 'all papers'])('hides stale pending notes on the first %s read with no alarm', view => {
    const expired = submit().id;
    const fresh = submit({}, author, NOW + 1).id;
    const read = (now: number) => call(view === 'mine' ? 'mine' : 'review', view === 'mine' ? author : editor,
      view === 'all papers' ? {} : { paper: PAPER }, now);
    const deadline = NOW + 60 * DAY;
    expect(ids(read(deadline - 1).body.notes as Note[])).toContain(expired);
    expect(ids(read(deadline).body.notes as Note[])).toEqual([fresh]);
    expect(read(deadline + DAY).body).toEqual({ notes: [] });
  });

  it('prevents stale replies being kept for another 30 days by a late parent removal', () => {
    const parent = published();
    const reply = submit({ parent }, viewer);
    const late = NOW + 61 * DAY;
    expect(decide(parent, 'remove', 'Private reason', late).status).toBe(200);
    expect(call('mine', viewer, { paper: PAPER }, late).body).toEqual({ notes: [] });
    expect(decide(reply.id, 'publish', undefined, late).status).toBe(404);
  });

  it('hides private feedback after 30 days even on the first request after a delayed alarm', () => {
    const id = submit().id;
    expect(decide(id, 'decline', 'Private reason').status).toBe(200);
    const deadline = NOW + 30 * DAY;
    expect(call('mine', author, { paper: PAPER }, deadline - 1).body.notes).toMatchObject([{ id, reason: 'Private reason' }]);
    expect(call('mine', author, { paper: PAPER }, deadline).body).toEqual({ notes: [] });
  });

  it('purges pending after 60 days and resolved after 30 days from decision, retaining published threads', () => {
    expireNotes(sql, NOW);
    const parent = published();
    const child = published({ parent }, viewer);
    const pending = submit().id;
    const declined = submit().id;
    const withdrawn = submit().id;
    const removed = published();
    expect(call('withdraw', author, { id: withdrawn }).status).toBe(200);
    expect(decide(declined, 'decline', 'private reason', NOW + DAY).status).toBe(200);
    const present = (id: string) => !!db.prepare('SELECT id FROM discussion_notes WHERE id=?').get(id);
    expireNotes(sql, NOW + 30 * DAY - 1);
    expect(present(withdrawn)).toBe(true);
    expireNotes(sql, NOW + 30 * DAY);
    expect(present(withdrawn)).toBe(false);
    expect(present(declined)).toBe(true);
    expireNotes(sql, NOW + 31 * DAY);
    expect(present(declined)).toBe(false);
    expect(decide(removed, 'remove', 'private reason', NOW + 31 * DAY).status).toBe(200);
    expireNotes(sql, NOW + 60 * DAY - 1);
    expect(present(pending)).toBe(true);
    expireNotes(sql, NOW + 60 * DAY);
    expect(present(pending)).toBe(false);
    expect(present(removed)).toBe(true);
    expireNotes(sql, NOW + 61 * DAY);
    expect(present(removed)).toBe(false);
    expireNotes(sql, NOW + 1000 * DAY);
    expect(ids(mine())).toEqual([parent]);
    expect(thread(child).body.note).toMatchObject({ id: parent, replies: [{ id: child }] });
    expect(list('review', editor, {}).notes).toEqual([]);
  });
});

describe('paper context and structured sources', () => {
  const sections = papers.find(p => p.id === PAPER)!.sections;
  const otherSection = papers.find(p => p.id === OTHER)!.sections.find(section => !sections.includes(section));
  const context = {
    section: sections[0],
    locator: 'Figure 3, panel A'.padEnd(160, 'a'),
    links: ['paper', 'data', 'code', 'other'].map(type => 'https://example.test/' + type),
    sources: [{ type: 'paper', label: 'x'.repeat(100) }, { type: 'data', label: 'Table 2' },
      { type: 'code', label: 'Analysis' }, { type: 'other', label: '' }],
  };

  it('preserves paper context and evidence order for roots and replies through approval and direct links', () => {
    const root = submit(context);
    expect(root).toMatchObject(context);
    expect(mine()[0]).toMatchObject(context);
    expect(list('review', editor).notes[0]).toMatchObject(context);
    expect(decide(root.id).status).toBe(200);
    const replyContext = { ...context, section: sections[1], locator: 'Table 4', parent: root.id };
    const reply = submit(replyContext, viewer);
    expect(reply).toMatchObject(replyContext);
    expect(mine(viewer)[0]).toMatchObject(replyContext);
    expect(list('review', editor).notes[0]).toMatchObject(replyContext);
    expect(decide(reply.id).status).toBe(200);
    expect(list().notes[0]).toMatchObject({
      section: context.section, locator: context.locator, sourceCount: 4, links: [], responseCount: 1,
    });
    expect(list().notes[0]).not.toHaveProperty('sources');
    expect(list().notes[0]).not.toHaveProperty('replies');
    expect(thread(reply.id).body.note).toMatchObject({ ...context, replies: [replyContext] });
    const simple = submit({ locator: '  ', sources: [{ type: 'code' }] });
    expect(simple).toMatchObject({ sources: [{ type: 'code', label: '' }] });
    expect(simple).not.toHaveProperty('locator');
    expect(simple).not.toHaveProperty('section');
  });

  it('publishes a related research note with labelled supporting tables only after moderation', () => {
    const fields = {kind:'context', title:'A related study', section:sections[0],
      links:['https://example.test/note', 'https://example.test/table'],
      sources:[{type:'note',label:'Research note'}, {type:'data',label:'Supporting tables'}]};
    const note = submit(fields);
    expect(list().notes).toEqual([]);
    expect(decide(note.id).status).toBe(200);
    expect(list().notes[0]).toMatchObject({title:fields.title,sourceCount:2,verified:false});
    expect(thread(note.id).body.note).toMatchObject({...fields,verified:false});
  });

  it('requires a section of this paper and one valid source per link when labels are supplied', () => {
    expect(otherSection).toBeTruthy();
    const root = published();
    for (const parent of [undefined, root]) {
      for (const extra of [
        { section: otherSection }, { section: 'unlisted' }, { section: '' }, { section: null }, { section: 30 },
        { locator: 'x'.repeat(161) }, { locator: 'a\nb' }, { locator: true }, { locator: '\u0000' },
        { sources: [] }, { sources: [{ type: 'data' }], links: [] }, { sources: [{ type: 'code' }, { type: 'data' }] },
        { sources: {} }, { sources: null }, { sources: [null] }, { sources: ['paper'] }, { sources: [{}] },
        { sources: [{ type: 'badge' }] }, { sources: [{ type: 'code', label: 'x'.repeat(101) }] },
        { sources: [{ type: 'code', label: 'A\nB' }] }, { sources: [{ type: 'other', label: 123 }] },
        { sources: [{ type: 'paper', verified: true }] }, { sources: [{ type: 'paper', url: 'https://other.test' }] },
      ]) {
        expect(call('submit', viewer, payload(viewer, { parent, ...extra })), JSON.stringify(extra)).toMatchObject({ status: 400 });
      }
    }
    expect(mine(viewer)).toEqual([]);
  });

  it('binds the idempotency key to the section, locator, evidence types and labels', () => {
    const input = payload(author, context);
    const first = call('submit', author, input);
    expect(first.status).toBe(200);
    expect(call('submit', author, input)).toEqual(first);
    for (const extra of [
      { section: sections[1] }, { section: undefined }, { locator: 'Fig. 2' }, { locator: undefined },
      { sources: undefined }, { sources: context.sources.toReversed() },
      { sources: context.sources.map(source => ({ ...source, label: 'Alternative label' })) },
      { sources: context.sources.map(source => ({ ...source, type: 'paper' })) },
    ]) expect(call('submit', author, { ...input, ...extra })).toMatchObject({ status: 409, body: { error: 'key_reused' } });
    expect(mine()).toHaveLength(1);
  });
});
