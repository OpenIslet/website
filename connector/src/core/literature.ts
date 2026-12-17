import { problem, type Answer } from './answer';
import { type Bundle, BundleError } from './bundle';
import { foldLiterature } from './literature-normalize.mjs';

export const LITERATURE_SCOPES = ['all', 'graph', 'descriptive', 'core', 'bibliography'] as const;
type LibraryEntry = [key: string, pmid: string, status: string, reference: string, topics: string, block: number, slot: number];
export interface LiteratureIndex {
  counts: { publications: number; studies: number; reports: number; findings: number; restricted: number };
  index: LibraryEntry[];
}
interface Publication {
  key: string; pmid: string; title: string; status: string; graph_key: string;
  year: string; url: string; pmc_url: string; doi_url: string; additional_url: string;
  caution: string; family_pmid: string; source_depth: string;
  outcomes: Array<{ id: string; label: string; text: string; limit: string;
    source_pmid: string; locator: string; status: string; hurdles: string[] }>;
}
interface Options {
  scope?: typeof LITERATURE_SCOPES[number]; query?: string; key?: string;
  pmid?: string; reference?: number; hurdle?: string; cursor?: string; limit?: number;
}
const encoder = new TextEncoder();
const source = (value: string) => value.replace(/[\r\n\t]/g, ' ').replace(/[\\*_\u0060<>\[\]#|~]/g, '\\$&');
const link = (name: string, url: string) => url ? '[' + name + '](<' + url + '>)' : '';

function describe(r: Publication) {
  const links = [link('Source', r.url), link('DOI', r.doi_url), link('PMC', r.pmc_url), link('Article', r.additional_url)].filter(Boolean);
  const lines = [
    '### ' + source(r.title),
    [source(r.key), source(r.year), r.pmid && 'PMID ' + r.pmid, source(r.status), source(r.source_depth), ...links].filter(Boolean).join(' · '),
  ];
  if (r.caution) lines.push('**Caution** · ' + source(r.caution));
  if (r.family_pmid && r.family_pmid !== r.pmid) lines.push('Related report family · PMID ' + r.family_pmid);
  if (r.status === 'core') lines.push('Use get_study with ' + source(r.pmid || r.graph_key) + ' to read the core outcomes.');
  if (r.status === 'bibliography') lines.push('Citation only. No findings are supplied for this record.');
  for (const o of r.outcomes) {
    const citation = o.source_pmid ? link('PMID ' + o.source_pmid, 'https://pubmed.ncbi.nlm.nih.gov/' + o.source_pmid + '/') : '';
    lines.push('- ' + [source(o.id), o.hurdles.join(', '),
      o.text ? source(o.text) : 'Result withheld (' + source(o.status) + ')',
      o.limit && 'Limits · ' + source(o.limit), source(o.locator), citation,
    ].filter(Boolean).join(' · '));
  }
  return lines.join('\n\n');
}

// Bind each page to the same request and immutable data fingerprint, even for the mutable draft.
async function token(binding: string, offset: number) {
  const raw = await crypto.subtle.digest('SHA-256', encoder.encode(binding + ':' + offset));
  return offset + '.' + Array.from(new Uint8Array(raw), x => x.toString(16).padStart(2, '0')).join('');
}

export async function searchLiterature(bundle: Bundle, options: Options): Promise<Answer> {
  const meta = await bundle.meta();
  if (!meta.files.some(f => f.path === 'literature/index.json')) {
    return problem('This snapshot has no literature index.', ['Use search_studies for its core records or select a snapshot with a literature index.']);
  }
  const { scope = 'all', pmid, key, reference, hurdle, cursor, limit = 5 } = options;
  const words = [...new Set(foldLiterature(options.query ?? '').split(' ').filter(Boolean))];
  if (words.length > 16 || (options.query && !words.length)) {
    return problem('Use one to sixteen search terms.', ['Leave query out to browse all matching records.']);
  }
  const binding = JSON.stringify([meta.id, meta.fingerprint, words, scope, pmid, key, reference, hurdle, limit]);
  const offset = cursor ? Number(cursor.split('.')[0]) : 0;
  if (cursor && cursor !== await token(binding, offset)) {
    return problem('The page does not match this query or snapshot.', ['Repeat the original search without a cursor.']);
  }
  const { counts, index } = await bundle.literatureIndex();
  const terms = words.length ? await bundle.literatureTerms() : null;
  if (index.length !== counts.publications || (terms && terms.length !== index.length)) throw new BundleError('Literature index mismatch.');
  const matchesTerms = (i: number) => {
    if (!terms) return true;
    const line = terms.row(i);
    return words.every(w => line.includes(w));
  };
  const matches = index.filter(([id, pubmed, status, ref, topics], i) =>
    (!reference || String(reference) === ref) && (!pmid || pubmed === pmid) && (!key || id === key) &&
    (!hurdle || topics.split('|').includes(hurdle)) &&
    (scope === 'all' || status === scope || (scope === 'graph' && status !== 'bibliography') ||
      (scope === 'descriptive' && status !== 'bibliography' && status !== 'core')) &&
    matchesTerms(i));
  const results: Publication[] = [], body: string[] = [];
  let size = 0;
  for (const [id, pubmed, status, , , block, slot] of matches.slice(offset, offset + limit)) {
    const rows = await bundle.json<Publication[]>('literature/part-' + block + '.json');
    const r = rows[slot];
    if (!r || r.key !== id || r.pmid !== pubmed || r.status !== status) throw new BundleError('Literature page mismatch.');
    const markdown = describe(r);
    const bytes = encoder.encode(JSON.stringify(r)).length + encoder.encode(JSON.stringify(markdown)).length;
    if (size + bytes > 60 * 1024) {
      if (!results.length) throw new BundleError('Publication exceeds the response budget.');
      break;
    }
    size += bytes;
    results.push(r);
    body.push(markdown);
  }
  const total = matches.length, end = offset + results.length;
  const next_cursor = end < total ? await token(binding, end) : null;
  if (next_cursor) body.push('For more results repeat the search with cursor ' + next_cursor + '.');
  return {
    summary: total ? 'Showing records ' + (offset + 1) + '–' + end + ' of ' + total + ' matching publications.' : 'No matching publication. Try fewer search terms or remove a filter.',
    body: body.join('\n\n'),
    data: { total, offset, next_cursor, results, counts, fingerprint: meta.fingerprint, evidence_use: 'discovery_only',
      ranking_eligible: false, pooling_eligible: false, odds_eligible: false, cert_eligible: false, primary_certification_eligible: false },
    notes: [
      'Publications may share participants. Topic tags aid discovery. Descriptive results have no weight in scores, pooled estimates or odds.',
      'Check the cited source and caveats. A source link may lead to a paywall or a related edition.',
    ],
  };
}
