import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
// @ts-expect-error The executable seeding boundary is exercised directly.
import { seedVerifiedBundle, rollbackGenerationPointer, garbageCollectOldGenerations } from '../scripts/seed-io.mjs';
import { Bundle } from '../src/core/bundle';

const id = 'islet-1.0';
const sha256 = (s: string | Buffer) => crypto.createHash('sha256').update(s).digest('hex');

function makeMeta(frozen: unknown, fileMap: Record<string, string | Buffer> = { payload: 'original' }, extra: Record<string, unknown> = {}) {
  const files = Object.entries(fileMap)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([p, body]) => {
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
      return { path: p, bytes: buf.length, sha256: sha256(buf) };
    });
  const fingerprint = sha256(files.map((f) => `${f.path}\t${f.sha256}`).join('\n'));
  return Buffer.from(JSON.stringify({
    schema: 'openislet-bundle/1',
    id,
    name: 'Test Bundle',
    frozen,
    blueprint_release: 'v0.8.0',
    files,
    fingerprint,
    ...extra,
  }));
}

function payloads(frozen: boolean, fileMap: Record<string, string> = { payload: 'original' }, extra: Record<string, unknown> = {}) {
  const m = new Map<string, Buffer>([['meta.json', makeMeta(frozen, fileMap, extra)]]);
  for (const [k, v] of Object.entries(fileMap)) m.set(k, Buffer.from(v));
  return m;
}

function fixture(prior: Map<string, Buffer> = new Map()) {
  const files = new Map<string, { body: Buffer; etag: string }>();
  let etagCounter = 1;
  for (const [relative, body] of prior) {
    files.set(`${id}/${relative}`, { body: Buffer.from(body), etag: `etag-${etagCounter++}` });
  }
  const writes: string[] = [];
  const bucket = {
    async get(key: string) {
      const entry = files.get(key);
      return entry
        ? { etag: entry.etag, async arrayBuffer() { return Uint8Array.from(entry.body).buffer; } }
        : null;
    },
    async put(key: string, body: Uint8Array, opts?: { onlyIf?: { etagMatches?: string; etagDoesNotMatch?: string } }) {
      const existing = files.get(key);
      if (opts?.onlyIf?.etagDoesNotMatch === '*' && existing) return null;
      if (opts?.onlyIf?.etagMatches && (!existing || existing.etag !== opts.onlyIf.etagMatches)) return null;
      writes.push(key);
      const nextEtag = `etag-${etagCounter++}`;
      files.set(key, { body: Buffer.from(body), etag: nextEtag });
      return { etag: nextEtag };
    },
    async delete(key: string) {
      files.delete(key);
    },
  };
  const store = {
    async read(bundleId: string, rel: string) {
      const entry = files.get(`${bundleId}/${rel}`);
      return entry ? entry.body.toString('utf8') : null;
    },
  };
  return { files, writes, bucket, store };
}

describe('Immutable generation-scoped R2 seed invariants', () => {
  it('makes an identical frozen retry read-only', async () => {
    const f = fixture(payloads(true));
    const r = await seedVerifiedBundle(f.bucket, id, payloads(true));
    expect(r.unchangedFrozen).toBe(true);
    expect(f.writes).toEqual([]);
  });

  it.each(['payload', 'metadata', 'downgrade', 'missing'])('refuses frozen %s changes before any put', async (change) => {
    const f = fixture(payloads(true));
    const next = payloads(true);
    if (change === 'payload') next.set('payload', Buffer.from('changed'));
    if (change === 'metadata') next.set('meta.json', makeMeta(true, { payload: 'original' }, { doi: '10.1234/changed' }));
    if (change === 'downgrade') next.set('meta.json', makeMeta(false));
    if (change === 'missing') f.files.delete(`${id}/payload`);
    const before = new Map([...f.files].map(([k, v]) => [k, Buffer.from(v.body)]));
    await expect(seedVerifiedBundle(f.bucket, id, next)).rejects.toThrow(/locked/);
    expect(f.writes).toEqual([]);
    expect(new Map([...f.files].map(([k, v]) => [k, v.body]))).toEqual(before);
  });

  it.each(['wrong-id', 'frozen-string', 'invalid-json'])('refuses ambiguous stored authority %s', async (change) => {
    const prior = payloads(false);
    prior.set(
      'meta.json',
      change === 'wrong-id'
        ? makeMeta(false, { payload: 'original' }, { id: 'other' })
        : change === 'frozen-string'
          ? makeMeta('false')
          : Buffer.from('{'),
    );
    const f = fixture(prior);
    await expect(seedVerifiedBundle(f.bucket, id, payloads(false))).rejects.toThrow(/Invalid existing/);
    expect(f.writes).toEqual([]);
  });

  it('publishes shards into an immutable generation prefix and commits meta.json strictly last', async () => {
    const f = fixture();
    const r1 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b' }), { concurrency: 2 });
    expect(r1.files).toBe(3);
    expect(f.writes.at(-1)).toBe(`${id}/meta.json`);
    expect(f.writes[0]).toContain(`${id}/generations/${r1.generation}/`);
    // Live Bundle reader resolves shards cleanly through generation prefix with SHA-256 verification.
    const reader = new Bundle(f.store, id);
    expect(await reader.text('a')).toBe('v1-a');
    expect(await reader.text('b')).toBe('v1-b');
  });

  it('keeps the previously published generation 100% readable when a later shard PUT fails mid-upload', async () => {
    const f = fixture();
    const r1 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b', c: 'v1-c' }), { concurrency: 1 });
    let shardPutCount = 0;
    const flakyBucket = {
      ...f.bucket,
      async put(key: string, body: Uint8Array, opts?: any) {
        if (key !== `${id}/meta.json` && ++shardPutCount === 2) throw new Error('injected mid-upload PUT failure');
        return f.bucket.put(key, body, opts);
      },
    };
    await expect(
      seedVerifiedBundle(flakyBucket, id, payloads(false, { a: 'v2-a', b: 'v2-b', c: 'v2-c' }), { concurrency: 1 }),
    ).rejects.toThrow(/injected mid-upload/);
    // Prior live generation MUST remain 100% readable and pass SHA-256 verification!
    const reader = new Bundle(f.store, id);
    expect((await reader.meta()).generation).toBe(r1.generation);
    expect(await reader.text('a')).toBe('v1-a');
    expect(await reader.text('b')).toBe('v1-b');
    expect(await reader.text('c')).toBe('v1-c');
  });

  it('fences competing publishers starting from an empty prefix so a delayed draft cannot clobber a frozen release', async () => {
    const f = fixture();
    // Publisher 1 reads empty prefix, stages shards, pauses before meta.json commit; Publisher 2 commits frozen bundle first.
    let releaseP1Commit!: () => void;
    const p1Paused = new Promise<void>((res) => { releaseP1Commit = res; });
    let p1ReachedCommit!: () => void;
    const p1AtCommit = new Promise<void>((res) => { p1ReachedCommit = res; });

    const p1Bucket = {
      ...f.bucket,
      async put(key: string, body: Uint8Array, opts?: any) {
        if (key === `${id}/meta.json`) {
          p1ReachedCommit();
          await p1Paused;
        }
        return f.bucket.put(key, body, opts);
      },
    };

    const p1 = seedVerifiedBundle(p1Bucket, id, payloads(false, { a: 'stale-draft' }));
    await p1AtCommit;
    const p2 = await seedVerifiedBundle(f.bucket, id, payloads(true, { a: 'frozen-winner' }));
    expect(p2.unchangedFrozen).toBe(false);
    releaseP1Commit();
    await expect(p1).rejects.toThrow(/precondition failed/);

    const reader = new Bundle(f.store, id);
    expect((await reader.meta()).frozen).toBe(true);
    expect(await reader.text('a')).toBe('frozen-winner');
  });

  it('reconciles an ambiguous commit error when meta.json bytes actually landed', async () => {
    const f = fixture();
    const flakyCommitBucket = {
      ...f.bucket,
      async put(key: string, body: Uint8Array, opts?: any) {
        await f.bucket.put(key, body, opts);
        if (key === `${id}/meta.json`) throw new Error('network reset after commit');
      },
    };
    const r = await seedVerifiedBundle(flakyCommitBucket, id, payloads(false, { a: 'landed' }));
    expect(r.committedAfterAmbiguousError).toBe(true);
    const reader = new Bundle(f.store, id);
    expect(await reader.text('a')).toBe('landed');
  });

  it('stops further R2 puts when the local publisher loses ownership', async () => {
    const f = fixture();
    await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b' }));
    let owned = true;
    const beforeMeta = Buffer.from(f.files.get(`${id}/meta.json`)!.body);
    const bucket = {
      ...f.bucket,
      async put(key: string, body: Uint8Array, opts?: any) {
        const res = await f.bucket.put(key, body, opts);
        owned = false;
        return res;
      },
    };
    await expect(
      seedVerifiedBundle(bucket, id, payloads(false, { a: 'v2-a', b: 'v2-b' }), {
        concurrency: 1,
        assertOwned: () => { if (!owned) throw new Error('ownership revoked'); },
      }),
    ).rejects.toThrow(/ownership revoked/);
    expect(f.files.get(`${id}/meta.json`)!.body).toEqual(beforeMeta);
    const reader = new Bundle(f.store, id);
    expect(await reader.text('a')).toBe('v1-a');
    expect(await reader.text('b')).toBe('v1-b');
  });

  it('refuses a spoofed same-generation identifier whose payloads differ from active generation before any shard write', async () => {
    const f = fixture();
    const r1 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b' }));
    const writesBefore = f.writes.length;
    // Different internally consistent inventory trying to reuse r1.generation!
    const spoofed = payloads(false, { a: 'v2-a', b: 'v2-b' }, { generation: r1.generation });
    await expect(seedVerifiedBundle(f.bucket, id, spoofed)).rejects.toThrow(/does not match content-derived generation/);
    expect(f.writes.length).toBe(writesBefore);
    // Active v1 shards remain 100% intact and verified!
    const reader = new Bundle(f.store, id);
    expect(await reader.text('a')).toBe('v1-a');
    expect(await reader.text('b')).toBe('v1-b');
  });

  it('skips redundant PUTs on idempotent same-generation retry and refuses immutable shard collision', async () => {
    const f = fixture();
    const p1 = payloads(false, { a: 'v1-a', b: 'v1-b' });
    const r1 = await seedVerifiedBundle(f.bucket, id, p1);
    const writesAfterFirst = f.writes.length;
    // Retry identical payloads -> shards skipped, only pointer commit allowed (no shard overwrite!)
    const rRetry = await seedVerifiedBundle(f.bucket, id, p1);
    expect(rRetry.generation).toBe(r1.generation);
    expect(f.writes.slice(writesAfterFirst)).toEqual([`${id}/meta.json`]);

    // Simulate pre-existing corrupted shard at target generation key -> must abort before overwriting!
    const corruptedKey = `${id}/generations/${r1.generation}/a`;
    f.files.set(corruptedKey, { body: Buffer.from('corrupted-bytes'), etag: 'etag-corrupt' });
    await expect(seedVerifiedBundle(f.bucket, id, p1)).rejects.toThrow(/Immutable generation shard collision/);
  });

  it('supports pointer-first rollback and retires obsolete generations without deleting the active generation', async () => {
    const f = fixture();
    const r1 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b' }));
    const metaV1 = Buffer.from(f.files.get(`${id}/meta.json`)!.body);
    const r2 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v2-a', b: 'v2-b' }));
    expect(r2.generation).not.toBe(r1.generation);

    // Reader sees v2 before rollback
    expect(await new Bundle(f.store, id).text('a')).toBe('v2-a');

    // Pointer-first rollback back to v1
    await rollbackGenerationPointer(f.bucket, id, metaV1);
    const afterRb = new Bundle(f.store, id);
    expect((await afterRb.meta()).generation).toBe(r1.generation);
    expect(await afterRb.text('a')).toBe('v1-a');

    // GC retires obsolete v2 shards while keeping active v1 shards intact!
    const gc = await garbageCollectOldGenerations(f.bucket, id, [...f.files.keys()]);
    expect(gc.activeGeneration).toBe(r1.generation);
    expect(gc.deleted).toContain(`${id}/generations/${r2.generation}/a`);
    expect(gc.deleted).not.toContain(`${id}/generations/${r1.generation}/a`);
    expect(await new Bundle(f.store, id).text('a')).toBe('v1-a');
    expect(await new Bundle(f.store, id).text('b')).toBe('v1-b');
  });

  it('refuses to roll back away from a frozen active bundle pointer without any writes (R2-OPS-01)', async () => {
    const f = fixture();
    const r1 = await seedVerifiedBundle(f.bucket, id, payloads(false, { a: 'v1-a', b: 'v1-b' }));
    const metaV1 = Buffer.from(f.files.get(`${id}/meta.json`)!.body);
    const r2 = await seedVerifiedBundle(f.bucket, id, payloads(true, { a: 'v2-frozen', b: 'v2-frozen' }));
    expect(r2.generation).not.toBe(r1.generation);

    const writesBefore = f.writes.length;
    await expect(rollbackGenerationPointer(f.bucket, id, metaV1)).rejects.toThrow(/frozen active bundle pointer/i);
    expect(f.writes.length).toBe(writesBefore);
    const reader = new Bundle(f.store, id);
    expect((await reader.meta()).frozen).toBe(true);
    expect((await reader.meta()).generation).toBe(r2.generation);
    expect(await reader.text('a')).toBe('v2-frozen');
  });
});
