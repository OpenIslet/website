// A release can be built locally before its public files exist on R2. Pin live
// citations to the active immutable published R2 catalog, and verify any newly added
// release files against the local connector bundle (`pendingR2`) until R2 deploys.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const data = new URL('../src/data/', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL(name, data), 'utf8'));
const sources = read('technical-sources.json');
const paths = [
  ...new Set([
    'README.md',
    'ISLET-1-BLUEPRINT.md',
    'docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md',
    'docs/IIP_0073_TRACK2_V2_4A_OPENV3_ACTIVE_O2_AND_2026_FTO.md',
    'docs/IIP_0074_TRACK2_V2_OSH12_PD4_AAV6_AND_OPENSWITCH2.md',
    'docs/IIP_0075_TRACK2_V2_OPENFOKI_HET_V2_AND_CODA_OPEN_ZFP.md',
    'docs/IIP_0076_TRACK2_V2_EARNED_PORTFOLIO_SIDE_BY_SIDE_AND_GY041.md',
    ...sources.flatMap((s) => [s.data, s.code]),
  ]),
];
async function catalog(generation) {
  const response = await fetch('https://openislet.org/files/' + generation + '/catalog.json', { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('Public catalog returned ' + response.status);
  return response.json();
}
const { generation } = await catalog('latest');
if (!/^gen-[0-9a-f]{16}$/.test(generation)) throw new Error('Invalid published generation');
const pinned = await catalog(generation);
if (pinned.generation !== generation) throw new Error('Pinned catalog generation mismatch');

const localCatalogUrl = new URL('../connector/bundle/islet-1-draft/repo/catalog.json', import.meta.url);
const localCatalog = existsSync(localCatalogUrl) ? JSON.parse(readFileSync(localCatalogUrl, 'utf8')) : null;

const entries = [];
const pendingR2 = [];
for (const path of paths) {
  const entry = pinned.entries.find((row) => row.path === path);
  const localEntry = localCatalog?.entries?.find((row) => row.path === path);
  const shaChangedSinceR2 = Boolean(entry?.shipped_in_r2 && entry?.sha256 && localEntry?.sha256 && entry.sha256 !== localEntry.sha256);
  if (entry?.shipped_in_r2 && !shaChangedSinceR2) {
    entries.push({ path, slug: entry.access_mode === 'openislet_source' ? entry.slug : null });
    continue;
  }
  if (localEntry?.shipped_in_r2) {
    const publicDownloadUrl = new URL(`../public/downloads/${path}`, import.meta.url);
    if (existsSync(publicDownloadUrl) && localEntry.sha256) {
      const actualSha = createHash('sha256').update(readFileSync(publicDownloadUrl)).digest('hex');
      if (actualSha !== localEntry.sha256) {
        throw new Error(
          `SHA-256 mismatch for pending-R2 download public/downloads/${path}: expected ${localEntry.sha256} (connector bundle catalog.json), got ${actualSha}`,
        );
      }
    }
    pendingR2.push({
      path,
      slug: localEntry.access_mode === 'openislet_source' ? localEntry.slug : null,
      ...(shaChangedSinceR2 ? { modifiedFromR2: true } : {}),
    });
    continue;
  }
  throw new Error('File missing from both published R2 catalog and local connector bundle: ' + path);
}

const snapshot = {
  generation,
  blueprintRelease: pinned.blueprint_release,
  ...(pinned.built_at || pinned.generated_at ? { r2PublishedAt: pinned.built_at ?? pinned.generated_at } : {}),
  total: pinned.total_catalog_entries,
  shippedInR2: pinned.entries.filter((e) => e.shipped_in_r2).length,
  readable: pinned.entries.filter((e) => e.access_mode === 'openislet_source' && !['meta', 'test'].includes(e.kind)).length,
  entries,
  ...(pendingR2.length ? { pendingR2 } : {}),
};
const target = new URL('published-sources.json', data);
const output = JSON.stringify(snapshot, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(target, output);
else if (readFileSync(target, 'utf8') !== output) throw new Error('Published catalog changed. Refresh with node scripts/published-sources.mjs --write, then rebuild.');
console.log('Verified published source catalog', generation, entries.length, 'R2-pinned files' + (pendingR2.length ? `, ${pendingR2.length} verified in local bundle pending R2 deploy` : ''));
