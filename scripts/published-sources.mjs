// A release can be built locally before its public files exist. Pin citations to
// an immutable, published catalog. Refresh only after that catalog is available.
import { readFileSync, writeFileSync } from 'node:fs';

const data = new URL('../src/data/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, data), 'utf8'));
const sources = read('technical-sources.json');
const paths = ['ISLET-1-BLUEPRINT.md', 'docs/IIP_0069_OPEN_TRACK_FTO_CLEAN_CURE_ARCHITECTURE.md', ...sources.flatMap(s => [s.data, s.code])];
async function catalog(generation) {
  const response = await fetch('https://openislet.org/files/' + generation + '/catalog.json', {signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error('Public catalog returned ' + response.status);
  return response.json();
}
const {generation} = await catalog('latest');
if (!/^gen-[0-9a-f]{16}$/.test(generation)) throw new Error('Invalid published generation');
const pinned = await catalog(generation);
if (pinned.generation !== generation) throw new Error('Pinned catalog generation mismatch');
const entries = paths.map(path => {
  const entry = pinned.entries.find(row => row.path === path);
  if (!entry?.shipped_in_r2) throw new Error('File missing from published catalog: ' + path);
  return {path, slug: entry.access_mode === 'openislet_source' ? entry.slug : null};
});
const snapshot = {generation, blueprintRelease: pinned.blueprint_release, total: pinned.total_catalog_entries,
  readable: pinned.entries.filter(e => e.access_mode === 'openislet_source' && !['meta','test'].includes(e.kind)).length, entries};
const target = new URL('published-sources.json', data);
const output = JSON.stringify(snapshot, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(target, output);
else if (readFileSync(target, 'utf8') !== output) throw new Error('Published catalog changed. Refresh with node scripts/published-sources.mjs --write, then rebuild.');
console.log('Verified published source catalog', generation, entries.length, 'files');
