// Client controls for /source and /source/<slug> recovery pages (served from 'self' to obey strict CSP).
(() => {
  async function copyText(text, button, doneLabel) {
    const orig = button.dataset.origLabel || button.textContent || 'Copy';
    button.dataset.origLabel = orig;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }
    const status = document.querySelector('[data-copy-status]');
    if (ok) {
      button.textContent = doneLabel;
      if (status) status.textContent = doneLabel;
      window.setTimeout(() => {
        button.textContent = orig;
      }, 2200);
    } else if (status) {
      status.textContent = 'Browser blocked clipboard copy — select the text box below and copy manually.';
    }
  }

  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-copy-target');
      const el = id ? document.getElementById(id) : null;
      const value = el ? ('value' in el ? el.value : el.textContent) || '' : '';
      const prefix = btn.getAttribute('data-copy-prefix') || '';
      if (value) void copyText(prefix + value, btn, btn.getAttribute('data-done-label') || 'Copied');
    });
  });

  document.querySelectorAll('[data-copy-value]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.getAttribute('data-copy-value') || '';
      if (value) void copyText(value, btn, btn.getAttribute('data-done-label') || 'Copied');
    });
  });

  const picker = document.getElementById('chunk-picker');
  if (picker instanceof HTMLSelectElement) {
    picker.addEventListener('change', () => {
      const url = new URL(window.location.href);
      // A latest-release alias may have moved since this section loaded.
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) url.pathname = new URL(canonical.href).pathname;
      url.searchParams.set('chunk', picker.value);
      window.location.assign(url.pathname + url.search);
    });
  }

  const filter = document.getElementById('source-filter');
  if (filter instanceof HTMLInputElement) {
    const items = Array.from(document.querySelectorAll('[data-source-item]'));
    const count = document.getElementById('source-count');
    const apply = () => {
      const q = filter.value.trim().toLowerCase();
      let visible = 0;
      for (const el of items) {
        const hay = el.getAttribute('data-haystack') || '';
        const show = !q || hay.includes(q);
        el.hidden = !show;
        if (show) visible++;
      }
      if (count) count.textContent = `${visible} of ${items.length} sources shown`;
    };
    filter.addEventListener('input', apply);
  }
})();
