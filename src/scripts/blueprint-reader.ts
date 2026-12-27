// Fragment links are the contents list. Keep the original IDs, tables and
// links in the document, including when JavaScript is unavailable.
export function setupReader() {
  const root = document.querySelector<HTMLElement>('.blueprint-reader');
  const spec = root?.querySelector<HTMLDetailsElement>('#spec');
  if (!root || !spec) return;
  const links = [...root.querySelectorAll<HTMLAnchorElement>('#page-chapters a')];
  const chapters = links.map(link => {
    const id = link.hash.slice(1);
    const part = document.getElementById(id)!;
    return { link, id, part, section: part.closest<HTMLElement>('.specsec,.opentrack') ?? part };
  });
  const reader = setupSpecification(spec);
  const designButtons=[...root.querySelectorAll<HTMLButtonElement>('#design-options button')];
  const drawing=chapters.find(c=>c.id==='drawing')!;
  const isReference = root.dataset.family==='reference';
  function evidence(id: string) {
    root!.querySelectorAll<HTMLElement>('[data-evidence]').forEach(el => el.hidden = el.dataset.evidence !== id);
  }
  const selection = isReference ? 'openislet:reference-design-select' : 'openislet:open-design-select';
  window.addEventListener(selection, e => evidence((e as CustomEvent<{id:string}>).detail.id));
  evidence(isReference ? root.querySelector<HTMLButtonElement>('button[data-scen][aria-pressed=true]')?.dataset.scen ?? 'A'
    : root.querySelector<HTMLElement>('[data-access-plates]')?.dataset.selected ?? 'open-s');
  function open(scroll:boolean,focus=false) {
    let key = location.hash.slice(1);
    try {key=decodeURIComponent(key);} catch {}
    const target = document.getElementById(key);
    // Older links can name a drawing solely through the design query.
    const explicitDesign = !key && new URL(location.href).searchParams.has('design');
    const chapter = chapters.find(c=>target && c.section.contains(target)) ?? (explicitDesign ? drawing : chapters[0]);
    root!.dataset.reading = chapter.id;
    for (const button of designButtons) {
      const id = button.dataset.openScen ?? button.dataset.scen;
      const anchor = root!.querySelector<HTMLElement>('[data-evidence="'+id+'"]')?.dataset.rationale;
      if (chapter.part===spec && anchor) button.dataset.readDesign=anchor;
      else delete button.dataset.readDesign;
    }
    for (const c of chapters) {
      c.section.hidden = c !== chapter;
      if (c === chapter) c.link.setAttribute('aria-current','location');
      else c.link.removeAttribute('aria-current');
    }
    if (chapter.part===spec) {
      spec!.open=true;
      reader.show(target);
    } else spec!.open=false;
    if (!target || !chapter.section.contains(target)) return;
    for (let node:HTMLElement|null = target; node && node!==chapter.section; node=node.parentElement) {
      if(node instanceof HTMLDetailsElement) node.open=true;
    }
    // A direct chapter switch near the title keeps the design controls in place.
    const atTitle = window.scrollY < 4 && chapter.part===target;
    if(scroll && !atTitle) {
      const bar=root!.querySelector('.subnav')!.getBoundingClientRect().height;
      const top=window.scrollY+target.getBoundingClientRect().top-bar-10;
      window.scrollTo({top:Math.max(0,top),behavior:'instant'});
    }
    if(focus && chapter.part!==target) {
      if(!target.hasAttribute('tabindex')) target.tabIndex=-1;
      target.focus({preventScroll:true});
    }
  }
  const restore = () => open(true);
  window.addEventListener('hashchange',restore);
  function alignDocumentAnchor() {
    // Browser history can restore a scroll position from the previous chapter.
    // Recheck a specific passage after layout, leaving unanchored reading alone.
    const hash=location.hash;
    const target=document.getElementById(hash.slice(1));
    if (!target?.closest('.paper')) return;
    requestAnimationFrame(()=>{
      if (location.hash===hash) restore();
    });
  }
  window.addEventListener('popstate',()=>{
    open(false);
    alignDocumentAnchor();
  });
  window.addEventListener('blueprint:reveal',restore);
  window.addEventListener('blueprint:selection',()=>open(false));
  root.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!(e.target instanceof Element)) return;
    const link=e.target.closest('a');
    const hash=link?.getAttribute('href');
    if(!link || !hash?.startsWith('#') || link.hasAttribute('data-plate-tab')) return;
    const target=document.getElementById(hash.slice(1));
    if(!target || !chapters.some(c=>c.section.contains(target))) return;
    e.preventDefault();
    if(location.hash!==hash) history.pushState(null,'',hash);
    if (target.closest('[data-plate]')) window.dispatchEvent(new Event('blueprint:selection'));
    open(true,!link.closest('#page-chapters'));
    if(link.closest('#page-chapters') && root!.querySelector('.contents-trigger[aria-expanded=true]')){
      root!.querySelector<HTMLButtonElement>('.contents-trigger')?.focus({preventScroll:true});
    }
  });
  setupHistoryFilter(root);
  open(false);
  if(location.hash) {
    requestAnimationFrame(restore);
    const initialLink=location.href;
    document.fonts.ready.then(()=>{
      if (location.href===initialLink) alignDocumentAnchor();
    });
  }
}

function setupSpecification(spec:HTMLDetailsElement) {
  const paper=spec.querySelector<HTMLElement>('.paper')!;
  const toggle=spec.querySelector<HTMLButtonElement>('[data-full-spec]')!;
  const contents=[...spec.querySelectorAll<HTMLAnchorElement>('.toc ol a')];
  const chooser=spec.querySelector<HTMLSelectElement>('[data-select-chapter]')!;
  const turn=spec.querySelector<HTMLElement>('.spec-turn')!;
  const prev=turn.querySelector<HTMLAnchorElement>('[rel=prev]')!;
  const next=turn.querySelector<HTMLAnchorElement>('[rel=next]')!;
  chooser.replaceChildren(...contents.map(a=>new Option(a.textContent?.trim(),a.hash.slice(1))));
  const shortcuts=[...spec.querySelectorAll<HTMLAnchorElement>('.toc__jump a')];
  const jumps=document.createElement('optgroup');
  jumps.label='Jump to a design family';
  jumps.append(...shortcuts.map(a=>new Option(a.textContent?.trim(),a.hash.slice(1))));
  chooser.append(jumps);
  chooser.addEventListener('change',()=>[...contents,...shortcuts][chooser.selectedIndex]?.click());
  chooser.closest('label')!.hidden=false;
  // Standalone citation anchors directly before a heading belong with that heading.
  const groups = new Map<HTMLElement,string>();
  let current=contents[0].hash.slice(1);
  const pending:HTMLElement[]=[];
  for (const el of Array.from(paper.children) as HTMLElement[]) {
    if(el.matches('header')) continue;
    if(el.matches('a[id]:empty')) {pending.push(el); continue;}
    if(contents.some(item=>item.hash.slice(1)===el.id)) current=el.id;
    for(const a of pending) groups.set(a,current);
    pending.length=0;
    groups.set(el,current);
  }
  let full=false;
  let selected=contents[0].hash.slice(1);
  function draw() {
    for (const [el,id] of groups) el.classList.toggle('outside-chapter',!full && id!==selected);
    for (const a of contents) {
      if(!full && a.hash.slice(1)===selected) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    chooser.value=selected;
    turn.hidden=full;
    const i=chooser.selectedIndex;
    for(const [button,dest,label] of [[prev,contents[i-1],'← Previous'],[next,contents[i+1],'Next →']] as const){
      button.hidden=!dest;
      if(!dest) continue;
      button.href=dest.hash;
      button.textContent=label;
      button.setAttribute('aria-label',label+' · '+dest.textContent?.trim());
    }
    spec.toggleAttribute('data-full',full);
    toggle.textContent=full?'Read by chapter':'Show full text';
  }
  function show(target:HTMLElement|null) {
    const entry=[...groups].find(([node])=>target && node.contains(target));
    selected=entry?.[1] ?? contents[0].hash.slice(1);
    draw();
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{
    full=!full;
    draw();
    const active=document.getElementById(selected);
    if (active) active.scrollIntoView({block:'start',behavior:'instant'});
  });
  spec.querySelector('[data-print]')?.addEventListener('click',()=>window.print());
  let initial=false;
  const printDetails = [...spec.querySelectorAll<HTMLDetailsElement>('.citation,.spec-evidence')];
  let collapsed:HTMLDetailsElement[]=[];
  window.addEventListener('beforeprint',()=>{
    initial=spec.open;
    collapsed=printDetails.filter(node=>!node.open);
    for (const node of collapsed) node.open=true;
    spec.open=true;
  });
  window.addEventListener('afterprint',()=>{
    spec.open=initial;
    for (const node of collapsed) node.open=false;
  });
  return {show};
}

function setupHistoryFilter(root:HTMLElement) {
  const row=root.querySelector<HTMLElement>('.history-search')!;
  const input=row.querySelector('input')!;
  const older=root.querySelector<HTMLDetailsElement>('.cl__older');
  const changes=[...root.querySelectorAll<HTMLElement>('.cl__item')];
  const text=changes.map(li=>li.innerText.toLocaleLowerCase()+' '+(li.textContent??'').toLocaleLowerCase());
  let before=false;
  let searching=false;
  function update() {
    const term=input.value.trim().toLocaleLowerCase();
    if(older && !searching) before=older.open;
    searching=!!term;
    changes.forEach((el,i)=>el.hidden=!text[i].includes(term));
    if (older) {
      older.open=searching||before;
      older.hidden=!older.querySelector('.cl__item:not([hidden])');
      const summary=older.querySelector('summary')!;
      summary.textContent='Earlier changes ('+older.querySelectorAll('.cl__item:not([hidden])').length+')';
    }
    const count=changes.filter(li=>!li.hidden).length;
    row.querySelector('[role=status]')!.textContent=count?count+' of '+changes.length+' changes':'No changes found';
    row.querySelector('button')!.hidden=!input.value;
  }
  row.hidden=false;
  input.addEventListener('input',update);
  row.querySelector('button')!.addEventListener('click',()=>{input.value='';update();input.focus();});
  update();
}
