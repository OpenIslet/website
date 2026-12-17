// Bounded MCP discovery and reading over the shared, verified OpenIslet public release catalog.
// Strictly preserves the zero-inline-third-party-quote invariant (study_record_via_ceg files redirect to search_studies / get_study)
// and reads only precomputed <= 24 KiB chunks so large single-line JSON files never cause whole-file Worker reads.
import { type Answer, type Config, md, problem } from './answer';
import type { Bundle } from './bundle';
import type { RepoCatalogEntry } from './types';

const DEFAULT_ORIGIN = 'https://openislet.org';
const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/OpenIslet/openislet/main';

export const REPO_KINDS = [
  'doc',
  'protocol',
  'verification',
  'portfolio',
  'atlas',
  'construct',
  'graveyard',
  'extracted_summary',
  'schema',
  'structure_note',
  'script',
  'test',
  'omics',
  'evidence_graph',
  'structure_binary',
  'manifest',
] as const;

function originOf(config: Config): string {
  return (config.siteOrigin || DEFAULT_ORIGIN).replace(/\/+$/, '');
}

function urlsFor(origin: string, generation: string | null, entry: RepoCatalogEntry, chunk?: number) {
  const gen = generation ?? 'latest';
  // Never emit mutable GitHub /main/ as a "pinned" raw URL: if the raw file is not shipped in R2, pinned_raw_url is null while latest_raw_url still points to main.
  const pinnedRaw = entry.shipped_in_r2 ? `${origin}/files/${gen}/${entry.path}` : null;
  const latestRaw = entry.shipped_in_r2 ? `${origin}/files/latest/${entry.path}` : `${GITHUB_RAW_BASE}/${entry.path}`;
  const chunkSuffix = typeof chunk === 'number' && Number.isInteger(chunk) && chunk >= 0 ? `?chunk=${chunk}` : '';
  const pinnedSource = entry.access_mode === 'openislet_source' ? `${origin}/source/${gen}/${entry.slug}${chunkSuffix}` : null;
  const latestSource = entry.access_mode === 'openislet_source' ? `${origin}/source/${entry.slug}${chunkSuffix}` : null;
  return {
    pinned_raw_url: pinnedRaw,
    latest_raw_url: latestRaw,
    pinned_source_url: pinnedSource,
    latest_source_url: latestSource,
    citation_url: pinnedSource ?? pinnedRaw ?? latestRaw,
  };
}

function normalizeTag(raw: string, prefix: string, width: number): string | null {
  const m = new RegExp(`^(?:${prefix}[-_ ]?)?0*(\\d{1,4})$`, 'i').exec(raw.trim());
  return m ? `${prefix}-${m[1].padStart(width, '0')}` : null;
}

export interface FindRepoSourcesInput {
  query?: string;
  iip?: string;
  oq?: string;
  gate?: string;
  kind?: string;
  path?: string;
  limit?: number;
}

function clampFiniteInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

/** Exact & filtered lookup across the verified public release catalog (IIP ID, OQ, Gate, path, slug, title, or kind). */
export async function findRepoSources(bundle: Bundle, config: Config, input: FindRepoSourcesInput): Promise<Answer> {
  const [meta, catalog] = await Promise.all([bundle.meta(), bundle.repoCatalog()]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;
  const limit = clampFiniteInt(input.limit, 15, 1, 30);

  const iipNorm = input.iip ? normalizeTag(input.iip, 'IIP', 4) : null;
  const oqNorm = input.oq ? normalizeTag(input.oq, 'OQ', 3) : null;
  const gateNorm = input.gate ? input.gate.trim().toUpperCase().replace(/^GATE[-_ ]?/i, 'GATE-') : null;
  const kindNorm = input.kind?.trim().toLowerCase() || null;
  const pathNorm = input.path?.trim().toLowerCase().replace(/^\/+/, '') || null;
  const queryNorm = input.query?.trim().toLowerCase() || null;
  const queryIip = queryNorm ? normalizeTag(queryNorm, 'IIP', 4) : null;
  const queryTokens = queryNorm ? queryNorm.split(/[\s/_.-]+/).filter((t) => t.length >= 2) : [];

  const scored: { entry: RepoCatalogEntry; score: number }[] = [];
  for (const e of catalog.entries) {
    // By default hide raw legacy study_archive noise unless explicitly queried by exact path or kind
    if (e.kind === 'study_archive' && !pathNorm && kindNorm !== 'study_archive') continue;
    if (kindNorm && e.kind !== kindNorm) continue;
    if (
      iipNorm &&
      !e.iip_ids.includes(iipNorm) &&
      !e.path.toLowerCase().includes(iipNorm.replace('-', '').toLowerCase()) &&
      !e.path.toLowerCase().includes(iipNorm.replace('-', '_').toLowerCase())
    )
      continue;
    if (oqNorm && !e.oq_ids.includes(oqNorm)) continue;
    if (gateNorm && !e.gate_ids.includes(gateNorm)) continue;

    let score = 1;
    const lp = e.path.toLowerCase();
    const lt = e.title.toLowerCase();
    const ls = e.slug.toLowerCase();

    if (pathNorm) {
      if (lp === pathNorm || ls === pathNorm) score += 100;
      else if (lp.includes(pathNorm) || ls.includes(pathNorm)) score += 40;
      else continue;
    }

    if (queryNorm) {
      if (lp === queryNorm || ls === queryNorm) score += 100;
      else if (queryIip && e.iip_ids.includes(queryIip)) score += 80;
      else if (lp.includes(queryNorm) || lt.includes(queryNorm) || ls.includes(queryNorm)) score += 50;
      else if (queryTokens.length) {
        const hay = `${lp} ${lt} ${e.iip_ids.join(' ')} ${e.oq_ids.join(' ')} ${e.gate_ids.join(' ')} ${e.gy_ids.join(' ')} ${e.locators_preview.join(' ')}`.toLowerCase();
        const hits = queryTokens.filter((t) => hay.includes(t)).length;
        if (hits === 0) continue;
        score += hits * 12;
      } else {
        continue;
      }
    }

    // Boost files whose path/filename directly names the queried IIP (dedicated IIP dossier/receipt/script) highest,
    // followed by files naming the IIP in primary_iip_ids (header subject), ahead of incidental body mentions.
    if (iipNorm) {
      const hasIipInPath =
        lp.includes(iipNorm.replace('-', '').toLowerCase()) ||
        lp.includes(iipNorm.replace('-', '_').toLowerCase()) ||
        lp.includes(iipNorm.toLowerCase());
      if (hasIipInPath) score += 60;
      else if ((e.primary_iip_ids ?? []).includes(iipNorm)) score += 35;
    }
    // Prefer scientific docs/protocols/verifications/portfolios ahead of scripts/tests when scores tie
    if (['doc', 'protocol', 'verification', 'portfolio', 'construct'].includes(e.kind)) score += 5;
    if (e.access_mode === 'openislet_source') score += 2;
    scored.push({ entry: e, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path));
  const shown = scored.slice(0, limit).map(({ entry }) => ({
    path: entry.path,
    slug: entry.slug,
    kind: entry.kind,
    access_mode: entry.access_mode,
    title: entry.title,
    bytes: entry.bytes,
    sha256: entry.sha256,
    chunk_count: entry.chunk_count,
    iip_ids: entry.iip_ids,
    oq_ids: entry.oq_ids,
    gate_ids: entry.gate_ids,
    locators_preview: entry.locators_preview.slice(0, 8),
    ...urlsFor(origin, gen, entry),
  }));

  const genSeg = gen ?? 'latest';
  const catalogUrl = `${origin}/files/${genSeg}/catalog.json`;
  const sourcesUrl = `${origin}/source`;

  if (!shown.length) {
    return {
      summary: `No public source files matched those filters in release ${meta.blueprint_release} (${genSeg}).`,
      body: `Try broadening \`query\`, removing \`kind\`, or calling \`search_repo_docs\` for full-text topic search across all OpenIslet docs, protocols, and verification JSONs.\n\n- Catalog JSON: ${catalogUrl}\n- Source browser: ${sourcesUrl}`,
      data: { release: meta.blueprint_release, generation: gen, catalog_url: catalogUrl, sources_page_url: sourcesUrl, count: 0, total_matches: 0, matches: [] },
    };
  }

  const lines = shown.map(
    (m) =>
      `- **\`${m.path}\`** (${m.kind}, ${(m.bytes / 1024).toFixed(1)} KB, ${m.chunk_count} chunk${m.chunk_count === 1 ? '' : 's'}) — ${m.title}\n  - Read via MCP: \`read_repo_file({ path: "${m.path}" })\` · ${m.pinned_raw_url ? `Pinned raw: ${m.pinned_raw_url}` : `Latest raw (GitHub main): ${m.latest_raw_url}`}${m.pinned_source_url ? ` · Recovery page: ${m.pinned_source_url}` : ''}`,
  );

  return {
    summary: `Found ${scored.length} matching public source file${scored.length === 1 ? '' : 's'} (showing ${shown.length}) in release ${meta.blueprint_release} (${genSeg}).`,
    body: `${lines.join('\n')}\n\n- Full release catalog: ${catalogUrl}\n- Human source browser: ${sourcesUrl}`,
    data: {
      release: meta.blueprint_release,
      generation: gen,
      catalog_url: catalogUrl,
      sources_page_url: sourcesUrl,
      count: shown.length,
      total_matches: scored.length,
      total_catalog_entries: catalog.total_catalog_entries,
      matches: shown,
    },
  };
}

export interface SearchRepoDocsInput {
  query: string;
  kind?: string;
  path?: string;
  include_scripts?: boolean;
  limit?: number;
}

/** Bounded topic search across all precomputed OpenIslet-authored source chunks (zero inline third-party quotes). */
export async function searchRepoDocs(bundle: Bundle, config: Config, input: SearchRepoDocsInput): Promise<Answer> {
  const q = input.query.trim();
  if (!q) return problem('A search query is required.', ['Give a topic, gene, gate, or parameter such as "HLA-DR", "Islet-SHIELD", "Gate 31", or "CD47 ceiling".']);

  const [meta, catalog] = await Promise.all([bundle.meta(), bundle.repoCatalog()]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;
  const limit = clampFiniteInt(input.limit, 6, 1, 10);
  const kindNorm = input.kind?.trim().toLowerCase() || null;
  const pathNorm = input.path?.trim().toLowerCase().replace(/^\/+/, '') || null;

  const exactPathEntry = pathNorm ? catalog.entries.find((e) => e.path.toLowerCase() === pathNorm || e.slug.toLowerCase() === pathNorm) ?? null : null;
  const useScripts =
    input.include_scripts !== undefined
      ? Boolean(input.include_scripts)
      : Boolean(kindNorm === 'script' || exactPathEntry?.kind === 'script' || (pathNorm && pathNorm.startsWith('scripts/')));

  const [idx, bySlug] = await Promise.all([bundle.repoSearch(useScripts), bundle.repoCatalogBySlug()]);
  const rawHits = idx.search(q, {
    boost: { title: 4, path: 3, tags: 3, locator: 2.5, body: 1 },
    prefix: true,
    fuzzy: 0.15,
  });

  const hits: Record<string, unknown>[] = [];
  let totalMatches = 0;
  for (const h of rawHits) {
    const slug = String(h.slug ?? '');
    const entry = bySlug.get(slug);
    if (!entry || entry.access_mode !== 'openislet_source') continue;
    if (kindNorm && entry.kind !== kindNorm) continue;
    if (pathNorm) {
      if (exactPathEntry) {
        if (entry.path !== exactPathEntry.path) continue;
      } else if (!entry.path.toLowerCase().includes(pathNorm) && !entry.slug.toLowerCase().includes(pathNorm)) {
        continue;
      }
    }
    totalMatches++;
    if (hits.length >= limit) continue;
    const chunkIndex = Number(h.chunk ?? 0);
    const urls = urlsFor(origin, gen, entry, chunkIndex);
    hits.push({
      path: entry.path,
      slug: entry.slug,
      kind: entry.kind,
      title: entry.title,
      release: meta.blueprint_release,
      generation: gen,
      locator: String(h.locator ?? ''),
      chunk: chunkIndex,
      total_chunks: Number(h.total_chunks ?? entry.chunk_count),
      score: Math.round(h.score * 100) / 100,
      snippet: String(h.snippet ?? '').slice(0, 240),
      ...urls,
    });
  }

  if (!hits.length) {
    const scopeHint = exactPathEntry
      ? ` inside \`${exactPathEntry.path}\``
      : pathNorm
        ? ` matching path "${input.path?.trim()}"`
        : useScripts
          ? ' in scripts'
          : '';
    const exactHint =
      exactPathEntry && exactPathEntry.access_mode === 'openislet_source'
        ? ` For exhaustive exact substring or symbol matching inside \`${exactPathEntry.path}\` (including files not in the BM25 index such as tests or manifest.json), call \`search_in_file({ path: "${exactPathEntry.path}", query: "${q}" })\`.`
        : ' For exhaustive exact symbol or substring matching inside a single file, call `search_in_file`.';
    return {
      summary: `No OpenIslet blueprint, protocol, or verification passages matched "${q}"${scopeHint}.`,
      body: `Try shorter keywords, call \`find_repo_sources\` to browse by IIP number or filename, or call \`search_studies\` to search the ${meta.counts.studies}-study Context–Evidence Graph.${exactHint} If you cannot read the relevant passage, explicitly mark the claim **unverified**.`,
      data: { release: meta.blueprint_release, generation: gen, query: q, ...(pathNorm ? { path: exactPathEntry?.path ?? input.path?.trim() } : {}), include_scripts: useScripts, count: 0, total_matches: 0, hits: [] },
    };
  }

  const body = hits
    .map(
      (h) =>
        `- **\`${h.path}\`** · \`${h.locator}\` (chunk ${Number(h.chunk) + 1}/${h.total_chunks})\n  ${h.snippet}\n  - Read exact chunk: \`read_repo_file({ path: "${h.path}", chunk: ${h.chunk} })\` · Citation: ${h.citation_url}`,
    )
    .join('\n');

  const countPhrase =
    totalMatches > hits.length
      ? `Found ${totalMatches} ranked source matches (showing top ${hits.length})`
      : `Found ${hits.length} bounded source match${hits.length === 1 ? '' : 'es'}`;

  return {
    summary: `${countPhrase} for "${q}"${exactPathEntry ? ` in \`${exactPathEntry.path}\`` : ''} in release ${meta.blueprint_release} (${gen ?? 'latest'}).`,
    body,
    data: {
      release: meta.blueprint_release,
      generation: gen,
      query: q,
      ...(pathNorm ? { path: exactPathEntry?.path ?? input.path?.trim() } : {}),
      include_scripts: useScripts,
      count: hits.length,
      total_matches: totalMatches,
      hits,
    },
    notes: [
      'Excerpts come strictly from OpenIslet-authored sources (zero third-party verbatim quotes). For primary studies, use search_studies and get_study.',
      'search_repo_docs returns ranked BM25 hits, not exhaustive occurrences. Before claiming a symbol, check, or return field is absent from a multi-chunk file, run search_in_file on that file.',
    ],
  };
}

const MAX_SEARCH_FILE_BYTES = 3 * 1024 * 1024; // 3 MiB safety ceiling (covers all OpenIslet-authored docs, JSONs & scripts)
const MAX_MATCH_LINE_CHARS = 260;
const MAX_CONTEXT_LINE_CHARS = 200;
const MAX_WINDOWS_PER_LINE = 8;

function isWordChar(code: number): boolean {
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 95 // _
  );
}

/** Finds all exact literal occurrences on a single line without RegExp backtracking (O(n), zero ReDoS). */
function findLineMatches(haystack: string, needle: string, wholeWord: boolean): number[] {
  const cols: number[] = [];
  const step = Math.max(1, needle.length);
  let pos = 0;
  while (pos <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    if (wholeWord) {
      const beforeOk = idx === 0 || !isWordChar(haystack.charCodeAt(idx - 1));
      const afterIdx = idx + needle.length;
      const afterOk = afterIdx >= haystack.length || !isWordChar(haystack.charCodeAt(afterIdx));
      if (beforeOk && afterOk) {
        cols.push(idx);
        pos = idx + step;
      } else {
        pos = idx + 1;
      }
    } else {
      cols.push(idx);
      pos = idx + step;
    }
  }
  return cols;
}

interface MatchWindow {
  column: number;
  columns: number[];
  text: string;
}

function extractMatchWindows(
  line: string,
  cols: number[],
  matchLen: number,
  maxChars: number,
  maxWindows = MAX_WINDOWS_PER_LINE,
): { windows: MatchWindow[]; clipped: boolean; shownOccurrences: number; omittedOccurrences: number } {
  if (line.length <= maxChars) {
    return {
      windows: [{ column: cols[0] + 1, columns: cols.map((c) => c + 1), text: line }],
      clipped: false,
      shownOccurrences: cols.length,
      omittedOccurrences: 0,
    };
  }
  const budget = Math.max(40, maxChars - 2);
  const ranges: Array<{ start: number; end: number; columns: number[]; text: string }> = [];
  let shown = 0;
  let omitted = 0;

  for (const col of cols) {
    const matchEnd = col + Math.max(1, matchLen);
    const last = ranges[ranges.length - 1];
    if (last && col >= last.start && matchEnd <= last.end) {
      last.columns.push(col + 1);
      shown++;
      continue;
    }
    if (ranges.length >= maxWindows) {
      omitted++;
      continue;
    }
    const center = col + Math.floor(matchLen / 2);
    let start = Math.max(0, center - Math.floor(budget / 2));
    let end = start + budget;
    if (end > line.length) {
      end = line.length;
      start = Math.max(0, end - budget);
    }
    const prefix = start > 0 ? '…' : '';
    const suffix = end < line.length ? '…' : '';
    ranges.push({
      start,
      end,
      columns: [col + 1],
      text: `${prefix}${line.slice(start, end)}${suffix}`,
    });
    shown++;
  }

  return {
    windows: ranges.map((r) => ({ column: r.columns[0], columns: r.columns, text: r.text })),
    clipped: true,
    shownOccurrences: shown,
    omittedOccurrences: omitted,
  };
}

function clipPlainLine(line: string, maxChars: number): string {
  if (line.length <= maxChars) return line;
  return `${line.slice(0, maxChars - 1)}…`;
}

function codeFenceFor(text: string): string {
  let longest = 2;
  for (const m of text.matchAll(/`+/g)) {
    if (m[0].length > longest) longest = m[0].length;
  }
  return '`'.repeat(longest + 1);
}

export interface SearchInFileInput {
  path?: string;
  slug?: string;
  query: string;
  case_sensitive?: boolean;
  whole_word?: boolean;
  context_lines?: number;
  limit?: number;
  offset?: number;
}

/**
 * Exhaustive exact literal substring search across one allowlisted OpenIslet-authored file (`access_mode === 'openislet_source'`).
 * Scans every line of the verified file, returns exact total match counts, 1-based line numbers, surrounding context,
 * and maps each line to its precomputed `read_repo_file` chunk index and release-pinned citation URL when line ranges exist.
 */
export async function searchInFile(bundle: Bundle, config: Config, input: SearchInFileInput): Promise<Answer> {
  const [meta, catalog] = await Promise.all([bundle.meta(), bundle.repoCatalog()]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;

  const rawPath = input.path?.trim().replace(/^\/+/, '');
  const rawSlug = input.slug?.trim().toLowerCase();
  if (!rawPath && !rawSlug) {
    return problem('Provide a file path or slug to search inside.', [
      'Example: search_in_file({ path: "scripts/wetlab_contract.py", query: "iip0020_eval_summary" }).',
      'Call find_repo_sources first if you do not know the exact path.',
    ]);
  }

  const rawQuery = typeof input.query === 'string' ? input.query : '';
  if (!rawQuery.trim()) {
    return problem('A non-empty literal search query is required.', [
      'Pass an exact identifier, status string, or phrase such as "iip0020_eval_summary", "HOLD_CUFF_", or "Gate 39".',
    ]);
  }
  if (rawQuery.includes('\n') || rawQuery.includes('\r')) {
    return problem('search_in_file matches single-line literal strings only (remove newline characters).', [
      'Search for one line or identifier at a time, then inspect surrounding lines via context_lines or read_repo_file.',
    ]);
  }

  const entry = catalog.entries.find((e) => (rawPath === undefined || e.path === rawPath) && (rawSlug === undefined || e.slug === rawSlug));
  if (!entry) {
    return problem(`No public release file matches "${[rawPath, rawSlug].filter(v => v !== undefined).join(' and ')}".`, [
      'Call find_repo_sources first to get an exact catalog path or slug.',
    ]);
  }

  const fileUrls = urlsFor(origin, gen, entry);

  if (entry.access_mode === 'study_record_via_ceg') {
    return {
      summary: `\`${entry.path}\` is a study/evidence-graph archive (${(entry.bytes / 1048576).toFixed(2)} MB) and cannot be raw-text searched inside MCP.`,
      body: md.bullets([
        'Use **`search_literature`** for citations, descriptive findings and restrictions.',
        'Use **`search_studies`**, **`get_study`**, and **`get_conflicting_evidence`** to inspect structured study outcomes safely under the zero-inline-third-party-quote policy.',
        fileUrls.pinned_raw_url
          ? `Pinned raw file URL (outside MCP): ${fileUrls.pinned_raw_url}`
          : `Latest raw file URL on GitHub main (not mirrored in R2): ${fileUrls.latest_raw_url}`,
      ]),
      data: {
        path: entry.path,
        slug: entry.slug,
        kind: entry.kind,
        access_mode: entry.access_mode,
        release: meta.blueprint_release,
        generation: gen,
        bytes: entry.bytes,
        sha256: entry.sha256,
        redirect_tools: ['search_literature', 'search_studies', 'get_study', 'get_conflicting_evidence'],
        ...fileUrls,
      },
      notes: ['Raw line-search is disabled on study archives to preserve the zero-inline-third-party-quote policy and Worker memory bounds.'],
    };
  }

  if (entry.access_mode === 'binary_structure') {
    return {
      summary: `\`${entry.path}\` is a binary/coordinate structure asset (${(entry.bytes / 1024).toFixed(1)} KB) and cannot be text-searched.`,
      body: `Download the pinned verified file directly: ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
      data: {
        path: entry.path,
        slug: entry.slug,
        kind: entry.kind,
        access_mode: entry.access_mode,
        release: meta.blueprint_release,
        generation: gen,
        bytes: entry.bytes,
        sha256: entry.sha256,
        ...fileUrls,
      },
    };
  }

  if (!entry.shipped_in_r2 || entry.bytes > MAX_SEARCH_FILE_BYTES) {
    return problem(
      `\`${entry.path}\` (${(entry.bytes / 1048576).toFixed(2)} MB) exceeds the ${(MAX_SEARCH_FILE_BYTES / 1048576).toFixed(0)} MiB in-file scan ceiling or is not mirrored in R2.`,
      [
        `Read bounded chunks with read_repo_file({ path: "${entry.path}", chunk: 0 }).`,
        `Download the raw file directly: ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
      ],
    );
  }

  const [rawText, manifest] = await Promise.all([
    bundle.repoFileText(entry.path, MAX_SEARCH_FILE_BYTES),
    bundle.repoChunkManifest(entry.slug),
  ]);
  if (rawText === null) {
    return problem(`Verified raw text for \`${entry.path}\` is unavailable in this bundle generation.`, [
      `Read bounded chunks with read_repo_file({ path: "${entry.path}", chunk: 0 }) or download ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}.`,
    ]);
  }

  const caseSensitive = Boolean(input.case_sensitive ?? false);
  const wholeWord = Boolean(input.whole_word ?? false);
  const contextLines = clampFiniteInt(input.context_lines, 1, 0, 3);
  const limit = clampFiniteInt(input.limit, 25, 1, 50);
  const offset = clampFiniteInt(input.offset, 0, 0, 50_000);

  const needle = caseSensitive ? rawQuery : rawQuery.toLowerCase();
  const sliceCleanLine = (start: number, rawEnd: number): string => {
    let end = rawEnd;
    if (end > start && rawText.charCodeAt(end - 1) === 10) end--;
    if (end > start && rawText.charCodeAt(end - 1) === 13) end--;
    return rawText.slice(start, end);
  };

  // Build line-range index from precomputed chunk manifest when available (scripts, docs, FASTA, tests).
  const lineChunks = (manifest?.chunks ?? []).filter(
    (c): c is typeof c & { start_line: number; end_line: number } =>
      typeof c.start_line === 'number' && typeof c.end_line === 'number',
  );
  const chunkForLine = (lineNum: number) => {
    let lo = 0;
    let hi = lineChunks.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const c = lineChunks[mid];
      if (lineNum < c.start_line) hi = mid - 1;
      else if (lineNum > c.end_line) lo = mid + 1;
      else return c;
    }
    return null;
  };

  interface MatchHit {
    line: number;
    column: number;
    columns: number[];
    occurrences_on_line: number;
    shown_occurrences_on_line: number;
    omitted_occurrences_on_line: number;
    text: string;
    windows: MatchWindow[];
    clipped: boolean;
    before: Array<{ line: number; text: string }>;
    after: Array<{ line: number; text: string }>;
    chunk: number | null;
    locator: string | null;
    locator_label: string | null;
    citation_url: string;
  }

  let totalMatchingLines = 0;
  let totalOccurrences = 0;
  const matchingChunkSet = new Set<number>();
  const matches: MatchHit[] = [];

  const recordLineMatch = (i: number, lineStart: number, nlAfter: number) => {
    const lineEnd = nlAfter === -1 ? rawText.length : nlAfter;
    const lineText = sliceCleanLine(lineStart, lineEnd);
    if (lineText.length < needle.length) return;
    const hay = caseSensitive ? lineText : lineText.toLowerCase();
    const cols = findLineMatches(hay, needle, wholeWord);
    if (!cols.length) return;

    const lineNum = i + 1;
    const hitIndex = totalMatchingLines;
    totalMatchingLines++;
    totalOccurrences += cols.length;

    const chunkMeta = lineChunks.length ? chunkForLine(lineNum) : null;
    if (chunkMeta) matchingChunkSet.add(chunkMeta.index);

    if (hitIndex >= offset && matches.length < limit) {
      const extracted = extractMatchWindows(lineText, cols, needle.length, MAX_MATCH_LINE_CHARS);
      const before: Array<{ line: number; text: string }> = [];
      if (contextLines > 0 && lineStart > 0) {
        let curEnd = lineStart - 1;
        for (let step = 1; step <= contextLines && i - step >= 0; step++) {
          const prevNl = curEnd > 0 ? rawText.lastIndexOf('\n', curEnd - 1) : -1;
          const prevStart = prevNl + 1;
          before.push({ line: i - step + 1, text: clipPlainLine(sliceCleanLine(prevStart, curEnd), MAX_CONTEXT_LINE_CHARS) });
          curEnd = prevNl;
          if (prevNl === -1) break;
        }
        before.reverse();
      }
      const after: Array<{ line: number; text: string }> = [];
      if (contextLines > 0 && nlAfter !== -1) {
        let nextStart = nlAfter + 1;
        for (let step = 1; step <= contextLines && nextStart < rawText.length; step++) {
          const nextNl = rawText.indexOf('\n', nextStart);
          const nextEnd = nextNl === -1 ? rawText.length : nextNl;
          after.push({ line: i + step + 1, text: clipPlainLine(sliceCleanLine(nextStart, nextEnd), MAX_CONTEXT_LINE_CHARS) });
          if (nextNl === -1) break;
          nextStart = nextNl + 1;
        }
      }
      const chunkUrls = chunkMeta ? urlsFor(origin, gen, entry, chunkMeta.index) : fileUrls;
      matches.push({
        line: lineNum,
        column: cols[0] + 1,
        columns: cols.map((c) => c + 1),
        occurrences_on_line: cols.length,
        shown_occurrences_on_line: extracted.shownOccurrences,
        omitted_occurrences_on_line: extracted.omittedOccurrences,
        text: extracted.windows[0].text,
        windows: extracted.windows,
        clipped: extracted.clipped,
        before,
        after,
        chunk: chunkMeta ? chunkMeta.index : null,
        locator: chunkMeta ? chunkMeta.locator : null,
        locator_label: chunkMeta ? (chunkMeta.locator_label ?? chunkMeta.locator) : null,
        citation_url: chunkUrls.citation_url,
      });
    }
  };

  // Zero-allocation streaming scan:
  // - For case-sensitive or ASCII literal queries, scan `rawText` directly (pure escaped literal
  //   RegExp has zero quantifiers/alternations/backtracking, zero ReDoS, and allocates 0 bytes for
  //   non-matching lines or lowercased file copies).
  // - For non-ASCII case-insensitive queries, fall back to bounded 64 KiB line-aligned blocks so
  //   Unicode case folding stays 100% consistent with `.toLowerCase()`.
  let totalLines = 0;
  const isAsciiQuery = /^[\x00-\x7f]+$/.test(rawQuery);
  if (caseSensitive || isAsciiQuery) {
    const literalRe = caseSensitive ? null : new RegExp(rawQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    let curLine = 0;
    let scanPos = 0;
    while (scanPos < rawText.length) {
      let hitPos = -1;
      if (literalRe) {
        literalRe.lastIndex = scanPos;
        const m = literalRe.exec(rawText);
        if (m) hitPos = m.index;
      } else {
        hitPos = rawText.indexOf(needle, scanPos);
      }
      if (hitPos === -1) {
        // Count remaining lines to EOF
        let pos = scanPos;
        while (pos < rawText.length) {
          curLine++;
          const nl = rawText.indexOf('\n', pos);
          if (nl === -1) break;
          pos = nl + 1;
        }
        break;
      }
      let nl = rawText.indexOf('\n', scanPos);
      let lineStart = scanPos;
      while (nl !== -1 && nl < hitPos) {
        curLine++;
        lineStart = nl + 1;
        nl = rawText.indexOf('\n', lineStart);
      }
      recordLineMatch(curLine, lineStart, nl);
      curLine++;
      if (nl === -1) break;
      scanPos = nl + 1;
    }
    totalLines = curLine;
  } else {
    const WINDOW_CHARS = 65_536;
    let curLine = 0;
    let pos = 0;
    while (pos < rawText.length) {
      const blockStart = pos;
      const blockStartLine = curLine;
      let blockEnd = pos;
      let blockLines = 0;
      while (blockEnd < rawText.length) {
        const nl = rawText.indexOf('\n', blockEnd);
        blockLines++;
        if (nl === -1) {
          blockEnd = rawText.length;
          break;
        }
        blockEnd = nl + 1;
        if (blockEnd - blockStart >= WINDOW_CHARS) break;
      }
      const rawBlock = blockStart === 0 && blockEnd === rawText.length ? rawText : rawText.slice(blockStart, blockEnd);
      const searchBuf = rawBlock.toLowerCase();
      if (searchBuf.indexOf(needle) !== -1) {
        let lineInBlock = 0;
        let scanFrom = 0;
        let rawCursor = blockStart;
        while (scanFrom < searchBuf.length) {
          const hitPos = searchBuf.indexOf(needle, scanFrom);
          if (hitPos === -1) break;
          let nl = searchBuf.indexOf('\n', scanFrom);
          while (nl !== -1 && nl < hitPos) {
            lineInBlock++;
            const rawNl = rawText.indexOf('\n', rawCursor);
            rawCursor = rawNl === -1 ? rawText.length : rawNl + 1;
            nl = searchBuf.indexOf('\n', nl + 1);
          }
          const rawNlAfter = rawText.indexOf('\n', rawCursor);
          recordLineMatch(blockStartLine + lineInBlock, rawCursor, rawNlAfter);
          lineInBlock++;
          rawCursor = rawNlAfter === -1 ? rawText.length : rawNlAfter + 1;
          if (nl === -1) break;
          scanFrom = nl + 1;
        }
      }
      curLine += blockLines;
      pos = blockEnd;
    }
    totalLines = curLine;
  }

  const matchingChunks = [...matchingChunkSet].sort((a, b) => a - b);
  const nextOffset = offset + matches.length < totalMatchingLines ? offset + matches.length : null;
  const hasMore = nextOffset !== null;
  const lineComplete = offset === 0 && matches.length === totalMatchingLines;
  const shownOccurrences = matches.reduce((sum, m) => sum + m.shown_occurrences_on_line, 0);
  const omittedOccurrencesOnShownLines = matches.reduce((sum, m) => sum + m.omitted_occurrences_on_line, 0);
  const clippedLinesCount = matches.filter((m) => m.clipped).length;
  const complete = lineComplete && omittedOccurrencesOnShownLines === 0;
  const isTerminalPage = !lineComplete && nextOffset === null && matches.length > 0;

  const baseData = {
    path: entry.path,
    slug: entry.slug,
    kind: entry.kind,
    title: entry.title,
    release: meta.blueprint_release,
    generation: gen,
    file_sha256: entry.sha256,
    bytes: entry.bytes,
    total_chunks: entry.chunk_count,
    total_lines: totalLines,
    query: rawQuery,
    case_sensitive: caseSensitive,
    whole_word: wholeWord,
    total_matching_lines: totalMatchingLines,
    total_occurrences: totalOccurrences,
    shown: matches.length,
    shown_occurrences: shownOccurrences,
    omitted_occurrences_on_shown_lines: omittedOccurrencesOnShownLines,
    clipped_lines_count: clippedLinesCount,
    offset,
    next_offset: nextOffset,
    has_more: hasMore,
    line_complete: lineComplete,
    complete,
    matching_chunks: matchingChunks,
    ...fileUrls,
    matches,
  };

  if (totalMatchingLines === 0) {
    return {
      summary: `0 exact matches for "${rawQuery}" across all ${totalLines.toLocaleString('en-GB')} lines of \`${entry.path}\` (${caseSensitive ? 'case-sensitive' : 'case-insensitive'}${wholeWord ? ', whole-word' : ''}).`,
      body: [
        `**File:** \`${entry.path}\` · **Lines scanned:** ${totalLines.toLocaleString('en-GB')} (${entry.chunk_count} chunk${entry.chunk_count === 1 ? '' : 's'}, SHA-256 \`${entry.sha256.slice(0, 12)}…\`)`,
        `**Pinned raw URL:** ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
        '',
        `Scanned every line of \`${entry.path}\` with zero matches. If you expected a variant spelling, retry with a shorter substring or \`whole_word: false\`.`,
      ].join('\n'),
      data: baseData,
      notes: ['Exhaustive literal scan over the full SHA-256-verified file (zero skipped chunks).'],
    };
  }

  if (matches.length === 0) {
    return {
      summary: `${totalMatchingLines} matching line${totalMatchingLines === 1 ? '' : 's'} exist in \`${entry.path}\`, but none at offset ${offset}.`,
      body: `Retry with \`offset: 0\` (valid range: \`0\` to \`${totalMatchingLines - 1}\`).`,
      data: baseData,
    };
  }

  const rangeText = complete
    ? `all ${totalMatchingLines} matching line${totalMatchingLines === 1 ? '' : 's'} (${totalOccurrences} occurrence${totalOccurrences === 1 ? '' : 's'})`
    : lineComplete
      ? `all ${totalMatchingLines} matching line${totalMatchingLines === 1 ? '' : 's'} (${shownOccurrences} of ${totalOccurrences} occurrence contexts shown; ${omittedOccurrencesOnShownLines} clipped on long lines)`
      : `matches ${offset + 1}–${offset + matches.length} of ${totalMatchingLines} matching lines (${totalOccurrences} total occurrences)`;

  const blocks = matches.map((m) => {
    const chunkTag = m.chunk !== null ? `chunk ${m.chunk} (\`${m.locator_label ?? m.locator}\`) · \`read_repo_file({ path: "${entry.path}", chunk: ${m.chunk} })\`` : 'JSON pointer chunked — use `read_repo_file({ path, locator })`';
    const matchLines =
      m.windows.length <= 1
        ? [`> ${m.line}: ${m.text}`]
        : m.windows.map((w) => `> ${m.line} (col ${w.column}${w.columns.length > 1 ? `..${w.columns[w.columns.length - 1]}` : ''}): ${w.text}`);
    const omittedNote =
      m.omitted_occurrences_on_line > 0
        ? [`  [… ${m.omitted_occurrences_on_line} additional occurrence${m.omitted_occurrences_on_line === 1 ? '' : 's'} on line ${m.line} omitted; inspect full line via read_repo_file${m.chunk !== null ? ` chunk ${m.chunk}` : ''}]`]
        : [];
    const ctxLines = [
      ...m.before.map((b) => `  ${b.line}: ${b.text}`),
      ...matchLines,
      ...omittedNote,
      ...m.after.map((a) => `  ${a.line}: ${a.text}`),
    ].join('\n');
    const fence = codeFenceFor(ctxLines);
    const colSummary = m.columns.length > 1 ? `cols ${m.columns.slice(0, 6).join(', ')}${m.columns.length > 6 ? ', …' : ''}, ${m.occurrences_on_line}×` : `col ${m.column}`;
    return `### Line ${m.line} (${colSummary}) · ${chunkTag}\nCitation: ${m.citation_url}\n${fence}\n${ctxLines}\n${fence}`;
  });

  const completenessText = complete
    ? clippedLinesCount > 0
      ? '**COMPLETE (all occurrences shown; long lines clipped around each match — use `read_repo_file` for full lines)**'
      : '**COMPLETE (all occurrences shown)**'
    : lineComplete
      ? `**ALL MATCHING LINES SHOWN (${shownOccurrences} of ${totalOccurrences} occurrence contexts shown; ${omittedOccurrencesOnShownLines} additional occurrence${omittedOccurrencesOnShownLines === 1 ? '' : 's'} clipped on long lines — use \`read_repo_file\` chunk indices for full line context)**`
      : isTerminalPage
        ? `**END OF RESULTS (matches ${offset + 1}–${offset + matches.length} of ${totalMatchingLines}; no further pages)**`
        : `**PARTIAL (next_offset: ${nextOffset})**`;

  const headerLines = [
    `**File:** \`${entry.path}\` · **Lines scanned:** ${totalLines.toLocaleString('en-GB')} (${entry.chunk_count} chunk${entry.chunk_count === 1 ? '' : 's'}) · **Completeness:** ${completenessText}`,
    matchingChunks.length ? `**Matching chunks:** \`[${matchingChunks.join(', ')}]\`` : `**Pinned raw URL:** ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
    nextOffset !== null
      ? `**More matches:** call \`search_in_file({ path: "${entry.path}", query: ${JSON.stringify(rawQuery)}, offset: ${nextOffset}${caseSensitive ? ', case_sensitive: true' : ''}${wholeWord ? ', whole_word: true' : ''} })\` before drawing conclusions about unshown occurrences.`
      : '',
  ].filter(Boolean);

  return {
    summary: `Found ${rangeText} for "${rawQuery}" across all ${totalLines.toLocaleString('en-GB')} lines of \`${entry.path}\`.`,
    body: `${headerLines.join('\n')}\n\n${blocks.join('\n\n')}`,
    data: baseData,
    notes: [
      complete
        ? clippedLinesCount > 0
          ? 'Exhaustive literal scan over the full SHA-256-verified file: every matching line and occurrence context is included above (long lines are clipped around each match; use read_repo_file chunk indices for full untruncated lines).'
          : 'Exhaustive literal scan over the full SHA-256-verified file: every matching line and occurrence is included above.'
        : lineComplete
          ? `Exhaustive literal scan found ${totalMatchingLines} matching lines (${totalOccurrences} occurrences); ${omittedOccurrencesOnShownLines} occurrence context(s) on very long lines were omitted — inspect matching_chunks via read_repo_file for full line context.`
          : nextOffset !== null
            ? `Exhaustive literal scan found ${totalMatchingLines} matching lines; call again with offset ${nextOffset} to inspect remaining occurrences.`
            : `Exhaustive literal scan found ${totalMatchingLines} matching lines; this terminal page shows matches ${offset + 1}–${offset + matches.length} (no further pages; pass offset 0 to inspect earlier occurrences).`,
    ],
  };
}

function unescapeJsonPointerSeg(seg: string): string {
  return seg.replace(/~1/g, '/').replace(/~0/g, '~');
}

function parseJsonPointer(ptr: string): string[] | null {
  if (ptr === '') return [];
  if (!ptr.startsWith('/') || /~(?![01])/.test(ptr)) return null;
  return ptr.slice(1).split('/').map(unescapeJsonPointerSeg);
}

// A locator can find a candidate chunk without proving that the final
// field exists. Validate every remaining segment inside the verified JSON.
export function chunkContainsPointer(
  chunk: { locator: string; array_range?: [number, number] }, text: string, pointer: string,
): boolean {
  const base = parseJsonPointer(chunk.locator);
  const target = parseJsonPointer(pointer);
  if (!base || !target || !base.every((key, i) => target[i] === key)) return false;
  if (base.length === target.length) return true;
  let value: unknown;
  try { value = JSON.parse(text.replace(/^\/\/ RFC 6901 JSON Pointer:[^\n]*\n/, '')); }
  catch { return false; } // A partial fragment cannot prove a deeper pointer.
  for (let i = base.length; i < target.length; i++) {
    const key = target[i];
    if (Array.isArray(value)) {
      if (!/^(?:0|[1-9]\d*)$/.test(key)) return false;
      const index = Number(key) - (i === base.length ? chunk.array_range?.[0] ?? 0 : 0);
      if (index < 0 || index >= value.length) return false;
      value = value[index];
    } else if (value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key)) {
      value = (value as Record<string, unknown>)[key];
    } else return false;
  }
  return true;
}

function resolveJsonPointerChunk<
  T extends { locator: string; slice_keys?: string[]; array_range?: [number, number] },
>(chunks: T[], rawLoc: string): T | null {
  const targetSegs = parseJsonPointer(rawLoc);
  if (!targetSegs || targetSegs.length === 0) return null;

  // 1. Exact RFC 6901 pointer match
  const exact = chunks.find((c) => c.locator === rawLoc);
  if (exact) return exact;

  // 2. Grouped object key slice match (chunk.locator + chunk.slice_keys)
  let bestSlice: { chunk: T; depth: number } | null = null;
  for (const c of chunks) {
    if (!Array.isArray(c.slice_keys) || !c.slice_keys.length) continue;
    const baseSegs = parseJsonPointer(c.locator);
    if (!baseSegs || targetSegs.length <= baseSegs.length) continue;
    if (!baseSegs.every((s, idx) => s === targetSegs[idx])) continue;
    const nextSeg = targetSegs[baseSegs.length];
    if (c.slice_keys.includes(nextSeg)) {
      const depth = baseSegs.length + 1;
      if (!bestSlice || depth > bestSlice.depth) bestSlice = { chunk: c, depth };
    }
  }
  if (bestSlice) return bestSlice.chunk;

  // 3. Array slice match (chunk.locator + chunk.array_range: [start, end])
  let bestArray: { chunk: T; depth: number } | null = null;
  for (const c of chunks) {
    if (!Array.isArray(c.array_range) || c.array_range.length !== 2) continue;
    const baseSegs = parseJsonPointer(c.locator);
    if (!baseSegs || targetSegs.length <= baseSegs.length) continue;
    if (!baseSegs.every((s, idx) => s === targetSegs[idx])) continue;
    const nextSeg = targetSegs[baseSegs.length];
    if (!/^(?:0|[1-9]\d*)$/.test(nextSeg)) continue;
    const idxNum = Number(nextSeg);
    if (idxNum >= c.array_range[0] && idxNum <= c.array_range[1]) {
      const depth = baseSegs.length + 1;
      if (!bestArray || depth > bestArray.depth) bestArray = { chunk: c, depth };
    }
  }
  if (bestArray) return bestArray.chunk;

  // 4. Longest ancestor prefix match for deep sub-pointers inside a non-sliced leaf chunk
  let bestAncestor: { chunk: T; depth: number } | null = null;
  for (const c of chunks) {
    if ((c.slice_keys?.length ?? 0) > 0 || (c.array_range?.length ?? 0) === 2) continue;
    const baseSegs = parseJsonPointer(c.locator);
    if (!baseSegs || targetSegs.length <= baseSegs.length) continue;
    if (baseSegs.every((s, idx) => s === targetSegs[idx])) {
      if (!bestAncestor || baseSegs.length > bestAncestor.depth) bestAncestor = { chunk: c, depth: baseSegs.length };
    }
  }
  if (bestAncestor) return bestAncestor.chunk;

  return null;
}

export interface ReadRepoFileInput {
  path?: string;
  slug?: string;
  chunk?: number;
  locator?: string;
}

/** Reads exactly one precomputed <= 24 KiB chunk of an allowlisted OpenIslet public file (never loads huge single-line JSONs). */
export async function readRepoFile(bundle: Bundle, config: Config, input: ReadRepoFileInput): Promise<Answer> {
  const [meta, catalog] = await Promise.all([bundle.meta(), bundle.repoCatalog()]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;

  const rawPath = input.path?.trim().replace(/^\/+/, '');
  const rawSlug = input.slug?.trim().toLowerCase();
  if (!rawPath && !rawSlug) {
    return problem('Provide a file path or slug to read.', [
      'Example: read_repo_file({ path: "data/extracted/iip0042_master_multilayer_portfolio_crosswalk_v0.8.0.json" }).',
      'Call find_repo_sources first if you do not know the exact path.',
    ]);
  }

  const entry = catalog.entries.find((e) => (rawPath === undefined || e.path === rawPath) && (rawSlug === undefined || e.slug === rawSlug));
  if (!entry) {
    return problem(`No public release file matches "${[rawPath, rawSlug].filter(v => v !== undefined).join(' and ')}".`, [
      'Call find_repo_sources first to get an exact catalog path or slug.',
    ]);
  }

  const fileUrls = urlsFor(origin, gen, entry);

  if (entry.access_mode === 'study_record_via_ceg') {
    return {
      summary: `\`${entry.path}\` is a study/evidence-graph archive (${(entry.bytes / 1048576).toFixed(2)} MB) and is not served as raw line excerpts inside MCP.`,
      body: md.bullets([
        'Use **`search_literature`** for citations, descriptive findings and restrictions.',
        'Use **`search_studies`**, **`get_study`**, and **`get_conflicting_evidence`** to inspect structured study outcomes safely under the zero-inline-third-party-quote policy.',
        fileUrls.pinned_raw_url
          ? `Pinned raw file URL (outside MCP): ${fileUrls.pinned_raw_url}`
          : `Latest raw file URL on GitHub main (not mirrored in R2): ${fileUrls.latest_raw_url}`,
      ]),
      data: {
        path: entry.path,
        slug: entry.slug,
        kind: entry.kind,
        access_mode: entry.access_mode,
        release: meta.blueprint_release,
        generation: gen,
        bytes: entry.bytes,
        sha256: entry.sha256,
        redirect_tools: ['search_literature', 'search_studies', 'get_study', 'get_conflicting_evidence'],
        ...fileUrls,
      },
    };
  }

  if (entry.access_mode === 'binary_structure') {
    return {
      summary: `\`${entry.path}\` is a binary/coordinate structure asset (${(entry.bytes / 1024).toFixed(1)} KB) and cannot be rendered as text chunks.`,
      body: `Download the pinned verified file directly: ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
      data: {
        path: entry.path,
        slug: entry.slug,
        kind: entry.kind,
        access_mode: entry.access_mode,
        release: meta.blueprint_release,
        generation: gen,
        bytes: entry.bytes,
        sha256: entry.sha256,
        ...fileUrls,
      },
    };
  }

  const manifest = await bundle.repoChunkManifest(entry.slug);
  if (!manifest || !manifest.chunks.length) {
    return problem(`Precomputed chunks for \`${entry.path}\` are missing from this bundle generation.`, [
      `Download the verified raw file directly: ${fileUrls.pinned_raw_url ?? fileUrls.latest_raw_url}`,
    ]);
  }

  let selectedIndex = 0;
  if (typeof input.locator === 'string') {
    const rawLoc = input.locator;
    const target = rawLoc.trim().toLowerCase();
    const match = rawLoc === '' ? manifest.chunks.find((c) => c.locator === '')
      : rawLoc.startsWith('/') ? resolveJsonPointerChunk(manifest.chunks, rawLoc)
      : !target ? undefined
      : manifest.chunks.find((c) => [c.locator, c.locator_label, c.title].some((v) => v?.toLowerCase() === target))
        ?? manifest.chunks.find((c) => [c.locator, c.locator_label, c.title].some((v) => v?.toLowerCase().includes(target)));
    if (!match || (input.chunk !== undefined && input.chunk !== match.index)) {
      return problem(`No section or JSON Pointer matched "${input.locator}" in \`${entry.path}\` with the supplied selectors.`, [
        `Available locators: ${manifest.chunks.slice(0, 20).map((c) => c.locator_label ?? (c.locator || '(root)')).join(', ')}`,
      ]);
    }
    selectedIndex = match.index;
  } else if (typeof input.chunk === 'number' && Number.isInteger(input.chunk)) {
    if (input.chunk < 0 || input.chunk >= manifest.total_chunks) {
      return problem(`Chunk index ${input.chunk} is out of range for \`${entry.path}\`.`, [
        `Valid chunk indices: 0 to ${manifest.total_chunks - 1}.`,
      ]);
    }
    selectedIndex = input.chunk;
  }

  const metaChunk = manifest.chunks[selectedIndex];
  const chunkUrls = urlsFor(origin, gen, entry, selectedIndex);
  const text = await bundle.repoChunkText(entry.slug, selectedIndex);
  if (text === null) {
    return problem(`Chunk ${selectedIndex} of \`${entry.path}\` could not be loaded from bundle storage.`, [
      'Retry once or read the pinned raw URL directly.',
    ]);
  }

  if (input.locator?.startsWith('/') && !chunkContainsPointer(metaChunk, text, input.locator)) {
    return problem(`Cannot verify the complete JSON Pointer "${input.locator}" in \`${entry.path}\`.`, [
      'Check exact case, field names, escapes and array indices, or read the containing chunk.',
    ]);
  }

  const nextChunk = selectedIndex + 1 < manifest.total_chunks ? selectedIndex + 1 : null;
  const displayLocator = metaChunk.locator_label ?? (metaChunk.locator || '(root)');
  const locatorsList = manifest.chunks.slice(0, 25).map((c) => `${c.index}: ${c.locator_label ?? (c.locator || '(root)')}`);
  const lineInfo =
    metaChunk.start_line !== null && metaChunk.end_line !== null ? ` · Lines ${metaChunk.start_line}–${metaChunk.end_line}` : '';

  return {
    summary: `Read \`${entry.path}\` · \`${displayLocator}\` (chunk ${selectedIndex + 1}/${manifest.total_chunks}${lineInfo}, release ${meta.blueprint_release}, ${gen ?? 'latest'}).`,
    body: [
      `**File:** \`${entry.path}\` · **Locator:** \`${displayLocator}\`${lineInfo}`,
      `**Pinned citation URL:** ${chunkUrls.citation_url}${chunkUrls.pinned_raw_url ? ` · **Pinned raw:** ${chunkUrls.pinned_raw_url}` : ''}`,
      nextChunk !== null
        ? `**Next chunk:** call \`read_repo_file({ path: "${entry.path}", chunk: ${nextChunk} })\`${manifest.total_chunks >= 4 ? ` · **Exact full-file search:** \`search_in_file({ path: "${entry.path}", query: "..." })\`` : ''}`
        : '**End of file.**',
      '',
      '```',
      text,
      '```',
    ].join('\n'),
    data: {
      path: entry.path,
      slug: entry.slug,
      kind: entry.kind,
      title: entry.title,
      release: meta.blueprint_release,
      generation: gen,
      file_sha256: entry.sha256,
      chunk: selectedIndex,
      total_chunks: manifest.total_chunks,
      next_chunk: nextChunk,
      locator: metaChunk.locator,
      locator_label: displayLocator,
      ...(metaChunk.slice_keys ? { slice_keys: metaChunk.slice_keys } : {}),
      ...(metaChunk.array_range ? { array_range: metaChunk.array_range } : {}),
      ...(metaChunk.part ? { part: metaChunk.part } : {}),
      ...(metaChunk.total_parts ? { total_parts: metaChunk.total_parts } : {}),
      start_line: metaChunk.start_line,
      end_line: metaChunk.end_line,
      bytes: metaChunk.bytes,
      chunk_sha256: metaChunk.sha256,
      locators_available: locatorsList,
      ...chunkUrls,
      text,
    },
  };
}
