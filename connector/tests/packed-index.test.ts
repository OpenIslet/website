// The search indexes are held in a packed form (src/core/packed-index.ts) so that they fit in a Worker's 128 MB.
// These tests hold it to two promises: the same answers as MiniSearch's own loader, and a bounded size.
import fs from 'node:fs';
import path from 'node:path';
import MiniSearch, { type SearchOptions } from 'minisearch';
import { describe, expect, it } from 'vitest';
import { searchOptions } from '../src/core/bundle';
import { loadPackedIndex } from '../src/core/packed-index';
import config from '../src/core/search-config.json';
import { bundle, bundleDir, forceGc } from './helpers';

const repo = {
  fields: ['title', 'path', 'locator', 'tags', 'body'],
  storeFields: ['slug', 'path', 'kind', 'title', 'locator', 'chunk', 'total_chunks', 'snippet'],
};
const repoSearch: SearchOptions = { boost: { title: 4, path: 3, tags: 3, locator: 2.5, body: 1 }, prefix: true, fuzzy: 0.15 };
const indexes = [
  { file: 'search/index.json', options: { fields: config.fields, idField: config.idField }, search: searchOptions as SearchOptions },
  { file: 'repo/search-index.json', options: repo, search: repoSearch },
  { file: 'repo/scripts-index.json', options: repo, search: repoSearch },
];
const queries = ['CD47 hypoxia TSP-1', 'graft survival', 'macrophge', 'gate 52', 'HLA-DR', 'β-cell', 'def main', '1', 'no-such-term-zzzz'];

describe('packed search index', () => {
  it.each(indexes)('gives the same matches, scores and order as MiniSearch for $file', ({ file, options, search }) => {
    const text = fs.readFileSync(path.join(bundleDir, file), 'utf8');
    const original = MiniSearch.loadJSON(text, options);
    const packed = loadPackedIndex(text, options);
    expect(packed.termCount).toBe(original.termCount);
    expect(JSON.stringify(packed) === JSON.stringify(original)).toBe(true);
    for (const q of queries) {
      const want = original.search(q, search);
      expect(JSON.stringify(packed.search(q, search)) === JSON.stringify(want), q).toBe(true);
    }
    expect(original.search('CD47', search).length).toBeGreaterThan(0);
  });

  it('keeps counts above 65,535 and rejects an index it cannot read', () => {
    const small = new MiniSearch({ fields: ['body'] });
    small.add({ id: 1, body: 'islet '.repeat(70_000) });
    small.add({ id: 2, body: 'islet graft' });
    const text = JSON.stringify(small);
    expect(loadPackedIndex(text, { fields: ['body'] }).search('islet')).toEqual(small.search('islet'));
    expect(() => loadPackedIndex(JSON.stringify({ ...JSON.parse(text), serializationVersion: 1 }), { fields: ['body'] })).toThrow();
    expect(() => loadPackedIndex(JSON.stringify({ ...JSON.parse(text), index: null }), { fields: ['body'] })).toThrow();
  });

  it('holds all three indexes within the memory budget', async () => {
    const used = () => {
      forceGc();
      const m = process.memoryUsage();
      return (m.heapUsed + m.arrayBuffers) / 1024 / 1024;
    };
    const b = bundle();
    await b.meta();
    const before = used();
    const held = [await b.search(), await b.repoSearch(false), await b.repoSearch(true)];
    const mb = used() - before;
    expect(held).toHaveLength(3);
    expect(mb).toBeLessThan(80);
  });
});
