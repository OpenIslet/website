// Synthetic software examples and in-memory SQL only.
import { createHash, randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COOKIE, PREFIX } from '../src/discussion/http';
import { DiscussionRoom } from '../src/discussion/room';
import { expireProposals, proposals } from '../src/discussion/proposals';
import { notes } from '../src/discussion/notes';
import type { Actor } from '../src/discussion/types';
import { makeDiscussionFixture } from './discussion-fixture';

const author: Actor = { id: 101, login: 'test-reader', orcid: '0000-0000-0000-0001', moderator: false, remembered: false };
const other: Actor = { id: 102, login: 'test-visitor', moderator: false, remembered: false };
const mod: Actor = { id: 103, login: 'test-editor', moderator: true, remembered: false };
const NOW = Date.UTC(2026, 11, 23);
const HOUR = 3600_000;
const DAY = 24 * HOUR;
type Input = Record<string, unknown>;
let app: ReturnType<typeof makeDiscussionFixture>;

beforeEach(() => { app = makeDiscussionFixture(); });
afterEach(() => { app.close(); });

const draft = (actor = author) => ({
  title: 'A clearer shortcut', summary: 'A shortcut could make reading easier.',
  steps: 'Show a short label.\nCheck where the reader clicks.',
  links: ['https://example.org/mockups'], test: 'Check whether the keyboard reaches the link.',
  expectedLogin: actor.login, showOrcid: false, consent: true, key: crypto.randomUUID(),
});
const run = (actor: Actor | null, route: string, body: Input = {}, now = NOW, closeDays?: string) =>
  app.storage.transactionSync(() => proposals(app.sql, actor, route, body, now, closeDays));
const send = (actor = author, now = NOW) => {
  const result = run(actor, 'propose', draft(actor), now);
  expect(result.status).toBe(200);
  return (result.body.proposal as { id: string }).id;
};
const list = (actor = mod, body: Input = {}, mine = false, now = NOW) =>
  run(actor, mine ? 'my-proposals' : 'proposal-review', body, now).body.proposals as Input[];

describe('legacy proposal storage (no website route)', () => {
  it.each(['propose', 'my-proposals', 'proposal-review', 'decide-proposal', 'withdraw-proposal'])(
    'requires a valid authenticated numeric identity for %s', route => {
      for (const actor of [null, { ...author,id:0 }, { ...author,id:Number.MAX_SAFE_INTEGER + 1 }]) {
        expect(run(actor, route).status).toBe(401);
      }
    });

  it('limits the queue to moderators and the author view to the signed-in account', () => {
    const id = send();
    expect(run(other,'proposal-review').status).toBe(403);
    expect(run(other,'decide-proposal',{ id,action:'accept' }).status).toBe(403);
    expect(run(other,'withdraw-proposal',{ id }).status).toBe(404);
    expect(run(other,'my-proposals',{ author:author.id }).status).toBe(400);
    expect(list(other,{},true)).toEqual([]);
    expect(list(author,{},true)).toMatchObject([{ id,isAuthor:true,status:'pending' }]);
    expect(list()).toMatchObject([{ id,isAuthor:false,status:'pending' }]);
    expect(Object.keys(list()[0]).sort()).toEqual(
      ['created','expiresAt','id','isAuthor','links','login','ocp','status','steps','summary','test','title']);
  });

  it('numbers only successful private submissions across authors and keeps the number on retries and decisions', () => {
    const input = draft();
    for (const extra of [{ ocp:'OCP-0088' },{ serial:88 },{ consent:false }]) {
      expect(run(author,'propose',{ ...input,...extra }).status).toBe(400);
    }
    const first = run(author,'propose',input);
    const { id } = first.body.proposal as Input;
    expect(first.body.proposal).toMatchObject({ ocp:'OCP-0001',status:'pending' });
    expect(run(author,'propose',input)).toEqual(first);
    expect(run(author,'propose',{ ...input,title:'Different' }).status).toBe(409);
    expect(run(other,'propose',{ ...draft(other),key:input.key }).body.proposal)
      .toMatchObject({ ocp:'OCP-0002' });
    expect(list(author,{},true)).toMatchObject([{ id,ocp:'OCP-0001' }]);
    expect(list(other,{},true)).toMatchObject([{ ocp:'OCP-0002' }]);
    expect(list().map(row=>row.ocp).sort()).toEqual(['OCP-0001','OCP-0002']);
    expect(run(mod,'decide-proposal',{ id:'OCP-0001',action:'accept' }).status).toBe(400);
    expect(run(author,'withdraw-proposal',{ id:'OCP-0001' }).status).toBe(400);
    expect(run(mod,'decide-proposal',{ id,action:'accept',ocp:'OCP-0001' }).status).toBe(400);
    const accepted = { id,ocp:'OCP-0001',status:'accepted' };
    expect(run(mod,'decide-proposal',{ id,action:'accept' }).body.proposal).toMatchObject(accepted);
    expect(run(author,'propose',input).body.proposal).toMatchObject(accepted);
    expect(list(mod,{status:'accepted'})).toMatchObject([accepted]);
    expect(run(author,'withdraw-proposal',{ id }).body.proposal).toMatchObject({ id,ocp:'OCP-0001',status:'withdrawn' });
    expect(list(author,{},true)).toMatchObject([{ id,ocp:'OCP-0001',status:'withdrawn' }]);
  });

  it('backfills old proposals once in creation and UUID order, including ties', () => {
    const ids = [send(author,NOW+1),send(other,NOW),send(author,NOW)];
    // Simulate an inbox created before OCP numbering.
    app.db.exec('DROP TRIGGER IF EXISTS origins_assign_number; DROP TRIGGER IF EXISTS origins_clear_number; ' +
      'DROP TABLE IF EXISTS origins_proposal_numbers');
    const expected = [...ids.slice(1).sort(),ids[0]].map((id,i)=>({ id,ocp:'OCP-000'+(i+1) }));
    expect(list()).toMatchObject(expected);
    expect(list()).toMatchObject(expected);
    expect(run(other,'propose',draft(other),NOW+2).body.proposal).toMatchObject({ ocp:'OCP-0004' });
    expect(list().slice(0,3)).toMatchObject(expected);
  });

  it('purges the private UUID mapping on expiry without reusing numbers even after an empty inbox', () => {
    const pending=send(), declined=send(), closed=send();
    run(mod,'decide-proposal',{ id:declined,action:'decline',reason:'Duplicate' });
    run(mod,'decide-proposal',{ id:closed,action:'accept' });
    expect(run(mod,'decide-proposal',{ id:closed,action:'close' },NOW,'30').body.proposal)
      .toMatchObject({ id:closed,ocp:'OCP-0003',status:'closed' });
    expireProposals(app.sql,NOW+30*DAY);
    expect(app.db.prepare('SELECT proposal_id FROM origins_proposal_numbers').all()).toEqual([{ proposal_id:pending }]);
    expireProposals(app.sql,NOW+60*DAY);
    expect(app.db.prepare('SELECT * FROM origins_proposal_numbers').all()).toEqual([]);
    expect(run(author,'propose',draft(),NOW+60*DAY).body.proposal).toMatchObject({ ocp:'OCP-0004' });
  });

  it('rolls back the submission if allocating its number fails', () => {
    expireProposals(app.sql,NOW);
    app.db.exec("CREATE TRIGGER fail_number BEFORE INSERT ON origins_proposal_numbers BEGIN SELECT RAISE(ABORT,'Failed'); END");
    const input = draft();
    expect(() => run(author,'propose',input)).toThrow();
    expect(app.db.prepare('SELECT * FROM origins_proposals').all()).toEqual([]);
    app.db.exec('DROP TRIGGER fail_number');
    expect(run(author,'propose',input).body.proposal).toMatchObject({ ocp:'OCP-0001' });
  });

  it('grows beyond four digits without wrapping or truncating the reference', () => {
    send();
    app.db.exec("UPDATE sqlite_sequence SET seq=9999 WHERE name='origins_proposal_numbers'");
    expect(run(author,'propose',draft()).body.proposal).toMatchObject({ ocp:'OCP-10000' });
  });

  it('keeps acceptance private, logs one decision, never posts a comment and permits a later withdrawal', () => {
    const id = send();
    const accept = () => run(mod, 'decide-proposal', { id,action:'accept' });
    expect(accept().body.proposal).toMatchObject({ id,status:'accepted' });
    expect(accept().status).toBe(409);
    expect(run(mod,'decide-proposal',{ id,action:'decline',reason:'Changed my mind' }).status).toBe(409);
    expect(list()).toHaveLength(0);
    expect(list(mod,{status:'accepted'})).toMatchObject([{ id,status:'accepted' }]);
    expect(list(author,{},true)).toMatchObject([{ id,status:'accepted' }]);
    expect(app.db.prepare('SELECT action,note,paper,author,moderator FROM discussion_decisions').all())
      .toEqual([{ action:'accept_proposal',note:id,paper:'T1D-ORIGINS',author:author.id,moderator:mod.id }]);
    const paper = 'OI-RES-003';
    expect(notes(app.sql,null,'thread',{ paper,id },NOW).status).toBe(404);
    expect(notes(app.sql,null,'counts',{ paper },NOW).body).toEqual({ threads:0,responses:0 });
    expect(notes(app.sql,mod,'review',{},NOW).body.notes).toEqual([]);
    expect(app.db.prepare('SELECT * FROM discussion_github').all()).toEqual([]);
    expect(app.calls).toHaveLength(0);
    expect(run(author,'withdraw-proposal',{ id }).body.proposal).toMatchObject({ status:'withdrawn' });
    expect(list(mod,{status:'accepted'})).toEqual([]);
    expect(accept().status).toBe(409);
  });

  it('does not permit self-decisions after profile changes or a promotion', () => {
    const id = send();
    const promoted = { ...author, login:'different', moderator:true };
    expect(list(promoted)).toMatchObject([{ isAuthor:true }]);
    for (const decision of [{ action:'accept' }, { action:'decline',reason:'No longer relevant' }]) {
      expect(run(promoted,'decide-proposal',{ id,...decision }).status).toBe(403);
    }
    expect(run(promoted,'withdraw-proposal',{ id }).status).toBe(200);
    expect(run(mod,'decide-proposal',{ id,action:'accept' }).status).toBe(409);
  });

  it('shows pending expiry, requires a separate owner decision and records it without making a public entry', () => {
    const owner: Actor = { ...mod, owner: true };
    const id = send(owner);
    const expiresAt = new Date(NOW + 60 * DAY).toISOString();
    expect(list(owner)).toMatchObject([{ id, isAuthor: true, expiresAt }]);
    expect(list(owner, {}, true)).toMatchObject([{ id, expiresAt }]);
    expect(run(mod, 'decide-proposal', { id, action: 'accept' }).status).toBe(403);
    expect(run(mod, 'decide-proposal', { id, action: 'accept', owner: true }).status).toBe(400);
    expect(run(owner, 'decide-proposal', { id, action: 'accept' }).status).toBe(200);
    expect(list(owner, {}, true)[0]).not.toHaveProperty('expiresAt');
    expect(app.db.prepare('SELECT action,note,paper,author,moderator FROM discussion_decisions').all())
      .toEqual([{ action:'accept_proposal',note:id,paper:'T1D-ORIGINS',author:owner.id,moderator:owner.id }]);
    expect(notes(app.sql, null, 'thread', { paper: 'OI-RES-003', id }, NOW).status).toBe(404);
  });

  it('discloses self-acceptance by numeric author and reviewer even after roles and logins change', () => {
    const owner: Actor = { ...mod, owner: true };
    const input = draft(owner);
    const submitted = run(owner, 'propose', input).body.proposal as Input;
    const id = submitted.id;
    expect(submitted).not.toHaveProperty('ownerReviewed');
    expect(run(owner, 'decide-proposal', { id, action:'accept', ownerReviewed:true }).status).toBe(400);
    const accepted = run(owner, 'decide-proposal', { id, action:'accept' });
    expect(accepted.body.proposal).toMatchObject({ id, status:'accepted', ownerReviewed:true });
    expect(run(owner, 'propose', input).body.proposal).toHaveProperty('ownerReviewed', true);

    const formerOwner = { ...mod, login:'changed', moderator:false };
    const successor = { ...other, login:owner.login, moderator:true };
    expect(list(formerOwner, {}, true)).toMatchObject([{ id, ownerReviewed:true, isAuthor:true }]);
    expect(list(successor, { status:'accepted' })).toMatchObject([{ id, ownerReviewed:true, isAuthor:false }]);
    expect(run(formerOwner, 'withdraw-proposal', { id }).body.proposal).not.toHaveProperty('ownerReviewed');
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([]);
  });

  it('does not label an independent acceptance when the author later becomes the sole maintainer', () => {
    const id = send();
    const decision = run(mod, 'decide-proposal', { id, action:'accept' });
    expect(decision.body.proposal).not.toHaveProperty('ownerReviewed');
    const promoted = { ...author, moderator:true, owner:true };
    expect(list(promoted, {}, true)[0]).not.toHaveProperty('ownerReviewed');
    expect(list(promoted, { status:'accepted' })[0]).not.toHaveProperty('ownerReviewed');
  });

  it('refuses closing by default, keeping accepted work available for withdrawal', () => {
    const id = send();
    expect(run(mod, 'decide-proposal', { id, action:'accept' }).status).toBe(200);
    expect(run(mod, 'decide-proposal', { id, action:'close' }).status).toBe(400);
    expect(run(mod, 'decide-proposal', { id, action:'close', retentionDays:1 }).status).toBe(400);
    for (const flag of ['', 'true', '1', '30 ', '030', '31', '365']) {
      expect(run(mod, 'decide-proposal', { id, action:'close' }, NOW, flag).status).toBe(400);
      const result = run(mod, 'proposal-review', { status:'accepted' }, NOW, flag);
      expect((result.body.proposals as Input[])[0]).not.toHaveProperty('canClose');
    }
    const later = NOW + 61 * DAY;
    expect(list(mod, { status:'accepted' }, false, later)).toMatchObject([{ id, status:'accepted' }]);
    expect(app.db.prepare('SELECT action FROM discussion_decisions').all()).toEqual([{ action:'accept_proposal' }]);
    expect(run(author, 'withdraw-proposal', { id }, later).body.proposal).toMatchObject({ id, status:'withdrawn' });
  });

  it('only closes an accepted proposal once, recording the deadline from closure, even if disabled later', () => {
    const input = draft();
    const id = (run(author, 'propose', input).body.proposal as Input).id;
    const close = { id, action:'close' };
    expect(run(mod, 'decide-proposal', close, NOW, '30').status).toBe(409);
    const accepted = run(mod, 'decide-proposal', { id, action:'accept' }, NOW, '30');
    expect(accepted.body.proposal).toHaveProperty('canClose', true);
    const at = NOW + 5 * DAY;
    expect(run(author, 'decide-proposal', close, at, '30').status).toBe(403);
    expect(run(mod, 'decide-proposal', { ...close, reason:'No' }, at, '30').status).toBe(400);
    expect(run(mod, 'decide-proposal', { ...close, retentionDays:1 }, at, '30').status).toBe(400);
    const expiry = at + 30 * DAY;
    const closed = { id, status:'closed', expiresAt:new Date(expiry).toISOString() };
    expect(run(mod, 'decide-proposal', close, at, '30').body.proposal).toMatchObject(closed);
    for (const action of [close, { id, action:'accept' }, { id, action:'decline', reason:'No' }]) {
      expect(run(mod, 'decide-proposal', action, at, '30').status).toBe(409);
    }
    expect(run(author, 'withdraw-proposal', { id }, at, '30').status).toBe(409);
    expect(run(author, 'propose', input, at).body.proposal).toMatchObject(closed);
    expect(list(mod, { status:'accepted' }, false, at)).toEqual([]);
    expect(list(mod, {}, false, at)).toEqual([]);
    expect(list(other, {}, true, at)).toEqual([]);
    expect(list(author, {}, true, expiry - 1)).toMatchObject([closed]);
    expect(list(author, {}, true, expiry)).toEqual([]);
    expect(app.db.prepare('SELECT * FROM origins_closed_proposals').all()).toEqual([]);
    expect(app.db.prepare('SELECT action FROM discussion_decisions ORDER BY id').all())
      .toEqual([{ action:'accept_proposal' }, { action:'close_proposal' }]);
  });

  it('never closes a declined or withdrawn proposal and never treats a typed action as withdrawal', () => {
    const declined = send(), withdrawn = send(), pending = send();
    expect(run(mod, 'decide-proposal', { id:declined, action:'decline', reason:'No' }).status).toBe(200);
    expect(run(author, 'withdraw-proposal', { id:withdrawn }).status).toBe(200);
    for (const id of [declined, withdrawn]) {
      expect(run(mod, 'decide-proposal', { id, action:'close' }, NOW, '30').status).toBe(409);
    }
    expect(run(mod, 'decide-proposal', { id:pending, action:'withdraw' }, NOW, '30').status).toBe(400);
    expect(run(author, 'withdraw-proposal', { id:pending, action:'close' }, NOW, '30').status).toBe(400);
    expect(app.db.prepare('SELECT * FROM origins_closed_proposals').all()).toEqual([]);
  });

  it('requires the owner exception for self-closure and deletes the disclosure alongside expired text', () => {
    const owner: Actor = { ...mod, owner:true };
    const id = send(owner);
    expect(run(owner, 'decide-proposal', { id, action:'accept' }).status).toBe(200);
    const accepted = (who: Actor) => (run(who, 'proposal-review', { status:'accepted' }, NOW, '30')
      .body.proposals as Input[])[0];
    expect(accepted(mod)).not.toHaveProperty('canClose');
    expect(accepted(owner)).toHaveProperty('canClose', true);
    const close = { id, action:'close' };
    expect(run(mod, 'decide-proposal', close, NOW, '30').status).toBe(403);
    const result = run(owner, 'decide-proposal', close, NOW, '30');
    expect(result.body.proposal).toMatchObject({ id, status:'closed', ownerReviewed:true });
    expect(result.body.proposal).not.toHaveProperty('canClose');
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([{ proposal:id }]);
    expireProposals(app.sql, NOW + 30 * DAY);
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([]);
  });

  it('rolls back closure if the decision log cannot be written', () => {
    const id = send();
    run(mod, 'decide-proposal', { id, action:'accept' });
    app.db.exec("CREATE TRIGGER fail_close BEFORE INSERT ON discussion_decisions BEGIN SELECT RAISE(ABORT,'Failed'); END");
    expect(() => run(mod, 'decide-proposal', { id, action:'close' }, NOW, '30')).toThrow();
    expect(list(mod, { status:'accepted' })).toMatchObject([{ id, status:'accepted' }]);
    expect(app.db.prepare('SELECT * FROM origins_closed_proposals').all()).toEqual([]);
  });

  it('retains a legacy self-review label through simulated decision expiry only until the closed text expires', async () => {
    const owner: Actor = { ...mod, owner:true };
    const id = send(owner);
    expect(run(owner, 'decide-proposal', { id, action:'accept' }).status).toBe(200);
    // Simulate a database from before the independent disclosure marker existed.
    app.db.exec('DROP TABLE origins_owner_reviews');
    const at = NOW + 350 * DAY;
    const closed = run(owner, 'decide-proposal', { id, action:'close' }, at, '30');
    expect(closed.body.proposal).toMatchObject({ id, status:'closed', ownerReviewed:true });
    app.env.DISCUSSION_DECISION_DAYS = '365';
    await app.expire(NOW + 365 * DAY);
    expect(app.db.prepare('SELECT action FROM discussion_decisions').all()).toEqual([{ action:'close_proposal' }]);
    expect(list(owner, {}, true, app.now())).toMatchObject([{ id, status:'closed', ownerReviewed:true }]);
    await app.expire(at + 30 * DAY);
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([]);
    expect(list(owner, {}, true, app.now())).toEqual([]);
  });

  it('requires a bounded private decline reason and omits it from the decision log', () => {
    const id = send();
    const decline = (reason?: string) => run(mod,'decide-proposal',{ id,action:'decline',reason });
    for (const reason of [undefined,' ','\u200B','x'.repeat(501)]) expect(decline(reason).status).toBe(400);
    const reason = 'Please include a keyboard test.';
    expect(decline(reason).status).toBe(200);
    expect(list(author,{},true)).toMatchObject([{ status:'declined',reason }]);
    expect(list(other,{},true)).toEqual([]);
    expect(list()).toEqual([]);
    const log = JSON.stringify(app.db.prepare('SELECT * FROM discussion_decisions').all());
    expect(log).not.toContain(reason);
    expect(log).not.toContain(draft().title);
    expect(log).toContain('decline_proposal');
  });

  it('rolls the decision back when its private record cannot be written', () => {
    const id = send();
    app.db.exec('CREATE TABLE discussion_decisions (id INTEGER PRIMARY KEY, note TEXT)');
    expect(() => run(mod,'decide-proposal',{ id,action:'accept' })).toThrow();
    expect(list()).toMatchObject([{ id,status:'pending' }]);
  });

  it('requires explicit consent, an exact byline and verified optional ORCID credit', () => {
    const submit = (fields: Input) => run(author,'propose',{ ...draft(),...fields });
    expect(submit({ consent:false }).status).toBe(400);
    expect(submit({ consent:'true' }).status).toBe(400);
    expect(submit({ expectedLogin:other.login }).status).toBe(409);
    expect(submit({ showOrcid:true }).status).toBe(409);
    expect(submit({ expectedOrcid:author.orcid }).status).toBe(400);
    expect(submit({ showOrcid:true,expectedOrcid:'unverified' }).status).toBe(409);
    expect(submit({ showOrcid:true,expectedOrcid:author.orcid }).body.proposal).toMatchObject({ orcid:author.orcid });
    expect(submit({}).body.proposal).not.toHaveProperty('orcid');
  });

  it('bounds each field, rejects unknown fields, controls and empty-looking text', () => {
    const submit = (fields: Input) => run(author,'propose',{ ...draft(),...fields });
    const limits = { title:120,summary:1500,steps:6000,test:3000 };
    for (const [field,limit] of Object.entries(limits)) {
      for (const value of ['x'.repeat(limit + 1),null,'\u200B','b\u202Ee','\ud800']) {
        expect(submit({ [field]:value }).status).toBe(400);
      }
    }
    for (const patch of [{ title:'one\ntwo' },{ key:'invalid' },{ status:'accepted' },{ paper:'OI-RES-003' },
      { author:other.id },{ mirror:'https://example.org' }]) expect(submit(patch).status).toBe(400);
    expect(submit(Object.fromEntries(Object.entries(limits).map(([key,limit]) => [key,'x'.repeat(limit)]))).status).toBe(200);
  });

  it('requires one to four bounded HTTPS sources without credentials', () => {
    for (const links of [[],Array(5).fill('https://example.org'), [false], ['http://example.org'], ['javascript:alert(1)'],
      ['https://me@example.org'], ['https://me:password@example.org'], ['https://example.org/\\page'],
      ['https://example.org/' + 'a'.repeat(500)], ['https://example.org/ here']]) {
      expect(run(author,'propose',{ ...draft(),links }).status).toBe(400);
    }
    const links = ['one','two','three','four'].map(k => 'https://example.org/' + k);
    expect(run(author,'propose',{ ...draft(),links }).body.proposal).toMatchObject({ links });
  });

  it('never lets a request select an unsupported transition or a public state', () => {
    const id = send();
    for (const action of ['publish','withdraw','accept_proposal','approve','declined','pending']) {
      expect(run(mod,'decide-proposal',{ id,action }).status).toBe(400);
    }
    expect(run(mod,'decide-proposal',{ id,action:'accept',reason:'no' }).status).toBe(400);
    expect(run(author,'withdraw-proposal',{ id,action:'accept' }).status).toBe(400);
    expect(run(mod,'proposal-review',{ status:'withdrawn' }).status).toBe(400);
    expect(list()).toMatchObject([{ id,status:'pending' }]);
  });

  it('keeps retries idempotent even at quota, including retries after a decision', () => {
    const input = draft();
    const result = run(author,'propose',input);
    const id = (result.body.proposal as Input).id;
    for (let i=0;i<9;i++) send();
    expect(run(author,'propose',draft()).status).toBe(429);
    expect(run(author,'propose',input)).toEqual(result);
    expect(run(author,'propose',{ ...input, summary:'Changed' }).status).toBe(409);
    expect(run(mod,'decide-proposal',{ id,action:'accept' }).status).toBe(200);
    expect(run(author,'propose',input).body.proposal).toMatchObject({ id,status:'accepted' });
    expect(list()).toHaveLength(9);
    expect(run(author,'propose',draft(),NOW+DAY).status).toBe(200);
  });

  it('enforces both pending quotas and the hourly queue cap independently of address limits', () => {
    for (let i=0;i<10;i++) send();
    for (let i=0;i<10;i++) send(author,NOW+DAY);
    expect(run(author,'propose',draft(),NOW+2*DAY).status).toBe(429);
    for (let i=0;i<100;i++) send({ ...other,id:1000+i },NOW+2*DAY);
    expect(run(other,'propose',draft(other),NOW+2*DAY).status).toBe(429);
    expect(run(other,'propose',draft(other),NOW+2*DAY+HOUR).status).toBe(200);
  });

  it('paginates tied timestamps and prevents cross-account or cross-view cursor reuse', () => {
    const ids = Array.from({ length:10 }, () => send());
    ids.push(send(other));
    const first = run(mod,'proposal-review');
    expect(first.body.proposals).toHaveLength(10);
    const rest = list(mod,{ cursor:first.body.next });
    expect(rest).toHaveLength(1);
    expect([...(first.body.proposals as Input[]),...rest].map(x=>x.id)).toEqual(ids.sort());
    expect(run(mod,'proposal-review',{ status:'accepted',cursor:first.body.next }).status).toBe(400);
    expect(run(author,'my-proposals',{ cursor:first.body.next }).status).toBe(400);
    send(author,NOW+DAY);
    const mine = run(author,'my-proposals',{},NOW+DAY);
    expect(run(other,'my-proposals',{cursor:mine.body.next},NOW+DAY).status).toBe(400);
    expect(list(author,{cursor:mine.body.next},true,NOW+DAY)).toHaveLength(1);
  });

  it('enforces cleanup even when the scheduler is late', () => {
    const id = send();
    const withdrawn = send();
    const declined = send();
    expect(run(author,'withdraw-proposal',{ id:withdrawn }).status).toBe(200);
    expect(run(mod,'decide-proposal',{ id:declined,action:'decline',reason:'Needs work.' }).status).toBe(200);
    expect(list(author,{},true,NOW+30*DAY-1)).toHaveLength(3);
    expireProposals(app.sql,NOW+30*DAY);
    expect(list(author,{},true,NOW+30*DAY)).toHaveLength(1);
    expect(run(mod,'decide-proposal',{ id,action:'accept' },NOW+60*DAY).status).toBe(404);
    expect(list(author,{},true,NOW+60*DAY)).toEqual([]);
  });
});

describe('retired proposal HTTP and room routes', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Network disabled'); }));
  });
  afterEach(() => {
    try {
      expect(fetch).not.toHaveBeenCalled();
      expect(app.calls).toHaveLength(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // Reuse synthetic discussion sessions without contacting any identity provider.
  function session(actor: Actor) {
    const token = randomBytes(32).toString('base64url');
    app.db.prepare('INSERT INTO discussion_sessions(digest, account, login, remember, orcid, expires) VALUES(?,?,?,0,?,?)')
      .run(createHash('sha256').update(token).digest('hex'), actor.id, actor.login, actor.orcid ?? null, app.now() + HOUR);
    return COOKIE + '=' + token;
  }
  function http(path: string, cookie = '', data?: Input, origin = 'https://openislet.org') {
    return app.fetch(new Request('https://mcp.openislet.org' + PREFIX + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, origin, 'content-type': 'application/json', 'cf-connecting-ip': '192.0.2.11' },
      body: data ? JSON.stringify(data) : undefined,
    }));
  }

  it.each(['propose','my-proposals','proposal-review','decide-proposal','withdraw-proposal'])(
    'refuses %s for every method and identity, including direct room calls', async route => {
      app.env.DISCUSSION_OWNER_ID=String(mod.id);
      app.env.DISCUSSION_CLOSE_DAYS='30';
      const id=send(author,app.now());
      const ordinary = new DiscussionRoom({storage:app.storage} as DurableObjectState,app.env);
      for (const cookie of ['',session(author),session(other),session(mod)]) {
        const digest=cookie ? createHash('sha256').update(cookie.split('=')[1]).digest('hex') : '';
        const body=route==='propose'?draft():route==='decide-proposal'?{id,action:'accept'}:
          route==='withdraw-proposal'?{id}:{};
        for (const res of [
          await http(route,cookie),
          await http(route,cookie,body),
          await app.fetch(new Request('https://mcp.openislet.org'+PREFIX+route, {
            method:'OPTIONS',headers:{cookie,origin:'https://openislet.org','access-control-request-method':'POST'},
          })),
          await ordinary.fetch(new Request('https://discussion/',{
            method:'POST',body:JSON.stringify({route,body,session:digest,caller:'test'}),
          })),
        ]) {
          expect(res.status).toBe(404);
          expect(await res.json()).toEqual({error:'not_found',message:'This discussion address does not exist.'});
        }
      }
      expect((await http(route,session(mod),{},'https://example.org')).status).toBe(403);
      expect(list()).toMatchObject([{id,status:'pending'}]);
      expect(app.alarmAt()).toBeNull();
    });

  it('never mirrors old submissions or includes them in the GitHub moderation counts', async () => {
    const reader=session(author), editor=session(mod);
    const input={ ...draft(), steps:'A'.repeat(6000), showOrcid:true, expectedOrcid:author.orcid };
    const old=run(author,'propose',input,app.now());
    const {id}=old.body.proposal as {id:string};
    const check=async()=>{
      const status=await http('session',editor);
      expect(await status.json()).toMatchObject({user:{waitingNotes:0,waitingProposals:0}});
      expect(await (await http('review',editor)).json()).toMatchObject({notes:[]});
      for (const paper of ['OCP-BOARD','OI-RES-003']) {
        expect(await (await http('counts?paper='+paper)).json()).toEqual({threads:0,responses:0});
        expect(await (await http('notes?paper='+paper)).json()).toEqual({notes:[]});
        expect(await (await http('mine?paper='+paper,reader)).json()).toMatchObject({notes:[]});
        expect((await http('thread?paper='+paper+'&id='+id)).status).toBe(404);
      }
      expect(app.db.prepare('SELECT * FROM discussion_github').all()).toEqual([]);
    };
    await check();
    expect(run(mod,'decide-proposal',{id,action:'accept'},app.now()).status).toBe(200);
    await check();
    expect(run(author,'withdraw-proposal',{id},app.now()).status).toBe(200);
    await check();
  });

  it('preserves expiry of closed legacy storage without reopening HTTP decisions',async()=>{
    const now=app.now(), id=send(author,now);
    expect(run(mod,'decide-proposal',{id,action:'accept'},now).status).toBe(200);
    const closed=run(mod,'decide-proposal',{id,action:'close'},now,'30');
    expect(closed.body.proposal).toMatchObject({id,status:'closed',expiresAt:new Date(now+30*DAY).toISOString()});
    delete app.env.DISCUSSION_CLOSE_DAYS;
    await app.expire(now+30*DAY-1);
    expect(app.db.prepare('SELECT id FROM origins_proposals').all()).toEqual([{id}]);
    await app.expire(now+30*DAY);
    for (const table of ['origins_proposals','origins_closed_proposals','origins_proposal_numbers'])
      expect(app.db.prepare('SELECT * FROM '+table).all()).toEqual([]);
    expect(app.db.prepare('SELECT action FROM discussion_decisions ORDER BY id').all())
      .toEqual([{action:'accept_proposal'},{action:'close_proposal'}]);
  });

  it('retains no public trace of a legacy decline reason and clears text on the room alarm',async()=>{
    const now=app.now(), id=send(author,now), reason='Please add an example of keyboard navigation.';
    const response=run(mod,'decide-proposal',{id,action:'decline',reason},now);
    expect(response.status).toBe(200);
    expect(JSON.stringify(response.body)).not.toContain(reason);
    expect(run(author,'my-proposals',{},now).body.proposals).toMatchObject([{id,reason,status:'declined'}]);
    const review=await http('review',session(mod));
    expect(await review.text()).not.toContain(reason);
    expect(app.alarmAt()).not.toBeNull();
    await app.expire(now+30*DAY);
    expect(app.db.prepare('SELECT * FROM origins_proposals').all()).toEqual([]);
  });
});
