// Where a bundle's files come from. The connector reads them from R2 when deployed and from a folder when tested
// locally, through the same small interface.

export interface BundleStore {
  /** The text of one file in a bundle, or null if the bundle or the file does not exist. */
  read(bundleId: string, path: string): Promise<string | null>;
  /** Optional raw-byte read (avoids UTF-16 string + TextEncoder double-buffering on large files). */
  readBytes?(bundleId: string, path: string): Promise<Uint8Array | null>;
  /**
   * Optional isolate-level cache namespace for immutable generation-pinned indexes.
   * When provided by the Worker runtime, concurrent requests share SHA-256-verified
   * parsed indexes for the same `(bundleId, fingerprint)` even if `env.BUNDLE` is a
   * fresh proxy per invocation; tests omit it so each store instance stays isolated.
   */
  readonly cacheScope?: string;
}

/** The subset of an R2 bucket the connector uses. */
export interface R2Like {
  get(key: string): Promise<{ text(): Promise<string>; arrayBuffer?(): Promise<ArrayBuffer> } | null>;
}

export class R2Store implements BundleStore {
  constructor(
    private readonly bucket: R2Like,
    readonly cacheScope?: string,
  ) {}
  async read(bundleId: string, path: string): Promise<string | null> {
    const object = await this.bucket.get(`${bundleId}/${path}`);
    return object ? object.text() : null;
  }
  async readBytes(bundleId: string, path: string): Promise<Uint8Array | null> {
    const object = await this.bucket.get(`${bundleId}/${path}`);
    if (!object) return null;
    if (typeof object.arrayBuffer === 'function') return new Uint8Array(await object.arrayBuffer());
    return new TextEncoder().encode(await object.text());
  }
}

/** An in-memory store, for tests that need a small custom bundle. */
export class MemoryStore implements BundleStore {
  constructor(private readonly files: Record<string, string>) {}
  async read(bundleId: string, path: string): Promise<string | null> {
    return this.files[`${bundleId}/${path}`] ?? null;
  }
}
