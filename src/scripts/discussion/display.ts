import {originsTarget} from '../../data/origins-reference.ts';
// One safe renderer for previews, public notes and the private queue. Author text
// always becomes text nodes. Never trust HTML, user-supplied link targets or image tags.
export const kinds = {
  context: 'Related research',
  finding: 'New finding',
  verification: 'Replication check',
  alternative: 'Alternative explanation',
  question: 'Research question',
  issue: 'Issue found',
  correction: 'Correction',
  general: 'General comment',
} as const;
export const sourceTypes = { paper:'Paper', note:'Research note', data:'Data', code:'Code', other:'Other' } as const;
export type Source = {type: keyof typeof sourceTypes; label: string};
export type Kind = keyof typeof kinds;
export type View = 'public'|'mine'|'review';
export interface User {login:string; canPost?:boolean; orcid?:string; moderator:boolean; remembered:boolean; unreviewable?:boolean; ownerReview?:boolean; waitingNotes?:number; waitingProposals?:number}
export interface Entry {
  id: string; paper: string; kind: Kind; title: string; body: string; links: string[];
  placement?:'both'|'origins';
  section?:string; locator?:string; sources?:Source[]; parent?: string; login: string; orcid?: string; moderator: boolean; verified: boolean;
  created?: string; published?: string; expiresAt?: string; ownerReviewed?:boolean; replies?: Entry[]; approved?: {title:string; body:string};
  isAuthor?: boolean; ownThread?: boolean; responseCount?:number; sourceCount?:number; wordCount?:number; lastResponseAt?:string;
  status?: 'pending'|'declined'|'withdrawn'|'published'; reason?: string;
  withdrawn?: boolean; openerWithdrawn?: boolean;
  githubUrl?:string; githubOrigin?:boolean; githubEdit?:boolean; githubReturned?:boolean; revision?:string; mirrorable?:boolean;
}
export interface Article {id:string; title:string; href:string}
export const onOrigins=()=>document.getElementById('reader-discussion')?.dataset.surface==='ORIGINS-001';

export const bodyLimit=20_000;
export const words=(value:string)=>value.match(/\S+/gu)?.length ?? 0;

// Asterisks are common in notation: HLA-A*02:01, 3*4, p<0.05*. They format text
// only around whole words, the way Markdown treats underscores. The reader, the
// preview and the thread list share this one parser so they cannot disagree.
const charBefore=(s:string,i:number)=>Array.from(s.slice(Math.max(0,i-2),i)).pop() ?? '';
const charAfter=(s:string,i:number)=>i<s.length ? String.fromCodePoint(s.codePointAt(i)!) : '';
const starsAt=(s:string,i:number)=>/^\*+/.exec(s.slice(i,i+3))?.[0].length ?? 0;
const inWord=(c:string)=>/[\p{L}\p{M}\p{N}]/u.test(c);
function closingStars(s:string, start:number, size:number) {
  const before=charBefore(s,start), after=charAfter(s,start+size);
  if (size>2 || inWord(before) || /[)\]}]/.test(before) || !after || /[\s)\]},.;:!?]/.test(after)) return -1;
  for (let i=s.indexOf('*',start+size); i>0; ) {
    const n=starsAt(s,i), last=charBefore(s,i), next=charAfter(s,i+n);
    if (inWord(last) && inWord(next)) { i=s.indexOf('*',i+n); continue; }
    return n===size && !/[\s([{]/.test(last) && !inWord(next) && !/[([{]/.test(next) ? i : -1;
  }
  return -1;
}
export function formatted(value:string) {
  const pieces:{mark:''|'*'|'**'|'`'; text:string}[]=[];
  let plain=0, i=0;
  while (i<value.length) {
    const char=value[i];
    if (char!=='*' && char!=='`') { i++; continue; }
    const size=char==='*' ? starsAt(value,i) : 1;
    const end=char==='*' ? closingStars(value,i,size) : value.indexOf('`',i+1);
    if (end<=i+size) { i+=size; continue; }
    if (plain<i) pieces.push({mark:'',text:value.slice(plain,i)});
    pieces.push({mark:char==='`' ? '`' : size===2 ? '**' : '*',text:value.slice(i+size,end)});
    i=plain=end+size;
  }
  if (plain<value.length) pieces.push({mark:'',text:value.slice(plain)});
  return pieces;
}

export function excerpt(value:string) {
  // A discussion list should open on the author's prose, not on the outline.
  const lines=value.split('\n').filter(s=>s.trim());
  const prose=lines.filter(s=>!/^##\s/.test(s));
  const plain=(prose.length ? prose : lines).map(s=>formatted(s).map(piece=>piece.text).join(''));
  const clean=plain.join(' ').trim().replace(/^##\s+/, '').replace(/\s+/g,' ');
  const points=Array.from(clean);
  if (points.length<=190) return clean;
  const start=points.slice(0,189).join('');
  // Prefer a complete opening sentence when it takes most of the space.
  const sentence=Math.max(...['. ','? ','! '].map(mark=>start.lastIndexOf(mark)));
  if (sentence>=100) return start.slice(0,sentence+1);
  const space=start.lastIndexOf(' ');
  return (space>=145 ? start.slice(0,space) : start)+'…';
}

export function el<K extends keyof HTMLElementTagNameMap>(tag:K, cls='', text='') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
export function action(title:string, click:()=>void, cls='rd-text') {
  const button = el('button', cls, title);
  button.type = 'button';
  button.addEventListener('click', click);
  return button;
}
export function link(title:string, href:string, external=false) {
  const a = el('a', '', title);
  a.href = href;
  if (external) { a.target='_blank'; a.rel='noopener noreferrer nofollow'; a.referrerPolicy='no-referrer'; }
  return a;
}
export function validLink(value:string) {
  if (value.length>500 || !/^https:\/\/[^/?#]+/i.test(value) || /[\s\\\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value)) return false;
  if (value.slice(8).split(/[/?#]/,1)[0].includes('@')) return false;
  try {
    const u = new URL(value);
    return u.protocol==='https:' && !!u.hostname && !u.username && !u.password;
  } catch { return false; }
}

// Only the connector's canonical public discussion and comment permalinks
// qualify for a GitHub label. Never use an author-supplied source for it.
export function githubLink(value:unknown, comment=false):value is string {
  if (typeof value!=='string' || !validLink(value)) return false;
  const url=new URL(value);
  return url.origin==='https://github.com' && value===url.origin+url.pathname+url.hash &&
    /^\/[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+\/discussions\/[1-9]\d*$/.test(url.pathname) &&
    (comment ? /^#discussioncomment-[1-9]\d*$/.test(url.hash) : !url.hash);
}


// A citation refers to a numbered supporting link on this note. A pasted
// website URL must also occur in that list. Native GitHub comments have no
// list, so show the canonical address itself, never an author-chosen alias.
function inlineRenderer(sources:(URL|undefined)[], github:boolean) {
  const tags={'*':'em','**':'strong'} as const;
  const allowed=new Set(sources.map(s=>s?.href));
  function textWithLinks(node:HTMLElement,text:string) {
    let cursor=0;
    for (const match of text.matchAll(/\[([1-8])\](?![\[(])|https:\/\/[^\s<>"`]+/gi)) {
      const marker=match[1];
      const start=match.index;
      let url:URL|undefined, shown=match[0];
      if (marker) {
        url=sources[Number(marker)-1];
      } else {
        if (shown.length>502 || start && !/[\s(<]/.test(text[start-1])) continue;
        // Keep sentence punctuation outside the address and parentheses in DOI paths.
        shown=shown.replace(/[.,;!]+$/,'');
        if (shown.endsWith(')') && shown.split(')').length>shown.split('(').length) shown=shown.slice(0,-1);
        if (!validLink(shown)) continue;
        url=new URL(shown);
        if (!github && !allowed.has(url.href)) continue;
      }
      if (!url) continue;
      if (cursor<start) node.append(text.slice(cursor,start));
      const a=link(marker?shown:url.href,url.href,true);
      a.className=marker?'rd-citation':'rd-address';
      a.title=url.href;
      if (marker) a.setAttribute('aria-label',shown+' Source on '+url.host+' (opens in a new tab)');
      node.append(a);
      cursor=start+shown.length;
    }
    if (cursor<text.length) node.append(text.slice(cursor));
  }
  return (node:HTMLElement,value:string)=>{
    for (const {mark,text} of formatted(value)) {
      if (mark==='`') { node.append(el('code','',text)); continue; }
      const target=mark?el(tags[mark]):node;
      textWithLinks(target,text);
      if (mark) node.append(target);
    }
  };
}

export function content(entry: Pick<Entry, 'githubOrigin'|'paper'|'title'|'body'|'links'|'sources'|'section'|'locator'>, path?:string, level:'h3'|'h4'='h4') {
  const out = el('div','rd-body');
  if (entry.title) out.append(el(level,'',entry.title));
  if (entry.section || entry.locator) {
    const context=el('div','rd-reference');
    if (entry.section) {
      // The preview has no caller-supplied path. Sections always belong to
      // the linked paper, even when the note itself appears only on Origins.
      const root=document.getElementById('reader-discussion');
      if (!path && root?.dataset.articles) {
        const articles:Article[]=JSON.parse(root.dataset.articles);
        path=articles.find(a=>a.id===entry.paper)?.href;
      }
      const headings=root?.dataset.paper===entry.paper ? document.querySelectorAll<HTMLOptionElement>('#rd-section option') : [];
      const heading=Array.from(headings).find(option=>option.value===entry.section)?.text.replace(/^↳ /,'');
      const label=(onOrigins()?entry.paper+' · ':'')+(heading || entry.section.replaceAll('-',' '));
      context.append(path ? link(label,path+'#'+encodeURIComponent(entry.section)) : el('span','',label));
    }
    if (entry.locator) {
      const target=entry.paper==='OI-RES-003' && originsTarget(entry.locator);
      if (target) context.append(link(entry.locator, '/t1d-origins#'+target));
      else context.append(el('span','',entry.locator));
    }
    out.append(context);
  }
  const sources=entry.links.map(raw=>validLink(raw)?new URL(raw):undefined);
  const inline=inlineRenderer(sources,entry.githubOrigin===true);
  let list:HTMLUListElement|HTMLOListElement|undefined;
  let prose:HTMLParagraphElement|HTMLQuoteElement|undefined;
  let code:string[]|undefined;
  function codeBlock(lines:string[]) {
    const pre=el('pre');
    pre.append(el('code','',lines.join('\n')));
    out.append(pre);
  }
  for (const line of entry.body.split('\n')) {
    if (code) {
      if (/^```\s*$/.test(line)) { codeBlock(code.slice(1)); code=undefined; }
      else code.push(line);
      continue;
    }
    if (!line.trim()) { prose=list=undefined; continue; }
    if (/^```[\w.+-]*\s*$/.test(line)) {
      prose=list=undefined;
      code=[line];
      continue;
    }
    if (/^##\s+\S/.test(line)) {
      const heading=el(level==='h3'?'h4':'h5','rd-subheading');
      inline(heading,line.slice(3).trim());
      out.append(heading);
      prose=list=undefined;
      continue;
    }
    const bullet=/^(?:-|([1-9]\d{0,2})\.)\s+/.exec(line);
    if (bullet) {
      const tag=bullet[1]?'ol':'ul';
      if (list?.localName!==tag) { list=el(tag); out.append(list); }
      const item=el('li');
      if (bullet[1]) item.value=Number(bullet[1]);
      inline(item,line.slice(bullet[0].length));
      list.append(item);
      prose=undefined;
      continue;
    }
    list=undefined;
    // Leave numerical comparisons alone, even at the start of a line.
    const quote=/^>\s+/.test(line) && !/^>\s+[+\-−.]?\d/.test(line);
    const tag=quote?'blockquote':'p';
    if (prose?.localName!==tag) { prose=el(tag); out.append(prose); }
    else prose.append(el('br'));
    inline(prose,quote?line.slice(2):line);
  }
  // Don't silently drop unfinished fences or parse their contents as links.
  if (code) codeBlock(code);
  if (sources.some(Boolean)) {
    const links=el('ul','rd-sources');
    for (const [i,url] of sources.entries()) {
      if (!url) continue;
      const item=el('li');
      const detail=entry.sources?.[i];
      const source=link(detail?.label || url.host + (url.pathname==='/'?'':url.pathname) + url.search + url.hash, url.href,true);
      item.append(el('span','rd-source-number','['+(i+1)+']'));
      if (detail) item.append(el('span','rd-source-type',sourceTypes[detail.type]));
      source.append(el('span','', ' ↗'));
      source.title=url.href;
      item.append(source);
      if (detail?.label) item.append(el('span','rd-fine',url.host));
      links.append(item);
    }
    out.append(el('p','rd-source-title','Supporting links'),links);
  }
  return out;
}

// Compare whole paragraphs, so a reviewer sees what moved without rereading a long note.
export type Change = {type:'same'|'removed'|'added'; text:string};
export function changes(before:string, after:string):Change[] {
  const split=(s:string)=>s.split(/\n{2,}/).filter(Boolean);
  const a=split(before), b=split(after);
  const out:Change[]=[], tail:Change[]=[];
  while (a.length && b.length && a[0]===b[0]) { out.push({type:'same',text:a.shift()!}); b.shift(); }
  while (a.length && b.length && a.at(-1)===b.at(-1)) { tail.unshift({type:'same',text:a.pop()!}); b.pop(); }
  const w=b.length+1;
  // A rewritten note is easier to read whole, and this keeps the comparison quick.
  const table=a.length*b.length<=250_000 ? new Uint16Array((a.length+1)*w) : undefined;
  if (table) for (let i=a.length-1;i>=0;i--) for (let j=b.length-1;j>=0;j--)
    table[i*w+j]=a[i]===b[j] ? table[(i+1)*w+j+1]+1 : Math.max(table[(i+1)*w+j],table[i*w+j+1]);
  let i=0, j=0;
  while (i<a.length || j<b.length) {
    if (table && i<a.length && j<b.length && a[i]===b[j]) { out.push({type:'same',text:a[i++]}); j++; }
    else if (i<a.length && (!table || j===b.length || table[(i+1)*w+j]>=table[i*w+j+1])) out.push({type:'removed',text:a[i++]});
    else out.push({type:'added',text:b[j++]});
  }
  return [...out,...tail];
}

export function credit(login:string, moderator:boolean, orcid?:string, date?:string) {
  const row = el('div','rd-byline');
  if (login) {
    // Local initials avoid making third-party image requests for readers.
    const parts=login.split('-').filter(Boolean);
    const initials=(parts[0]?.[0] || '')+(parts.at(1)?.[0] || '');
    const tint=Array.from(login).reduce((n,ch)=>(n*31+ch.charCodeAt(0))%5,0);
    const avatar=el('span','rd-avatar rd-tint-'+tint,initials.toUpperCase());
    avatar.setAttribute('aria-hidden','true');
    const name=el('strong','','@'+login);
    name.title='GitHub name at submission';
    row.append(avatar,name);
    if (moderator) row.append(el('span','rd-team','OpenIslet moderator'));
    if (orcid) {
      const id=link('Verified ORCID iD','https://orcid.org/'+encodeURIComponent(orcid),true);
      id.title=orcid;
      id.setAttribute('aria-label','Verified ORCID iD '+orcid);
      id.className='rd-identifier';
      row.append(id);
    }
  } else row.append(el('span','rd-fine','Your GitHub name will appear here'));
  if (date) {
    const time=el('time','',new Date(date).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}));
    time.dateTime=date;
    row.append(time);
  }
  return row;
}
