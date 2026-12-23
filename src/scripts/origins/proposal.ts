import { draftsPrefix, request, sessionChannel } from '../discussion/account';
import { action, content, el, validLink, type User } from '../discussion/display';
import { discussionTarget, prepareComment } from '../discussion/handoff';
import { normalizeLink } from '../discussion/sources';

type Draft = {title:string; summary:string; steps:string; links:string[]; test:string};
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
    '## Falsifiable bench test',d.test.trim(),orcid?'ORCID iD · https://orcid.org/'+orcid:'',
  ].filter(Boolean).join('\n\n');
  return prepareComment({kind:'alternative',title:d.title.trim(),body,links,sources:[]},'',offer);
}

function editor() {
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
  get('clear').onclick=()=>{reset();input('title').focus();};
  function draft() {
    const d=read();
    for (const field of fields) d[field]=d[field].trim();
    return {...d,links:d.links.map(normalizeLink)};
  }
  return {form,validate,draft,reset,restore};
}

export function startProposals(dialog:HTMLDialogElement) {
  const api=dialog.dataset.api!;
  const edit=editor();
  const transfer=get<HTMLTextAreaElement>('transfer');
  const raw=get<HTMLDetailsElement>('raw');
  const github=get<HTMLAnchorElement>('github');
  const send=get<HTMLButtonElement>('send');
  const consent=checkbox('consent');
  const orcid=checkbox('orcid');
  const hint=get('offer');
  const status=get('status');
  let preview:Draft|undefined, target:string|undefined, credit:string|undefined;
  let bridgeVersion=0, accountVersion=0, copyVersion=0;

  function render() {
    if (!preview) return;
    copyVersion++;
    status.textContent='';
    get('error').hidden=true;
    send.disabled=true;
    transfer.value='';
    github.hidden=raw.hidden=true;
    try {
      const offer=!!target && consent.checked;
      const text=prepareProposal(preview,offer,orcid?.checked?credit:undefined);
      const body=text.slice(text.indexOf('\n\n')+2,offer?text.lastIndexOf('\n\n'):undefined);
      get('example').replaceChildren(content({paper:'OCP-BOARD',githubOrigin:true,title:preview.title,body,links:[]},undefined,'h3'));
      transfer.value=text;
      raw.hidden=send.disabled=false;
      github.hidden=!target;
      if (target) hint.textContent=consent.checked
        ?'Keep the final sharing line when you paste. It asks OpenIslet to review a copy.'
        :'Leave this unchecked to post on GitHub alone. OpenIslet will skip the post.';
    } catch (error) {
      hint.textContent=error instanceof Error?error.message:'Check your text and try again.';
    }
    hint.toggleAttribute('data-warning',send.disabled || !target);
  }

  function changeIdentity(next?:string) {
    if (!orcid || credit===next) return;
    const wasIncluded=orcid.checked;
    credit=next;
    orcid.checked=false;
    get('byline').hidden=!credit;
    get('identifier').textContent=credit||'';
    if (wasIncluded && preview) {
      consent.checked=false;
      render();
      status.textContent='Your account changed. Check your credit and copy the updated text before posting.';
    }
  }
  async function account() {
    if (!orcid) return;
    const ticket=++accountVersion;
    let next:string|undefined;
    try {
      const {user}=await request<{user:User|null}>(api,'session');
      if (user?.orcid && orcidPattern.test(user.orcid)) next=user.orcid;
    } catch { /* Author credit on GitHub still works without a linked iD. */ }
    if (ticket===accountVersion && dialog.open) changeIdentity(next);
  }
  async function bridge() {
    const ticket=++bridgeVersion;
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
    target=next;
    if (target) {
      github.href=target;
      consent.disabled=false;
    } else {
      hint.textContent='The GitHub discussion link is unavailable. You can still copy your draft. Retry the link before offering a copy.';
      get('retry').hidden=false;
    }
    render();
  }
  function resetPreview() {
    preview=target=undefined;
    bridgeVersion++;
    copyVersion++;
    status.textContent=hint.textContent=transfer.value='';
    get('error').hidden=true;
    consent.checked=raw.open=false;
    consent.disabled=true;
    if (orcid) orcid.checked=false;
    github.removeAttribute('href');
    github.hidden=get('retry').hidden=true;
    get('discard-choice').hidden=get('preview-panel').hidden=true;
    get('example').replaceChildren();
    edit.form.hidden=false;
    get('heading').textContent='Origins Candidate Proposal (OCP)';
  }
  function focusHeading() {
    dialog.scrollTop=get('scroll').scrollTop=0;
    get('heading').focus({preventScroll:true});
  }
  function open() {
    if (dialog.open) return;
    resetPreview();
    dialog.showModal();
    focusHeading();
    void account();
  }
  document.querySelectorAll<HTMLElement>('[data-propose]').forEach(button=>button.addEventListener('click',e=>{
    e.preventDefault();
    open();
  }));
  get('close').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    accountVersion++;
    resetPreview();
    changeIdentity();
  };
  get('edit').onclick=get('revise').onclick=()=>{resetPreview();focusHeading();};
  edit.form.onsubmit=e=>{
    e.preventDefault();
    if (!edit.validate()) return void edit.form.reportValidity();
    try {
      const draft=edit.draft();
      prepareProposal(draft,false);
      preview=draft;
    } catch (error) {
      const box=get('error');
      box.hidden=false;
      box.textContent=error instanceof Error?error.message:'Check your text and try again.';
      box.focus();
      return;
    }
    edit.form.hidden=true;
    get('preview-panel').hidden=false;
    get('heading').textContent='Preview proposal';
    focusHeading();
    void bridge();
  };
  get('retry').onclick=()=>{hint.focus();void bridge();};
  function choicesChanged() {
    const copied=!!status.textContent;
    render();
    if (copied && !send.disabled) status.textContent='Your choices changed. Copy the updated proposal before posting.';
  }
  consent.onchange=choicesChanged;
  if (orcid) orcid.onchange=()=>{consent.checked=false;choicesChanged();};
  send.onclick=async()=>{
    if (!preview || !transfer.value || send.disabled) return;
    const ticket=++copyVersion;
    try {
      await navigator.clipboard.writeText(transfer.value);
      if (ticket===copyVersion) status.textContent=target
        ?'Copied. Paste it on GitHub and post it yourself.':'Copied. Nothing has been posted.';
    } catch {
      if (ticket!==copyVersion) return;
      raw.open=true;
      transfer.focus();
      transfer.select();
      status.textContent='Copy the selected text manually. Nothing has been posted.';
    }
  };
  window.addEventListener('oi-discussion-session',event=>{
    if ((event as CustomEvent).detail?.logout) {
      accountVersion++;
      edit.reset();
      resetPreview();
      changeIdentity();
      dialog.close();
    } else if (dialog.open) void account();
  });
  try {
    const channel=new BroadcastChannel(sessionChannel);
    channel.onmessage=()=>{changeIdentity(); if (dialog.open) void account();};
  } catch { /* Returning to this tab also refreshes the optional credit. */ }
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && dialog.open) void account();
  });
  window.addEventListener('pageshow',e=>{
    if (!e.persisted) return;
    dialog.close();
    edit.restore();
  });
  if (location.hash==='#propose') open();
  window.addEventListener('hashchange',()=>{if(location.hash==='#propose') open();});
}
