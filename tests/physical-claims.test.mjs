import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../src/data/' + name, import.meta.url), 'utf8');

test('Roadmap identifies the computational model at all three citation sites', () => {
  const claims = read('future.ts').split('\n').filter(line => line.includes('21693022'));
  assert.equal(claims.length, 3);
  for (const line of claims) {
    assert.match(line, /Buchwald.*2011/);
    assert.match(line, /finite-element model/);
    assert.match(line, /calibrated with experimental data/);
    assert.doesNotMatch(line, /Sus[z]?ynski|22480876/);
  }
});

test('Geometry and chamber summaries preserve separate unresolved claims', () => {
  const text = read('spec-template.md');
  for (const phrase of ['125 µm (390 µm total)', '105 µm (350 µm total)', 'Both routes remain on hold',
    'fixed 70 µm peroxide site', '15 discrete linear ground schedules', '11 passed at both heights',
    '23 of 30 individual runs', '9 of 11 chronic', '2 of 4 Day-0', '3.035 minutes',
    'No chronic transient run used 13.58 µm', 'B1 membrane', '0 of 24 aviation cases passed']) {
    assert.ok(text.includes(phrase), phrase);
  }
});
