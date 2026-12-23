import {prepareComment, discussionTarget} from './handoff';
import { action, el, githubLink, link, type User, type Entry, type Article, type View } from './display';
import { connect, request, RequestError, resumeKey, notifyOtherTabs, sessionChannel, type ReturnView } from './account';
import { composer } from './composer';
import { backLink, summaryCard, threadView, entryCard, type Decision } from './threads';

type Panel = 'list'|'access'|'profile'|'write'|'confirm';
type ReviewMode='off'|'shadow';
type Automation={mode:ReviewMode;maximum:ReviewMode;generation:number;remaining:number;limit:number;owner:boolean};
type Health={paper:string;lastSuccess:number|null;failure:string|null;count:number|null;warning:boolean;hidden:boolean};
type Issue={url:string;reason:string};
type Items={notes:Entry[];next?:string;health?:Health[];offerIssues?:Issue[];automation?:Automation};
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('rd-'+id) as T;
const directId=()=>/^#note-([a-f0-9-]{36})$/.exec(location.hash)?.[1];
function focus(el:HTMLElement) {
  el.focus({preventScroll:true});
  // Preserve the comments header and back link when opening a whole thread.
  const surface=el.matches('#discussion-heading, .rd-entry[id^="note-"]')
    ? el.closest('#reader-discussion') : null;
  (surface || el).scrollIntoView({block:'start',behavior:'instant'});
}

const modeNames={off:'Human review only',shadow:'Shadow review'};
const modeText={
  off:'A moderator decides every submission. Automated review is off.',
  shadow:'Only a human can publish, decline or verify. The maintainer can compare the three AI recommendations after making a decision.',
};

// These renderers receive only the corresponding private API projections.
// No remote markup, account names or URLs from failed requests are used.
export function healthSummary(rows:Health[]) {
  const box=el('section','rd-health');
  box.id='rd-health';
  box.append(el('h3','','GitHub checks'));
  if (!rows.length) box.append(el('p','','No GitHub checks reported yet.'));
  const list=el('ul');
  for (const row of rows) {
    const li=el('li',row.hidden||row.failure||row.warning?'rd-health-warning':'');
    li.setAttribute('data-health',row.paper);
    li.append(el('strong','',row.paper+' · '));
    if (row.hidden) li.append('Website copies hidden. ');
    if (row.failure) li.append('Check failed ('+row.failure+'). ');
    if (row.lastSuccess!==null && Number.isFinite(new Date(row.lastSuccess).getTime())) {
      const when=new Date(row.lastSuccess);
      const time=el('time','',when.toLocaleString('en-AU',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}));
      time.dateTime=when.toISOString();
      li.append('Last success ',time);
    } else li.append('No successful check yet');
    if (row.count!==null) li.append(' · '+row.count+' of 500 entries');
    if (row.warning) li.append(row.count!==null && row.count>=500?' · At capacity':' · Near capacity');
    list.append(li);
  }
  if (rows.length) box.append(list);
  if (rows.some(r=>r.failure||r.hidden)) box.append(el('p','','Changes on GitHub may be delayed. Authors can still withdraw a website copy in My notes.'));
  return box;
}

export function offerFixes(issues:Issue[]) {
  const box=el('section','rd-issues');
  box.id='rd-offer-issues';
  box.append(el('h3','','Found on GitHub, but not in review'));
  const list=el('ul');
  for (const issue of issues) {
    const row=el('li','rd-fix-offer');
    row.append(issue.reason);
    if (githubLink(issue.url,true)) row.append(' ',link('Open this comment on GitHub ↗',issue.url,true));
    list.append(row);
  }
  box.append(list);
  return box;
}

export function modeControls(state:Automation,save:(button:HTMLButtonElement,mode:ReviewMode)=>void) {
  const box=el('section','rd-mode');
  const budget=el('p','rd-fine',state.remaining+' of '+state.limit+' shadow reviews left today.');
  budget.id='rd-review-budget';
  box.append(el('h3','','Review mode'),el('p','',modeNames[state.mode]),budget);
  if (state.maximum==='off') box.append(el('p','rd-fine','Shadow review is unavailable. Check all three provider keys and the server settings.'));
  else if (!state.remaining) budget.append(' No more comments can enter shadow review today.');
  if (state.owner!==true || state.maximum==='off' && state.mode==='off') return box;
  const controls=el('div','rd-mode-actions');
  const label=el('label','','Change review mode');
  const select=el('select');
  select.id=label.htmlFor='rd-review-mode';
  select.setAttribute('aria-describedby','rd-mode-help');
  for (const mode of ['off','shadow'] as const) {
    const option=el('option','',modeNames[mode]);
    option.value=mode;
    option.selected=state.mode===mode;
    option.disabled=mode==='shadow' && state.maximum!=='shadow';
    select.append(option);
  }
  const help=el('p','rd-fine');
  help.id='rd-mode-help';
  const submit=action('Save mode',()=>{
    const mode=select.value as ReviewMode;
    if (submit.disabled || select.selectedOptions[0]?.disabled || !Object.hasOwn(modeNames,mode)) return;
    if (submit.isConnected && (mode==='off'||state.maximum==='shadow')) save(submit,mode);
  },'btn btn--quiet');
  submit.id='rd-save-mode';
  const update=()=>{
    submit.disabled=state.mode===select.value || select.selectedOptions[0]?.disabled===true;
    help.textContent=select.value==='shadow'
      ? 'Three low-cost AI models review only comments whose authors opt in. '+modeText.shadow
      : modeText.off;
  };
  select.onchange=update;
  select.value=state.mode;
  update();
  controls.append(select,submit);
  box.append(label,controls,help);
  return box;
}

export function startDiscussion(root:HTMLElement) {
  const paper=root.dataset.paper!, api=root.dataset.api!, articles:Article[]=JSON.parse(root.dataset.articles!);
  const surface=root.dataset.surface;
  const board=paper==='OCP-BOARD';
  const query='paper='+encodeURIComponent(paper)+(surface?'&surface='+encodeURIComponent(surface):'');
  const editor=composer(paper,surface);
  const sessionChanged=(logout=false)=>window.dispatchEvent(new CustomEvent('oi-discussion-session',{detail:{logout}}));
  const list=get('list'), problem=get('problem'), status=get('status');
  const add=get('add'), heading=document.getElementById('discussion-heading')!;
  let user:User|null=null, view:View='public', panel:Panel='list';
  let loaded=false, operation=false, changeId=0;
  const views:View[]=['public','mine','review'];
  get('app').hidden=false;
  // The top of a paper only needs published totals. Never send a cookie or
  // fetch any contribution text for this link. Leave the static prompt on error.
  let countVersion=0;
  async function refreshCounts() {
    const detail=get('jump-detail');
    const version=++countVersion;
    if (!detail) return;
    try {
      const {threads,responses}=await request<{threads:number;responses:number}>(api,'counts?'+query);
      if (version!==countVersion || ![threads,responses].every(n=>Number.isSafeInteger(n) && n>=0)) return;
      detail.textContent=threads
        ? threads.toLocaleString('en')+(threads===1?' thread · ':' threads · ')+responses.toLocaleString('en')+(responses===1?' response':' responses')
        : 'Start the first thread';
    } catch { /* The reading link still works independently. */ }
  }
  void refreshCounts();
  function message(box:HTMLElement,text='') {
    box.replaceChildren();
    box.hidden=!text;
    if (text) box.textContent=text;
  }
  let bridgeVersion=0, bridgeURL:string|undefined;
  const transfer=get<HTMLTextAreaElement>('transfer'), post=get<HTMLAnchorElement>('post-github');
  const copyResult=get('copy-result'), aiOption=get('ai-option');
  let bridgeMode:ReviewMode='off';
  function clearAI() {
    aiOption.replaceChildren();
    aiOption.hidden=true;
  }
  function allowsAI(offer:boolean) {
    if (!offer || bridgeMode==='off') {clearAI();return false;}
    if (aiOption.hidden) {
      aiOption.replaceChildren(get<HTMLTemplateElement>('ai-template').content.cloneNode(true));
      aiOption.hidden=false;
      const choice=get<HTMLInputElement>('ai');
      choice.checked=false;
      choice.onchange=publication;
      get('ai-policy').textContent=modeText[bridgeMode]+' Leave unticked to keep your comment out of shadow review.';
    }
    return get<HTMLInputElement>('ai').checked;
  }
  const posted=get<HTMLButtonElement>('posted');
  function showPosted(visible:boolean) {
    posted.hidden=get('posted-help').hidden=!visible;
  }
  const guide=get('share-guide'), help=get('share-help'), copy=get('copy-command');
  function showBridge() {
    const visible=loaded && !!bridgeURL && panel==='list' && view==='public';
    get('bridge').hidden=!visible;

    if (!visible) {
      guide.hidden=true;
      help.setAttribute('aria-expanded','false');
    }
  }
  help.onclick=()=>{
    guide.hidden=!guide.hidden;
    help.setAttribute('aria-expanded',String(!guide.hidden));
  };
  copy.onclick=async()=>{
    const line=get('share-command');
    try {
      await navigator.clipboard.writeText(line.textContent!);
      copy.textContent='Copied';
    } catch {
      const selection=window.getSelection();
      selection?.selectAllChildren(line);
      copy.textContent='Copy the line manually';
    }
    window.setTimeout(()=>copy.textContent='Copy line',2400);
  };
  function publication() {
    message(get('destination'),'Local draft. You post it on GitHub.');
    if (panel!=='confirm') return;
    const draft=editor.note(), reply='parent' in draft;
    const url=discussionTarget(bridgeURL,reply,editor.replyURL);
    const offer=editor.consent.checked && !!url;
    const ai=allowsAI(offer);
    get('publication').textContent=editor.destination;
    copyResult.textContent=posted.hidden?'':'Your choices changed. Copy the updated comment before posting.';
    showPosted(false);
    post.hidden=!url;
    if (url) post.href=url;
    else post.removeAttribute('href');
    post.textContent=reply?'Open the thread ↗':'Open GitHub ↗';
    editor.consent.disabled=!url;
    if (!url) editor.consent.checked=false;
    message(get('preview-destination'),!url?
      'The linked GitHub discussion is unavailable. You can still save or copy the draft. Reopen the discussion to try again.':
      offer?'The final line asks OpenIslet to review this for '+editor.destination+'. Leave it in when you post.':
        'This stays on GitHub unless you offer it for review below.');
    get('transfer-help').textContent=!url?'':reply?
      'Copy your response, open the thread and paste it as a reply to the original comment.':
      'Copy your comment, open GitHub and paste it as a new comment in the discussion.';
    try {
      transfer.value=prepareComment(draft,editor.sectionTitle,offer,ai);
      get<HTMLButtonElement>('send').disabled=false;
      get('raw').hidden=false;
    } catch (error) {
      transfer.value='';
      get<HTMLButtonElement>('send').disabled=true;
      post.hidden=get('raw').hidden=true;
      copyResult.textContent=error instanceof Error?error.message:'Check your draft and try again.';
    }
  }
  // Never reuse permission from a previous draft, placement, tab or review mode.
  editor.consent.onchange=()=>{clearAI();publication();};
  editor.form.addEventListener('input',()=>{
    clearAI();
    editor.consent.checked=false;
    if (panel==='confirm') publication();
  });
  if (get('crosspost')) get('crosspost').onchange=()=>{editor.consent.checked=false; publication();};
  async function refreshBridge() {
    const version=++bridgeVersion;
    let next:string|undefined, mode:ReviewMode='off';
    try {
      const {url,automation}=await request<{url?:string;automation?:ReviewMode}>(api,'bridge?paper='+encodeURIComponent(paper));
      if (githubLink(url)) {
        next=url;
        if (automation==='shadow') mode='shadow';
      }
    } catch { /* Keep the draft local while disconnected. */ }
    if (version!==bridgeVersion || next===bridgeURL && mode===bridgeMode) return;
    editor.consent.checked=false;
    clearAI();
    bridgeURL=next;
    bridgeMode=mode;
    message(get('ai-guide'),mode==='off'?'':'For optional shadow review, leave a blank line before the command and add a space followed by AI at the very end. This allows OpenAI, Anthropic and Google Gemini to receive your title, text and links. Keep personal information out. '+modeText[mode]);
    message(get('review-policy'),mode==='off'?'':'Shadow review is optional for each comment. '+modeText[mode]);
    const target=get<HTMLAnchorElement>('github-discussion');
    if (next) target.href=next;
    else target.removeAttribute('href');
    const boardLink=board && document.getElementById('ocp-github');
    if (boardLink) {
      boardLink.hidden=!next;
      if (next) boardLink.setAttribute('href',next);
      else boardLink.removeAttribute('href');
    }
    showBridge();
    if (panel==='confirm'||panel==='write') publication();
  }
  // Forget the account, never the writing. A sign-in can end without its owner
  // choosing to. Only Discard or Sign out in this tab clears a draft.
  function clearAccount() {
    user=null;
    queueLabel();
    editor.consent.checked=false;
    clearAI();
    for (const id of ['profile-name','expiry','linked','account','list','example','id']) get(id)?.replaceChildren();
    root.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog=>dialog.close());
    get<HTMLInputElement>('remember').checked=false;
  }
  function announceError(e:unknown, scroll=true) {
    let text=e instanceof Error ? e.message : 'Please try again.';
    if (e instanceof RequestError && (e.status===401 || e.status===403) && user) {
      const expired=panel==='confirm' && e.status===401;
      clearAccount();
      sessionChanged();
      if (expired) preview(false);
      else access();
      if (editor.unsent()) text+=' Your draft is still here.';
    }
    message(problem,text);
    if (scroll) focus(problem);
  }
  async function once(button:HTMLElement, fn:()=>Promise<void>) {
    if (operation) return;
    operation=true;
    const label=button.textContent;
    const lock=get('app');
    lock.setAttribute('aria-busy','true');
    lock.inert=true;
    button.textContent='Please wait…';
    message(problem);
    try { await fn(); } catch(e) { announceError(e); }
    finally {
      lock.inert=false;
      lock.removeAttribute('aria-busy');
      if (button.textContent==='Please wait…') button.textContent=label;
      operation=false;
      if (!problem.hidden) focus(problem);
      else if (!status.hidden) focus(status);
      else if (panel==='profile') focus(get('profile-name'));
    }
  }
  function queueLabel() {
    const n=user?.moderator && typeof user.waitingNotes==='number' && typeof user.waitingProposals==='number'
      ? user.waitingNotes+user.waitingProposals : undefined;
    get('review').textContent='Review queue'+(typeof n==='number'?' ('+n+')':'');
    const box=get('queue-summary');
    if (!box || !user?.moderator) return;
    box.textContent=n===undefined?'Waiting counts unavailable':
      'Waiting for review · Papers and candidates '+user.waitingNotes+' · Proposal board '+user.waitingProposals;
  }
  async function updateQueue() {
    const before=user;
    if (!before?.moderator) return;
    const ticket=++queueVersion;
    try {
      const current=(await request<{user:User|null}>(api,'session')).user;
      if (user!==before || ticket!==queueVersion) return;
      if (!current?.moderator || current.login!==before.login) return switchAccount(current);
      before.waitingNotes=current.waitingNotes;
      before.waitingProposals=current.waitingProposals;
    } catch { if (user===before && ticket===queueVersion) before.waitingNotes=before.waitingProposals=undefined; }
    queueLabel();
  }
  let queueVersion=0;
  function screen(next:Panel) {
    ++changeId;
    panel=next;
    showBridge();
    message(problem); message(status);
    for (const id of ['list','write','confirm','profile','access']) get(id).hidden=id!==panel;
    get('nav').hidden=add.hidden=!loaded || panel!=='list';
    get('login').hidden=!loaded || !!user;
    get('account').hidden=get('mine').hidden=!user;
    get('account').textContent=user?'@'+user.login:'';
    get('review').hidden=!user?.moderator;
    queueLabel();
    // The board's structured composer handles all new proposals. This
    // editor can only start or resume a response to a specific proposal.
    const draft=editor.restore();
    if (board && !draft?.parent) add.hidden=true;
    add.textContent=draft?(board?'Resume response':'Resume draft'):'Start a thread';
    for (const id of views) get(id).setAttribute('aria-current',String(view===id));
    if (panel!=='list') list.replaceChildren();
    clearAI();
    showPosted(false);
    if (panel!=='confirm') {
      transfer.value='';
      post.removeAttribute('href');
      editor.consent.checked=false;
      get('example').replaceChildren();
    }
  }
  // A shared URL can load before its article exists in the DOM. Mark the
  // current contribution after rendering, including on back/forward jumps.
  function locateNote(target?:HTMLElement) {
    list.querySelector('article[aria-current="location"]')?.removeAttribute('aria-current');
    if (target && list.contains(target)) {
      target.setAttribute('aria-current','location');
      focus(target);
    }
  }
  function changeHash(hash:string) {
    if (location.hash!==hash) history.replaceState(null,'',location.pathname+location.search+hash);
  }

  async function decide(entry:Entry,decision:Decision,reason?:string) {
    if (operation) return;
    const withdraw=decision==='withdraw';
    const responses={
      withdraw:'Withdrawn.',publish:'Published. The contribution is now visible to everyone.',
      decline:'Declined. The author can see the reason in My notes.',
      verify:'Marked as checked.', unverify:'Check removed.', remove:'Removed from the discussion.',
    };
    try {
      operation=true;
      list.inert=true;
      if (entry.githubOrigin && !entry.revision) throw new Error('Reopen this contribution to confirm its latest version.');
      const target={id:entry.id,...(entry.revision?{revision:entry.revision}:{})};
      const account=user;
      const receipt=await request<{comparison?:Record<string,string>}>(api,withdraw?'withdraw':'moderate',withdraw?target:{...target,action:decision,reason});
      if (decision==='remove'||decision==='publish'||withdraw) void refreshCounts();
      if (decision==='remove') changeHash('#reader-discussion');
      await show(view,false,decision!=='remove'?directId():undefined);
      if (account!==user || !user) return;
      if (receipt?.comparison && user.moderator && view==='review' && (decision==='publish'||decision==='decline')) {
        const votes=receipt.comparison;
        const label=(value:string)=>value==='allow'?'allow':value==='hold'?'hold':'unavailable';
        responses[decision]+=' Simulation after your decision. OpenAI '+label(votes.openai)+
          ', Claude '+label(votes.anthropic)+', Gemini '+label(votes.gemini)+'.';
      }
      message(status,withdraw && entry.githubOrigin
        ? entry.githubReturned?'Offer withdrawn from review. Your original GitHub comment is unchanged.'
          :entry.githubEdit?'Edit withdrawn. Your approved version stays on OpenIslet.':'Withdrawn from OpenIslet. Your original GitHub comment is unchanged.'
        : responses[decision]);
      focus(status);
    } catch (e) {announceError(e);}
    finally {list.inert=false; operation=false;}
  }

  function reviewHeader(data:Items) {
    if (!user?.moderator) return;
    const summary=el('p','rd-queue-summary');
    summary.id='rd-queue-summary';
    list.append(summary);
    queueLabel();
    list.append(healthSummary(data.health??[]));
    const state=data.automation;
    if (state && Object.hasOwn(modeNames,state.maximum) && Object.hasOwn(modeNames,state.mode)) {
      const account=user, version=changeId;
      list.append(modeControls(state,(button,mode)=>{
        if (!state.owner || account!==user || changeId!==version) return;
        void once(button,async()=>{
          try {
            await request(api,'review-mode',{mode,generation:state.generation});
          } catch(error) {
            if (error instanceof RequestError && error.status===409 && account===user && changeId===version) {
              await show('review',false);
              void refreshBridge();
            }
            throw error;
          }
          notifyOtherTabs();
          if (account!==user || changeId!==version) return;
          await Promise.all([show('review',false),refreshBridge()]);
          if (view==='review' && problem.hidden && account===user) message(status,'Review mode saved. '+modeNames[mode]+'.');
        });
      }));
    }
    list.append(el('p','rd-notice','All papers, candidates and proposals · Oldest first. Check relevance, privacy, links and tone.'));
  }

  async function show(next:View,scroll=true,direct?:string) {
    view=next;
    if (scroll) changeHash(direct?'#note-'+direct:'#reader-discussion');
    screen('list');
    if (user?.moderator) void updateQueue();
    guide.hidden=true;
    help.setAttribute('aria-expanded','false');
    if (direct || view==='review') add.hidden=true;
    get('public').textContent=(direct?'← ':'')+(board?'All proposals':'All threads');
    if (direct) get('public').setAttribute('aria-current','false');
    const version=changeId;
    if (scroll && !direct) focus(heading);
    list.replaceChildren(el('p','rd-hint',direct?'Opening thread…':'Loading contributions…'));
    const base=next==='review'?'review':(next==='public'?'notes':'mine')+'?'+query;
    const page=async(cursor?:string)=>{
      try {
        const data:Items=direct
          ? {notes:[(await request<{note:Entry}>(api,'thread?'+query+'&id='+direct)).note]}
          : await request<Items>(api,base+(cursor?(base.includes('?')?'&':'?')+'cursor='+encodeURIComponent(cursor):''));
        if (version!==changeId) return;
        if (!cursor) {
          list.replaceChildren();
          if (view==='review') reviewHeader(data);
          else if (view==='mine') {
            const extra=bridgeURL || data.notes.some(note=>note.githubOrigin)?' Comments posted on GitHub are already public there.':'';
            list.append(el('p','rd-notice',(board?'Your proposals, responses and review decisions.':'Your comments and review decisions.')+' Only approved versions appear on OpenIslet.'+extra));
            if (user && data.offerIssues?.length) list.append(offerFixes(data.offerIssues));
          }
        }
        list.querySelector('.rd-more')?.remove();
        if (!data.notes.length && !cursor && !(view==='mine' && data.offerIssues?.length)) {
          const empty=el('div','rd-empty');
          if (next==='review') {
            empty.append(el('h3','h3','No comments waiting for review'));
            if (data.health?.some(row=>row.failure||row.hidden)) {
              empty.append(el('p','','Check the GitHub status above. Recent offers may be missing.'));
            }
          }
          else if (board && next==='mine') empty.append(el('h3','h3','Your proposals and responses will appear here'),el('p','','Use the sharing line on GitHub to offer a copy for review.'));
          else if (board) empty.append(el('h3','h3','No reviewed proposals yet'),el('p','','New proposals are public on GitHub as soon as their authors post them. Approved copies will appear here.'));
          else if (next==='mine') empty.append(el('h3','h3','Your notes will appear here'),el('p','','Use the sharing line on GitHub to offer a comment for review.'));
          else empty.append(el('h3','h3','Open the first thread'),el('p','','What would you build on, question or check? Share your reasoning and any sources.'));
          list.append(empty);
        }
        const context={articles,user,view,reply:(entry:Entry)=>write(entry),decide,direct};
        if (direct) {
          list.append(threadView(data.notes[0],{...context,ownThread:data.notes[0].ownThread}));
          const target=document.getElementById('note-'+direct);
          if (target && directId()===direct) locateNote(target);
          return;
        }
        const cards=data.notes.map(note=>view==='public'?summaryCard(note,articles):entryCard(note,context));
        list.append(...cards);
        if (data.next) {
          const more=action(view==='public'?'Show more threads':'Show more',async()=>{ more.disabled=true; await page(data.next); more.disabled=false; },'btn btn--quiet rd-more');
          list.append(more);
        }
        if (cursor && cards.length) focus(cards[0]);
      } catch(e) {
        if (version!==changeId) return;
        if (!cursor) list.replaceChildren();
        if (direct) list.append(backLink());
        if (e instanceof RequestError && e.status===401) return announceError(e);
        message(problem,e instanceof RequestError?e.message:'Couldn’t load the discussion.');
        problem.append(action('Try again',()=>{message(problem); void page(cursor);}));
        if (direct || cursor) focus(problem);
      }
    };
    await page();
  }

  function confirmClear(title:string, keep:string, remove:string, onRemove:()=>void, onKeep?:()=>void, all=false) {
    const dialog=get<HTMLDialogElement>('clear');
    get('clear-title').textContent=title;
    dialog.querySelector('p')!.textContent=all
      ? 'Signing out clears all discussion drafts for every paper and candidate in this tab. Drafts in other tabs stay there.'
      : 'Your unsent text and links for this draft will be cleared from this tab.';
    get('keep').textContent=keep;
    get('delete').textContent=remove;
    get('keep').onclick=()=>{dialog.close(); onKeep?.();};
    get('delete').onclick=()=>{dialog.close(); onRemove();};
    dialog.showModal();
  }
  function write(parent?:Entry,section?:string) {
    const saved=editor.restore();
    if (board && !parent && !saved?.parent) return;
    if (saved && (parent?.id && saved.parent!==parent.id || section && (saved.parent || (surface?saved.locator:saved.section)!==section))) {
      confirmClear('Replace your saved draft?', 'Resume draft', 'Start new draft',
        ()=>{editor.reset();write(parent,section);}, ()=>write());
      return;
    }
    changeHash('#reader-discussion');
    screen('write');
    editor.open(saved,parent,section);
    publication();
    focus(get('writing'));
  }
  function access() {
    screen('access');
    get('cancel').hidden=false;
    get('access-title').textContent='Sign in to OpenIslet';
    focus(get('access-title'));
  }
  function preview(scroll=true) {
    screen('confirm');
    editor.preview(user);
    get<HTMLDetailsElement>('raw').open=false;
    editor.consent.checked=false;
    publication();
    if (scroll) focus(get('preview-heading'));
  }
  function profile() {
    if (!user) return access();
    screen('profile');
    get('profile-name').textContent='@'+user.login;
    get('expiry').textContent=user.remembered?'Signed in for up to seven days on this device.':'This sign-in ends when the browser session closes or after 12 hours.';
    if (get('linked')) {
      get('linked').textContent=user.orcid?'ORCID iD · '+user.orcid+'. Disconnecting leaves existing credit unchanged.':'You can link an ORCID iD to credit your candidate proposals.';
      get('link-change').textContent=user.orcid?'Disconnect ORCID iD':'Connect ORCID iD';
    }
    focus(get('profile-name'));
  }
  function signIn(method:'login'|'orcid',place:ReturnView,button:HTMLElement) {
    return once(button,async()=>{
      if (place==='preview') editor.save();
      if (editor.memoryOnly) throw new Error('Your browser is blocking storage. Copy your draft before leaving this page.');
      await connect(api,method,place,get<HTMLInputElement>('remember').checked);
    });
  }
  get('login').onclick=access;
  get('cancel').onclick=get('back').onclick=get('public').onclick=()=>loaded?show('public'):start();
  get('account').onclick=profile;
  get('mine').onclick=()=>show('mine');
  get('review').onclick=()=>show('review');
  get('github').onclick=()=>signIn('login',panel==='confirm'?'preview':'mine',get('github'));
  if (get('link-change')) {
    get('link-change').onclick=()=>{
      if (!user?.orcid) return signIn('orcid','profile',get('link-change'));
      return once(get('link-change'),async()=>{
        user=(await request<{user:User}>(api,'unlink',{})).user;
        sessionChanged();
        notifyOtherTabs();
        profile();
      });
    };
  }
  const signOut=()=>once(get('signout'),async()=>{
    await request(api,'logout',{});
    clearAccount();
    editor.forgetAll();
    sessionChanged(true);
    notifyOtherTabs();
    await show('public');
    message(status,'You’ve signed out.');
  });
  get('signout').onclick=()=>{
    if (!editor.unsent()) return void signOut();
    confirmClear('Sign out and delete your draft?', 'Stay signed in', 'Sign out', signOut, undefined, true);
  };

  add.onclick=()=>write();
  get('discard').onclick=()=>{
    confirmClear('Discard this draft?', 'Keep writing', 'Discard draft', ()=>{editor.reset();void show('public');});
  };
  get('edit').onclick=()=>{screen('write'); focus(get('writing'));};
  get('close').onclick=()=>{
    if (!editor.save()) return announceError(new Error('This tab cannot save drafts. Copy your text first.'));
    if (!editor.restore()) editor.reset();
    void show('public');
  };
  editor.form.onsubmit=(e)=>{
    e.preventDefault();
    if (editor.validate()) {editor.save(); preview();}
  };
  get('return').onclick=()=>get('close').click();
  get('finish').onclick=()=>get('discard').click();
  posted.onclick=async()=>{
    if (panel!=='confirm' || posted.hidden || operation) return;
    const offered=editor.consent.checked;
    editor.reset();
    await show('public',false);
    if (view!=='public' || list.hidden) return;
    message(status,offered?
      'Draft cleared. After the next GitHub check, sign in with the same account and open My notes to follow the review.':
      'Draft cleared. Your comment stays on GitHub. You can offer it for website review later by adding the sharing line.');
    focus(status);
  };
  function copied() {
    const what=!editor.consent.checked?'for GitHub only':get<HTMLInputElement>('ai')?.checked?
      'with permission for shadow review on OpenIslet':'with the sharing line for review by the maintainer';
    copyResult.textContent='Copied '+what+'. Paste it on GitHub and post when ready.';
    showPosted(true);
  }
  transfer.oncopy=()=>{
    if (transfer.selectionStart===0 && transfer.selectionEnd===transfer.value.length && transfer.value) copied();
  };
  get('send').onclick=async()=>{
    if (panel!=='confirm' || !transfer.value) return;
    const text=transfer.value;
    try {
      await navigator.clipboard.writeText(text);
      if (transfer.value===text) copied();
    } catch {
      if (transfer.value!==text) return;
      get<HTMLDetailsElement>('raw').open=true;
      transfer.focus();
      transfer.select();
      copyResult.textContent='Copy the selected text manually.';
    }
  };

  let ready:Promise<void>|undefined;
  function start() {
    return ready ??= load();
  }
  async function load() {
    void refreshBridge();
    let resume:{path:string;view:ReturnView;message:string;connected?:boolean}|null=null;
    list.textContent='Loading discussion…';
    try {
      user=(await request<{user:User|null}>(api,'session')).user;
      loaded=true;
    } catch (e) {
      loaded=false;
      ready=undefined;
      get('nav').hidden=add.hidden=get('login').hidden=true;
      showBridge();
      list.replaceChildren();
      announceError(e,!!directId() || location.hash==='#reader-discussion');
      problem.append(action('Try again',()=>{message(problem);void start();}));
      return;
    }
    try {resume=JSON.parse(sessionStorage.getItem(resumeKey)||'null');sessionStorage.removeItem(resumeKey);} catch {}
    if (resume && resume.path===location.pathname) {
      if (resume.view==='preview' && editor.restore()) { editor.open(editor.restore()); preview(); }
      else if (resume.view==='profile' && user) profile();
      else await show(user && resume.view!=='public'?'mine':'public');
      if (resume.connected && !user) {message(problem,'Sign-in did not finish. Allow cookies and try again.');focus(problem);}
      else if (resume.message) {const box=resume.connected?status:problem;message(box,resume.message);focus(box);}
      else if (!user) {message(problem,'Sign-in did not finish. Allow cookies and try again.');focus(problem);}
    } else if (location.hash==='#review-comments' && user?.moderator) await show('review');
    else await show('public',false,directId());
  }
  // A shortcut next to each main section captures an exact contextual link.
  const shortcut=get<HTMLTemplateElement>('shortcut').content.querySelector('button')!;
  document.querySelectorAll<HTMLElement>('.paper .prose h2[id]').forEach(section=>{
    const button=shortcut.cloneNode(true) as HTMLButtonElement;
    button.setAttribute('aria-label','Discuss this section: '+section.textContent);
    button.onclick=async()=>{
      if (operation) return;
      button.disabled=true;
      try {
        await start();
        if (loaded) write(undefined,section.id);
        else focus(problem);
      } finally {button.disabled=false;}
    };
    section.append(button);
  });
  if (surface || board) window.addEventListener('oi-open-profile', async()=>{
    if (operation) return;
    await start();
    if (loaded) {changeHash('#reader-discussion');profile();}
    else focus(problem);
  });
  if (surface) root.ownerDocument.querySelectorAll<HTMLButtonElement>('[data-discuss-step]').forEach(button=>{
    button.onclick=async()=>{
      if (operation) return;
      button.disabled=true;
      try {
        await start();
        if (loaded) write(undefined,button.dataset.discussStep);
        else focus(problem);
      } finally {button.disabled=false;}
    };
  });
  const observer = new IntersectionObserver(items=>{
    if (items.some(item=>item.isIntersecting)) {observer.disconnect();void start();}
  },{rootMargin:'600px'});
  observer.observe(root);
  if (board || directId() || location.hash==='#reader-discussion' || location.hash==='#review-comments') void start();
  // Give Back a real destination when a reader reached the index by scrolling.
  list.addEventListener('click',event=>{
    const link=event.target instanceof Element && event.target.closest<HTMLAnchorElement>('.rd-summary a[href^="#note-"]');
    if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button===0) {
      changeHash('#reader-discussion');
    }
  });
  window.addEventListener('hashchange',()=>{
    if (location.hash==='#review-comments') {
      if (!loaded) void start();
      else if (!operation && user?.moderator) void show('review');
      return;
    }
    const id=directId();
    if (!id && location.hash!=='#reader-discussion') {locateNote();return;}
    if (!loaded) {void start();return;}
    if (operation) return;
    // Links within an open thread, including browser Back, keep the text in place.
    const target=id && panel==='list' && view==='public' && document.getElementById('note-'+id);
    if (target && list.contains(target)) {locateNote(target);return;}
    void show('public',true,id);
  });
  // Hide private panels during a recheck. The editor has no account controls
  // and hiding it drops the writer's selection when they consult another tab.
  function hidePrivatePanels() {
    if (user && panel!=='write') root.dataset.checking='';
  }
  function switchAccount(current:User|null) {
    clearAccount();
    user=current;
    sessionChanged();
    if (panel==='confirm') preview(false);
    else if (panel==='write') screen('write');
    else void show('public',false,directId());
  }
  let revision=0;
  async function recheck() {
    if (!loaded || document.hidden) return;
    const id=++revision;
    await ready;
    if (!loaded || id!==revision) return;
    void refreshBridge();
    hidePrivatePanels();
    try {
      const {user:current}=await request<{user:User|null}>(api,'session');
      if (id!==revision) return;
      if (current?.login!==user?.login || current?.moderator!==user?.moderator || current?.ownerReview!==user?.ownerReview || current?.orcid!==user?.orcid) {
        const before=user;
        switchAccount(current);
        if (panel==='write' || panel==='confirm') {
          if (before && !current) message(problem,'Your sign-in has ended. Your draft is still here. Check which account you use on GitHub before posting.');
          else if (current && before?.login!==current.login) message(problem,'You’re now signed in as @'+current.login+'. Your draft is still here. Check your GitHub account before posting.');
        }
      }
      if (user?.moderator && current?.login===user.login) {user.waitingNotes=current.waitingNotes;user.waitingProposals=current.waitingProposals;queueLabel();}
    } catch {
      if (user && id===revision) {
        // Forget private views on a failed check. Reloading here would lose
        // memory-only drafts and could replace the whole paper with an error.
        switchAccount(null);
        if (panel==='write' || panel==='confirm') message(problem,'We couldn’t check your sign-in. Your draft is still here. Check your connection before continuing.');
      }
    }
    if (id===revision) delete root.dataset.checking;
  }
  try {
    const channel=new BroadcastChannel(sessionChannel);
    channel.onmessage=()=>{void recheck();};
  } catch { /* Visibility checks still apply without channel support. */ }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      ++revision;
      hidePrivatePanels();
    } else void recheck();
  });
  window.addEventListener('pagehide',()=>{if (user) root.dataset.checking='';});
  window.addEventListener('pageshow',e=>{
    if (e.persisted && loaded) {
      if (editor.memoryOnly) void recheck();
      else location.reload(); // Same-tab navigation can have changed the stored draft.
    }
  });
}
