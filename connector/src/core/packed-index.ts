// Loads a serialized MiniSearch index with its postings packed into number arrays.
// MiniSearch keeps one Map per term and field. Across the three search indexes that is over 120,000 Maps and almost
// 2 million entries, which nearly filled the 128 MB a Worker may use. The packed form holds the same numbers in the
// same order, so matches, scores and ranking stay the same.
import MiniSearch, { type AsPlainObject, type Options } from 'minisearch';

type Ids = Uint16Array | Uint32Array;

interface Postings {
  /** Passage number and term count of every posting, grouped by term and field. */
  docs: Ids;
  freqs: Ids;
  /** Field of each list, and where the list starts. The next list's start is its end. */
  fields: Uint8Array;
  starts: Uint32Array;
}

/** The passages that hold one term in one field. Read-only stand-in for MiniSearch's Map of passage to count. */
class PostingList {
  private at: number;

  constructor(
    private readonly p: Postings,
    private readonly start: number,
    private readonly end: number,
  ) {
    this.at = start;
  }

  get size(): number {
    return this.end - this.start;
  }

  *keys(): IterableIterator<number> {
    for (let i = this.start; i < this.end; i++) {
      this.at = i;
      yield this.p.docs[i];
    }
  }

  /** MiniSearch asks for each key as it walks `keys()`, so the current position answers without a search. */
  get(doc: number): number | undefined {
    if (this.at < this.end && this.p.docs[this.at] === doc) return this.p.freqs[this.at];
    for (let i = this.start; i < this.end; i++) if (this.p.docs[i] === doc) return this.p.freqs[i];
    return undefined;
  }

  *[Symbol.iterator](): IterableIterator<[number, number]> {
    for (let i = this.start; i < this.end; i++) yield [this.p.docs[i], this.p.freqs[i]];
  }
}

/** One term's lists. Read-only stand-in for MiniSearch's Map of field to passages. */
class PackedTerm {
  constructor(
    private readonly p: Postings,
    private readonly first: number,
    readonly size: number,
  ) {}

  private list(i: number): PostingList {
    return new PostingList(this.p, this.p.starts[i], this.p.starts[i + 1]);
  }

  get(field: number): PostingList | undefined {
    for (let i = this.first; i < this.first + this.size; i++) if (this.p.fields[i] === field) return this.list(i);
    return undefined;
  }

  *[Symbol.iterator](): IterableIterator<[number, PostingList]> {
    for (let i = this.first; i < this.first + this.size; i++) yield [this.p.fields[i], this.list(i)];
  }
}

/**
 * Loads an index written by `JSON.stringify(miniSearch)`. The result is for searching only: adding or removing
 * documents is not supported. Rows are dropped as they are packed, so `text` is never held twice in parsed form.
 */
export function loadPackedIndex(text: string, options: Options): MiniSearch {
  const raw = JSON.parse(text) as AsPlainObject;
  const rows = raw.index as unknown as ([string, Record<string, Record<string, number>>] | null)[];
  if (!Array.isArray(rows) || raw.serializationVersion !== 2) throw new Error('Unsupported search index.');

  let lists = 0;
  let postings = 0;
  let highest = raw.nextId;
  for (const row of rows) {
    for (const field in row![1]) {
      lists++;
      const freqs = row![1][field];
      for (const doc in freqs) {
        postings++;
        if (freqs[doc] > highest) highest = freqs[doc];
      }
    }
  }

  const Numbers = highest > 0xffff ? Uint32Array : Uint16Array;
  const p: Postings = {
    docs: new Numbers(postings),
    freqs: new Numbers(postings),
    fields: new Uint8Array(lists),
    starts: new Uint32Array(lists + 1),
  };

  const search = MiniSearch.loadJS({ ...raw, index: [] }, options);
  const terms = (search as unknown as { _index: { set(term: string, data: PackedTerm): void } })._index;
  let list = 0;
  let at = 0;
  for (let i = 0; i < rows.length; i++) {
    const [term, data] = rows[i]!;
    rows[i] = null;
    const first = list;
    for (const field in data) {
      p.fields[list] = Number(field);
      p.starts[list++] = at;
      const freqs = data[field];
      for (const doc in freqs) {
        p.docs[at] = Number(doc);
        p.freqs[at++] = freqs[doc];
      }
    }
    terms.set(term, new PackedTerm(p, first, list - first));
  }
  p.starts[list] = at;

  if (search.termCount !== rows.length || search.documentCount !== raw.documentCount) throw new Error('Incomplete search index.');
  return search;
}
