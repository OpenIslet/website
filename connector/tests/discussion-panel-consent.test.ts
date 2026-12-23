// Local-only consent, scope and author diagnostics. No provider or model.
import {DatabaseSync} from 'node:sqlite';
import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {aiConsent,offerIssues,syncPaper,verifyOffer} from '../src/discussion/github-sync';
import {discussionURL,mapping} from '../src/discussion/github-store';
import {expireNotes,notes} from '../src/discussion/notes';
import type {Remote,RemoteComment,Target} from '../src/discussion/github-types';
import type {Actor} from '../src/discussion/types';
import {sha256Hex} from '../src/core/queue/crypto';

const paper='OI-RES-003';
const target:Target={paper,owner:'example',repo:'sample',number:5,repositoryId:99,discussionId:'D_80',botLogin:'example-app[bot]'};
const reader:Actor={id:101,login:'reader',moderator:false,remembered:false};
const editor:Actor={id:103,login:'editor',moderator:true,remembered:false};
const share='/openislet share CC-BY-4.0', auto=share+' AI', both=share+' ORIGINS-001';
const text=(body:string,command=share)=>'## Topic\n\n'+body+'\n\n'+command;
const day=86_400_000;
let db:DatabaseSync, sql:SqlStorage, now:number, rows:RemoteComment[],remote:Remote;
type Item={id:string;revision:string;title:string;body:string;placement?:string};
function transactionSync<T>(fn:()=>T):T {
  db.exec('BEGIN');
  try { const result=fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
function add(body:string,other:Partial<RemoteComment>={}) {
  const number=rows.length+1;
  const row={id:'DC_'+number,parent:null,url:discussionURL(target)+'#discussioncomment-'+number,
    body,authorId:reader.id,login:reader.login,bot:false,hidden:false,...other};
  rows.push(row);
  return row;
}
const poll=(source=remote)=>syncPaper({sql,transactionSync},target,source,[editor.id],()=>now);
const route=(who:Actor|null,key:string,input:Record<string,unknown>)=>transactionSync(()=>
  notes(sql,who,key,input,now,{targets:[target]}));
const queue=()=>route(editor,'review',{paper}).body.notes as Item[];
const published=()=>route(null,'notes',{paper}).body.notes as Item[];
const approve=(n:Item)=>route(editor,'moderate',{id:n.id,revision:n.revision,action:'publish'}).status;
const consent=(n:Item)=>aiConsent(sql,n.id,n.revision);
const check=(n:Item,requireAI=true)=>verifyOffer(sql,target,remote,n.id,n.revision,requireAI);
const issues=(id=reader.id)=>offerIssues(sql,id,paper,now);
const grants=()=>db.prepare('SELECT * FROM discussion_github_ai').all();

beforeEach(()=>{
  now=Date.now();
  db=new DatabaseSync(':memory:');
  sql={exec(query:string,...args:(number|string|null)[]) {
    const items=db.prepare(query).all(...args);
    return {toArray:()=>items,[Symbol.iterator]:()=>items[Symbol.iterator]()};
  }} as unknown as SqlStorage;
  rows=[];
  remote={snapshot:async()=>rows.map(row=>({...row}))};
  expireNotes(sql,now);
});
afterEach(()=>db.close());

describe('explicit automation permission',()=>{
  it('keeps existing human fingerprints and never opts in or requeues them',async()=>{
    const row=add(text('Existing'));
    await poll();
    const [n]=queue();
    expect(mapping(sql,n.id)?.fingerprint).toBe(await sha256Hex(JSON.stringify(['Topic','Existing',reader.id,reader.login])));
    row.body=text('Existing',share.toLowerCase()+'.');
    await poll();
    expect(queue()[0].revision).toBe(n.revision);
    expect(consent(n)).toBe(false);
    expect(await check(n)).toBe(false);
    expect(await check(n,false)).toBe(true);
    expect(approve(n)).toBe(200);
    await poll(); await poll();
    expect(queue()).toEqual([]);
    expect(grants()).toEqual([]);
  });
  it('tolerates only trailing ASCII spaces and tabs after the exact AI token, including on shared offers',async()=>{
    const local=add(text('Local',auto+' '));
    add(text('Both',both+' AI\t  ').replace(/\n/g,'\r\n'));
    add(text('Human',share+' '));
    await poll();
    const items=queue();
    expect(items).toHaveLength(3);
    expect(items.filter(consent).map(n=>n.body).sort()).toEqual(['Both','Local']);
    expect(items.find(n=>n.body==='Both')?.placement).toBe('both');
    expect(issues()).toEqual([]);
    const n=items.find(n=>n.body==='Local')!;
    local.body=text('Local',auto);
    expect(await check(n)).toBe(true);
    await poll();
    expect(queue().find(e=>e.id===n.id)?.revision).toBe(n.revision);
  });
  it('requires a separate last paragraph with exact spelling, no quotation, markup or extra directives',async()=>{
    for(const command of [' '+auto,auto+'.',auto+'\u00a0',auto+'\u200b',auto+' .',share+' ai',share+'  AI',share.toUpperCase()+' AI',
        share+' AI ORIGINS-001',auto+'\nedit',auto+'\n'+share,'> '+auto,'    '+auto,
        '~~~\n\n'+auto,'```md\n\n'+auto,'<!--\n\n'+auto,'<code>\n\n'+auto,'<pre>\n\n'+auto])
      add(text('Example',command));
    add('No blank line\n'+auto);
    add(text('Hidden',auto),{hidden:true});
    add(text('Automated',auto),{bot:true});
    add(text('No identity',auto),{authorId:0});
    await poll();
    expect(grants()).toEqual([]);
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
  });
  it('binds opt-in to the current pending note and revision, never the entire author or thread',async()=>{
    const root=add(text('For both',both+' AI').replace(/\n/g,'\r\n'));
    await poll();
    const [first]=queue();
    expect(first).toMatchObject({body:'For both',placement:'both'});
    expect(grants()).toEqual([{note:first.id,revision:first.revision}]);
    expect(consent(first)).toBe(true);
    expect(await check(first)).toBe(true);
    expect(aiConsent(sql,first.id,crypto.randomUUID())).toBe(false);
    expect(approve(first)).toBe(200);
    expect(grants()).toEqual([]);
    expect(consent(first)).toBe(false);
    add(text('Human'),{parent:root.id});
    add(text('Automated',auto),{parent:root.id});
    await poll();
    const human=queue().find(n=>n.body==='Human')!, ai=queue().find(n=>n.body==='Automated')!;
    expect(human.placement).toBe('both');
    expect(consent(human)).toBe(false);
    expect(consent(ai)).toBe(true);
    expect(await check(ai)).toBe(true);
    expect(aiConsent(sql,ai.id,human.revision)).toBe(false);
    expect(JSON.stringify(published())).not.toContain('Automated');
  });
  it('rechecks before publication and invalidates stale decisions even if only the opt-in changes',async()=>{
    const row=add(text('Same text'));
    await poll();
    const [human]=queue();
    row.body=text('Same text',auto);
    expect(await check(human,false)).toBe(false);
    await poll();
    const [ai]=queue();
    expect(ai.id).toBe(human.id);
    expect(ai.revision).not.toBe(human.revision);
    expect(approve(human)).toBe(409);
    expect(await check(ai)).toBe(true);
    row.body=text('Same text');
    expect(await check(ai)).toBe(false);
    await poll();
    const [back]=queue();
    expect(consent(back)).toBe(false);
    expect(grants()).toEqual([]);
    expect(approve(ai)).toBe(409);
    expect(await check(back,false)).toBe(true);
    expect(published()).toEqual([]);
  });
  it.each([false,true])('switching review modes cannot bypass an earlier refusal (heading %s)',async heading=>{
    const shape=(content:string,command:string)=>heading?text(content,command):content+'\n\n'+command;
    const row=add(shape('Refused text',share));
    await poll();
    const [n]=queue();
    expect(route(editor,'moderate',{id:n.id,revision:n.revision,action:'decline',reason:'Private'}).status).toBe(200);
    row.body=shape('Refused text',auto);
    await poll();
    expect(grants()).toEqual([]);
    expect(queue()).toEqual([]);
    expect(issues()).toEqual([{url:row.url,reason:expect.stringMatching(/revise/i)}]);
    row.body=shape('A real revision',auto);
    await poll();
    expect(consent(queue()[0])).toBe(true);
    expect(issues()).toEqual([]);
  });

  it('detects changes while reading the remote source',async()=>{
    const row=add(text('Original',auto));
    await poll();
    const [ai]=queue();
    remote.one=async()=>{
      const before={...row};
      row.body=text('Changed');
      await poll();
      return before;
    };
    expect(await check(ai)).toBe(false);
    expect(grants()).toEqual([]);
  });
  it('clears temporary grants on decline, withdrawal, source removal and expiry',async()=>{
    const rowsByName=['Decline','Withdraw','Remove','Expire'].map(name=>add(text(name,auto)));
    await poll();
    const drafts=queue();
    const entry=(name:string)=>drafts.find(n=>n.body===name)!;
    const a=entry('Decline'),b=entry('Withdraw');
    expect(route(editor,'moderate',{id:a.id,revision:a.revision,action:'decline',reason:'Private'}).status).toBe(200);
    expect(route(reader,'withdraw',{id:b.id,revision:b.revision}).status).toBe(200);
    rowsByName[2].body='Removed';
    await poll();
    expect(grants()).toEqual([{note:entry('Expire').id,revision:entry('Expire').revision}]);
    now+=61*day;
    expireNotes(sql,now);
    expect(grants()).toEqual([]);
    const old=entry('Expire');
    await poll();
    expect(consent(old)).toBe(false);
    expect(queue()).toHaveLength(1);
    expect(consent(queue()[0])).toBe(true);
  });
  it('does not insert the account into an unheaded automated note',async()=>{
    add('How should figures wrap on phones? Here is an example.\n\n'+auto);
    await poll();
    const [n]=queue();
    expect(n.title).toBe('How should figures wrap on phones?');
    expect(db.prepare('SELECT title FROM discussion_notes').get()).toEqual({title:n.title});
  });
  it('handles an edited version without extending the earlier grant',async()=>{
    const row=add(text('Approved',auto));
    await poll(); const [n]=queue(); expect(approve(n)).toBe(200);
    row.body=text('Changed',auto);
    await poll(); const [edit]=queue();
    expect(consent(edit)).toBe(true);
    expect(consent(n)).toBe(false);
    expect(await check(edit)).toBe(true);
    row.body=text('Changed');
    await poll();
    expect(grants()).toEqual([]);
    expect(consent(queue()[0])).toBe(false);
    expect(published().map(n=>n.body)).toEqual(['Approved']);
  });
});

describe('R3 private, actionable feedback',()=>{
  it('explains nonfinal commands for pending notes and approved edits without publishing either change',async()=>{
    const root=add(text('Approved')),draft=add(text('Waiting'));
    await poll(); expect(approve(queue().find(n=>n.body==='Approved')!)).toBe(200);
    root.body=text('New wording')+'\nEdit';
    draft.body+='\nAdditional text';
    await poll();
    expect(queue()).toHaveLength(0);
    expect(published().map(n=>n.body)).toEqual(['Approved']);
    expect(issues()).toEqual([root,draft].map(r=>({url:r.url,reason:expect.stringMatching(/last line/i)})));
    expect(issues(editor.id)).toEqual([]);
    expect(offerIssues(sql,reader.id,'OI-RES-002',now)).toEqual([]);
    root.body=text('New wording');
    draft.body=text('Waiting');
    await poll();
    expect(issues()).toEqual([]);
    expect(queue()).toHaveLength(2);
  });
  it('explains typos, misplaced AI, length and headings privately, retaining no author text',async()=>{
    add('Private dummy text\n/openislet shrae CC-BY-4.0');
    add(text('Private dummy text',share+' AI ORIGINS-001'));
    add(text('x'.repeat(20001)));
    add('## '+'h'.repeat(121)+'\n\nPrivate dummy text\n\n'+share);
    await poll();
    expect(issues().map(i=>i.reason)).toEqual([expect.stringMatching(/copy/i),expect.stringMatching(/AI/),
      expect.stringMatching(/20,000/),expect.stringMatching(/120/)]);
    const retained=db.prepare('SELECT * FROM discussion_offer_issues').all();
    expect(Object.keys(retained[0]).sort()).toEqual(['author','code','paper','seen','url']);
    expect(JSON.stringify(retained)).not.toContain('Private dummy');
    expect(queue()).toEqual([]);
    expect(published()).toEqual([]);
    now+=day;
    expireNotes(sql,now);
    expect(db.prepare('SELECT * FROM discussion_offer_issues').all()).toEqual([]);
  });
  it('explains a waiting parent and a destination mismatch, clearing only on a successful read',async()=>{
    const root=add(text('Root'));
    const reply=add(text('Reply'),{parent:root.id});
    await poll();
    expect(issues()).toEqual([{url:reply.url,reason:expect.stringMatching(/opening comment/)}]);
    expect(approve(queue()[0])).toBe(200);
    reply.body=text('Reply',both);
    await poll();
    expect(issues()).toEqual([{url:reply.url,reason:expect.stringMatching(/Remove ORIGINS-001/)}]);
    expect(queue()).toEqual([]);
    await expect(poll({snapshot:async()=>{throw new Error('Provider unavailable');}})).rejects.toThrow();
    expect(issues()).toHaveLength(1);
    reply.body=text('Reply');
    await poll();
    expect(issues()).toEqual([]);
    expect(queue()).toMatchObject([{body:'Reply'}]);
    expect(published()[0].body).toBe('Root');
  });
  it('ignores unrelated messages, hidden posts, bots, code and quoted examples',async()=>{
    add('No sharing request');
    add('Please see /openislet on this line');
    add('Example:\n> '+share);
    add(text('Example','~~~\n'+auto+'\n~~~'));
    add(text('Example','<code>\n'+auto+'\n</code>'));
    add(text('Example','<!--\n'+auto+'\n-->'));
    add(text('Example','    '+auto));
    add(text('Incomplete',auto+' extra'),{hidden:true});
    add(text('Example',auto+' extra'),{bot:true});
    await poll();
    expect(issues()).toEqual([]);
    expect(queue()).toEqual([]);
  });
  it('accepts tag prefixes in prose and balanced samples with attributes and mixed case',async()=>{
    const prose='See the <pre-print> appendix and <code-level> summary. Also <textareaX>, <scripted> and <style-guide>.';
    const sample='<PRE class="box"><code>Text</CODE ></pre >';
    add(text(prose));
    add(text(sample,auto));
    await poll();
    expect(queue().map(n=>n.body).sort()).toEqual([prose,sample].sort());
    expect(issues()).toEqual([]);
    expect(grants()).toHaveLength(1);
  });
  it('gives only the author a repair hint for final commands in unfinished markup and clears it on repair',async()=>{
    for (const markup of ['<!--','<pre>','<CoDe data-id="3">','<TEXTAREA>','<script>','<style>','<pre><pre></pre>','<code><!-- </code> -->','~~~'])
      add(text('Example\n'+markup,auto));
    await poll();
    expect(issues()).toEqual(rows.map(row=>({url:row.url,reason:expect.stringMatching(/close.*HTML/i)})));
    expect(queue()).toEqual([]);
    expect(grants()).toEqual([]);
    expect(issues(editor.id)).toEqual([]);
    rows[0].body=text('Example <!-- fixed -->');
    await poll();
    expect(issues().map(i=>i.url)).not.toContain(rows[0].url);
    expect(queue()).toHaveLength(1);
    expect(grants()).toEqual([]);
  });
  it('reports a capacity hold and cleans it up when the queue has space',async()=>{
    for(let i=0;i<11;i++) add(text('Draft '+i));
    await poll();
    expect(queue()).toHaveLength(10);
    expect(issues()).toEqual([{url:rows[10].url,reason:expect.stringMatching(/limit/)}]);
    now+=day+1;
    await poll();
    expect(issues()).toEqual([]);
    expect(queue()).toHaveLength(11);
  });
  it('distinguishes a personal waiting limit from a full thread, without granting held replies',async()=>{
    const root=add(text('Root'));
    await poll();
    expect(approve(queue()[0])).toBe(200);
    for(let i=0;i<4;i++) add(text('Response '+i,auto),{parent:root.id});
    await poll();
    expect(grants()).toHaveLength(3);
    expect(issues()).toEqual([{url:rows[4].url,reason:expect.stringMatching(/awaiting review/)}]);
    for(const n of queue()) expect(approve(n)).toBe(200);
    for(let i=4;i<25;i++) add(text('Response '+i),{parent:root.id,authorId:300+i,login:'other'+i});
    await poll();
    expect(issues()).toEqual([]);
    expect(grants()).toHaveLength(1);
    // The remaining 22 replies fill two pages of the private queue.
    for(let page=0;page<2;page++) for(const n of queue()) expect(approve(n)).toBe(200);
    const over=add(text('One more',auto),{parent:root.id});
    await poll();
    expect(issues()).toEqual([{url:over.url,reason:expect.stringMatching(/response limit/)}]);
    expect(grants()).toEqual([]);
    expect(queue()).toEqual([]);
  });
  it('uses the visible excerpt for a missing heading with no stored-title or fingerprint change',async()=>{
    const body='Can the table fit a small screen? '+'abc '.repeat(100)+'private tail';
    add(body+'\n\n'+share);
    await poll(); const [n]=queue();
    expect(mapping(sql,n.id)?.fingerprint).toEqual(await sha256Hex(JSON.stringify(['Comment from reader',body,101,'reader'])));
    expect(approve(n)).toBe(200);
    await poll();
    expect(queue()).toEqual([]);
    expect(published()[0].title).toBe('Can the table fit a small screen?');
    expect(JSON.stringify(published())).not.toContain('private tail');
  });
});
