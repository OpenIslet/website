// Reorder existing elements so links, open claims and bound controls survive.
// Capture the editorial order before sorting, including non-numeric note lists.
function sortable(parent:HTMLElement) {
  const original=Array.from(parent.querySelectorAll<HTMLElement>(':scope > [data-impact-order]'));
  if (original.length<2) return [];
  const after=original[original.length-1].nextElementSibling;
  const byImpact=[...original].sort((a,b)=>Number(a.dataset.impactOrder)-Number(b.dataset.impactOrder));
  return [(impact:boolean)=>{
    for (const item of impact?byImpact:original) parent.insertBefore(item,after);
  }];
}

for (const register of document.querySelectorAll<HTMLElement>('.oc-register[data-impact]')) {
  const chain=register.closest('.og-chain')!;
  const control=register.querySelector<HTMLSelectElement>('.oi-sort')!;
  // Only siblings within each section move. The whole-step row has no order.
  const sections=register.querySelectorAll<HTMLElement>('.oc-side,.oc-notes');
  const groups=[register,...sections].flatMap(sortable);
  let sorted=false;
  function order(impact:boolean) {
    if (impact===sorted) return;
    sorted=impact;
    for (const update of groups) update(impact);
    register.closest('.og-step')!.toggleAttribute('data-ranked',impact);
    control.value=impact?'impact':'number';
  }
  control.addEventListener('change',()=>order(control.value==='impact'));
  control.hidden=false;
  new MutationObserver(()=>{
    if (chain.hasAttribute('data-hide-ai')) order(false);
  }).observe(chain,{attributeFilter:['data-hide-ai']});
}
