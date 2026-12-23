// In-memory SQL only. No submitted or externally fetched content.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { expireDecisions, recordDecision } from '../src/discussion/decisions';
import { discussionURL } from '../src/discussion/github-store';
import { syncPaper } from '../src/discussion/github-sync';
import type { Remote, Target } from '../src/discussion/github-types';
import { notes } from '../src/discussion/notes';
import { proposals } from '../src/discussion/proposals';
import { DiscussionRoom } from '../src/discussion/room';
import type { Actor } from '../src/discussion/types';
import { makeDiscussionFixture } from './discussion-fixture';

const NOW = Date.UTC(2026,11,1);
const YEAR = 365 * 86_400_000;
const paper = 'OI-RES-003';
const owner: Actor = { id:103, login:'editor', moderator:true, owner:true, remembered:false };
const reader: Actor = { id:101, login:'reader', moderator:false, remembered:false };
let app: ReturnType<typeof makeDiscussionFixture>;
beforeEach(() => { app = makeDiscussionFixture(); });
afterEach(() => app.close());

// Exercise the installed room's alarm without providing a simulated panel.
class ClockOnlyRoom extends DiscussionRoom {
  protected now() { return NOW + YEAR; }
}

const audit = (id:string, at:number) => app.storage.transactionSync(() =>
  recordDecision(app.sql, owner, 'publish', { id, paper, parent:null, author:reader.id }, at));
const trim = (now:number, days?:string) => app.storage.transactionSync(() =>
  expireDecisions(app.sql, now, days));
const log = () => app.db.prepare('SELECT id,note FROM discussion_decisions ORDER BY id').all();
function guarded() {
  for (const query of ['DELETE FROM discussion_decisions', "UPDATE discussion_decisions SET action='decline'"]) {
    expect(() => app.db.exec(query)).toThrow(/append-only/);
  }
}

describe('optional decision retention', () => {
  it('does nothing to an empty database or when the policy or timestamp is invalid', () => {
    expect(trim(NOW, '365')).toBe(0);
    expect(app.db.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'discussion_decisions%'").all()).toEqual([]);
    audit('keep', NOW);
    for (const policy of [undefined,'','365 ','0365','30','365.0','indefinite']) {
      expect(trim(NOW + YEAR, policy)).toBe(0);
    }
    for (const at of [NaN, Infinity, -1, 0, NOW + YEAR + 0.5, Number.MAX_SAFE_INTEGER]) {
      expect(trim(at, '365')).toBe(0);
    }
    expect(log()).toEqual([{ id:1, note:'keep' }]);
    guarded();
  });

  it('the ordinary alarm retains records unless explicitly set to 365 and preserves the younger rows', async () => {
    audit('boundary', NOW);
    audit('younger', NOW + 1);
    const room = new ClockOnlyRoom({storage:app.storage} as DurableObjectState,app.env);
    await room.alarm();
    expect(log()).toHaveLength(2);
    app.env.DISCUSSION_DECISION_DAYS = '365 ';
    await room.alarm();
    expect(log()).toHaveLength(2);
    app.env.DISCUSSION_DECISION_DAYS = '365';
    await room.alarm();
    expect(log()).toEqual([{id:2,note:'younger'}]);
    expect(app.alarmAt()).toBe(NOW + YEAR + 86_400_000);
    guarded();
    delete app.env.DISCUSSION_DECISION_DAYS;
    await app.expire(NOW + YEAR + 1);
    expect(log()).toHaveLength(1);
    expect(app.calls).toEqual([]);
  });

  it('keeps the opener conflict after the ordinary alarm expires the decision log and scrubs the opener', async () => {
    const call=(actor:Actor,route:string,body:Record<string,unknown>,at=NOW) =>
      app.storage.transactionSync(()=>notes(app.sql,actor,route,body,at));
    const post=(actor:Actor,parent?:string)=>{
      const result=call(actor,'submit',{paper,kind:'question',title:'Example',body:'Check the label.',
        links:[],...(parent?{parent}:{}),key:crypto.randomUUID(),consent:true,showOrcid:false,expectedLogin:actor.login});
      expect(result.status).toBe(200);
      return (result.body.note as {id:string}).id;
    };
    const editor={...owner,owner:false};
    const root=post(reader);
    expect(call(editor,'moderate',{id:root,action:'publish'}).status).toBe(200);
    const reply=post({...reader,id:102,login:'visitor'},root);
    expect(call(editor,'moderate',{id:reply,action:'publish'}).status).toBe(200);
    expect(call(reader,'withdraw',{id:root}).status).toBe(200);
    app.env.DISCUSSION_DECISION_DAYS='365';
    await new ClockOnlyRoom({storage:app.storage} as DurableObjectState,app.env).alarm();
    expect(log()).toEqual([]);
    expect(app.db.prepare('SELECT root,opener FROM discussion_thread_conflicts').all()).toEqual([{root,opener:reader.id}]);
    expect(call({...reader,moderator:true},'moderate',{id:reply,action:'verify'},NOW+YEAR))
      .toMatchObject({status:403,body:{error:'own_thread'}});
  });

  it('expires exactly at 365 days and keeps the remaining log append-only', () => {
    audit('old', NOW - 1);
    audit('boundary', NOW);
    audit('young', NOW + 1);
    guarded();
    expect(trim(NOW + YEAR, '365')).toBe(2);
    expect(trim(NOW + YEAR, '365')).toBe(0);
    expect(log()).toEqual([{ id:3, note:'young' }]);
    guarded();
    expect(trim(NOW + YEAR + 1, '365')).toBe(1);
    audit('new', NOW + YEAR + 2);
    expect(log()).toEqual([{ id:4, note:'new' }]);
    guarded();
  });

  it('blocks deletion of younger rows even by a nested trigger and restores the guards after rollback', () => {
    audit('old', NOW);
    audit('young', NOW + 1);
    app.db.exec("CREATE TRIGGER attempted_cascade AFTER DELETE ON discussion_decisions WHEN OLD.note='old' " +
      "BEGIN DELETE FROM discussion_decisions WHERE note='young'; END");
    expect(() => trim(NOW + YEAR, '365')).toThrow(/append-only/);
    expect(log()).toHaveLength(2);
    guarded();
    app.db.exec('DROP TRIGGER attempted_cascade');
    expect(trim(NOW + YEAR, '365')).toBe(1);
    expect(log()).toEqual([{ id:2, note:'young' }]);
    guarded();
  });

  it('preserves GitHub matches and self-review on both public surfaces', async () => {
    const target: Target = { paper, owner:'example',repo:'discussion',repositoryId:33,
      discussionId:'D_test',number:6,botLogin:'example-app[bot]' };
    const url = discussionURL(target) + '#discussioncomment-1';
    const remote: Remote = { snapshot:async () => [{
      id:'DC_1',url,login:owner.login,authorId:owner.id,
      body:'## Sample\n\nExample text.\n\n/openislet share CC-BY-4.0 ORIGINS-001',
      hidden:false,bot:false,parent:null,
    }] };
    await syncPaper(app.storage,target,remote,[owner.id],() => NOW);
    const run = (user:Actor|null, route:string, input:Record<string,unknown>, at=NOW) =>
      app.storage.transactionSync(() => notes(app.sql,user,route,input,at,{targets:[target]}));
    const [{ id,revision }] = run(owner,'review',{}).body.notes as {id:string;revision:string}[];
    expect(run(owner,'moderate',{id,revision,action:'publish'}).status).toBe(200);
    const mappings = () => ['discussion_github','discussion_github_approvals','discussion_github_origin',
      'discussion_github_versions','discussion_github_targets'].map(table => app.db.prepare('SELECT * FROM '+table).all());
    const before = mappings();
    expect(before[0]).toHaveLength(1);
    app.env.DISCUSSION_DECISION_DAYS = '365';
    await app.expire(NOW + YEAR);
    expect(log()).toHaveLength(0);
    expect(mappings()).toEqual(before);
    for (const surface of [undefined,'ORIGINS-001']) {
      expect(run(null,'notes',{paper,surface},app.now()).body.notes).toMatchObject([{id,ownerReviewed:true}]);
      expect(run(null,'thread',{paper,id,surface},app.now()).body.note).toMatchObject({
        id,ownerReviewed:true,verified:false,githubUrl:url,
      });
    }
  });

  it('backfills only self-accepted proposals from a legacy log before expiry and forgets the label on withdrawal', () => {
    const run = (user:Actor,route:string,body:Record<string,unknown>,at=NOW) =>
      app.storage.transactionSync(() => proposals(app.sql,user,route,body,at));
    const accept = (actor:Actor) => {
      const draft = run(actor,'propose',{
        title:'A shorter label',summary:'Make the shortcut easier to find.',
        steps:'Present a shorter label.',test:'Check if keyboard users find it.',
        links:['https://example.org/mockup'],expectedLogin:actor.login,showOrcid:false,
        consent:true,key:crypto.randomUUID(),
      });
      expect(draft.status).toBe(200);
      const { id } = draft.body.proposal as {id:string};
      expect(run(owner,'decide-proposal',{id,action:'accept'}).status).toBe(200);
      return id;
    };
    const self = accept(owner);
    const other = accept(reader);
    app.db.exec('DROP TABLE origins_owner_reviews');
    expect(trim(NOW + YEAR,'365')).toBe(2);
    expect(log()).toHaveLength(0);
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([{proposal:self}]);
    const list = run(owner,'proposal-review',{status:'accepted'},NOW + YEAR).body.proposals as {id:string}[];
    expect(list.find(row => row.id===self)).toHaveProperty('ownerReviewed',true);
    expect(list.find(row => row.id===other)).not.toHaveProperty('ownerReviewed');
    expect(run(owner,'withdraw-proposal',{id:self},NOW + YEAR).status).toBe(200);
    expect(app.db.prepare('SELECT * FROM origins_owner_reviews').all()).toEqual([]);
  });
});
