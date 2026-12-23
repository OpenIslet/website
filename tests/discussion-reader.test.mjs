// Fictional, local-only rendering. No sign-in, network or server.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const bundle=await build({stdin:{contents:"export {content} from './display';export {entryCard} from './threads';",
  resolveDir:join(import.meta.dirname,'../src/scripts/discussion'),loader:'ts'},platform:'node',format:'esm',bundle:true,write:false});
const {content,entryCard}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
class Part {
  constructor(tag) { this.localName=this.tag=tag; this.className=''; this.childNodes=[]; this.classList={add:c=>this.className+=' '+c}; }
  append(...children) { this.childNodes.push(...children); }
  set textContent(text) { this.childNodes=[text]; }
  get textContent() { return this.childNodes.map(c=>typeof c==='string'?c:c.textContent).join(''); }
  addEventListener(event,handler) { this[event]=handler; }
  showModal() { this.open=true; }
  setAttribute(name,value) { this[name]=value; }
  all(name) {
    const found=this.tag===name||this.className.split(' ').includes(name)?[this]:[];
    return found.concat(this.childNodes.flatMap(c=>typeof c==='string'?[]:c.all(name)));
  }
}
globalThis.document={createElement:tag=>new Part(tag), getElementById:()=>null};
after(()=>{ delete globalThis.document; });
const person={login:'reader',moderator:false,remembered:false};
const context={articles:[{id:'sample',href:'/sample',title:'Example'}],user:person,view:'mine'};
const note={paper:'sample',id:'a',kind:'context',title:'A title',body:'A body',links:[],login:'reader',moderator:false};
const queued={...context,user:{...person,moderator:true},view:'review'};

test('a renewed offer never promises to replace or retain a currently published version',()=>{
  const original=document.getElementById;
  function confirm(verb,githubReturned) {
    const root=new Part('section');
    document.getElementById=id=>id==='reader-discussion'?root:new Part('p');
    const entry={...note,status:'pending',githubOrigin:true,githubEdit:true,githubReturned};
    const card=entryCard(entry,verb==='Withdraw'?context:queued);
    card.all('button').find(button=>button.textContent===verb).click();
    const dialog=root.all('dialog')[0];
    assert.ok(dialog.open);
    return dialog.textContent;
  }
  try {
    for (const verb of ['Publish','Decline','Withdraw']) {
      assert.match(confirm(verb,false),/replace the approved text|approved version stays/);
      const message=confirm(verb,true);
      assert.doesNotMatch(message,/replace the approved text|approved version stays|withdrawal is permanent/);
      assert.match(message,verb==='Publish'?/publishes the displayed version/:verb==='Decline'?/The author will see your reason in My notes\./:/leaves the review queue/);
    }
  } finally { document.getElementById=original; }
});

test('publishing a proposal is distinct from admitting a candidate and never cross-posts to the paper',()=>{
  const original=document.getElementById;
  const board={id:'OCP-BOARD',title:'Origins Candidate Proposals',href:'/t1d-origins/proposals'};
  try {
    for (const reply of [false,true]) {
      const root=new Part('section');
      document.getElementById=id=>id==='reader-discussion'?root:new Part('p');
      const entry={...note,paper:board.id,status:'pending',githubOrigin:true,title:'OCP-0001 · Suggested explanation',
        ...(reply?{parent:'original'}:{})};
      const card=entryCard(entry,{...queued,articles:[board]});
      assert.match(card.textContent,/Already public on GitHub/);
      assert.equal(card.all('rd-shared').length,0);
      card.all('button').find(button=>button.textContent==='Publish').click();
      const dialog=root.all('dialog')[0];
      assert.match(dialog.textContent,/Website · Origins Candidate Proposals/);
      assert.match(dialog.textContent,/Later GitHub edits need a separate review/);
      assert.equal(dialog.textContent.includes('Adding a candidate to T1D Origins is a separate decision.'),!reply);
    }
  } finally { document.getElementById=original; }
});

test('declined GitHub notes can be revised at the public source, never copied into website-only drafts',()=>{
  const original={...note,githubOrigin:true,githubUrl:'https://github.com/org/project/discussions/9#discussioncomment-11',
    status:'declined',reason:'Please explain the legend.'};
  const card=entryCard(original,context);
  assert.match(card.textContent,/Edit your original comment on GitHub/);
  assert.equal(card.all('rd-retry').length,0);
  for (const view of ['review','public'])
    assert.doesNotMatch(entryCard(original,{...queued,view}).textContent,/Edit your original comment on GitHub/);
  assert.doesNotMatch(entryCard({...original,published:'2026-01-01'},context).textContent,/Edit your original/);
});

test('even an unexpected machine recommendation stays hidden from decision makers and readers',()=>{
  const unexpected={...note,autoReviewed:true,panelResult:'unanimous',status:'pending'};
  for(const view of ['review','mine','public']) {
    const card=entryCard(unexpected,{...queued,view});
    assert.doesNotMatch(card.textContent,/unanimous|automatically reviewed|AI review|recommended publication/i);
    assert.equal(card.all('rd-checked').length,0);
  }
});

test('only pending private entries show the exact expiry supplied by the server',()=>{
  const pending={...note,status:'pending',expiresAt:'2027-11-25T23:59:00.000Z'};
  for (const ctx of [context,queued]) {
    const expiry=entryCard(pending,ctx).all('rd-expiry')[0];
    assert.equal(expiry.all('time')[0].dateTime,pending.expiresAt);
    assert.match(expiry.textContent,/2027/);
    assert.equal(entryCard({...pending,status:'published'},ctx).all('rd-expiry').length,0);
  }
  assert.equal(entryCard(pending,{...context,view:'public'}).all('rd-expiry').length,0);
});

test('edits show changed paragraphs, previous text and complete replacement to a moderator only',()=>{
  const entry={...note,status:'pending',githubOrigin:true,githubEdit:true,approved:{title:'Old',body:'Intro\n\nBefore'},body:'Intro\n\nAfter'};
  const card=entryCard(entry,queued);
  const diff=card.all('rd-changes')[0];
  assert.deepEqual(diff.all('del').map(el=>el.textContent),['Removed Old','Removed Before']);
  assert.deepEqual(diff.all('ins').map(el=>el.textContent),['Added A title','Added After']);
  assert.ok(diff.all('details')[0].textContent.includes(entry.approved.body));
  assert.ok(card.all('rd-body')[0].textContent.includes('After'));
  const spacing=entryCard({...entry,title:'Old',body:'Intro\n\n\nBefore'},queued);
  assert.ok(spacing.all('ins')[0].textContent.includes('Intro\n\n\nBefore'));
  for (const view of ['public','mine']) assert.equal(entryCard(entry,{...queued,view}).all('rd-changes').length,0);
});

test('only an explicitly authorised owner moderator can review a conflict, with a public label on self-reviewed notes',()=>{
  const owned={...queued,user:{...queued.user,ownerReview:true}};
  for (const conflict of [{ownThread:true},{isAuthor:true}]) {
    const pending={...note,status:'pending',...conflict};
    assert.equal(entryCard(pending,queued).all('rd-decline').length,0);
    assert.equal(entryCard(pending,{...queued,user:{...person,ownerReview:true}}).all('rd-decline').length,0);
    assert.equal(entryCard(pending,owned).all('rd-decline').length,1);
  }
  const publicCard=entryCard({...note,ownerReviewed:true,isAuthor:true},{...owned,view:'public'});
  assert.doesNotMatch(publicCard.textContent,/Mark as checked/);
  assert.match(publicCard.textContent,/Remove from discussion/);
  const reply=entryCard({...note,parent:'p'},{...owned,ownThread:true,view:'public'});
  assert.match(reply.textContent,/Mark as checked/);
  assert.match(publicCard.all('rd-owner-reviewed')[0].textContent,/reviewed own contribution/);
  assert.equal(entryCard(note,{...context,view:'public'}).all('rd-owner-reviewed').length,0);
});

test('numbered sources, HTTPS and inline code remain distinct in a long note',()=>{
  const url='https://example.org/a';
  const body='See [1], [2] and [9]. '+url+'. https://elsewhere.invalid/ [1](https://unknown.invalid) `[1]`';
  const rendered=content({...note,body,links:[url,'javascript:bad']});
  assert.deepEqual(rendered.all('a').map(a=>a.href),[url,url,url]);
  assert.match(rendered.all('a')[0]['aria-label'],/example\.org/);
  assert.ok(rendered.textContent.includes('[2] and [9]'));
  assert.equal(rendered.all('code')[0].textContent,'[1]');
  const eight=Array.from({length:8},(_,i)=>url+i);
  assert.equal(content({...note,body:'[8]',links:eight}).all('a')[0].href,eight[7]);
});

test('GitHub prose shows real HTTPS destinations and never loads author markup',()=>{
  const body='[label](https://example.org/a) https://user@example.org/path javascript:bad http://insecure.org/ <img src=x> [x](data:text/html,ok)';
  const rendered=content({...note,body,githubOrigin:true});
  assert.equal(rendered.all('img').length,0);
  assert.equal(rendered.all('a').length,1);
  const [a]=rendered.all('a');
  assert.equal(a.textContent,a.href);
  assert.equal(a.href,'https://example.org/a');
  assert.equal(a.referrerPolicy,'no-referrer');
  assert.equal(a.rel,'noopener noreferrer nofollow');
});

test('quotes, numbered lists, and fenced code use readable semantic blocks without parsing code as markup',()=>{
  const literal='https://example.org/\n\n**literal**\n<img src="x">';
  const body='> A quote\n> Two lines\n\n1. First\n2. Second\n\n```txt\n'+literal+'\n```';
  const rendered=content({...note,body,githubOrigin:true});
  assert.equal(rendered.all('blockquote').length,1);
  assert.equal(rendered.all('ol')[0].all('li').length,2);
  assert.equal(rendered.all('pre')[0].textContent,literal);
  assert.equal(rendered.all('a').length,0);
  assert.equal(rendered.all('img').length,0);
  for (const threshold of ['>5', '> 5', '> .5', '> -5', '> −5']) {
    assert.equal(content({...note,title:'',body:threshold}).textContent,threshold);
  }
});

test('the moderation reason includes the medical warning without the GitHub posting prompt',()=>{
  const original=document.getElementById;
  const root=new Part('section');
  try {
    document.getElementById=id=>{
      if (id==='reader-discussion') return root;
      const p=new Part('p');
      p.textContent=id==='rd-safety'?'Medical warning':'Your post will be public on GitHub.';
      return p;
    };
    const card=entryCard({...note,status:'pending',githubOrigin:true},queued);
    card.all('button').find(button=>button.textContent==='Decline').click();
    const text=root.all('dialog')[0].textContent;
    assert.match(text,/Medical warning/);
    assert.doesNotMatch(text,/Your post will be public on GitHub/);
  } finally { document.getElementById=original; }
});
