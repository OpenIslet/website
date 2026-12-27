for (const plate of document.querySelectorAll<HTMLElement>('.engineering:has(.plate-modes)')) {
  const modes = plate.querySelector<HTMLElement>('.plate-modes')!;
  const buttons = [...modes.querySelectorAll('button')];
  const notes = [...plate.querySelectorAll<HTMLDetailsElement>('.figure-notes details')];
  function setView(i:number) {
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    plate.dataset.show=i===0?'cell':'graft';
  }
  function read(i:number) {
    notes[i].open=true;
    setView(i===0?0:1);
  }
  notes.forEach((entry,i)=>entry.addEventListener('toggle',()=>{
    if(entry.open) setView(i===0?0:1);
  }));
  buttons.forEach((b,i)=>b.addEventListener('click',()=>read(i)));
  modes.hidden=false;
  setView(0);
  // Numbered links still resolve to their cited passages when opened separately.
  plate.querySelectorAll<SVGAElement>('svg a[data-spec]').forEach((pin,i)=>{
    pin.setAttribute('aria-label','Read note '+(i+1)+' on this drawing');
    pin.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      read(i);
      notes[i].querySelector('summary')?.focus({preventScroll:true});
      notes[i].scrollIntoView({block:'nearest'});
    });
  });
}

export {};
