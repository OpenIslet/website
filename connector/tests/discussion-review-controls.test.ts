// End-to-end decision paths through in-memory SQLite with a synthetic GitHub source.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeDiscussionFixture } from './discussion-fixture';
import { notes } from '../src/discussion/notes';
import { syncPaper } from '../src/discussion/github-sync';
import { discussionURL } from '../src/discussion/github-store';
import type { Remote, RemoteComment, Target } from '../src/discussion/github-types';
import type { Actor } from '../src/discussion/types';

const target: Target = {
  paper: 'OI-RES-003', owner: 'example', repo: 'example-discussion', repositoryId: 33,
  discussionId: 'D_test', number: 6, botLogin: 'example-app[bot]',
};
const paper = target.paper;
const reader = (id: number): Actor => ({ id, login: 'user-' + id, moderator: false, remembered: false });
const owner: Actor = { ...reader(303), moderator: true, owner: true };
const ordinary: Actor = { ...owner, owner: false };
const editor: Actor = { ...reader(304), moderator: true };
type Fields = Record<string, unknown>;
type Entry = { id: string; revision?: string; replies?: Entry[]; ownerReviewed?: boolean };
let app: ReturnType<typeof makeDiscussionFixture>;
let comments: RemoteComment[];
beforeEach(() => { app = makeDiscussionFixture(); comments = []; });
afterEach(() => app.close());

const run = (actor: Actor | null, route: string, body: Fields = {}) => app.storage.transactionSync(
  () => notes(app.sql, actor, route, body, app.now(), { targets: [target] }));
const offer = (actor: Actor, extras: Fields = {}) => run(actor, 'submit', {
  paper, title: 'Sample layout', body: 'Here is my example.', links: [], kind: 'context',
  key: crypto.randomUUID(), expectedLogin: actor.login, consent: true, showOrcid: false, ...extras,
});
const submit = (actor: Actor, extras: Fields = {}) => {
  const result = offer(actor, extras);
  expect(result.status).toBe(200);
  return result.body.note as Entry;
};
const decision = (actor: Actor, item: Entry, action = 'publish', extras: Fields = {}) =>
  run(actor, 'moderate', { id: item.id, action, ...(item.revision ? { revision: item.revision } : {}), ...extras });
const thread = (item: Entry) => run(null, 'thread', { paper, id: item.id }).body.note as Entry;
const waiting = () => run(owner, 'review').body.notes as Entry[];
const count = (source: number) => app.db.prepare(
  'SELECT count(*) AS n FROM discussion_notes n LEFT JOIN discussion_github g ON n.id=g.note WHERE coalesce(g.native,0)=?',
).get(source)?.n;
function github(actor: Actor, parent: string | null = null) {
  const n = comments.length + 1;
  const c: RemoteComment = {
    id: 'DC_' + n, url: discussionURL(target) + '#discussioncomment-' + n, login: actor.login, authorId: actor.id,
    body: '## Sample table\n\nExample text.\n\n/openislet share CC-BY-4.0',
    hidden: false, bot: false, parent,
  };
  comments.push(c);
  return c;
}
const remote: Remote = {
  snapshot: async () => comments.map(c => ({ ...c })),
};
const poll = () => syncPaper(app.storage, target, remote, [owner.id], app.now);

describe('explicitly configured owner', () => {
  it('requires a separate audited decision, shows the self-review and never grants self-verification', () => {
    const root = submit(owner, { placement: 'both' });
    expect(thread(root)).toBeUndefined();
    expect(waiting()).toMatchObject([{ id: root.id, isAuthor: true }]);
    expect(decision(ordinary, root).status).toBe(403);
    expect(decision({ ...owner, moderator: false }, root).status).toBe(403);
    expect(decision(ordinary, root, 'publish', { owner: true }).status).toBe(400);
    expect(decision(owner, root).status).toBe(200);
    expect(thread(root)).toMatchObject({ moderator: true, ownerReviewed: true, verified: false });
    for (const surface of [undefined, 'ORIGINS-001']) {
      expect(run(null, 'notes', { paper, surface }).body.notes).toMatchObject([{ id: root.id, ownerReviewed: true }]);
    }
    expect(decision(owner, root, 'verify').status).toBe(403);
    expect(decision(owner, root).status).toBe(409);
    expect(app.db.prepare('SELECT action,author,moderator FROM discussion_decisions').all())
      .toEqual([{ action: 'publish', author: owner.id, moderator: owner.id }]);
    expect(offer(ordinary, { ownerReviewed: true }).status).toBe(400);
    expect(offer(reader(1), { owner: true }).status).toBe(400);
  });

  it('preserves the normal conflict rule and gives the owner control over their thread without mislabelling readers', () => {
    const root = submit(owner);
    expect(decision(owner, root).status).toBe(200);
    const reply = submit(reader(55), { parent: root.id });
    const reply2 = submit(owner, { parent: root.id });
    expect(decision(ordinary, reply).status).toBe(403);
    expect(decision(owner, reply).status).toBe(200);
    expect(decision(owner, reply2).status).toBe(200);
    const children = thread(root).replies!;
    expect(children.find(c => c.id === reply.id)).not.toHaveProperty('ownerReviewed');
    expect(children.find(c => c.id === reply2.id)).toMatchObject({ ownerReviewed: true, verified: false });
    expect(run(owner, 'withdraw', { id: root.id }).status).toBe(200);
    expect(thread(root)).not.toHaveProperty('ownerReviewed');
    expect(thread(root).replies).toHaveLength(2);
  });

  it('distinguishes an explicit owner moderation decision from an author withdrawal', () => {
    const own = submit(owner);
    expect(decision(owner, own, 'decline', { reason: 'I will revise this.' }).status).toBe(200);
    const root = submit(reader(75));
    expect(decision(owner, root).status).toBe(200);
    const reply = submit(owner, { parent: root.id });
    expect(decision(owner, reply).status).toBe(200);
    expect(decision(ordinary, root, 'remove', { reason: 'Duplicate.' }).status).toBe(403);
    expect(decision(owner, root, 'remove').status).toBe(400);
    expect(decision(owner, root, 'remove', { reason: 'Duplicate.' }).status).toBe(200);
    expect(thread(root)).toBeUndefined();
    expect(app.db.prepare('SELECT action,note FROM discussion_decisions ORDER BY id').all())
      .toEqual([{ action: 'decline', note: own.id }, { action: 'publish', note: root.id },
        { action: 'publish', note: reply.id }, { action: 'remove', note: root.id },
        { action: 'remove_with_thread', note: reply.id }]);
  });

  it('changes the label on the canonical contribution only once a new GitHub version is approved', async () => {
    const c = github(owner);
    await poll();
    const [root] = waiting();
    expect(decision(owner, root).status).toBe(200);
    expect(thread(root)).toHaveProperty('ownerReviewed', true);
    c.body = c.body.replace('Example', 'Revised');
    await poll();
    expect(thread(root)).toHaveProperty('ownerReviewed', true);
    expect(decision(editor, waiting()[0]).status).toBe(200);
    expect(thread(root)).not.toHaveProperty('ownerReviewed');
    c.body = c.body.replace('Revised', 'Adjusted');
    await poll();
    expect(decision(owner, waiting()[0]).status).toBe(200);
    expect(thread(root)).toMatchObject({ ownerReviewed: true, body: 'Adjusted text.' });
  });
});

describe('separate intake budgets', () => {
  it.each([true, false])('bounds both sources without exhausting the other, GitHub first = %s', async githubFirst => {
    const web = () => {
      for (let i = 0; i < 100; i++) submit(reader(1000 + i));
      expect(offer(reader(1200)).status).toBe(429);
    };
    const imports = async () => {
      for (let i = 0; i < 101; i++) github(reader(5000 + i));
      await poll();
    };
    if (githubFirst) { await imports(); web(); } else { web(); await imports(); }
    expect(count(1)).toBe(100);
    expect(count(0)).toBe(100);
    app.advance(3_600_000);
    await poll();
    submit(reader(1200));
    expect(count(1)).toBe(101);
    expect(count(0)).toBe(101);
  });

  it('allows three pending replies per person and keeps other readers free to contribute', async () => {
    const source = github(reader(20));
    await poll();
    const [root] = waiting();
    expect(decision(owner, root).status).toBe(200);
    for (let i = 0; i < 25; i++) github(reader(40 + i % 3), source.id);
    await poll();
    expect(waiting()).toHaveLength(9);
    expect(offer(reader(40), { parent: root.id }).status).toBe(429);
    const other = submit(reader(90), { parent: root.id });
    expect(decision(owner, other).status).toBe(200);
    expect(thread(root).replies).toHaveLength(1);
  });

  it('allows editing one of 25 approved responses without creating a 26th slot', async () => {
    const source = github(reader(20));
    await poll();
    const [root] = waiting();
    expect(decision(owner, root).status).toBe(200);
    const reply = github(reader(40), source.id);
    await poll();
    expect(decision(owner, waiting()[0]).status).toBe(200);
    for (let i = 0; i < 24; i++) expect(decision(owner, submit(reader(60 + i), { parent: root.id })).status).toBe(200);
    reply.body = reply.body.replace('Example', 'Revised');
    await poll();
    expect(decision(owner, waiting()[0]).status).toBe(200);
    expect(thread(root).replies).toHaveLength(25);
    expect(offer(reader(90), { parent: root.id }).status).toBe(429);
  });
});
