import {node,link} from './choices';
import {request} from '../discussion/account';
export type Decision={tier:string;role:string;check:string;limits:string;outcome:string;reuse:string;candidate?:string;claim?:string;article?:string;
 use?:{version:string;reference:string;change:string}};
interface Entry {
 contribution:string;programme:string;name:string;role:string;article?:string;candidate?:string;claim?:string;badge?:string;source?:string;discussion?:string;ocp?:string;
 checked?:string;result?:string;limits?:string;data?:string;decisionDate:string;adoption?:Decision['use'];person?:string;wording?:string
}
const strength=['Contributor','Signal','Shield','Catalyst'];
export const results:Record<string,string>={lead:'Lead pursued',reproduced:'Reproduced',partial:'Partly reproduced',different:'Different result',insufficient:'Inconclusive',other:'Further review'};
export const data:Record<string,string>={shared:'Uses overlapping data',independent:'Uses independent data',unknown:'Data overlap unknown',na:'No dataset comparison'};
const where=(e:Entry)=>[e.candidate,e.claim&&'ref. '+e.claim,e.article,e.ocp].filter(Boolean).join(' · ');
export function badgeMark(tier:string,size:number){
 const img=node('img');img.alt='';img.width=size;img.height=size;
 if(strength.includes(tier))img.src='/credits/'+tier.toLowerCase()+'-152.webp';
 return img;
}
function topBadge(entries:Entry[]){
 return entries.reduce((a,b)=>strength.indexOf(b.badge??'')>strength.indexOf(a.badge??'')?b:a);
}
function badgeLabel(entries:Entry[],tier:string){
 const count=entries.filter(e=>e.badge===tier).length;
 return tier+(count>1?' × '+count:'');
}
function attribution(e:Entry){
 const article=node('article');
 const source=node('p','','rc-ref');
 if(e.candidate&&e.claim){
   const key=e.claim.replace(/^E/,'').replace('.','-');
   const destination=e.claim.startsWith('E')?'finding-'+key:e.claim.includes('.')?'claim-'+key:'step-'+key;
   source.append(link(where(e),'/t1d-origins#ORIGINS-001-'+destination));
 }else source.textContent=where(e);
 source.append(document.createTextNode(' · '+e.contribution));
 if(e.badge&&strength.includes(e.badge)){
   const tag=node('div','','rc-award');
   tag.append(badgeMark(e.badge,50),node('strong',e.badge),source);
   article.append(tag);
 }else article.append(source);
 article.append(node('p',e.role,'rc-role'));
 if(e.result&&e.data&&e.checked&&e.limits)article.append(node('p',(results[e.result]||'Reviewed')+' · '+data[e.data],'rc-small'),node('p',e.checked),node('p','Limitations — '+e.limits,'rc-small'));
 if(e.adoption)article.append(link(e.adoption.version+' · '+e.adoption.change,e.adoption.reference));
 const links=node('footer');
 if(e.discussion)links.append(link('Discussion',e.discussion));
 if(e.source)links.append(link('GitHub ↗',e.source));
 links.append(node('time',e.decisionDate));article.append(links);
 return article;
}
function profile(entries:Entry[]){
 const box=node('details','','rc-person'),head=node('summary');
 const top=topBadge(entries);
 if(top.badge&&strength.includes(top.badge)){
  head.append(badgeMark(top.badge,64));
 }
 const text=node('span');text.append(node('strong',top.name),node('span',entries.length>1?entries.length+' contributions':top.role,'rc-small'));
 head.append(text,node('span',top.badge?badgeLabel(entries,top.badge):'Research','rc-type'));
 box.append(head,...entries.map(attribution));return box;
}
// Only match a directory group tied to a public GitHub account. Never infer
// identity from a display name, anonymous credit or the text of a proposal.
function besideProposals(entries:Entry[]){
 const origins=entries.filter(e=>e.candidate&&e.badge);
 if(!origins.length)return false;
 const top=topBadge(origins);
 if(!top.person||!top.badge||!strength.includes(top.badge)||!top.name.startsWith('@'))return false;
 const handle=top.name.slice(1).toLowerCase();
 if(!entries.every(e=>e.person===top.person&&e.name.toLowerCase()==='@'+handle))return false;
 const rows=[...document.querySelectorAll<HTMLElement>('#rows > [data-iip-account]')];
 const matches=rows.filter(r=>r.dataset.iipAccount===handle);
 if(matches.length!==1)return false;
 const row=matches[0],parent=row.querySelector('.crow__badge'),body=row.querySelector('.crow__body');
 if(!parent||!body)return false;
 const tile=node('span','','rc-iip-badge'),text=node('span');
 text.append(node('span','T1D Origins'),node('strong',badgeLabel(entries,top.badge)));
 tile.append(badgeMark(top.badge,50),text);
 const group=node('section','','rc rc-iip-work');
 group.append(node('h4','T1D Origins'),...origins.map(attribution));
 tile.dataset.directoryAward=group.dataset.directoryAward='';
 const latest=origins.map(e=>e.decisionDate).sort().at(-1);
 const date=row.querySelector<HTMLElement>('.crow__date');
 if(latest&&date&&latest>(row.dataset.last||'')){
   row.dataset.awardDate=latest;
   date.dataset.original=date.textContent||'';
   date.textContent=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(latest+'T00:00:00Z'));
 }
 parent.removeAttribute('aria-hidden');
 parent.append(tile);body.prepend(group);
 return true;
}
export function setupListing(root:HTMLElement){
 const {credits:scope,url:api='',article,version}=root.dataset;
 const list=root.querySelector<HTMLElement>('[data-list]')!,content=list.querySelector<HTMLElement>('[data-items]')!,query=list.querySelector<HTMLInputElement>('[data-lookup]');
 const directory=scope==='directory';
 let items:Entry[]=[],seq=0,next:number|null=null;
 const updateRows=()=>document.getElementById('rows')?.dispatchEvent(new Event('credit-update'));
 function clearMerged(refresh=true){
   if(!directory)return;
   for(const n of document.querySelectorAll<HTMLElement>('#rows [data-directory-award]')){
     const root=n.parentElement;
     n.remove();
     if(root?.classList.contains('crow__badge')&&!root.childElementCount)root.setAttribute('aria-hidden','true');
   }
   for(const row of document.querySelectorAll<HTMLElement>('#rows > [data-award-date]')){
     delete row.dataset.awardDate;
     const date=row.querySelector<HTMLElement>('.crow__date');
     if(date?.dataset.original!==undefined){date.textContent=date.dataset.original;delete date.dataset.original}
   }
   const title=document.getElementById('iip-heading');
   if(title)title.textContent='Islet-1';
   if(refresh)updateRows();
   list.classList.remove('rc-merged');
 }
 function render(){
   const filter=list.dataset.filter||'all',term=query?.value.toLowerCase().trim();
   const groups=new Map<string,Entry[]>();
   content.replaceChildren();
   if(directory){
    clearMerged(false);
    list.querySelector('[data-label]')!.textContent=filter==='origins'?'T1D Origins':filter==='research'?'Research papers':'Research and T1D Origins';
    if(query)query.parentElement!.hidden=items.length===0;
    items.forEach((e,i)=>{
     if(filter==='origins'&&!e.candidate||filter==='research'&&!e.article)return;
     if(term&&![e.name,e.contribution,e.role,where(e),e.badge,e.adoption?.change].join(' ').toLowerCase().includes(term))return;
     const id=e.person||String(i);
     if(!groups.has(id))groups.set(id,[]);
     groups.get(id)!.push(e);
    });
    let merged=0;
    groups.forEach(entries=>{
      if(filter==='all'&&!term&&besideProposals(entries)){
        merged++;
        const other=entries.filter(e=>!e.candidate);
        if(other.length)content.append(profile(other));
      }else content.append(profile(entries));
    });
    if(merged){
      const title=document.getElementById('iip-heading');
      if(title)title.textContent='Islet-1 and T1D Origins';
      if(!term&&!content.childElementCount&&!next)list.classList.add('rc-merged');
    }
    updateRows();
    if(!groups.size){
     const empty=node('p',term?'No matches in the entries shown.':next?'No matching credits on this page.':'Recognised contributions appear here after review. ','rc-small');
     if(!term&&!next)empty.append(link('How research credit works','#origins-policy'));
     content.append(empty);
    }
   }else if(items.length){
    content.append(node('h3',scope==='edition'?'Contributions and acknowledgements':'Contributions to revisions','h3'));
    const lines=new Set<string>();
    for(const e of items){
      if(scope==='edition'){
        if(e.wording&&!lines.has(e.wording)){content.append(node('p',e.wording));lines.add(e.wording)}
      }else if(e.adoption){
        const p=node('p',e.name+' · '+e.role+' ');p.append(link(e.adoption.version+' · '+e.adoption.change,e.adoption.reference));content.append(p);
      }
    }
   }
   if(next){const more=node('button','Load more','rc-action');more.onclick=()=>void load(next!);content.append(more)}
 }
 async function load(page=1){
   const current=++seq;
   if(page===1){items=[];content.replaceChildren();next=null}
   const args=new URLSearchParams({scope:scope!,page:String(page)});
   if(scope==='history')args.set('candidate','ORIGINS-001');
   if(article&&version){args.set('article',article);args.set('version',version)}
   try{
     const response=await request<{items:Entry[];next:number|null}>(api,'credit-list?'+args);
     if(current!==seq)return;
     items.push(...response.items);next=response.next;render();
   }catch{
     if(current!==seq)return;
     clearMerged();
     items=[];next=null;content.replaceChildren();if(query)query.parentElement!.hidden=true;
     if(directory){const p=node('p','Research credits are temporarily unavailable. ','rc-small'),again=node('button','Retry','rc-action');again.onclick=()=>void load();p.append(again);content.append(p)}
   }
 }
 query?.addEventListener('input',render);
 list.addEventListener('filter',()=>{if(query)query.value='';render()});
 void load();
 const manage=root.querySelector<HTMLDetailsElement>('#manage');
 if(manage){
   const expand=()=>{if(/^#manage(?:-(mine|review)-[a-f0-9-]{36})?$/.test(location.hash)){manage.open=true;manage.scrollIntoView({block:'start'})}};
   window.addEventListener('hashchange',expand);
   void import('./workspace').then(({setupWorkspace})=>{setupWorkspace(manage,api,load);expand()});
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){seq++;items=[];content.replaceChildren();clearMerged()}else void load()});
 window.addEventListener('pageshow',e=>{if(e.persisted)void load()});
 window.setInterval(()=>{if(!document.hidden&&!content.querySelector('details[open]'))void load()},120000);
}
