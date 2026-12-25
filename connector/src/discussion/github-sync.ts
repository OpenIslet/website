// A scheduled, authoritative read replaces a public webhook endpoint. Only
// complete snapshots of one pinned discussion can change local state.
import {creditSchema,matchReceipt,confirmSnapshot} from './research-credit';
import {sha256Hex} from '../core/queue/crypto';
import {aiConsent, creditDigest, creditMatches, setCredit, setAIConsent, shortTitle, binding, cancelEdits, discussionURL, mapping, normalizeGitHubLines, OCP_BOARD, PAUSED, pinState, pinTarget, type Mapping} from './github-store';
import {SyncProblem, type Remote, type RemoteComment, type Target} from './github-types';
import {clean,expireNotes,ORIGINS_PAPER,ORIGINS_SURFACE,placementOf,submit} from './notes';

import {beginIssueCheck,recordIssue,type OfferIssue} from './offer-issues';
import {unfinishedMarkup} from './offer-markup';
export {offerIssues} from './offer-issues';
export {aiConsent} from './github-store';

type Report=(issue:OfferIssue)=>void;
const consent='/openislet share CC-BY-4.0';
const originsConsent=consent+' '+ORIGINS_SURFACE;
type Parsed={credit?:{digest:string;orcid:string;expires:number};title:string;otherTitle:string;body:string;fingerprint:string;otherFingerprint:string;crossPost:boolean;ai:boolean};
type Storage=Pick<DurableObjectStorage,'sql'|'transactionSync'>;
type Status={orcid:string|null;status:string; author:number; parent:string|null; login:string};
const getNote=(sql:SqlStorage,id:string) => sql.exec<Status>('SELECT status,author,parent,login,orcid FROM discussion_notes WHERE id=?',id).toArray()[0] as Status|undefined;
const current=(sql:SqlStorage,remote:string) => sql.exec<Mapping>(
  'SELECT * FROM discussion_github WHERE remote=? AND canonical=note',remote).toArray()[0] as Mapping|undefined;

// Accept a single explicit, standalone command. Code samples, quotes,
// multiple directives and ambiguous changes of destination are not grants.
function permission(c:RemoteComment,t:Target,report?:Report) {
  if (c.hidden || c.bot || !Number.isSafeInteger(c.authorId) || c.authorId<=0) return;
  const lines=normalizeGitHubLines(c.body).split('\n');
  while (lines.length && !lines[lines.length-1].trim()) lines.pop();
  let match:{crossPost:boolean; final:boolean;ai:boolean}|undefined;
  let fence='';
  for (const [i,line] of lines.entries()) {
    const ticks=/^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (ticks) {
      if (!fence) fence=ticks;
      else if (ticks.startsWith(fence) && line.trim()===ticks) fence='';
      continue;
    }
    if (!/^\s*\/openislet\b/i.test(line)) continue;
    if (/^(?: {4}|\t)/.test(line)) return;
    if (match) { report?.('duplicate'); return; }
    // A final line inside an unfinished HTML comment or code sample is
    // not an affirmative sharing request, even if its plain text matches.
    if (fence || unfinishedMarkup(lines.slice(0,i).join('\n'))) {
      // A closed sample can contain an example line. Give a private repair
      // hint only for a standalone attempt at the very end of the post.
      if (i===lines.length-1) report?.('markup');
      return;
    }
    // Tolerate pasted spaces/tabs at the end only. An AI request still needs
    // exact spelling, single internal spaces and a preceding blank line.
    const trimmed=line.trimEnd();
    const ai=(trimmed===consent+' AI' || trimmed===originsConsent+' AI') &&
      /^[ \t]*$/.test(line.slice(trimmed.length));
    if (ai && (!i || lines[i-1].trim()!=='')) { report?.('ai'); return; }
    const command=(ai?trimmed.slice(0,-3):trimmed).replace(/\.$/,'').toLowerCase();
    const crossPost=command===originsConsent.toLowerCase();
    if (crossPost && t.paper!==ORIGINS_PAPER) { report?.('unsupported'); return; }
    if (!crossPost && command!==consent.toLowerCase()) {
      report?.(/\bai\b/i.test(line)?'ai':'syntax');
      return;
    }
    match={crossPost,final:i===lines.length-1,ai};
  }
  return match;
}

async function parse(c:RemoteComment,t:Target,report?:Report):Promise<Parsed|null> {
  const command=permission(c,t,report);
  if (!command || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,38}$/.test(c.login)) return null;
  if (!command.final) { report?.('position'); return null; }
  // Apply the same length limit to the same text on either side of GitHub.
  const text=normalizeGitHubLines(c.body);
  const raw=clean(text,20200,true);
  if (!raw || !raw.includes('\n')) { report?.(text.length>20200?'length':'body'); return null; }
  let body=raw.slice(0,raw.lastIndexOf('\n')).trim();
  const heading=/^#{1,3}[ \t]+([^\n]+)\n+/.exec(body);
  if (heading) body=body.slice(heading[0].length).trim();
  if (!clean(body,20000,true)) { report?.(body.length>20000?'length':'body'); return null; }
  const legacy=(c.parent?'Response':'Comment')+' from '+c.login;
  // Never construct a model input from a GitHub handle. Keep the stored
  // ordinary fallback unchanged so older offers retain their fingerprints.
  const ordinaryTitle=clean(heading ? heading[1] : legacy,120);
  const automatedTitle=heading ? ordinaryTitle : clean(shortTitle(body) || 'Comment',120);
  if (!ordinaryTitle || !automatedTitle) { report?.('heading'); return null; }
  // A declined version must stay declined if the author merely changes
  // modes. The alternate digest is compared in memory, never saved.
  const [human,automatic]=await Promise.all([
    sha256Hex(JSON.stringify([ordinaryTitle,body,c.authorId,c.login])),
    sha256Hex(JSON.stringify([automatedTitle,body,c.authorId,c.login,true])),
  ]);
  // A matching-looking byline is text only. The writer must independently
  // confirm this exact post before any ORCID credit can be offered for review.
  const byline=/^ORCID iD · https:\/\/orcid\.org\/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])$/m.exec(body);
  const credit=byline?{orcid:byline[1],expires:0,digest:await creditDigest(t,c.authorId,c.login,c.parent,c.url,c.body)}:undefined;
  return {credit,title:command.ai?automatedTitle:ordinaryTitle,otherTitle:command.ai?ordinaryTitle:automatedTitle,
    body,crossPost:command.crossPost,ai:command.ai,
    fingerprint:command.ai?automatic:human,otherFingerprint:command.ai?human:automatic};
}

// The room calls this just before approving an imported contribution.
// Bind the live grant to the exact version, author, scope, parent and URL.
export async function verifyOffer(sql:SqlStorage,t:Target,remote:Remote,id:string,revision:string,requireAI=false) {
  if (requireAI && !aiConsent(sql,id,revision)) return false;
  const candidate=mapping(sql,id);
  if (!candidate?.native || !candidate.remote || candidate.target!==binding(t) ||
      candidate.revision!==revision || pinState(sql,t)!=='pinned') return false;
  const c=remote.one ? await remote.one(t,candidate.remote)
    : (await remote.snapshot(t)).find(row=>row.id===candidate.remote);
  if (!c || c.id!==candidate.remote || c.url!==candidate.url) return false;
  const offered=await parse(c,t);
  if (!offered || offered.fingerprint!==candidate.fingerprint) return false;
  if (requireAI && (!offered.ai || !aiConsent(sql,id,revision))) return false;
  const m=mapping(sql,id), n=getNote(sql,id), source=current(sql,c.id);
  if (!n || n.status!=='pending' || n.author!==c.authorId || n.login!==c.login ||
      !source?.native || source.note!==candidate.canonical || source.target!==candidate.target ||
      !m || m.revision!==revision || m.fingerprint!==candidate.fingerprint ||
      (n.orcid && (n.orcid!==offered.credit?.orcid || !creditMatches(sql,id,offered.credit.digest,n.orcid)))) return false;
  const placement=placementOf(sql,id);
  if (placement!==placementOf(sql,source.note)) return false;
  if (!n.parent) return !c.parent && placement===(offered.crossPost?'both':undefined);
  const parent=mapping(sql,n.parent);
  return !!parent?.native && !!parent.remote && parent.remote===c.parent && parent.target===m.target &&
    placement===placementOf(sql,n.parent) && (!offered.crossPost || placement==='both');
}

// A never-published offer has no public identity to restore. Keep the origin
// (including any stop) and decision history, but retire its review token.
function discardPending(sql:SqlStorage,id:string) {
  if (!sql.exec("DELETE FROM discussion_notes WHERE id=? AND status='pending' RETURNING id",id).toArray().length)
    return false;
  sql.exec('DELETE FROM discussion_github WHERE note=?',id);
  return true;
}

function retract(sql:SqlStorage,id:string,now:number) {
  cancelEdits(sql,id);
  if (discardPending(sql,id)) return;
  if (sql.exec("UPDATE discussion_notes SET status='withdrawn', resolved=?, reason=NULL, verified=0 "+
    "WHERE id=? AND status='published' RETURNING id",now,id).toArray().length)
    sql.exec('UPDATE discussion_github SET fingerprint=? WHERE note=? AND native=1',PAUSED,id);
}

function receive(sql:SqlStorage, t:Target, c:RemoteComment, parsed:Parsed, now:number, mods:number[],report:Report) {
  const {title,body,fingerprint,credit}=parsed;
  const orcid=credit && credit.expires>now?credit.orcid:undefined;
  const target=binding(t);
  const parent=c.parent ? current(sql,c.parent) : undefined;
  if (c.parent && (!parent?.native || parent.target!==target || parent.paper!==t.paper)) return report('parent');
  const placement=parent ? placementOf(sql,parent.note) : parsed.crossPost ? 'both' : undefined;
  if (parent && parsed.crossPost && placement!=='both') return report('destination');
  const [origin]=sql.exec<{target:string;parent:string|null;placement:string|null;stopped:number}>(
    'SELECT * FROM discussion_github_origin WHERE remote=?',c.id).toArray();
  if (origin && (origin.stopped || origin.target!==target || origin.parent!==c.parent ||
      origin.placement!==(placement??null))) return report(origin.stopped?'closed':'changed');
  const [state]=sql.exec<{state:string;fingerprint:string}>(`SELECT state,fingerprint FROM discussion_github_versions
    WHERE remote=? AND (fingerprint=? OR (fingerprint=? AND state='refused'))
    ORDER BY (state='refused') DESC LIMIT 1`,c.id,fingerprint,parsed.otherFingerprint).toArray();
  const retry=state?.state==='retry';
  const consumeRetry=()=>{
    if (retry) sql.exec("UPDATE discussion_github_versions SET state='retried' WHERE remote=? AND fingerprint=?",c.id,fingerprint);
  };
  let prior=current(sql,c.id);
  const old=prior && getNote(sql,prior.note);
  const paused=prior?.fingerprint===PAUSED;
  if (prior && (!prior.native || prior.paper!==t.paper || prior.target!==target)) return;
  if (prior && (prior.url!==c.url || (old && old.author!==c.authorId))) {
    retract(sql,prior.note,now);
    return;
  }
  // Keep an author's earlier decision and reason in My notes until normal
  // expiry. A revised offer gets its own ID, review and publication decision.
  const replace=prior && (!old || old.status==='declined') ? prior : undefined;
  if (replace) {
    if (!origin || (old?.status==='declined' && prior?.fingerprint===fingerprint)) return;
    prior=undefined;
  }
  // A returned version lives in a pending edit while its canonical mapping
  // stays PAUSED. Identical polls must preserve the review ID and expiry.
  const pendingEdit=prior && (paused || credit) ? sql.exec<{note:string}>(`SELECT g.note FROM discussion_github g
      JOIN discussion_notes n ON n.id=g.note WHERE g.canonical=? AND g.note<>g.canonical
      AND g.fingerprint=? AND n.status='pending'`,prior.note,fingerprint).toArray()[0] : undefined;
  if (paused && pendingEdit && creditMatches(sql,pendingEdit.note,credit?.digest,orcid)) return;
  if (state && !retry) {
    if (state.state==='retried' && !sql.exec(`SELECT 1 FROM discussion_github g JOIN discussion_notes n ON n.id=g.note
      WHERE g.remote=? AND g.fingerprint=? AND n.status='pending'`,c.id,fingerprint).toArray().length)
      report('expired');
    if (state.state==='refused' && (!old || state.fingerprint!==fingerprint)) report('considered');
    // Superseded private drafts must never remain available for approval.
    if (prior && prior.fingerprint!==fingerprint) {
      cancelEdits(sql,prior.note);
      if (old?.status==='pending') discardPending(sql,prior.note);
      else if (!paused) sql.exec('UPDATE discussion_github SET fingerprint=NULL WHERE note=?',prior.note);
    }
    return;
  }
  if (prior) {
    if (!old || (paused ? old.status!=='withdrawn' : !['pending','published'].includes(old.status))) return;
    // Normal content fingerprints deliberately ignore formatting and the
    // share line. A verified byline must also match the untrimmed source.
    if (prior.fingerprint===fingerprint && !retry &&
        (!credit || creditMatches(sql,pendingEdit?.note??prior.note,credit.digest,orcid))) return;
    const expected=old.parent ? mapping(sql,old.parent)?.remote : null;
    if (c.parent!==expected) { retract(sql,prior.note,now); return; }
    if (old.status==='pending') {
      // Change the decision token even when editing the first draft in place.
      sql.exec("UPDATE discussion_notes SET title=?,body=?,login=?,moderator=?,orcid=? WHERE id=? AND status='pending'",
        title,body,c.login,Number(mods.includes(c.authorId)),orcid??null,prior.note);
      setCredit(sql,prior.note,orcid?credit?.digest:undefined);
      const revision=crypto.randomUUID();
      sql.exec('UPDATE discussion_github SET fingerprint=?,revision=? WHERE note=?',fingerprint,revision,prior.note);
      setAIConsent(sql,prior.note,revision,parsed.ai);
      consumeRetry();
      return;
    }
    cancelEdits(sql,prior.note);
    if (!paused) sql.exec('UPDATE discussion_github SET fingerprint=NULL WHERE note=?',prior.note);
    const same=!paused && sql.exec('SELECT id FROM discussion_notes WHERE id=? AND title IN (?,?) AND body=? AND login=?',
      prior.note,title,parsed.otherTitle,body,c.login).toArray().length;
    if (same && creditMatches(sql,prior.note,credit?.digest,orcid)) {
      sql.exec('UPDATE discussion_github SET fingerprint=? WHERE note=?',fingerprint,prior.note);
      return;
    }
  }
  // New replies cannot attach to a pending or unapproved opener. The next
  // snapshot can import them after the opener is accepted.
  const actor={id:c.authorId,login:c.login,orcid,moderator:mods.includes(c.authorId),remembered:false};
  const result=submit(sql,actor,t.paper,{
    kind:'context',title,body,links:[],key:crypto.randomUUID(),showOrcid:!!orcid,expectedOrcid:orcid,
    expectedLogin:c.login,consent:true,
    ...(parent ? {parent:parent.note} : parsed.crossPost ? {placement:'both'} : {}),
  },now,!!prior && !paused,'github');
  if (result.status!==200) {
    if (result.status===409 && parent) return report('parent');
    if (result.status===429) {
      const detail=String(result.body.message);
      if (detail.includes('25 responses')) return report('thread');
      if (detail.includes('this thread')) return report('waiting');
      return report('busy');
    }
    return report('body');
  }
  const id=(result.body.note as {id:string}).id;
  if (orcid) setCredit(sql,id,credit?.digest);
  // Only a successfully imported board opener consumes a serial. Keep the
  // original mapping on replacement, expiry or restoration. Do not let
  // repeated offers consume numbers through AUTOINCREMENT conflict handling.
  if (t.paper===OCP_BOARD && !c.parent) {
    sql.exec(`INSERT INTO discussion_ocp_numbers(remote,url)
      SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM discussion_ocp_numbers WHERE remote=? AND url=?)`,
      c.id,c.url,c.id,c.url);
  }
  if (replace) {
    cancelEdits(sql,replace.note);
    if (old) sql.exec('UPDATE discussion_github SET remote=NULL WHERE note=?',replace.note);
    else sql.exec('DELETE FROM discussion_github WHERE note=?',replace.note);
  }
  consumeRetry();
  sql.exec('INSERT OR IGNORE INTO discussion_github_origin(remote,target,parent,placement) VALUES(?,?,?,?)',
    c.id,target,c.parent,placement??null);
  const revision=crypto.randomUUID();
  sql.exec('INSERT INTO discussion_github(note,canonical,paper,target,native,remote,url,fingerprint,revision) VALUES(?,?,?,?,1,?,?,?,?)',
    id,prior?.note??id,t.paper,target,c.id,c.url,fingerprint,revision);
  setAIConsent(sql,id,revision,parsed.ai);
  if (prior && !paused) sql.exec('UPDATE discussion_github SET fingerprint=? WHERE note=?',fingerprint,prior.note);
  // Permission was renewed. Give the reviewer the usual 30 days before the old copy is erased.
  if (prior && paused) sql.exec("UPDATE discussion_notes SET resolved=? WHERE id=? AND status='withdrawn'",now,prior.note);
}

export async function syncPaper(storage:Storage,t:Target,remote:Remote,mods:number[],clock:()=>number,
  creditExpiry?:(url:string,digest:string)=>Promise<number>,withCredit=false) {
  const {sql}=storage, target=binding(t);
  if (pinState(sql,t)==='conflict') return 'pin_conflict';
  storage.transactionSync(()=>expireNotes(sql,clock()));
  let rows:RemoteComment[];
  try { rows=await remote.snapshot(t); }
  catch (error) {
    throw new SyncProblem(error instanceof SyncProblem ? error.code : 'unconfirmed');
  }
  const keys=new Map<string,string>();
  const snapshot=new Map<string,RemoteComment>();
  const wanted=new Map<string,Parsed>();
  const problems=new Map<string,OfferIssue>();
  for(const c of rows) {
    if(snapshot.has(c.id) || !c.url.startsWith(discussionURL(t)+'#discussioncomment-') ||
       !/^[1-9]\d*$/.test(c.url.split('#discussioncomment-')[1])) throw new Error('Ambiguous remote comment');
    snapshot.set(c.id,c);
    const parsed=await parse(c,t,code=>problems.set(c.id,code));
    if (parsed?.credit && creditExpiry) parsed.credit.expires=await creditExpiry(c.url,parsed.credit.digest);
    if(parsed) wanted.set(c.id,parsed);
    if(parsed && withCredit)keys.set(c.id,parsed.credit?.digest??await creditDigest(t,c.authorId,c.login,c.parent,c.url,c.body));
  }
  for(const c of rows) if(c.parent && snapshot.get(c.parent)?.parent!==null) throw new Error('Invalid discussion parent');
  const now=clock();
  storage.transactionSync(()=>{
    // The snapshot awaited the provider. Recheck the binding atomically before importing it.
    if (pinState(sql,t)==='conflict') throw new SyncProblem('pin_conflict');
    pinTarget(sql,t);
    expireNotes(sql,now);
    if(withCredit){
      creditSchema(sql);
      sql.exec('DELETE FROM research_snapshot WHERE paper=?',t.paper);
    }
    beginIssueCheck(sql,t.paper);
    for(const m of sql.exec<Mapping>('SELECT * FROM discussion_github WHERE target=? AND note=canonical AND native=1 AND remote IS NOT NULL',target).toArray()) {
      const src=snapshot.get(m.remote!);
      const command=src && permission(src,t);
      // Visibility is part of the original consent. A changed opener command
      // revokes the old grant. A fresh post can request a different destination
      // without moving anyone else's replies, even if no moderator is online.
      const previous=getNote(sql,m.note);
      const expectedParent=previous?.parent ? mapping(sql,previous.parent)?.remote : null;
      const placement=placementOf(sql,m.note);
      if (command && src && previous && (src.parent!==expectedParent ||
          (src.parent ? command.crossPost && placement!=='both' : placement!==(command.crossPost?'both':undefined)))) {
        retract(sql,m.note,now);
      } else if(!wanted.has(m.remote!)) {
        const prior=previous;
        if (src && command && prior?.author===src.authorId && src.url===m.url) {
          // Consent remains, but this edit cannot be displayed safely. Discard
          // obsolete private drafts and keep only the approved revision.
          cancelEdits(sql,m.note);
          if (prior.status==='pending') discardPending(sql,m.note);
          else if (prior.status==='published') {
            sql.exec('UPDATE discussion_github SET fingerprint=NULL WHERE note=?',m.note);
          }
        } else retract(sql,m.note,now);
      }
      if(!snapshot.has(m.remote!) && !getNote(sql,m.note)) sql.exec('DELETE FROM discussion_github WHERE note=?',m.note);
    }
    sql.exec('DELETE FROM discussion_github WHERE remote IS NULL AND native=1 AND NOT EXISTS(SELECT 1 FROM discussion_notes WHERE id=note)');
    sql.exec('DELETE FROM discussion_github WHERE note<>canonical AND NOT EXISTS(SELECT 1 FROM discussion_notes WHERE id=note)');
    for(const c of rows) {
      const data=wanted.get(c.id);
      if (data && mods.length) receive(sql,t,c,data,now,mods,code=>problems.set(c.id,code));
      else if (data && !current(sql,c.id)) problems.set(c.id,'review');

      if(withCredit&&data)confirmSnapshot(sql,t.paper,c.id,c.authorId,c.login,c.url,data.body,data.title,data.fingerprint);
      const problem=problems.get(c.id);
      if (problem) recordIssue(sql,t.paper,c.authorId,c.url,problem,now);
    }
    // Match after checking the entire snapshot. A reply can precede its parent in the provider response.
    if(withCredit)for(const c of rows){
      const key=keys.get(c.id);
      if(key)matchReceipt(sql,key,c.id,c.authorId,now);
    }
  });
}
