// Shadow-only evaluation. No publication or verification operation is imported.
// Only the offline fixture injects a simulated transport. No provider is enabled
// in the installed worker, even if credentials are present.
import { moderatorIds, type DiscussionEnv } from './http';
import { sha256Hex } from '../core/queue/crypto';
import { reservePanelBudget, type PanelMicros } from './panel-budget';
import { configured, panelPolicy, panelVotes } from './panel-providers';
import { binding, aiConsent, githubSchema } from './github-store';
import { verifyOffer } from './github-sync';
import type { Target, Remote } from './github-types';
import type { Actor, Result } from './types';

export type SimulatedPanel = { transport:typeof fetch; upper:PanelMicros; allowance:PanelMicros };
type Store = Pick<DurableObjectStorage,'sql'|'transactionSync'>;
type Mode = 'off' | 'shadow';
const day = (now:number) => Math.floor(now / 86_400_000);
function schema(sql:SqlStorage) {
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_panel_mode(slot INTEGER PRIMARY KEY, generation INTEGER, config TEXT)');
  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_panel_results(
    note TEXT NOT NULL, revision TEXT NOT NULL, day INTEGER, result TEXT NOT NULL,
    openai TEXT, anthropic TEXT, gemini TEXT, PRIMARY KEY(note,revision))`);
  sql.exec('CREATE TABLE IF NOT EXISTS discussion_panel_attempts(digest TEXT PRIMARY KEY)');
}
function config(env:DiscussionEnv) {
  const ids=moderatorIds(env);
  const limit=Number(env.DISCUSSION_AI_DAILY_LIMIT);
  if (env.DISCUSSION_AI_MAX_MODE!=='shadow' || ids.length!==1 || String(ids[0])!==env.DISCUSSION_OWNER_ID ||
      !/^[1-9]\d{0,2}$/.test(env.DISCUSSION_AI_DAILY_LIMIT??'') || !configured(env)) return '';
  // A different model, effort or output cap requires a fresh owner choice.
  return JSON.stringify([ids[0],limit,panelPolicy]);
}

export function modeStatus(sql:SqlStorage,env:DiscussionEnv,now:number,owner:boolean) {
  schema(sql);
  const key=config(env);
  const [row]=sql.exec<{generation:number;config:string}>('SELECT generation,config FROM discussion_panel_mode WHERE slot=1').toArray();
  const generation=row?.generation??0;
  const maximum:Mode=key?'shadow':'off';
  const mode:Mode=key && key===row?.config?'shadow':'off';
  const limit=key?Number(env.DISCUSSION_AI_DAILY_LIMIT):0;
  const [used]=sql.exec<{n:number}>('SELECT COUNT(*) AS n FROM discussion_panel_results WHERE day=?',day(now)).toArray();
  return {mode,maximum,generation,remaining:Math.max(0,limit-used.n),limit,owner};
}

export function setMode(sql:SqlStorage,env:DiscussionEnv,actor:Actor|null,body:Record<string,unknown>,now:number):Result {
  const fail=(status:number,message:string)=>({status,body:{error:'review_mode',message}});
  const ids=moderatorIds(env);
  if (!actor) return fail(401,'Sign in to continue.');
  if (!actor.owner || !actor.moderator || ids.length!==1 || ids[0]!==actor.id || String(actor.id)!==env.DISCUSSION_OWNER_ID)
    return fail(403,'Only the configured owner can change this setting.');
  const current=modeStatus(sql,env,now,true);
  if ((body.mode!=='off' && body.mode!=='shadow') || !Number.isSafeInteger(body.generation)) return fail(400,'Choose a supported mode.');
  if (current.generation!==body.generation) return fail(409,'Settings changed. Refresh before trying again.');
  const next=body.mode==='shadow'?config(env):'';
  if (body.mode==='shadow' && !next) return fail(403,'Shadow review is unavailable.');
  githubSchema(sql);
  // Exclude the entire backlog even when two offers share a timestamp.
  sql.exec(`INSERT OR IGNORE INTO discussion_panel_results(note,revision,result)
    SELECT note,revision,'manual' FROM discussion_github_ai`);
  sql.exec('INSERT OR REPLACE INTO discussion_panel_mode(slot,generation,config) VALUES(1,?,?)',current.generation+1,next);
  return {status:200,body:{automation:modeStatus(sql,env,now,true)}};
}

type Offer = {id:string;revision:string;title:string;body:string;author:number;remote:string};
const pending=`SELECT n.id,g.revision,n.title,n.body,n.author,g.remote
  FROM discussion_notes n JOIN discussion_github g ON g.note=n.id
  JOIN discussion_github_ai a ON a.note=n.id AND a.revision=g.revision
  WHERE g.target=? AND g.native=1 AND g.remote IS NOT NULL AND g.canonical=n.id AND n.status='pending' AND n.moderator=0`;
export async function screenOne(storage:Store,env:DiscussionEnv,target:Target,remote:Remote,
    panel:SimulatedPanel|undefined,clock:()=>number,targets:()=>Target[]) {
  if (!panel) return;
  const sql=storage.sql, start=modeStatus(sql,env,clock(),false);
  if (start.mode!=='shadow' || !start.remaining) return;
  const scope=binding(target);
  const [note]=sql.exec<Offer>(pending+` AND NOT EXISTS (
    SELECT 1 FROM discussion_panel_results r WHERE r.note=n.id AND r.revision=g.revision)
    ORDER BY n.created,n.id LIMIT 1`,scope).toArray();
  if (!note) return;
  const {id,revision,title,body,author}=note;
  const eligible=()=>{
    const state=modeStatus(sql,env,clock(),false);
    if (state.mode!=='shadow' || state.generation!==start.generation || moderatorIds(env).includes(author) ||
        !targets().some(t=>binding(t)===scope) || !aiConsent(sql,id,revision)) return false;
    const [current]=sql.exec<Offer>(pending+' AND n.id=? AND g.revision=?',scope,id,revision).toArray();
    return current?.title===title && current.body===body && current.author===author && current.remote===note.remote;
  };
  const check=()=>verifyOffer(sql,target,remote,id,revision,true).catch(()=>false);
  const text=title+'\n'+body;
  // A repaired footer or a reverted edit gets a new human decision token,
  // never a second panel on the same source and text. Keep only a digest
  // across tokens. Earlier votes remain private to their original revision.
  const digest=await sha256Hex(JSON.stringify([note.remote,title,body]));
  if (/@|(?:\d[ .()+-]*){10,}|(?:gh[pousr]_|sk-|github_pat_)\w{8,}/i.test(text) || !await check()) {
    sql.exec("INSERT OR IGNORE INTO discussion_panel_results(note,revision,result) VALUES(?,?,'manual')",id,revision);
    return;
  }
  // The attempt consumes its slot even if a provider fails or the room restarts.
  const claimed=storage.transactionSync(()=>{
    const now=clock();
    if (!eligible() || !modeStatus(sql,env,now,false).remaining) return false;
    const first=sql.exec(`INSERT OR IGNORE INTO discussion_panel_results(note,revision,day,result)
      VALUES(?,?,?,'manual') RETURNING note`,id,revision,day(now)).toArray().length===1;
    if (!first) return false;
    const fresh=sql.exec('INSERT OR IGNORE INTO discussion_panel_attempts VALUES(?) RETURNING digest',digest).toArray().length===1;
    if (fresh && reservePanelBudget(sql,panel.upper,panel.allowance)) return true;
    sql.exec("UPDATE discussion_panel_results SET day=NULL WHERE note=? AND revision=?",id,revision);
    return false;
  });
  if (!claimed) return;
  const votes=await panelVotes(env,panel.transport,{title,body});
  if (!eligible() || !await check()) return;
  storage.transactionSync(()=>{
    if (!eligible()) return;
    const values=Object.values(votes);
    const result=values.includes('error')?'error':values.includes('hold')?'hold':'unanimous';
    sql.exec('UPDATE discussion_panel_results SET result=?,openai=?,anthropic=?,gemini=? WHERE note=? AND revision=?',
      result,votes.openai,votes.anthropic,votes.gemini,id,revision);
  });
}

// The room calls this only after a successful human publish or decline.
// Nothing is attached to a later list, queue, failure, or public request.
export function comparison(sql: SqlStorage, id:string, revision:string) {
  schema(sql);
  const [votes]=sql.exec<{openai:string;anthropic:string;gemini:string}>(
    "SELECT openai,anthropic,gemini FROM discussion_panel_results WHERE note=? AND revision=? AND result IN ('unanimous','hold','error')",
    id,revision).toArray();
  return votes;
}
