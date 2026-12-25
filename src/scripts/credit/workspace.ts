import {node,link,choices,off,standard,type Choice} from './choices';
import {request,sessionChannel} from '../discussion/account';
import {results,data,badgeMark,type Decision} from './listing';

type Edition={paper:string;version:string;format:string};
type Proof={id:string;title:string;edition:Edition;wording:string;status:string;reason?:string};
type RecordView={ref:string;generation:number;part:string;directoryDefault?:boolean;choice?:Choice;decision?:Decision;pending?:Decision;proofs?:Proof[];message?:string;
 reason?:string;revisit?:string;related?:string;dispute?:string;active:boolean;canInvite:boolean;canFollow:boolean;mayConfirm:boolean;proofName?:string;
 awards:{kind:string;at:number;tier?:string}[]};
type Item={note:string;revision:string;status:string;title:string;login:string;source:string;url:string;mine:boolean;canReview:boolean;records:RecordView[];
 article:string;ocp?:string;reply:boolean};
type Inbox={items:Item[];next:number|null;moderator:boolean;login:string};
type Input=HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement;
function text(title:string,n:number,value='',required=true,type='text'){
 const field=n>180?node('textarea'):node('input');
 if(field instanceof HTMLInputElement)field.type=type;
 field.autocomplete='off';field.value=value;field.required=required;field.maxLength=n;
 field.setAttribute('aria-label',title);return field;
}
function options(title:string,items:Record<string,string>,value?:string){
 const el=node('select');el.setAttribute('aria-label',title);
 for(const [key,txt] of Object.entries(items)){const option=node('option',txt);option.value=key;el.append(option)}
 if(value)el.value=value;
 return el;
}
function button(label:string,click:()=>void,primary=false){
 const b=node('button',label,primary?'rc-action rc-main':'rc-action');b.type='button';b.onclick=click;return b;
}
function fold(label:string,cls='rc-fold'){
 const more=node('details','',cls);more.append(node('summary',label));return more;
}
function fieldset(...fields:Input[]){
 const group=node('div','','rc-fields');
 for(const el of fields){
   const label=node('label',el.getAttribute('aria-label')!);
   label.append(el);group.append(label);
 }
 return group;
}
function valid(container:HTMLElement){
 return [...container.querySelectorAll<Input>('input:not([disabled]),textarea,select')].every(i=>i.reportValidity());
}
const tierName:Record<string,string>={Contributor:'Contributor · lead pursued',Signal:'Signal · useful check',Shield:'Shield · published correction',Catalyst:'Catalyst · change in direction',Research:'Research only · paper credit'};
function decisionCard(d:Decision,pending=false){
 const card=node('section','','rc-review');
 if(!pending&&d.candidate) card.append(badgeMark(d.tier,52));
 card.append(node('strong',(pending?'Second review needed · ':'')+tierName[d.tier]),
   node('p',d.role),node('p',results[d.outcome]+' · '+data[d.reuse],'rc-small'),node('p',d.check),
   node('p','Limits — '+d.limits),node('p',[d.article,d.candidate,d.claim].filter(Boolean).join(' · '),'rc-ref'));
 if(d.use)card.append(link(d.use.version+' · '+d.use.change,d.use.reference));
 return card;
}
type Send=(op:string,args?:object)=>void;
function editorial(row:HTMLElement,item:Item,r:RecordView,send:Send){
 if(!r.dispute&&item.status==='published'){
   const prior=r.pending??r.decision;
   const panel=fold(prior?'Revise assessment':'Assess this contribution');
   const tier=options('Recognition',tierName,prior?.tier);
   const role=text('Who did what? Use a verb phrase without the name.',240,prior?.role);
   const check=text('What did we check or follow up?',400,prior?.check),limits=text('What remains uncertain?',300,prior?.limits);
   const outcome=options('Result',results,prior?.outcome),reuse=options('Data overlap',data,prior?.reuse??'unknown');
   const claim=text('Step, claim or finding · optional',60,prior?.claim,false);
   const article=text('Research paper ID · optional',40,prior?.article??(item.article==='OCP-BOARD'?'':item.article),false);
   const version=text('Published revision',60,prior?.use?.version,false),reference=text('OpenIslet or DOI link',500,prior?.use?.reference,false,'url');
   const change=text('What changed?',320,prior?.use?.change,false);
   const adopted=fieldset(version,reference,change);
   function refresh(){
     const research=tier.value==='Research';
     claim.disabled=research;
     const required=tier.value==='Shield'||tier.value==='Catalyst';
     for(const f of [version,reference,change])f.required=required;
   }
   tier.onchange=refresh;refresh();
   panel.append(node('p','Use ORIGINS-001 for work on this candidate. Choose Research only for a paper with no candidate link. The description, findings and limits can be public. Keep private details out.','rc-small'),
     fieldset(tier,role,check,limits,outcome,reuse,article,claim),node('p','Published use · required for Shield and Catalyst. A second editor must confirm either award.','rc-small'),adopted,
     button('Save assessment',()=>{
       if(!valid(panel))return;
       send('review',{decision:{tier:tier.value,role:role.value,check:check.value,limits:limits.value,reuse:reuse.value,outcome:outcome.value,
        article:article.value||undefined,candidate:tier.value!=='Research'?'ORIGINS-001':undefined,claim:claim.disabled?undefined:claim.value||undefined,
        use:version.value||reference.value||change.value?{version:version.value,change:change.value,reference:reference.value}:undefined}});
     },true));
   row.append(panel);
   if(r.mayConfirm)row.append(button('Confirm as second reviewer',()=>send('confirm'),true));
 }
 if(r.canInvite&&!r.dispute){
   const panel=fold('Prepare a publication credit');
   const paper=text('Paper ID',40,r.decision?.article),title=text('Publication title',160),version=text('Exact edition · use the paper date for the website',60);
   const format=options('Destination',{website:'Website',pdf:'PDF','zenodo-file':'Zenodo file','zenodo-metadata':'Zenodo contributor metadata · chosen name only'});
   const description=text('Describe what they did, starting with a verb',380);
   const sample=node('p');
   const anon=r.proofName==='An unnamed contributor';
   if(anon){description.value='helped review the evidence.';description.disabled=true}
   description.oninput=()=>{sample.textContent=r.proofName+' '+description.value};
   sample.textContent=r.proofName+' '+description.value;
   panel.append(node('p','Ask for exact approval in My research credit. Each version and destination needs a separate decision.','rc-small'),
     fieldset(paper,title,version,format,description),sample,button('Request approval',()=>{
       if(valid(panel))send('proof',{edition:{paper:paper.value,version:version.value,format:format.value},title:title.value,description:description.value});
     }));
   row.append(panel);
 }
 if(r.canFollow&&!r.dispute){
   const panel=fold('Follow up with the contributor'),message=text('Private note in My research credit',240);
   panel.append(fieldset(message),button('Save follow-up',()=>{if(valid(panel))send('follow',{message:message.value})}));row.append(panel);
 }
 const panel=fold(r.dispute?'Review the appeal':'Revisit, link or correct this record');
 const action=options('Next step',r.dispute?{resolve:'Record an independent appeal decision'}:{hold:'Revisit later',combine:'Link or unlink related work',correct:'Clear and reassess',revoke:'Withdraw the decision'});
 const reason=text('Reason for this decision',240),revisit=text('Review date',10,r.revisit,true,'date'),related=text('Primary CON reference · blank to unlink',20,r.related,false);
 action.onchange=()=>{revisit.disabled=action.value!=='hold';related.disabled=action.value!=='combine'};
 revisit.disabled=action.value!=='hold';related.disabled=action.value!=='combine';
 panel.append(fieldset(action,reason,revisit,related),node('p','Clearing or withdrawing removes public credit and pending publication approvals. A reminder leaves an existing award visible.','rc-small'),
   button('Record decision',()=>{if(valid(panel))send(action.value,{reason:reason.value,...(related.disabled?{}:{with:related.value||null}),...(revisit.disabled?{}:{revisit:revisit.value})})}));
 row.append(panel);
}
function record(row:HTMLElement,item:Item,r:RecordView,account:string,send:Send){
 row.append(node('p',r.ref+' · '+r.part+(r.related?' · related to '+r.related:''),'rc-ref'));
 if(r.decision)row.append(decisionCard(r.decision));
 else if(!r.pending)row.append(node('p','Awaiting a contribution decision.','rc-small'));
 if(r.pending)row.append(decisionCard(r.pending,true));
 if(r.reason)row.append(node('p',r.reason+(r.revisit?' · Revisit '+r.revisit:'')));
 if(r.dispute)row.append(node('p','Credit paused during review. '+r.dispute));
 if(r.message)row.append(node('p','From the editors — '+r.message));
 if(!r.active)row.append(node('p','This revision is unavailable. Its credit is hidden.'));
 if(item.mine){
   if(r.active){
    const preferences=node('div'),read=choices(preferences,account,r.choice??(r.directoryDefault?standard:undefined));
    row.append(preferences,node('p','Changing your choices resets publication approvals. We can change the website, but distributed copies and archived releases may remain available.','rc-small'),
     button('Save my choices',()=>{try{send('choose',{choice:read()??off})}catch{/* field is focused */}},true));
    if(!r.dispute){
      const appeal=fold('Ask for a correction or appeal'),reason=text('Reason · this pauses credit while we review',350);
      appeal.append(fieldset(reason),button('Ask for review',()=>{if(valid(appeal))send('challenge',{reason:reason.value})}));row.append(appeal);
    }
   }
   if(r.choice||r.directoryDefault)row.append(button('Turn off all recognition',()=>send('choose',{choice:off})));
 }
 for(const p of r.proofs??[]){
   const proof=node('section','','rc-proof');
   proof.append(node('strong',p.title),node('p',[p.edition.paper,p.edition.version,p.edition.format,p.status].join(' · '),'rc-ref'),node('blockquote',p.wording));
   if(p.reason)proof.append(node('p',p.reason));
   if(item.mine&&r.active&&p.status==='offered'){
     const reason=text('Suggested change · optional',280,'',false);
     proof.append(node('p','Approve only this wording and destination. A deposited or downloaded copy may remain public permanently.','rc-small'),
       fieldset(reason),button('Approve exact credit',()=>send('answer',{id:p.id,answer:'approved'}),true),
       button('Request changes',()=>send('answer',{id:p.id,answer:'edit',reason:reason.value||undefined})),
       button('Decline',()=>send('answer',{id:p.id,answer:'declined'})));
   }
   if(item.canReview){
     if(p.status==='approved')proof.append(button(p.edition.format==='website'?'Include on this edition':'Mark ready for export',()=>send('release',{id:p.id}),true));
     proof.append(button('Retire wording',()=>send('retire',{id:p.id})));
   }
   row.append(proof);
 }
 if(item.canReview)editorial(row,item,r,send);
 const audit=fold('Decision history');
 for(const a of r.awards)audit.append(node('p',[new Date(a.at).toISOString().slice(0,10),a.kind,a.tier].filter(Boolean).join(' · '),'rc-small'));
 row.append(audit);
}

function exportPanel(api:string){
 const panel=fold('Prepare acknowledgements for an edition');
 const paper=text('Paper ID',40,'OI-RES-003'),version=text('Exact edition',60);
 const format=options('Destination',{website:'Website',pdf:'PDF','zenodo-file':'Zenodo file','zenodo-metadata':'Zenodo contributor metadata'});
 const output=node('div');
 const clear=()=>output.replaceChildren();
 panel.oninput=clear;panel.onchange=clear;
 const generate=button('Check approved lines',async()=>{
   clear();if(!valid(panel))return;
   const q=new URLSearchParams({paper:paper.value,format:format.value,version:version.value});
   const lines:string[]=[],titles=new Set<string>();
   try{
     generate.disabled=true;
     const result=await request<{lines:{title:string;wording:string}[];next:number|null}>(api,'credit-export?'+q);
     if(q.get('paper')!==paper.value||q.get('version')!==version.value||q.get('format')!==format.value)return;
     if(result.next)throw Error('More than 50 lines. Reconcile in smaller editions before export.');
     for(const line of result.lines){lines.push(line.wording);titles.add(line.title)}
     if(!lines.length){output.append(node('p','No released credit lines for this edition.'));return}
     if(titles.size!==1)throw Error('Resolve inconsistent publication titles before proceeding.');
     output.append(node('strong',[...titles][0]));
     const box=node('textarea');box.readOnly=true;box.rows=9;box.setAttribute('aria-label','Approved wording');
     box.value=['Contributions and acknowledgements','',...lines].join('\n');
     output.append(box,node('p','Check again before publication. This preview does not submit or deposit anything.','rc-small'));
   }catch(e){output.append(node('p',e instanceof Error?e.message:'Unavailable'))}
   finally{generate.disabled=false}
 });
 panel.append(fieldset(paper,version,format),generate,output);return panel;
}
export function setupWorkspace(panel:HTMLDetailsElement,api:string,refresh:()=>Promise<void>){
 const inbox=panel.querySelector<HTMLElement>('[data-inbox]')!;
 let page=1,view='mine',epoch=0,busy=false,account='';
 const target=/^#manage-(mine|review)-([a-f0-9-]{36})$/.exec(location.hash);
 let focusNote=target?.[2],startView=target?.[1];
 const tip=node('p','','rc-small');tip.setAttribute('role','status');
 const content=node('div');inbox.append(tip,content);
 function reset(){epoch++;tip.textContent='';content.replaceChildren();page=1;view='mine';account=''}
 async function load(note?:string,notice=''){
   if(!panel.open||document.hidden)return;
   const mine=++epoch;
   content.replaceChildren();tip.textContent='Checking your GitHub sign-in…';
   try{
    const {user}=await request<{user?:{login:string;moderator:boolean}}>(api,'session');
    if(mine!==epoch)return;
    if(!user){
      reset();tip.textContent='Sign in through Reader comments on the research page. Then return here to manage your credit.';
      content.append(link('Open Reader comments','/research/islet-gaze-conjecture-26-evidence#reader-discussion'),button('Check sign-in',()=>void load()));return;
    }
    if(account!==user.login){view=startView==='review'&&user.moderator?'review':'mine';page=1;startView=undefined}
    if(!note&&focusNote)note=focusNote;
    account=user.login;
    const result=await request<Inbox>(api,'credit-inbox?view='+view+'&page='+page+(focusNote?'&note='+focusNote:''));
    if(mine!==epoch)return;
    if(account!==result.login)throw Error('Account changed. Refresh your work.');
    tip.textContent=notice||'Signed in as @'+account+'. Your decisions here stay on OpenIslet.';
    const tabs=node('div','','rc-tabs');
    function tab(label:string,key:string){
      const b=button(label,()=>{view=key;page=1;focusNote=undefined;void load()});b.setAttribute('aria-pressed',String(view===key));tabs.append(b);
    }
    tab('My contributions','mine');if(result.moderator)tab('Editorial review','review');
    tabs.append(button('Refresh',()=>void load()));content.append(tabs);
    if(view==='review'&&result.moderator)content.append(exportPanel(api));
    if(!result.items.length)content.append(node('p','No eligible work to show. After sharing a post, allow time for GitHub to sync.','rc-small'));
    for(const item of result.items){
      const section=fold(item.title||'Response','rc-work');
      const caption=node('p',[item.ocp||item.article,item.reply?'Reply':'',item.login?'@'+item.login:'',item.status].filter(Boolean).join(' · '),'rc-ref');
      section.append(caption);
      if(item.url){section.append(link('View original on GitHub ↗',item.url));if(item.status==='published')section.append(link('Read on OpenIslet',item.source))}
      const saved=node('p','','rc-small');saved.setAttribute('role','status');section.append(saved);
      async function save(action:object){
        if(busy||mine!==epoch)return;
        busy=true;section.setAttribute('aria-busy','true');saved.textContent='Saving…';
        try{
          const result=await request<{ref:string}>(api,'credit-edit',{expectedLogin:account,action});
          if(mine===epoch)await load(item.note,'Saved '+result.ref+' for @'+account+'.');
          await refresh();
        }catch(e){
          if(mine===epoch){saved.textContent=e instanceof Error?e.message:'Could not save.';saved.scrollIntoView({block:'nearest'})}
        }finally{section.removeAttribute('aria-busy');busy=false}
      }
      for(const r of item.records){
        const row=node('div','','rc-record');
        record(row,item,r,account,(op,args)=>void save({op,ref:r.ref,generation:r.generation,...args}));section.append(row);
      }
      const opening={op:'open',note:item.note,revision:item.revision};
      if(item.note&&!item.records.some(r=>r.part==='main')){
        if(item.mine){
          const choice=node('div'),read=choices(choice,account);
          section.append(choice,button('Request recognition',()=>{
            try{const choice=read();if(choice)void save({...opening,choice});else saved.textContent='Select recognition first.'}catch{/* validation shown beside name */}
          },true));
        }else if(item.canReview)section.append(button('Review as a contribution',()=>void save(opening),true));
      }
      if(item.canReview&&item.records.length){
        const split=fold('Record another distinct role'),part=text('Short role ID · letters, numbers and dashes',60);
        split.append(fieldset(part),button('Add role',()=>{if(valid(split))void save({...opening,part:part.value})}));section.append(split);
      }
      section.open=!!note&&note===item.note;
      content.append(section);
      if(section.open)requestAnimationFrame(()=>section.scrollIntoView({block:'nearest'}));
    }
    if(page>1)content.append(button('Previous',()=>{page--;void load()}));
    if(result.next)content.append(button('Next',()=>{page++;void load()}));
   }catch(e){
    if(mine!==epoch)return;
    reset();tip.textContent=e instanceof Error?e.message:'Unable to check your account.';content.append(button('Refresh',()=>void load()));
   }
 }
 panel.ontoggle=()=>{if(panel.open)void load();else reset()};
 if(panel.open)void load();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else void load()});
 window.addEventListener('pagehide',reset);
 window.addEventListener('pageshow',e=>{if(e.persisted)void load()});
 try{new BroadcastChannel(sessionChannel).onmessage=()=>{reset();void load()}}catch{/* Recheck on visibility change. */}
}
