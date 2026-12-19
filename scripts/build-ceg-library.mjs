// Project only public, reviewed fields into a static, offline-capable browser index.
// Usage: node scripts/build-ceg-library.mjs <public-graph.json> [<public/ceg>] [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const reportFields = 'key title pmid doi year journal authors url pmc_url additional_url doi_url graph_key status caution family_pmid source_depth design_tags hurdle_tags keywords paper_reference outcomes'.split(' ');
const endpointFields = 'id label text limit locator source_pmid status hurdles'.split(' ');
const withheld = new Set(['hold_edition','hold_notice','linked_report','scope_only']);
const described = new Set(['reviewed_extraction','narrowed_description','reviewed_description','later_edition_description']);
const series = new Set(['described','partial','hold_notice','linked_report','scope_only']);

function check(ok, message) {
  if (!ok) throw new Error('CEG library: ' + message);
}

function fields(record, names, arrays) {
  check(record && Object.keys(record).length === names.length, 'unexpected public fields');
  for (const key of names) {
    const value = record[key];
    if (key === 'outcomes') check(Array.isArray(value), 'missing outcomes');
    else if (arrays.includes(key)) check(Array.isArray(value) && value.every(s => typeof s === 'string'), 'invalid ' + key);
    else check(typeof value === 'string', 'invalid ' + key);
  }
}

// Count scoring publications once by PubMed ID, even if they report many findings.
export function scoringInGraph(artifacts, expectedCount, library) {
  const scoring = new Set(Object.keys(artifacts)
    .map(path => /^data\/extracted\/([1-9][0-9]*)\.json$/.exec(path)?.[1]).filter(Boolean));
  check(scoring.size === expectedCount && expectedCount > 0, 'scoring publication inventory changed');
  let linked = 0;
  const seen = new Set();
  for (const row of library) {
    if (!scoring.has(row.pmid)) continue;
    check(!seen.has(row.pmid), 'ambiguous scoring publication in bibliography');
    seen.add(row.pmid);
    if (row.graph_key) linked++;
  }
  check(seen.size === expectedCount, 'missing scoring publication in bibliography');
  return linked;
}

// The browser reads data only from this file. Keep its bytes deterministic for the sync check.
export function buildLibraryData(graph) {
  const rows = Array.isArray(graph) ? graph : graph?.literature?.records;
  check(Array.isArray(rows) && rows.length, 'expected a public literature array');
  const keys = new Set(), papers = new Set(), endpoints = new Set(), linked = new Set();
  for (const r of rows) {
    fields(r, reportFields, ['design_tags','hurdle_tags','keywords']);
    check(r.key && r.title && r.url && !keys.has(r.key), 'missing or repeated record ' + r.key);
    keys.add(r.key);
    check(['core','bibliography'].includes(r.status) || series.has(r.status), 'unknown report status');
    check(!!r.graph_key === (r.status !== 'bibliography') && !!r.outcomes.length === series.has(r.status), 'record scope ' + r.key);
    if (r.graph_key) {
      check(!linked.has(r.graph_key), 'repeated graph key');
      linked.add(r.graph_key);
      if (!Array.isArray(graph)) check(graph.studies?.[r.graph_key]?.queue_id === r.graph_key, 'missing study ' + r.key);
    }
    if (r.pmid) {
      check(/^\d+$/.test(r.pmid) && !papers.has(r.pmid), 'bad or duplicate PMID');
      papers.add(r.pmid);
    }
    for (const v of [r.url,r.pmc_url,r.additional_url,r.doi_url].filter(Boolean)) {
      const u = new URL(v);
      check(v.startsWith('https://') && u.protocol === 'https:' && !u.username && !u.password, 'unsafe source URL ' + r.key);
    }
    const hasText = r.outcomes.some(o => o.text), restricted = r.outcomes.some(o => !o.text);
    check(hasText === ['described','partial'].includes(r.status) && (r.status === 'partial') === (hasText && restricted), 'outcome visibility ' + r.key);
    for (const o of r.outcomes) {
      fields(o, endpointFields, ['hurdles']);
      check(o.id.startsWith(r.graph_key + ':E') && !endpoints.has(o.id) && /^\d+$/.test(o.source_pmid), 'invalid outcome ' + o.id);
      endpoints.add(o.id);
      check(o.hurdles.every(t => /^H[1-4]$/.test(t)), 'invalid hurdle');
      if (withheld.has(o.status)) {
        check(o.label === 'Outcome withheld' && !o.text && !o.locator && !o.hurdles.length && o.limit, 'restricted outcome ' + o.id);
      } else check(described.has(o.status) && o.text.trim(), 'missing outcome ' + o.id);
      if (!Array.isArray(graph)) {
        const node = graph.outcomes?.[o.id];
        check(node?.queue_id === r.graph_key && node?.review_status === o.status && (node.description ?? '') === o.text, 'inconsistent graph outcome ' + o.id);
      }
    }
  }
  for (const r of rows) if (r.family_pmid) check(papers.has(r.family_pmid), 'unresolved family ' + r.key);
  if (!Array.isArray(graph)) check(linked.size === Object.keys(graph.studies).length, 'unlisted graph record');
  const data = JSON.stringify(rows).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
  const source = 'const OPENISLET_CEG_LIBRARY = ' + data + ';\n';
  check(Buffer.byteLength(source) <= 20 * 1024 * 1024, 'static data exceeds the site size limit');
  return source;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).filter(x => x !== '--check');
  check(args.length >= 1 && args.length <= 2, 'provide a graph path and optional public/ceg directory');
  const dir = args[1] ?? fileURLToPath(new URL('../public/ceg/',import.meta.url));
  const file = join(dir, 'library-data.js');
  const compiled = buildLibraryData(JSON.parse(readFileSync(args[0],'utf8')));
  if (process.argv.includes('--check')) check(readFileSync(file,'utf8') === compiled, 'data differs from source');
  else writeFileSync(file, compiled);
  console.log('CEG library · ' + Buffer.byteLength(compiled) + ' bytes checked');
}
