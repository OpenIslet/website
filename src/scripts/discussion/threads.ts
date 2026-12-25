import {action, changes, content, credit, el, excerpt, githubLink, kinds, link, onOrigins, words, type User, type Entry, type Article, type View} from './display';

export type Decision = 'publish'|'remove'|'decline'|'verify'|'unverify'|'withdraw';
type Context = {
  articles:Article[];
  user:User|null;
  view:View;
  ownThread?:boolean;
  reply:(entry:Entry)=>void;
  decide:(entry:Entry, decision:Decision, reason?:string)=>Promise<void>;
};

const labels = {
  pending:'Waiting for review', published:'Published', withdrawn:'Withdrawn', declined:'Not published',
};
const candidate = {id:'ORIGINS-001', href:'/t1d-origins', title:'T1D Origins'};
const candidateName=candidate.title+' · '+candidate.id;
function destinations(note:Entry) {
  if (note.paper==='OCP-BOARD') return 'Origins Candidate Proposals';
  return note.placement==='origins' ? candidateName :
    note.placement==='both' ? note.paper+' and '+candidateName : note.paper;
}

// A shared contribution has a single ID. Private cards list the proposed
// destinations, but only approved versions get a public link on either page.
function crosslink(container:HTMLElement, note:Entry, article?:Article) {
  if (!article || note.placement!=='both' || note.withdrawn || (note.status && note.status!=='published')) return;
  const alternate=onOrigins() ? article : candidate;
  const label=alternate===candidate ? candidateName : alternate.id;
  const target=link('Shared with '+label,alternate.href+'#note-'+note.id);
  target.className='rd-shared';
  target.setAttribute('aria-label','Shared with '+label+' · Read “'+note.title+'” there');
  container.append(target);
}

function reviewContext(note:Entry, article?:Article) {
  const row=el('div','rd-placement');
  row.append(el('span','','Publish on'));
  if (note.placement!=='origins') {
    const paper=article ? link(article.id==='OCP-BOARD'?article.title:article.id+' · '+article.title,article.href+'#reader-discussion') : el('span','',note.paper);
    row.append(paper);
  }
  if (note.placement==='both') row.append(el('span','','and'));
  if (note.placement) row.append(link(candidateName,candidate.href+'#reader-discussion'));
  if (note.githubOrigin) row.append(el('span','','· Already public on GitHub'));
  return row;
}
const decisions = {
  publish:['Publish','This makes the contribution public. It does not certify the findings.'],
  decline:['Decline','The author will see your reason in My notes.'],
  verify:['Mark as checked','Confirm that you independently checked the result and that the evidence supports it.'],
  unverify:['Remove check','The contribution will remain public without the check.'],
  remove:['Remove from discussion','The author will see your reason in My notes.'],
  withdraw:['Withdraw','The contribution will no longer appear in the discussion or review queue.'],
};

function confirmDecision(entry:Entry, decision:Decision, ctx:Context) {
  const dialog=el('dialog','rd-confirm-dialog');
  const [verb, explanation] = decisions[decision];
  dialog.setAttribute('aria-labelledby','rd-decision');
  const heading=el('h3','h3',verb+'?');
  heading.id='rd-decision';
  const name=entry.title || (entry.parent?'Response':'Note')+' by @'+entry.login;
  dialog.append(heading,el('p','rd-context',name));
  dialog.append(el('p','rd-placement','Website · '+destinations(entry)));
  if (decision==='publish' && entry.isAuthor && ctx.user?.ownerReview && ctx.user.moderator) {
    dialog.append(el('p','rd-warning','This is your own contribution. It will be labelled “Maintainer · reviewed own contribution”.'));
  }
  if (entry.paper==='OCP-BOARD' && !entry.parent && decision==='publish') {
    dialog.append(el('p','rd-context','This puts a copy on the proposal board. Adding a candidate to T1D Origins is a separate decision.'));
  }
  const liveEdit=entry.githubEdit && !entry.githubReturned;
  if (liveEdit && decision==='publish') {
    dialog.append(el('p','','This edit will replace the approved text on OpenIslet. Any previous result check will be cleared.'));
  } else if (liveEdit && (decision==='withdraw'||decision==='decline')) {
    dialog.append(el('p','','The last approved version stays on OpenIslet. This change leaves the review queue.'));
  } else if (entry.githubReturned && decision==='withdraw') {
    dialog.append(el('p','','This offer leaves the review queue. The previous version stays off OpenIslet.'));
  } else if (entry.githubOrigin && decision==='publish') {
    dialog.append(el('p','','This publishes the displayed version on OpenIslet. Later GitHub edits need a separate review.'));
  } else if (entry.githubOrigin && decision==='withdraw') {
    dialog.append(el('p','rd-warning','This withdrawal is permanent for this GitHub comment. Editing it or adding the sharing line again won’t restore it on OpenIslet. The original stays on GitHub.'));
  } else dialog.append(el('p','',explanation));
  if (entry.githubOrigin && (decision==='decline'||decision==='remove'||(decision==='withdraw' && entry.githubEdit))) {
    dialog.append(el('p','rd-context','The original comment on GitHub stays public.'));
  }
  if (!entry.parent && entry.published && decision==='remove') {
    dialog.append(el('p','rd-warning','This also closes and removes all responses to this thread.'));
  } else if (!entry.parent && entry.published && decision==='withdraw') {
    dialog.append(el('p','rd-context','The note and byline will disappear from OpenIslet. Responses stay, with a line saying the opening note was withdrawn. You can withdraw your own responses separately.'));
  }
  const reason=el('textarea');
  const ask=decision==='decline'||decision==='remove';
  if (ask) {
    const label=el('label','','Reason for the author');
    reason.id=label.htmlFor='rd-reason';
    reason.rows=3;
    reason.maxLength=500;
    const privacy=el('p','rd-fine',document.getElementById('rd-safety')!.textContent!);
    privacy.id='rd-reason-privacy';
    reason.setAttribute('aria-describedby',privacy.id);
    dialog.append(privacy,label,reason);
  }
  const buttons=el('div','rd-buttons');
  const cancel=action('Cancel',()=>dialog.close(),'btn btn--quiet');
  cancel.autofocus=true;
  const confirm=action(verb,async ()=>{
    if (ask && !reason.value.trim()) {
      reason.setCustomValidity('Please give the author a reason.');
      reason.oninput=()=>reason.setCustomValidity('');
      reason.reportValidity();
      return;
    }
    dialog.close();
    await ctx.decide(entry,decision,ask ? reason.value.trim() : undefined);
  },'btn '+(ask||decision==='withdraw'?'rd-danger':'btn--primary'));
  buttons.append(cancel,confirm);
  dialog.append(buttons);
  dialog.onclose=()=>dialog.remove();
  document.getElementById('reader-discussion')!.append(dialog);
  dialog.showModal();
}

function copyLink(href:string) {
  const b=action('Copy link',async()=>{
    try {
      await navigator.clipboard.writeText(new URL(href,location.origin).href);
      b.textContent='Link copied';
      window.setTimeout(()=>b.textContent='Copy link',2200);
    } catch {
      const address=el('input');
      address.readOnly=true;
      address.value=new URL(href,location.origin).href;
      address.setAttribute('aria-label','Copy this note link');
      b.replaceWith(address);
      address.select();
    }
  });
  b.setAttribute('aria-live','polite');
  return b;
}

function labelsFor(note:Entry, view:View) {
  const row=el('div','rd-labels');
  if (note.githubOrigin) {
    const title=note.githubReturned?'Shared again from GitHub':note.githubEdit?'GitHub edit':note.parent?'Response from GitHub':'From GitHub';
    const origin=githubLink(note.githubUrl,true)?link(title+' ↗',note.githubUrl,true):el('span','',title);
    origin.className='rd-origin';
    row.append(origin);
  } else row.append(el('span','rd-kind',(note.parent?'Response · ':'')+kinds[note.kind]));
  if (note.ownerReviewed) row.append(el('span','rd-owner-reviewed','Maintainer · reviewed own contribution'));
  if (note.verified) row.append(el('span','rd-checked','✓ Result checked by OpenIslet'));
  if (view==='mine' && note.status) row.append(el('span','rd-state rd-'+note.status,labels[note.status]));
  return row;
}

const plural=(n:number, name:string)=>n.toLocaleString('en')+' '+name+(n===1?'':'s');
const minutes=(count:number)=>Math.max(1,Math.ceil(count/220))+' min read';

const withdrawnTitle='Opening note withdrawn by its author';

export function summaryCard(note:Entry, articles:Article[]) {
  const card=el('article','rd-summary');
  card.tabIndex=-1;
  const name=note.withdrawn?withdrawnTitle:note.title;
  card.setAttribute('aria-label',name);
  const title=el('h3');
  const anchor=link(name,'#note-'+note.id);
  title.append(anchor);
  const stats=el('div','rd-stats');
  const responses=note.responseCount || 0;
  const read=link(responses?'Read thread':note.paper==='OCP-BOARD'?'Read proposal':'Read note','#note-'+note.id);
  read.setAttribute('aria-label',read.textContent+' — '+name);
  stats.append(read);
  if (responses) stats.append(el('span','rd-response-total',plural(responses,'response')));
  if (!note.withdrawn && note.wordCount) stats.append(el('span','',minutes(note.wordCount)));
  if (!note.withdrawn && note.sourceCount) stats.append(el('span','rd-source-count',plural(note.sourceCount,'source')));
  if (note.withdrawn) card.append(title,el('p','rd-excerpt','The responses are still here to read.'),stats);
  else {
    const byline=credit(note.login,note.moderator,note.orcid,note.published);
    byline.append(labelsFor(note,'public'));
    crosslink(byline,note,articles.find(a=>a.id===note.paper));
    card.append(byline,title,el('p','rd-excerpt',excerpt(note.body)),stats);
  }
  return card;
}

// Holds the opening note's place and address so every response keeps its context.
function withdrawnOpener(note:Entry) {
  const card=el('article','rd-entry');
  card.tabIndex=-1;
  card.id='note-'+note.id;
  card.setAttribute('aria-label',withdrawnTitle);
  const body=el('div','rd-body');
  body.append(el('h3','',withdrawnTitle),el('p','','Its text and byline no longer appear here. The responses below belong to their own authors.'));
  if (note.replies?.length) body.append(contents(note.replies));
  card.append(body);
  return card;
}

function contents(replies:Entry[]) {
  const nav=el('nav','rd-contents');
  nav.setAttribute('aria-label','Responses in this thread');
  const jump=el('details');
  const heading=el('summary','','Browse '+plural(replies.length,'response'));
  const list=el('ol');
  for (const item of replies) {
    const line=el('li');
    const target=link(item.title,'#note-'+item.id);
    target.append(el('span','rd-fine','@'+item.login+' · '+(item.githubOrigin?'GitHub response':'Response')+' · '+minutes(words(item.body))));
    line.append(target);
    list.append(line);
  }
  jump.append(heading,list);
  nav.append(jump);
  return nav;
}

function comparison(before:{title:string;body:string}, after:Entry) {
  const box=el('section','rd-changes');
  box.setAttribute('aria-label','What changed');
  const rows=changes(before.body,after.body);
  if (before.title!==after.title) rows.unshift({type:'removed',text:before.title},{type:'added',text:after.title});
  // Multiple blank lines can be meaningful in a fenced code sample.
  if (before.body!==after.body && rows.every(row=>row.type==='same')) {
    rows.splice(0,rows.length,{type:'removed',text:before.body},{type:'added',text:after.body});
  }
  const edited=rows.filter(row=>row.type!=='same');
  box.append(el('strong','',edited.length?'What changed':'No change to the wording'));
  let unchanged=0;
  const skipped=()=>{
    if (unchanged) box.append(el('p','rd-fine',unchanged+' unchanged '+(unchanged===1?'paragraph':'paragraphs')));
    unchanged=0;
  };
  for (const {type,text} of edited.length?rows:[]) {
    if (type==='same') { unchanged++; continue; }
    skipped();
    const line=el(type==='removed'?'del':'ins');
    line.append(el('strong','',type==='removed'?'Removed ':'Added '),text);
    box.append(line);
  }
  skipped();
  const previous=el('details','rd-previous');
  previous.append(el('summary','','Read the last approved version'),el('strong','',before.title),el('p','',before.body));
  box.append(previous,el('p','rd-fine','The full new version follows.'));
  return box;
}

export function entryCard(note:Entry, ctx:Context):HTMLElement {
  const {view,user}=ctx;
  const owner=user?.moderator===true && user.ownerReview===true;
  const article=ctx.articles.find(a=>a.id===note.paper);
  const path=note.placement==='origins' || (note.placement==='both' && onOrigins())
    ? candidate.href : article?.href || location.pathname;
  const href=path+'#note-'+note.id;
  const response=!!note.parent && view==='public';
  const card=el('article',response?'rd-reply':'rd-entry');
  if (response) card.setAttribute('aria-describedby','rd-response-heading');
  card.tabIndex=-1;
  // Only public cards are valid permalink targets. A private queue entry
  // must never intercept the fragment of a pending or withdrawn note.
  if (view==='public') card.id='note-'+note.id;
  card.setAttribute('aria-label',note.title);
  if (view==='review') card.append(reviewContext(note,article));
  if (view==='mine' && note.placement) card.append(el('div','rd-placement',
    (note.status==='published'?'Published on ':'Submitted for ')+destinations(note)));
  const body=content(note,article?.href,response?'h4':'h3');
  const byline=credit(note.login,note.moderator,note.orcid,note.published||note.created);
  byline.append(labelsFor(note,view));
  if (view==='public' && !response) crosslink(byline,note,article);
  card.append(byline);
  if (view!=='public' && note.status==='pending' && note.expiresAt && Number.isFinite(Date.parse(note.expiresAt))) {
    const expiry=el('p','rd-fine rd-expiry');
    const time=el('time','',new Date(note.expiresAt).toLocaleString('en-AU',{
      day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',
    }));
    time.dateTime=note.expiresAt;
    expiry.append('If still waiting for review, this submission expires on ',time,'.');
    card.append(expiry);
  }
  if (note.githubEdit && note.status==='pending') {
    card.append(el('p','rd-reason',note.githubReturned?
      'The author shared this from GitHub again. It needs a fresh review before it can appear on OpenIslet.':
      'This GitHub edit is awaiting review. The last approved version is still visible on OpenIslet.'));
  }
  if (view==='public' && note.replies?.length) {
    const title=body.querySelector('h3');
    if (title) title.after(contents(note.replies));
    else body.prepend(contents(note.replies));
  }
  if (view==='review' && note.status==='pending' && note.githubEdit && note.approved) card.append(comparison(note.approved,note));
  card.append(body);
  if (note.reason && view==='mine') card.append(el('p','rd-reason','Review team · '+note.reason));
  if (note.openerWithdrawn && note.status==='pending') card.append(el('p','rd-reason','The author of the opening note has since withdrawn it. This response can still be published.'));
  const buttons=el('div','rd-actions');
  if(document.getElementById?.('rd-recognition') && (view==='mine'||user?.moderator) && note.githubOrigin && !note.withdrawn){
    const review=user?.moderator&&view!=='mine';
    buttons.append(link(review?'Review contribution':'My research credit','/contributions#manage-'+(review?'review':'mine')+'-'+note.id));
  }
  const decide=(d:Decision,cls?:string)=>action(decisions[d][0],()=>confirmDecision(note,d,ctx),cls);
  if (view!=='public' && note.parent && !note.openerWithdrawn && (view==='review'||note.status==='pending')) {
    const opener=link('Read opening note ↗',path+'#note-'+note.parent,true);
    buttons.append(opener);
  }
  if (!note.githubOrigin && githubLink(note.githubUrl,true)) {
    buttons.append(link('GitHub copy ↗',note.githubUrl,true));
  }
  if (view==='public') {
    const copy=copyLink(href);
    copy.classList.add('rd-permalink');
    buttons.append(copy);
    if (note.parent) buttons.append(link('Back to opening note','#note-'+note.parent));
    if (response) crosslink(buttons,note,article);
    if (user?.moderator && (owner || (!note.isAuthor && !(ctx.ownThread && note.parent)))) {
      if (!note.isAuthor) buttons.append(decide(note.verified?'unverify':'verify'));
      if (owner || !note.replies?.some(child=>child.isAuthor)) buttons.append(decide('remove','rd-text rd-red'));
    }
  } else if (view==='review') {
    // The reference changes on every imported revision. It conveys no authority.
    if (user?.moderator && note.revision) {
      const ref=el('details','rd-fine rd-reference');
      ref.append(el('summary','','Review reference'),el('code','',note.revision));
      card.append(ref);
    }
    if (note.isAuthor && !owner) card.append(el('p','rd-reason','You wrote this contribution. Another moderator must review it.'));
    else if (note.ownThread && !owner) card.append(el('p','rd-reason','You opened this thread. Another moderator must review its responses.'));
    else if (user?.moderator) {
      if (note.isAuthor) card.append(el('p','rd-reason','You wrote this contribution. Readers will see that you reviewed it yourself.'));
      buttons.append(decide('publish','btn btn--primary'),decide('decline','btn btn--quiet rd-decline'));
    }
  } else {
    if (note.status==='published') buttons.append(link('View in discussion',href));
    if (note.status==='declined' && note.githubOrigin && !note.published && !note.openerWithdrawn) {
      const advice=el('p','rd-revise');
      const edit='Edit your original comment on GitHub';
      advice.append(githubLink(note.githubUrl,true)?link(edit,note.githubUrl,true):edit,
        ' and keep the sharing line at the end. The new version will be offered for review.');
      card.append(advice);
    }
    if (note.status==='pending'||note.status==='published') buttons.append(decide('withdraw','rd-text rd-red'));
  }
  if (buttons.childNodes.length) card.append(buttons);
  return card;
}

// One continuous reading order. An answer belongs to the opening note, never
// to another response. Authors can cite its permalink in their evidence.
export function threadView(note:Entry,ctx:Context) {
  const frag=document.createDocumentFragment();
  frag.append(note.withdrawn?withdrawnOpener(note):entryCard(note,ctx));
  if (note.replies?.length) {
    const section=el('section','rd-responses');
    const heading=el('h3','rd-response-heading',plural(note.replies.length,'response'));
    heading.id='rd-response-heading';
    section.setAttribute('aria-labelledby',heading.id);
    section.append(heading);
    for (const response of note.replies) section.append(entryCard(response,ctx));
    frag.append(section);
  }
  const finish=el('footer','rd-finish');
  finish.append(backLink());
  if (note.withdrawn) {
    finish.append(el('p','','This thread is closed to new responses because the author withdrew the opening note.'));
  } else if ((note.replies?.length || 0)<25) {
    finish.append(action('Write a response',()=>ctx.reply(note),'btn btn--primary rd-respond'));
  } else {
    finish.append(el('p','',note.paper==='OCP-BOARD'
      ? 'This proposal has reached the website limit of 25 responses. Continue on GitHub.'
      : 'This thread has reached 25 responses. You can start a new thread from the discussion.'));
  }
  frag.append(finish);
  return frag;
}

export function backLink() {
  const board=document.getElementById('reader-discussion')?.dataset.paper==='OCP-BOARD';
  const a=link(board?'← All proposals':'← All threads','#reader-discussion');
  a.className='rd-all';
  return a;
}
