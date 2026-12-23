// This table relates a local contribution to one immutable, operator-selected
// discussion. No GitHub author tokens or additional copies of note text here.
import papers from './papers.json';
import {sha256Hex} from '../core/queue/crypto';
import { issueSchema } from './offer-issues';
import type { BridgeEnv, Target } from './github-types';
import type { Result } from './types';

// A separately pinned discussion, never a research paper or a candidate placement.
export const OCP_BOARD = 'OCP-BOARD';
const known = new Set([...papers.map(p => p.id), OCP_BOARD]);
const positive = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
export const discussionURL = (t: Target) => 'https://github.com/'+t.owner+'/'+t.repo+'/discussions/'+t.number;
export const binding = (t: Target) => JSON.stringify([t.paper, discussionURL(t), t.repositoryId, t.discussionId, t.botLogin]);

// GitHub may return a different newline convention. Only line breaks are
// interchangeable. Keep every space, including those on the sharing line.
export const normalizeGitHubLines = (text:string) => text.replace(/\r\n?/g,'\n');

// Bind optional verified credit to one post, including the untrimmed text,
// the sharing command, and the immutable reply parent on GitHub.
export function creditDigest(t:Target,account:number,login:string,parent:string|null,url:string,text:string) {
  return sha256Hex(JSON.stringify(['discussion-credit',binding(t),account,login,parent,url,normalizeGitHubLines(text)]));
}

export function githubTargets(env: BridgeEnv): Target[] {
  if (env.DISCUSSION_GITHUB_OPEN !== 'true' || !env.DISCUSSION_GITHUB_PRIVATE_KEY ||
      !/^[1-9]\d*$/.test(env.DISCUSSION_GITHUB_APP_ID ?? '') ||
      !/^[1-9]\d*$/.test(env.DISCUSSION_GITHUB_INSTALLATION_ID ?? '')) return [];
  try {
    const rows = JSON.parse(env.DISCUSSION_GITHUB_TARGETS ?? '') as Target[];
    if (!Array.isArray(rows)) return [];
    // A malformed target cannot disable unrelated discussions. Reject both
    // sides of a duplicate binding rather than making row order meaningful.
    const valid = rows.filter(row => row && known.has(row.paper) && positive(row.repositoryId) && positive(row.number) &&
      typeof row.owner==='string' && /^[a-z0-9][a-z0-9-]{0,38}$/i.test(row.owner) &&
      typeof row.repo==='string' && /^[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(row.repo) &&
      typeof row.discussionId==='string' && /^[a-zA-Z0-9_=-]{3,160}$/.test(row.discussionId) &&
      typeof row.botLogin==='string' && /^[a-z0-9-]{1,80}\[bot\]$/i.test(row.botLogin));
    const keys = (row:Target)=>['paper:'+row.paper, 'node:'+row.discussionId,
      'repo:'+row.repositoryId+'/'+row.number, discussionURL(row).toLowerCase()];
    const counts=new Map<string,number>();
    for(const row of valid) for(const key of keys(row)) counts.set(key,(counts.get(key)??0)+1);
    return valid.filter(row=>keys(row).every(key=>counts.get(key)===1));
  } catch { return []; }
}

export type Mapping = {
  note: string; canonical: string; paper: string; target: string; native: number;
  remote: string|null; url: string|null; fingerprint: string|null; revision: string|null;
};

export function githubSchema(sql: SqlStorage) {
  issueSchema(sql);
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_github_credit(note TEXT PRIMARY KEY,digest TEXT NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_github_ai (note TEXT PRIMARY KEY, revision TEXT NOT NULL)');

  sql.exec('CREATE TABLE IF NOT EXISTS discussion_github_targets ('+
    'paper TEXT PRIMARY KEY, topic TEXT UNIQUE NOT NULL, url TEXT UNIQUE NOT NULL, target TEXT NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_github ('+
    'note TEXT PRIMARY KEY, canonical TEXT NOT NULL, paper TEXT NOT NULL, target TEXT NOT NULL, native INTEGER NOT NULL CHECK(native=1),'+
    'remote TEXT, url TEXT, fingerprint TEXT, revision TEXT)');
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_github_approvals(note TEXT NOT NULL, revision TEXT PRIMARY KEY, decided INTEGER NOT NULL)');
  // Matching data only. Remember the destination after the local text has
  // expired, and distinguish a local removal from a reversible GitHub pause.
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_github_origin (
    remote TEXT PRIMARY KEY, target TEXT NOT NULL, parent TEXT, placement TEXT, stopped INTEGER NOT NULL DEFAULT 0
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_github_versions (
    remote TEXT NOT NULL, fingerprint TEXT NOT NULL, state TEXT NOT NULL, PRIMARY KEY(remote, fingerprint)
  )`);
  // An OCP reference follows the GitHub opening comment through all approved
  // edits and renewed offers. Keep only matching data after text expiry.
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_ocp_numbers (
    serial INTEGER PRIMARY KEY AUTOINCREMENT, remote TEXT NOT NULL UNIQUE, url TEXT NOT NULL UNIQUE
  )`);
  sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS discussion_github_remote ON discussion_github(remote) WHERE note=canonical');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_github_edits ON discussion_github(canonical)');
  sql.exec('CREATE INDEX IF NOT EXISTS discussion_github_target ON discussion_github(target, native)');
}

// This is a transient permission for one pending revision. It stores no
// contributor text or account. Existing mappings have no grant by default.
export function setAIConsent(sql:SqlStorage,note:string,revision:string,granted:boolean) {
  if (!granted) {
    sql.exec('DELETE FROM discussion_github_ai WHERE note=?',note);
    return;
  }
  // Install these after the first imported row, once both schemas exist.
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_ai_status AFTER UPDATE OF status ON discussion_notes
    WHEN NEW.status<>'pending' BEGIN DELETE FROM discussion_github_ai WHERE note=OLD.id; END`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_ai_erase AFTER DELETE ON discussion_notes
    BEGIN DELETE FROM discussion_github_ai WHERE note=OLD.id; END`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_ai_unlink AFTER DELETE ON discussion_github
    BEGIN DELETE FROM discussion_github_ai WHERE note=OLD.note; END`);
  sql.exec(`CREATE TRIGGER IF NOT EXISTS discussion_ai_revision AFTER UPDATE OF revision ON discussion_github
    BEGIN DELETE FROM discussion_github_ai WHERE note=OLD.note; END`);
  sql.exec('INSERT OR REPLACE INTO discussion_github_ai (note,revision) VALUES(?,?)',note,revision);
}
export function aiConsent(sql:SqlStorage, id:string, revision:string):boolean {
  if (!id || !revision) return false;
  return sql.exec(`SELECT 1 FROM discussion_github_ai a
    JOIN discussion_github g ON g.note=a.note AND g.revision=a.revision
    JOIN discussion_notes n ON n.id=g.note AND n.paper=g.paper
    JOIN discussion_github_origin o ON o.remote=g.remote AND o.target=g.target
    WHERE a.note=? AND a.revision=? AND g.native=1 AND g.url IS NOT NULL
    AND g.fingerprint IS NOT NULL AND n.status='pending' AND o.stopped=0`,id,revision).toArray().length===1;
}

// Derive the scan-friendly title from this projection only. Never read more
// text than the caller already receives or change old moderation fingerprints.
export function shortTitle(body:string):string {
  const line=body.split('\n',1)[0].replace(/^\s*(?:#+|>|[-*+])\s+/,'').replace(/\s+/g,' ').trim();
  const first=line.match(/^.*?[.!?](?=\s|$)/)?.[0] || line;
  if(first.length<=90) return first;
  const cut=first.slice(0,88).replace(/[\uD800-\uDBFF]$/,'');
  return (cut.lastIndexOf(' ')>48 ? cut.slice(0,cut.lastIndexOf(' ')) : cut)+'…';
}

// A pending draft is still deleted on schedule. Allow just one new offer of
// the same version, only after a complete read confirms ongoing permission.
export function markExpiredOffers(sql:SqlStorage, before:number) {
  sql.exec(`INSERT OR IGNORE INTO discussion_github_versions(remote,fingerprint,state)
    SELECT g.remote,g.fingerprint,'retry' FROM discussion_github g JOIN discussion_notes n ON n.id=g.note
    WHERE n.status='pending' AND n.created<=? AND g.native=1 AND g.remote IS NOT NULL AND g.fingerprint IS NOT NULL`, before);
}

export function recordOfferDecision(sql:SqlStorage,m:Mapping,action:unknown) {
  if (!m.native || !m.remote) return;
  if (m.canonical===m.note && (action==='withdraw'||action==='remove'))
    sql.exec('UPDATE discussion_github_origin SET stopped=1 WHERE remote=?',m.remote);
  if (m.fingerprint && action==='publish')
    sql.exec("DELETE FROM discussion_github_versions WHERE remote=? AND fingerprint=? AND state='retried'",m.remote,m.fingerprint);
  if (m.fingerprint && (action==='decline'||action==='withdraw'))
    sql.exec("INSERT OR REPLACE INTO discussion_github_versions VALUES(?,?,'refused')",m.remote,m.fingerprint);
}

export function stopThreadOffers(sql:SqlStorage,id:string) {
  sql.exec(`UPDATE discussion_github_origin SET stopped=1 WHERE remote IN
    (SELECT g.remote FROM discussion_github g JOIN discussion_notes n ON n.id=g.note WHERE g.native=1 AND n.parent=?)`, id);
}

// Do not silently move an author's permission to another discussion or
// article when settings change. Reassignment requires an explicit migration.
export function pinState(sql:SqlStorage, t:Target):'pinned'|'new'|'conflict' {
  githubSchema(sql);
  const rows=sql.exec<{target:string}>('SELECT target FROM discussion_github_targets WHERE paper=? OR topic=? OR url=?',
    t.paper,t.discussionId,discussionURL(t).toLowerCase()).toArray();
  return !rows.length ? 'new' : rows.every(row=>row.target===binding(t)) ? 'pinned' : 'conflict';
}
// Only a complete read of the real discussion can pin it. A mistyped setting must
// stay correctable, so a public page view never does.
export function pinTarget(sql:SqlStorage, t:Target) {
  sql.exec('INSERT OR IGNORE INTO discussion_github_targets(paper,topic,url,target) VALUES (?,?,?,?)',
    t.paper,t.discussionId,discussionURL(t).toLowerCase(),binding(t));
}

export function mapping(sql: SqlStorage, id: string) {
  return sql.exec<Mapping>('SELECT * FROM discussion_github WHERE note=?', id).toArray()[0] as Mapping|undefined;
}

// Render the authoritative number separately from the source fingerprint.
// Repeating a copied heading must not add a second or misleading reference.
function ocpTitle(ocp:string,title:unknown) {
  const heading=String(title).replace(/^(?:OCP-\d+\b[\s·:–—-]*)+/i,'').trim();
  return heading ? ocp+' · '+heading : ocp;
}

// This augments the existing, restricted note projections. Never include a
// pending version in a public read or reveal the origin of a withdrawn opener.
export function annotate(sql: SqlStorage, result: Result, _targets?: Target[]): Result {
  if (result.status !== 200) return result;
  function visit(value:unknown) {
    if (!value || typeof value!=='object') return;
    const note=value as Record<string,unknown>;
    if (Array.isArray(note.replies)) note.replies.forEach(visit);
    if (typeof note.id!=='string') return;
    if (note.withdrawn || note.status === 'withdrawn') return;
    const m = mapping(sql,note.id);
    if (!m?.native || m.paper!==note.paper) return;
    if (m.url) note.githubUrl = m.url;
    if (typeof note.body==='string' && note.title===(note.parent?'Response':'Comment')+' from '+note.login)
      note.title=shortTitle(note.body) || note.title;
    if (m.paper===OCP_BOARD && !note.parent && m.url) {
      // A declined version loses its remote key when a revision supersedes
      // it, but still retains the checked GitHub URL in the author's history.
      const [ref] = sql.exec<{ocp:string}>(
        "SELECT printf('OCP-%04d',serial) AS ocp FROM discussion_ocp_numbers WHERE url=?", m.url).toArray();
      if (ref) {
        note.ocp=ref.ocp;
        note.title=ocpTitle(ref.ocp,note.title);
        const approved=note.approved as Record<string,unknown>|undefined;
        if (approved) approved.title=ocpTitle(ref.ocp,approved.title);
      }
    }
    note.githubOrigin = true;
    note.revision = m.revision;
    if (m.note !== m.canonical) {
      note.githubEdit = true;
      if (mapping(sql,m.canonical)?.fingerprint===PAUSED) note.githubReturned = true;
    }
  }
  visit(result.body.note);
  if (Array.isArray(result.body.notes)) result.body.notes.forEach(visit);
  return result;
}

// GitHub took the permission away, not the author on this website and not a moderator.
// The same account can offer the contribution again, and it always gets a fresh review.
export const PAUSED='paused';
export function revisable(sql:SqlStorage, id:string):boolean {
  return sql.exec("SELECT 1 FROM discussion_notes n JOIN discussion_github g ON g.note=n.id WHERE n.id=? "+
    "AND (n.status='published' OR (n.status='withdrawn' AND n.author>0 AND g.fingerprint=?))",id,PAUSED).toArray().length===1;
}

export function cancelEdits(sql:SqlStorage, id:string) {
  // Unpublished edits have no public descendants. Remove superseded private text.
  sql.exec("DELETE FROM discussion_notes WHERE status='pending' AND id IN "+
    "(SELECT note FROM discussion_github WHERE canonical=? AND note<>canonical)",id);
  sql.exec("DELETE FROM discussion_github WHERE canonical=? AND note<>canonical "+
    "AND NOT EXISTS(SELECT 1 FROM discussion_notes WHERE id=discussion_github.note)",id);
}

// Preserve the same verified byline on an unchanged imported version after
// receipt expiry. Never extend that proof to a new version or restored post.
export function creditMatches(sql:SqlStorage,note:string,digest?:string,newCredit?:string) {
  const [saved]=sql.exec<{digest:string}>('SELECT digest FROM discussion_github_credit WHERE note=?',note).toArray();
  return saved ? saved.digest===digest : !newCredit;
}

export function setCredit(sql:SqlStorage,note:string,digest?:string) {
  if (!digest) {
    sql.exec('DELETE FROM discussion_github_credit WHERE note=?',note);
    return;
  }
  sql.exec('INSERT OR REPLACE INTO discussion_github_credit(note,digest) VALUES(?,?)',note,digest);
}

export function applyEdit(sql:SqlStorage, m:Mapping, now:number) {
  // The moderator just approved this exact revision in the same transaction.
  // Keep the original permalink, replies and publication order. Revoke any old check.
  const [edit]=sql.exec<{title:string;body:string;login:string;author:number;parent:string|null;moderator:number;orcid:string|null}>(
    "SELECT title,body,login,author,parent,moderator,orcid FROM discussion_notes WHERE id=? AND paper=? AND status='published'",m.note,m.paper).toArray();
  const root=mapping(sql,m.canonical);
  if (!edit || !root?.native || root.target!==m.target || root.paper!==m.paper || root.remote!==m.remote ||
      !revisable(sql,m.canonical) ||
      !sql.exec("UPDATE discussion_notes SET title=?,body=?,login=?,moderator=?,orcid=?,verified=0,status='published',"+
        "published=coalesce(published,?),resolved=NULL,reason=NULL WHERE id=? AND author=? "+
        "AND paper=? AND parent IS ? RETURNING id",edit.title,edit.body,edit.login,
        edit.moderator,edit.orcid,now,m.canonical,edit.author,m.paper,edit.parent).toArray().length)
    throw new Error('Stale discussion revision');
  const [credit]=sql.exec<{digest:string}>('SELECT digest FROM discussion_github_credit WHERE note=?',m.note).toArray();
  if (!!edit.orcid!==!!credit) throw new Error('Unconfirmed author credit');
  setCredit(sql,m.canonical,credit?.digest);
  sql.exec('UPDATE discussion_github SET revision=?,fingerprint=? WHERE note=?',m.revision,m.fingerprint,m.canonical);
  sql.exec('INSERT INTO discussion_github_approvals(note,revision,decided) VALUES(?,?,?)',m.canonical,m.note,now);
  sql.exec('DELETE FROM discussion_notes WHERE id=?',m.note);
  sql.exec('DELETE FROM discussion_github WHERE note=?',m.note);
}
