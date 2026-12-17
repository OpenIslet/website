// Only this allowlisted projection enters the literature reader. The scoring corpus has its own builder.
import { foldLiterature } from '../src/core/literature-normalize.mjs';

export const graphPath = 'data/extracted/context_evidence_graph.json';
const reportFields = 'key title pmid doi year journal authors url pmc_url additional_url doi_url graph_key status caution family_pmid source_depth paper_reference'.split(' ');
const reportArrays = ['design_tags', 'hurdle_tags', 'keywords'];
const outcomeFields = 'id label text limit locator source_pmid status'.split(' ');
const reportStatuses = new Set(['described', 'partial', 'hold_notice', 'linked_report', 'scope_only']);
const readable = new Set(['reviewed_extraction', 'reviewed_description', 'narrowed_description', 'later_edition_description']);
const restricted = new Set(['hold_edition', 'hold_notice', 'linked_report', 'scope_only']);
const digits = /^[1-9][0-9]{0,11}$/;
const failed = message => { throw new Error('CEG literature: ' + message); };
const strings = (s) => typeof s === 'string' && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
function fieldsMatch(object, fields, arrays, other = []) {
  if (!object || Object.keys(object).length !== fields.length + arrays.length + other.length ||
      fields.some(k => !Object.hasOwn(object, k) || !strings(object[k])) ||
      arrays.some(k => !Object.hasOwn(object, k) || !Array.isArray(object[k]) || !object[k].every(strings)) ||
      other.some(k => !Object.hasOwn(object, k))) failed('unexpected public field or value');
}
function checkLink(s) {
  if (!s) return;
  const u = new URL(s);
  if (!s.startsWith('https://') || u.protocol !== 'https:' || !u.hostname || u.username || u.password || /[\r\n\t<>]/.test(s)) failed('invalid source URL');
}
function descriptiveOnly(entry) {
  return entry?.evidence_use === 'descriptive_only' &&
    ['cert_eligible','primary_certification_eligible','pooling_eligible','ranking_eligible','odds_eligible'].every(k => entry[k] === false);
}
function validateReport(r, graph, core, seen) {
  fieldsMatch(r, reportFields, reportArrays, ['outcomes']);
  if (!r.key.trim() || r.key.length > 180 || !r.url || !r.title.trim() || seen.keys.has(r.key) || !Array.isArray(r.outcomes)) failed('invalid or duplicate publication');
  seen.keys.add(r.key);
  for (const url of [r.url, r.pmc_url, r.additional_url, r.doi_url]) checkLink(url);
  if ((r.pmid && (!digits.test(r.pmid) || seen.pmids.has(r.pmid))) || (r.family_pmid && !digits.test(r.family_pmid))) failed('invalid publication ID');
  if (r.pmid) seen.pmids.add(r.pmid);
  if (!r.graph_key) {
    if (r.status !== 'bibliography' || r.outcomes.length) failed('unexpected evidence on bibliography record');
    return;
  }
  const study = graph.studies[r.graph_key];
  if (seen.graph.has(r.graph_key) || study?.queue_id !== r.graph_key || String(study.pmid || '') !== r.pmid) failed('study mismatch at ' + r.key);
  seen.graph.add(r.graph_key);
  if (Object.hasOwn(core.studies, r.graph_key)) {
    if (r.status !== 'core' || r.outcomes.length) failed('inconsistent core record');
    return;
  }
  if (!descriptiveOnly(study) || study.review_status !== r.status || study.title !== r.title ||
      study.family_pmid !== r.family_pmid || !reportStatuses.has(r.status) || !r.pmid || r.graph_key !== 'PMID:' + r.pmid ||
      r.outcomes.length !== study.outcomes_count || !r.outcomes.length) failed('report scope mismatch at ' + r.key);
  seen.reports++;
  let n = 0;
  for (const o of r.outcomes) {
    fieldsMatch(o, outcomeFields, ['hurdles']);
    const entry = graph.outcomes[o.id];
    if (!descriptiveOnly(entry) || entry.formal_effect !== null || entry.outcome_node_id !== o.id ||
        entry.endpoint_name !== o.label || entry.limits !== o.limit || entry.source_pin?.pmid !== o.source_pmid ||
        (entry.source_pin?.location ?? '') !== o.locator || seen.ids.has(o.id) || entry?.queue_id !== r.graph_key || entry.review_status !== o.status ||
        entry.quantitative_summary !== null || entry.description !== (o.text || null) || entry.source_pin?.source_type !== 'literature_report' ||
        o.hurdles.some(h => !/^H[1-4]$/.test(h)) || (o.source_pmid && !digits.test(o.source_pmid))) failed('inconsistent outcome at ' + o.id);
    seen.ids.add(o.id);
    if (readable.has(o.status)) {
      if (!o.text.trim() || !o.source_pmid) failed('missing finding or its source');
      seen.findings++;
      n++;
    } else if (!restricted.has(o.status) || o.text !== '' || o.locator !== '' || o.label !== 'Outcome withheld' || o.hurdles.length) failed('unexpected result on restricted endpoint');
  }
  const expected = n === r.outcomes.length ? 'described' : n > 0 ? 'partial' : r.outcomes[0].status;
  if (expected !== r.status) failed('review status mismatch at ' + r.key);
}
export function buildLiterature(graph, core, declaration, put) {
  const rows = graph.literature?.records;
  if (!Array.isArray(rows) || declaration?.path !== graphPath) failed('missing publication inventory');
  const seen = { keys: new Set(), pmids: new Set(), graph: new Set(), ids: new Set(), reports: 0, findings: 0 };
  for (const r of rows) validateReport(r, graph, core, seen);
  for (const r of rows) if (r.family_pmid && !seen.pmids.has(r.family_pmid)) failed('missing publication family');
  const counts = {
    studies: Object.keys(graph.studies).length, arms: Object.keys(graph.arms).length,
    outcomes: Object.keys(graph.outcomes).length, edges: graph.edges.length,
    publications: rows.length, reports: seen.reports, findings: seen.findings, restricted: seen.ids.size - seen.findings,
  };
  if (seen.graph.size !== counts.studies || seen.graph.size - counts.reports !== Object.keys(core.studies).length ||
      counts.outcomes !== seen.ids.size + Object.keys(core.outcomes).length ||
      Object.keys(counts).some(k => counts[k] !== declaration[k])) failed('inventory does not match science export');
  // Tiny catalog for exact lookups and pagination, flat searchable text for keyword queries only,
  // checked detail pages loaded on demand. Never read the entire graph in a Worker request.
  const index = [], terms = [];
  let part = [], bytes = 0, block = 0;
  const flush = () => {
    put('literature/part-' + block++ + '.json', part, { pretty: false });
    part = []; bytes = 0;
  };
  for (const r of rows.toSorted((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0)) {
    const size = Buffer.byteLength(JSON.stringify(r)) + 1;
    if (size > 12 * 1024) failed('report exceeds the response budget at ' + r.key);
    if (bytes + size > 96 * 1024) flush();
    const topics = [...new Set(r.outcomes.flatMap(x => x.hurdles))].sort();
    index.push([r.key, r.pmid, r.status, r.paper_reference, topics.join('|'), block, part.length]);
    const words = [r.key, r.graph_key, r.pmid, r.doi, r.title, r.journal, r.year, r.authors,
      ...r.keywords, ...r.design_tags, ...r.hurdle_tags, ...r.outcomes.flatMap(o => [o.id, o.label, o.text, o.source_pmid])];
    terms.push(foldLiterature(words.join(' ')));
    part.push(r);
    bytes += size;
  }
  if (part.length) flush();
  put('literature/index.json', { counts, index }, { pretty: false });
  put('literature/terms.txt', terms.join('\n'));
  return counts;
}
