import {showCredit,selectedCredit} from '../credit/choices';
import { connect, consumeAuthorReturn, draftsPrefix, notifyOtherTabs, request, sessionChannel } from '../discussion/account';
import { action, content, el, link, validLink, type User } from '../discussion/display';
import { discussionTarget, prepareComment } from '../discussion/handoff';
import { normalizeLink } from '../discussion/sources';
import { AuthorPostError, availableAuthor, mentionNotice, postAsAuthor } from '../discussion/author';
import { clearProposalFragment, takeProposalDraft } from './mcp';

export type Draft = {title:string; summary:string; steps:string; links:string[]; test:string};
// Do not migrate or reuse text from the retired submission form.
const storage = draftsPrefix+'public-ocp';
const get = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('op-'+id) as T;
const checkbox = (id:string)=>get<HTMLInputElement>(id);

// Match the connector's text constraints so unsupported controls are caught
// before the author copies the proposal.
function invalidText(text:string,limit:number,title=false) {
  if (!/[^\s\p{Default_Ignorable_Code_Point}]/u.test(text)) return 'Fill in this field.';
  if (text.length>limit) return 'Keep this field within '+limit.toLocaleString('en')+' characters.';
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(text))
    return 'Remove hidden control characters. Try pasting plain text.';
  if (title && /^OCP-\d+\b/i.test(text.trim())) return 'Leave out the OCP number. OpenIslet assigns it after you offer a copy.';
  if (/^\s*ORCID\s+iD\s*·/im.test(text)) return 'Remove the ORCID byline. Verified iDs are optional when posting directly.';
  if (/^\s*\/openislet\b/im.test(text)) return 'Remove the sharing command from your text. You can add it when you preview.';
  return title && /[\r\n\t\u2028\u2029]/.test(text)?'Keep the title on one line without tabs.':'';
}


const orcidPattern=/^\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/;

// Reuse the same constraints and final sharing command as other GitHub
// discussions. The public ORCID link and consent are never part of a draft.
export function prepareProposal(d:Draft,offer:boolean,orcid?:string) {
  for (const [text,limit,title] of [[d.title,120,true],[d.summary,1500],[d.steps,6000],[d.test,3000]] as const) {
    const error=invalidText(text,limit,title);
    if (error) throw Error(error);
  }
  const links=d.links.map(normalizeLink);
  if (links.length<1 || links.length>4 || !links.every(validLink) || new Set(links).size!==links.length)
    throw Error('Add 1–4 different HTTPS links or DOIs.');
  if (orcid && !orcidPattern.test(orcid)) throw Error('Check your ORCID iD before including it.');
  const body=[
    '## Plain-English summary',d.summary.trim(),'## Proposed mechanism',d.steps.trim(),
    '## Falsifiable bench test',d.test.trim(),
  ].filter(Boolean).join('\n\n');
  return prepareComment({kind:'alternative',title:d.title.trim(),body,links,sources:[]},'',offer,false,orcid);
}

function editor(onDiscard:()=>void) {
  const form=get<HTMLFormElement>('form');
  const fields=['title','summary','steps','test'] as const;
  const input=(key:string)=>get<HTMLInputElement|HTMLTextAreaElement>(key);
  const sources=get('links');
  const rows=()=>Array.from(sources.querySelectorAll('input'));
  let memoryOnly=false;
  function warnBeforeLeaving(event:BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue=true;
  }

  function read():Draft {
    return {title:input('title').value,summary:input('summary').value,steps:input('steps').value,
      test:input('test').value,links:rows().map(row=>row.value)};
  }
  function hasWriting(draft=read()) {
    return [draft.title,draft.summary,draft.steps,draft.test,...draft.links].some(s=>s.trim());
  }
  function save() {
    const draft=read();
    const filled=hasWriting(draft);
    const label=get('draft');
    window.removeEventListener('beforeunload',warnBeforeLeaving);
    memoryOnly=false;
    try {
      if (filled) sessionStorage.setItem(storage,JSON.stringify(draft));
      else sessionStorage.removeItem(storage);
      label.textContent=filled?'Draft saved in this tab':'Draft in this tab';
      label.classList.remove('op-danger');
    } catch {
      memoryOnly=filled;
      if (filled) window.addEventListener('beforeunload',warnBeforeLeaving);
      label.textContent='Storage unavailable. Copy your draft before leaving.';
      label.classList.add('op-danger');
      return !filled;
    }
    return true;
  }
  function validate() {
    for (const name of fields) {
      const field=input(name), limit=Number(field.dataset.limit), used=field.value.length;
      const meter=get(name+'-meter');
      meter.textContent=used.toLocaleString('en')+' / '+limit.toLocaleString('en');
      meter.classList.toggle('op-danger',used>limit);
      field.setCustomValidity(invalidText(field.value,limit,name==='title'));
    }
    const seen=new Set<string>();
    for (const source of rows()) {
      const url=normalizeLink(source.value);
      source.setCustomValidity(!validLink(url)?'Enter a valid HTTPS link or DOI, up to 500 characters.':
        seen.has(url)?'This source is already listed. Remove it or add another.':'');
      seen.add(url);
    }
    return form.checkValidity();
  }
  function changed() {
    validate();
    save();
  }
  function renumber() {
    const links=rows();
    links.forEach((field,i)=>{
      field.setAttribute('aria-label','Source '+(i+1));
      const button=field.nextElementSibling as HTMLButtonElement;
      button.setAttribute('aria-label','Remove source '+(i+1));
      button.hidden=links.length===1;
    });
    get('add').hidden=links.length>=4;
  }
  function add(value='') {
    const box=el('div','op-source'), url=el('input');
    url.value=value;
    url.required=true;
    url.placeholder='https://… or 10.…';
    url.inputMode='url';
    url.autocapitalize='off';
    url.spellcheck=false;
    url.setAttribute('aria-describedby','op-links-hint');
    box.append(url,action('Remove',()=>{
      box.remove();
      renumber();
      changed();
      get('add').focus();
    },'op-link'));
    sources.append(box);
    renumber();
    return url;
  }
  function fill(draft?:Draft) {
    for (const name of fields) input(name).value=draft?.[name] || '';
    sources.replaceChildren();
    for (const value of draft?.links || ['']) add(value);
    validate();
  }
  function reset() {
    fill();
    save();
    get('discard-choice').hidden=true;
    get('example').replaceChildren();
  }
  function restore() {
    if (memoryOnly) return;
    get('draft').textContent='Draft in this tab';
    try {
      const draft=JSON.parse(sessionStorage.getItem(storage)||'null');
      if (draft && fields.every(k=>typeof draft[k]==='string') && Array.isArray(draft.links) &&
          draft.links.length>=1 && draft.links.length<=4 && draft.links.every((s:unknown)=>typeof s==='string')) {
        fill(draft);
        get('draft').textContent='Draft restored in this tab';
        return;
      }
    } catch { /* A new draft is still possible without storage. */ }
    fill();
  }
  restore();
  form.oninput=changed;
  get('add').onclick=()=>{ if (rows().length<4) {add().focus(); changed();} };
  get('discard').onclick=()=>{get('discard-choice').hidden=false;get('keep').focus();};
  get('keep').onclick=()=>{get('discard-choice').hidden=true;get('discard').focus();};
  get('clear').onclick=()=>{reset();onDiscard();input('title').focus();};
  function draft() {
    const d=read();
    for (const field of fields) d[field]=d[field].trim();
    return {...d,links:d.links.map(normalizeLink)};
  }
  return {form,validate,draft,reset,restore,hasWriting,fill,save};
}

export function startProposals(dialog:HTMLDialogElement) {
  const api=dialog.dataset.api!;
  // The check belongs to the attempt, not the current draft text. It survives
  // replacing a draft or editing any field. A checkbox can only unlock copying.
  const pendingKey='openislet.discussion.inflight.public-ocp';
  const expiryKey=pendingKey+'.until', linkedKey=storage+'.linked';
  const checked=checkbox('checked');
  const day=24*60*60*1000;
  let pending=false, until=0;
  let pendingInMemory=false, linkedInMemory=false;
  function markPending(value:boolean,expiry=Date.now()+day) {
    pending=value;
    until=value?expiry:0;
    checked.checked=false;
    get('edit-hold').hidden=!pending;
    try {
      if (value) {
        sessionStorage.setItem(pendingKey,'1');
        sessionStorage.setItem(expiryKey,String(until));
      } else {
        sessionStorage.removeItem(pendingKey);
        sessionStorage.removeItem(expiryKey);
      }
      pendingInMemory=false;
    } catch { pendingInMemory=value; }
  }
  function markLinked(value:boolean) {
    get('linked-origin').hidden=get('linked-confirm').hidden=!value;
    try {
      if (value) sessionStorage.setItem(linkedKey,'1');
      else sessionStorage.removeItem(linkedKey);
      linkedInMemory=false;
    } catch { linkedInMemory=value; }
  }
  const edit=editor(()=>{markPending(false);markLinked(false);});
  function restoreGuards() {
    try {
      if (sessionStorage.getItem(pendingKey)==='1') {
        const expiry=Math.min(Number(sessionStorage.getItem(expiryKey)) || Date.now()+day,Date.now()+day);
        markPending(expiry>Date.now(),expiry);
      } else if (!pendingInMemory) markPending(false);
      markLinked(edit.hasWriting() && (linkedInMemory || sessionStorage.getItem(linkedKey)==='1'));
    } catch { /* Storage failures leave the current page’s notices intact. */ }
  }
  restoreGuards();
  function hold() {
    if (pending && until<=Date.now()) markPending(false);
    return pending && !checked.checked;
  }
  const transfer=get<HTMLTextAreaElement>('transfer');
  const raw=get<HTMLDetailsElement>('raw');
  const github=get<HTMLAnchorElement>('github');
  const send=get<HTMLButtonElement>('send');
  const consent=checkbox('consent');
  const orcid=checkbox('orcid');
  const hint=get('offer');
  const status=get('status');
  const manual=get<HTMLDetailsElement>('manual');
  const login=get<HTMLButtonElement>('login');
  const verify=get<HTMLButtonElement>('connect');
  const confirmAccount=get<HTMLButtonElement>('confirm-account');
  const post=get<HTMLButtonElement>('post');
  const check=get<HTMLAnchorElement>('check-github');
  const done=get<HTMLAnchorElement>('done-link');
  const destination=get<HTMLAnchorElement>('target');
  const errorBox=get('post-error');
  const reset=get('reset');
  const close=get<HTMLButtonElement>('close');
  const panels=get('panels');
  let preview:Draft|undefined, target:string|undefined, credit:string|undefined;
  let bridgeVersion=0, accountVersion=0, copyVersion=0, importVersion=0;
  type Session={authorEnabled?:boolean;user:(User & {canPost?:boolean})|null};
  let current:Session|undefined, checking=false, busy=false;
  let imported:Draft|undefined, reviewedLogin:string|undefined;
  let locating=false, copied=false, directUnavailable=false;
  const author=()=>current?.authorEnabled===true;
  const username=()=>current?.user?.login;
  const authorized=()=>author() && !!username() && current?.user?.canPost===true;

  const direct=()=>!directUnavailable && author() && !!target && !pending;
  const confirmed=()=>direct() && authorized() && reviewedLogin===username();
  const chosenCredit=()=>confirmed() && orcid?.checked?credit:undefined;

  function notice(text='',error=false) {
    const box=get(error?'error':'notice');
    get(error?'notice':'error').hidden=true;
    box.hidden=!text;
    box.textContent=text;
    if (error && text) box.focus();
  }
  function sharingReset(visible:boolean) {
    reset.hidden=!visible;
    reset.textContent=visible?'Sharing is off. Tick “Offer a copy to OpenIslet for review” again before copying if you want a review.':'';
    send.setAttribute('aria-describedby',visible?'op-public op-offer op-reset':'op-public op-offer');
  }
  function showIdentity() {
    const ambiguous=hold();
    get('warning').hidden=!pending || !preview || busy;
    check.hidden=!pending || !target;
    if (pending && target) check.href=target;
    else check.removeAttribute('href');
    const name=username();
    const canPost=authorized();
    const enabled=direct();
    const switched=!!reviewedLogin && reviewedLogin!==name && canPost && enabled;
    confirmAccount.hidden=pending || !switched;
    confirmAccount.disabled=checking || busy;
    confirmAccount.textContent=switched?'Continue as @'+name:'Confirm account';
    const sessionStatus=get('session-status');
    sessionStatus.hidden=!!current || pending || directUnavailable;
    sessionStatus.textContent=sessionStatus.hidden?'':checking?'Checking your GitHub account…':
      'We couldn’t check your sign-in. You can still copy your proposal.';
    get('identity').hidden=get('limit').hidden=!enabled;
    get('account').textContent=!enabled ? '' :
      switched ? 'Your GitHub account changed. Confirm the current account before you post.' :
      canPost ? 'Posting as @'+name+' in Origins Candidate Proposals.' :
      (name?'Signed in as @'+name+'. Allow posting from your GitHub account.':'Sign in to post from this page.'+(orcid?' ORCID verification is optional.':''))+' You’ll review again before posting.';
    login.hidden=!enabled || canPost;
    login.disabled=checking || busy || locating;
    login.textContent=enabled && name?'Allow posting with GitHub':'Continue with GitHub';
    if (orcid) {
      const writer=confirmed();
      verify.hidden=!writer || !!credit;
      verify.disabled=checking || busy;
      get('byline').hidden=!writer || !credit;
      if (!writer || !credit) orcid.checked=false;
      get('identifier').textContent=writer && credit?credit:'';
    }
    post.hidden=!confirmed();
    get('destination').hidden=post.hidden;
    get('writer').textContent=post.hidden?'':'Posting as @'+name+' in';
    if (target) destination.href=target;
    else destination.removeAttribute('href');
    if (!busy) post.textContent='Post publicly on GitHub';
    post.disabled=post.hidden || busy || checking || !preview || !transfer.value;
    manual.hidden=ambiguous;
    if (pending && !ambiguous) manual.open=raw.open=true;
    send.disabled=ambiguous || !transfer.value;
    raw.hidden=ambiguous || !transfer.value;
    if (ambiguous) raw.open=false;
  }
  function render() {
    if (!preview) return;
    copyVersion++;
    status.textContent='';
    send.disabled=true;
    transfer.value='';
    github.hidden=raw.hidden=true;
    const mentions=get('mentions'), added=get('added');
    mentions.hidden=added.hidden=true;
    mentions.textContent=added.textContent='';
    get('example').replaceChildren();
    try {
      const offer=!!target && consent.checked;
      showCredit('op-recognition',offer && authorized(),username());
      const text=prepareProposal(preview,offer,chosenCredit());
      const body=text.slice(text.indexOf('\n\n')+2);
      const extras=text.split('\n').filter(s=>s.startsWith('ORCID iD · ') || s.startsWith('/openislet '));
      if (extras.length) {
        added.textContent='Added to your post\n'+extras.join('\n');
        added.hidden=false;
      }
      mentions.textContent=mentionNotice(text);
      mentions.hidden=!mentions.textContent;
      get('example').replaceChildren(content({paper:'OCP-BOARD',githubOrigin:true,title:preview.title,body,links:[]},undefined,'h3'));
      transfer.value=text;
      raw.open=true;
      raw.hidden=send.disabled=false;
      github.hidden=!target;
      if (target) hint.textContent=consent.checked
        ?'The final line asks for review. Keep it if you paste the text yourself.'
        :'Leave unchecked to post on GitHub alone.';
    } catch (error) {
      hint.textContent=error instanceof Error?error.message:'Check your text and try again.';
    }
    // aria-describedby reads explicitly referenced text even when hidden.
    const descriptions=['op-destination','op-public','op-offer'];
    if (!mentions.hidden) descriptions.push('op-mentions');
    if (!get('linked-confirm').hidden) descriptions.push('op-linked-confirm');
    post.setAttribute('aria-describedby',descriptions.join(' '));
    hint.toggleAttribute('data-warning',send.disabled || !target);
    showIdentity();
  }

  function changeIdentity(next?:Session) {
    if (next) next={...next,user:availableAuthor(next.user)};
    // A session refresh may predate a definitive shutdown. Respect changes
    // to the account, but stay in copy mode until the editor is reopened.
    if (directUnavailable && next)
      next={authorEnabled:false,user:next.user?{...next.user,canPost:false}:null};
    const id=next?.user?.orcid;
    const linked=orcid && id && orcidPattern.test(id)?id:undefined;
    const nextLogin=next?.user?.login;
    const changedAccount=username()!==nextLogin;
    const lostPermission=authorized() && !next?.user?.canPost;
    const changed=!!current && (changedAccount || credit!==linked ||
      current.user?.canPost!==next?.user?.canPost || current.authorEnabled!==next?.authorEnabled);
    const switchMode=author()!==!!next?.authorEnabled;
    current=next;
    if (preview && !reviewedLogin) reviewedLogin=username();
    credit=linked;
    if (changed) {
      const cleared=consent.checked || orcid?.checked;
      if (orcid) orcid.checked=false;
      consent.checked=false;
      render();
      if (preview && !busy) {
        const reason=!next?'We couldn’t check your sign-in.':
          changedAccount?(nextLogin?'You’re now signed in as @'+nextLogin+'.':'You’re signed out.'):
          !author()?'Direct posting is unavailable.':
          lostPermission?'Your posting permission ended. Allow posting again to continue.':
          'Your sign-in details changed.';
        status.textContent=reason+(cleared?' Check your credit and sharing choices again. Sharing is off.':'');
      }
    }
    if (switchMode || !target) manual.open=!author() || !target;
    showIdentity();
  }
  async function account() {
    if (busy || !dialog.open) return;
    const ticket=++accountVersion;
    checking=true;
    showIdentity();
    let next:Session|undefined;
    try {
      next=await request<Session>(api,'session');
    } catch { /* Fall back to manual copying and clear any account credit. */ }
    if (ticket!==accountVersion || !dialog.open) return;
    checking=false;
    changeIdentity(next);
  }
  async function bridge() {
    const ticket=++bridgeVersion;
    locating=true;
    target=undefined;
    github.removeAttribute('href');
    github.hidden=get('retry').hidden=true;
    consent.checked=false;
    consent.disabled=true;
    hint.textContent='Checking the GitHub discussion link…';
    render();
    let next:string|undefined;
    try {
      const {url}=await request<{url?:string}>(api,'bridge?paper=OCP-BOARD');
      next=discussionTarget(url);
    } catch { /* Copy without offering while offline. */ }
    if (ticket!==bridgeVersion || !dialog.open || !preview) return;
    locating=false;
    target=next;
    if (target) {
      github.href=target;
      consent.disabled=false;
    } else {
      hint.textContent='The GitHub discussion link is unavailable. You can still copy your draft. Retry the link before offering a copy.';
      get('retry').hidden=false;
    }
    manual.open=!author() || !target;
    render();
  }
  function resetPreview() {
    preview=target=reviewedLogin=undefined;
    locating=false;
    bridgeVersion++;
    copyVersion++;
    copied=false;
    status.textContent=hint.textContent=transfer.value='';
    notice();
    consent.checked=raw.open=checked.checked=false;
    consent.disabled=true;
    if (orcid) orcid.checked=false;
    for (const a of [github,done,check,destination]) a.removeAttribute('href');
    github.hidden=get('retry').hidden=check.hidden=errorBox.hidden=get('done').hidden=true;
    sharingReset(false);
    get('discard-choice').hidden=get('preview-panel').hidden=true;
    for (const key of ['example','receipt','mentions','added','writer','post-error']) get(key).replaceChildren();
    hold();
    edit.form.hidden=false;
    get('heading').textContent='Origins Candidate Proposal (OCP)';
  }
  function focusHeading() {
    dialog.scrollTop=get('scroll').scrollTop=0;
    get('heading').focus({preventScroll:true});
  }
  function open() {
    if (dialog.open) return;
    directUnavailable=false;
    resetPreview();
    dialog.showModal();
    focusHeading();
    void account();
  }
  function lock(active:boolean) {
    busy=panels.inert=close.disabled=active;
    panels.setAttribute('aria-busy',String(active));
    if (active) {
      accountVersion++;
      copyVersion++;
      checking=false;
    }
    showIdentity();
  }
  function error(message:string) {
    errorBox.textContent=message;
    errorBox.hidden=false;
    errorBox.focus();
  }
  // A successful location.assign can still be cancelled by the browser.
  // Only recover a completed OAuth handoff, never an in-flight post.
  let navigationTimer:number|undefined;
  function cancelRecovery() {
    if (navigationTimer!==undefined) window.clearTimeout(navigationTimer);
    navigationTimer=undefined;
  }
  function recoverNavigation() {
    if (navigationTimer===undefined) return;
    cancelRecovery();
    lock(false);
    notice('If sign-in didn’t finish, try again. Your draft is still here.');
    void account();
  }
  async function signIn(method:'login'|'orcid') {
    if (busy || checking || !preview || locating || !direct() ||
        (method==='login'?login.hidden:!orcid || verify.hidden)) return;
    if (!edit.save()) return error('Copy your proposal before signing in. This tab cannot save your draft.');
    lock(true);
    notice('Opening '+(method==='orcid'?'ORCID':'GitHub')+'…');
    try {
      if (method==='orcid') await connect(api,'orcid','proposal');
      else await connect(api,'login','proposal',false,true);
      if (busy && dialog.open) navigationTimer=window.setTimeout(recoverNavigation,5000);
    } catch (e) {
      lock(false);
      notice();
      error(e instanceof Error?e.message:'Sign-in failed. Your draft is still here.');
    }
  }
  confirmAccount.onclick=()=>{
    if (busy || checking || !preview || confirmAccount.hidden) return;
    consent.checked=false;
    if (orcid) orcid.checked=false;
    reviewedLogin=username();
    render();
    notice('Posting as @'+reviewedLogin+'. Sharing is off. Check your text and choices before posting.');
    get('account').focus();
  };
  get('jump').onclick=()=>{
    const target=get('permission');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
  login.onclick=()=>signIn('login');
  if (orcid) verify.onclick=()=>signIn('orcid');
  checked.onchange=()=>{
    if (busy || !preview || !pending) return;
    errorBox.hidden=true;
    showIdentity();
  };
  function finishAuthorSession() {
    changeIdentity(current);
    window.dispatchEvent(new Event('oi-ocp-author-used'));
    notifyOtherTabs();
  }
  post.onclick=async()=>{
    const expectedLogin=username();
    if (busy || checking || document.hidden || pending || !target || !preview || !expectedLogin || reviewedLogin!==expectedLogin || !authorized() || post.disabled) return;
    const selected=chosenCredit();
    const offered=consent.checked;
    let privateChoice;
    try {privateChoice=selectedCredit('op-recognition',offered,expectedLogin);} catch {return;}
    const text=prepareProposal(preview,offered,selected);
    // Authorise exactly the visible preview, never a stale or edited field.
    if (text!==transfer.value) {
      render();
      return error('The text changed. Check the updated preview before posting.');
    }
    const pinned=target;
    lock(true);
    markPending(true);
    post.textContent='Posting to GitHub…';
    errorBox.hidden=true;
    sharingReset(false);
    notice('Posting to GitHub as @'+expectedLogin+'…');
    try {
      const link=await postAsAuthor(api,{paper:'OCP-BOARD',text,target:pinned,expectedLogin,...privateChoice,...(selected?{orcid:selected}:{})});
      showCredit('op-recognition',false);
      markPending(false);
      finishAuthorSession();
      markLinked(false);
      edit.reset();
      resetPreview();
      edit.form.hidden=true;
      get('done').hidden=false;
      done.href=link;
      get('heading').textContent='Posted publicly on GitHub';
      get('receipt').textContent='Your proposal is public under @'+expectedLogin+'. '+(offered?
        'You offered a copy for review. After the next GitHub check, open My notes with this account to follow the decision.':
        'You chose to keep it on GitHub alone.')+(selected?' A later edit on GitHub removes verified credit on the website.':'');
      lock(false);
      focusHeading();
    } catch (e) {
      const known=e instanceof AuthorPostError;
      if (known && !e.ambiguous) markPending(false);
      finishAuthorSession();
      lock(false);
      notice();
      status.textContent='';
      if (!known || pending) {
        get('warning').focus();
        return;
      }
      if (e.code==='posting_disabled' || e.code==='discussion_closed') {
        directUnavailable=true;
        changeIdentity(current);
        status.textContent='';
      }
      manual.open=true;
      if (offered) sharingReset(true);
      error(e.message);
      if (e.earlierUrl) {
        const earlier=link('Check the earlier post on GitHub ↗',e.earlierUrl,true);
        earlier.id='op-earlier';
        errorBox.append(' ',earlier);
      }
    }
  };
  document.querySelectorAll<HTMLElement>('[data-propose]').forEach(button=>button.addEventListener('click',e=>{
    e.preventDefault();
    open();
  }));
  close.onclick=get('finish').onclick=()=>{if(!busy) dialog.close();};
  dialog.oncancel=e=>{if (busy) e.preventDefault();};
  dialog.onclose=()=>{
    if (dialog.open) return;
    cancelRecovery();
    accountVersion++;
    importVersion++;
    imported=undefined;
    get('import-choice').hidden=true;
    panels.hidden=panels.inert=checking=false;
    resetPreview();
    changeIdentity();
  };
  get('edit').onclick=get('revise').onclick=()=>{if(!busy){resetPreview();focusHeading();}};
  function showPreview() {
    if (busy || !edit.validate()) return void edit.form.reportValidity();
    try {
      const draft=edit.draft();
      prepareProposal(draft,false);
      preview=draft;
      reviewedLogin=username();
    } catch (e) {
      return notice(e instanceof Error?e.message:'Check your text and try again.',true);
    }
    notice();
    edit.form.hidden=true;
    get('preview-panel').hidden=false;
    get('heading').textContent='Preview proposal';
    focusHeading();
    void bridge();
  }
  edit.form.onsubmit=e=>{e.preventDefault();showPreview();};
  get('retry').onclick=()=>{hint.focus();void bridge();};
  function choicesChanged() {
    if (consent.checked) sharingReset(false);
    notice();
    render();
    if (copied && !send.disabled) status.textContent='Your choices changed. Copy the updated proposal before posting.';
  }
  consent.onchange=choicesChanged;
  if (orcid) orcid.onchange=choicesChanged;
  send.onclick=async()=>{
    if (busy || hold() || !preview || !transfer.value || send.disabled) return;
    const ticket=++copyVersion;
    try {
      await navigator.clipboard.writeText(transfer.value);
      if (ticket!==copyVersion) return;
      copied=true;
      status.textContent=target
        ?'Copied. Paste it on GitHub and post it yourself.':'Copied. Nothing has been posted.';
    } catch {
      if (ticket!==copyVersion) return;
      copied=true;
      raw.open=true;
      transfer.focus();
      transfer.select();
      status.textContent='Copy the selected text manually. Nothing has been posted.';
    }
  };
  window.addEventListener('oi-discussion-session',event=>{
    if (busy) return;
    if ((event as CustomEvent).detail?.logout) {
      accountVersion++;
      markPending(false);
      markLinked(false);
      edit.reset();
      resetPreview();
      changeIdentity();
      dialog.close();
    } else if (dialog.open) void account();
  });
  try {
    const channel=new BroadcastChannel(sessionChannel);
    channel.onmessage=()=>{if (!busy && dialog.open) void account();};
  } catch { /* Returning to this tab also refreshes the optional credit. */ }
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden || !dialog.open) return;
    if (navigationTimer!==undefined) recoverNavigation();
    else void account();
  });
  window.addEventListener('pageshow',e=>{
    if (!e.persisted) return;
    cancelRecovery();
    lock(false);
    dialog.close();
    edit.restore();
    restoreGuards();
  });

  function finishImport(replace:boolean) {
    get('import-choice').hidden=true;
    panels.hidden=panels.inert=false;
    if (replace && imported) {
      markLinked(true);
      edit.fill(imported);
      edit.save();
      notice();
    } else notice('Your draft is unchanged.');
    imported=undefined;
    focusHeading();
  }
  get('preserve').onclick=()=>finishImport(false);
  get('replace').onclick=()=>finishImport(true);
  async function importDraft() {
    if (busy || imported) {
      clearProposalFragment();
      return;
    }
    const incoming=takeProposalDraft(api);
    open();
    resetPreview();
    const ticket=++importVersion;
    panels.inert=true;
    notice('Loading the linked draft…');
    try {
      const draft=await incoming;
      if (ticket!==importVersion || !dialog.open) return;
      if (!draft) throw Error('The link is invalid or has expired.');
      prepareProposal(draft,false);
      imported=draft;
      if (!edit.hasWriting()) return finishImport(true);
      notice();
      get('replace-question').textContent='Replace your current draft with “'+draft.title+'” from the link? This will erase your current draft.';
      panels.hidden=true;
      get('import-choice').hidden=false;
      get('preserve').focus();
    } catch (e) {
      if (ticket!==importVersion || !dialog.open) return;
      panels.inert=false;
      notice(e instanceof Error?e.message:'The draft is unavailable. Your writing is unchanged.',true);
    }
  }
  const resume=consumeAuthorReturn('proposal');
  if (location.hash.startsWith('#ocp-draft=')) void importDraft();
  else if (resume!==undefined) {
    open();
    if (edit.hasWriting()) showPreview();
    notice((resume || 'You’re back.')+' Sharing is off. Tick the box again to offer a copy.');
  } else if (location.hash==='#propose') open();
  window.addEventListener('hashchange',()=>{
    if (location.hash.startsWith('#ocp-draft=')) void importDraft();
    else if(location.hash==='#propose') open();
  });
}
