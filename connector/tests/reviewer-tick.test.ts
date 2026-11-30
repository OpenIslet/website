import { describe, expect, it } from 'vitest';
import { maybeTriggerReviewerTick } from '../src/reviewer-tick';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('maybeTriggerReviewerTick (Automated Reviewer external clock_tick)', () => {
  const baseEnv = {
    QUEUE_REPO: 'openislet/openislet',
    REVIEWER_DISPATCH_REPO: 'OpenIslet/automated-reviewer',
    REVIEWER_DISPATCH_EVENT: 'clock_tick',
    REVIEWER_DISPATCH_TOKEN: 'ghp_test_token_redacted',
  };
  const nowMs = () => Date.parse('2026-11-30T21:30:00Z');

  it('no-ops cleanly when REVIEWER_DISPATCH_TOKEN or repo is unset or malformed', async () => {
    let called = 0;
    const fetchFn = (async () => {
      called++;
      return jsonRes({});
    }) as unknown as typeof fetch;

    expect(await maybeTriggerReviewerTick({}, { fetchFn, nowMs })).toEqual({ action: 'skipped', reason: 'unconfigured' });
    expect(await maybeTriggerReviewerTick({ ...baseEnv, REVIEWER_DISPATCH_TOKEN: '' }, { fetchFn, nowMs })).toEqual({
      action: 'skipped',
      reason: 'unconfigured',
    });
    expect(await maybeTriggerReviewerTick({ ...baseEnv, REVIEWER_DISPATCH_REPO: 'bad repo/name' }, { fetchFn, nowMs })).toEqual({
      action: 'skipped',
      reason: 'invalid_config',
    });
    expect(called).toBe(0);
  });

  it('skips when a reviewer workflow run is already in_progress or within cooldown', async () => {
    let dispatches = 0;
    const fetchInProg = (async (url: string) => {
      if (url.includes('/actions/runs')) {
        return jsonRes({ workflow_runs: [{ status: 'in_progress', created_at: '2026-11-30T21:25:00Z', updated_at: '2026-11-30T21:29:00Z' }] });
      }
      dispatches++;
      return jsonRes(null, 204);
    }) as unknown as typeof fetch;
    expect(await maybeTriggerReviewerTick(baseEnv, { fetchFn: fetchInProg, nowMs })).toEqual({ action: 'skipped', reason: 'run_in_progress' });
    expect(dispatches).toBe(0);

    const fetchCooldown = (async (url: string) => {
      if (url.includes('/actions/runs')) {
        return jsonRes({ workflow_runs: [{ status: 'completed', created_at: '2026-11-30T21:22:00Z', updated_at: '2026-11-30T21:25:00Z' }] });
      }
      dispatches++;
      return jsonRes(null, 204);
    }) as unknown as typeof fetch;
    expect(await maybeTriggerReviewerTick(baseEnv, { fetchFn: fetchCooldown, nowMs })).toEqual({ action: 'skipped', reason: 'cooldown' });
    expect(dispatches).toBe(0);
  });

  it('dispatches clock_tick when an issue was updated after the last reviewer run', async () => {
    const calls: Array<{ url: string; method?: string; body?: string }> = [];
    const fetchFn = (async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method, body: typeof init?.body === 'string' ? init.body : undefined });
      if (url.includes('/actions/runs')) {
        return jsonRes({ workflow_runs: [{ status: 'completed', created_at: '2026-11-30T14:30:31Z', updated_at: '2026-11-30T14:40:43Z' }] });
      }
      if (url.includes('/repos/openislet/openislet/issues')) {
        return jsonRes([
          { number: 46, state: 'open', updated_at: '2026-11-30T21:13:29Z', labels: [{ name: 'status:queued' }] },
        ]);
      }
      if (url.includes('/dispatches')) return jsonRes(null, 204);
      return jsonRes({}, 404);
    }) as unknown as typeof fetch;

    const r = await maybeTriggerReviewerTick(baseEnv, { fetchFn, nowMs });
    expect(r).toEqual({ action: 'dispatched', reason: 'issue_updated_since_last_run', status: 204 });
    const disp = calls.find((c) => c.url.includes('/dispatches'));
    expect(disp?.method).toBe('POST');
    expect(JSON.parse(disp!.body!)).toEqual({ event_type: 'clock_tick' });
  });

  it('retries when an open status:queued issue is missing from the Scoreboard waiting section, and skips once present', async () => {
    let scoreboardBody = "## Waiting for the maintainer's decision\n\n- `#45`: gate says not spam.\n\n## Prospective results\n";
    const makeFetch = () =>
      (async (url: string) => {
        if (url.includes('/actions/runs')) {
          return jsonRes({ workflow_runs: [{ status: 'completed', created_at: '2026-11-30T21:15:00Z', updated_at: '2026-11-30T21:16:00Z' }] });
        }
        if (url.includes('/repos/openislet/openislet/issues')) {
          return jsonRes([
            { number: 46, state: 'open', updated_at: '2026-11-30T21:13:29Z', labels: [{ name: 'status:queued' }] },
            { number: 45, state: 'open', updated_at: '2026-11-30T13:06:11Z', labels: [{ name: 'status:queued' }] },
          ]);
        }
        if (url.includes('/repos/OpenIslet/automated-reviewer/issues/2')) {
          return jsonRes({ body: scoreboardBody });
        }
        if (url.includes('/dispatches')) return jsonRes(null, 204);
        return jsonRes({}, 404);
      }) as unknown as typeof fetch;

    // #46 missing from Scoreboard -> dispatches retry!
    const r1 = await maybeTriggerReviewerTick(baseEnv, { fetchFn: makeFetch(), nowMs });
    expect(r1).toEqual({ action: 'dispatched', reason: 'queued_issue_missing_from_scoreboard', status: 204 });

    // Once #46 appears in Scoreboard waiting list -> zero wasted Actions runs!
    scoreboardBody = "## Waiting for the maintainer's decision\n\n- `#45`: ok.\n- `#46`: ok.\n\n## Prospective results\n";
    const r2 = await maybeTriggerReviewerTick(baseEnv, { fetchFn: makeFetch(), nowMs });
    expect(r2).toEqual({ action: 'skipped', reason: 'no_work' });
  });
});
