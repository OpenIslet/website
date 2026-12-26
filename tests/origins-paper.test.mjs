import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { parse, TEXT_NODE } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import { activeRound } from '../src/data/origins-repro-active.ts';
import { optionalRound } from '../src/data/origins-optional-active.ts';
import { claims } from '../src/data/origins-claims.ts';

const path = rel => new URL('../dist/' + rel,import.meta.url);
const built = {skip:!process.env.CI_REQUIRE_DIST && !existsSync(path('t1d-origins/index.html'))};
const html = folder => parse(readFileSync(path(folder+'/index.html'),'utf8'));
const text = el => el.type===TEXT_NODE ? el.value : (el.children||[]).map(text).join('');
const paper = 'research/origins-001';
const pinned = paper+'/v2';
const one = (root,selector)=>{
  const items=all(root,selector);
  assert.equal(items.length,1,selector);
  return items[0];
};

test('the v2 paper, version selector and supplement use the same edition',built,()=>{
  const doc=html(paper), fixed=html(pinned);
  assert.equal(text(one(doc,'#paper')),text(one(fixed,'#paper')));
  assert.equal(one(fixed,'meta[name="citation_author"]').attributes.content,'OpenIslet Contributors');
  assert.equal(all(one(fixed,'#paper'),'article figure').length,7);
  assert.equal(all(one(fixed,'#paper'),'.findings li').length,8);
  assert.equal(all(one(fixed,'#paper'),'.refs li').length,20);
  const editions=all(fixed,'#versions a').map(a=>a.attributes.href);
  assert.ok(editions.includes('/'+pinned));
  assert.ok(editions.includes('https://doi.org/10.5281/zenodo.25509820'));
  assert.equal(one(html(pinned+'/supplement'),'.trail a[href="/'+pinned+'"]').attributes.href,'/'+pinned);
});

test('the same version DOI appears on the directory, both article URLs and the supplement',built,()=>{
  const doi = '10.5281/zenodo.25668704';
  for(const folder of ['research',paper,pinned,pinned+'/supplement']){
    const doc=html(folder);
    const ref=one(doc,'a[href="https://doi.org/'+doi+'"]');
    assert.equal(text(ref),'DOI '+doi);
    if(folder===paper||folder===pinned){
      assert.equal(one(doc,'meta[name="citation_doi"]').attributes.content,doi);
      assert.ok(one(doc,'meta[name="citation_pdf_url"]').attributes.content.endsWith('/'+pinned+'/ORIGINS-001-v2.pdf'));
    }
  }
});

test('the disclosure, byline and correspondence address agree on the two article routes',built,()=>{
  for(const folder of [paper,pinned]){
    const doc=html(folder), node=one(doc,'#paper');
    assert.equal(one(node,'.byline a').attributes.href,'mailto:hello@openislet.org');
    assert.equal(one(doc,'meta[name="citation_author"]').attributes.content,'OpenIslet Contributors');
    const credits=text(one(node,'#sources'));
    for(const label of ['Gemini 4 Neon (extra high effort)','ChatGPT-6.3 Astra (max effort)','Claude Sonnet 5.5 (max effort)']){
      assert.equal(credits.split(label).length,2);
    }
    assert.match(credits,/has not been peer reviewed/);
    assert.doesNotMatch(text(node),/preferred credit|awaits confirmation|internal review|review draft/i);
  }
});

test('six editorial summaries and their source links travel with both review panels',built,()=>{
  const page=html('t1d-origins'), chapters=new Set(all(one(html(pinned),'#paper'),'article section').map(el=>el.attributes.id));
  const panels=all(page,'[data-review-panel]');
  assert.equal(panels.length,2);
  const url='/'+pinned+'#';
  for(const panel of panels) {
    assert.equal(all(panel,'.ov-report-step').length,6);
    const steps=all(panel,'.og-step');
    assert.equal(steps.length,6);
    for(const [i,step] of steps.entries()){
      const note=one(step,'details.ov-report-step');
      assert.equal(note.attributes['data-update-step'],String(i+1));
      const links=all(note,'nav a');
      assert.ok(links.length>=2);
      for(const a of [...links,...all(step,'.ov-finding a')]){
        assert.ok(a.attributes.href.startsWith(url));
        assert.ok(chapters.has(a.attributes.href.slice(url.length)));
      }
      for(const selector of ['[data-mark]','.og-finding','.oi-rank']) assert.equal(all(note,selector).length,0);
    }
    assert.match(text(one(steps[3],'.ov-report-step summary')),/47 of 49.*45 matches/);
    assert.match(text(one(steps[5],'.ov-report-step summary')),/untested/);
    assert.equal(all(steps[5],'.ov-finding').length,0);
  }
});

test('the v2 claim notes are separate from the numbered evidence, totals and ratings',built,()=>{
  const page=html('t1d-origins');
  const expected='1.3 1.4 1.7 2.4 2.7 2.11 2.12 2.13 2.15 3.7 4.1 4.2 4.5 5.1 5.4 5.5'.split(' ');
  for(const panel of all(page,'[data-review-panel]')){
    const notes=all(panel,'.ov-finding');
    assert.deepEqual(notes.map(n=>n.attributes['data-update-claim']).sort(),[...expected].sort());
    for(const c of claims){
      const row=one(panel,'[data-claim="'+c.id+'"]');
      assert.equal(all(row,'.ov-tag').length,Number(expected.includes(c.id)));
      assert.equal(all(row,'.og-finding').length,c.for.length+c.against.length+c.notes.length);
      if(expected.includes(c.id)){
        assert.equal(one(row,'.oc-body .ov-finding').attributes['data-update-claim'],c.id);
      }
    }
    for(const selector of ['.oc-side .ov-finding','.oc-notes .ov-finding','.ov-finding .oi-rank','.ov-finding [data-mark]']) assert.equal(all(panel,selector).length,0);
    assert.equal(all(panel,'.og-finding').length,334);
  }
});

test('both modes show the v2 review, the six medians and the separately judged overall result',built,()=>{
  const page=html('t1d-origins');
  for(const [key,round] of [['optional',optionalRound],['required',activeRound]]){
    const panel=one(page,'[data-review-panel="'+key+'"]');
    const header=all(one(panel,'#step-assessments'),'.ov-when')[0];
    const middle=key==='optional';
    assert.equal(round.manifest.roundId,'oi001-v2-'+(middle?'d3':'d2')+'i-20261227');
    assert.match(text(header),/27 Dec 2026 · Includes v2 findings/);
    assert.doesNotMatch(text(panel),/excludes (?:the )?v2|predates the v2|earlier AI judgements|cover the earlier evidence/i);
    const results=round.questions;
    assert.deepEqual(results.map(q=>q.middle),middle
      ? [[1],[0],[1,0],[2,1],[0,-1],[0],[0]]
      : [[1],[-1],[1],[2,1],[-1],[-1],[-1]]);
    const overall=one(panel,'#ORIGINS-001-overall');
    const votes=results.at(-1).models.flatMap(m=>m.runs);
    assert.equal(votes.length,10);
    assert.equal(votes.filter(v=>v.mark===-1).length,middle?2:10);
    assert.equal(votes.filter(v=>v.middleReason==='unresolved').length,middle?8:0);
    assert.equal(votes.filter(v=>v.forcedChoice).length,middle?0:5);
    assert.match(text(overall),middle?/Eight reviews judged the question unresolved. Two leaned slightly against./:/All ten reviews leaned slightly against. Five needed a tie-break./);
    const dates=all(panel,'.ov-when time');
    assert.equal(dates.length,7);
    for(const el of dates)assert.equal(el.attributes.datetime,round.manifest.frozenAt);
    assert.equal(one(panel,'#step-assessments').attributes['data-review-round'],round.manifest.roundId);
  }
});

