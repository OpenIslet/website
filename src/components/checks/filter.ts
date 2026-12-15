const root = document.querySelector<HTMLElement>('.checks')!;
const bar = root.querySelector<HTMLElement>('#find')!;
const text = bar.querySelector<HTMLInputElement>('#keyword')!;
const status = bar.querySelector<HTMLSelectElement>('#status')!;
const arm = bar.querySelector<HTMLSelectElement>('#design')!;
const result = bar.querySelector<HTMLElement>('.results')!;
const feedback = result.querySelector<HTMLElement>('[role=status]')!;
const clear = result.querySelector<HTMLButtonElement>('button')!;
const records = Array.from(root.querySelectorAll<HTMLElement>('[data-claim]')).map(el=>({
  el, search: (el.textContent || '').toLowerCase().replace(/\s+/g,' '),
  arms: (el.dataset.arms || '').split(' '),
}));
const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-records]'));
const nav = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[data-section]'));
const targets = nav.map(a=>document.getElementById(a.hash.slice(1))!);
let pending = false;
function indicate() {
  pending = false;
  const visible = targets.filter(el=>!el.hidden && el.getBoundingClientRect().top<innerHeight*.38);
  const current = visible.at(-1) ?? targets.find(t=>!t.hidden);
  nav.forEach((a,i) => {
    if (targets[i]===current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',()=>{
  if (!pending) requestAnimationFrame(indicate);
  pending = true;
},{passive:true});

function filter() {
  const words = text.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const active = Boolean(words.length || arm.value || status.value);
  let count = 0;
  for (const row of records) {
    row.el.hidden = !words.every(word => row.search.includes(word)) ||
      Boolean(status.value && status.value!==row.el.dataset.status) ||
      Boolean(arm.value && !row.arms.includes(arm.value));
    if (!row.el.hidden) count++;
  }
  sections.forEach(el => { el.hidden = !el.querySelector('[data-claim]:not([hidden])'); });
  root.querySelectorAll<HTMLElement>('[data-context]').forEach(el => {el.hidden = active;});
  root.querySelector<HTMLElement>('.total')!.hidden = active;
  result.hidden = !active;
  feedback.textContent = count ? count + ' of ' + records.length + ' records shown' : 'No matches. Try another term or clear the filters.';
  indicate();
}
function reset() {
  text.value = status.value = arm.value = '';
  filter();
}
bar.addEventListener('input', filter);
bar.addEventListener('change', filter);
clear.addEventListener('click', () => {reset();text.focus();});

// A direct record link must always reveal its target, including when filters hid it.
function reveal(hash: string) {
  const target = document.getElementById(hash.slice(1));
  if (!target || !root.contains(target)) return;
  if (target.closest('[hidden]')) reset();
  const detail = target.matches('[data-claim]') ? target.querySelector('details') : target.closest('details');
  if (detail) detail.open = true;
  target.scrollIntoView({block:'start'});
  if (target === bar) text.focus({preventScroll:true});
}
document.addEventListener('click', e=>{
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  if (a.hasAttribute('data-return-search')) {
    // Native fragment navigation clears focus. Let hashchange focus search
    // after navigation, or handle a repeat visit here when the hash is unchanged.
    if (location.hash !== a.hash) return;
    e.preventDefault();
  } else if (a.closest('.sections') && !result.hidden) reset();
  reveal(a.hash);
});
window.addEventListener('hashchange',()=>reveal(location.hash));
bar.hidden = false;
root.querySelector<HTMLElement>('[data-return-search]')!.hidden=false;
filter();
if (location.hash) reveal(location.hash);
export {};
