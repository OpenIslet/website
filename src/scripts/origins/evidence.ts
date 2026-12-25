// Keep real, stable fragment links. Without script the full record remains readable.
export function initEvidence() {
  const root=document.querySelector<HTMLElement>('.origins')!;
  const record=root.querySelector<HTMLElement>('.og-page > article')!;
  const directory=root.querySelector<HTMLElement>('.origins-directory')!;
  const discussion=root.querySelector<HTMLElement>('#reader-discussion');
  const evidence=root.querySelector<HTMLElement>('#evidence')!;
  const chain=evidence.querySelector<HTMLElement>('.og-chain')!;
  const steps=[...chain.querySelectorAll<HTMLElement>('.og-step')];
  const index=chain.querySelector<HTMLElement>('.or-index')!;
  const select=index.querySelector<HTMLSelectElement>('select')!;
  const links=[...index.querySelectorAll<HTMLAnchorElement>('[data-step]')];
  const ratings=[...chain.querySelectorAll<HTMLAnchorElement>('[data-rating]')];
  const compact=window.matchMedia('(max-width:61rem)');
  const comparison=evidence.querySelector<HTMLDetailsElement>('#step-assessments');
  const layouts=evidence.querySelectorAll<HTMLButtonElement>('[data-layout]');
  const about=root.querySelector<HTMLAnchorElement>('.or-tools a[href="#background"]')!;
  const background=root.querySelector<HTMLDetailsElement>('#background')!;
  background.addEventListener('toggle',()=>about.setAttribute('aria-expanded',String(background.open)));
  const contribute=root.querySelector<HTMLDetailsElement>('.or-contribute');
  const aiButtons=chain.querySelectorAll<HTMLButtonElement>('[data-ai-toggle]');
  const allClaims=(el:HTMLElement)=>[...el.querySelectorAll<HTMLDetailsElement>('details.oc-claim')];
  let active:HTMLDetailsElement|undefined;
  let activeBody:HTMLElement|undefined;
  let showAI=false;
  let returnPoint:{row:HTMLDetailsElement;scroll:number}|undefined;
  let linked:HTMLElement|undefined;
  const atTop=()=>window.scrollTo({top:0,behavior:'instant'});

  function go(id:string) {
    if (location.hash!=='#'+id) history.pushState(null,'','#'+id);
    locate();
  }
  function setAI(show:boolean) {
    showAI=show;
    chain.toggleAttribute('data-hide-ai',!show);
    for (const btn of aiButtons) {
      btn.textContent=show?'Hide step reviews':'Step reviews';
      btn.setAttribute('aria-expanded',String(show));
    }
  }
  for (const toggle of aiButtons) {
    toggle.hidden=false;
    toggle.onclick=()=>setAI(!showAI);
  }
  setAI(false);

  // Keep the same six comparisons in the mobile disclosure and the desktop column.
  function sizeComparison() {
    if (comparison) comparison.open=!compact.matches || comparison.matches(':focus-within,:target,:has(:target)') || root.dataset.view==='all';
  }
  compact.addEventListener('change',sizeComparison);
  sizeComparison();
  for (const button of chain.querySelectorAll<HTMLButtonElement>('.or-sources')) {
    const list=document.getElementById(button.getAttribute('aria-controls')!)!;
    list.hidden=true;
    button.hidden=false;
    button.onclick=()=>{
      list.hidden=!list.hidden;
      button.setAttribute('aria-expanded',String(!list.hidden));
    };
  }

  // Move the actual record into the reader, so citation IDs, ranks and discussion
  // buttons still refer to a single instance. Restore it before resolving any link.
  function putBack() {
    if (!active || !activeBody) return;
    activeBody.closest<HTMLElement>('.or-reader')!.hidden=true;
    active.append(activeBody);
    active.open=false;
    active.querySelector('summary')!.removeAttribute('aria-current');
    active=activeBody=undefined;
  }
  function read(step:HTMLElement,claim:HTMLDetailsElement) {
    const reader=step.querySelector<HTMLElement>('.or-reader')!;
    const rows=allClaims(step);
    for (const row of rows) row.open=row===claim;
    active=claim;
    activeBody=claim.querySelector<HTMLElement>('.oc-body')!;
    claim.querySelector('summary')!.setAttribute('aria-current','true');
    const breadcrumb=reader.querySelector<HTMLAnchorElement>('[data-reading]')!;
    breadcrumb.hash=claim.id;
    breadcrumb.textContent=claim.dataset.scope==='step'?'Step notes':'Claim '+claim.dataset.claim;
    reader.querySelector('h5')!.textContent=claim.querySelector('.oc-statement')!.textContent;
    reader.append(activeBody);
    reader.hidden=false;
    alignRow(step,claim);
  }
  function alignRow(step:HTMLElement,claim:HTMLDetailsElement) {
    const rows=allClaims(step);
    const next=step.querySelector<HTMLButtonElement>('[data-next]')!;
    const following=rows[rows.indexOf(claim)+1];
    next.hidden=!following;
    next.querySelector('span')!.textContent=following?.dataset.scope==='step'?'Step notes':'Next';
    next.onclick=()=>go(following.id);
    const table=step.querySelector<HTMLElement>('.oc-register')!;
    // Only scroll the list here. Page scrolling is reserved for the reader.
    const top=table.querySelector<HTMLElement>('.oc-head')!.getBoundingClientRect().bottom;
    const bounds=claim.getBoundingClientRect();
    if (bounds.top<top || bounds.bottom>table.getBoundingClientRect().bottom) {
      table.scrollTop+=bounds.top-top;
    }
  }
  function reveal(point:HTMLElement) {
    for (let el:HTMLElement|null=point; el && el!==root; el=el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open=true;
    }
    const focus=point.querySelector<HTMLElement>(':scope > summary') ?? point;
    focus.focus({preventScroll:true});
    point.scrollIntoView({block:'start',behavior:'instant'});
  }
  function locate(initial=false) {
    const prev=active;
    const prevStep=prev?.closest('.og-step');
    const oldView=root.dataset.view;
    putBack();
    linked?.removeAttribute('data-linked');
    const target=document.getElementById(location.hash.slice(1));
    // The directory and the approved record share a URL so existing citations,
    // author returns and per-step links still land on their original targets.
    const thread=discussion && (discussion.contains(target) || /^#(?:review-comments$|note-[a-f0-9-]{36}$)/.test(location.hash));
    if (contribute) contribute.open=false;
    if (!record.contains(target)) {
      root.dataset.screen=thread?'discussion':'directory';
      delete root.dataset.view;
      background.open=false;
      if (thread) {
        // The discussion controller restores the active note or review queue.
        if (target===discussion) {
          atTop();
          if (!initial) document.getElementById('discussion-heading')?.focus({preventScroll:true});
        }
      } else if (target && directory.contains(target)) {
        if (target.id==='candidates') {
          atTop();
          target.focus({preventScroll:true});
        } else reveal(target);
      } else if (!location.hash && !initial) {
        atTop();
        directory.querySelector('h1')!.focus({preventScroll:true});
      }
      return;
    }
    root.dataset.screen='candidate';
    const step=target?.closest<HTMLElement>('.og-step');
    const claim=target?.closest<HTMLDetailsElement>('.oc-claim');
    const reviews=!!target?.closest('#step-assessments');
    const expanded=target===chain;
    // The candidate link starts at step one. Shared controls (papers, round, tests)
    // belong to the current step and should never blank the evidence column.
    const ratingStep=target?.hasAttribute('data-rating') ? steps[Number(target.dataset.rating)-1] : undefined;
    const current=step ?? ratingStep ?? (target!==record ? steps.find(el=>el.id===root.dataset.step) : undefined) ?? steps[0];
    const view=expanded?'all':claim?'claim':'step';
    root.dataset.view=view;
    background.open=target===background;
    if (comparison) {
      if (reviews || expanded || !compact.matches) comparison.open=true;
      else if (step || oldView==='all') comparison.open=false;
      // A long overall review can scroll the ratings out of the sidebar.
      // Restore the chart alongside the newly selected evidence.
      if (!compact.matches && step && !claim) {
        const key=comparison.querySelector<HTMLDetailsElement>('.od-key');
        if (key) key.open=false;
        comparison.scrollTop=0;
      }
      // Keep both the step and the open comparison when switching rounds on a phone.
      const rating=ratings[steps.indexOf(current)];
      for (const a of comparison.querySelectorAll<HTMLAnchorElement>('.od-compare > .orr-switch a')) {
        a.setAttribute('href',a.search+'#'+(rating?.id || comparison.id));
      }
    }
    for (const control of layouts) {
      control.setAttribute('aria-pressed',String(expanded));
      control.textContent=expanded?'Back to selected step':'Expand all steps';
    }
    steps.forEach((section,i)=>{
      const selected=section===current && !expanded;
      section.hidden=!expanded && !selected;
      for (const a of [links[i],ratings[i]]) {
        if (!a) continue;
        if (selected) a.setAttribute('aria-current','step');
        else a.removeAttribute('aria-current');
      }
      if (selected && comparison && ratings[i]) {
        comparison.querySelector<HTMLElement>('[data-current-rating]')!.textContent=
          ratings[i].querySelector<HTMLElement>('.od-marks')!.textContent!.replace(' and ',' / ');
      }
    });
    select.value=current.id;
    if (!step || current.id!==root.dataset.step || oldView==='claim' || claim) setAI(false);
    root.dataset.step=current.id;
    if (target?.closest('.od-judgements')) setAI(true);

    if (claim && step) {
      if (prevStep!==step) {
        returnPoint=oldView==='step' && !initial ? {row:claim,scroll:window.scrollY} : undefined;
      }
      read(step,claim);
      const point=target?.closest<HTMLElement>('.og-point,.oc-notes');
      if (point) {
        linked=point;
        linked.setAttribute('data-linked','');
        reveal(point);
      }
      else {
        step.querySelector<HTMLElement>('.or-reader h5')!.focus({preventScroll:true});
        if (!prev || prevStep!==step || initial) root.scrollIntoView({block:'start',behavior:'instant'});
        else {
          const bar=step.querySelector<HTMLElement>('.or-reader-bar')!;
          // A new claim always begins at its title, even after a long record.
          if (bar.parentElement!.getBoundingClientRect().top<index.offsetHeight) {
            bar.parentElement!.scrollIntoView({block:'start',behavior:'instant'});
          }
        }
      }
      return;
    }
    if (step && target) {
      if (target===step || target.id===step.id+'-detail' || target.id===step.id+'-title') {
        if (prev && prevStep===step && target===step && !initial) {
          const row=prev.querySelector('summary')!;
          const restore=returnPoint?.row===prev;
          if (restore) window.scrollTo({top:returnPoint!.scroll,behavior:'instant'});
          row.focus({preventScroll:true});
          const rect=row.getBoundingClientRect();
          if (!restore || rect.top<(select.offsetWidth ? index.offsetHeight : 0) || rect.bottom>window.innerHeight) {
            row.scrollIntoView({block:'center',behavior:'instant'});
          }
          returnPoint=undefined;
        } else {
          step.querySelector('h4')!.focus({preventScroll:true});
          atTop();
        }
      } else {
        if (target.matches('.od-judgements')) step.querySelector<HTMLDetailsElement>('.od-explain')!.open=true;
        reveal(target.closest<HTMLElement>('.og-record') ?? target);
      }
      return;
    }
    if (reviews && target) {
      if (comparison && (target===comparison || ratingStep)) {
        if (compact.matches) reveal(comparison);
        else {
          atTop();
          comparison.scrollTop=0;
          comparison.querySelector<HTMLElement>('h4')!.focus({preventScroll:true});
        }
      } else {
        if (target.matches('.od-overall')) target.querySelector<HTMLDetailsElement>('.or-reasoning')!.open=true;
        reveal(target);
      }
      return;
    }
    if (!target || target===evidence || target===chain || target===record) {
      if (!initial || location.hash) {
        if (target===chain) reveal(chain);
        else {
          atTop();
          if (!initial) current.querySelector('h4')!.focus({preventScroll:true});
        }
      }
      return;
    }
    if (target && target.closest('.og-page')) reveal(target);
  }
  select.hidden=false;
  select.onchange=()=>go(select.value);
  for (const [i,link] of links.entries()) link.onkeydown=event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const count=links.length;
    const keys:Record<string,number>={
      ArrowUp:(i+count-1)%count, ArrowDown:(i+1)%count,
      ArrowLeft:(i+count-1)%count, ArrowRight:(i+1)%count, Home:0, End:count-1,
    };
    if (Object.hasOwn(keys,event.key)) {
      event.preventDefault();
      links[keys[event.key]].focus();
    }
  };
  for (const control of layouts) {
    control.hidden=false;
    control.onclick=()=>go(root.dataset.view==='all'?select.value:chain.id);
  }
  for (const [i,step] of steps.entries()) {
    step.querySelector('.oi-sort')?.addEventListener('change',()=>{
      if (active && step.contains(active)) alignRow(step,active);
    });
    const claims=allClaims(step);
    const opener=step.querySelector<HTMLButtonElement>('[data-all-claims]')!;
    const update=()=>{
      const open=claims.every(item=>item.open);
      opener.textContent=open?'Close all':'Open all';
      opener.setAttribute('aria-label',opener.textContent+' claims in step '+(i+1));
      opener.setAttribute('aria-pressed',String(open));
      if (!claims.some(item=>item.open)) step.removeAttribute('data-inline');
    };
    opener.hidden=false;
    update();
    opener.onclick=()=>{
      const open=claims.some(item=>!item.open);
      step.toggleAttribute('data-inline',open);
      for (const item of claims) item.open=open;
      update();
    };
    step.querySelector<HTMLButtonElement>('[data-dismiss]')!.onclick=()=>go(step.id);
    for (const claim of claims) {
      const summary=claim.querySelector('summary')!;
      summary.addEventListener('click',event=>{
        if (root.dataset.view==='all' || step.hasAttribute('data-inline') || (!active && claim.open)) return;
        event.preventDefault();
        go(claim===active?step.id:claim.id);
      });
      claim.addEventListener('toggle',update);
      const close=claim.querySelector<HTMLButtonElement>('[data-close-claim]')!;
      close.hidden=false;
      close.onclick=()=>{
        if (active===claim) {go(step.id);return;}
        claim.open=false;
        summary.focus({preventScroll:true});
        claim.scrollIntoView({block:'start',behavior:'instant'});
      };
    }
    const wording=step.querySelector<HTMLButtonElement>('[data-wording]')!;
    wording.hidden=false;
    const setWording=(full:boolean)=>{
      step.dataset.wording=full?'full':'plain';
      wording.setAttribute('aria-pressed',String(full));
      wording.textContent=full?'Plain English':'Full wording';
    };
    setWording(false);
    wording.onclick=()=>setWording(step.dataset.wording!=='full');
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
  }
  root.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button!==0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link=event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || !link.hash || link.origin!==location.origin || link.pathname.replace(/\/$/,'')!==location.pathname.replace(/\/$/,'')) return;
    // Explicit round changes need a page load. Same-page links such as
    // /t1d-origins#deciding-test must keep the user's existing round.
    if (link.closest('.orr-switch') || (link.search && link.search!==location.search)) return;
    // Native fragment navigation also notifies the discussion controller.
    if (link.hash==='#reader-discussion' || link.hash.startsWith('#note-')) return;
    if (link.target || !document.getElementById(link.hash.slice(1))) return;
    event.preventDefault();
    if (link.hasAttribute('data-step') && active && link.hash==='#'+active.closest('.og-step')!.id) go(link.hash.slice(1)+'-title');
    else if (link.hash==='#background' && background.open) go('evidence');
    else go(link.hash.slice(1));
  });
  document.addEventListener('keydown',event=>{
    if (event.key!=='Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (contribute?.open) {
      contribute.open=false;
      contribute.querySelector('summary')!.focus();
    } else if (active) go(active.closest('.og-step')!.id);
  });
  document.addEventListener('click',event=>{
    if (contribute?.open && event.target instanceof Node && !contribute.contains(event.target)) contribute.open=false;
  });
  window.addEventListener('oi-start-contribution',()=>go('reader-discussion'));
  window.addEventListener('oi-open-profile',()=>go('reader-discussion'),{capture:true});
  window.addEventListener('hashchange',()=>locate());
  locate(true);
  // A shared URL can load before fonts and diagrams have settled.
  const initialHash=location.hash;
  if (initialHash) window.addEventListener('load',()=>requestAnimationFrame(()=>{
    if (initialHash===location.hash) locate(true);
  }),{once:true});
  window.addEventListener('beforeprint',putBack);
  window.addEventListener('afterprint',()=>locate(true));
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
