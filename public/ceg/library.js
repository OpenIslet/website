// The public index is loaded as a sibling script so a saved copy works without a server.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const count = n => n.toLocaleString('en-US');
  const plural = (n, word) => count(n) + ' ' + word + (n === 1 ? '' : 's');
  const normal = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/β/g,'beta').replace(/α/g,'alpha').replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,' ').trim();
  const article = r => r.pmc_url || r.additional_url;
  const topics = {H1:'Function', H2:'Rejection', H3:'Autoimmunity', H4:'Oxygen and safety'};
  const depth = {
    abstract_only:'Abstract', abstract_plus_ctgov:'Abstract and trial registry',
    fulltext_pmc_xml_and_tables:'Full text with tables', fulltext_pmc_xml_no_tables:'Full text without indexed tables'
  };
  const type = {
    core:'Core graph', bibliography:'Bibliography', described:'Report', partial:'Partly withheld',
    hold_notice:'Notice under review', linked_report:'Related report', scope_only:'Scope only'
  };
  const state = ['access','topic','design','status'];
  const labels = [
    ['all','All sources'],['graph','In the graph'],['core','Core records'],
    ['review','Report collection'],['summaries','With summaries'],['paper','Paper references']
  ];
  const PAGE = 12;
  let collection = 'all', page = 0, items, results, pmids, collectionButtons, ids, byCollection;
  const keys = row => {
    const words = [row.title, row.key, row.graph_key, row.pmid, row.doi, row.year, row.journal, row.authors,
      row.url, row.pmc_url, ...row.keywords, ...row.design_tags, ...row.hurdle_tags];
    for (const o of row.outcomes) {
      words.push(o.id);
      if (o.text) words.push(o.label, o.text, o.source_pmid, ...o.hurdles);
    }
    return normal(words.join(' '));
  };
  function index(row) {
    const findings = row.outcomes.filter(o => o.text), held = row.outcomes.length - findings.length;
    const subject = new Set();
    for (const o of findings) {
      if (o.hurdles.length) for (const id of o.hurdles) subject.add(id);
      else subject.add('background');
    }
    const order = (findings.length ? 6 : row.graph_key ? 3 : 0) + (row.pmc_url ? 2 : row.additional_url ? 1 : 0);
    return {row, count:findings.length, held, subject, order, search:keys(row)};
  }
  function collections() {
    byCollection = {
      all:items, graph:items.filter(i => i.row.graph_key), core:items.filter(i => i.row.status === 'core'),
      review:items.filter(i => i.row.outcomes.length), summaries:items.filter(i => i.count),
      paper:items.filter(i => i.row.paper_reference)
    };
    collectionButtons = new Map();
    for (const [id, label] of labels) {
      const button = node('button',label);
      button.type = 'button';
      button.dataset.collection = id;
      button.append(node('span',count(byCollection[id].length)));
      button.addEventListener('click', () => {
        collection = id;
        if (id === 'paper') $('sort').value = 'ref';
        else if ($('sort').value === 'ref') $('sort').value = 'access';
        filter();
      });
      $('collections').append(button);
      collectionButtons.set(id,button);
    }
  }
  function collectionHelp() {
    const n = id => count(byCollection[id].length);
    const readings = byCollection.review.reduce((v, x) => v + x.count, 0);
    const held = byCollection.review.reduce((v, x) => v + x.held, 0);
    return {
      all:'The bibliography includes ' + n('graph') + ' graph records. Explore ' + count(readings) + ' descriptive findings and ' + count(items.filter(i => article(i.row)).length) + ' sources with a PMC or other article link.',
      graph:'The graph contains ' + n('core') + ' core records and ' + n('review') + ' literature reports. Several records may describe the same study.',
      core:'The graph contains structured outcomes for these sources. Open the cited source or use the record key to find the data in the graph.',
      review:'This collection adds ' + n('review') + ' reports to the core graph. ' + n('summaries') + ' contain descriptive findings. The remaining records retain citations and reasons for withholding outcomes.',
      summaries:count(readings) + ' descriptive findings across ' + n('summaries') + ' reports. The full report collection also identifies ' + held + ' withheld outcomes.',
      paper:'Sources cited in the Context–Evidence Graph paper. Each reference number matches the bibliography in the PDF.'
    }[collection];
  }
  function queryFor(q) {
    let value = normal(q);
    if (!value) return () => true;
    const pm = value.match(/^(?:https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/|pmid\s*:?\s*)(\d+)\/?(?:[?#].*)?$/) ||
      value.match(/^(\d{5,9})$/);
    if (pm) {
      const id = pm[1];
      if (pmids.has(id)) return i => i.row.pmid === id;
      return i => i.row.outcomes.some(o => o.source_pmid === id);
    }
    const ref = value.match(/^(?:ref(?:erence)?\s*:?\s*|\[)(\d+)\]?$/);
    if (ref) return i => i.row.paper_reference === ref[1];
    const doi = value.match(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi\s*:?\s*)?(10\.\d{4,9}\/\S+)$/);
    if (doi) {
      let target = doi[1];
      try { target = decodeURIComponent(target); } catch { /* retain the supplied identifier */ }
      return i => normal(i.row.doi) === target || normal(i.row.doi) === doi[1];
    }
    if (ids.has(value)) return i => ids.get(value) === i;
    const words = value.split(' ');
    return i => words.every(w => i.search.includes(w));
  }
  function filter() {
    const match = queryFor($('q').value);
    const [access, topic, design, status] = state.map(id => $(id).value);
    const active = state.filter(id => $(id).value).length;
    $('active').textContent = active ? '(' + active + ')' : '';
    for (const [id,button] of collectionButtons) button.setAttribute('aria-pressed',String(id === collection));
    results = byCollection[collection].filter(i => {
      const r = i.row;
      if (access === 'pmc' && !r.pmc_url || access === 'other' && !r.additional_url ||
          access === 'article' && !article(r) || access === 'none' && article(r)) return false;
      if (topic && !i.subject.has(topic)) return false;
      if (design && !r.design_tags.includes(design)) return false;
      if (status && !(status === 'restricted' ? i.held : r.status === status)) return false;
      return match(i);
    });
    const sort = $('sort').value;
    const newest = (a,b) => (+b.row.year||0) - (+a.row.year||0);
    if (sort === 'access') results.sort((a,b) => b.order - a.order || newest(a,b));
    if (sort === 'new') results.sort(newest);
    if (sort === 'old') results.sort((a,b) => (+a.row.year||9999) - (+b.row.year||9999));
    if (sort === 'az') results.sort((a,b) => a.row.title.localeCompare(b.row.title,'en'));
    if (sort === 'ref') results.sort((a,b) => (+a.row.paper_reference||9999) - (+b.row.paper_reference||9999));
    page = 0;
    render();
  }
  function external(url, label, cls) {
    const a = node('a',label,cls);
    if (!url.startsWith('https://')) throw new Error('Invalid source');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  function local(key, text) {
    const a = node('a',text,'record');
    a.href = '#' + key;
    a.addEventListener('click', e => {
      if (location.hash === a.hash && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        jump();
      }
    });
    return a;
  }
  function routes(r) {
    const box = node('div',null,'links routes');
    const seen = new Set();
    function add(url,label,primary = false) {
      if (!url || seen.has(url)) return;
      seen.add(url);
      box.append(external(url,label,primary ? 'article external' : 'external'));
    }
    const latest = r.outcomes.find(o => o.text && o.source_pmid !== r.pmid);
    if (latest) add('https://pubmed.ncbi.nlm.nih.gov/' + latest.source_pmid + '/','Journal report',true);
    if (r.pmc_url) add(r.pmc_url,'Full text · PMC',true);
    if (r.additional_url && r.additional_url === r.doi_url) add(r.additional_url,'Publisher · DOI',true);
    else if (r.additional_url)
      add(r.additional_url,/\.pdf(?:$|[?#])|\/pdf\b|download_pdf/i.test(r.additional_url) ? 'Article PDF' : 'Article link',true);
    add(r.url,r.pmid ? 'PubMed' : r.doi_url === r.url ? 'DOI' : 'Source');
    add(r.doi_url,'DOI');
    if (r.family_pmid && r.family_pmid !== r.pmid) box.append(local('pmid='+r.family_pmid,'Preferred report '+r.family_pmid));
    box.append(local('key='+encodeURIComponent(r.key),'Record link'));
    return box;
  }
  function outcome(o, r) {
    const block = node('div', null, 'outcome' + (o.text ? '' : ' missing'));
    const about = o.hurdles.map(code => code + ' ' + topics[code]);
    block.append(node('h4',[o.label,...about].join(' · ')));
    if (o.text) block.append(node('p',o.text));
    if (o.limit) block.append(node('p',o.limit,'limits'));
    const meta = node('p', [o.id,o.locator].filter(Boolean).join(' · '),'where');
    if (o.source_pmid && o.source_pmid !== r.pmid) {
      const caption = o.status === 'linked_report' ? 'Preferred report' : 'Journal source';
      meta.append(' · ',external('https://pubmed.ncbi.nlm.nih.gov/'+o.source_pmid+'/',caption+' · PMID '+o.source_pmid));
    }
    block.append(meta);
    return block;
  }
  function record(i) {
    const r = i.row;
    const card = node('article');
    card.dataset.key = r.key;
    const meta = node('div',null,'row meta');
    const badge = i.held ? 'warn' : i.count ? 'review' : r.graph_key ? 'core' : '';
    meta.append(node('span',[r.year,r.journal,r.pmid && 'PMID '+r.pmid,r.paper_reference && 'Reference '+r.paper_reference].filter(Boolean).join(' · ')),node('span',type[r.status],'kind '+badge));
    const title = node('h3');
    title.append(external(article(r) || r.url,r.title));
    card.append(meta,title);
    if (r.authors) {
      const authors = r.authors.split(' | ');
      card.append(node('p',authors.slice(0,3).join(' · ')+(authors.length > 3 ? ' and others' : ''),'byline'));
    }
    if (r.caution) card.append(node('p',r.caution,'notice'));
    card.append(routes(r));
    const details = node('details',null,'reading');
    const caption = [i.count ? plural(i.count,'finding') : '',i.held ? count(i.held)+' withheld' : ''].filter(Boolean).join(' · ');
    details.append(node('summary',caption || 'Source details'));
    if (r.outcomes.length) details.classList.add('with-outcomes');
    const info = node('div',null,'about');
    info.append(node('p',[r.graph_key ? 'Graph key '+r.graph_key : 'Library key '+r.key, r.doi && 'DOI '+r.doi].filter(Boolean).join(' · '),'identifier'));
    if (r.outcomes.length) {
      const linkedPmids = [...new Set(r.outcomes.filter(o => o.text && o.source_pmid && o.source_pmid !== r.pmid).map(o => o.source_pmid))];
      const note = i.count ? ' Descriptive findings carry no weight in success estimates.' : '';
      const linkedNote = linkedPmids.length
        ? ' This record and its saved citation are for ' + (r.pmid ? 'PMID ' + r.pmid : r.key) + ' (' + depth[r.source_depth] + '). The findings below cite linked journal report ' + linkedPmids.map(p => 'PMID ' + p).join(', ') + ' — use the journal link to cite them.'
        : 'Material reviewed · ' + depth[r.source_depth] + '.';
      info.append(node('p', linkedNote.trim() + note));
    }
    if (r.status === 'core') {
      const link = external('https://github.com/openislet/openislet/blob/main/data/extracted/context_evidence_graph.json','Open graph data');
      const line = node('p','Look up '+r.graph_key+' for the structured record. ');
      line.append(link);
      info.append(line);
    }
    if (r.authors) info.append(node('p','Indexed authors · '+r.authors.split(' | ').join(' · ')));
    if (r.design_tags.length) info.append(node('p','Search tags · '+r.design_tags.map(designName).join(', ')));
    if (r.keywords.length) info.append(node('p','Keywords · '+r.keywords.join(', ')));
    details.append(info);
    for (const o of r.outcomes) details.append(outcome(o,r));
    if (results.length === 1) details.open = true;
    details.addEventListener('toggle', updateToggle);
    card.append(details);
    return card;
  }
  function updateToggle() {
    const nodes = [...$('list').querySelectorAll('.with-outcomes')];
    const all = nodes.every(n => n.open);
    $('open').hidden = !nodes.length;
    $('open').textContent = all ? 'Collapse outcomes' : 'Expand outcomes';
    $('open').setAttribute('aria-expanded',String(all));
  }
  function render() {
    const start = page * PAGE, n = results.length;
    const subset = results.slice(start,start+PAGE);
    $('list').replaceChildren(...subset.map(record));
    $('matches').textContent = plural(n,'record');
    const topic = $('topic').value;
    const topicTotal = topic && results.reduce((t,i) => t+i.row.outcomes.filter(o => o.text && (topic === 'background' ? !o.hurdles.length : o.hurdles.includes(topic))).length,0);
    $('scope').textContent = topic ? plural(topicTotal,'finding') + ' tagged for this topic. Expand a report to see all its outcomes together.' : collectionHelp();
    $('range').textContent = n ? 'Showing ' + count(start+1) + '–' + count(start+subset.length) + ' of ' + count(n) : '';
    $('prev').disabled = page === 0;
    $('next').disabled = start + PAGE >= n;
    $('page').textContent = count(page + 1) + ' / ' + count(Math.ceil(n/PAGE));
    $('page').parentElement.hidden = n <= PAGE;
    $('export').disabled = !n;
    if (!n) {
      const help = node('div',null,'empty');
      const clear = node('button','Clear search and filters');
      clear.type='button';
      clear.addEventListener('click',reset);
      help.append(node('h3','No records match this search'),node('p','Try fewer terms or a different collection. Finding topics apply only to reports with summaries.'),clear);
      $('list').append(help);
    }
    updateToggle();
  }
  function designName(tag) { return tag === 'all_open' ? 'All Open designs (general)' : tag; }
  function ris(rows) {
    const line = (tag,v) => v ? tag+'  - '+v.replace(/[\r\n\u2028\u2029]+/g,' ').trim()+'\r\n' : '';
    return rows.map(({row:r}) => line('TY',r.pmid ? 'JOUR' : 'GEN') + line('TI',r.title) +
      r.authors.split(' | ').map(a => line('AU',a)).join('') + line('PY',r.year) + line('JO',r.journal) +
      line('DO',r.doi) + line('AN',r.pmid) + line('UR',r.url) + line('L2',article(r)) +
      line('N1',r.caution) + 'ER  -\r\n\r\n').join('');
  }
  function save() {
    const url = URL.createObjectURL(new Blob([ris(results)], {type:'application/x-research-info-systems'}));
    const a = node('a');
    a.download = 'openislet-references.ris';
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
  }
  function choose(query) {
    for (const key of state) $(key).value = '';
    $('sort').value = 'access';
    collection = 'all';
    $('q').value = query;
    filter();
  }
  function reset() {
    choose('');
    $('q').focus();
  }
  function jump(initial = false) {
    if (location.hash === '#q') return;
    const args = new URLSearchParams(location.hash.slice(1) || location.search);
    const q = args.get('key') || (args.get('pmid') ? 'PMID:'+args.get('pmid') : '') ||
      (args.get('ref') ? 'ref:'+args.get('ref') : '') || args.get('q') || '';
    choose(q.slice(0,500));
    if (!initial || q) $('matches').focus();
  }
  function init() {
    $('load').hidden = false;
    items = OPENISLET_CEG_LIBRARY.map(index);
    pmids = new Set(items.map(i => i.row.pmid).filter(Boolean));
    ids = new Map();
    for (const i of items) {
      ids.set(normal(i.row.key), i);
      if (i.row.graph_key) ids.set(normal(i.row.graph_key), i);
      for (const o of i.row.outcomes) ids.set(normal(o.id), i);
    }
    for (const tag of [...new Set(items.flatMap(i => i.row.design_tags))].sort()) $('design').add(new Option(designName(tag),tag));
    collections();
    $('more').open = !matchMedia('(max-width:58em)').matches;
    $('q').disabled = $('reset').disabled = false;
    $('q').addEventListener('input',filter);
    $('reset').addEventListener('click',reset);
    $('export').addEventListener('click',save);
    for (const id of [...state,'sort']) $(id).addEventListener('change',filter);
    for (const [id,n] of [['prev',-1],['next',1]]) {
      $(id).addEventListener('click',() => { page += n; render(); $('matches').focus(); });
    }
    $('open').addEventListener('click',() => {
      const open = $('open').getAttribute('aria-expanded') !== 'true';
      for (const el of $('list').querySelectorAll('.with-outcomes')) el.open = open;
      updateToggle();
    });
    window.addEventListener('hashchange',() => jump());
    $('load').hidden = true;
    $('workspace').hidden = false;
    jump(true);
  }
  try { init(); }
  catch {
    $('workspace').hidden = true;
    $('load').hidden = false;
    $('load').textContent = 'The library could not load. Refresh the page or use the graph data link below.';
    $('load').setAttribute('role','alert');
  }
})();
