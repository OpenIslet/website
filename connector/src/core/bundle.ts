// A request-scoped bundle snapshot. Metadata is pinned once; every payload is verified against it.
// Parsed views are reused only inside this snapshot, never indefinitely by a mutable draft ID.
import MiniSearch from 'minisearch';
import searchConfig from './search-config.json';
import type { BundleStore } from './store';
import type {
  CrossTestCoverage,
  Finding,
  GraveyardEntry,
  GraveyardRule,
  LedgerFile,
  Meta,
  BundleFile,
  ModulesFile,
  OpenQuestion,
  PromptStructure,
  RepoCatalogFile,
  RepoChunkManifest,
  StudyIndexRecord,
  TargetGenes,
  Tradeoff,
  VersionsFile,
} from './types';

export class BundleError extends Error {}

// A study file is large and loosely shaped; the tools pick the parts they need.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type StudyFile = Record<string, any>;

export const searchOptions = searchConfig.searchOptions;
const STUDY_CACHE = 24;
/**
 * Per-store immutable-generation cache for heavy read-only indexes (findings, MiniSearch, study index).
 * Every request still reads and verifies `meta.json` fresh; only when `meta.generation` is set and
 * `(bundleId, fingerprint)` matches is the already SHA-256-verified parsed index reused across
 * concurrent calls, keeping 4-way concurrency well under Cloudflare Workers' 128 MB isolate limit.
 * Retaining at most one generation per store guarantees old generations are eligible for GC immediately.
 */
type GenCacheSlot = { key: string; memo: Map<string, Promise<unknown>> };
const sharedGenCache = new WeakMap<BundleStore, GenCacheSlot>();
const scopedGenCache = new Map<string, GenCacheSlot>();

/**
 * Exact-byte verified `meta.json` cache keyed per store and bundle ID.
 * Every request STILL reads `meta.json` fresh from the store; only when the freshly read raw string
 * is character-for-character identical to an already schema- and SHA-256-verified snapshot are the
 * frozen `Meta` object and `ReadonlyMap` inventory reused, eliminating ~40 MB of ephemeral nursery
 * allocations under 16-way concurrent traffic while preserving zero-staleness integrity guarantees.
 */
type VerifiedMetaSnapshot = { raw: string; meta: Meta; pins: ReadonlyMap<string, BundleFile>; generation: string | null };
type PendingMetaVerification = { raw: string; promise: Promise<VerifiedMetaSnapshot> };
const verifiedMetaByStore = new WeakMap<BundleStore, Map<string, VerifiedMetaSnapshot>>();
const verifiedMetaByScope = new Map<string, Map<string, VerifiedMetaSnapshot>>();
const inFlightMetaByStore = new WeakMap<BundleStore, Map<string, PendingMetaVerification>>();
const inFlightMetaByScope = new Map<string, Map<string, PendingMetaVerification>>();
const validPath = (path: string) => /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(path)
  && path.split('/').every(part => part !== '' && part !== '.' && part !== '..');
async function sha256Bytes(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
}
async function sha256(text: string): Promise<string> {
  return sha256Bytes(new TextEncoder().encode(text));
}

function freezeMetadata<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeMetadata(child);
    Object.freeze(value);
  }
  return value;
}

export class Bundle {
  private readonly memo = new Map<string, Promise<unknown>>();
  private readonly studies = new Map<string, StudyFile>();
  private inventory: ReadonlyMap<string, BundleFile> = new Map<string, BundleFile>();
  private metaText: string | null = null;
  private generation: string | null = null;

  constructor(
    readonly store: BundleStore,
    readonly id: string,
  ) {
    if (!/^[a-z0-9][a-z0-9.-]{0,79}$/.test(id) || id.includes('..')) throw new BundleError('Invalid bundle ID.');
  }

  private async readStore(path: string): Promise<string | null> {
    try { return await this.store.read(this.id, path); }
    catch { throw new BundleError('Unable to read bundle storage. Please retry.'); }
  }

  private once<T>(key: string, load: () => Promise<T>): Promise<T> {
    let promise = this.memo.get(key) as Promise<T> | undefined;
    if (!promise) {
      promise = load();
      this.memo.set(key, promise);
      promise.catch(() => this.memo.delete(key));
    }
    return promise;
  }

  /** Shares heavy parsed indexes across concurrent requests on the same immutable `(bundleId, fingerprint)` generation. */
  private onceShared<T>(key: string, load: () => Promise<T>, retain = true): Promise<T> {
    return this.once(key, async () => {
      const m = await this.meta();
      if (!m.generation) return load();
      const cacheKey = `${this.id}:${m.fingerprint}`;
      const scope = this.store.cacheScope;
      let slot = scope ? scopedGenCache.get(scope) : sharedGenCache.get(this.store);
      if (!slot || slot.key !== cacheKey) {
        slot = { key: cacheKey, memo: new Map() };
        if (scope) scopedGenCache.set(scope, slot);
        else sharedGenCache.set(this.store, slot);
      }
      let p = slot.memo.get(key) as Promise<T> | undefined;
      if (!p) {
        p = load();
        slot.memo.set(key, p);
        const forget = () => {
          if (slot && slot.memo.get(key) === p) slot.memo.delete(key);
        };
        p.then(retain ? undefined : forget, forget);
      }
      return p;
    });
  }

  private async readStoreBytes(path: string): Promise<Uint8Array | null> {
    try {
      if (typeof this.store.readBytes === 'function') return await this.store.readBytes(this.id, path);
      const txt = await this.store.read(this.id, path);
      return txt === null ? null : new TextEncoder().encode(txt);
    } catch {
      throw new BundleError('Unable to read bundle storage. Please retry.');
    }
  }

  private async verifiedBytes(path: string): Promise<Uint8Array> {
    if (!validPath(path)) throw new BundleError('Invalid bundle file path.');
    await this.meta();
    if (path === 'meta.json') return new TextEncoder().encode(this.metaText as string);
    const pin = this.inventory.get(path);
    if (!pin) throw new BundleError(`File "${path}" is not listed in the bundle inventory.`);
    const storePath = this.generation ? `generations/${this.generation}/${path}` : path;
    const encoded = await this.readStoreBytes(storePath);
    if (encoded === null) throw new BundleError(`The data bundle "${this.id}" has no file "${path}".`);
    if (encoded.byteLength !== pin.bytes || await sha256Bytes(encoded) !== pin.sha256) {
      throw new BundleError(`Bundle integrity/hash mismatch for "${path}". The bundle may be updating; retry with a fresh request.`);
    }
    return encoded;
  }

  async text(path: string): Promise<string> {
    if (!validPath(path)) throw new BundleError('Invalid bundle file path.');
    await this.meta();
    if (path === 'meta.json') return this.metaText as string;
    return new TextDecoder().decode(await this.verifiedBytes(path));
  }

  json<T>(path: string): Promise<T> {
    return this.once(`json:${path}`, async () => {
      const value = await this.text(path);
      try { return JSON.parse(value) as T; }
      catch { throw new BundleError(`Invalid JSON in bundle file ${path}.`); }
    });
  }

  /** Reads `meta.json` fresh from storage once per request-scoped `Bundle` instance. */
  private rawMeta(): Promise<string | null> {
    return this.once('meta:raw', () => this.readStore('meta.json'));
  }

  /** True when the bundle exists in the store. */
  async exists(): Promise<boolean> {
    return (await this.rawMeta()) !== null;
  }

  meta = (): Promise<Meta> => this.once('meta:snapshot', async () => {
    const raw = await this.rawMeta();
    if (raw === null) throw new BundleError(`The data bundle "${this.id}" has no file "meta.json".`);
    const scope = this.store.cacheScope;
    let bucket = scope ? verifiedMetaByScope.get(scope) : verifiedMetaByStore.get(this.store);
    const cached = bucket?.get(this.id);
    if (cached && cached.raw === raw) {
      this.inventory = cached.pins;
      this.generation = cached.generation;
      this.metaText = raw;
      return cached.meta;
    }
    let pendingBucket = scope ? inFlightMetaByScope.get(scope) : inFlightMetaByStore.get(this.store);
    const pending = pendingBucket?.get(this.id);
    if (pending && pending.raw === raw) {
      const snap = await pending.promise;
      this.inventory = snap.pins;
      this.generation = snap.generation;
      this.metaText = raw;
      return snap.meta;
    }
    const verify = (async (): Promise<VerifiedMetaSnapshot> => {
      let meta: Meta;
      try { meta = JSON.parse(raw) as Meta; }
      catch { throw new BundleError('Invalid bundle metadata JSON.'); }
      if (!meta || meta.schema !== 'openislet-bundle/1' || meta.id !== this.id
        || typeof meta.name !== 'string' || typeof meta.frozen !== 'boolean'
        || typeof meta.blueprint_release !== 'string' || !Array.isArray(meta.files)
        || typeof meta.fingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(meta.fingerprint)) {
        throw new BundleError('Invalid bundle metadata identity or inventory.');
      }
      const pins = new Map<string, BundleFile>();
      for (const pin of meta.files) {
        if (!pin || typeof pin.path !== 'string' || !validPath(pin.path) || pin.path === 'meta.json'
          || !Number.isSafeInteger(pin.bytes) || pin.bytes < 0
          || typeof pin.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(pin.sha256)
          || pins.has(pin.path)) throw new BundleError('Invalid or duplicate bundle inventory entry.');
        pins.set(pin.path, pin);
      }
      const fingerprint = await sha256([...pins.values()].sort((a,b) => a.path < b.path ? -1 : 1)
        .map(pin => `${pin.path}\t${pin.sha256}`).join('\n'));
      if (fingerprint !== meta.fingerprint) throw new BundleError('Bundle inventory fingerprint mismatch.');
      if (meta.generation !== undefined && (typeof meta.generation !== 'string' || !/^[a-z0-9][a-z0-9._-]{3,63}$/.test(meta.generation))) {
        throw new BundleError('Invalid bundle metadata generation identifier.');
      }
      const frozenMeta = freezeMetadata(meta);
      const generation = frozenMeta.generation ?? null;
      const snap: VerifiedMetaSnapshot = { raw, meta: frozenMeta, pins, generation };
      if (!bucket) {
        bucket = new Map();
        if (scope) verifiedMetaByScope.set(scope, bucket);
        else verifiedMetaByStore.set(this.store, bucket);
      }
      bucket.set(this.id, snap);
      return snap;
    })();
    if (!pendingBucket) {
      pendingBucket = new Map();
      if (scope) inFlightMetaByScope.set(scope, pendingBucket);
      else inFlightMetaByStore.set(this.store, pendingBucket);
    }
    const pendingEntry: PendingMetaVerification = { raw, promise: verify };
    pendingBucket.set(this.id, pendingEntry);
    try {
      const snap = await verify;
      this.inventory = snap.pins;
      this.generation = snap.generation;
      this.metaText = raw;
      return snap.meta;
    } finally {
      if (pendingBucket.get(this.id) === pendingEntry) pendingBucket.delete(this.id);
    }
  });
  literatureIndex = () => this.onceShared('literatureIndex', () =>
    this.json<import('./literature').LiteratureIndex>('literature/index.json'));
  // Share concurrent reads, then free the terms when the calls finish. Keeping
  // them alongside the full core search and finding indexes wastes Worker memory.
  literatureTerms = () => this.onceShared('literatureTerms', async () => {
    // Keep only UTF-8 bytes and row offsets. Decode one row after cheap filters,
    // so a keyword search never materializes the entire text index in the heap.
    const bytes = await this.verifiedBytes('literature/terms.txt');
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
    const starts = [0];
    for (let end = bytes.indexOf(10); end >= 0; end = bytes.indexOf(10, end + 1)) starts.push(end + 1);
    return {
      length: starts.length,
      row: (i: number) => decoder.decode(bytes.subarray(starts[i], i + 1 < starts.length ? starts[i + 1] - 1 : bytes.length)),
    };
  }, false);
  studyIndex = () => this.onceShared<StudyIndexRecord[]>('studyIndex', async () => {
    const value = await this.text('studies/index.json');
    try { return JSON.parse(value) as StudyIndexRecord[]; }
    catch { throw new BundleError('Invalid JSON in bundle file studies/index.json.'); }
  });
  versions = () => this.json<VersionsFile>('versions/versions.json');
  rules = () => this.json<GraveyardRule[]>('graveyard/rules.json');
  entries = () => this.json<GraveyardEntry[]>('graveyard/entries.json');
  modules = () => this.json<ModulesFile>('graveyard/modules.json');
  openQuestions = () => this.json<OpenQuestion[]>('questions/open-questions.json');
  ledger = () => this.json<LedgerFile>('contributions/ledger.json');
  targetGenes = () => this.json<TargetGenes>('graph/target-genes.json');
  tradeoffs = () => this.json<Tradeoff[]>('graph/tradeoffs.json');
  async crossTestCoverage(): Promise<CrossTestCoverage[]> {
    await this.meta();
    if (!this.inventory.has('graph/cross-test-coverage.json')) return [];
    return this.json<CrossTestCoverage[]>('graph/cross-test-coverage.json');
  }
  structure = () => this.json<PromptStructure>('prompts/structure.json');
  overview = () => this.json<Record<string, any>>('blueprint/overview.json'); // eslint-disable-line @typescript-eslint/no-explicit-any
  scores = () => this.json<Record<string, any>>('blueprint/scores.json'); // eslint-disable-line @typescript-eslint/no-explicit-any
  sections = () => this.json<{ title: string; inputs_sha256?: string; sections: { id: string; title: string; markdown: string }[] }>('blueprint/sections.json');
  stages = () => this.json<Record<string, any>[]>('roadmap/stages.json'); // eslint-disable-line @typescript-eslint/no-explicit-any

  /**
   * Every finding. Whatever the bundle holds, no paper shows more exact wording than the per-paper ceiling (240 characters at most),
   * so every tool keeps to it. A sentence past the ceiling is withheld like the others, with its fingerprint, so a contributor's
   * quote of it can still be checked.
   */
  findings(): Promise<Finding[]> {
    return this.onceShared('findings', async () => {
      const ceiling = (await this.meta()).quote_policy?.per_paper_verbatim_ceiling_characters;
      const allowed = typeof ceiling === 'number' && Number.isSafeInteger(ceiling) && ceiling >= 0 ? Math.min(ceiling, 240) : 0;
      const used = new Map<string, number>();
      const all: Finding[] = [];
      const bytes = await this.verifiedBytes('findings.jsonl');
      const decoder = new TextDecoder();
      let pos = 0;
      while (pos < bytes.byteLength) {
        let nl = bytes.indexOf(0x0a, pos);
        if (nl === -1) nl = bytes.byteLength;
        let end = nl;
        if (end > pos && bytes[end - 1] === 0x0d) end--;
        if (end > pos) {
          const f = JSON.parse(decoder.decode(bytes.subarray(pos, end))) as Finding;
          if (typeof f.quote === 'string') {
            const total = (used.get(f.pmid) ?? 0) + f.quote.length;
            if (total > allowed) {
              all.push({ ...f, quote: null, quote_sha256: f.quote_sha256 ?? (await sha256(f.quote)) });
              pos = nl + 1;
              continue;
            }
            used.set(f.pmid, total);
          }
          all.push(f);
        }
        pos = nl + 1;
      }
      return all;
    });
  }

  findingsByPmid(): Promise<Map<string, Finding[]>> {
    return this.onceShared('findingsByPmid', async () => {
      const by = new Map<string, Finding[]>();
      for (const f of await this.findings()) {
        const list = by.get(f.pmid);
        if (list) list.push(f);
        else by.set(f.pmid, [f]);
      }
      return by;
    });
  }

  findingsById(): Promise<Map<string, Finding>> {
    return this.onceShared('findingsById', async () => {
      const m = new Map<string, Finding>();
      for (const f of await this.findings()) m.set(f.id, f);
      return m;
    });
  }

  studyByPmid(): Promise<Map<string, StudyIndexRecord>> {
    return this.onceShared('studyByPmid', async () => {
      const m = new Map<string, StudyIndexRecord>();
      for (const s of await this.studyIndex()) m.set(s.pmid, s);
      return m;
    });
  }

  /** Lookup map resolving PMID, queue_id, NCT, DOI, SPL set id, or shard_key to the canonical StudyIndexRecord. */
  studyByAnyId(): Promise<Map<string, StudyIndexRecord>> {
    return this.onceShared('studyByAnyId', async () => {
      const m = new Map<string, StudyIndexRecord>();
      for (const s of await this.studyIndex()) {
        const keys = [s.pmid, s.queue_id, s.id_value, s.shard_key, s.doi].filter((k): k is string => Boolean(k));
        for (const k of keys) {
          m.set(k, s);
          m.set(k.toLowerCase(), s);
        }
      }
      return m;
    });
  }

  /** The full-text search index over studies and findings, loaded from the bundle (built by the bundle script). */
  search(): Promise<MiniSearch> {
    return this.onceShared('search', async () => {
      // MiniSearch 7 loads the terms in a single pass. Drop each input row as
      // it builds the map to avoid keeping two full indexes on a cold Worker.
      const raw = JSON.parse(await this.text('search/index.json'));
      const rows = raw.index;
      if (!Array.isArray(rows)) throw new BundleError('Invalid search postings.');
      raw.index = (function* () {
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          rows[i] = null;
          yield row;
        }
      })();
      const index = MiniSearch.loadJS(raw, { fields: searchConfig.fields, idField: searchConfig.idField });
      if (index.termCount !== rows.length || index.documentCount !== raw.documentCount) {
        throw new BundleError('Incomplete search index.');
      }
      return index;
    });
  }

  /** One study's full record (by PMID, NCT, DOI, SPL set id, queue_id, or shard key), or null if absent. */
  async study(idInput: string): Promise<StudyFile | null> {
    const raw = String(idInput ?? '').trim();
    if (!raw || raw.length > 200) return null;
    await this.meta();
    let shard: string | null = null;
    if (this.inventory.has('studies/index.json')) {
      const byAny = await this.studyByAnyId();
      const rec = byAny.get(raw) ?? byAny.get(raw.toLowerCase());
      shard = rec?.shard_key ?? null;
    }
    if (!shard && /^[A-Za-z0-9._-]{1,100}$/.test(raw)) shard = raw;
    if (!shard) return null;
    const cached = this.studies.get(shard);
    if (cached) return cached;
    const path = `studies/${shard}.json`;
    if (!this.inventory.has(path)) return null;
    const text = await this.text(path);
    const record = JSON.parse(text) as StudyFile;
    this.studies.set(shard, record);
    if (this.studies.size > STUDY_CACHE) this.studies.delete(this.studies.keys().next().value as string);
    return record;
  }

  /** Withheld quotes, found by the fingerprint of the original sentence. Used to check a contributor's quote. */
  quoteFingerprints(): Promise<Map<string, Finding[]>> {
    return this.onceShared('quoteFingerprints', async () => {
      const by = new Map<string, Finding[]>();
      for (const f of await this.findings()) if (f.quote_sha256) by.set(f.quote_sha256, [...(by.get(f.quote_sha256) ?? []), f]);
      return by;
    });
  }

  /** Shared public release catalog built from manifest.public_export_file_inventory. */
  repoCatalog(): Promise<RepoCatalogFile> {
    return this.onceShared('repoCatalog', async () => {
      const raw = await this.text('repo/catalog.json');
      try {
        return JSON.parse(raw) as RepoCatalogFile;
      } catch {
        throw new BundleError('Invalid JSON in bundle file repo/catalog.json.');
      }
    });
  }

  /** Shared slug -> catalog entry map so repo search calls do not rebuild a 900+ entry Map per request. */
  repoCatalogBySlug(): Promise<ReadonlyMap<string, RepoCatalogFile['entries'][number]>> {
    return this.onceShared('repoCatalogBySlug', async () => {
      const catalog = await this.repoCatalog();
      return new Map(catalog.entries.map((e) => [e.slug, e]));
    });
  }

  /** Precomputed MiniSearch index over OpenIslet-authored source chunks (zero inline third-party quotes). */
  repoSearch(includeScripts = false): Promise<MiniSearch> {
    const key = includeScripts ? 'repoScriptsSearch' : 'repoDocsSearch';
    const file = includeScripts ? 'repo/scripts-index.json' : 'repo/search-index.json';
    return this.onceShared(key, async () =>
      MiniSearch.loadJSON(await this.text(file), {
        fields: ['title', 'path', 'locator', 'tags', 'body'],
        storeFields: ['slug', 'path', 'kind', 'title', 'locator', 'chunk', 'total_chunks', 'snippet'],
      }),
    );
  }

  /** Chunk manifest for one openislet_source file (bounded JSON Pointer / Markdown heading locators). */
  async repoChunkManifest(slug: string): Promise<RepoChunkManifest | null> {
    if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) return null;
    await this.meta();
    const manifestPath = `repo/chunks/${slug}/manifest.json`;
    if (!this.inventory.has(manifestPath)) return null;
    return this.json<RepoChunkManifest>(manifestPath);
  }

  /** Reads exactly one precomputed <= 24 KiB chunk of an openislet_source file. */
  async repoChunkText(slug: string, index: number): Promise<string | null> {
    if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug) || !Number.isInteger(index) || index < 0 || index > 9999) return null;
    await this.meta();
    const chunkPath = `repo/chunks/${slug}/${index}.txt`;
    if (!this.inventory.has(chunkPath)) return null;
    return this.text(chunkPath);
  }

  /**
   * Reads a single SHA-256-verified raw file from `repo/files/<relPath>` subject to a strict byte ceiling.
   * Intentionally NOT stored in `onceShared` so transient scans of large scripts never accumulate in Worker memory.
   */
  async repoFileText(relPath: string, maxBytes: number): Promise<string | null> {
    if (!validPath(relPath)) return null;
    await this.meta();
    const bundlePath = `repo/files/${relPath}`;
    const pin = this.inventory.get(bundlePath);
    if (!pin || pin.bytes > maxBytes) return null;
    return this.text(bundlePath);
  }
}
