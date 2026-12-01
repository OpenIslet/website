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

/** Exact & filtered lookup across the verified public release catalog (IIP ID, OQ, Gate, path, slug, title, or kind). */
export async function findRepoSources(bundle: Bundle, config: Config, input: FindRepoSourcesInput): Promise<Answer> {
  const [meta, catalog] = await Promise.all([bundle.meta(), bundle.repoCatalog()]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;
  const limit = Math.max(1, Math.min(30, Math.floor(input.limit ?? 15)));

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
    if (iipNorm && !e.iip_ids.includes(iipNorm) && !e.path.toLowerCase().includes(iipNorm.replace('-', '').toLowerCase())) continue;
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

    // Boost files where the queried IIP appears in path/header (primary subject) ahead of incidental later-body mentions
    if (iipNorm && (lp.includes(iipNorm.replace('-', '').toLowerCase()) || (e.primary_iip_ids ?? []).includes(iipNorm))) {
      score += 35;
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
  include_scripts?: boolean;
  limit?: number;
}

/** Bounded topic search across all precomputed OpenIslet-authored source chunks (zero inline third-party quotes). */
export async function searchRepoDocs(bundle: Bundle, config: Config, input: SearchRepoDocsInput): Promise<Answer> {
  const q = input.query.trim();
  if (!q) return problem('A search query is required.', ['Give a topic, gene, gate, or parameter such as "HLA-DR", "Islet-SHIELD", "Gate 31", or "CD47 ceiling".']);

  const [meta, catalog, idx] = await Promise.all([bundle.meta(), bundle.repoCatalog(), bundle.repoSearch(Boolean(input.include_scripts))]);
  const origin = originOf(config);
  const gen = meta.generation ?? null;
  const limit = Math.max(1, Math.min(10, Math.floor(input.limit ?? 6)));
  const kindNorm = input.kind?.trim().toLowerCase() || null;

  const bySlug = new Map(catalog.entries.map((e) => [e.slug, e]));
  const rawHits = idx.search(q, {
    boost: { title: 4, path: 3, tags: 3, locator: 2.5, body: 1 },
    prefix: true,
    fuzzy: 0.15,
  });

  const hits: Record<string, unknown>[] = [];
  for (const h of rawHits) {
    if (hits.length >= limit) break;
    const slug = String(h.slug ?? '');
    const entry = bySlug.get(slug);
    if (!entry || entry.access_mode !== 'openislet_source') continue;
    if (kindNorm && entry.kind !== kindNorm) continue;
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
    return {
      summary: `No OpenIslet blueprint, protocol, or verification passages matched "${q}"${input.include_scripts ? ' in scripts' : ''}.`,
      body: `Try shorter keywords, call \`find_repo_sources\` to browse by IIP number or filename, or call \`search_studies\` to search the ${meta.counts.studies}-study Context–Evidence Graph. If you cannot read the relevant passage, explicitly mark the claim **unverified**.`,
      data: { release: meta.blueprint_release, generation: gen, query: q, count: 0, hits: [] },
    };
  }

  const body = hits
    .map(
      (h) =>
        `- **\`${h.path}\`** · \`${h.locator}\` (chunk ${Number(h.chunk) + 1}/${h.total_chunks})\n  ${h.snippet}\n  - Read exact chunk: \`read_repo_file({ path: "${h.path}", chunk: ${h.chunk} })\` · Citation: ${h.citation_url}`,
    )
    .join('\n');

  return {
    summary: `Found ${hits.length} bounded source match${hits.length === 1 ? '' : 'es'} for "${q}" in release ${meta.blueprint_release} (${gen ?? 'latest'}).`,
    body,
    data: { release: meta.blueprint_release, generation: gen, query: q, count: hits.length, hits },
    notes: ['Excerpts come strictly from OpenIslet-authored sources (zero third-party verbatim quotes). For primary studies, use search_studies and get_study.'],
  };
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

  const entry = catalog.entries.find((e) => (rawPath && e.path === rawPath) || (rawSlug && e.slug === rawSlug));
  if (!entry) {
    return problem(`No public release file matches "${rawPath ?? rawSlug}".`, [
      'Call find_repo_sources first to get an exact catalog path or slug.',
    ]);
  }

  const fileUrls = urlsFor(origin, gen, entry);

  if (entry.access_mode === 'study_record_via_ceg') {
    return {
      summary: `\`${entry.path}\` is a study/evidence-graph archive (${(entry.bytes / 1048576).toFixed(2)} MB) and is not served as raw line excerpts inside MCP.`,
      body: md.bullets([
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
        redirect_tools: ['search_studies', 'get_study', 'get_conflicting_evidence'],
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
    const rawLoc = input.locator.trim();
    const target = rawLoc.toLowerCase();
    // Accept "" (RFC 6901 root) or "/" for root JSON chunks, as well as exact or partial locator / locator_label / title matches
    if (rawLoc === '' || rawLoc === '/') {
      const rootChunk = manifest.chunks.find((c) => c.locator === '' || c.locator === '/');
      if (rootChunk) selectedIndex = rootChunk.index;
    } else {
      const exact = manifest.chunks.find(
        (c) =>
          c.locator.toLowerCase() === target ||
          (c.locator_label ?? '').toLowerCase() === target ||
          c.title.toLowerCase() === target,
      );
      const partial =
        exact ??
        manifest.chunks.find(
          (c) =>
            c.locator.toLowerCase().includes(target) ||
            (c.locator_label ?? '').toLowerCase().includes(target) ||
            c.title.toLowerCase().includes(target),
        );
      if (!partial) {
        return problem(`No section or JSON Pointer matched "${input.locator}" in \`${entry.path}\`.`, [
          `Available locators: ${manifest.chunks.slice(0, 20).map((c) => c.locator_label ?? (c.locator || '(root)')).join(', ')}`,
        ]);
      }
      selectedIndex = partial.index;
    }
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
      nextChunk !== null ? `**Next chunk:** call \`read_repo_file({ path: "${entry.path}", chunk: ${nextChunk} })\`` : '**End of file.**',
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
