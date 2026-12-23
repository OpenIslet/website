import {originsTarget} from '../../data/origins-reference.ts';
import { bodyLimit, words, type Entry, type Kind, type User, content, kinds, el, link, action, githubLink } from './display';
import { draftsPrefix } from './account';
import { prepareComment } from './handoff';
import { sourceEditor, normalizeLink, type Reference } from './sources';

const prompts: Record<Kind,string> = {
  question:'Explain what prompted your question, what you’ve checked and what a useful answer would clarify.',
  context:'Start with the connection to this paper. Explain the evidence and how it changes your reading of the result.',
  finding:'What did you observe, how did you check it, and what remains uncertain?',
  verification:'Which result did you check? Describe the data, your method and what matched or differed.',
  alternative:'What else could explain the result? What evidence could tell the explanations apart?',
  issue:'Where did you spot the problem? Describe what looks wrong, such as a broken link, a missing citation or a claim that goes beyond the evidence. You don’t need to propose a fix.',
  general:'Share a comment about the research or offer a way to help. Leave out personal details.',
  correction:'Which detail needs a change? Give the proposed wording or value and your evidence.',
};
const outlines:Record<Kind,string[]>={
  question:['My question','What prompted it','What would help answer it'],
  finding:['What I found','How I checked it','What remains uncertain'],
  verification:['Result I checked','Data and method','What matched or differed','Limitations'],
  alternative:['Another explanation','Why it fits','How to tell the difference'],
  issue:['Where I spotted the issue','What seems wrong'],
  general:['My comment','Why it matters'],
  correction:['Current wording or value','Suggested change','Evidence'],
  context:['Connection to this paper','Evidence','What this adds'],
};
const suggestion='ORIGINS-001 · Suggested change';
const changeOutline=['Which step or steps','What I would add, remove, merge, move or revise','Why this helps','Supporting sources'];
const responseOutline=['Point I’m addressing','What I found','How this affects the interpretation'];
const outline=(labels:string[])=>labels.map(s=>'## '+s+'\n').join('\n\n');
interface Draft {
  paper:string; kind:Kind; key:string; title:string; body:string; refs:Reference[];
  section:string; locator:string; parent?:string; parentTitle?:string; replyURL?:string; shared?:boolean; suggestedLocator?:string;
}
// A preselected section or response target alone is not an author's draft.
function hasWriting(draft?:Draft|null) {
  return !!draft && ([draft.title,draft.body,draft.locator===draft.suggestedLocator?undefined:draft.locator].some(t=>t?.trim()) ||
    draft.refs.some(ref=>ref.url?.trim() || ref.label?.trim()));
}
const get = <T extends HTMLElement=HTMLElement>(id:string) => document.getElementById('rd-'+id) as T;
// Keep both editors on the same byline placement and total-length checks.
export const authorText=prepareComment;

export function composer(paper:string, surface?:string) {
  const form=get<HTMLFormElement>('form');
  const storageKey=draftsPrefix+(surface||paper);
  const share=get<HTMLInputElement>('crosspost');
  const origins=surface==='ORIGINS-001';
  // The Origins opt-in command always names the linked paper as well.
  // Responses follow the opener, including when the draft is resumed.
  const shared=()=>parent?parentShared:origins || share?.checked===true;
  const title=get<HTMLInputElement>('subject'), body=get<HTMLTextAreaElement>('body');
  const kind=get<HTMLSelectElement>('kind'), section=get<HTMLSelectElement>('section'), locator=get<HTMLInputElement>('locator');
  const consent=get<HTMLInputElement>('consent');
  let parent:string|undefined, parentTitle:string|undefined, key='', cached:Draft|null|undefined;
  let replyURL:string|undefined, parentShared=false;
  const suggesting=()=>origins && !parent && kind.value==='correction';
  let suggestedLocator:string|undefined;
  let memoryOnly=false;
  const sources = sourceEditor(get('sources'),get<HTMLButtonElement>('new-source'),change);
  // Keep the real field and its counters inside the form in both modes.
  const expand=get<HTMLButtonElement>('expand');
  expand.setAttribute('aria-haspopup','dialog');
  expand.onclick=()=>{
    const progress=expand.closest<HTMLElement>('.rd-progress')!;
    const label=get('body-label'), tools=label.parentElement!;
    const dialog=el('dialog'), bar=el('div','rd-between');
    dialog.id='rd-focus';
    dialog.setAttribute('aria-label','Expanded editor');
    const pageY=window.scrollY, top=body.scrollTop, start=body.selectionStart, end=body.selectionEnd;
    const initial=top / Math.max(1,body.scrollHeight-body.clientHeight);
    let edited=false;
    dialog.oninput=()=>{edited=true;};
    // On phones the keyboard can cover much of the layout viewport.
    const viewport=window.visualViewport;
    function resize() {
      if (!viewport || viewport.scale!==1) return;
      dialog.style.setProperty('--rd-visible',viewport.height+'px');
      dialog.style.setProperty('--rd-offset',viewport.offsetTop+'px');
    }
    function exit() { dialog.close(); }
    dialog.onclose=()=>{
      viewport?.removeEventListener('resize',resize);
      viewport?.removeEventListener('scroll',resize);
      window.removeEventListener('hashchange',exit);
      tools.prepend(label);
      dialog.replaceWith(get('private'),body,progress);
      if (!body.clientWidth) return; // The reader navigated away.
      sizeBody();
      // Let the browser reveal the current caret inside a long, reflowed field.
      body.focus();
      if (!edited && start===body.selectionStart && end===body.selectionEnd) body.scrollTop=top;
      window.scrollTo({top:pageY,behavior:'instant'});
    };
    body.before(dialog);
    bar.append(label,action(parent?'Back to response':'Back to note',()=>dialog.close()));
    dialog.append(bar,get('private'),body,progress);
    viewport?.addEventListener('resize',resize);
    viewport?.addEventListener('scroll',resize);
    window.addEventListener('hashchange',exit);
    resize();
    body.autofocus=true;
    dialog.showModal();
    body.autofocus=false;
    body.scrollTop=initial*(body.scrollHeight-body.clientHeight);
  };
  get('outline').onclick=()=>{
    const labels=parent?responseOutline:suggesting()?changeOutline:origins && kind.value==='context'
      ? ['Which step I’m addressing','Evidence','What this changes']
      : outlines[kind.value as Kind];
    if (body.value.trim()) return;
    body.value=outline(labels);
    const first=body.value.indexOf('\n')+1;
    body.focus();
    body.setSelectionRange(first,first);
    change();
  };
  function read():Draft {
    return {paper,key,title:title.value,body:body.value,kind:kind.value as Kind,refs:sources.refs(),
      section:section.value,locator:locator.value,parent,parentTitle,replyURL,shared:shared(),suggestedLocator};
  }
  function warnBeforeLeaving(event:BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue=true;
  }
  function protectUnsaved(value:boolean) {
    memoryOnly=value;
    if (value) window.addEventListener('beforeunload',warnBeforeLeaving);
    else window.removeEventListener('beforeunload',warnBeforeLeaving);
  }
  function save() {
    const draft=read();
    if (!hasWriting(draft)) {
      cached=null;
      protectUnsaved(false);
      try { sessionStorage.removeItem(storageKey); } catch {}
      get('saved').textContent='';
      return true;
    }
    cached=draft;
    try {
      sessionStorage.setItem(storageKey,JSON.stringify(cached));
      protectUnsaved(false);
      get('saved').textContent='Saved in this tab until you close it';
      return true;
    } catch {
      protectUnsaved(true);
      get('saved').textContent='Draft storage is blocked. Copy your text before leaving this page.';
      return false;
    }
  }
  function sizeBody() {
    if (!CSS.supports('field-sizing:content') && !body.closest('dialog') && body.clientWidth) {
      body.style.height='auto';
      body.style.height=Math.min(body.scrollHeight+2,32*parseFloat(getComputedStyle(body).fontSize))+'px';
    }
  }
  function updateStepContext() {
    if (!origins || parent) return;
    const ref=locator.value.trim();
    // A saved draft can predate an editorial rename. Preserve the original
    // quotation while linking it by the same stable step ID as a published note.
    const target=originsTarget(ref);
    const match=target && document.getElementById(target);
    for (const id of ['context','preview-context']) {
      const box=get(id);
      if (match) {
        const a=link(ref,'#'+target);
        a.title='Return to this evidence';
        box.replaceChildren('Discussing ',a);
      } else if (suggesting()) {
        box.replaceChildren('Approved suggestions appear on both pages. We credit adopted changes in ',link('Revision history','#history'),'.');
      } else box.textContent=surface+' · Your opening note sets the topic for the whole thread.';
    }
  }
  function guidance() {
    updateStepContext();
    get('outline').hidden=!!body.value.trim();
    sizeBody();
    const [heading,button,label]=parent?['Write a response','Preview response','Your response']
      :kind.value==='issue'?['Report an issue','Preview issue','Your issue report']
      :suggesting()?['Suggest a change','Preview suggestion','Your suggested change']
      :['Start a thread','Preview note','Your note'];
    get('writing').textContent=heading;
    get('preview').textContent=button;
    get('body-label').textContent=label;
    get('locate').textContent=section.value || locator.value ? (origins?'Reference · ':'In this paper · ')+(section.value?section.selectedOptions[0].text.replace(/^↳ /,''):locator.value) : origins?'Point to a step, figure or quote':'Point to a section, figure or quote';
    get('tip').textContent=parent?'Address the opening note. Explain what your evidence adds or challenges so the response makes sense on its own.'
      :suggesting()?'Which step would you change and why? Add sources below.'
      :origins && kind.value==='context'?(originsTarget(locator.value.trim())?'Explain how your source supports or challenges this point and what could change your view.':'Which point are you responding to? Explain what your sources add and what could change your view.'):prompts[kind.value as Kind];
    const n=words(body.value);
    const over=body.value.length>bodyLimit;
    const count=get('count');
    count.classList.toggle('rd-over',over);
    count.textContent=n.toLocaleString('en')+(n===1?' word':' words')+' · '+body.value.length.toLocaleString('en')+' / '+bodyLimit.toLocaleString('en')+' characters';
    if (over) body.setCustomValidity('Shorten the text to 20,000 characters. Your pasted text is still here.');
  }
  function change() {
    key=crypto.randomUUID();
    title.setCustomValidity(''); body.setCustomValidity('');
    guidance(); save();
  }
  form.addEventListener('input',event=>{
    // A reader can start with “Suggest a change” and then choose another type.
    // Never describe their issue as a suggestion or overwrite a custom locator.
    if (event.target===kind && origins && !parent && locator.value===suggestedLocator &&
        (suggestedLocator===suggestion || suggestedLocator===surface)) {
      locator.value=suggestedLocator=suggesting()?suggestion:'ORIGINS-001';
    }
    change();
  });
  function restore() {
    if (cached!==undefined) return cached ?? undefined;
    try {
      const data=JSON.parse(sessionStorage.getItem(storageKey)||'null');
      if (data?.paper===paper && Object.hasOwn(kinds,data.kind) && Array.isArray(data.refs) && hasWriting(data)) return data as Draft;
    } catch { /* Text input still works without storage. */ }
    return undefined;
  }
  function open(saved?:Draft, thread?:Entry, focus?:string, preset?:'issue') {
    form.reset();
    key=saved?.key||crypto.randomUUID();
    parent=saved?.parent||thread?.id;
    parentShared=parent ? (thread ? thread.placement==='both' : saved?.shared===true) : false;
    if (share) {
      get('placement').hidden=origins || !!parent;
      share.checked=!parent && (origins || saved?.shared===true);
    }
    const target=thread?thread.githubUrl:saved?.replyURL;
    replyURL=parent && githubLink(target,true)?target:undefined;
    parentTitle=saved?.parentTitle||thread?.title||thread?.body.slice(0,100);
    get('context').textContent=parent?'Responding to “'+parentTitle+'”':(surface||paper)+' · Your opening note sets the topic for the whole thread.';
    get('preview-context').textContent=get('context').textContent;
    if (parent) {
      const original=link('Open thread in a new tab ↗','#note-'+parent);
      original.target='_blank';
      original.rel='noopener noreferrer nofollow';
      get('context').append(' ',original);
    }
    title.value=saved?.title||'';
    body.value=saved?.body||'';
    kind.value=saved?.kind||thread?.kind||preset||(origins && focus===suggestion?'correction':'context');
    section.value=saved?.section||(!origins?focus:'')||thread?.section||'';
    if (section.selectedIndex===-1) section.value='';
    suggestedLocator=saved?saved.suggestedLocator:origins?focus:undefined;
    locator.value=saved?.locator??suggestedLocator??'';
    get('kind-field').hidden=!!parent;
    get<HTMLDetailsElement>('location').open=!parent && (!!section.value || !!locator.value && locator.value!==suggestion && !(origins && originsTarget(locator.value)));
    get<HTMLDetailsElement>('format').open=false;
    sources.restore(saved?.refs||[]);
    consent.checked=false;
    title.setCustomValidity(''); body.setCustomValidity('');
    guidance(); save();
  }
  function validate() {
    if (!title.value.trim()) title.setCustomValidity('Give your contribution a short title.');
    if (!body.value.trim()) body.setCustomValidity(parent?'Write a response first.':'Write a note first.');
    if (body.value.trim() && !body.value.split('\n').some(line=>line.trim() && !/^##\s/.test(line))) body.setCustomValidity('Write under the headings or replace them with your own text.');
    if (body.value.length>bodyLimit) guidance();
    return form.reportValidity() && sources.validate();
  }
  function note() {
    const d=read(), refs=d.refs.filter(r=>r.url.trim());
    return {
      paper,kind:d.kind,title:d.title.trim(),body:d.body.trim(),key,
      ...(parent?{parent}:shared()?{placement:'both' as const}:{}),...(d.section?{section:d.section}:{}),...(d.locator.trim()?{locator:d.locator.trim()}:{}),
      links:refs.map(r=>normalizeLink(r.url)),sources:refs.map(r=>({type:r.type,label:r.label.trim()})),
    };
  }
  const sectionTitle=()=>section.value?section.selectedOptions[0].text.replace(/^↳ /,''):'';
  function preview(_user:User|null=null, orcid?:string, offer=false, ai=false) {
    const n=note();
    const box=get('example'),footer=get('added');
    footer.replaceChildren();
    // The final sharing command is part of the public text. Keep it
    // visible, separately labelled, alongside optional author credit.
    let text:string;
    try { text=authorText(n,sectionTitle(),offer,ai,orcid).replace(/\r\n?/g,'\n'); }
    catch {
      // The transfer panel explains the validation error. Never leave the
      // previous version showing while the new draft cannot be prepared.
      box.replaceChildren();
      return;
    }
    const paragraphs=text.slice(text.indexOf('\n')+1).split('\n\n');
    const additions:string[]=[];
    if (offer) additions.unshift(paragraphs.pop()!);
    if (orcid) additions.unshift(paragraphs.pop()!);
    const imported={paper:n.paper,title:n.title,body:paragraphs.join('\n\n').trim(),links:[],githubOrigin:true};
    box.replaceChildren(el('h4','h4','Your GitHub post'),content(imported));
    if (offer || orcid) {
      footer.append(el('strong','','Added to your post'));
      for (const line of additions) footer.append(el('code','',line));
    }
  }
  function reset() {
    form.reset();
    sources.restore([]);
    consent.checked=false;
    parent=parentTitle=undefined;
    replyURL=undefined;
    parentShared=false;
    suggestedLocator=undefined;
    for (const id of ['saved','example','added','context','preview-context','locate']) get(id)?.replaceChildren();
    cached=null;
    protectUnsaved(false);
    try { sessionStorage.removeItem(storageKey); } catch {}
  }
  // Drafts for every paper opened in this tab, including the one in the editor.
  const storedKeys=()=>Object.keys(sessionStorage).filter(k=>k.startsWith(draftsPrefix));
  function unsent() {
    if (hasWriting(restore())) return true;
    try {
      return storedKeys().some(k=>k===draftsPrefix+'origins'||k===draftsPrefix+'public-ocp'||hasWriting(JSON.parse(sessionStorage.getItem(k)||'null')));
    } catch { return true; } // If we can't inspect every draft, ask before clearing.
  }
  function forgetAll() {
    reset();
    try { for (const k of storedKeys()) sessionStorage.removeItem(k); } catch {}
  }
  return {form,save,open,validate,restore,reset,preview,note,unsent,forgetAll,consent,
    get destination() { return paper==='OCP-BOARD'?'the proposal board':shared()?'OI-RES-003 and ORIGINS-001':surface||paper; },
    get replyURL() { return replyURL; },
    get replyTitle() { return parentTitle; },
    get sectionTitle() { return sectionTitle(); },
    get memoryOnly() { return memoryOnly; }};
}
