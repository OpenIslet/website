import { action, el, sourceTypes, validLink, type Source } from './display';

export interface Reference extends Source { url:string }
export function normalizeLink(raw:string) {
  const value=raw.trim().replace(/^doi:\s*/i,'');
  if (/^10\.\d{4,9}\/\S+$/i.test(value)) return 'https://doi.org/'+value;
  return value;
}

export function sourceEditor(list:HTMLElement, add:HTMLButtonElement, changed:()=>void) {
  let counter=0;
  const rows=new Map<HTMLElement, {url:HTMLInputElement; type:HTMLSelectElement; label:HTMLInputElement}>();
  function update() {
    for (const {url} of rows.values()) url.setCustomValidity('');
    add.hidden=rows.size>=8;
    Array.from(rows.keys()).forEach((box,i)=>{
      box.querySelector('legend')!.textContent='Link '+(i+1);
      box.querySelector('button')!.setAttribute('aria-label','Remove link '+(i+1));
    });
  }
  function insert(ref?:Reference) {
    if (rows.size>=8) return;
    const box=el('fieldset');
    box.append(el('legend'));
    const url=el('input'), type=el('select'), label=el('input');
    url.maxLength=500;
    url.spellcheck=false;
    url.autocapitalize='off';
    url.inputMode='url';
    url.placeholder='https://… or 10.…';
    url.value=ref?.url || '';
    for (const [key,text] of Object.entries(sourceTypes)) type.add(new Option(text,key));
    type.value=ref?.type || 'paper';
    label.maxLength=100;
    label.placeholder='e.g. Supporting tables';
    label.value=ref?.label||'';
    const field=(name:string,input:HTMLInputElement|HTMLSelectElement)=>{
      const block=el('div'), l=el('label','',name);
      input.id=l.htmlFor='rd-src-'+(++counter);
      block.append(l,input);
      return block;
    };
    let manual=!!ref;
    type.onchange=()=>{manual=true;};
    url.oninput=()=>{
      url.setCustomValidity('');
      if (manual) return;
      const value=normalizeLink(url.value);
      if (/^https:\/\/(www\.)?(github\.com|gitlab\.com)\//i.test(value)) type.value='code';
      else if (/^https:\/\/(www\.)?(ebi\.ac\.uk|ncbi\.nlm\.nih\.gov\/(sra|geo)|zenodo\.org)/i.test(value)) type.value='data';
      else if (/^https:\/\/(doi\.org|pubmed\.ncbi\.nlm\.nih\.gov)\//i.test(value)) type.value='paper';
    };
    const line=el('div','rd-source-line');
    line.append(field('Type',type),field('Label (optional)',label));
    box.append(field('Public URL or DOI',url),line,action('Remove link',()=>{
      box.remove(); rows.delete(box); update(); changed(); add.focus();
    }));
    list.append(box);
    rows.set(box,{url,type,label});
    update();
    if (!ref) url.focus();
  }
  add.onclick=()=>insert();
  return {
    restore(refs:Reference[]) { rows.clear(); list.replaceChildren(); refs.forEach(insert); update(); },
    refs():Reference[] {
      return Array.from(rows.values(),r=>({url:r.url.value,type:r.type.value as Source['type'],label:r.label.value}));
    },
    validate() {
      const entries=Array.from(rows.values());
      for (const [index,{url,label}] of entries.entries()) {
        const value=normalizeLink(url.value);
        if (!value && !label.value.trim()) {
          if (!entries.slice(index+1).some(row=>row.url.value.trim())) continue;
          url.setCustomValidity('Add the missing link or remove this row, then check the citation numbers in your text.');
          url.reportValidity(); return false;
        }
        if (!validLink(value)) {
          url.setCustomValidity('Enter a public HTTPS address or a DOI, or remove this link.');
          url.reportValidity(); return false;
        }
      }
      return true;
    },
  };
}
