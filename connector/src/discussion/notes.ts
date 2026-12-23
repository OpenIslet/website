// Synchronous by design. The discussion Durable Object wraps each call in transactionSync,
// including the idempotency, quota, parent and moderation checks before a write.
import { type Decided, recordDecision } from './decisions';
import papers from './papers.json';
import type { Target } from './github-types';
import {
  annotate, applyEdit, cancelEdits, discussionURL, githubSchema, mapping, OCP_BOARD,
  markExpiredOffers, pinState, recordOfferDecision, revisable, stopThreadOffers,
} from './github-store';
import { expireOfferIssues } from './offer-issues';
import type { Actor, Result } from './types';

const paperSections = new Map<string, Set<string>>(papers.map(({ id, sections }) => [id, new Set(sections)]));
paperSections.set(OCP_BOARD, new Set());
const kinds = new Set(['verification', 'finding', 'alternative', 'correction', 'question', 'context', 'issue', 'general']);
const sourceTypes = new Set(['paper', 'note', 'data', 'code', 'other']);
type Source = { type: string; label: string };
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const REPLY_LIMIT = 25;
const WAITING_PER_THREAD = 3;
const PENDING_LIFETIME = 60 * DAY;
export const isOwner = (actor: Actor) => actor.moderator && actor.owner === true;
const BODY_LIMIT = 20_000;
const PREVIEW_LIMIT = 300;
const PUBLIC_PAGE = 5;
const REVIEW_PAGE = 20;
const MINE_PAGE = 50;
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const ok = (body: Record<string, unknown>): Result => ({ status: 200, body });
const fail = (status: number, error: string, message: string): Result => ({ status, body: { error, message } });
const invalid = (message: string) => fail(400, 'invalid', message);
const missing = () => fail(404, 'not_found', 'This note is unavailable.');
const changed = () => fail(409, 'status_changed', 'This note has changed. Refresh before trying again.');
const limited = (message: string) => fail(429, 'limit', message);

type Input = Record<string, unknown>;
export const ORIGINS_PAPER = 'OI-RES-003';
export const ORIGINS_SURFACE = 'ORIGINS-001';
type Placement = 'both' | 'origins';
// The absence of a placement preserves paper-only visibility, including legacy notes.
// Store a response's inherited destination even if its root expires before private history.
export function placementOf(sql: SqlStorage, id: string): Placement | undefined {
  return sql.exec<{ placement: Placement }>('SELECT placement FROM discussion_origins WHERE note=?', id).toArray()[0]?.placement;
}
const placementColumn = '(SELECT placement FROM discussion_origins WHERE note=discussion_notes.id) AS placement';
// Correlate by primary key so even a one-row lookup never scans all placements.
const surfaceFilter = (origins: boolean, table: 'root' | 'discussion_notes' = 'discussion_notes') => origins
  ? `EXISTS (SELECT 1 FROM discussion_origins WHERE note=${table}.id)`
  : `NOT EXISTS (SELECT 1 FROM discussion_origins WHERE note=${table}.id AND placement='origins')`;
const selfReviewColumn = 'EXISTS (SELECT 1 FROM discussion_owner_reviews WHERE note=discussion_notes.id) AS ownerReviewed';
type PublicRow = {
  ownerReviewed?: number;
  placement?: Placement | null;
  id: string;
  paper: string;
  parent: string | null;
  kind: string;
  title: string;
  body: string;
  links: string;
  sources: string | null;
  section: string | null;
  locator: string | null;
  login: string;
  orcid: string | null;
  moderator: number;
  published: number;
  verified: number;
  status: Status;
};
type Status = 'pending' | 'published' | 'declined' | 'withdrawn';
type Row = Omit<PublicRow, 'published'> & {
  author: number;
  request_key: string;
  created: number;
  published: number | null;
  reason: string | null;
  resolved: number | null;
  opener?: Status | null;
};

function schema(sql: SqlStorage) {
  githubSchema(sql);
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_notes (
    id TEXT PRIMARY KEY, paper TEXT NOT NULL, parent TEXT,
    kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, links TEXT NOT NULL,
    sources TEXT, section TEXT, locator TEXT,
    author INTEGER NOT NULL, request_key TEXT NOT NULL, login TEXT NOT NULL, orcid TEXT,
    moderator INTEGER NOT NULL, created INTEGER NOT NULL, published INTEGER, resolved INTEGER,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','declined','withdrawn')),
    reason TEXT, verified INTEGER NOT NULL DEFAULT 0, UNIQUE(author, request_key)
  )`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_forget_credit AFTER DELETE ON discussion_notes
    BEGIN DELETE FROM discussion_github_credit WHERE note=OLD.id; END`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_retract_credit AFTER UPDATE OF status ON discussion_notes
    WHEN NEW.status IN ('withdrawn','declined') AND EXISTS(SELECT 1 FROM discussion_github_credit WHERE note=OLD.id)
    BEGIN DELETE FROM discussion_github_credit WHERE note=OLD.id;
    UPDATE discussion_notes SET orcid=NULL WHERE id=OLD.id; END`);
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_origins (
    note TEXT NOT NULL PRIMARY KEY, placement TEXT NOT NULL CHECK (placement IN ('origins','both'))
  )`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_clear_origins AFTER DELETE ON discussion_notes
    BEGIN DELETE FROM discussion_origins WHERE note=OLD.id; END`);
  // Bind the label to the currently published version, even if moderator configuration changes.
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_owner_reviews (note TEXT PRIMARY KEY)');
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_clear_owner_review AFTER DELETE ON discussion_notes
    BEGIN DELETE FROM discussion_owner_reviews WHERE note=OLD.id; END`);
  // This is a conflict restriction, not history. It only exists after a withdrawn
  // opener has been scrubbed, while its responses can still be moderated.
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_thread_conflicts (
    root TEXT PRIMARY KEY, opener INTEGER NOT NULL CHECK (opener>0)
  )`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_clear_conflict AFTER DELETE ON discussion_notes
    WHEN OLD.parent IS NULL BEGIN DELETE FROM discussion_thread_conflicts WHERE root=OLD.id; END`);
  sql.exec("CREATE INDEX IF NOT EXISTS discussion_notes_threads ON discussion_notes(paper, published, id) WHERE status IN ('published','withdrawn') AND parent IS NULL");
  // Include paper so index-page counts can be read without visiting the long response rows.
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_replies ON discussion_notes(parent, status, paper, published, id)');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_mine ON discussion_notes(author, paper, created, id)');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_review ON discussion_notes(status, created, id)');
  sql.exec("CREATE INDEX IF NOT EXISTS discussion_notes_paper_review ON discussion_notes(paper, created, id) WHERE status='pending'");
  sql.exec("CREATE INDEX IF NOT EXISTS discussion_notes_pending ON discussion_notes(author) WHERE status='pending'");
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_daily ON discussion_notes(author, created)');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_hourly ON discussion_notes(created)');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_notes_resolved ON discussion_notes(resolved) WHERE resolved IS NOT NULL');
}

// A withdrawn opener holds the place of other people's responses. After 30 days its
// text, account and byline go like any withdrawn note. The empty row stays only while
// a response still needs it. A fresh request key avoids clashes between emptied rows.
const HOLDS_RESPONSES = `status='withdrawn' AND EXISTS (SELECT 1 FROM discussion_notes AS child
  WHERE child.parent=discussion_notes.id AND child.status IN ('pending','published'))`;
export function expireNotes(sql: SqlStorage, now: number): void {
  schema(sql);
  expireOfferIssues(sql, now);
  markExpiredOffers(sql, now - PENDING_LIFETIME);
  sql.exec("DELETE FROM discussion_notes WHERE status='pending' AND created<=?", now - PENDING_LIFETIME);
  sql.exec(`INSERT INTO discussion_thread_conflicts (root, opener)
            SELECT id, author FROM discussion_notes
            WHERE parent IS NULL AND resolved<=? AND author>0 AND ${HOLDS_RESPONSES}`, now - 30 * DAY);
  sql.exec(`UPDATE discussion_notes SET author=0, request_key=id, login='', orcid=NULL, moderator=0, kind='context',
              title='', body='', links='[]', sources=NULL, section=NULL, locator=NULL
            WHERE resolved<=? AND author<>0 AND ${HOLDS_RESPONSES}`, now - 30 * DAY);
  sql.exec(`DELETE FROM discussion_notes WHERE resolved<=? AND NOT (${HOLDS_RESPONSES})`, now - 30 * DAY);
}

// Neither projection returns a numeric GitHub ID, idempotency key, or session state.
// Login, moderator byline and optional ORCID are a snapshot of the consented submission.
const publicColumns = 'id, paper, parent, kind, title, body, links, sources, section, locator, login, orcid, moderator, published, verified, status, ' + placementColumn + ', ' + selfReviewColumn;
// Every public read of an opener passes through here before anything is projected.
const withhold = (row: PublicRow): PublicRow => row.status !== 'withdrawn' ? row : {
  id: row.id, paper: row.paper, placement: row.placement, parent: null, kind: 'context', title: '', body: '', links: '[]', sources: null,
  section: null, locator: null, login: '', orcid: null, moderator: 0, published: row.published, verified: 0, status: row.status,
};
function byline(row: Row | PublicRow) {
  return {
    id: row.id, paper: row.paper, kind: row.kind, title: row.title, login: row.login,
    ...(row.section ? { section: row.section } : {}),
    ...(row.locator ? { locator: row.locator } : {}),
    ...(row.orcid ? { orcid: row.orcid } : {}),
    ...(row.placement ? { placement: row.placement } : {}),
    ...(row.parent ? { parent: row.parent } : {}),
    ...('opener' in row && row.opener === 'withdrawn' ? { openerWithdrawn: true } : {}),
    moderator: !!row.moderator, verified: !!row.verified,
    ...(row.status === 'published' && row.ownerReviewed ? { ownerReviewed: true } : {}),
  };
}

function bylineAndText(row: Row | PublicRow) {
  return {
    ...byline(row), body: row.body, links: JSON.parse(row.links) as string[],
    ...(row.sources ? { sources: JSON.parse(row.sources) as Source[] } : {}),
  };
}

function privateNote(row: Row) {
  return {
    ...bylineAndText(row), created: new Date(row.created).toISOString(), status: row.status,
    ...(row.status === 'pending' ? { expiresAt: new Date(row.created + PENDING_LIFETIME).toISOString() } : {}),
    ...(row.reason ? { reason: row.reason } : {}),
    ...(row.published !== null ? { published: new Date(row.published).toISOString() } : {}),
  };
}

function publicNote(row: PublicRow, replies: ReturnType<typeof bylineAndText>[] = []) {
  return {
    ...bylineAndText(row), ...(row.status === 'withdrawn' ? { withdrawn: true } : {}),
    published: new Date(row.published).toISOString(), replies,
  };
}

// The header gets just two numbers. Start at public roots so even an orphaned
// response cannot count, and keep both lookups within the covering index.
function counts(sql: SqlStorage, paper: string, origins: boolean): Result {
  const [totals] = sql.exec<{ threads: number; responses: number }>(
    `SELECT count(*) AS threads, coalesce(sum(n), 0) AS responses FROM (
       SELECT root.status, (SELECT count(*) FROM discussion_notes AS child
                            WHERE child.parent=root.id AND child.status='published' AND child.paper=root.paper) AS n
       FROM discussion_notes AS root WHERE root.parent IS NULL AND root.status IN ('published','withdrawn') AND root.paper=? AND ${surfaceFilter(origins, 'root')}
     ) WHERE status='published' OR n>0`, paper,
  ).toArray();
  return ok({ threads: totals.threads, responses: totals.responses });
}

// Read one aggregate per root, never the full response bodies on the index.
// Pending responses have no effect on the public count or activity time.
function summaries(sql: SqlStorage, paper: string, roots: PublicRow[]) {
  if (!roots.length) return [];
  const ids = roots.map(r => r.id);
  const stats = sql.exec<{ parent: string; n: number; latest: number }>(
    `SELECT parent, count(*) AS n, max(published) AS latest FROM discussion_notes
     WHERE paper=? AND status='published' AND parent IN (${ids.map(() => '?').join(',')})
     GROUP BY parent`, paper, ...ids,
  ).toArray();
  return roots.map(row => {
    const responses = stats.find(s => s.parent === row.id);
    // Restrict the allocation and cut only between complete Unicode code points.
    const excerpt = Array.from(row.body.slice(0, PREVIEW_LIMIT * 2)).slice(0, PREVIEW_LIMIT).join('');
    const bodyTruncated = excerpt.length < row.body.length;
    return {
      ...byline(row), ...(row.status === 'withdrawn' ? { withdrawn: true } : {}), published: new Date(row.published).toISOString(),
      body: bodyTruncated ? excerpt.trimEnd() + '…' : excerpt, bodyTruncated,
      wordCount: row.body ? row.body.split(/\s+/u).length : 0, links: [], sourceCount: JSON.parse(row.links).length,
      responseCount: responses?.n ?? 0,
      ...(responses ? { lastResponseAt: new Date(responses.latest).toISOString() } : {}),
    };
  });
}

function thread(sql: SqlStorage, paper: string, id: unknown, origins: boolean, reviewer?: number): Result {
  if (!uuid(id)) return invalid('Invalid note ID.');
  // A private reply ID must not reveal its parent even when the parent is public.
  const [root] = sql.exec<PublicRow>(
    `SELECT ${publicColumns} FROM discussion_notes WHERE paper=? AND parent IS NULL AND status IN ('published','withdrawn')
      AND ${surfaceFilter(origins)} AND id=(SELECT coalesce(parent, id) FROM discussion_notes WHERE paper=? AND id=?
              AND (status='published' OR (status='withdrawn' AND parent IS NULL)))`,
    paper, paper, id,
  ).toArray();
  if (!root) return missing();
  const replies = sql.exec<PublicRow>(
    `SELECT ${publicColumns} FROM discussion_notes WHERE paper=? AND parent=? AND status='published'
     ORDER BY published, id`, paper, root.id,
  ).toArray();
  if (root.status === 'withdrawn' && !replies.length) return missing();
  // Only project ownership flags to the moderator who needs them. Login names can change.
  if (!reviewer) return ok({ note: publicNote(withhold(root), replies.map(child => publicNote(child))) });
  const ownThread = opened(sql, root.id, reviewer);
  const authored = new Set(sql.exec<{id: string}>(
    "SELECT id FROM discussion_notes WHERE parent=? AND author=? AND status='published'", root.id, reviewer,
  ).toArray().map(row => row.id));
  const children = replies.map(child => ({
    ...publicNote(child), ...(authored.has(child.id) ? { isAuthor: true } : {}),
  }));
  return ok({ note: {
    ...publicNote(withhold(root), children), ...(ownThread ? { ownThread: true, isAuthor: true } : {}),
  } });
}

// A cursor only chooses the next position within the original paper and list.
// It never grants access. The ID breaks timestamp ties without exposing SQLite row IDs.
type List = { route: 'notes'; paper: string } | { route: 'review'; paper?: string; reviewer: number } | { route: 'mine'; paper: string; author: number };
function page(sql: SqlStorage, list: List, cursor: unknown, origins = false): Result {
  const { route, paper } = list;
  const review = route === 'review';
  const scope = route + '/' + (paper ?? '') + (origins ? '/' + ORIGINS_SURFACE : '');
  const limit = review ? REVIEW_PAGE : route === 'mine' ? MINE_PAGE : PUBLIC_PAGE;
  const field = route === 'notes' ? 'published' : 'created';
  const dir = review ? 'ASC' : 'DESC';
  const params: (number | string)[] = [];
  // A withdrawn opener is listed only for the published responses beneath it.
  let where = review ? "status='pending'" : `status IN ('published','withdrawn') AND parent IS NULL
    AND (status='published' OR EXISTS (SELECT 1 FROM discussion_notes AS child
         WHERE child.parent=discussion_notes.id AND child.status='published' AND child.paper=discussion_notes.paper))`;
  if (route === 'mine') {
    where = 'author=?';
    params.push(list.author);
  }
  if (paper) {
    where += ' AND paper=?';
    params.push(paper);
  }
  if (!review) where += ' AND ' + surfaceFilter(origins);
  if (cursor !== undefined) {
    if (typeof cursor !== 'string' || cursor.length > 200 || !/^[A-Za-z0-9_-]+$/.test(cursor)) return invalid('Invalid cursor.');
    let parts: string[];
    try {
      parts = atob(cursor.replace(/-/g, '+').replace(/_/g, '/')).split('|');
    } catch {
      return invalid('Invalid cursor.');
    }
    const [origin, time, id] = parts;
    if (parts.length !== 3 || origin !== scope || !/^\d{1,15}$/.test(time) || !uuid(id)) return invalid('Invalid cursor.');
    // Bind the private cursor to a note in this account without encoding a GitHub ID in the URL.
    if (route === 'mine' && !sql.exec(
      `SELECT 1 FROM discussion_notes WHERE id=? AND author=? AND paper=? AND created=? AND ${surfaceFilter(origins)}`,
      id, list.author, paper, Number(time),
    ).toArray().length) return invalid('This page is unavailable. Reopen your notes to start again.');
    where += ` AND (${field}, id) ${review ? '>' : '<'} (?, ?)`;
    params.push(Number(time), id);
  }
  const query = `FROM discussion_notes WHERE ${where} ORDER BY ${field} ${dir}, id ${dir} LIMIT ?`;
  const rows = route === 'notes'
    ? sql.exec<PublicRow>(`SELECT ${publicColumns} ${query}`, ...params, limit + 1).toArray().map(withhold)
    : sql.exec<Row>(`SELECT *, ${placementColumn}, ${selfReviewColumn}, (SELECT status FROM discussion_notes AS root WHERE root.id=discussion_notes.parent) AS opener
                     ${query}`, ...params, limit + 1).toArray();
  let next: string | undefined;
  if (rows.length > limit) {
    rows.pop();
    const last = rows[limit - 1];
    const time = 'created' in last ? last.created : last.published;
    next = btoa(`${scope}|${time}|${last.id}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return ok({
    notes: route === 'notes' ? summaries(sql, paper, rows as PublicRow[]) : (rows as Row[]).map(row =>
      review ? {
        ...privateNote(row), isAuthor: row.author === list.reviewer, ...approvedVersion(sql, row.id),
        ...(row.author !== list.reviewer && opened(sql, row.parent, list.reviewer) ? { ownThread: true } : {}),
      } : privateNote(row)),
    ...(next ? { next } : {}),
  });
}

// The reviewer of an edit needs the version readers see now. It is already public.
function approvedVersion(sql: SqlStorage, id: string) {
  const [approved] = sql.exec<{ title: string; body: string }>(
    `SELECT n.title, n.body FROM discussion_github AS g JOIN discussion_notes AS n ON n.id=g.canonical
     WHERE g.note=? AND g.canonical<>g.note AND n.status='published'`, id).toArray();
  return approved ? { approved: { title: approved.title, body: approved.body } } : {};
}

export function clean(value: unknown, max: number, multiline = false): string | null {
  if (typeof value !== 'string' || value.length > max) return null;
  // Reject control characters, unpaired surrogates and directional overrides.
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(value)) return null;
  if (!multiline && /[\r\n\t\u2028\u2029]/.test(value)) return null;
  // Empty-looking reasons, questions and titles cannot consist of zero-width marks alone.
  if (!/[^\s\p{Default_Ignorable_Code_Point}]/u.test(value)) return '';
  return value.replace(/\r\n?/g, '\n').trim();
}

export function safeLink(value: unknown): boolean {
  const text = clean(value, 500);
  if (!text || text !== value || !/^https:\/\/[^/?#]+/i.test(text) || /[\s\\]/.test(text)) return false;
  if (text.slice(8).split(/[/?#]/, 1)[0].includes('@')) return false;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

// Link labels are positional. Preserve the exact number and order of evidence links
// and store only the two approved fields, even when the caller supplies an object.
function sourceLabels(input: unknown, count: number): Source[] | null {
  if (!Array.isArray(input) || input.length !== count) return null;
  const sources: Source[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        Object.keys(item).some(key => key !== 'type' && key !== 'label') || !sourceTypes.has(item.type)) return null;
    const label = item.label === undefined ? '' : clean(item.label, 100);
    if (label === null) return null;
    sources.push({ type: item.type, label });
  }
  return sources;
}

function rootStatus(sql: SqlStorage, paper: string, id: string): Status | undefined {
  return sql.exec<{ status: Status }>(
    'SELECT status FROM discussion_notes WHERE id=? AND paper=? AND parent IS NULL', id, paper,
  ).toArray()[0]?.status;
}

// A replacement of a published reply uses its existing slot. A previously
// withdrawn reply needs a free slot before it can return to the page.
function fullThread(sql: SqlStorage, parent: string, replacing = ''): boolean {
  const [row] = sql.exec<{ n: number }>(
    "SELECT count(*) AS n FROM discussion_notes WHERE parent=? AND status='published' AND id<>?", parent, replacing,
  ).toArray();
  return row.n >= REPLY_LIMIT;
}

export function submit(sql: SqlStorage, user: Actor, paper: string, input: Input, now: number,
                       revisingExisting = false, source: 'github' | 'website' = 'website'): Result {
  const fields = ['paper', 'kind', 'title', 'body', 'links', 'sources', 'section', 'locator', 'parent', 'placement', 'showOrcid', 'consent', 'key', 'expectedLogin', 'expectedOrcid'];
  if (Object.keys(input).some(k => !fields.includes(k))) return invalid('Unexpected note field.');
  const { kind, links, key, parent, showOrcid, expectedLogin, expectedOrcid } = input;
  if (input.consent !== true) return invalid('Please agree to publication before submitting.');
  if (!uuid(key)) return invalid('Invalid submission key.');
  if (typeof showOrcid !== 'boolean' || (!showOrcid && expectedOrcid !== undefined)) return invalid('Invalid ORCID choice.');
  if (expectedLogin !== user.login || (showOrcid && (!user.orcid || expectedOrcid !== user.orcid))) {
    return fail(409, 'identity_changed', 'Your sign-in or linked ORCID has changed. Refresh and confirm the byline.');
  }
  if (typeof kind !== 'string' || !kinds.has(kind)) return invalid('Choose a note type.');
  if (parent !== undefined && !uuid(parent)) return invalid('Invalid response target.');
  if (input.placement !== undefined && (parent !== undefined || paper !== ORIGINS_PAPER ||
      (input.placement !== 'both' && input.placement !== 'origins'))) {
    return invalid('Choose an available discussion destination. Responses follow the original thread.');
  }
  const title = input.title === undefined ? '' : clean(input.title, 120);
  const body = clean(input.body, BODY_LIMIT, true);
  if (title === null) return invalid('Use a single line of up to 120 characters for the title.');
  if (!title) return invalid('Give your contribution a short title.');
  if (!body) return invalid('Use 1–20,000 characters for your contribution.');
  if (!Array.isArray(links) || links.length > 8 || !links.every(safeLink)) {
    return invalid('Include up to eight HTTPS links without credentials, each at most 500 characters.');
  }
  const { section } = input;
  if (section !== undefined && (typeof section !== 'string' || !paperSections.get(paper)?.has(section))) {
    return invalid('Choose a section from this paper.');
  }
  const location = input.locator === undefined ? '' : clean(input.locator, 160);
  if (location === null) return invalid('Use a single line of up to 160 characters for the figure or phrase.');
  const locator = location || null;
  const sources = sourceLabels(input.sources, links.length);
  if (input.sources !== undefined && !sources) return invalid('Choose a source type for each link. Optional labels can have up to 100 characters.');
  const encodedSources = sources ? JSON.stringify(sources) : null;
  const orcid = showOrcid ? user.orcid! : null;
  const encodedLinks = JSON.stringify(links);
  const prior = sql.exec<Row>(`SELECT *, ${placementColumn}, ${selfReviewColumn} FROM discussion_notes WHERE author=? AND request_key=?`, user.id, key).toArray()[0];
  if (prior) {
    // The parent can expire before a retracted reply. Replaying the same key
    // must still return that reply with the destination stored at submission.
    if ((!parent && (prior.placement ?? undefined) !== input.placement) ||
        prior.paper !== paper || prior.kind !== kind || prior.title !== title || prior.body !== body ||
        prior.links !== encodedLinks || prior.sources !== encodedSources || prior.section !== (section ?? null) ||
        prior.locator !== locator || prior.parent !== (parent ?? null) || prior.orcid !== orcid || prior.login !== user.login) {
      return fail(409, 'key_reused', 'This submission key was already used for different content.');
    }
    return ok({ note: privateNote(prior) });
  }
  if (parent) {
    if (!revisingExisting) {
      if (rootStatus(sql, paper, parent) !== 'published') return fail(409, 'thread_unavailable', 'Choose a published thread on this paper.');
      if (fullThread(sql, parent)) return limited('This thread has reached 25 responses. Start a new thread instead.');
    }
    const [row] = sql.exec<{ n: number }>(
      "SELECT count(*) AS n FROM discussion_notes WHERE parent=? AND status='pending' AND author=?", parent, user.id,
    ).toArray();
    if (row.n >= WAITING_PER_THREAD) return limited('You already have three responses awaiting review in this thread.');
  }

  // The two channels have separate hourly budgets. The same account still
  // shares its rolling daily and pending limits across both channels.
  const [{ daily, pending, hourly }] = sql.exec<{ daily: number; pending: number; hourly: number }>(
    `SELECT (SELECT count(*) FROM discussion_notes WHERE author=? AND created>?) AS daily,
            (SELECT count(*) FROM discussion_notes WHERE author=? AND status='pending') AS pending,
            (SELECT count(*) FROM discussion_notes AS n
              LEFT JOIN discussion_github AS g ON g.note=n.id
              WHERE n.created>? AND coalesce(g.native,0)=?) AS hourly`,
    user.id, now - DAY, user.id, now - HOUR, Number(source === 'github'),
  ).toArray();
  if (daily >= 10) return limited('You can submit up to 10 contributions in 24 hours.');
  if (pending >= 20) return limited('You already have 20 notes awaiting review.');
  if (hourly >= 100) return limited('The discussion queue is busy. Try again in an hour.');

  const id = crypto.randomUUID();
  sql.exec(
    `INSERT INTO discussion_notes (id, paper, parent, kind, title, body, links, sources, section, locator,
                                   author, request_key, login, orcid, moderator, created)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, paper, parent ?? null, kind, title, body, encodedLinks, encodedSources, section ?? null, locator,
    user.id, key, user.login, orcid, Number(user.moderator), now,
  );
  const placement = parent ? placementOf(sql, parent) : input.placement;
  if (placement) sql.exec('INSERT INTO discussion_origins(note, placement) VALUES(?, ?)', id, placement);
  return ok({ note: privateNote(sql.exec<Row>(`SELECT *, ${placementColumn}, ${selfReviewColumn} FROM discussion_notes WHERE id=?`, id).toArray()[0]) });
}

function decide(sql: SqlStorage, user: Actor, withdraw: boolean, input: Input, now: number): Result {
  const fields = withdraw ? ['id'] : ['id', 'action', 'reason'];
  if (Object.keys(input).some(k => !fields.includes(k)) || !uuid(input.id)) return invalid('Invalid decision.');
  const { id } = input;
  const action = withdraw ? 'withdraw' : input.action;
  const [row] = sql.exec<Row>('SELECT * FROM discussion_notes WHERE id=?', id).toArray();
  if (!row || (withdraw && row.author !== user.id)) return missing();
  if (action === 'publish') {
    // A response sent before its opener was withdrawn still gets a normal review.
    if (row.status !== 'pending' || (row.parent && !['published', 'withdrawn'].includes(rootStatus(sql, row.paper, row.parent) ?? ''))) return changed();
    if (!isOwner(user) && user.id === row.author) return fail(403, 'self_publish', 'Another moderator must review and publish your contribution.');
    if (row.parent && fullThread(sql, row.parent, mapping(sql, id)?.canonical)) {
      return fail(409, 'thread_full', 'This thread now has 25 published responses. Decline with a reason or wait for a space.');
    }
    sql.exec("UPDATE discussion_notes SET status='published', published=?, verified=0 WHERE id=?", now, id);
  } else if (action === 'verify' || action === 'unverify') {
    if (row.status !== 'published') return changed();
    if (user.id === row.author) return fail(403, 'self_verify', 'A different moderator must change the check on this note.');
    if (Boolean(row.verified) === (action === 'verify')) return changed();
    sql.exec('UPDATE discussion_notes SET verified=? WHERE id=?', Number(action === 'verify'), id);
  } else if (withdraw || action === 'decline' || action === 'remove') {
    if (withdraw ? !['pending', 'published'].includes(row.status) : row.status !== (action === 'decline' ? 'pending' : 'published')) {
      return changed();
    }
    if (!withdraw && !isOwner(user) && user.id === row.author) return fail(403, 'self_moderate', 'Use My notes to withdraw your own contribution.');
    const reason = withdraw ? null : clean(input.reason, 500, true);
    if (!withdraw && !reason) return invalid('Give the author a reason in 1–500 characters.');
    sql.exec('UPDATE discussion_notes SET status=?, reason=?, resolved=?, verified=0 WHERE id=?',
      withdraw ? 'withdrawn' : 'declined', reason, now, id);
    // If this was the last active child, remove the empty parent and its
    // conflict marker in this transaction, without waiting for a daily alarm.
    if (row.parent) sql.exec(`DELETE FROM discussion_notes WHERE id=? AND author=0
      AND status='withdrawn' AND NOT (${HOLDS_RESPONSES})`, row.parent);
    // Withdrawing takes back only the author's own words. A moderator's removal closes the whole
    // thread atomically. Never copy the root author's private reason to another author.
    if (!row.parent && !withdraw) {
      sql.exec(`UPDATE discussion_notes SET status='declined', reason=?, resolved=?, verified=0
                WHERE parent=? AND status IN ('pending','published')`,
        'The original note is no longer available.', now, id);
    }
  } else {
    return invalid('Unknown moderation action.');
  }
  return ok({ ok: true });
}

function opened(sql: SqlStorage, root: string | null, account: number): boolean {
  if (!root) return false;
  const [row] = sql.exec<{opener:number|null}>(
    `SELECT coalesce(nullif(n.author,0), c.opener) AS opener FROM discussion_notes n
     LEFT JOIN discussion_thread_conflicts c ON c.root=n.id WHERE n.id=? AND n.parent IS NULL`, root,
  ).toArray();
  // An absent identity is never permission to decide. The audit log can expire independently.
  return !row?.opener || row.opener === account;
}

// The sole configured owner can decide on their own contributions and threads.
// Self-verification remains blocked. All successful decisions leave a private record.
function moderate(sql: SqlStorage, user: Actor, input: Input, now: number): Result {
  const select = 'SELECT id, paper, parent, author FROM discussion_notes WHERE ';
  const note = uuid(input.id) ? sql.exec<Decided>(select + 'id=?', input.id).toArray()[0] : undefined;
  if (!isOwner(user) && note && note.author !== user.id && opened(sql, note.parent, user.id)) {
    return fail(403, 'own_thread', 'Another moderator must decide on responses in a thread you opened.');
  }
  // Removing an opener closes its responses too. Read them before their status changes.
  const closing = note && input.action === 'remove'
    ? sql.exec<Decided>(select + "parent=? AND status IN ('pending','published')", note.id).toArray() : [];
  if (!isOwner(user) && closing.some(child => child.author === user.id)) {
    return fail(403, 'self_moderate', 'Withdraw your own response first or ask another moderator to remove this thread.');
  }
  const result = decide(sql, user, false, input, now);
  if (note && result.status === 200) {
    if (input.action === 'publish') {
      const canonical = mapping(sql, note.id)?.canonical ?? note.id;
      if (user.id === note.author) {
        sql.exec('INSERT OR IGNORE INTO discussion_owner_reviews (note) VALUES (?)', canonical);
      } else {
        sql.exec('DELETE FROM discussion_owner_reviews WHERE note=?', canonical);
      }
    }
    if (input.action === 'remove' && !note.parent) stopThreadOffers(sql, note.id);
    recordDecision(sql, user, String(input.action), note, now);
    for (const response of closing) recordDecision(sql, user, 'remove_with_thread', response, now);
  }
  return result;
}

type Options = {targets?: Target[]};
export function notes(sql: SqlStorage, user: Actor | null, route: string, body: Input, now: number, options:Options={}): Result {
  const targets = options.targets ?? [];
  return annotate(sql, processNote(sql,user,route,body,now,targets),targets);
}
function processNote(sql: SqlStorage, user: Actor | null, route: string, body: Input, now: number, targets:Target[]): Result {
  const review = route === 'review';
  const publicRead = route === 'bridge' || route === 'counts' || route === 'notes' || route === 'thread';
  if (!user && !publicRead) return fail(401, 'sign_in', 'Sign in with GitHub.');
  if ((review || route === 'moderate') && !user?.moderator) return fail(403, 'forbidden', 'Moderator access required.');
  // The alarm can arrive late. Expire private records in the same transaction before
  // reads, decisions, reply cascades, quota checks or idempotent submission lookups.
  // Public endpoints select only published rows and never need to purge.
  if (publicRead) schema(sql);
  else expireNotes(sql, now);
  const origins = body.surface === ORIGINS_SURFACE;
  if (body.surface !== undefined && (!origins || body.paper !== ORIGINS_PAPER ||
      !['notes', 'thread', 'counts', 'mine'].includes(route))) return invalid('Unknown discussion surface.');
  if (route === 'moderate' || route === 'withdraw') {
    const {revision, ...decision} = body;
    const m=uuid(body.id) ? mapping(sql,body.id) : undefined;
    // Never let a stale moderation tab approve text edited after it was opened.
    if (m?.native) {
      if (route==='withdraw' && !sql.exec('SELECT id FROM discussion_notes WHERE id=? AND author=?',m.note,user!.id).toArray().length) return missing();
      if (!uuid(revision) || revision!==m.revision) return changed();
      if (m.note!==m.canonical && decision.action==='publish' &&
          !revisable(sql,m.canonical)) return changed();
    } else if (revision!==undefined) return changed();
    const result=route==='moderate' ? moderate(sql,user!,decision,now) : decide(sql,user!,true,decision,now);
    if (result.status===200 && m?.native) recordOfferDecision(sql,m,route==='withdraw'?'withdraw':decision.action);
    if (result.status===200 && m?.native && m.note!==m.canonical && decision.action==='publish') applyEdit(sql,m,now);
    if (result.status===200 && (route==='withdraw' || decision.action==='remove')) cancelEdits(sql,String(body.id));
    return result;
  }
  const { paper } = body;
  if (review && paper === undefined) return page(sql, { route, reviewer: user!.id }, body.cursor);
  if (typeof paper !== 'string' || !paperSections.has(paper)) return invalid('Unknown paper.');
  const target=targets.find(t=>t.paper===paper && pinState(sql,t)!=='conflict');
  // Show the source discussion only after one confirmed read.
  if (route === 'bridge') return ok(target && pinState(sql,target)==='pinned' ? {url:discussionURL(target)} : {});
  if (route === 'counts') return counts(sql, paper, origins);
  if (review) return page(sql, { route, paper, reviewer: user!.id }, body.cursor);
  if (route === 'notes') return page(sql, { route, paper }, body.cursor, origins);
  if (route === 'thread') return thread(sql, paper, body.id, origins, user?.moderator ? user.id : undefined);
  // Internal historical fixtures may seed a local row. The HTTP adapter and
  // room both disallow this route. There is no outbound queue or copy permission.
  if (route === 'submit') return submit(sql,user!,paper,body,now);
  if (route === 'mine') return page(sql, { route, paper, author: user!.id }, body.cursor, origins);
  return missing();
}
