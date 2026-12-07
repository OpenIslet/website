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
  // Each open design has an engineering sheet and a smaller concept view immediately below.
  const openTabs = await page.$$('[data-access-plates] nav a');
  for (const [index, tab] of openTabs.entries()) {
    const id = await tab.evaluate(el => el.hash.slice(1));
    await tab.click();
    const panel = await page.waitForSelector(`[data-plate][id="${id}"]:not([hidden])`);
    const filename = index === 0 ? '00_wider_access.png' : `00_${id}.png`;
    await panel.screenshot({path: path.join(out, filename)});
  }
  await page.goto(`http://127.0.0.1:${port}/blueprint/reference`, { waitUntil: 'networkidle0' });
  // Hide sticky subnav during element crops so screenshots show clean section content.
  await page.addStyleTag({ content: '.subnav { position: static !important; }' });

  const targets = [
    ['01_intro', '.intro'],
    ['02_designs', '#designs'],
    ['03_odds_cards', '.odds__cards'],
    ['04_odds_sum', '.odds__sum'],
    ['05_niche', '.niche'],
    ['06_changelog', '#changelog'],
    ['07_data', '#data'],
  ];

  for (const [name, sel] of targets) {
    const el = await page.$(sel);
    if (!el) continue;
    const file = path.join(out, `${name}.png`);
    await el.screenshot({ path: file });
    const box = await el.boundingBox();
    console.log(`${name}.png  ${Math.round(box.width)}x${Math.round(box.height)}px`);
  }

  // Also capture Patent-Free Track view (?track=open)
  await page.goto(`http://127.0.0.1:${port}/blueprint?track=open`, { waitUntil: 'networkidle0' });
  await page.addStyleTag({ content: '.subnav { position: static !important; }' });
  const otIntro = await page.$('.intro');
  if (otIntro) {
    await otIntro.screenshot({ path: path.join(out, '08_open_track_header.png') });
    const b = await otIntro.boundingBox();
    console.log(`08_open_track_header.png  ${Math.round(b.width)}x${Math.round(b.height)}px`);
  }
  const otPanel = await page.$('#panel-track-open');
  if (otPanel) {
    await otPanel.screenshot({ path: path.join(out, '09_open_track_panel.png') });
    const b = await otPanel.boundingBox();
    console.log(`09_open_track_panel.png  ${Math.round(b.width)}x${Math.round(b.height)}px`);
  }
} finally {
  await browser.close();
  srv.close();
}
console.log(`Saved screenshots to ${out}`);
