// Research credit belongs to the authenticated author of one GitHub revision.
// All routes execute in the existing discussion object's SQLite transaction.
// Moderator, reader and assistant views are explicit projections, never serialised DB rows.
import {z} from 'zod';
import {binding, discussionURL, OCP_BOARD, pinState} from './github-store';
import {claimIndex} from '../../../src/data/origins-claim-index';
import {healthReport} from './health';
import type {Actor,Result} from './types';
import type {Target} from './github-types';
import type {DiscussionEnv} from './http';
import papers from './papers.json';

const day=86400000;
const uuid=z.string().uuid();
const line=(n:number)=>z.string().trim().min(1).max(n).refine(v=>!(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/u.test(v)));
const slug=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/);
const paperId=z.string().refine(id=>papers.some(p=>p.id===id));
const code=z.string().regex(/^CON-\d{6,12}$/);
const choice=z.strictObject({
  policy:z.literal('2026-12-25'),identity:z.enum(['handle','name','anon']),
  name:line(70).refine(v=>!/[@:/\\]/.test(v)).optional(),
  profile:z.boolean(),assistant:z.boolean(),history:z.boolean(),paper:z.boolean(),follow:z.boolean(),source:z.boolean()
}).refine(v=>(v.identity==='name')===!!v.name && (!v.assistant||v.profile) &&
  (!v.source || (v.identity==='handle' && v.profile)) && (v.identity!=='anon'||(!v.profile&&!v.assistant&&!v.source&&!v.history)));
export type Choice=z.infer<typeof choice>;
const anyChoice=(v:Choice)=>v.profile||v.history||v.paper||v.follow;
export function postCredit(input:unknown,text:string) {
  const res=choice.safeParse(input);
  return res.success && /(?:^|\n)\/openislet share CC-BY-4\.0(?: ORIGINS-001)?(?: AI)?\s*$/.test(text.replace(/\r/g,'')) ? res.data:undefined;
}
const candidate=z.literal('ORIGINS-001');
const references=new Set(claimIndex.flatMap(c=>[c.id,...[...c.for,...c.against,...c.notes].map(k=>'E'+k.slice(0,-1)+(k.endsWith('L')?'a':'b'))]));
const locator=z.string().refine(v=>references.has(v));
const outcome=z.enum(['lead','reproduced','partial','different','insufficient','other']);
const tier=z.enum(['Contributor','Signal','Shield','Catalyst','Research']);
const edition=z.strictObject({paper:paperId,version:slug,format:z.enum(['website','pdf','zenodo-file','zenodo-metadata'])});
const use=z.strictObject({version:slug,change:line(320),reference:z.string().regex(/^https:\/\/(?:openislet\.org\/(?:research\/[a-z0-9-]+|t1d-origins(?:\/proposals)?)|doi\.org\/10\.\d+\/[-\w.]+)(?:#[a-zA-Z0-9._-]+)?$/)});
const decision=z.strictObject({
  tier,role:line(240),check:line(400),limits:line(300),outcome,
  reuse:z.enum(['shared','independent','unknown','na']),candidate:candidate.optional(),claim:locator.optional(),
  article:paperId.optional(),use:use.optional()
}).refine(d=>!!d.candidate!== (d.tier==='Research') && (!d.claim||!!d.candidate) &&
   (!['Shield','Catalyst'].includes(d.tier)||!!d.use) &&
   (!['Signal','Shield','Catalyst'].includes(d.tier)||!['lead','insufficient'].includes(d.outcome)));
const fields={ref:code,generation:z.number().int().nonnegative()};
const command=z.discriminatedUnion('op',[
 z.strictObject({op:z.literal('open'),note:uuid,revision:uuid,part:slug.default('main'),choice:choice.optional()}),
 z.strictObject({op:z.literal('choose'),...fields,choice}),
 z.strictObject({op:z.literal('review'),...fields,decision}),
 z.strictObject({op:z.literal('confirm'),...fields}),
 z.strictObject({op:z.literal('hold'),...fields,reason:line(350),revisit:z.iso.date()}),
 z.strictObject({op:z.literal('correct'),...fields,reason:line(350)}),
 z.strictObject({op:z.literal('challenge'),...fields,reason:line(350)}),
 z.strictObject({op:z.literal('resolve'),...fields,reason:line(350)}),
 z.strictObject({op:z.literal('combine'),...fields,with:code.nullable(),reason:line(240)}),
 z.strictObject({op:z.literal('revoke'),...fields,reason:line(350)}),
 z.strictObject({op:z.literal('proof'),...fields,edition,description:line(380),title:line(160)}),
 z.strictObject({op:z.literal('answer'),...fields,id:uuid,answer:z.enum(['approved','declined','edit']),reason:line(280).optional()}),
 z.strictObject({op:z.literal('release'),...fields,id:uuid}),
 z.strictObject({op:z.literal('retire'),...fields,id:uuid}),
 z.strictObject({op:z.literal('follow'),...fields,message:line(240)})
]);
export const publicQuery=z.strictObject({candidate:candidate.optional(),article:paperId.optional(),claim:locator.optional(),
 contribution:code.optional(),version:slug.optional(),person:z.string().regex(/^P-[0-9a-f-]{36}$/).optional(),
 program:z.enum(['origins','research']).optional(),page:z.coerce.number().int().min(1).max(10000).optional()});
type Decision=z.infer<typeof decision>;
type Proof={id:string;title:string;wording:string;edition:z.infer<typeof edition>;status:'offered'|'approved'|'declined'|'edit'|'released';reason?:string;issued:number;answered?:number;released?:number};
type Work={directoryDefault?:boolean;choice?:Choice;decision?:Decision;pending?:Decision;editor?:number;proposer?:number;dispute?:string;conflict?:number;reason?:string;revisit?:string;related?:string;message?:string;proofs:Proof[];date?:number};
type Row={id:number;person:string;note:string;revision:string;author:number;part:string;created:number;changed:number;generation:number;doc:string;blocked:number};
type Source={id:string;revision:string;author:number;login:string;paper:string;title:string;parent:string|null;url:string;target:string;published:number|null;created:number;status:string;ocp:string|null};
const ok=(body:Record<string,unknown>):Result=>({status:200,body});
const error=(status:number,message:string):Result=>({status,body:{error:'credit_unavailable',message}});
const stale=()=>error(409,'This entry has changed. Refresh before continuing.');
const missing=()=>error(404,'No matching contribution is available.');
const denied=()=>error(403,'This decision needs a different authorised reviewer.');
const invalid=()=>error(400,'Check the choices, destination and wording before saving.');
const ref=(id:number)=>'CON-'+String(id).padStart(6,'0');
const person=(sql:SqlStorage,author:number)=>sql.exec<{person:string}>('SELECT person FROM research_work WHERE author=? LIMIT 1',author).toArray()[0]?.person??'P-'+crypto.randomUUID();
const doc=(row:Row)=>JSON.parse(row.doc) as Work;
const get=(sql:SqlStorage,key:string)=>sql.exec<Row>('SELECT * FROM research_work WHERE id=?',Number(key.substring(4))).toArray()[0] as Row|undefined;
const label=(d:Work,s:Source)=>d.choice?.identity==='handle'?'@'+s.login:d.choice?.identity==='name'?d.choice.name!:'An unnamed contributor';
export function creditSchema(sql:SqlStorage) {
 sql.exec(`CREATE TABLE IF NOT EXISTS research_work (
   id INTEGER PRIMARY KEY AUTOINCREMENT,person TEXT NOT NULL,note TEXT NOT NULL,revision TEXT NOT NULL,
   author INTEGER NOT NULL,part TEXT NOT NULL,created INTEGER NOT NULL,changed INTEGER NOT NULL,
   generation INTEGER NOT NULL DEFAULT 0,doc TEXT NOT NULL,blocked INTEGER NOT NULL DEFAULT 0,
   UNIQUE(note,revision,part))`);
 sql.exec('CREATE TABLE IF NOT EXISTS research_snapshot(remote TEXT PRIMARY KEY,paper TEXT NOT NULL,revision TEXT NOT NULL)');
 sql.exec('CREATE INDEX IF NOT EXISTS work_author ON research_work(author,changed)');
 sql.exec(`CREATE TABLE IF NOT EXISTS research_event (
    id INTEGER PRIMARY KEY AUTOINCREMENT,work INTEGER NOT NULL, generation INTEGER NOT NULL,at INTEGER NOT NULL,
    actor INTEGER NOT NULL,kind TEXT NOT NULL,tier TEXT,UNIQUE(work,generation))`);
 sql.exec('CREATE TABLE IF NOT EXISTS research_receipt(digest TEXT PRIMARY KEY,owner INTEGER NOT NULL,expires INTEGER NOT NULL,choice TEXT NOT NULL)');
 // Earlier editors could record an award before the author chose any options.
 // Only consider an unambiguous editorial nomination and review. Never infer a
 // choice, re-list a withdrawal, or expose a partial or expired audit history.
 // Retain this distinction when old events expire. No contributor settings change.
 sql.exec(`UPDATE research_work SET doc=json_set(doc,'$.directoryDefault',json('true'))
   WHERE blocked=0 AND part='main' AND generation=1
   AND json_type(doc,'$.directoryDefault') IS NULL AND json_type(doc,'$.choice') IS NULL
   AND json_type(doc,'$.decision.candidate')='text'
   AND EXISTS (SELECT 1 FROM research_event e WHERE e.work=research_work.id
     AND e.generation=0 AND e.kind='requested' AND e.actor!=research_work.author)
   AND EXISTS (SELECT 1 FROM research_event e WHERE e.work=research_work.id
     AND e.generation=1 AND e.kind='review' AND e.actor!=research_work.author)`);
 // Old source revisions cannot spring back to life on re-offer or after an edit.
 sql.exec(`CREATE TRIGGER IF NOT EXISTS research_retract AFTER UPDATE OF status ON discussion_notes
   WHEN NEW.status IN ('declined','withdrawn') BEGIN
   UPDATE research_work SET blocked=1 WHERE blocked=0 AND (note=NEW.id OR note IN(SELECT id FROM discussion_notes WHERE parent=NEW.id)); END`);
 sql.exec(`CREATE TRIGGER IF NOT EXISTS research_remove AFTER DELETE ON discussion_notes BEGIN
   UPDATE research_work SET blocked=1 WHERE blocked=0 AND (note=OLD.id OR note IN(SELECT id FROM discussion_notes WHERE parent=OLD.id)); END`);
 sql.exec(`CREATE TRIGGER IF NOT EXISTS research_change AFTER UPDATE OF revision ON discussion_github
   WHEN NEW.revision IS NOT OLD.revision BEGIN
   UPDATE research_work SET blocked=1 WHERE blocked=0 AND note=OLD.note AND revision IS NOT NEW.revision; END`);
}
export function expireCredit(sql:SqlStorage,now:number) {
 sql.exec('DELETE FROM research_receipt WHERE expires<=?',now);
 // A trigger blocks access immediately. Start the retention clock on the
 // first maintenance pass, irrespective of when the work was last edited.
 sql.exec('UPDATE research_work SET blocked=? WHERE blocked=1',now);
 sql.exec('DELETE FROM research_work WHERE blocked>1 AND blocked<=?',now-30*day);
 sql.exec('DELETE FROM research_event WHERE work NOT IN (SELECT id FROM research_work) OR at<=?',now-365*day);
}
const sourceQuery=`SELECT n.id,g.revision,n.author,n.login,n.paper,n.parent,n.title,n.published,n.created,n.status,g.target,g.url,
 CASE WHEN n.paper='OCP-BOARD' THEN (SELECT printf('OCP-%04d',serial) FROM discussion_ocp_numbers WHERE remote=coalesce(p.remote,g.remote)) END AS ocp
 FROM discussion_notes n JOIN discussion_github g ON g.note=n.id AND g.canonical=g.note AND n.paper=g.paper
 JOIN research_snapshot v ON v.remote=g.remote AND v.paper=g.paper AND v.revision=g.revision
 JOIN discussion_github_origin o ON g.remote=o.remote AND o.target=g.target AND o.stopped=0
 LEFT JOIN discussion_notes root ON root.id=n.parent LEFT JOIN discussion_github p ON p.note=n.parent
 WHERE n.status IN ('pending','published') AND n.author>0 AND g.native=1 AND g.revision IS NOT NULL AND g.url IS NOT NULL
 AND length(g.fingerprint)=64 AND NOT EXISTS (SELECT 1 FROM discussion_github e JOIN discussion_notes x ON e.note=x.id
 WHERE e.canonical=g.note AND e.note!=g.note AND x.status='pending')
 AND (n.parent IS NULL OR (root.status='published' AND root.paper=n.paper AND p.target=g.target AND p.remote=o.parent AND length(p.fingerprint)=64
 AND EXISTS(SELECT 1 FROM research_snapshot v2 WHERE v2.remote=p.remote AND v2.revision=p.revision AND v2.paper=p.paper)
 AND NOT EXISTS(SELECT 1 FROM discussion_github e JOIN discussion_notes x ON e.note=x.id WHERE e.canonical=root.id AND e.note!=root.id AND x.status='pending')))`;
function create(sql:SqlStorage,s:Source,part:string,actor:number,now:number,c?:Choice) {
 const [row]=sql.exec<Row>(`INSERT INTO research_work (note,revision,part,person,author,created,changed,doc) VALUES (?,?,?,?,?,?,?,?)
  ON CONFLICT(note,revision,part) DO NOTHING RETURNING *`,s.id,s.revision,part,person(sql,s.author),s.author,now,now,JSON.stringify({
    proofs:[],choice:c,directoryDefault:!c && part==='main' && actor!==s.author
  })).toArray();
 if (row) sql.exec('INSERT INTO research_event(work,generation,at,actor,kind) VALUES(?,0,?,?,?)',row.id,now,actor,c?(anyChoice(c)?'opt-in':'withdraw-credit'):'requested');
 return row??sql.exec<Row>('SELECT * FROM research_work WHERE note=? AND revision=? AND part=?',s.id,s.revision,part).toArray()[0];
}
// The canonical note remains readable when a proposed edit is declined.
// Allow a credit only if the latest checked GitHub content still matches it.
export function confirmSnapshot(sql:SqlStorage,paper:string,remote:string,account:number,login:string,url:string,body:string,title:string,fingerprint:string){
 sql.exec(`INSERT OR REPLACE INTO research_snapshot(remote,paper,revision)
  SELECT g.remote,g.paper,g.revision FROM discussion_github g JOIN discussion_notes n ON g.note=n.id
  WHERE g.paper=? AND g.remote=? AND g.note=g.canonical AND n.author=? AND n.login=? AND g.url=? AND n.body=?
  AND n.title=? AND g.fingerprint=? AND g.revision IS NOT NULL`,paper,remote,account,login,url,body,title,fingerprint);
}
// A choice travels only in the private OpenIslet POST. Consume once, for
// the author, destination, reply parent, URL and complete text confirmed by GitHub.
export function receipt(sql:SqlStorage,digest:string,owner:number,c:Choice,now:number) {
 sql.exec('INSERT OR IGNORE INTO research_receipt VALUES(?,?,?,?)',digest,owner,now+day,JSON.stringify(c));
}
export function matchReceipt(sql:SqlStorage,key:string,remote:string,author:number,now:number) {
 const [entry]=sql.exec<{choice:string}>('SELECT choice FROM research_receipt WHERE digest=? AND owner=? AND expires>?',key,author,now).toArray();
 if(!entry)return;
 const [s]=sql.exec<Source>(sourceQuery+" AND g.remote=? AND n.author=? AND n.status='pending'",remote,author).toArray();
 if (!s)return;
 const c=choice.safeParse(JSON.parse(entry.choice));
 if(c.success) create(sql,s,'main',author,now,c.data);
 sql.exec('DELETE FROM research_receipt WHERE digest=?',key);
}
function context(sql:SqlStorage,targets:Target[],env:DiscussionEnv,now:number) {
 const live=new Set(healthReport(sql,targets,true,now,env.DISCUSSION_MAX_AGE_MINUTES??'60')
   .filter(r=>!r.hidden&&!r.failure).map(r=>r.paper));
 const allowed=new Map(targets.filter(t=>live.has(t.paper)&&pinState(sql,t)==='pinned').map(t=>[binding(t),discussionURL(t)]));
 const matching=(s:Source)=>allowed.has(s.target) && s.url.startsWith(allowed.get(s.target)+'#discussioncomment-');
 return {allowed,matching,find:(id:string)=>sql.exec<Source>(sourceQuery+' AND n.id=?',id).toArray().find(matching)};
}
function community(env:DiscussionEnv,s:Source){
 const ids=[env.DISCUSSION_OWNER_ID,...(env.DISCUSSION_FOUNDER_IDS??'').split(',')];
 return !ids.some(x=>Number(x)===s.author) && s.login.toLowerCase()!=='agent-kev';
}
function anchor(s:Source) {
 const path=s.paper===OCP_BOARD?'/t1d-origins/proposals':'/research/'+papers.find(p=>p.id===s.paper)?.slug;
 return path+'#note-'+s.id;
}
const unique=(s:Source,d:Work)=> d.choice?.identity==='handle';
const inDispute=(w:Work)=>!!w.dispute;
type Scope='directory'|'assistant'|'history'|'edition';
function visible(env:DiscussionEnv,scope:Scope,d:Work,s:Source){
 if(s.status!=='published'||!d.decision||inDispute(d))return false;
 // An editorial badge on a public GitHub post carries no other permissions.
 if(!d.choice)return scope==='directory' && d.directoryDefault===true && !!d.decision.candidate && community(env,s);
 if(scope==='edition')return d.choice.paper;
 if(d.choice.identity==='anon')return false;
 return scope==='history'?d.choice.history:scope==='assistant'?d.choice.profile&&d.choice.assistant:d.choice.profile;
}
function project(env:DiscussionEnv,s:Source,r:Row,d:Work,scope:Scope) {
 // The default listing uses the public post's title and byline. The assessment,
 // private contact options and any publication wording stay out of this projection.
 if(!d.choice){
   if(scope!=='directory')throw Error('Directory only');
   const award=d.decision!;
   return {contribution:ref(r.id),name:'@'+s.login,person:r.person,role:s.title,
     article:award.article,candidate:award.candidate,claim:award.claim,programme:'origins',
     badge:award.tier,discussion:anchor(s),source:s.url,ocp:s.ocp??undefined,
     decisionDate:new Date(d.date!).toISOString().slice(0,10)};
 }
 const a=d.decision!,c=d.choice,profile=scope!=='history',source=profile&&unique(s,d)&&c.source;
 return {contribution:ref(r.id),name:label(d,s),role:a.role,article:a.article,candidate:a.candidate,claim:a.claim,
   ...(a.use?{adoption:a.use}:{}),
   ...(profile?{person:unique(s,d)?r.person:undefined,programme:a.candidate?'origins':'research',
     badge:a.candidate&&community(env,s)?a.tier:undefined,checked:a.check,result:a.outcome,limits:a.limits,
     data:a.reuse,decisionDate:new Date(d.date!).toISOString().slice(0,10),
     ...(source?{source:s.url,discussion:anchor(s),ocp:s.ocp??undefined}:{}),
   }:{})};
}
function workSource(ctx:ReturnType<typeof context>,r:Row) {
 if(r.blocked)return;
 const s=ctx.find(r.note);
 return s&&s.author===r.author&&s.revision===r.revision?s:undefined;
}
export function lookup(sql:SqlStorage,env:DiscussionEnv,targets:Target[],now:number,scope:Scope,input:unknown):Result {
 if(env.DISCUSSION_CREDIT_PUBLIC!=='true'||(scope==='assistant'&&env.DISCUSSION_CREDIT_MCP!=='true'))return error(503,'Research credits are offline.');
 const parsed=publicQuery.safeParse(input);
 if(!parsed.success)return invalid();
 const q=parsed.data,ctx=context(sql,targets,env,now);
 if(!ctx.allowed.size||ctx.allowed.size!==targets.length)return error(503,'Waiting for a current GitHub check.');
 const size=scope==='assistant'?20:50,start=((q.page??1)-1)*size;
 let skipped=0;
 const items:Record<string,unknown>[]=[];
 if(scope==='edition'&&(!q.version||!q.article||Object.keys(q).some(k=>!['version','article','page'].includes(k))))return invalid();
 for(const row of sql.exec<Row>('SELECT * FROM research_work WHERE blocked=0 ORDER BY id DESC')){
  const d=doc(row);
  if(!d.decision||inDispute(d))continue;
  const s=workSource(ctx,row); if(!s||!visible(env,scope,d,s))continue;
  if(scope==='edition'){
    for(const proof of d.proofs){
      if(proof.status!=='released'||proof.edition.format!=='website'||proof.edition.paper!==q.article||proof.edition.version!==q.version)continue;
      if(skipped++>=start)items.push({wording:proof.wording});
    }
  }else{
    const v=project(env,s,row,d,scope);
    if(d.related){
      const root=get(sql,d.related),lead=root&&workSource(ctx,root);
      if(root&&lead&&visible(env,scope,doc(root),lead)){
        if(root.author===row.author)continue;
        v.contribution=ref(root.id);
      }
    }
    if(scope==='history'&&!v.adoption)continue;
    if(q.candidate&&v.candidate!==q.candidate||q.article&&v.article!==q.article||q.claim&&v.claim!==q.claim||
      q.contribution&&v.contribution!==q.contribution||q.person&&v.person!==q.person||q.version&&v.adoption?.version!==q.version||
      q.program&&v.programme!==q.program)continue;
    if(skipped++>=start)items.push(v);
  }
  if(items.length>size)break;
 }
 return ok({items:items.slice(0,size),next:items.length>size?(q.page??1)+1:null});
}

type Command=z.infer<typeof command>;
const otherHuman=(a:Actor,s:Source)=>a.moderator&&a.id!==s.author;
function commit(sql:SqlStorage,r:Row,d:Work,actor:Actor,now:number,kind:string){
 const saved=sql.exec(`UPDATE research_work SET doc=?,changed=?,generation=generation+1 WHERE id=? AND generation=? RETURNING id`,
   JSON.stringify(d),now,r.id,r.generation).toArray();
 if(!saved.length)return stale();
 sql.exec('INSERT INTO research_event(work,generation,at,actor,kind,tier) VALUES(?,?,?,?,?,?)',
     r.id,r.generation+1,now,actor.id,kind,d.decision?.tier??null);
 return ok({ref:ref(r.id),generation:r.generation+1});
}
function creditView(sql:SqlStorage,r:Row,s:Source|undefined,user:Actor){
 const d=doc(r),mine=r.author===user.id;
 const awards=sql.exec<{kind:string;at:number;tier:string|null}>('SELECT kind,at,tier FROM research_event WHERE work=? ORDER BY id DESC LIMIT 12',r.id).toArray();
 return {ref:ref(r.id),generation:r.generation,part:r.part,created:r.created,
   active:!!s,decision:d.decision,pending:d.pending,reason:d.reason,revisit:d.revisit,dispute:d.dispute,
   related:d.related,date:d.date,awards,mine,mayConfirm:!!d.pending&&d.proposer!==user.id&&!mine,
   ...(mine?{choice:d.choice,message:d.message,directoryDefault:!!d.directoryDefault && !d.choice && (!d.decision||!!d.decision.candidate)}:{}),
   ...(mine||d.choice?.paper?{proofs:d.proofs}:{}),
   ...(!mine && s && d.decision?{canInvite:!!d.choice?.paper,canFollow:!!d.choice?.follow,
     proofName:d.choice?.paper?label(d,s):undefined}:{}),
 };
}
function inbox(sql:SqlStorage,env:DiscussionEnv,targets:Target[],now:number,user:Actor,input:Record<string,unknown>){
 const parsed=z.strictObject({view:z.enum(['mine','review']).optional(),page:z.coerce.number().int().min(1).max(10000).optional(),note:uuid.optional()}).safeParse(input);
 if(!parsed.success)return invalid();
 const q=parsed.data,review=q.view==='review',page=q.page??1;
 if(review&&!user.moderator)return denied();
 const ctx=context(sql,targets,env,now);
 const visible:unknown[]=[];
 let count=0;
 // Include old receipts so the author can withdraw even while GitHub is unavailable.
 const sources=sql.exec<Source>(sourceQuery+(review?'':' AND n.author=?')+(q.note?' AND n.id=?':'')+
   ' ORDER BY n.created DESC,n.id',...review?[]:[user.id],...q.note?[q.note]:[]).toArray().filter(ctx.matching);
 const active=new Set<string>();
 for(const s of sources) {
  active.add(s.id+'/'+s.revision);
  if(count++<(page-1)*16)continue;
  if(visible.length===16)break;
  const entries=sql.exec<Row>('SELECT * FROM research_work WHERE note=? AND author=? AND revision=? AND blocked=0 ORDER BY id',s.id,s.author,s.revision).toArray();
  visible.push({note:s.id,revision:s.revision,article:s.paper,title:s.title,url:s.url,ocp:s.ocp,reply:!!s.parent,created:s.created,status:s.status,
   source:anchor(s),login:s.login,canReview:review&&otherHuman(user,s),mine:s.author===user.id,
   records:entries.map(r=>creditView(sql,r,s,user))});
 }
 if(!review&&count<=page*16){
   for(const r of sql.exec<Row>('SELECT * FROM research_work WHERE author=? ORDER BY changed DESC',user.id)){
     if((q.note&&q.note!==r.note)||(!r.blocked&&active.has(r.note+'/'+r.revision)))continue;
     if(count++<(page-1)*16)continue;
     if(visible.length===16)break;
     visible.push({mine:true,title:'Previous or unavailable source',status:'paused',records:[creditView(sql,r,undefined,user)]});
   }
 }
 return ok({items:visible,next:count>page*16?page+1:null,login:user.login,moderator:user.moderator});
}
function update(sql:SqlStorage,env:DiscussionEnv,targets:Target[],now:number,user:Actor,cmd:Command) {
 const ctx=context(sql,targets,env,now);
 const withdraw=cmd.op==='choose'&&!anyChoice(cmd.choice);
 if(env.DISCUSSION_CREDIT_WRITE!=='true'&&!withdraw)return error(503,'New decisions are paused. You can still turn off credit.');
 if(cmd.op==='open'){
  const s=ctx.find(cmd.note);
  if(!s||s.revision!==cmd.revision||(!user.moderator&&s.author!==user.id))return missing();
  if(cmd.choice&&user.id!==s.author||cmd.part!=='main'&&(!otherHuman(user,s)||cmd.choice))return denied();
  const [n]=sql.exec<{n:number}>('SELECT count(*) n FROM research_work WHERE note=? AND revision=?',s.id,s.revision).toArray();
  const existing=sql.exec<Row>('SELECT * FROM research_work WHERE note=? AND revision=? AND part=? AND blocked=0',s.id,s.revision,cmd.part).toArray()[0];
  if(existing)return cmd.choice?stale():ok({ref:ref(existing.id),generation:existing.generation});
  if(n.n>=12)return error(409,'This source already has several roles. Review the existing records.');
  const row=create(sql,s,cmd.part,user.id,now,cmd.choice);
  return ok({ref:ref(row.id),generation:row.generation});
 }
 const r=get(sql,cmd.ref);
 if(!r||(!user.moderator&&user.id!==r.author))return missing();
 if(r.generation!==cmd.generation)return stale();
 const d=doc(r),s=workSource(ctx,r),mine=user.id===r.author;
 if(cmd.op==='choose'){
   if(!mine)return denied();
   if(!s&&!withdraw)return stale();
   if(JSON.stringify(d.choice)!==JSON.stringify(cmd.choice))d.proofs=[];
   d.directoryDefault=false;
   d.choice=withdraw?undefined:cmd.choice;
   if(!cmd.choice.follow)delete d.message;
   return commit(sql,r,d,user,now,withdraw?'withdraw-credit':'preferences');
 }
 if(!s)return stale();
 if(cmd.op==='challenge'){
   if(!mine)return denied();
   d.dispute=cmd.reason;d.conflict=d.editor??d.proposer;d.proofs=[];delete d.pending;delete d.proposer;
 }else if(cmd.op==='answer'){
   if(!mine||!d.choice?.paper||!d.decision||inDispute(d)||s.status!=='published')return denied();
   const p=d.proofs.find(v=>v.id===cmd.id);
   if(!p||p.status!=='offered')return stale();
   p.status=cmd.answer;p.answered=now;p.reason=cmd.reason;
 }else{
   if(!otherHuman(user,s))return denied();
   if(inDispute(d)&&cmd.op!=='resolve')return denied();
   if(cmd.op==='resolve'){
    if(!d.dispute||user.id===d.conflict||user.id===d.proposer)return denied();
    d.reason=cmd.reason;delete d.dispute;delete d.conflict;delete d.proposer;
   }else if(cmd.op==='hold'){
    d.reason=cmd.reason;d.revisit=cmd.revisit;delete d.pending;
   }else if(cmd.op==='revoke'||cmd.op==='correct'){
    d.reason=cmd.reason;delete d.decision;delete d.pending;delete d.date;d.proofs=[];d.editor=user.id;
   }else if(cmd.op==='combine'){
    if(cmd.with){
     const other=get(sql,cmd.with);
     if(!other||other.id===r.id||doc(other).related||!workSource(ctx,other))return invalid();
     if(sql.exec("SELECT 1 FROM research_work WHERE json_extract(doc,'$.related')=? LIMIT 1",cmd.ref).toArray().length)return invalid();
     if(other.author===user.id)return denied();
    }
    d.related=cmd.with??undefined;d.reason=cmd.reason;d.proofs=[];
   }else if(cmd.op==='follow'){
    if(!d.choice?.follow)return denied();
    d.message=cmd.message;
   }else if(cmd.op==='review'||cmd.op==='confirm'){
    if(s.status!=='published')return stale();
    const decision=cmd.op==='confirm'?d.pending:cmd.decision;
    if(!decision)return stale();
    if(cmd.op==='confirm'&&d.proposer===user.id)return denied();
    if(s.paper!==OCP_BOARD){
      if(decision.article&&decision.article!==s.paper)return invalid();
      decision.article=s.paper;
    }
    if(!decision.article&&!decision.candidate)return invalid();
    if(cmd.op==='review'&&['Shield','Catalyst'].includes(decision.tier)){
      d.pending=decision; d.proposer=user.id;
    }else{
      d.decision=decision;d.editor=user.id;d.date=now;delete d.pending;delete d.proposer;delete d.reason;delete d.revisit;d.proofs=[];
    }
   }else{
    if(!d.decision||!d.choice?.paper||s.status!=='published')return denied();
    if(cmd.op==='proof'){
      if(d.decision.article && cmd.edition.paper!==d.decision.article)return invalid();
      if(cmd.edition.format==='zenodo-metadata'&&d.choice.identity!=='name')return invalid();
      const generic=d.choice.identity==='anon';
      const wording=generic?'An unnamed contributor helped review the evidence.':label(d,s)+' '+cmd.description;
      const same=(v:Proof)=>JSON.stringify(v.edition)===JSON.stringify(cmd.edition);
      if(d.proofs.some(v=>same(v)&&v.status==='released'))return stale();
      d.proofs=d.proofs.filter(p=>!same(p));
      if(d.proofs.length>=24)return invalid();
      d.proofs.push({id:crypto.randomUUID(),title:cmd.title,wording,edition:cmd.edition,status:'offered',issued:now});
    }else{
      const p=d.proofs.find(p=>p.id===cmd.id);
      if(!p)return stale();
      if(cmd.op==='release'){
        if(p.status!=='approved')return stale();
        p.status='released';p.released=now;
      }else d.proofs=d.proofs.filter(v=>v.id!==cmd.id);
    }
   }
 }
 return commit(sql,r,d,user,now,cmd.op==='answer'?cmd.answer:cmd.op);
}
// Recheck every permission at export. The operator still has to place the
// approved lines in an edition and verify them before any separate upload.
function linesForEdition(sql:SqlStorage,env:DiscussionEnv,targets:Target[],now:number,user:Actor,body:Record<string,unknown>){
 if(!user.moderator)return denied();
 if(env.DISCUSSION_CREDIT_WRITE!=='true')return error(503,'Exports are paused.');
 const query=edition.extend({page:z.coerce.number().int().min(1).max(10000).optional()}).safeParse(body);
 if(!query.success)return invalid();
 const ctx=context(sql,targets,env,now);
 if(!ctx.allowed.size||ctx.allowed.size!==targets.length)return error(503,'Check GitHub sync before export.');
 const {page=1,...dest}=query.data;
 const lines:{title:string;wording:string;confirmed:string}[]=[];
 const unique=new Set<string>();
 let count=0;
 for(const row of sql.exec<Row>('SELECT * FROM research_work WHERE blocked=0 ORDER BY id')){
   const d=doc(row);
   if(!d.decision||!d.choice?.paper||d.dispute||workSource(ctx,row)?.status!=='published')continue;
   for(const proof of d.proofs){
    const e=proof.edition;
    if(proof.status!=='released'||!proof.answered||e.paper!==dest.paper||e.version!==dest.version||e.format!==dest.format)continue;
    if(unique.has(proof.wording))continue;
    unique.add(proof.wording);
    if(count++>=(page-1)*50)lines.push({title:proof.title,wording:proof.wording,confirmed:new Date(proof.answered).toISOString().slice(0,10)});
   }
   if(lines.length>50)break;
 }
 return ok({edition:dest,lines:lines.slice(0,50),next:lines.length>50?page+1:null});
}
export function creditAction(sql:SqlStorage,env:DiscussionEnv,targets:Target[],now:number,user:Actor|null,route:string,body:Record<string,unknown>):Result {
 if(env.DISCUSSION_CREDITS!=='true')return missing();
 creditSchema(sql);expireCredit(sql,now);
 if(route==='credit-lookup')return lookup(sql,env,targets,now,'assistant',body);
 if(route==='credit-list'){
  const {scope='directory',...filters}=body;
  if(scope!=='directory'&&scope!=='edition'&&scope!=='history')return invalid();
  return lookup(sql,env,targets,now,scope,filters);
 }
 if(!user)return error(401,'Sign in with the GitHub account that wrote the contribution.');
 if(route==='credit-export')return linesForEdition(sql,env,targets,now,user,body);
 if(route==='credit-inbox')return inbox(sql,env,targets,now,user,body);
 if(route!=='credit-edit'||user.login!==body.expectedLogin)return error(409,'Your GitHub account changed. Reload before saving.');
 const parsed=command.safeParse(body.action);
 if(!parsed.success)return invalid();
 return update(sql,env,targets,now,user,parsed.data);
}
