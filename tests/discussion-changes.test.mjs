// The comparison a reviewer sees beside an edit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { changes } from '../src/scripts/discussion/display.ts';

const types = (a, b) => changes(a, b).map(c => c.type[0]).join('');
const rebuild = (rows, skip) => rows.filter(c => c.type !== skip).map(c => c.text).join('\n\n');

test('marks only the paragraphs that changed, in reading order', () => {
  assert.equal(types('One\n\nTwo\n\nThree', 'One\n\nTwo\n\nThree'), 'sss');
  assert.equal(types('One\n\nTwo\n\nThree', 'One\n\nNew two\n\nThree'), 'sras');
  assert.equal(types('One\n\nThree', 'One\n\nTwo\n\nThree'), 'sas');
  assert.equal(types('One\n\nTwo', 'Two'), 'rs');
  assert.deepEqual(changes('Keep', 'Keep\n\nHidden addition').at(-1), { type: 'added', text: 'Hidden addition' });
});

test('never loses or invents text, including at the longest contribution', () => {
  let seed = 7;
  const next = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (let i = 0; i < 2000; i++) {
    const make = () => Array.from({ length: next(9) }, () => 'P' + next(5)).join('\n\n');
    const a = make(), b = make(), rows = changes(a, b);
    assert.equal(rebuild(rows, 'added'), a);
    assert.equal(rebuild(rows, 'removed'), b);
  }
  const long = Array.from({ length: 6_600 }, (_, i) => i % 10).join('\n\n');
  const other = Array.from({ length: 6_600 }, (_, i) => (i * 7) % 10).join('\n\n');
  const start = performance.now(), rows = changes(long, other);
  assert.equal(rebuild(rows, 'added'), long);
  assert.equal(rebuild(rows, 'removed'), other);
  assert.ok(performance.now() - start < 1000);
});
