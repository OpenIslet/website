import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { updatePapers } from '../scripts/discussion-papers.mjs';

const root=join(import.meta.dirname,'..');
const read=rel=>readFileSync(join(root,rel),'utf8');
const paper=(id,slug,headings)=>({id,slug,content:{getHeadings:()=>headings}});
test('every research article has a distinct discussion identity',()=>{
  const entries=JSON.parse(read('connector/src/discussion/papers.json'));
  const existing=readdirSync(join(root,'src/content/research')).filter(f=>f.endsWith('.md'));
  assert.deepEqual(entries.map(p=>p.slug+'.md').sort(),existing.sort());
  assert.equal(new Set(entries.map(p=>p.id)).size, entries.length);
  for (const p of entries) {
    assert.ok(read('src/content/research/'+p.slug+'.md').includes(p.id));
    assert.equal(p.sections.length,new Set(p.sections).size);
  }
});

test('a future article picks up its own anchors without storing manuscript text',t=>{
  const dir=mkdtempSync(join(tmpdir(),'paper-ids-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const target=join(dir,'papers.json');
  const article=paper('OI-RES-888','sample',[
    {depth:2,slug:'discussion',text:'Discussion'},
    {depth:3,slug:'limits',text:'Some text'},
    {depth:3,slug:'limits-1',text:'Some text'},
    {depth:4,slug:'appendix',text:'Excluded'},
  ]);
  updatePapers([article],target);
  const before=readFileSync(target,'utf8');
  assert.deepEqual(JSON.parse(before),[
    {id:'OI-RES-888',slug:'sample',sections:['discussion','limits','limits-1']},
  ]);
  assert.throws(()=>updatePapers([paper('OI-RES-889','sample',[{depth:2,slug:'reader-discussion'}])],target),/conflicts/);
  assert.equal(readFileSync(target,'utf8'),before);
});

const browser = await build({stdin:{contents:
  "export {normalizeLink} from './sources';export {validLink,excerpt,bodyLimit,words} from './display';export {researchState} from './account';",
  resolveDir:join(root,'src/scripts/discussion'),loader:'ts'}, platform:'node',format:'esm',bundle:true,write:false});
const {normalizeLink,validLink,researchState,excerpt,bodyLimit,words}=await import('data:text/javascript;base64,'+Buffer.from(browser.outputFiles[0].contents).toString('base64'));

test('long-form notes use a readable, Unicode-safe opening excerpt',()=>{
  assert.equal(bodyLimit,20000);
  assert.equal(words('  three\n\nwords  here '),3);
  assert.equal(excerpt('## Introduction\n\nA **related** study.\n\n## Second heading\nOne more.'),'A related study. One more.');
  const long=excerpt('🌏'.repeat(500));
  assert.equal(Array.from(long).length,190);
  assert.equal(long.at(-1),'…');
  assert.ok(long.isWellFormed());
  const first='A'.repeat(115)+'.';
  assert.equal(excerpt(first+' '+'B'.repeat(180)),first);
});

test('discussion links are easy to find, review is explicit and the editor has no private mail route',()=>{
  const page=read('src/pages/research/[slug].astro');
  const hero=page.split('<header class="paper-hero">')[1].split('</header>')[0];
  assert.equal(hero.match(/href="#reader-discussion"/g)?.length,1);
  assert.match(hero, /href="#cite">Cite this paper<\/a>\s*\{discussionOpen && <a class="btn discuss-link" href="#reader-discussion">/);
  assert.match(hero, /id="rd-jump-detail"/);
  const editor=read('src/components/research/Discussion.astro');
  assert.match(editor,/review every note and response before publication/);
  assert.doesNotMatch(editor,/mailto:|#email|email OpenIslet|contact us privately/i);
  assert.match(editor,/id="rd-subject" required/);
});

test('DOIs and HTTPS references have a separate safe link area',()=>{
  assert.equal(normalizeLink(' doi: 10.1234/abc '),'https://doi.org/10.1234/abc');
  assert.ok(validLink('https://example.org/tables?q=one#row'));
  for(const raw of ['http://example.org','https:////wrong','file:///x','https://@host','https://u:p@example.org','https://example.org/\u202e','javascript:void(0)']) {
    assert.equal(validLink(normalizeLink(raw)),false);
  }
});
test('shared callback recognises only dedicated discussion states',()=>{
  for (const prefix of ['rdg_', 'rdo_']) {
    assert.ok(researchState(prefix+'x'.repeat(43)));
    assert.equal(researchState(prefix+'x'.repeat(44)),false);
  }
  for (const state of [null,'','x'.repeat(43),'x'.repeat(47),'rdg_'+'.'.repeat(43)]) assert.equal(researchState(state),false);
});
