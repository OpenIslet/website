#!/usr/bin/env node
// Captures clean desktop (1440px) section screenshots of the built dist/blueprint page into
// scripts/audit/out/blueprint-review/ (excluded from public export) for mandatory visual UX review
// before deploying openislet.org.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const dist = path.join(root, 'dist');
const out = path.join(here, 'out', 'blueprint-review');

if (!fs.existsSync(path.join(dist, 'blueprint', 'index.html'))) {
  console.error('Missing dist/blueprint/index.html — run `npm run build:live` first.');
  process.exit(1);
}

const req = createRequire(path.join(here, 'package.json'));
const puppeteer = req('puppeteer-core');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

const srv = http.createServer((r, res) => {
  const cleanUrl = (r.url || '/').split('?')[0];
  let fp = path.join(dist, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
  if (!fs.existsSync(fp) && fs.existsSync(`${fp}/index.html`)) fp = `${fp}/index.html`;
  if (!fs.existsSync(fp)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});

await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 960, deviceScaleFactor: 2 });
  await page.goto(`http://127.0.0.1:${port}/blueprint`, { waitUntil: 'networkidle0' });
  await page.addStyleTag({ content: '.subnav { position: static !important; }' });
  // Select each chapter through its navigation before capturing its content.
  async function chapter(id) {
    if (await page.$('#islet-reader[data-reading="' + id + '"]')) return;
    await page.click('#page-chapters a[href="#' + id + '"]');
    await page.waitForSelector('#islet-reader[data-reading="' + id + '"]');
  }
  async function closeSpec() {
    await chapter('spec');
    if (await page.$('#spec[open]')) await page.click('#spec > summary');
    await page.waitForSelector('#spec:not([open])');
  }

  await chapter('drawing');
  await page.click('[data-access-plates] .chooser > summary');
  // Each open design has an engineering sheet and a smaller concept view immediately below.
  const openTabs = await page.$$('[data-access-plates] nav a');
  if (openTabs.length === 0) throw new Error('Missing [data-access-plates] nav a tabs on /blueprint');
  for (const [index, tab] of openTabs.entries()) {
    const id = await tab.evaluate((el) => el.hash.slice(1));
    if (!id) throw new Error(`Tab #${index} on /blueprint has an empty hash target`);
    await tab.click();
    const panel = await page.waitForSelector(`[data-plate][id="${id}"]:not([hidden])`, { timeout: 5000 });
    const filename = index === 0 ? '00_wider_access.png' : `00_${id}.png`;
    await panel.screenshot({ path: path.join(out, filename) });
  }
  await openTabs[0].click();

  // Capture /blueprint (Open track) header, dot-matrix, edit-by-edit cassettes, 4-hurdle odds, summary, overview, and #spec (closed & open).
  for (const [name, sel] of [
    ['08_open_track_header', 'main header.banner'],
    ['09_open_designs_matrix', '#open-designs'],
    ['10_open_edits', '#open-edits'],
    ['11_open_spec_closed', '#spec'],
    ['13a_open_hurdles', '.ot-hurdles'],
    ['13b_open_odds_sum', '.ot-sum'],
    ['13_open_odds', '#open-odds'],
  ]) {
    if (sel === '#open-designs' || sel === '#open-edits') await chapter(sel.slice(1));
    if (sel === '#spec') await closeSpec();
    if (sel === '.ot-hurdles') await chapter('open-odds');
    // The earlier hurdle evidence is collapsed on first view. Restore the default after its screenshot.
    if (sel === '.ot-hurdles') await page.click('#hurdle-evidence > summary');
    const el = await page.$(sel);
    if (!el) throw new Error(`Missing required /blueprint selector "${sel}" (${name})`);
    const file = path.join(out, `${name}.png`);
    await el.screenshot({ path: file });
    const box = await el.boundingBox();
    console.log(`${name}.png  ${Math.round(box.width)}x${Math.round(box.height)}px`);
    if (sel === '.ot-hurdles') await page.click('#hurdle-evidence > summary');
  }
  await closeSpec();
  const openSpecSummary = await page.$('#spec > summary');
  if (!openSpecSummary) throw new Error('Missing #spec > summary on /blueprint');
  await openSpecSummary.click();
  const openSpec = await page.$('#spec');
  if (!openSpec) throw new Error('Missing #spec after expanding on /blueprint');
  {
    const box = await openSpec.boundingBox();
    await page.screenshot({
      path: path.join(out, '12_open_spec_open.png'),
      clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 1400) },
    });
    console.log(`12_open_spec_open.png  ${Math.round(box.width)}x${Math.round(Math.min(box.height, 1400))}px (top crop of open #spec)`);
  }

  // Capture /blueprint/reference (Reference track) sections and #spec (closed & open).
  await page.goto(`http://127.0.0.1:${port}/blueprint/reference`, { waitUntil: 'networkidle0' });
  await page.addStyleTag({ content: '.subnav { position: static !important; }' });

  const targets = [
    ['01_intro', 'main header.banner'],
    ['02_designs', '#designs'],
    ['03_odds_cards', '.odds__cards'],
    ['04_odds_sum', '.odds__sum'],
    ['05_niche', '.niche'],
    ['06_changelog', '#changelog'],
    ['07_data', '#data'],
    ['14_ref_spec_closed', '#spec'],
  ];

  for (const [name, sel] of targets) {
    if (['#designs', '#changelog', '#data'].includes(sel)) await chapter(sel.slice(1));
    if (sel === '.odds__cards') await chapter('odds');
    if (sel === '.niche') await chapter('edits');
    if (sel === '#spec') await closeSpec();
    const el = await page.$(sel);
    if (!el) throw new Error(`Missing required /blueprint/reference selector "${sel}" (${name})`);
    const file = path.join(out, `${name}.png`);
    await el.screenshot({ path: file });
    const box = await el.boundingBox();
    console.log(`${name}.png  ${Math.round(box.width)}x${Math.round(box.height)}px`);
  }
  const refSpecSummary = await page.$('#spec > summary');
  if (!refSpecSummary) throw new Error('Missing #spec > summary on /blueprint/reference');
  await refSpecSummary.click();
  const refSpec = await page.$('#spec');
  if (!refSpec) throw new Error('Missing #spec after expanding on /blueprint/reference');
  {
    const box = await refSpec.boundingBox();
    await page.screenshot({
      path: path.join(out, '15_ref_spec_open.png'),
      clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 1400) },
    });
    console.log(`15_ref_spec_open.png  ${Math.round(box.width)}x${Math.round(Math.min(box.height, 1400))}px (top crop of open #spec)`);
  }
} finally {
  await browser.close();
  srv.close();
}
console.log(`Saved screenshots to ${out}`);
