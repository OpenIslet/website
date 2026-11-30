/**
 * Reliable external clock tick for the OpenIslet Automated Reviewer.
 *
 * GitHub Actions' free hourly `schedule` cron routinely drops ~85% of triggers
 * (leaving 6–10 hour gaps between runs). This Cloudflare Worker cron helper
 * checks whether the proposal queue actually has pending work or an unreviewed
 * `status:queued` issue before sending an authenticated `repository_dispatch`
 * (`clock_tick`) to `OpenIslet/automated-reviewer`.
 *
 * Security invariants:
 * - Strictly opt-in: fails closed (no-op) whenever `REVIEWER_DISPATCH_TOKEN`
 *   or `REVIEWER_DISPATCH_REPO` is unset or malformed.
 * - Never sends issue content or untrusted user input in the dispatch payload.
 * - `OpenIslet/automated-reviewer` still runs its keyless `find` job first and
 *   skips `review`/`publish` whenever `needs.find.outputs.work != 'true'`.
 * - Never logs tokens, headers, or response bodies.
 */

export interface ReviewerTickEnv {
  QUEUE_REPO?: string;
  REVIEWER_DISPATCH_REPO?: string;
  REVIEWER_DISPATCH_EVENT?: string;
  REVIEWER_DISPATCH_TOKEN?: string;
  REVIEWER_SCOREBOARD_ISSUE?: string;
}

export interface ReviewerTickResult {
  action: 'dispatched' | 'skipped' | 'error';
  reason: string;
  status?: number;
}

export interface ReviewerTickDeps {
  fetchFn?: typeof fetch;
  nowMs?: () => number;
  cooldownMs?: number;
  apiBase?: string;
  log?: (event: string, fields?: Record<string, string | number | boolean | null>) => void;
}

const REPO_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const EVENT_RE = /^[A-Za-z0-9_.-]{1,64}$/;
const DEFAULT_COOLDOWN_MS = 10 * 60 * 1000;
const DEFAULT_API_BASE = 'https://api.github.com';

function headersFor(token?: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'openislet-connector-clock-tick',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function parseIsoMs(raw: unknown): number | null {
  if (typeof raw !== 'string' || !raw) return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : null;
}

function waitingSectionNumbers(scoreboardBody: string): Set<number> {
  const out = new Set<number>();
  const start = scoreboardBody.indexOf("## Waiting for the maintainer's decision");
  if (start < 0) return out;
  const rest = scoreboardBody.slice(start);
  const nextHeading = rest.indexOf('\n## ', 4);
  const section = nextHeading >= 0 ? rest.slice(0, nextHeading) : rest;
  for (const m of section.matchAll(/`#(\d+)`/g)) {
    const n = Number(m[1]);
    if (Number.isInteger(n) && n > 0) out.add(n);
  }
  return out;
}

interface GitHubIssueRow {
  number?: unknown;
  state?: unknown;
  updated_at?: unknown;
  pull_request?: unknown;
  labels?: Array<{ name?: unknown }>;
}

interface GitHubRunsPayload {
  workflow_runs?: Array<{
    status?: unknown;
    created_at?: unknown;
    updated_at?: unknown;
  }>;
}

export async function maybeTriggerReviewerTick(
  env: ReviewerTickEnv,
  deps: ReviewerTickDeps = {},
): Promise<ReviewerTickResult> {
  const log = deps.log ?? (() => {});
  const token = (env.REVIEWER_DISPATCH_TOKEN ?? '').trim();
  const reviewerRepo = (env.REVIEWER_DISPATCH_REPO ?? '').trim();
  const queueRepo = (env.QUEUE_REPO ?? 'openislet/openislet').trim();
  const eventType = (env.REVIEWER_DISPATCH_EVENT ?? 'clock_tick').trim();
  const scoreboardIssue = Math.max(1, Number.parseInt(env.REVIEWER_SCOREBOARD_ISSUE ?? '2', 10) || 2);

  if (!token || !reviewerRepo) {
    log('reviewer_tick.skipped', { reason: 'unconfigured' });
    return { action: 'skipped', reason: 'unconfigured' };
  }
  if (!REPO_RE.test(reviewerRepo) || !REPO_RE.test(queueRepo) || !EVENT_RE.test(eventType)) {
    log('reviewer_tick.skipped', { reason: 'invalid_config' });
    return { action: 'skipped', reason: 'invalid_config' };
  }

  const fetchFn = deps.fetchFn ?? fetch;
  const nowMs = (deps.nowMs ?? Date.now)();
  const cooldownMs = deps.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  const apiBase = (deps.apiBase ?? DEFAULT_API_BASE).replace(/\/+$/, '');

  // 1. Inspect the latest Automated Reviewer workflow run: never overlap an active run or violate cooldown.
  const runsRes = await fetchFn(`${apiBase}/repos/${reviewerRepo}/actions/runs?per_page=1`, {
    method: 'GET',
    headers: headersFor(token),
  });
  if (!runsRes.ok) {
    log('reviewer_tick.error', { stage: 'runs', status: runsRes.status });
    return { action: 'error', reason: 'runs_fetch_failed', status: runsRes.status };
  }
  const runsJson = (await runsRes.json()) as GitHubRunsPayload;
  const latestRun = runsJson.workflow_runs?.[0];
  const latestStatus = typeof latestRun?.status === 'string' ? latestRun.status : '';
  if (latestStatus === 'in_progress' || latestStatus === 'queued' || latestStatus === 'waiting' || latestStatus === 'pending') {
    log('reviewer_tick.skipped', { reason: 'run_in_progress' });
    return { action: 'skipped', reason: 'run_in_progress' };
  }
  const lastRunCreatedMs = parseIsoMs(latestRun?.created_at);
  const lastRunUpdatedMs = parseIsoMs(latestRun?.updated_at) ?? lastRunCreatedMs;
  if (lastRunUpdatedMs !== null && nowMs - lastRunUpdatedMs < cooldownMs) {
    log('reviewer_tick.skipped', { reason: 'cooldown' });
    return { action: 'skipped', reason: 'cooldown' };
  }

  // 2. Inspect recently updated issues in the proposal repository (excluding pull requests).
  const issuesRes = await fetchFn(
    `${apiBase}/repos/${queueRepo}/issues?state=all&sort=updated&direction=desc&per_page=10`,
    { method: 'GET', headers: headersFor(token) },
  );
  if (!issuesRes.ok) {
    log('reviewer_tick.error', { stage: 'issues', status: issuesRes.status });
    return { action: 'error', reason: 'issues_fetch_failed', status: issuesRes.status };
  }
  const issuesRaw = (await issuesRes.json()) as GitHubIssueRow[];
  const issues = Array.isArray(issuesRaw) ? issuesRaw.filter((x) => x && !x.pull_request) : [];

  let reason: string | null = null;
  if (issues.length > 0 && lastRunCreatedMs === null) {
    reason = 'no_prior_run';
  } else if (lastRunCreatedMs !== null) {
    for (const iss of issues) {
      const updatedMs = parseIsoMs(iss.updated_at);
      if (updatedMs !== null && updatedMs > lastRunCreatedMs) {
        reason = 'issue_updated_since_last_run';
        break;
      }
    }
  }

  // 3. Catch transient deferrals (e.g. an open `status:queued` issue missing from the Scoreboard waiting list).
  if (!reason) {
    const openQueued = issues
      .filter(
        (iss) =>
          iss.state === 'open' &&
          typeof iss.number === 'number' &&
          Array.isArray(iss.labels) &&
          iss.labels.some((l) => l?.name === 'status:queued'),
      )
      .map((iss) => iss.number as number);
    if (openQueued.length > 0) {
      const sbRes = await fetchFn(`${apiBase}/repos/${reviewerRepo}/issues/${scoreboardIssue}`, {
        method: 'GET',
        headers: headersFor(token),
      });
      if (sbRes.ok) {
        const sbJson = (await sbRes.json()) as { body?: unknown };
        const waiting = waitingSectionNumbers(typeof sbJson.body === 'string' ? sbJson.body : '');
        if (openQueued.some((n) => !waiting.has(n))) {
          reason = 'queued_issue_missing_from_scoreboard';
        }
      }
    }
  }

  if (!reason) {
    log('reviewer_tick.skipped', { reason: 'no_work' });
    return { action: 'skipped', reason: 'no_work' };
  }

  // 4. Dispatch authenticated `clock_tick` (zero untrusted payload).
  const dispRes = await fetchFn(`${apiBase}/repos/${reviewerRepo}/dispatches`, {
    method: 'POST',
    headers: { ...headersFor(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ event_type: eventType }),
  });
  if (!dispRes.ok) {
    log('reviewer_tick.error', { stage: 'dispatch', reason, status: dispRes.status });
    return { action: 'error', reason: 'dispatch_failed', status: dispRes.status };
  }
  log('reviewer_tick.dispatched', { reason, status: dispRes.status });
  return { action: 'dispatched', reason, status: dispRes.status };
}
