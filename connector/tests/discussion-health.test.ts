// Offline checks of the persistent polling ledger. Only synthetic target
// bindings, aggregate counts, timestamps and allowlisted errors are involved.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { githubSchema, pinTarget } from '../src/discussion/github-store';
import type { Target } from '../src/discussion/github-types';
import { healthReport, hideStale, recordHealth } from '../src/discussion/health';
import { makeDiscussionFixture } from './discussion-fixture';

const t: Target = {
  paper: 'OI-RES-001', owner:'example', repo:'demo', repositoryId:11, number:8,
  discussionId:'D_one', botLogin:'sample[bot]',
};
const u: Target = { ...t, paper:'OI-RES-002', number:9, discussionId:'D_two' };
const now = Date.UTC(2026, 0, 1), minute = 60_000;
let room: ReturnType<typeof makeDiscussionFixture>;
let sql: SqlStorage;

beforeEach(() => {
  room = makeDiscussionFixture();
  sql = room.sql;
});
afterEach(() => room.close());

describe('moderator polling diagnostics', () => {
  it('makes an unchecked target distinguishable from a successful empty read', () => {
    expect(healthReport(sql, [], false, now)).toEqual([]);
    expect(healthReport(sql, [t], true, now)).toEqual([{
      paper:t.paper, lastSuccess:null, failure:null, count:null, warning:false, hidden:false,
    }]);
    recordHealth(sql, t, now, null, 0);
    expect(healthReport(sql, [t], true, now)).toEqual([{
      paper:t.paper, lastSuccess:now, failure:null, count:0, warning:false, hidden:false,
    }]);
  });

  it.each([0, 399, 400, 499, 500])('stores the entire valid snapshot size %s and warns at 400', count => {
    recordHealth(sql, t, now, null, count);
    expect(healthReport(sql, [t], true, now)[0]).toMatchObject({
      count, warning:count >= 400, lastSuccess:now, failure:null,
    });
  });

  it.each([undefined, -1, 3.5, NaN, 501])('cannot mark an incomplete or invalid read with count %s successful', count => {
    recordHealth(sql, t, now, null, 403);
    recordHealth(sql, t, now + minute, null, count);
    expect(healthReport(sql, [t], true, now + minute)[0]).toMatchObject({
      count:403, warning:true, lastSuccess:now, failure:count === 501 ? 'too_large' : 'unconfirmed',
    });
  });

  it('preserves the previous full count on failures, drops stale completions and recovers independently', () => {
    recordHealth(sql, t, now, null, 410);
    recordHealth(sql, u, now, null, 300);
    recordHealth(sql, t, now + 2 * minute, 'github_403', 4);
    recordHealth(sql, t, now + minute, null, 6);
    const before = healthReport(sql, [u,t], true, now + 3 * minute);
    expect(before).toEqual([
      { paper:t.paper, lastSuccess:now, failure:'github_403', count:410, warning:true, hidden:false },
      { paper:u.paper, lastSuccess:now, failure:null, count:300, warning:false, hidden:false },
    ]);
    recordHealth(sql, t, now + 4 * minute, null, 12);
    recordHealth(sql, t, now + 3 * minute, 'unconfirmed');
    expect(healthReport(sql, [u,t], true, now + 5 * minute)).toEqual([
      { paper:t.paper, lastSuccess:now + 4 * minute, failure:null, count:12, warning:false, hidden:false },
      before[1],
    ]);
  });

  it('records a failed first check, exposes no arbitrary provider text and persists no comment content', () => {
    const detail = 'private body, account and provider details';
    recordHealth(sql, t, now, 'github_403 ' + detail, 200);
    expect(healthReport(sql,[t],true,now)).toEqual([{
      paper:t.paper, lastSuccess:null, failure:'unconfirmed', count:null, warning:false, hidden:false,
    }]);
    expect(JSON.stringify(room.db.prepare('SELECT * FROM discussion_github_health').all())).not.toContain(detail);
  });

  it('retains history when the integration is disabled or the paper is removed from settings', () => {
    recordHealth(sql, t, now, null, 75);
    expect(healthReport(sql, [], false, now)[0]).toMatchObject({
      paper:t.paper, count:75, lastSuccess:now, failure:'disabled',
    });
    expect(healthReport(sql, [u], true, now)[0]).toMatchObject({
      paper:t.paper, count:75, lastSuccess:now, failure:'not_configured',
    });
    expect(healthReport(sql, [t], true, now)[0].failure).toBeNull();
  });

  it('reports a pre-upgrade pinned paper and never freshens it with another source', () => {
    githubSchema(sql);
    pinTarget(sql, t);
    expect(healthReport(sql, [], false, now, '1')).toEqual([{
      paper:t.paper,lastSuccess:null,failure:'disabled',count:null,warning:false,hidden:true,
    }]);
    const replacement = { ...t, discussionId:'D_changed', number:55 };
    recordHealth(sql, t, now, null, 2);
    recordHealth(sql, replacement, now + minute, null, 3);
    expect(healthReport(sql, [replacement], true, now + minute, '1')).toEqual([{
      paper:t.paper,lastSuccess:now,failure:'pin_conflict',count:2,warning:false,hidden:true,
    }]);
    expect(hideStale(sql, t.paper, [replacement], now + minute, '1')).toBe(true);
  });
});

describe('optional age bound', () => {
  it('stays unbounded unless configured, even when checks stop', () => {
    recordHealth(sql, t, now, null, 1);
    recordHealth(sql, t, now + minute, 'unconfirmed');
    expect(hideStale(sql, t.paper, [], now + 1_000_000 * minute)).toBe(false);
  });

  it('hides unknown or expired copies and recovers only after a full success, even if the switch was off', () => {
    expect(hideStale(sql, t.paper, [t], now, '15')).toBe(true);
    recordHealth(sql, t, now, null, 1);
    recordHealth(sql, t, now + minute, 'github_500');
    expect(hideStale(sql, t.paper, [t], now + 15 * minute - 1, '15')).toBe(false);
    expect(hideStale(sql, t.paper, [t], now + 15 * minute, '15')).toBe(true);
    expect(hideStale(sql, t.paper, [], now + 16 * minute, '15')).toBe(true);
    expect(healthReport(sql, [], false, now + 16 * minute, '15')[0].hidden).toBe(true);
    recordHealth(sql, t, now + 17 * minute, null, 0);
    expect(hideStale(sql, t.paper, [t], now + 17 * minute, '15')).toBe(false);
  });

  it.each(['', '0', '-1', ' 2', '2 ', 'x', '1.5', '3e3', '9999999999999999999'])(
    'refuses malformed age %j', setting => {
      recordHealth(sql, t, now, null, 1);
      expect(hideStale(sql, t.paper, [t], now, setting)).toBe(true);
      expect(healthReport(sql, [t], true, now, setting)[0]).toMatchObject({
        hidden:true, failure:'invalid_max_age',
      });
    });
});
