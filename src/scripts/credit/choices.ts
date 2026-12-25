// Keep identity preferences in memory. Never append them to the GitHub draft,
// local storage, the URL, or an assistant handoff.
export type Choice={
  policy:'2026-12-25';identity:'handle'|'name'|'anon';name?:string;
  profile:boolean;assistant:boolean;history:boolean;source:boolean;paper:boolean;follow:boolean
};
export const off:Choice={policy:'2026-12-25',identity:'handle',profile:false,assistant:false,history:false,source:false,paper:false,follow:false};
export function node<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
 const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;
}
export const link=(text:string,href:string)=>{
 const a=node('a',text);a.href=href;a.rel='noreferrer noopener';return a;
};
function check(label:string,active:boolean){
 const row=node('label'),box=node('input');box.type='checkbox';box.autocomplete='off';box.checked=active;
 row.append(box,node('span',label));return {row,box};
}
export const standard:Choice={...off,profile:true,source:true};
export function choices(el:HTMLElement,login:string,prior?:Choice){
 const wrapper=node('div','','rc rc-choice');
 const main=check('Recognise my work if it contributes to the research',!!prior && (prior.profile||prior.history||prior.paper||prior.follow));
 const privacy=node('p','An awarded Origins badge appears with your public GitHub post on Contributions. Choose other uses separately below.','rc-small');
 const d=node('details'),summary=node('summary','Customise my credit'),details=node('div','','rc-fields');
 d.append(summary,details);
 const label=node('label','Credit me as'),identity=node('select');
 for(const [val,txt] of [['handle','@'+login],['name','A chosen name'],['anon','Unnamed acknowledgement only']]){
   const option=node('option',txt);option.value=val;identity.append(option);
 }
 identity.value=prior?.identity??'handle';label.append(identity);
 const name=node('input');name.type='text';name.autocomplete='off';name.maxLength=70;name.placeholder='Name to display';name.value=prior?.name??'';name.setAttribute('aria-label','Name to display');
 const profile=check('List my contribution and any badge on OpenIslet',prior?.profile??true);
 const source=check('Link my profile entry to the public GitHub post',prior?.source??true);
 const ai=check('Include my public credit in the OpenIslet connector (MCP)',prior?.assistant??false);
 const history=check('Include me in the candidate’s revision history',prior?.history??false);
 const paper=check('Invite me to approve the exact wording for each paper, preprint or Zenodo record',prior?.paper??false);
 const follow=check('Allow project follow-up in My research credit',prior?.follow??false);
 const alert=node('p','','rc-small');
 details.append(label,name,profile.row,source.row,ai.row,history.row,paper.row,follow.row,
  node('p','The original GitHub post and any shared copy still show your GitHub account. Choosing a name here cannot anonymise that post.','rc-small'));
 const state=node('p','','rc-small');
 wrapper.append(main.row,privacy,d,state,alert);
 el.replaceChildren(wrapper);
 function refresh(){
   const anon=identity.value==='anon';
   d.hidden=!main.box.checked;
   name.hidden=identity.value!=='name';
   profile.row.hidden=anon;
   source.row.hidden=identity.value!=='handle'||!profile.box.checked;
   ai.row.hidden=anon||!profile.box.checked;
   history.row.hidden=anon;
   const on=[profile,source,ai,history,paper,follow].filter(v=>!v.row.hidden&&v.box.checked);
   state.hidden=!main.box.checked;
   state.textContent=on.length?(on.length===6?'All options for ':'Custom credit for ')+(anon?'an unnamed acknowledgement':name.hidden?'@'+login:name.value.trim()||'your chosen name')+' · '+on.length+' of 6 options.':'No credit options selected.';
   const standardDisplay=identity.value==='handle'&&profile.box.checked&&source.box.checked&&on.length===2;
   if(standardDisplay)state.textContent='Public badge and GitHub link for @'+login;
   privacy.textContent=!main.box.checked?'Your post stays public. This contribution will be left off the directory.':
     anon?'Your name will stay off the directory. You can review any proposed acknowledgement.':
     profile.box.checked?'An awarded badge appears on Contributions. You can choose other uses separately.':
     'This contribution will stay off the directory.';
   alert.textContent='';
 }
 wrapper.onchange=refresh;name.oninput=refresh;refresh();
 return ()=>{
   if(!main.box.checked)return;
   const selected=identity.value as Choice['identity'];
   if(selected==='name'&&(!name.value.trim()||/[@:/\\<>]/.test(name.value))){
     d.open=true;alert.textContent='Enter a display name without a link or @ sign.';name.focus();throw Error(alert.textContent);
   }
   const enabled=(v:ReturnType<typeof check>)=>!v.row.hidden&&v.box.checked;
   const value:Choice={policy:off.policy,identity:selected,...(selected==='name'?{name:name.value.trim()}:{}),profile:enabled(profile),
     source:enabled(source),assistant:enabled(ai),history:enabled(history),paper:enabled(paper),follow:enabled(follow)};
   return value.profile||value.history||value.paper||value.follow?value:undefined;
 };
}
const widgets=new WeakMap<HTMLElement,{login:string;read:ReturnType<typeof choices>}>();
export function showCredit(id:string,active:boolean,login?:string){
 const root=document.getElementById(id);
 if(!root)return;
 const owner=widgets.get(root);
 if(!active||!login||owner?.login!==login){widgets.delete(root);root.replaceChildren()}
 root.hidden=!active||!login;
 if(active&&login&&!widgets.has(root))widgets.set(root,{login,read:choices(root,login,standard)});
}
export function selectedCredit(id:string,enabled:boolean,login:string){
 const element=document.getElementById(id);
 if(!enabled||!element||element.hidden)return {};
 const widget=widgets.get(element);
 if(!widget||widget.login!==login)return {};
 const recognition=widget.read()??off;
 // A standard editorial listing is not author consent. Don't create a record
 // for each comment. Send a private receipt only for a deliberate preference.
 if(recognition.identity==='handle'&&recognition.profile&&recognition.source&&!recognition.assistant&&
    !recognition.history&&!recognition.paper&&!recognition.follow)return {};
 return {recognition};
}
