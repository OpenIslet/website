const walk = document.querySelector('.theory .walk');
const steps = Array.from(walk.querySelectorAll('details'));
const controls = walk.querySelector('.step-links');
const prev = walk.querySelector('[data-prev]');
const next = walk.querySelector('[data-next]');
const position = walk.querySelector('[data-position]');
const choices = document.querySelectorAll('.theory .step-links a, .theory .map svg a');
let current = 0;
function showStep() {
  const bounds = walk.getBoundingClientRect();
  const sideBySide = !matchMedia('(max-width:53rem)').matches;
  const frame = document.querySelector('.theory .map .active')?.getBoundingClientRect();
  const clipped = sideBySide && frame && (frame.top < 0 || frame.bottom > innerHeight);
  if (bounds.top < 0 || bounds.bottom > innerHeight || clipped) {
    const region = sideBySide ? walk.closest('.reading') : walk;
    region.scrollIntoView({block: 'start'});
  }
}
function selectStep(index, navigate = false) {
  if (!steps[index]) return;
  current = index;
  const hash = '#' + steps[index].id;
  for (const step of steps) step.open = step === steps[index];
  choices.forEach(link => {
    const selected = link.getAttribute('href') === hash;
    if (selected) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
    link.querySelector('rect')?.classList.toggle('active', selected);
  });
  prev.disabled = index === 0;
  next.disabled = index === steps.length - 1;
  position.textContent = 'Step ' + (index+1) + ' of ' + steps.length;
  if (navigate) {
    history.replaceState(history.state, '', hash);
    showStep();
  }
}
choices.forEach(link => link.addEventListener('click', event => {
  if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  selectStep(steps.findIndex(step => '#'+step.id === link.getAttribute('href')), true);
}));
prev.addEventListener('click', () => selectStep(current-1, true));
next.addEventListener('click', () => selectStep(current+1, true));
controls.hidden = false;
walk.querySelector('.turn').hidden = false;
walk.classList.add('guided');
selectStep(0);
function reveal() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement && target.closest('.theory')) {
    const index = steps.indexOf(target);
    if (index >= 0) selectStep(index);
    else target.open = true;
    if (index >= 0) requestAnimationFrame(showStep);
    else requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
}
window.addEventListener('hashchange', reveal);
reveal();
const copy = document.querySelector('.theory [data-copy]');
const text = document.querySelector('.theory .citation');
const message = document.querySelector('.theory [role=status]');
if (copy && text && message) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.innerText);
      message.textContent = 'Citation copied.';
    } catch {
      window.getSelection()?.selectAllChildren(text);
      message.textContent = 'Citation selected. Use Copy on your device.';
    }
  });
}
