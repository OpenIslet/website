// One local row per exact source binding. A read of a single comment at
// approval time cannot refresh this clock, only a completed discussion poll.
import { binding, githubSchema } from './github-store';
import type { Target } from './github-types';

const MINUTE = 60_000;
const WARN_AT = 400;
const MAX_ENTRIES = 500;

type RecordRow = {
  paper: string;
  target: string;
  lastSuccess: number | null;
  failure: string | null;
  count: number | null;
};
export type Health = Omit<RecordRow, 'target'> & { warning: boolean; hidden: boolean };

function schema(sql: SqlStorage) {
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_github_health (
    target TEXT PRIMARY KEY, paper TEXT NOT NULL, attempted INTEGER NOT NULL,
    last_success INTEGER, failure TEXT, entries INTEGER CHECK(entries BETWEEN 0 AND 500)
  )`);
}

// Do not persist provider responses or exception messages, even if a caller
// passes one instead of an operator code.
function fixed(code: string): string {
  if (code === 'pin_conflict' || code === 'too_large' || code === 'unconfirmed' ||
      code === 'internal' || /^github_[1-5][0-9]{2}$/.test(code)) return code;
  return 'unconfirmed';
}

export function recordHealth(sql: SqlStorage, target: Target, now: number, code: string | null, count?: number): void {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('Invalid discussion check time');
  schema(sql);
  const key = binding(target);
  // The count is the entire remote snapshot, including unshared comments
  // and replies. A partial response never replaces a previous good snapshot.
  if (code === null && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0 && count <= MAX_ENTRIES) {
    sql.exec(`INSERT INTO discussion_github_health(target,paper,attempted,last_success,failure,entries)
      VALUES(?,?,?,?,NULL,?) ON CONFLICT(target) DO UPDATE SET
      attempted=excluded.attempted,last_success=excluded.last_success,failure=NULL,entries=excluded.entries
      WHERE excluded.attempted>=attempted`, key, target.paper, now, now, count);
    return;
  }
  const problem = code === null ? (typeof count === 'number' && count > MAX_ENTRIES ? 'too_large' : 'unconfirmed') : fixed(code);
  sql.exec(`INSERT INTO discussion_github_health(target,paper,attempted,failure) VALUES(?,?,?,?)
    ON CONFLICT(target) DO UPDATE SET attempted=excluded.attempted,failure=excluded.failure
    WHERE excluded.attempted>=attempted`, key, target.paper, now, problem);
}

// Only an omitted setting disables the age rule. A typo cannot silently
// turn an intentional maximum age into indefinite visibility.
function maximumAge(value?: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value)) return 0;
  const age = Number(value) * MINUTE;
  return Number.isSafeInteger(age) ? age : 0;
}

function stale(success: number | null, now: number, age: number | undefined) {
  return age !== undefined && (age === 0 || success === null || !Number.isSafeInteger(now) ||
    success > now || now - success >= age);
}

export function healthReport(
  sql: SqlStorage, targets: Target[], enabled: boolean, now: number, maxMinutes?: string,
): Health[] {
  schema(sql);
  githubSchema(sql);
  const age = maximumAge(maxMinutes);
  const rows = sql.exec<RecordRow>(`SELECT paper,target,last_success AS lastSuccess,failure,entries AS count
    FROM discussion_github_health ORDER BY attempted DESC,target`).toArray();
  // A previously pinned discussion remains visible in diagnostics after a
  // switch-off, a bad configuration or an upgrade from an older database.
  const pins = new Map(sql.exec<{paper: string; target: string}>(
    'SELECT paper,target FROM discussion_github_targets',
  ).toArray().map(row => [row.paper, row.target]));
  const configured = new Map(targets.map(target => [target.paper, binding(target)]));
  const papers = new Set([...configured.keys(), ...pins.keys(), ...rows.map(row => row.paper)]);
  return [...papers].sort().map(paper => {
    const active = configured.get(paper), pinned = pins.get(paper);
    // Never use another discussion's last successful read to refresh the
    // visible copy. The pinned source is authoritative for existing copies.
    const source = pinned ?? active;
    const row = rows.find(r => r.paper === paper && (source === undefined || source === r.target));
    const lastSuccess = row?.lastSuccess ?? null, count = row?.count ?? null;
    const failure = age === 0 ? 'invalid_max_age' : !enabled ? 'disabled' : !active ? 'not_configured' :
      pinned && pinned !== active ? 'pin_conflict' : row?.failure ?? null;
    return {
      paper, lastSuccess, failure, count, warning: count !== null && count >= WARN_AT,
      hidden: stale(lastSuccess, now, age),
    };
  });
}

export function hideStale(
  sql: SqlStorage, paper: string, targets: Target[], now: number, maxMinutes?: string,
): boolean {
  const age = maximumAge(maxMinutes);
  if (age === undefined) return false;
  if (age === 0) return true;
  const row = healthReport(sql, targets, true, now, maxMinutes).find(r => r.paper === paper);
  return row?.hidden ?? true;
}
