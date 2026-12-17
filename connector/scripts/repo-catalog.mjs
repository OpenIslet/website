// Builds the shared, verified release catalog (`repo/catalog.json`), precomputed bounded chunks (`<= 24 KiB` each
// with Markdown heading / RFC 6901 JSON Pointer / FASTA / line-range locators), exact verified raw file copies
// (`repo/files/<path>`), and a compact zero-inline-quote MiniSearch index (`repo/search-index.json`) directly from
// `manifest.public_export_file_inventory` — never from hand-maintained allowlists.
import { createHash } from 'node:crypto';
import path from 'node:path';
import MiniSearch from 'minisearch';
import { readPublicArtifact } from './bundle-io.mjs';

export const MAX_CHUNK_BYTES = 24 * 1024; // 24 KiB hard cap per precomputed chunk
export const SOFT_CHUNK_BYTES = 18 * 1024; // target chunk size before splitting
export const MAX_CHUNK_LINES = 250;

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const utf8Bytes = (str) => Buffer.byteLength(str, 'utf8');

const escapeJsonPointer = (token) => String(token).replace(/~/g, '~0').replace(/\//g, '~1');

/** Classify every public inventory path into an access_mode + kind with zero manual per-Wave lists. */
export function classifyPublicPath(rel) {
  if (rel === 'manifest.json') {
    return { access_mode: 'openislet_source', kind: 'manifest', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (rel === 'data/extracted/context_evidence_graph_v1.json' || rel === 'data/extracted/context_evidence_graph.json') {
    return { access_mode: 'study_record_via_ceg', kind: 'evidence_graph', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (
    /^data\/extracted\/\d+\.json$/.test(rel) ||
    /^data\/extracted\/ring1_.*\.jsonl$/.test(rel) ||
    rel === 'data/extracted/cross_study_discovery_graph.json' ||
    rel.startsWith('data/raw/')
  ) {
    return { access_mode: 'study_record_via_ceg', kind: 'study_archive', searchable: false, indexInScripts: false, shipRawInR2: false };
  }
  if (
    rel.startsWith('data/structures/') &&
    (/\.(cif|pdb|pse|png|jpg|jpeg|webp|pdf|gz|zip)$/i.test(rel) || /predicted_aligned_error/i.test(rel))
  ) {
    return { access_mode: 'binary_structure', kind: 'structure_binary', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (/\.(png|jpg|jpeg|webp|gif|ico|pdf|pse|mp4|vtt|woff2?|ttf|gz|zip|tar)$/i.test(rel)) {
    return { access_mode: 'binary_structure', kind: 'binary_asset', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('.github/') || rel.startsWith('.licenses/') || rel === '.gitignore' || rel === 'LICENSE' || rel === 'LICENSE-DATA') {
    return { access_mode: 'openislet_source', kind: 'meta', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (rel === 'ISLET-1-BLUEPRINT.md' || rel === 'README.md' || rel.startsWith('docs/')) {
    return { access_mode: 'openislet_source', kind: 'doc', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/protocols/')) {
    return { access_mode: 'openislet_source', kind: 'protocol', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/constructs/')) {
    return { access_mode: 'openislet_source', kind: 'construct', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/graveyard/')) {
    return { access_mode: 'openislet_source', kind: 'graveyard', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/extracted/')) {
    const base = path.posix.basename(rel);
    if (/^iip\d+_/i.test(base)) {
      return { access_mode: 'openislet_source', kind: 'verification', searchable: true, indexInScripts: false, shipRawInR2: true };
    }
    if (/portfolio|pareto/i.test(base)) {
      return { access_mode: 'openislet_source', kind: 'portfolio', searchable: true, indexInScripts: false, shipRawInR2: true };
    }
    if (/^layer\d+_/i.test(base)) {
      return { access_mode: 'openislet_source', kind: 'atlas', searchable: true, indexInScripts: false, shipRawInR2: true };
    }
    return { access_mode: 'openislet_source', kind: 'extracted_summary', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/omics/')) {
    return { access_mode: 'openislet_source', kind: 'omics', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('data/structures/')) {
    return { access_mode: 'openislet_source', kind: 'structure_note', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('schemas/')) {
    return { access_mode: 'openislet_source', kind: 'schema', searchable: true, indexInScripts: false, shipRawInR2: true };
  }
  if (rel.startsWith('scripts/')) {
    return { access_mode: 'openislet_source', kind: 'script', searchable: false, indexInScripts: true, shipRawInR2: true };
  }
  if (rel.startsWith('tests/')) {
    return { access_mode: 'openislet_source', kind: 'test', searchable: false, indexInScripts: false, shipRawInR2: true };
  }
  return { access_mode: 'openislet_source', kind: 'meta', searchable: false, indexInScripts: false, shipRawInR2: true };
}

/** Deterministic, URL-safe, collision-free slug derived from canonical repo path. */
function makeSlugger() {
  const used = new Set();
  return (rel) => {
    const parsed = path.posix.parse(rel);
    const baseRaw = parsed.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
    let slug = baseRaw.slice(0, 96);
    if (!/^[a-z0-9]/.test(slug)) slug = `f-${slug}`;
    if (used.has(slug)) {
      const full = rel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 108);
      slug = used.has(full) ? `${full.slice(0, 98)}-${sha256(rel).slice(0, 8)}` : full;
    }
    used.add(slug);
    return slug;
  };
}

/** Split an oversized UTF-8 string into strictly <= MAX_CHUNK_BYTES slices without cutting code points. */
function splitByBytes(text, locatorPrefix, title, baseStartLine = 1, extra = {}) {
  const preserveLocator = Boolean(extra.preserveLocator);
  const labelBase = extra.locator_label ?? (locatorPrefix || '/');
  const out = [];
  const lines = text.split('\n');
  let bufLines = [];
  let bufBytes = 0;
  let chunkStartLine = baseStartLine;
  let part = 1;

  const makeMeta = (p, isSingle) => {
    const label = isSingle ? labelBase : `${labelBase} (part ${p})`;
    const loc = preserveLocator ? locatorPrefix : isSingle ? locatorPrefix : `${locatorPrefix} (part ${p})`;
    const item = {
      locator: loc,
      locator_label: label,
      title,
      start_line: chunkStartLine,
      end_line: baseStartLine,
      text: '',
    };
    if (extra.slice_keys) item.slice_keys = extra.slice_keys;
    if (extra.array_range) item.array_range = extra.array_range;
    if (!isSingle) item.part = p;
    return item;
  };

  const flush = (endLine) => {
    if (!bufLines.length) return;
    const body = bufLines.join('\n');
    const isSingle = part === 1 && out.length === 0;
    const item = makeMeta(part, isSingle);
    item.end_line = endLine;
    item.text = body;
    out.push(item);
    bufLines = [];
    bufBytes = 0;
    part++;
  };

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const lineNum = baseStartLine + i;
    // Handle pathological single lines > SOFT_CHUNK_BYTES (e.g. minified JSON or huge FASTA sequence line)
    if (utf8Bytes(line) > SOFT_CHUNK_BYTES) {
      flush(lineNum - 1);
      chunkStartLine = lineNum;
      let start = 0;
      while (start < line.length) {
        let slice = line.slice(start, start + 14000);
        while (utf8Bytes(slice) > MAX_CHUNK_BYTES - 128 && slice.length > 256) {
          slice = slice.slice(0, Math.floor(slice.length * 0.8));
        }
        const item = makeMeta(part, false);
        item.start_line = lineNum;
        item.end_line = lineNum;
        item.text = slice;
        out.push(item);
        part++;
        start += slice.length;
      }
      chunkStartLine = lineNum + 1;
      continue;
    }
    const lineBytes = utf8Bytes(line) + 1;
    if (bufLines.length && (bufBytes + lineBytes > SOFT_CHUNK_BYTES || bufLines.length >= MAX_CHUNK_LINES)) {
      flush(lineNum - 1);
      chunkStartLine = lineNum;
    }
    bufLines.push(line);
    bufBytes += lineBytes;
  }
  flush(baseStartLine + lines.length - 1);
  // If split into multiple parts, label part 1..N explicitly while preserving exact RFC 6901 locator when requested
  if (out.length > 1) {
    for (let idx = 0; idx < out.length; idx++) {
      out[idx].part = idx + 1;
      out[idx].total_parts = out.length;
      out[idx].locator_label = `${labelBase} (part ${idx + 1}/${out.length})`;
      if (!preserveLocator) out[idx].locator = `${locatorPrefix} (part ${idx + 1})`;
    }
  }
  return out;
}

/** Chunk Markdown cleanly by `#`, `##`, `###` headings, sub-splitting any section > SOFT_CHUNK_BYTES. */
function chunkMarkdown(text) {
  const lines = text.split('\n');
  const sections = [];
  let curTitle = 'Overview';
  let curLocator = '#overview';
  let curStart = 1;
  let curLines = [];
  let inFence = false;

  const pushSection = (endLine) => {
    const body = curLines.join('\n').trimEnd();
    if (!body.trim()) return;
    sections.push({ locator: curLocator, title: curTitle, start_line: curStart, end_line: endLine, text: body });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line.trim())) inFence = !inFence;
    const h = !inFence ? /^(#{1,3})\s+(.+?)\s*$/.exec(line) : null;
    if (h && curLines.length) {
      pushSection(i);
      const headingText = h[2].replace(/[`*_]/g, '').trim();
      curTitle = headingText.slice(0, 120);
      curLocator = `#${headingText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72) || `section-${sections.length + 1}`}`;
      curStart = i + 1;
      curLines = [line];
    } else {
      if (h && !curLines.length) {
        const headingText = h[2].replace(/[`*_]/g, '').trim();
        curTitle = headingText.slice(0, 120);
        curLocator = `#${headingText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72) || 'top'}`;
      }
      curLines.push(line);
    }
  }
  pushSection(lines.length);

  // Merge consecutive tiny sections (< 4 KB combined) when safe, and split oversized ones cleanly.
  const chunks = [];
  for (const sec of sections) {
    if (utf8Bytes(sec.text) <= MAX_CHUNK_BYTES && sec.text.split('\n').length <= MAX_CHUNK_LINES) {
      chunks.push(sec);
    } else {
      chunks.push(...splitByBytes(sec.text, sec.locator, sec.title, sec.start_line));
    }
  }
  return chunks.length ? chunks : splitByBytes(text, '#document', 'Document', 1);
}

/** Chunk JSON by strictly resolvable RFC 6901 JSON Pointer paths ("" for root), with slice/part metadata separate. */
function chunkJson(text, fileName) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return splitByBytes(text, 'L1', fileName, 1);
  }

  const chunks = [];
  const emitNode = (pointer, value, depth) => {
    const pretty = JSON.stringify(value, null, 2);
    const displayPtr = pointer === '' ? '(root)' : pointer;
    if (utf8Bytes(pretty) <= SOFT_CHUNK_BYTES) {
      const header = `// RFC 6901 JSON Pointer: ${pointer === '' ? '"" (root)' : pointer}\n`;
      const body = header + pretty;
      if (utf8Bytes(body) <= MAX_CHUNK_BYTES) {
        chunks.push({
          locator: pointer,
          locator_label: pointer === '' ? '(root)' : pointer,
          title: pointer === '' ? fileName : pointer,
          start_line: null,
          end_line: null,
          text: body,
        });
        return;
      }
    }
    if (Array.isArray(value) && value.length > 1) {
      // Group consecutive array elements into <= SOFT_CHUNK_BYTES slices; keep RFC 6901 pointer exact
      let batch = [];
      let batchStart = 0;
      let batchBytes = 64;
      const flushBatch = (endIdx) => {
        if (!batch.length) return;
        const single = batchStart === endIdx;
        const rfcPtr = single ? `${pointer}/${batchStart}` : pointer;
        const label = single ? `${pointer}/${batchStart}` : `${displayPtr}[${batchStart}..${endIdx}]`;
        const arrayRange = single ? undefined : [batchStart, endIdx];
        const body = `// RFC 6901 JSON Pointer: ${rfcPtr === '' ? '"" (root)' : rfcPtr}${arrayRange ? ` · items ${batchStart}..${endIdx}` : ''}\n` + JSON.stringify(single ? batch[0] : batch, null, 2);
        if (utf8Bytes(body) <= MAX_CHUNK_BYTES) {
          chunks.push({
            locator: rfcPtr,
            locator_label: label,
            ...(arrayRange ? { array_range: arrayRange } : {}),
            title: label,
            start_line: null,
            end_line: null,
            text: body,
          });
        } else if (single && depth < 3) {
          emitNode(`${pointer}/${batchStart}`, batch[0], depth + 1);
        } else {
          chunks.push(...splitByBytes(body, rfcPtr, label, 1, { preserveLocator: true, locator_label: label, ...(arrayRange ? { array_range: arrayRange } : {}) }));
        }
        batch = [];
        batchBytes = 64;
      };
      for (let i = 0; i < value.length; i++) {
        const itemPretty = JSON.stringify(value[i], null, 2);
        const itemBytes = utf8Bytes(itemPretty) + 4;
        if (itemBytes > SOFT_CHUNK_BYTES) {
          flushBatch(i - 1);
          if (depth < 3) emitNode(`${pointer}/${i}`, value[i], depth + 1);
          else {
            const elemPtr = `${pointer}/${i}`;
            chunks.push(...splitByBytes(`// RFC 6901 JSON Pointer: ${elemPtr}\n${itemPretty}`, elemPtr, elemPtr, 1, { preserveLocator: true, locator_label: elemPtr }));
          }
          batchStart = i + 1;
          continue;
        }
        if (batch.length && batchBytes + itemBytes > SOFT_CHUNK_BYTES) {
          flushBatch(i - 1);
          batchStart = i;
        }
        if (!batch.length) batchStart = i;
        batch.push(value[i]);
        batchBytes += itemBytes;
      }
      flushBatch(value.length - 1);
      return;
    }
    if (value && typeof value === 'object' && !Array.isArray(value) && depth < 3) {
      const entries = Object.entries(value);
      if (entries.length > 1) {
        // Pack small sibling scalar/object keys together; emit strictly resolvable RFC 6901 pointer (child or parent container)
        let smallObj = Object.create(null);
        let smallKeys = [];
        let smallBytes = 64;
        const flushSmall = () => {
          if (!smallKeys.length) return;
          const single = smallKeys.length === 1;
          const rfcPtr = single ? `${pointer}/${escapeJsonPointer(smallKeys[0])}` : pointer;
          const label = single
            ? `${pointer}/${escapeJsonPointer(smallKeys[0])}`
            : `${displayPtr} (${smallKeys[0]}..${smallKeys[smallKeys.length - 1]})`;
          const sliceKeys = single ? undefined : [...smallKeys];
          const body = `// RFC 6901 JSON Pointer: ${rfcPtr === '' ? '"" (root)' : rfcPtr}${sliceKeys ? ` · keys ${smallKeys[0]}..${smallKeys[smallKeys.length - 1]}` : ''}\n` + JSON.stringify(single ? smallObj[smallKeys[0]] : smallObj, null, 2);
          if (utf8Bytes(body) <= MAX_CHUNK_BYTES) {
            chunks.push({
              locator: rfcPtr,
              locator_label: label,
              ...(sliceKeys ? { slice_keys: sliceKeys } : {}),
              title: label,
              start_line: null,
              end_line: null,
              text: body,
            });
          } else {
            chunks.push(...splitByBytes(body, rfcPtr, label, 1, { preserveLocator: true, locator_label: label, ...(sliceKeys ? { slice_keys: sliceKeys } : {}) }));
          }
          smallObj = Object.create(null);
          smallKeys = [];
          smallBytes = 64;
        };
        for (const [k, v] of entries) {
          const childPtr = `${pointer}/${escapeJsonPointer(k)}`;
          const childPretty = JSON.stringify({ [k]: v }, null, 2);
          const childBytes = utf8Bytes(childPretty);
          if (childBytes > SOFT_CHUNK_BYTES) {
            flushSmall();
            emitNode(childPtr, v, depth + 1);
          } else {
            if (smallKeys.length && smallBytes + childBytes > SOFT_CHUNK_BYTES) {
              flushSmall();
            }
            smallObj[k] = v;
            smallKeys.push(k);
            smallBytes += childBytes;
          }
        }
        flushSmall();
        return;
      }
    }
    const label = pointer === '' ? '(root)' : pointer;
    chunks.push(
      ...splitByBytes(`// RFC 6901 JSON Pointer: ${pointer === '' ? '"" (root)' : pointer}\n${pretty}`, pointer, label, 1, {
        preserveLocator: true,
        locator_label: label,
      }),
    );
  };

  emitNode('', parsed, 0);
  return chunks.length ? chunks : splitByBytes(text, '', fileName, 1, { preserveLocator: true, locator_label: '(root)' });
}

/** Chunk FASTA cleanly on `>` record boundaries. */
function chunkFasta(text, fileName) {
  const lines = text.split('\n');
  const records = [];
  let curHeader = null;
  let curStart = 1;
  let curLines = [];

  const flush = (endLine) => {
    if (!curLines.length) return;
    const title = (curHeader ?? fileName).slice(0, 120);
    const idToken = (curHeader ?? fileName).split(/\s+/)[0].slice(0, 72);
    records.push({ locator: `>${idToken}`, title, start_line: curStart, end_line: endLine, text: curLines.join('\n').trimEnd() });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('>')) {
      flush(i);
      curHeader = line.slice(1).trim();
      curStart = i + 1;
      curLines = [line];
    } else {
      curLines.push(line);
    }
  }
  flush(lines.length);

  const chunks = [];
  for (const r of records) {
    if (utf8Bytes(r.text) <= MAX_CHUNK_BYTES) chunks.push(r);
    else chunks.push(...splitByBytes(r.text, r.locator, r.title, r.start_line));
  }
  return chunks.length ? chunks : splitByBytes(text, '>fasta', fileName, 1);
}

function chunkSourceFile(rel, text) {
  const ext = path.posix.extname(rel).toLowerCase();
  const base = path.posix.basename(rel);
  let chunks;
  if (ext === '.md') chunks = chunkMarkdown(text);
  else if (ext === '.json') chunks = chunkJson(text, base);
  else if (ext === '.fasta' || ext === '.fa') chunks = chunkFasta(text, base);
  else chunks = splitByBytes(text, `L1`, base, 1);

  // Enforce hard byte invariant across every single emitted chunk
  const verified = [];
  const isJson = ext === '.json';
  for (const c of chunks) {
    const b = utf8Bytes(c.text);
    if (b <= MAX_CHUNK_BYTES) {
      verified.push(c);
    } else {
      verified.push(
        ...splitByBytes(c.text, c.locator, c.title, c.start_line ?? 1, {
          preserveLocator: isJson,
          locator_label: c.locator_label ?? (c.locator || '(root)'),
          slice_keys: c.slice_keys,
          array_range: c.array_range,
        }),
      );
    }
  }
  return verified.map((c, idx) => {
    const buf = Buffer.from(c.text, 'utf8');
    if (buf.length > MAX_CHUNK_BYTES) {
      throw new Error(`Chunk ${idx} of ${rel} exceeded MAX_CHUNK_BYTES (${buf.length} > ${MAX_CHUNK_BYTES})`);
    }
    return {
      index: idx,
      locator: c.locator,
      locator_label: c.locator_label ?? (c.locator === '' ? '(root)' : c.locator),
      ...(c.slice_keys ? { slice_keys: c.slice_keys } : {}),
      ...(c.array_range ? { array_range: c.array_range } : {}),
      ...(c.part ? { part: c.part } : {}),
      ...(c.total_parts ? { total_parts: c.total_parts } : {}),
      title: c.title,
      start_line: c.start_line,
      end_line: c.end_line,
      bytes: buf.length,
      sha256: sha256(buf),
      text: c.text,
      buf,
    };
  });
}

function extractTitle(rel, text) {
  const ext = path.posix.extname(rel).toLowerCase();
  if (ext === '.md') {
    const m = /^#\s+(.+?)\s*$/m.exec(text.slice(0, 4096));
    if (m) return m[1].replace(/[`*_]/g, '').trim().slice(0, 160);
  }
  if (ext === '.json') {
    try {
      const head = JSON.parse(text);
      for (const k of ['title', 'protocol_title', 'contract_title', 'name', 'purpose', 'description', 'protocol_id', 'contract_id']) {
        if (typeof head?.[k] === 'string' && head[k].trim()) return head[k].trim().slice(0, 160);
      }
    } catch { /* ignore */ }
  }
  if (ext === '.fasta') {
    const m = /^>(.+)$/m.exec(text.slice(0, 2048));
    if (m) return m[1].trim().slice(0, 160);
  }
  if (ext === '.py') {
    const m = /^"""\s*([^\n]+)/m.exec(text.slice(0, 1024));
    if (m) return m[1].replace(/"""\s*$/, '').trim().slice(0, 160);
  }
  return path.posix.basename(rel);
}

// Split sequence accessions can look like question IDs at the end of a source line.
function extractTags(rel, text, questionIds, ruleIds) {
  // Scan full canonical text so later references in long docs/JSONs are never dropped, while separately recording header/path primary IDs for ranking.
  const fullSample = `${rel}\n${text}`;
  const headSample = `${rel}\n${text.slice(0, 8192)}`;
  const scan = (src) => {
    const iips = new Set();
    for (const m of src.matchAll(/\bIIP[-_ ]?0*(\d{1,4})\b/gi)) {
      iips.add(`IIP-${m[1].padStart(4, '0')}`);
    }
    const oqs = new Set();
    for (const m of src.matchAll(/\bOQ[-_ ]?0*(\d{1,3})\b/gi)) {
      const id = `OQ-${m[1].padStart(3, '0')}`;
      if (questionIds.has(id)) oqs.add(id);
    }
    const gates = new Set();
    for (const m of src.matchAll(/\bGATE[-_ ]?(0[A-Z]|\d{1,2}[A-Z]?)\b/gi)) {
      gates.add(`GATE-${m[1].toUpperCase()}`);
    }
    const gys = new Set();
    for (const m of src.matchAll(/\bGY[-_ ]?0*(\d{1,3})\b/gi)) {
      const id = `GY-${m[1].padStart(3, '0')}`;
      if (ruleIds.has(id)) gys.add(id);
    }
    return {
      iip_ids: [...iips].sort(),
      oq_ids: [...oqs].sort(),
      gate_ids: [...gates].sort(),
      gy_ids: [...gys].sort(),
    };
  };
  const all = scan(fullSample);
  const head = scan(headSample);
  return {
    ...all,
    primary_iip_ids: head.iip_ids,
  };
}

export const REPO_SEARCH_OPTIONS = {
  fields: ['title', 'path', 'locator', 'tags', 'body'],
  storeFields: ['slug', 'path', 'kind', 'title', 'locator', 'chunk', 'total_chunks', 'snippet'],
  searchOptions: {
    boost: { title: 4, path: 3, tags: 3, locator: 2.5, body: 1 },
    prefix: true,
    fuzzy: 0.15,
  },
};

function sanitizeIndexBody(text) {
  // Index across the full bounded chunk (<= 24 KiB) without mid-chunk truncation so ordinary terms
  // in the middle of long sections remain searchable while stripping hex digests, raw sequences, and dense decimals.
  return text
    .replace(/\b[0-9a-f]{24,}\b/gi, ' ') // strip SHA-256 / long hex digests
    .replace(/\b[ACGTUN]{24,}\b/g, ' ') // strip raw nucleotide runs (FASTA headers stay indexed!)
    .replace(/\b-?\d+\.\d{3,}\b/g, ' ') // strip high-precision numeric arrays
    .replace(/[\[\]{}",:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeSnippet(text) {
  const clean = text
    .replace(/^\/\/\s*(?:RFC 6901 )?JSON Pointer:[^\n]*\n?/m, '')
    .replace(/[#`*>\[\]{}"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > 220 ? `${clean.slice(0, 217).trimEnd()}…` : clean;
}

/**
 * Builds the complete shared release catalog and bounded chunks from a verified public export directory.
 */
export function buildRepoCatalog({ exportDir, manifest, manifestBytes, releaseVersion, questionIds, ruleIds }) {
  const slugOf = makeSlugger();
  const extraFiles = new Map();
  const entries = [];
  const searchDocs = [];
  const scriptSearchDocs = [];

  const allPaths = [...manifest.public_export_file_inventory].sort();
  // Include manifest.json itself as a verified public source artifact
  const inventoryWithManifest = [...allPaths, 'manifest.json'];

  for (const rel of inventoryWithManifest) {
    const cls = classifyPublicPath(rel);
    const pin = rel === 'manifest.json' ? { bytes: manifestBytes.length, sha256: sha256(manifestBytes) } : manifest.artifacts[rel];
    const expectedSha = pin.public_export_sha256 ?? pin.sha256;
    let bytes = null;
    if (cls.shipRawInR2 || cls.access_mode === 'openislet_source') {
      bytes = rel === 'manifest.json' ? manifestBytes : readPublicArtifact(exportDir, manifest, rel);
      if (bytes.length !== pin.bytes || sha256(bytes) !== expectedSha) {
        throw new Error(`Repo catalog byte/hash verification failed for ${rel}`);
      }
    }
    const byteLength = bytes ? bytes.length : pin.bytes;

    const slug = slugOf(rel);
    if (cls.shipRawInR2 && bytes) {
      extraFiles.set(`repo/files/${rel}`, bytes);
    }

    let title = path.posix.basename(rel);
    let tags = { iip_ids: [], oq_ids: [], gate_ids: [], gy_ids: [] };
    let chunkCount = 0;
    let locatorsPreview = [];

    if (cls.access_mode === 'openislet_source' && bytes) {
      const text = bytes.toString('utf8');
      title = extractTitle(rel, text);
      tags = extractTags(rel, text, questionIds, ruleIds);
      const chunks = chunkSourceFile(rel, text);
      chunkCount = chunks.length;
      locatorsPreview = chunks.slice(0, 20).map((c) => c.locator_label ?? (c.locator || '(root)'));

      const chunkManifest = {
        schema: 'openislet-chunks/1',
        slug,
        path: rel,
        kind: cls.kind,
        title,
        bytes: byteLength,
        sha256: expectedSha,
        total_chunks: chunks.length,
        chunks: chunks.map((c) => ({
          index: c.index,
          locator: c.locator,
          locator_label: c.locator_label,
          ...(c.slice_keys ? { slice_keys: c.slice_keys } : {}),
          ...(c.array_range ? { array_range: c.array_range } : {}),
          ...(c.part ? { part: c.part } : {}),
          ...(c.total_parts ? { total_parts: c.total_parts } : {}),
          title: c.title,
          start_line: c.start_line,
          end_line: c.end_line,
          bytes: c.bytes,
          sha256: c.sha256,
        })),
      };
      extraFiles.set(`repo/chunks/${slug}/manifest.json`, Buffer.from(JSON.stringify(chunkManifest)));
      for (const c of chunks) {
        extraFiles.set(`repo/chunks/${slug}/${c.index}.txt`, c.buf);
        if (cls.searchable || cls.indexInScripts) {
          // Bound and sanitize indexed body so MiniSearch JSON stays tiny (< 2.5 MB) while preserving full semantic recall
          const indexedBody = sanitizeIndexBody(c.text);
          const doc = {
            id: `${slug}:${c.index}`,
            slug,
            path: rel,
            kind: cls.kind,
            title,
            locator: c.locator,
            chunk: c.index,
            total_chunks: chunks.length,
            tags: [...tags.iip_ids, ...tags.oq_ids, ...tags.gate_ids, ...tags.gy_ids].join(' '),
            body: indexedBody,
            snippet: makeSnippet(c.text),
          };
          if (cls.searchable) searchDocs.push(doc);
          else if (cls.indexInScripts) scriptSearchDocs.push(doc);
        }
      }
    }

    entries.push({
      slug,
      path: rel,
      kind: cls.kind,
      access_mode: cls.access_mode,
      shipped_in_r2: Boolean(cls.shipRawInR2),
      searchable: Boolean(cls.searchable),
      title,
      bytes: byteLength,
      sha256: expectedSha,
      chunk_count: chunkCount,
      locators_preview: locatorsPreview,
      ...tags,
    });
  }

  // Build compact MiniSearch indexes
  const mainIndex = new MiniSearch({
    fields: REPO_SEARCH_OPTIONS.fields,
    storeFields: REPO_SEARCH_OPTIONS.storeFields,
    searchOptions: REPO_SEARCH_OPTIONS.searchOptions,
  });
  mainIndex.addAll(searchDocs);
  const mainIndexBuf = Buffer.from(JSON.stringify(mainIndex.toJSON()));
  extraFiles.set('repo/search-index.json', mainIndexBuf);

  const scriptIndex = new MiniSearch({
    fields: REPO_SEARCH_OPTIONS.fields,
    storeFields: REPO_SEARCH_OPTIONS.storeFields,
    searchOptions: REPO_SEARCH_OPTIONS.searchOptions,
  });
  scriptIndex.addAll(scriptSearchDocs);
  extraFiles.set('repo/scripts-index.json', Buffer.from(JSON.stringify(scriptIndex.toJSON())));

  // Hard build-time zero-quote / exclusion audit
  const forbiddenInChunks = entries.filter((e) => e.access_mode !== 'openislet_source' && e.chunk_count > 0);
  if (forbiddenInChunks.length) {
    throw new Error(`Zero-quote guard failed: non-openislet_source files were chunked: ${forbiddenInChunks.map((e) => e.path).join(', ')}`);
  }
  const indexText = mainIndexBuf.toString('utf8');
  if (/data\/extracted\/\d+\.json|ring1_study_dossiers|ring1_atomic_effects|context_evidence_graph_v1\.json/.test(indexText)) {
    // Allow plain text mentions inside docs (e.g. README), but verify zero indexed doc paths belong to study_record_via_ceg
    for (const d of [...searchDocs, ...scriptSearchDocs]) {
      const cls = classifyPublicPath(d.path);
      if (cls.access_mode !== 'openislet_source') {
        throw new Error(`Zero-quote guard failed: ${d.path} entered repo search index`);
      }
    }
  }

  const catalog = {
    schema: 'openislet-catalog/1',
    blueprint_release: releaseVersion,
    inventory_count: allPaths.length,
    total_catalog_entries: entries.length,
    openislet_source_count: entries.filter((e) => e.access_mode === 'openislet_source').length,
    r2_file_count: entries.filter((e) => e.shipped_in_r2).length,
    indexed_chunks: searchDocs.length,
    indexed_script_chunks: scriptSearchDocs.length,
    max_chunk_bytes: MAX_CHUNK_BYTES,
    entries,
  };
  extraFiles.set('repo/catalog.json', Buffer.from(JSON.stringify(catalog)));

  return { catalog, extraFiles };
}
