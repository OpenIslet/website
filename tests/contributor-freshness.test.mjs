import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { verifiedPack } from '../src/scripts/verified-pack.ts';
import { packLine, draftPrompt, reviewTemplate, checkPromptPaste } from '../src/data/prompts.ts';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name),'utf8');
const hash = text => createHash('sha256').update(text).digest('hex');
const {specRevision} = JSON.parse(read('src/data/release.json'));

test('Pack copy rejects stale content, missing pins, partial responses and errors', async () => {
  const current = '# OpenIslet starter pack\n\nNew revision.\n';
  const pin = hash(current);
  assert.equal(await verifiedPack(new Response(current),pin),current);
  for (const wrong of ['Old revision',current.slice(0,-1),'<html>Unavailable</html>']) {
    await assert.rejects(verifiedPack(new Response(wrong),pin));
  }
  await assert.rejects(verifiedPack(new Response(current),undefined));
  await assert.rejects(verifiedPack(new Response(current,{status:503}),pin));
});

test('Contributor templates distinguish current public names from earlier aliases', () => {
  for(const text of [draftPrompt,reviewTemplate]) {
    assert.ok(text.includes('Design C (formerly Open-C)'));
    assert.ok(!text.includes('Open-S, Open-N, Open-C'));
  }
  assert.match(checkPromptPaste,/revision, date and source bundle ID/);
  assert.match(checkPromptPaste,/pasted or attached/);
});

test('The live-style guide pins the complete attached pack, the revision and the short entry path',
    {skip: !process.env.CI_REQUIRE_DIST && !existsSync(file('dist/start/index.html'))}, () => {
  const html = read('dist/start/index.html');
  const pack = read('dist/openislet-starter-pack.md');
  const line = packLine(specRevision.draft_revision);
  assert.ok(line.includes('https://openislet.org/llms.txt'));
  assert.ok(line.includes('https://openislet.org/openislet-starter-pack.md'));
  assert.ok(html.includes('data-line="' + line + '"'));
  assert.ok(html.includes('data-pack-sha256="' + hash(pack) + '"'));
  assert.ok(html.includes('href="/facts"'));
  assert.ok(pack.includes(specRevision.draft_revision));
  assert.equal(html.split('This guide uses ' + specRevision.draft_revision + '.').length - 1,2);
});
