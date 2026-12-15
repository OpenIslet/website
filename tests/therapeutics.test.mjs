import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED_MANIFEST_SHA = 'aa3b25f43a04c975944b9c087e9034faa9e0da8528e0a393d6f3d83221875932';

async function loadTs(relative) {
  const result = await build({
    entryPoints: [join(root, relative)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    define: { 'import.meta.env': '{}' },
  });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}

test('public/therapeutics/v1.3 matches locked SHA256SUMS.txt manifest byte-for-byte', () => {
  const bundleDir = join(root, 'public/therapeutics/v1.3');
  const manifestPath = join(bundleDir, 'SHA256SUMS.txt');
  assert.ok(existsSync(manifestPath), 'SHA256SUMS.txt must exist under public/therapeutics/v1.3/');

  const raw = readFileSync(manifestPath);
  const digest = createHash('sha256').update(raw).digest('hex');
  assert.equal(digest, EXPECTED_MANIFEST_SHA, 'SHA256SUMS.txt digest must match locked v1.3 release');

  const lines = raw.toString('utf8').trim().split('\n').filter(Boolean);
  assert.equal(lines.length, 76, 'locked v1.3 manifest must contain all 76 clean-room files');

  for (const line of lines) {
    const [expectedSha, rel] = line.split('  ');
    const full = join(bundleDir, rel);
    assert.ok(existsSync(full), `Missing bundle file public/therapeutics/v1.3/${rel}`);
    const actualSha = createHash('sha256').update(readFileSync(full)).digest('hex');
    assert.equal(actualSha, expectedSha, `SHA-256 mismatch on public/therapeutics/v1.3/${rel}`);
  }
});

test('src/data/therapeutics.ts derives v1.3 cocktail components, all 10+11 gates, 7 MD runs, 7 viewer tabs, and 7 engines with zero green overrides on failures', async () => {
  const mod = await loadTs('src/data/therapeutics.ts');

  assert.equal(mod.releaseMeta.version, 'v1.3');
  assert.equal(mod.releaseMeta.manifestSha256, EXPECTED_MANIFEST_SHA);
  assert.equal(mod.releaseMeta.fileCount, 76);
  assert.equal(mod.releaseMeta.boltz21ComplexCount, 16);
  assert.equal(mod.releaseMeta.boltz21ModelCount, 48);
  assert.equal(mod.registeredGates.length, 10);
  assert.equal(mod.gateCounts.fail, 5);
  assert.equal(mod.comp2RegisteredGates.length, 11);
  assert.equal(mod.comp2GateCounts.pass, 4);
  assert.equal(mod.comp2GateCounts.partial, 3);
  assert.equal(mod.comp2GateCounts.fail, 4);
  assert.equal(mod.mdRuns.length, 7);
  assert.equal(mod.boltz21AuditRows.length, 9);
  assert.equal(mod.foundryEngines.length, 7);
  assert.equal(mod.programs.length, 3);
  assert.equal(mod.programs[0].cocktailComponents.length, 2, 'Islet-SHIELD must present both co-formulated cocktail components');
  for (const p of mod.programs) {
    assert.ok(p.labOutlookLabel.length > 10, `${p.name} must include a plain-English wet-lab outlook badge`);
    assert.ok(p.labChances.length > 60, `${p.name} must explain realistic wet-lab chances`);
    assert.ok(p.positives.length >= 3, `${p.name} must list at least 3 computational positives`);
    assert.ok(p.negatives.length >= 3, `${p.name} must list at least 3 computational negatives`);
    assert.ok(p.whatThisMeansForIslet1.ifItWorks.length > 40, `${p.name} must explain what it means for Islet-1 if it works`);
    assert.ok(p.whatThisMeansForIslet1.gapsToAddress.length > 40, `${p.name} must summarize gaps to address`);
    assert.ok(p.whatThisMeansForIslet1.wetLabNext.length > 40, `${p.name} must state wet-lab confirmation next`);
  }
  assert.equal(mod.viewerStructures.length, 7);

  const pi2 = mod.viewerStructures[0];
  assert.equal(pi2.id, 'qf09_pi2_dq25');
  assert.equal(pi2.metrics.length, 11, 'QF09_pI2 viewer tab must surface all 10 registered gates + CLIP1 MD control');

  const comp2 = mod.viewerStructures[1];
  assert.equal(comp2.id, 'shield_comp2_t006');
  assert.equal(comp2.metrics.length, 9, 'Component 2 viewer tab must surface all 9 honest audit pills incl. CLIP1 MD');

  for (const entry of mod.viewerStructures) {
    assert.ok(existsSync(join(root, 'public', entry.cifUrl)), `Missing CIF for viewer tab ${entry.id}: ${entry.cifUrl}`);
    for (const pill of entry.metrics) {
      if (/\bFAIL\b/i.test(pill.v)) {
        assert.notEqual(pill.status, 'good', `Viewer pill "${pill.k}" reports FAIL and must never have green status`);
      }
    }
  }

  for (const group of mod.downloadGroups) {
    for (const item of group.items) {
      assert.ok(existsSync(join(root, 'public', item.href)), `Missing downloadable file: ${item.href}`);
    }
  }
});

test('therapeutics sources and built HTML obey clean-room publication hygiene', () => {
  const forbidden = /\/Users\/|\bastra\b|claude|opus|track_b|track_a|\$(?!3Dmol\b)\d/i;
  for (const rel of [
    'src/data/therapeutics.ts',
    'src/pages/therapeutics.astro',
    'src/components/therapeutics/StructureViewer.astro',
  ]) {
    const content = readFileSync(join(root, rel), 'utf8');
    assert.doesNotMatch(content, forbidden, `${rel} leaked private workstation, AI reviewer, or dollar text`);
  }

  const builtPath = join(root, 'dist/therapeutics/index.html');
  if (existsSync(builtPath)) {
    const html = readFileSync(builtPath, 'utf8');
    assert.doesNotMatch(html, forbidden, 'dist/therapeutics/index.html leaked restricted text');
    assert.ok(html.includes(EXPECTED_MANIFEST_SHA), 'dist/therapeutics/index.html must include locked v1.3 manifest SHA-256');
    assert.ok(html.includes('Islet-SHIELD') && html.includes('Islet-SORT') && html.includes('Islet-GUARD'));
    assert.ok(html.includes('IsletSHIELD_Comp2_T006'), 'dist/therapeutics/index.html must include Component 2 lead');
    assert.ok(html.includes('OpenFold3'), 'dist/therapeutics/index.html must include OpenFold3 engine provenance');
    assert.ok(html.includes('THIRD_PARTY_NOTICES.txt'), 'dist/therapeutics/index.html must link THIRD_PARTY_NOTICES.txt');
    assert.ok(html.includes('computational hypothesis'), 'dist/therapeutics/index.html must state computational hypothesis status');
    assert.ok(!html.includes('unvalidated computational hypothesis'), 'dist/therapeutics/index.html should avoid "unvalidated" phrasing');
    assert.ok(html.includes('What this means for Islet-1'), 'dist/therapeutics/index.html must include combined Islet-1 takeaway panels');
  }
});

test('the protein guide keeps its deep links, seven model panels and downloadable files in static HTML', async (t) => {
  const path = join(root, 'dist/therapeutics/index.html');
  if (!process.env.CI_REQUIRE_DIST && !existsSync(path)) return t.skip('Build the site first');
  const html = readFileSync(path, 'utf8');
  const { programs, viewerStructures, downloadGroups, manifestDownloadFiles } = await loadTs('src/data/therapeutics.ts');
  for (const program of programs) {
    assert.ok(html.includes(`id="program-${program.id}"`), program.name);
    assert.ok(html.includes(`data-open-tab="${program.tabId}"`), program.name);
  }
  const fullScreen = readFileSync(join(root, 'dist/therapeutics/viewer.html'), 'utf8');
  assert.match(html, /href="\/therapeutics\/v1\.3\/viewer\/3Dmol-min\.js" download/);
  assert.match(html, /HTML file and 3Dmol-min\.js in the same folder/);
  assert.match(fullScreen, /openLinkedModel\(\)/);
  for (const viewer of [html, fullScreen]) {
    assert.match(viewer, /data-style="cartoon"[^>]*>Ribbon<\/button>/);
    assert.doesNotMatch(viewer, />Cartoon|over cartoon/i);
  }
  for (const style of ['cartoon', 'surface', 'sticks']) {
    assert.ok(html.includes(`data-style="${style}"`), style);
  }
  const panels = html.split('data-sv-panel="').slice(1);
  assert.equal(panels.length, viewerStructures.length);
  for (const model of viewerStructures) {
    assert.ok(html.includes(`data-sv-tab="${model.id}"`), model.id);
    const panel = panels.find((part) => part.startsWith(`${model.id}"`));
    assert.ok(panel, model.id);
    assert.ok(panel.includes('data-action="copy"'), `${model.id} copy control`);
    assert.ok(panel.includes(`href="${model.cifUrl}"`), `${model.id} coordinate download`);
  }
  const downloads = [...downloadGroups.flatMap((group) => group.items), ...manifestDownloadFiles];
  for (const item of downloads) assert.ok(html.includes(`href="${item.href}"`), item.href);
});
