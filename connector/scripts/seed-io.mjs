// Local R2 publication consumes the already verified map from readConnectorBundle.
// Immutable generation-scoped staging guarantees that partial uploads, ownership loss,
// or competing publishers never corrupt shards referenced by the currently active meta.json.
import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';

const GEN_RE = /^[a-z0-9][a-z0-9._-]{3,63}$/;

const parseIdentity = (bytes, id) => {
  let meta;
  try { meta = JSON.parse(bytes.toString('utf8')); }
  catch { throw new Error('Invalid existing R2 bundle metadata; inspect local storage before retrying.'); }
  if (!meta || meta.schema !== 'openislet-bundle/1' || meta.id !== id || typeof meta.frozen !== 'boolean') {
    throw new Error('Invalid existing R2 bundle identity or frozen state; inspect local storage before retrying.');
  }
  if (meta.generation !== undefined && (typeof meta.generation !== 'string' || !GEN_RE.test(meta.generation))) {
    throw new Error('Invalid existing R2 bundle generation identifier.');
  }
  return meta;
};

const computeFingerprint = (payloads) => {
  const lines = [...payloads.entries()]
    .filter(([rel]) => rel !== 'meta.json')
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([rel, body]) => `${rel}\t${crypto.createHash('sha256').update(body).digest('hex')}`)
    .join('\n');
  return crypto.createHash('sha256').update(lines, 'utf8').digest('hex');
};

const computeGeneration = (payloads) => `gen-${computeFingerprint(payloads).slice(0, 16)}`;

const shardKey = (id, generation, relative) =>
  generation ? `${id}/generations/${generation}/${relative}` : `${id}/${relative}`;

export async function seedVerifiedBundle(
  bucket,
  id,
  payloads,
  { assertOwned = () => {}, concurrency = 10 } = {},
) {
  assertOwned();
  if (!/^[a-z0-9][a-z0-9.-]{0,79}$/.test(id) || id.includes('..') || !payloads.has('meta.json')) {
    throw new Error('Invalid verified seed bundle.');
  }
  const boundedConcurrency = Math.max(1, Math.min(16, Math.floor(Number(concurrency) || 10)));
  const rawNextMeta = payloads.get('meta.json');
  const nextMetaObj = parseIdentity(rawNextMeta, id);

  const prior = await bucket.get(`${id}/meta.json`);
  assertOwned();
  let priorEtag = null;
  if (prior !== null) {
    priorEtag = prior.etag ?? prior.httpEtag ?? null;
    const priorBytes = Buffer.from(await prior.arrayBuffer());
    const previous = parseIdentity(priorBytes, id);
    if (previous.frozen) {
      // Frozen bundles are immutable: compare against whichever layout (generation or legacy root) is pinned.
      const prevGen = previous.generation ?? null;
      const prevComparable = prevGen && !nextMetaObj.generation
        ? Buffer.from(JSON.stringify({ ...nextMetaObj, generation: prevGen }))
        : rawNextMeta;
      if (!priorBytes.equals(rawNextMeta) && !priorBytes.equals(prevComparable)) {
        throw new Error('R2 bundle is locked; metadata and all payload bytes must remain identical.');
      }
      for (const [relative, body] of payloads) {
        if (relative === 'meta.json') continue;
        const old = await bucket.get(shardKey(id, prevGen, relative));
        assertOwned();
        if (!old || !Buffer.from(await old.arrayBuffer()).equals(body)) {
          throw new Error('R2 bundle is locked; metadata and all payload bytes must remain identical.');
        }
      }
      return { files: 0, bytes: 0, unchangedFrozen: true, generation: prevGen };
    }
  }

  // Derive and enforce content-addressed fingerprint & generation strictly at the seed boundary before any PUT.
  const computedFingerprint = computeFingerprint(payloads);
  if (typeof nextMetaObj.fingerprint === 'string' && nextMetaObj.fingerprint !== computedFingerprint) {
    throw new Error('Bundle metadata fingerprint does not match verified payload inventory; refusing to seed.');
  }
  const expectedGen = `gen-${computedFingerprint.slice(0, 16)}`;
  if (nextMetaObj.generation !== undefined && nextMetaObj.generation !== expectedGen) {
    throw new Error(
      `Bundle generation "${nextMetaObj.generation}" does not match content-derived generation "${expectedGen}"; refusing to overwrite mutable generation prefix.`,
    );
  }
  const nextGen = expectedGen;
  const commitMetaBytes = nextMetaObj.generation === nextGen
    ? rawNextMeta
    : Buffer.from(JSON.stringify({ ...nextMetaObj, generation: nextGen }));

  // Stage all shards strictly under the immutable generation prefix with bounded concurrency.
  const shards = [...payloads.entries()].filter(([relative]) => relative !== 'meta.json');
  let cursor = 0;
  let aborted = false;
  let firstError = null;
  let files = 0;
  let bytes = 0;

  const worker = async () => {
    while (!aborted) {
      const idx = cursor++;
      if (idx >= shards.length) return;
      const [relative, body] = shards[idx];
      try {
        assertOwned();
        const key = shardKey(id, nextGen, relative);
        // Enforce content-addressed immutability: never overwrite an existing generation shard with different bytes.
        const existing = await bucket.get(key);
        assertOwned();
        if (existing !== null) {
          const existingBytes = Buffer.from(await existing.arrayBuffer());
          if (!existingBytes.equals(body)) {
            throw new Error(`Immutable generation shard collision at "${key}"; refusing to overwrite existing bytes.`);
          }
          // Identical bytes already staged under this immutable generation — skip PUT cleanly.
          continue;
        }
        await bucket.put(key, body);
        assertOwned();
        files++;
        bytes += body.length;
      } catch (err) {
        aborted = true;
        if (!firstError) firstError = err;
        return;
      }
    }
  };

  const workers = Array.from({ length: Math.min(boundedConcurrency, Math.max(1, shards.length)) }, () => worker());
  await Promise.allSettled(workers);
  if (firstError) throw firstError;

  // Verify final ownership and conditionally commit meta.json strictly LAST.
  assertOwned();
  const onlyIf = prior === null
    ? { etagDoesNotMatch: '*' }
    : (priorEtag ? { etagMatches: priorEtag } : undefined);

  let committedAfterAmbiguousError = false;
  try {
    const putResult = onlyIf
      ? await bucket.put(`${id}/meta.json`, commitMetaBytes, { onlyIf })
      : await bucket.put(`${id}/meta.json`, commitMetaBytes);
    // R2 conditional put returns null when the precondition fails (competing writer won).
    if (putResult === null) {
      throw new Error('R2 metadata precondition failed: a competing publisher updated this bundle concurrently.');
    }
  } catch (err) {
    // Reconcile ambiguous commit failure: check whether our exact bytes actually committed.
    const check = await bucket.get(`${id}/meta.json`).catch(() => null);
    if (check !== null) {
      const storedBytes = Buffer.from(await check.arrayBuffer());
      if (storedBytes.equals(commitMetaBytes)) {
        committedAfterAmbiguousError = true;
      } else {
        throw err;
      }
    } else {
      throw err;
    }
  }
  assertOwned();
  files++;
  bytes += commitMetaBytes.length;
  return { files, bytes, unchangedFrozen: false, generation: nextGen, committedAfterAmbiguousError };
}

/** Pointer-first rollback: verifies every shard under targetMeta's generation exists and matches its pinned SHA-256 before flipping meta.json. */
export async function rollbackGenerationPointer(bucket, id, targetMetaBytes, { assertOwned = () => {} } = {}) {
  assertOwned();
  const targetMeta = parseIdentity(targetMetaBytes, id);
  if (targetMeta.frozen) throw new Error('Cannot roll back onto a frozen bundle pointer.');
  if (!targetMeta.generation || !Array.isArray(targetMeta.files)) {
    throw new Error('Target rollback metadata must declare a valid generation and file inventory.');
  }
  const current = await bucket.get(`${id}/meta.json`);
  let currentEtag = null;
  if (current !== null) {
    currentEtag = current.etag ?? current.httpEtag ?? null;
    const currentMeta = parseIdentity(Buffer.from(await current.arrayBuffer()), id);
    if (currentMeta.frozen) {
      throw new Error('Cannot roll back away from a frozen active bundle pointer.');
    }
  }
  for (const pin of targetMeta.files) {
    assertOwned();
    const obj = await bucket.get(shardKey(id, targetMeta.generation, pin.path));
    if (!obj) throw new Error(`Rollback aborted: missing shard "${pin.path}" under generation "${targetMeta.generation}".`);
    const body = Buffer.from(await obj.arrayBuffer());
    const digest = crypto.createHash('sha256').update(body).digest('hex');
    if (body.length !== pin.bytes || digest !== pin.sha256) {
      throw new Error(`Rollback aborted: integrity mismatch on shard "${pin.path}" under generation "${targetMeta.generation}".`);
    }
  }
  assertOwned();
  const res = currentEtag
    ? await bucket.put(`${id}/meta.json`, targetMetaBytes, { onlyIf: { etagMatches: currentEtag } })
    : await bucket.put(`${id}/meta.json`, targetMetaBytes);
  if (res === null) throw new Error('Rollback aborted: competing pointer update detected.');
  return { generation: targetMeta.generation };
}

/** Retires obsolete draft generation prefixes while strictly refusing to delete the active generation or any retained prefix. */
export async function garbageCollectOldGenerations(bucket, id, keys, { keepGenerations = [], assertOwned = () => {} } = {}) {
  assertOwned();
  const current = await bucket.get(`${id}/meta.json`);
  if (!current) throw new Error('Cannot GC generations without an active meta.json pointer.');
  const activeMeta = parseIdentity(Buffer.from(await current.arrayBuffer()), id);
  const protectedGens = new Set([activeMeta.generation, ...keepGenerations].filter(Boolean));
  const prefix = `${id}/generations/`;
  const deleted = [];
  for (const key of keys) {
    assertOwned();
    if (!key.startsWith(prefix)) continue;
    const gen = key.slice(prefix.length).split('/')[0];
    if (!gen || protectedGens.has(gen)) continue;
    await bucket.delete(key);
    deleted.push(key);
  }
  return { activeGeneration: activeMeta.generation, deleted };
}
