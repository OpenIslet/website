// Reads a bundle from a folder: connector/bundle/<id>/. Used by the tests and the local command line, never by the Worker.
// @ts-expect-error Shared JavaScript boundary is exercised by Vitest.
import { readRegularFile } from '../../scripts/regular-files.mjs';
import type { BundleStore } from '../core/store';

const GEN_PREFIX = /^generations\/[a-z0-9][a-z0-9._-]{3,63}\//;

export class FsStore implements BundleStore {
  constructor(private readonly root: string) {}
  private readBuffer(bundleId: string, file: string): Buffer | null {
    try {
      return readRegularFile(this.root, `${bundleId}/${file}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        if (GEN_PREFIX.test(file)) {
          try {
            return readRegularFile(this.root, `${bundleId}/${file.replace(GEN_PREFIX, '')}`);
          } catch (fallbackErr) {
            if ((fallbackErr as NodeJS.ErrnoException).code === 'ENOENT') return null;
            throw fallbackErr;
          }
        }
        return null;
      }
      throw error;
    }
  }
  async read(bundleId: string, file: string): Promise<string | null> {
    const buf = this.readBuffer(bundleId, file);
    return buf === null ? null : buf.toString('utf8');
  }
  async readBytes(bundleId: string, file: string): Promise<Uint8Array | null> {
    const buf = this.readBuffer(bundleId, file);
    return buf === null ? null : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
}
