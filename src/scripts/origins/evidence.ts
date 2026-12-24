// Without script every step is open and can be printed or linked directly.
export function initEvidence() {
  const chain=document.querySelector<HTMLElement>('.og-chain')!;
  const all=document.querySelector<HTMLButtonElement>('[data-layout]')!;
  const steps=Array.from(chain.querySelectorAll<HTMLElement>('.og-step'));
  const target=()=>document.getElementById(location.hash.slice(1));
  const linkedPoint=()=>target()?.closest<HTMLElement>('.og-point,.oc-claim,.oc-register,.oc-notes,.od-review,.od-run,.od-judgements');
  const linkedMethods=()=>target()?.closest<HTMLDetailsElement>('.og-notes');
  const selectedFromLink=()=>{
    const point=linkedPoint() ?? linkedMethods();
    return steps.findIndex(step=>step.id===location.hash.slice(1) || !!point && step.contains(point));
  };
  let selected=selectedFromLink();
  if (selected<0) selected=0;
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
  const aiButtons=chain.querySelectorAll<HTMLButtonElement>('[data-ai-toggle]');
  for (const toggle of aiButtons) {
    toggle.hidden=false;
    toggle.onclick=()=>{
      const off=chain.toggleAttribute('data-hide-ai');
      for (const button of aiButtons) {
        button.textContent=off?'Show AI':'Hide AI';
        button.setAttribute('aria-pressed',String(off));
      }
    };
  }
  for (const [i,step] of steps.entries()) {
    const claims=Array.from(step.querySelectorAll<HTMLDetailsElement>('.oc-claim'));
    const opener=step.querySelector<HTMLButtonElement>('[data-all-claims]')!;
    const update=()=>{
      const open=claims.every(item=>item.open);
      opener.textContent=open?'Close all claims':'Open all claims';
      opener.setAttribute('aria-pressed',String(open));
    };
    opener.hidden=false;
    opener.onclick=()=>{
      const open=claims.some(item=>!item.open);
      for (const item of claims) item.open=open;
      update();
    };
    for (const claim of claims) {
      claim.addEventListener('toggle', update);
      const close=claim.querySelector<HTMLButtonElement>('[data-close-claim]')!;
      close.hidden=false;
      close.onclick=()=>{
        claim.open=false;
        claim.querySelector('summary')!.focus({preventScroll:true});
        claim.scrollIntoView({block:'start',behavior:'instant'});
      };
    }
    const button=step.querySelector<HTMLButtonElement>('button')!;
    const wording=step.querySelector<HTMLButtonElement>('[data-wording]')!;
    wording.hidden=false;
    const setWording=(full:boolean)=>{
      step.dataset.wording=full?'full':'plain';
      wording.setAttribute('aria-pressed',String(full));
      wording.textContent=full?'Show plain English':'Show full wording';
    };
    setWording(false);
    wording.onclick=()=>{
      const full=step.dataset.wording!=='full';
      setWording(full);
      if (full && !claims.some(item=>item.open)) {
        for (const item of claims) if (item.querySelector('.og-exact')) item.open=true;
      }
    };
    // Long notes can extend several screens. Let readers return to the same
    // summary without scrolling back through the article or losing the step.
    for (const notes of step.querySelectorAll<HTMLDetailsElement>('.og-more')) {
      const summary=notes.querySelector('summary')!;
      const toggle=notes.querySelector<HTMLButtonElement>('[data-topics]');
      if (toggle) {
        const topics=Array.from(notes.querySelectorAll<HTMLDetailsElement>('details.og-record'));
        const allOpen=()=>topics.every(topic=>topic.open);
        const refresh=()=>{toggle.textContent=allOpen()?'Collapse all topics':'Expand all topics';};
        toggle.hidden=false;
        toggle.onclick=()=>{
          const open=!allOpen();
          for (const topic of topics) topic.open=open;
          refresh();
        };
        for (const topic of topics) topic.addEventListener('toggle',refresh);
      }
      const close=document.createElement('button');
      close.type='button';
      close.className='og-fold';
      close.textContent=notes.classList.contains('og-reading')?'Close findings ↑':'Close data and methods ↑';
      close.onclick=()=>{
        notes.open=false;
        summary.focus({preventScroll:true});
        summary.scrollIntoView({block:'center',behavior:'instant'});
      };
      notes.append(close);
    }
    button.onclick=()=>{
      select(i);
      history.replaceState(null,'','#'+step.id);
    };
    button.onkeydown=event=>{
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const keys:Record<string,number>={
        ArrowUp:(i+steps.length-1)%steps.length, ArrowDown:(i+1)%steps.length,
        ArrowLeft:(i+steps.length-1)%steps.length, ArrowRight:(i+1)%steps.length,
        Home:0, End:steps.length-1
      };
      if (!Object.hasOwn(keys,event.key)) return;
      event.preventDefault();
      steps[keys[event.key]].querySelector('button')!.focus();
    };
  }
  all.hidden=false;
  all.onclick=()=>{expanded=!expanded;render();};
  render();
  function reveal(point:HTMLElement,container:HTMLElement) {
    for (let el:HTMLElement|null=point; el && el!==container; el=el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open=true;
    }
    (point.querySelector<HTMLElement>(':scope > summary') ?? point).focus({preventScroll:true});
    point.scrollIntoView({block:'start',behavior:'instant'});
  }
  function locate() {
    const section=target();
    const overview=section?.closest<HTMLDetailsElement>('#step-assessments');
    if (overview && section) {
      if (chain.hasAttribute('data-hide-ai')) aiButtons[0].click();
      reveal(section,overview.parentElement!);
      return;
    }
    const index=selectedFromLink();
    if (index<0) return;
    const point=linkedPoint();
    const methods=linkedMethods();
    select(index,!point && !methods);
    if (methods) {
      methods.open=true;
      const section=target()?.closest<HTMLElement>('.og-record') ?? methods.querySelector('summary')!;
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start',behavior:'instant'});
    }
    if (point) {
      if (point.closest('.od-judgements') && chain.hasAttribute('data-hide-ai')) aiButtons[0].click();
      reveal(point,chain);
    }
  }
  // Reopening a collapsed drawer with the same fragment also needs to focus it.
  document.getElementById('evidence')!.addEventListener('click',event=>{
    const link=event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (link && link.hash===location.hash) { event.preventDefault(); locate(); }
  });
  window.addEventListener('hashchange',locate);
  if (selectedFromLink()>=0 || target()?.closest('#step-assessments')) requestAnimationFrame(locate);
  const status=document.getElementById('og-copy-result')!;
  document.querySelectorAll<HTMLButtonElement>('.origins [data-copy]').forEach(btn=>{
    btn.hidden=false;
    const label=btn.textContent;
    let timer:number;
    btn.onclick=async()=>{
      const link=new URL('#'+btn.dataset.copy,location.href);
      // Keep copied AI reviews tied to the chosen round even if the default changes later.
      const panel=btn.closest<HTMLElement>('[data-review-panel]');
      if (panel?.dataset.reviewPanel && btn.closest('.od-overall,.od-judgements')) {
        link.searchParams.set('round',panel.dataset.reviewPanel);
      }
      try {
        await navigator.clipboard.writeText(link.href);
        btn.textContent=btn.classList.contains('og-ref')?label+' ✓':'Copied ✓';
        status.textContent='Link copied.';
        clearTimeout(timer);
        timer=window.setTimeout(()=>{btn.textContent=label;status.textContent='';},2200);
      } catch {
        window.prompt('Copy this link',link.href);
      }
    };
  });
}
