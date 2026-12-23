// Without script every step is open and can be printed or linked directly.
export function initEvidence() {
  const chain=document.querySelector<HTMLElement>('.og-chain')!;
  const all=document.querySelector<HTMLButtonElement>('[data-layout]')!;
  const steps=Array.from(chain.querySelectorAll<HTMLElement>('.og-step'));
  const selectedFromLink=()=>steps.findIndex(step=>step.id===location.hash.slice(1));
  let selected=selectedFromLink();
  if (selected<0) selected=Math.max(0,steps.findIndex(step=>step.dataset.tone==='attention'));
  let expanded=false;
  function render() {
    chain.dataset.mode=expanded?'all':'single';
    all.setAttribute('aria-pressed',String(expanded));
    all.textContent=expanded?'Show one step at a time':'Expand all steps';
    steps.forEach((step,i)=>{
      const open=expanded || selected===i;
      const button=step.querySelector<HTMLButtonElement>('button')!;
      button.setAttribute('aria-expanded',String(open));
      step.querySelector<HTMLElement>('.og-detail')!.hidden=!open;
    });
  }
  function select(index:number,scroll=false) {
    selected=index;
    expanded=false;
    render();
    const step=steps[index];
    const narrow=window.matchMedia('(max-width: 54rem)').matches;
    const start=narrow?step:chain;
    if (scroll || start.getBoundingClientRect().top<72) {
      start.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  for (const [i,step] of steps.entries()) {
    const button=step.querySelector<HTMLButtonElement>('button')!;
    button.onclick=()=>{
      select(i);
      history.replaceState(null,'','#'+step.id);
    };
    button.onkeydown=event=>{
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const keys:Record<string,number>={ArrowUp:(i+steps.length-1)%steps.length,ArrowDown:(i+1)%steps.length,Home:0,End:steps.length-1};
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      steps[keys[event.key]].querySelector('button')!.focus();
    };
  }
  all.hidden=false;
  all.onclick=()=>{expanded=!expanded;render();};
  render();
  function locate() {
    const index=selectedFromLink();
    if (index>=0) select(index,true);
  }
  window.addEventListener('hashchange',locate);
  if (selectedFromLink()>=0) requestAnimationFrame(locate);
  const status=document.getElementById('og-copy-result')!;
  document.querySelectorAll<HTMLButtonElement>('.origins [data-copy]').forEach(btn=>{
    btn.hidden=false;
    const label=btn.textContent;
    let timer:number;
    btn.onclick=async()=>{
      const link=new URL(location.pathname+'#'+btn.dataset.copy,location.origin);
      try {
        await navigator.clipboard.writeText(link.href);
        btn.textContent='Copied ✓';
        status.textContent='Link copied.';
        clearTimeout(timer);
        timer=window.setTimeout(()=>{btn.textContent=label;status.textContent='';},2200);
      } catch {
        window.prompt('Copy this link',link.href);
      }
    };
  });
}
