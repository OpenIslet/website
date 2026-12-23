// A private, append-only record of who moderated what. It is written in the same
// transaction as the decision, so neither can exist without the other. It holds
// account and note IDs, never contribution text or the reason given to an author.
import type { Actor } from './types';

export type Decided = { id: string; paper: string; parent: string | null; author: number };

const DELETE_GUARD = `CREATE TRIGGER IF NOT EXISTS discussion_decisions_no_delete BEFORE DELETE ON discussion_decisions
  BEGIN SELECT RAISE(ABORT, 'discussion_decisions is append-only'); END`;

function schema(sql: SqlStorage) {
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, decided INTEGER NOT NULL, action TEXT NOT NULL,
    note TEXT NOT NULL, paper TEXT NOT NULL, parent TEXT, author INTEGER NOT NULL,
    moderator INTEGER NOT NULL
  )`);
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_decisions_note ON discussion_decisions(note, id)');
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_decisions_no_update BEFORE UPDATE ON discussion_decisions
    BEGIN SELECT RAISE(ABORT, 'discussion_decisions is append-only'); END`);
  sql.exec(DELETE_GUARD);
}

export function recordDecision(sql: SqlStorage, moderator: Actor, action: string, note: Decided, now: number): void {
  schema(sql);
  sql.exec(
    `INSERT INTO discussion_decisions (decided, action, note, paper, parent, author, moderator)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    now, action, note.id, note.paper, note.parent, note.author, moderator.id,
  );
}

const YEAR = 365 * 86_400_000;
const hasTable = (sql: SqlStorage, name: string) =>
  sql.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", name).toArray().length > 0;

// The alarm calls this inside its synchronous transaction.
// With no explicit setting the existing log is retained, including on upgrade.
export function expireDecisions(sql: SqlStorage, now: number, days?: string): number {
  if (days !== '365' || !Number.isSafeInteger(now) || now < YEAR || new Date(now).getTime() !== now) return 0;
  if (!hasTable(sql, 'discussion_decisions')) return 0;
  const cutoff = now - YEAR;
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_decisions_time ON discussion_decisions(decided)');
  const [{ n }] = sql.exec<{ n: number }>(
    'SELECT count(*) AS n FROM discussion_decisions WHERE decided<=?', cutoff,
  ).toArray();
  if (!n) return 0;

  // Older acceptances derived their disclosure from the log. Preserve just
  // that flag while the corresponding proposal is retained. Published notes
  // already have separate flags. GitHub matching and suppression are independent.
  if (hasTable(sql, 'origins_proposals')) {
    sql.exec('CREATE TABLE IF NOT EXISTS origins_owner_reviews (proposal TEXT PRIMARY KEY)');
    sql.exec(`INSERT OR IGNORE INTO origins_owner_reviews(proposal)
      SELECT d.note FROM discussion_decisions d
      JOIN origins_proposals p ON p.id=d.note AND p.author=d.author
      WHERE d.paper='T1D-ORIGINS' AND d.action='accept_proposal' AND d.author=d.moderator
      AND d.decided<=? AND p.status='accepted'`, cutoff);
  }

  // SQLite trigger definitions cannot bind parameters. Only a validated
  // integer timestamp goes into this guard. Install it before replacing the
  // blanket guard so younger rows cannot be deleted even by a nested trigger.
  sql.exec(`CREATE TRIGGER discussion_decisions_keep_recent BEFORE DELETE ON discussion_decisions
    WHEN OLD.decided > ${cutoff}
    BEGIN SELECT RAISE(ABORT, 'discussion_decisions is append-only'); END`);
  try {
    sql.exec('DROP TRIGGER discussion_decisions_no_delete');
    sql.exec('DELETE FROM discussion_decisions WHERE decided<=?', cutoff);
    if (sql.exec<{ n: number }>('SELECT changes() AS n').toArray()[0].n !== n) {
      throw new Error('Incomplete decision expiry');
    }
    return n;
  } finally {
    sql.exec(DELETE_GUARD);
    sql.exec('DROP TRIGGER discussion_decisions_keep_recent');
  }
}
