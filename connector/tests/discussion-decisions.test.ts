// Who moderated what, and who may not. Real SQL in an isolated memory database.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { expireNotes, notes } from '../src/discussion/notes';
import type { Actor, Result } from '../src/discussion/types';

const NOW = Date.UTC(2026, 11, 1);
const DAY = 86_400_000;
const PAPER = 'OI-RES-003';
const reader: Actor = { id: 1001, login: 'reader', moderator: false, remembered: false };
const first: Actor = { id: 1003, login: 'first-moderator', moderator: true, remembered: false };
const second: Actor = { id: 1004, login: 'second-moderator', moderator: true, remembered: false };
const third: Actor = { id: 1005, login: 'third-moderator', moderator: true, remembered: false };

type Input = Record<string, unknown>;
type Note = Input & { id: string; replies?: Note[] };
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
function submit(user: Actor, parent?: string): string {
  const result = call('submit', user, {
    paper: PAPER, kind: 'question', title: 'A title', body: 'PRIVATE BODY', links: [], ...(parent ? { parent } : {}),
    key: crypto.randomUUID(), consent: true, showOrcid: false, expectedLogin: user.login,
  });
  expect(result.status, JSON.stringify(result.body)).toBe(200);
  return (result.body.note as Note).id;
}
const decide = (user: Actor, id: string, action: string, now = NOW) =>
  call('moderate', user, { id, action, ...(['decline', 'remove'].includes(action) ? { reason: 'PRIVATE REASON' } : {}) }, now);
const status = (id: string) => db.prepare('SELECT status, verified FROM discussion_notes WHERE id=?').get(id);
const log = () => db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='discussion_decisions'").get()!.n
  ? db.prepare('SELECT * FROM discussion_decisions ORDER BY id').all() : [];

describe('the decision record', () => {
  it('records each successful decision with both accounts, so independence can be shown later', () => {
    const id = submit(reader);
    expect(decide(first, id, 'publish').status).toBe(200);
    expect(decide(second, id, 'verify', NOW + 1).status).toBe(200);
    expect(decide(second, id, 'unverify', NOW + 2).status).toBe(200);
    expect(decide(first, id, 'remove', NOW + 3).status).toBe(200);
    const declined = submit(reader);
    expect(decide(second, declined, 'decline', NOW + 4).status).toBe(200);
    const row = { paper: PAPER, parent: null, author: reader.id };
    expect(log()).toEqual([
      { id: 1, decided: NOW, action: 'publish', note: id, ...row, moderator: first.id },
      { id: 2, decided: NOW + 1, action: 'verify', note: id, ...row, moderator: second.id },
      { id: 3, decided: NOW + 2, action: 'unverify', note: id, ...row, moderator: second.id },
      { id: 4, decided: NOW + 3, action: 'remove', note: id, ...row, moderator: first.id },
      { id: 5, decided: NOW + 4, action: 'decline', note: declined, ...row, moderator: second.id },
    ]);
  });

  it('records every response closed by removing its opener', () => {
    const root = submit(reader);
    decide(first, root, 'publish');
    const shown = submit(reader, root);
    decide(first, shown, 'publish');
    const waiting = submit(reader, root);
    const declined = submit(reader, root);
    decide(first, declined, 'decline');
    const before = log().length;
    expect(decide(second, root, 'remove').status).toBe(200);
    const added = log().slice(before);
    expect(added[0]).toMatchObject({ action: 'remove', note: root, moderator: second.id });
    expect(added.slice(1).map(r => [r.action, r.note, r.parent]).sort()).toEqual(
      [shown, waiting].map(id => ['remove_with_thread', id, root]).sort());
  });

  it('records nothing for refused, repeated or malformed decisions, or for a withdrawal', () => {
    const own = submit(first);
    const id = submit(reader);
    for (const [user, note, action] of [[first, own, 'publish'], [first, id, 'verify'], [first, id, 'erase'], [first, 'bad', 'publish'],
      [first, crypto.randomUUID(), 'publish'], [reader, id, 'publish']] as const) {
      expect(decide(user, note, action).status).toBeGreaterThanOrEqual(400);
    }
    expect(call('moderate', first, { id, action: 'decline' }).status).toBe(400);
    expect(call('withdraw', reader, { id }).status).toBe(200);
    expect(log()).toEqual([]);
  });

  it('keeps no text, handle or private reason, and separates note cleanup from audit policy', () => {
    const id = submit(reader);
    expect(decide(first, id, 'decline').status).toBe(200);
    expireNotes(sql, NOW + 31 * DAY);
    expect(status(id)).toBeUndefined();
    expect(log()).toMatchObject([{ note: id, action: 'decline', moderator: first.id }]);
    expect(JSON.stringify(log())).not.toMatch(/PRIVATE|A title|first-moderator|reader/);
  });

  it('refuses to change or delete a row', () => {
    decide(first, submit(reader), 'publish');
    for (const query of ['UPDATE discussion_decisions SET moderator=1', 'DELETE FROM discussion_decisions']) {
      expect(() => db.prepare(query).run()).toThrow(/append-only/);
    }
    expect(log()).toMatchObject([{ moderator: first.id }]);
  });

  it('undoes the decision if its record cannot be written', () => {
    decide(first, submit(reader), 'publish');
    const id = submit(reader);
    db.exec("CREATE TRIGGER broken BEFORE INSERT ON discussion_decisions BEGIN SELECT RAISE(ABORT, 'disk full'); END");
    expect(() => decide(first, id, 'publish')).toThrow('disk full');
    expect(status(id)).toMatchObject({ status: 'pending' });
  });

  it('is never returned by a public or private read', () => {
    const id = submit(reader);
    decide(first, id, 'publish');
    for (const [route, user] of [['notes', null], ['thread', null], ['thread', first], ['mine', reader], ['review', second]] as const) {
      const body = JSON.stringify(call(route, user, route === 'thread' ? { paper: PAPER, id } : { paper: PAPER }).body);
      expect(body).not.toContain(first.login);
      // A random UUID or timestamp can include the digits of an example account ID.
      JSON.parse(body, (_key, value) => { expect(value).not.toBe(first.id); return value; });
    }
  });
});

describe('moderators in threads they opened', () => {
  function ownThread() {
    const root = submit(first);
    expect(decide(second, root, 'publish').status).toBe(200);
    return root;
  }

  it('cannot publish, decline, remove, check or uncheck a response, even after a username change', () => {
    const root = ownThread();
    const waiting = submit(reader, root);
    const shown = submit(reader, root);
    expect(decide(second, shown, 'publish').status).toBe(200);
    const checked = submit(reader, root);
    expect(decide(second, checked, 'publish').status).toBe(200);
    expect(decide(second, checked, 'verify').status).toBe(200);
    const before = log().length;
    for (const user of [first, { ...first, login: 'renamed' }]) {
      for (const [id, action] of [[waiting, 'publish'], [waiting, 'decline'], [shown, 'verify'], [shown, 'remove'], [checked, 'unverify']] as const) {
        expect(decide(user, id, action)).toMatchObject({ status: 403, body: { error: 'own_thread' } });
      }
    }
    expect([waiting, shown, checked].map(status)).toMatchObject([
      { status: 'pending' }, { status: 'published', verified: 0 }, { status: 'published', verified: 1 },
    ]);
    expect(log()).toHaveLength(before);
    expect(decide(second, waiting, 'decline').status).toBe(200);
    expect(decide(second, shown, 'verify').status).toBe(200);
  });

  it('cannot close other people’s responses by removing their own opener', () => {
    const root = ownThread();
    const response = submit(reader, root);
    expect(decide(second, response, 'publish').status).toBe(200);
    expect(decide(first, root, 'remove')).toMatchObject({ status: 403, body: { error: 'self_moderate' } });
    expect(status(response)).toMatchObject({ status: 'published' });
  });

  it('cannot decline or remove their own contribution, but can withdraw it', () => {
    const id = submit(first);
    expect(decide(first, id, 'decline')).toMatchObject({ status: 403, body: { error: 'self_moderate' } });
    expect(call('withdraw', first, { id }).status).toBe(200);
  });

  it('needs a third moderator when one responds to another', () => {
    const root = ownThread();
    const response = submit(second, root);
    expect(decide(first, response, 'publish')).toMatchObject({ status: 403, body: { error: 'own_thread' } });
    expect(decide(second, response, 'publish')).toMatchObject({ status: 403, body: { error: 'self_publish' } });
    expect(decide(third, response, 'publish').status).toBe(200);
  });

  it('marks the thread for its opener only, so the page can hide the controls', () => {
    const root = ownThread();
    const response = submit(reader, root);
    const queue = (user: Actor) => (call('review', user, { paper: PAPER }).body.notes as Note[])[0];
    expect(queue(first)).toMatchObject({ id: response, isAuthor: false, ownThread: true });
    expect(queue(second)).not.toHaveProperty('ownThread');
    const thread = (user: Actor | null) => call('thread', user, { paper: PAPER, id: root }).body.note as Note;
    expect(thread(first)).toHaveProperty('ownThread', true);
    for (const user of [second, reader, null]) expect(thread(user)).not.toHaveProperty('ownThread');
  });
});

describe('continuing conflicts and accurate decisions', () => {
  it('prevents a renamed or promoted opener deciding after deletion of the private note and independent of the decision log', () => {
    const root = submit(reader);
    const ok = (result: Result) => expect(result.status).toBe(200);
    ok(decide(first, root, 'publish'));
    const pending = submit(second, root);
    const shown = submit(second, root);
    ok(decide(first, shown, 'publish'));
    const checked = submit(second, root);
    ok(decide(first, checked, 'publish'));
    ok(decide(first, checked, 'verify'));
    ok(call('withdraw', reader, { id: root }));
    const later = NOW + 31 * DAY;
    expireNotes(sql, later);
    // A separate retention policy may delete the audit trail. It must never grant moderation rights.
    db.exec('DROP TABLE discussion_decisions');
    const opener = { ...reader, moderator: true, login: 'new-handle' };
    for (const [id, action] of [[pending, 'publish'], [pending, 'decline'], [shown, 'remove'], [shown, 'verify'], [checked, 'unverify']]) {
      expect(decide(opener, id, action, later)).toMatchObject({ status: 403, body: { error: 'own_thread' } });
    }
    expect(call('thread', opener, { id: shown, paper: PAPER }, later).body.note).toMatchObject({ ownThread: true });
    expect(call('review', opener, { paper: PAPER }, later).body.notes).toMatchObject([{ id: pending, ownThread: true }]);
    expect(call('mine', opener, { paper: PAPER }, later).body.notes).toEqual([]);
    expect(call('thread', null, { id: root, paper: PAPER }, later).body.note).not.toHaveProperty('ownThread');
    ok(decide(first, pending, 'publish', later));
    for (const id of [pending, shown, checked]) ok(call('withdraw', second, { id }, later));
    expect(status(root)).toBeUndefined();
    expect(db.prepare('SELECT * FROM discussion_thread_conflicts').all()).toHaveLength(0);
  });

  it('does not allow a self-uncheck or record repeated verification decisions', () => {
    const root = submit(first);
    decide(second, root, 'publish');
    decide(second, root, 'verify');
    expect(decide(first, root, 'unverify').status).toBe(403);
    expect(decide(second, root, 'verify').status).toBe(409);
    expect(decide(second, root, 'unverify').status).toBe(200);
    expect(decide(second, root, 'unverify').status).toBe(409);
    expect(log()).toHaveLength(3);
  });

  it('distinguishes the author of a checked response by account even after a rename', () => {
    const root = submit(reader);
    decide(first, root, 'publish');
    const response = submit(second, root);
    decide(first, response, 'publish');
    decide(first, response, 'verify');
    const child = (user: Actor | null) => (call('thread', user, { paper: PAPER, id: root }).body.note as Note).replies![0];
    expect(child({ ...second, login: 'renamed' })).toMatchObject({ isAuthor: true });
    expect(child({ ...third, login: second.login }).isAuthor).not.toBe(true);
    expect(child(null)).not.toHaveProperty('isAuthor');
    expect(decide(second, response, 'unverify').status).toBe(403);
    expect(decide(second, root, 'remove').status).toBe(403);
    expect(decide(first, root, 'remove').status).toBe(200);
  });
});

it('drops the conflict marker when the last pending response expires', () => {
  const root = submit(reader);
  decide(first, root, 'publish');
  submit(second, root);
  call('withdraw', reader, {id: root});
  expireNotes(sql, NOW + 30 * DAY);
  expect(db.prepare('SELECT root, opener FROM discussion_thread_conflicts').all()).toEqual([{ root, opener: reader.id }]);
  expect(call('thread', null, { id:root, paper:PAPER }, NOW + 30 * DAY).status).toBe(404);
  expireNotes(sql, NOW + 60 * DAY);
  expect(db.prepare('SELECT * FROM discussion_thread_conflicts').all()).toEqual([]);
  expect(status(root)).toBeUndefined();
});

it('cannot approve a response when the opener identity is unavailable', () => {
  const root = submit(reader);
  decide(first, root, 'publish');
  const reply = submit(second, root);
  call('withdraw', reader, { id: root });
  expireNotes(sql, NOW + 31 * DAY);
  db.prepare('DELETE FROM discussion_thread_conflicts WHERE root=?').run(root);
  expect(decide(first, reply, 'publish', NOW + 31 * DAY).status).toBe(403);
  expect(status(reply)).toMatchObject({status:'pending'});
});
