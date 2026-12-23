// Asterisks belong to a lot of notation. Formatting must never remove one the
// writer meant to keep, in the full note or in the thread list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const bundle=await build({stdin:{contents:"export {content,excerpt} from './display';",
  resolveDir:join(import.meta.dirname,'../src/scripts/discussion'),loader:'ts'},platform:'node',format:'esm',bundle:true,write:false});
const {content,excerpt}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

// Enough of the DOM to read back what the renderer appends.
class Node {
  constructor(tag) {this.tag=tag; this.parts=[];}
  append(...parts) {this.parts.push(...parts);}
  set textContent(text) {this.parts=[text];}
  html() {
    const inner=this.parts.map(p=>typeof p==='string'?p:p.html()).join('');
    return ['em','strong','code'].includes(this.tag) ? `<${this.tag}>${inner}</${this.tag}>` : inner;
  }
}
const render=body=>{
  globalThis.document={createElement:tag=>new Node(tag)};
  try { return content({title:'',body,links:[]},'/').html(); } finally { delete globalThis.document; }
};

const literal=[
  'A*02:01 and B*07:02', 'HLA-DRB1*04:01/HLA-DQB1*03:02', '*02:01 and *07:02', '3*4 = 12 and 5*6 = 30',
  '(a+b)*(c+d) and (e+f)*(g+h)', '2**3 and 4**5', 'α*β and γ*δ', '𝐴*02 and 𝐵*07', 'a * b * c',
  'p<0.05* and p<0.01**', '*p<0.05, **p<0.01, ***p<0.001', '(*) low and (*) high', '*, p<0.05; **, p<0.01',
  '***', '**', '*', 'one * star', '*unfinished', '``',
];
for (const body of literal) test('keeps every character of '+body,()=>{
  assert.equal(render(body),body);
  assert.equal(excerpt(body),body);
});

const styled=[
  ['*in vivo* and **three** of `twelve`','<em>in vivo</em> and <strong>three</strong> of <code>twelve</code>'],
  ['(*n* = 5), *P* < 0.05.','(<em>n</em> = 5), <em>P</em> < 0.05.'],
  ['“*quoted*”, *hyphen*-joined','“<em>quoted</em>”, <em>hyphen</em>-joined'],
  ['**A*02:01** beside *B*07:02*','<strong>A*02:01</strong> beside <em>B*07:02</em>'],
  ['**bold *inner* text**','**bold <em>inner</em> text**'],
  ['`A*02 *x*` then *y*','<code>A*02 *x*</code> then <em>y</em>'],
  ['*a* *b*','<em>a</em> <em>b</em>'],
];
for (const [body,expected] of styled) test('formats whole words in '+body,()=>{
  assert.equal(render(body),expected);
  assert.equal(excerpt(body),expected.replace(/<\/?(?:em|strong|code)>/g,''));
});

test('formatting stays within its own line in the note and the thread list',()=>{
  assert.equal(excerpt('A star *here\nand there* too'),'A star *here and there* too');
  assert.equal(excerpt('## Only a *heading*'),'Only a heading');
});

test('a full-length note of markers renders without stalling the page',()=>{
  for (const unit of ['*a ','*a','a*','**a ','`a','*','** *']) {
    const body=unit.repeat(Math.floor(20000/unit.length)), started=performance.now();
    render(body); excerpt(body);
    assert.ok(performance.now()-started<1500,JSON.stringify(unit));
  }
});
