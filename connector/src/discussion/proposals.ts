// Legacy rehearsal archive only. The room permits expiry, never API calls or migration to public notes.
// This inbox never writes to the published roster, discussion notes or GitHub.
// Run each call inside the discussion room's synchronous transaction.
import { recordDecision } from './decisions';
import { clean, isOwner, safeLink } from './notes';
import type { Actor, Result } from './types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const PAGE = 10;
type Status = 'pending' | 'accepted' | 'declined' | 'withdrawn';
type Input = Record<string, unknown>;
type Row = {
  id: string;
  ocp: string;
  author: number;
  login: string;
  orcid: string | null;
  title: string;
  summary: string;
  steps: string;
  links: string;
  test: string;
  created: number;
  status: Status;
  reason: string | null;
  closedUntil?: number | null;
};

// Keep the original acceptance and its timestamp. A separate closure record
// works with existing databases whose status constraint has no 'closed' value.
const rowsWithClosure = "SELECT p.*, printf('OCP-%04d', n.serial) AS ocp, c.expires AS closedUntil FROM origins_proposals p " +
  'JOIN origins_proposal_numbers n ON n.proposal_id=p.id ' +
  'LEFT JOIN origins_closed_proposals c ON c.proposal=p.id ';

function schema(sql: SqlStorage) {
  sql.exec("CREATE TABLE IF NOT EXISTS origins_proposals (" +
    "id TEXT PRIMARY KEY, author INTEGER NOT NULL, request_key TEXT NOT NULL, login TEXT NOT NULL, orcid TEXT," +
    "title TEXT NOT NULL, summary TEXT NOT NULL, steps TEXT NOT NULL, links TEXT NOT NULL, test TEXT NOT NULL," +
    "created INTEGER NOT NULL, resolved INTEGER, reason TEXT," +
    "status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','withdrawn'))," +
    "UNIQUE(author,request_key))");
  sql.exec('CREATE INDEX IF NOT EXISTS origins_mine ON origins_proposals(author, created, id)');
  sql.exec('CREATE INDEX IF NOT EXISTS origins_queue ON origins_proposals(status, created, id)');
  sql.exec('CREATE INDEX IF NOT EXISTS origins_recent ON origins_proposals(created)');
  sql.exec('CREATE INDEX IF NOT EXISTS origins_resolved ON origins_proposals(resolved) WHERE resolved IS NOT NULL');
  sql.exec('CREATE TABLE IF NOT EXISTS origins_closed_proposals (proposal TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
  sql.exec('CREATE INDEX IF NOT EXISTS origins_closed_expiry ON origins_closed_proposals(expires)');
  sql.exec('CREATE TABLE IF NOT EXISTS origins_owner_reviews (proposal TEXT PRIMARY KEY)');
  sql.exec(`CREATE TRIGGER IF NOT EXISTS origins_clear_owner_review AFTER DELETE ON origins_proposals
    BEGIN DELETE FROM origins_owner_reviews WHERE proposal=OLD.id; END`);

  // The UUID remains the only action key. Allocate a private display reference
  // in the same transaction as insertion, including inserts by older clients.
  // AUTOINCREMENT retains only the high-water mark once all proposals expire.
  if (!sql.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='origins_proposal_numbers'").toArray().length) {
    sql.exec(`CREATE TABLE origins_proposal_numbers (
      serial INTEGER PRIMARY KEY AUTOINCREMENT, proposal_id TEXT NOT NULL UNIQUE)`);
    sql.exec('INSERT INTO origins_proposal_numbers(proposal_id) SELECT id FROM origins_proposals ORDER BY created,id');
  }
  sql.exec(`CREATE TRIGGER IF NOT EXISTS origins_assign_number AFTER INSERT ON origins_proposals
    BEGIN INSERT INTO origins_proposal_numbers(proposal_id) VALUES(NEW.id); END`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS origins_clear_number AFTER DELETE ON origins_proposals
    BEGIN DELETE FROM origins_proposal_numbers WHERE proposal_id=OLD.id; END`);
}

export function expireProposals(sql: SqlStorage, now: number) {
  schema(sql);
  sql.exec("DELETE FROM origins_proposals WHERE status='pending' AND created<=?", now - 60 * DAY);
  sql.exec("DELETE FROM origins_proposals WHERE status IN ('declined','withdrawn') AND resolved<=?", now - 30 * DAY);
  // An existing deadline still applies if the closure setting is subsequently removed.
  sql.exec('DELETE FROM origins_proposals WHERE id IN (SELECT proposal FROM origins_closed_proposals WHERE expires<=?)', now);
  sql.exec('DELETE FROM origins_closed_proposals WHERE expires<=?', now);
}

const uuid = (x: unknown): x is string =>
  typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const ok = (body: Input): Result => ({ status: 200, body });
const fail = (status: number, error: string, message: string): Result => ({ status, body: { error, message } });
const invalid = (message: string) => fail(400, 'invalid', message);
const unavailable = () => fail(404, 'not_found', 'This proposal is unavailable.');
const only = (body: Input, fields: string[]) => Object.keys(body).every(key => fields.includes(key));

// Explicit projections prevent account numbers, submission keys and moderation
// history leaking into responses. Only the author can retrieve a decline reason.
function project(sql: SqlStorage, row: Row, actor: Actor, closeEnabled: boolean) {
  const isAuthor = row.author === actor.id;
  const status = row.closedUntil == null ? row.status : 'closed';
  const canClose = status === 'accepted' && closeEnabled && actor.moderator && (!isAuthor || isOwner(actor));
  // Persist only the disclosure bit. Existing acceptances can also recover it
  // from the original numeric identities until the old decision is purged.
  const ownerReviewed = row.status === 'accepted' && sql.exec(
    'SELECT 1 FROM origins_owner_reviews WHERE proposal=? UNION ALL ' +
    "SELECT 1 FROM discussion_decisions WHERE note=? AND paper='T1D-ORIGINS' " +
    "AND action='accept_proposal' AND author=? AND moderator=author LIMIT 1", row.id, row.id, row.author,
  ).toArray().length > 0;
  return {
    id: row.id, ocp: row.ocp, title: row.title, summary: row.summary, steps: row.steps,
    links: JSON.parse(row.links) as string[], test: row.test, login: row.login,
    ...(row.orcid ? { orcid: row.orcid } : {}),
    created: new Date(row.created).toISOString(), status, isAuthor,
    ...(ownerReviewed ? { ownerReviewed: true } : {}),
    ...(canClose ? { canClose: true } : {}),
    ...(row.closedUntil != null ? { expiresAt: new Date(row.closedUntil).toISOString() } : {}),
    ...(row.status === 'pending' ? { expiresAt: new Date(row.created + 60 * DAY).toISOString() } : {}),
    ...(isAuthor && row.status === 'declined' && row.reason ? { reason: row.reason } : {}),
  };
}

function submit(sql: SqlStorage, actor: Actor, body: Input, now: number, closeEnabled: boolean): Result {
  if (!only(body, ['title','summary','steps','links','test','expectedLogin','showOrcid','expectedOrcid','consent','key'])) {
    return invalid('Unexpected proposal field.');
  }
  const { links, key, showOrcid, expectedOrcid } = body;
  if (body.consent !== true) return invalid('Confirm permission to share your proposal before submitting.');
  if (!uuid(key)) return invalid('Invalid submission key.');
  if (typeof showOrcid !== 'boolean' || (!showOrcid && expectedOrcid !== undefined)) return invalid('Invalid ORCID choice.');
  if (actor.login !== body.expectedLogin || (showOrcid && (!actor.orcid || actor.orcid !== expectedOrcid))) {
    return fail(409, 'identity_changed', 'Your sign-in or linked ORCID has changed. Refresh and confirm the byline.');
  }
  const title = clean(body.title, 120);
  const summary = clean(body.summary, 1500, true);
  const steps = clean(body.steps, 6000, true);
  const test = clean(body.test, 3000, true);
  if (!title) return invalid('Give your proposal a one-line title of 1–120 characters.');
  if (!summary) return invalid('Write a plain-English summary of 1–1,500 characters.');
  if (!steps) return invalid('Describe the proposed steps in 1–6,000 characters.');
  if (!test) return invalid('Describe how to test the proposal in 1–3,000 characters.');
  if (!Array.isArray(links) || !links.length || links.length > 4 || !links.every(safeLink)) {
    return invalid('Include 1–4 HTTPS links without credentials, each at most 500 characters.');
  }
  const orcid = showOrcid ? actor.orcid! : null;
  const encoded = JSON.stringify(links);
  const [prior] = sql.exec<Row>(rowsWithClosure + 'WHERE author=? AND request_key=?', actor.id, key).toArray();
  if (prior) {
    if (prior.login !== actor.login || prior.orcid !== orcid || prior.title !== title || prior.summary !== summary ||
        prior.steps !== steps || prior.links !== encoded || prior.test !== test) {
      return fail(409, 'key_reused', 'This submission key was already used for a different proposal.');
    }
    return ok({ proposal: project(sql, prior, actor, closeEnabled) });
  }

  const [quota] = sql.exec<{ daily: number; pending: number; hourly: number }>(
    "SELECT (SELECT count(*) FROM origins_proposals WHERE author=? AND created>?) AS daily," +
    "(SELECT count(*) FROM origins_proposals WHERE author=? AND status='pending') AS pending," +
    "(SELECT count(*) FROM origins_proposals WHERE created>?) AS hourly", actor.id, now - DAY, actor.id, now - HOUR,
  ).toArray();
  if (quota.daily >= 10) return fail(429, 'limit', 'You can submit up to 10 proposals in 24 hours.');
  if (quota.pending >= 20) return fail(429, 'limit', 'You already have 20 proposals awaiting review.');
  if (quota.hourly >= 100) return fail(429, 'limit', 'The proposal queue is busy. Try again in an hour.');

  const id = crypto.randomUUID();
  sql.exec(
    'INSERT INTO origins_proposals (id,author,request_key,login,orcid,title,summary,steps,links,test,created) ' +
    'VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    id, actor.id, key, actor.login, orcid, title, summary, steps, encoded, test, now,
  );
  // RETURNING on the insert would run before the numbering trigger.
  const [created] = sql.exec<Row>(rowsWithClosure + 'WHERE p.id=?', id).toArray();
  if (!created) throw new Error('Proposal reference unavailable');
  return ok({ proposal: project(sql, created, actor, closeEnabled) });
}

function page(sql: SqlStorage, actor: Actor, body: Input, review: boolean, closeEnabled: boolean): Result {
  if (!only(body, review ? ['cursor','status'] : ['cursor'])) return invalid('Unexpected proposal filter.');
  const status = body.status === undefined ? 'pending' : body.status;
  if (status !== 'pending' && status !== 'accepted') return invalid('Choose pending or accepted proposals.');
  const scope = review ? status : 'mine';
  const oldestFirst = scope === 'pending';
  let condition = review ? 'status=? AND c.proposal IS NULL' : 'author=?';
  const params: (number | string)[] = [review ? status : actor.id];
  if (body.cursor !== undefined) {
    const bad = () => invalid('Reopen the list of proposals to start again.');
    if (typeof body.cursor !== 'string') return bad();
    const parts = /^(pending|accepted|mine)\.(\d{1,15})\.([a-f0-9-]{36})$/.exec(body.cursor);
    if (!parts || parts[1] !== scope || !uuid(parts[3])) return bad();
    const at = Number(parts[2]), id = parts[3];
    if (!review && !sql.exec('SELECT id FROM origins_proposals WHERE author=? AND created=? AND id=?',
      actor.id, at, id).toArray().length) return bad();
    condition += oldestFirst ? ' AND (created,id)>(?,?)' : ' AND (created,id)<(?,?)';
    params.push(at, id);
  }
  const dir = oldestFirst ? 'ASC' : 'DESC';
  const rows = sql.exec<Row>(rowsWithClosure + 'WHERE ' + condition +
    ' ORDER BY created ' + dir + ', id ' + dir + ' LIMIT ?', ...params, PAGE + 1).toArray();
  const last = rows[PAGE - 1];
  return ok({
    proposals: rows.slice(0, PAGE).map(row => project(sql, row, actor, closeEnabled)),
    ...(rows.length > PAGE ? { next: [scope, last.created, last.id].join('.') } : {}),
  });
}

function decide(sql: SqlStorage, actor: Actor, body: Input, withdraw: boolean, now: number, closeEnabled: boolean): Result {
  if (!only(body, withdraw ? ['id'] : ['id','action','reason']) || !uuid(body.id)) return invalid('Invalid proposal decision.');
  const action = withdraw ? 'withdraw' : body.action;
  if (!withdraw && action !== 'accept' && action !== 'decline' && !(closeEnabled && action === 'close')) {
    return invalid('This proposal decision is unavailable.');
  }
  if (action !== 'decline' && body.reason !== undefined) return invalid('A private reason is only used when declining.');
  const reason = action === 'decline' ? clean(body.reason, 500, true) : null;
  if (action === 'decline' && !reason) return invalid('Provide a private reason of 1–500 characters.');

  const [prior] = sql.exec<Row>(rowsWithClosure + 'WHERE id=?', body.id).toArray();
  if (!prior || (withdraw && prior.author !== actor.id)) return unavailable();
  if (!withdraw && !isOwner(actor) && prior.author === actor.id) return fail(403, 'self_moderate', 'You cannot review your own proposal.');
  const allowed = action === 'close' ? prior.status === 'accepted' :
    prior.status === 'pending' || (withdraw && prior.status === 'accepted');
  if (prior.closedUntil != null || !allowed) {
    return fail(409, 'status_changed', 'This proposal has changed. Refresh before trying again.');
  }
  const target = { id: prior.id, paper: 'T1D-ORIGINS', author: prior.author, parent: null };
  if (action === 'close') {
    const closedUntil = now + 30 * DAY;
    sql.exec('INSERT INTO origins_closed_proposals(proposal, expires) VALUES(?,?)', prior.id, closedUntil);
    recordDecision(sql, actor, 'close_proposal', target, now);
    return ok({ proposal: project(sql, { ...prior, closedUntil }, actor, closeEnabled) });
  }
  const status = withdraw ? 'withdrawn' : action === 'accept' ? 'accepted' : 'declined';
  sql.exec('UPDATE origins_proposals SET status=?,reason=?,resolved=? WHERE id=?', status, reason, now, prior.id);
  if (withdraw) {
    sql.exec('DELETE FROM origins_owner_reviews WHERE proposal=?', prior.id);
  } else {
    if (status === 'accepted' && actor.id === prior.author) {
      sql.exec('INSERT INTO origins_owner_reviews(proposal) VALUES(?)', prior.id);
    }
    recordDecision(sql, actor, status === 'accepted' ? 'accept_proposal' : 'decline_proposal', target, now);
  }
  return ok({ proposal: project(sql, { ...prior, status, reason }, actor, closeEnabled) });
}

export function proposals(sql: SqlStorage, actor: Actor | null, route: string, body: Input, now: number, closeDays?: string): Result {
  if (!actor || !Number.isSafeInteger(actor.id) || actor.id <= 0) {
    return fail(401, 'sign_in', 'Sign in with GitHub to continue.');
  }
  if ((route === 'proposal-review' || route === 'decide-proposal') && !actor.moderator) {
    return fail(403, 'forbidden', 'Moderator access required.');
  }
  expireProposals(sql, now);
  // Only the server setting can enable closure. Never accept a deadline from a request.
  const closeEnabled = closeDays === '30';
  switch (route) {
    case 'propose': return submit(sql, actor, body, now, closeEnabled);
    case 'my-proposals': return page(sql, actor, body, false, closeEnabled);
    case 'proposal-review': return page(sql, actor, body, true, closeEnabled);
    case 'withdraw-proposal': return decide(sql, actor, body, true, now, closeEnabled);
    case 'decide-proposal': return decide(sql, actor, body, false, now, closeEnabled);
    default: return unavailable();
  }
}
