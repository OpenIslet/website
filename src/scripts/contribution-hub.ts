// Keep independent programme filters and existing Islet-1 profile links.
export function setupHub() {
  const get=(id:string)=>document.getElementById(id);
  const links=[...document.querySelectorAll<HTMLAnchorElement>('#contribution-areas a')];
  const collections=[...document.querySelectorAll<HTMLButtonElement>('#art-menu button')];
  function show(id:string, visible:boolean) {
    const target=get(id);
    if(target)target.hidden=!visible;
  }
  function collection(origins:boolean) {
    const on=origins && !!get('origins-badges');
    show('origins-badges',on);
    show('islet-badges',!on);
    collections.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.series==='origins')===on)));
    get('gallery-cta')?.setAttribute('href',on?'#origins-policy':'#badge-criteria');
  }
  const reveal=(initial=false)=>{
    let id='';
    try {id=decodeURIComponent(location.hash.slice(1));} catch {return}
    const target=get(id);
    const project=links.find(a=>a.hash==='#'+id);
    const profile=target?.closest('#rows > li');
    if(initial || project || profile){
      const islet=id==='islet-1';
      const research=id==='research-credit';
      const origins=id==='origins-credit' && !!get('origins-work');
      links.forEach(a=>{
        if(a===(project??links[0]))a.setAttribute('aria-current','true');
        else a.removeAttribute('aria-current');
      });
      show('history',!research && !origins);
      show('work-list',!islet && !profile);
      const directory=get('work-list');
      if(directory){
        directory.dataset.filter=islet?'islet':origins?'origins':research?'research':'all';
        directory.dispatchEvent(new Event('filter'));
      }
      show('origins-work',origins);
      show('paper-work',research);
      get('scope-label')!.textContent=islet?'Islet Improvement Proposals (IIPs) and their outcomes.':'Open a name to see each contribution and the decision behind it.';
      collection(!islet && !profile);
      if(project && !initial)get('board')?.scrollIntoView({block:'start',behavior:'instant'});
      if(profile)target?.scrollIntoView({block:'start',behavior:'instant'});
    }
    if(id==='origins-badges'||id==='gallery'||id==='origins-policy')collection(true);
    if(id==='badge-criteria'||id==='islet-badges')collection(false);
    if(id==='origins-badges'||id==='islet-badges')get('gallery')?.scrollIntoView({block:'start'});
  };
  window.addEventListener('hashchange',()=>reveal());
  collections.forEach(b=>b.addEventListener('click',()=>collection(b.dataset.series==='origins')));
  links.forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash)reveal()}));
  reveal(true);
}
