const pair=document.querySelector<HTMLElement>('[data-pair]');
if(pair){
  const [left,right]=Array.from(pair.querySelectorAll('select'));
  const keys=Array.from(left.options,option=>option.value);
  const reference=pair.dataset.chapter==='designs';
  const columns=Array.from(pair.querySelectorAll<HTMLElement>('.pair__design,.pair__row > div'));
  const eventName=reference?'openislet:reference-design-select':'openislet:open-design-select';
  let previous=keys[0];
  function refresh(id:string) {
    if(!keys.includes(id)) return;
    const other=new URL(location.href).searchParams.get('compare')||'';
    left.value=id;
    right.value=keys.includes(other) && other!==id ? other : keys.find(k=>k!==id)!;
    previous=id;
    for(const option of right.options) option.disabled=option.value===id;
    columns.forEach((column,i)=>{
      const selected=i%2===0?left.value:right.value;
      column.querySelectorAll<HTMLElement>('[data-choice]').forEach(el=>el.hidden=el.dataset.choice!==selected);
      column.querySelectorAll('a').forEach(link=>{
        const dest=new URL(link.href);
        dest.searchParams.set('compare',i%2===0?right.value:left.value);
        link.href=dest.href;
      });
    });
    const label=left.selectedOptions[0].text+' and '+right.selectedOptions[0].text;
    pair!.querySelector('[data-announcement]')!.textContent='Comparing '+label;
  }
  function update(){
    const url=new URL(location.href);
    if(left.value===right.value) right.value=previous;
    url.hash=pair!.dataset.chapter!;
    url.searchParams.set('design',left.value);
    url.searchParams.set('compare',right.value);
    if(url.href!==location.href) history.pushState(null,'',url);
    // Notify both the drawing selector and the rest of the chapter reader.
    window.dispatchEvent(new Event('blueprint:selection'));
    refresh(left.value);
  }
  left.addEventListener('change',update);
  right.addEventListener('change',update);
  window.addEventListener(eventName,e=>refresh((e as CustomEvent<{id:string}>).detail.id));
  const query=new URL(location.href).searchParams.get('design')||'';
  refresh(keys.includes(query)?query:keys[0]);
  pair.hidden=false;
}

export {};
