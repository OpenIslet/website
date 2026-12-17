// In-memory requests against the file handler with a local test bucket. No network access.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { it, expect } from 'vitest';
import { bundleDir, readJson } from './helpers';
// @ts-expect-error Production website JavaScript handler, no declarations.
import { serveFiles } from '../../site-worker/files.js';

it('streams the public graph unchanged at both generation URLs without rendering or chunking it', async () => {
  const meta = readJson('meta.json');
  const file = 'data/extracted/context_evidence_graph.json';
  const publicPin = readJson('repo', 'files', 'manifest.json').artifacts[file];
  const mapping = new Map([
    [meta.id + '/meta.json', 'meta.json'],
    [meta.id + '/generations/' + meta.generation + '/repo/catalog.json', 'repo/catalog.json'],
    [meta.id + '/generations/' + meta.generation + '/repo/files/' + file, 'repo/files/' + file],
  ]);
  const bucketRead = (key: string) => {
    const item = mapping.get(key);
    if (!item) return null;
    const disk = path.join(bundleDir,item);
    return {
      size: statSync(disk).size,
      text() { if (item.endsWith(file)) throw Error('Graph should stream'); return readFileSync(disk, 'utf8'); },
      get body() { return Readable.toWeb(createReadStream(disk)); },
    };
  };
  const env = { BUNDLE: { get:bucketRead, head:bucketRead } };
  for (const version of [meta.generation, 'latest']) {
    const url = 'https://example.invalid/files/' + version + '/' + file;
    const head = await serveFiles(new Request(url, {method:'HEAD'}), env);
    expect(head.status).toBe(200);
    expect(head.headers.get('content-length')).toBe(String(publicPin.bytes));
    expect(head.body).toBeNull();
    const stream = await serveFiles(new Request(url), env);
    expect(stream.status).toBe(200);
    expect(stream.headers.get('x-openislet-generation')).toBe(meta.generation);
    const hash = createHash('sha256');
    for await (const bytes of stream.body) hash.update(bytes);
    expect(hash.digest('hex')).toEqual(publicPin.public_export_sha256 ?? publicPin.sha256);
  }
});
