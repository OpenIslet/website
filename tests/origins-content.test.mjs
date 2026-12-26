import { optionalRound } from '../src/data/origins-optional-active.ts';
import { activeRound } from '../src/data/origins-repro-active.ts';
import { selectRound } from '../src/data/origins-repro.ts';
import { dossier, publications } from '../src/data/origins-dossier.ts';
import { mappedSyntheticRound, syntheticRelease, testDisplayRelease } from './fixtures/origins-repro.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { build } from 'esbuild';
import { parse, TEXT_NODE } from 'ultrahtml';
import { querySelectorAll as all } from 'ultrahtml/selector';
import { claims } from '../src/data/origins-claims.ts';
import { findingsByStep, counter } from '../src/data/origins-findings.ts';
import { additions, withQualification } from '../src/data/origins-v2-findings.ts';
import { claimIndex } from '../src/data/origins-claim-index.ts';
import { summaries, claimNotes } from '../src/data/origins-summaries.ts';
import { originsTarget } from '../src/data/origins-reference.ts';
import { candidates, originsPreview, validateOrigins } from '../src/data/origins.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const fixtureFor = round => testDisplayRelease({dossier,publications,claims,claimNotes},round);
// Give the second synthetic round its own ID and seven-point ballot schema.
// A comparison is valid only for matching questions, evidence and models.
function asOptional(round) {
  const copy=structuredClone(round);
  copy.manifest.version='origins-optional-middle-v1';
  copy.manifest.roundId='synthetic-middle';
  for(const r of copy.runs){
    r.roundId=copy.manifest.roundId;
    delete r.forcedChoice;
    r.middleReason=null;
  }
  return copy;
}

const portal = 'src/pages/[origins].astro';
const board = 'src/pages/t1d-origins/[board].astro';
const revision = {
  date:'2026-10-01', label:'Clarify the labels', reason:'The table has two similar headings.',
  contributors:['Example reader','Example reviewer'],
  href:'https://github.com/example/study/discussions/1#discussioncomment-2',
};
const entry = {...candidates[0], proposer:'Example team', revisions:[revision]};

// Render just this page in memory. Keep the real site flags and page behaviour,
// replacing surrounding components and editorial text with inert fixtures.
async function isolatedPage({ live = false, open = true, preview = true, candidate = entry, filename = portal, fixture, optionalFixture = null } = {}) {
  function compile(source) {
    const { code, diagnostics } = transform(source, {filename, internalURL:'@astrojs/runtime/server', resolvePath:s=>s});
    assert.deepEqual(diagnostics, []);
    return code;
  }
  const output = await build({
    stdin:{contents:compile(read(filename)),resolveDir:fileURLToPath(new URL('.', new URL('../'+filename,import.meta.url)))},
    bundle:true, write:false, platform:'node', format:'esm',
    define:{'import.meta.env':JSON.stringify({PUBLIC_INDEXABLE:String(live),PUBLIC_DISCUSSION_OPEN:String(open)})},
    plugins:[{ name:'isolated-origins', setup(builder) {
      builder.onResolve({filter:/^@astrojs\/runtime\/server$/},({path})=>({path:import.meta.resolve(path),external:true}));
      // Synthetic ballots enter this in-memory render only. The real page has
      // no flags, query parameters or production fallback to the fixture.
      if(fixture!==undefined) builder.onLoad({filter:/\/data\/origins-(?:repro|optional)-active\.ts$/},({path})=>({
        loader:'ts',
        contents:readFileSync(path,'utf8').replace(
          /,\s*approvedRelease\s*\);/,
          ()=>','+JSON.stringify(path.endsWith('optional-active.ts') ? optionalFixture : fixture)+');'
        )
      }));
      // Exercise the editorial components and their real discussion flags in isolation too.
      builder.onLoad({filter:/\/components\/origins\/[^/]+\.astro$/,namespace:'file'},
        ({path})=>({contents:compile(readFileSync(path,'utf8'))}));
      // Keep the directory and its actions, replacing only the asset pipeline.
      builder.onResolve({filter:/^astro:assets$|t1d-origins\.png$/},({path})=>({path,namespace:'fixture'}));
      builder.onResolve({filter:/\.astro$|\.css$|\/data\/research$/},({path})=>{
        if (/\/(?:Directory|Claims|Finding|ImpactRank|EvidenceNotes|Inline|StepSummary|StepReview|StepComparison|ReviewSwitch|MiddleCounts|ChoiceCheck|OverallReview|DirectionLine|ReviewDetails)\.astro$/.test(path)) return;
        return {path, namespace:'fixture'};
      });
      builder.onLoad({filter:/.*/,namespace:'fixture'},({path})=>{
        if (path==='astro:assets') return {contents:'export {default as Image} from "./fixture-image.astro";'};
        if (path.endsWith('.png')) return {contents:'export default {}'};
        if (path.endsWith('.css')) return {contents:''};
        if (path.endsWith('/research')) return {contents:'export const papers=[{id:"OI-RES-003",href:"/research/demo"}]'};
        if (path.endsWith('/PageBanner.astro')) return {contents:compile(read('src/components/PageBanner.astro'))};
        return {contents:compile('<slot/>')};
      });
      builder.onLoad({filter:/\/data\/origins\.ts$/},()=>({
        loader:'ts',
        contents:read('src/data/origins.ts')
          .replace(/export const originsPreview = (?:true|false);/,'export const originsPreview = '+preview+';')
          + '\ncandidates[0] = '+JSON.stringify(candidate)+';'
      }));
    }}],
  });
  const page=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'));
  return {paths:page.getStaticPaths, render:async()=> (await AstroContainer.create()).renderToString(page.default)};
}

test('unapproved live Origins has no output and cannot accidentally launch with comments', async()=>{
  const closed=await isolatedPage({live:true,open:false});
  assert.deepEqual(closed.paths(),[]);
  await assert.rejects(closed.render(),/unapproved preview/);
  const open=await isolatedPage({live:true});
  assert.throws(open.paths,/unapproved/);
});

test('Origins publishes only one registered path and only the registered paper can be linked',async()=>{
  for (const flags of [{live:true,preview:false},{}]) {
    assert.deepEqual((await isolatedPage(flags)).paths(),[{params:{origins:'t1d-origins'}}]);
  }
  validateOrigins(candidates,originsPreview);
  const fake = [{...entry, proposer:'Example research group (preview)'}];
  assert.throws(()=>validateOrigins(fake),/proposer credit/);
  validateOrigins(fake,true);
  for (const list of [[],[entry,entry],[{...entry,paper:'OI-RES-001'}],[{...entry,id:'ORIGINS-002'}]]) {
    assert.throws(()=>validateOrigins(list),/one registered candidate/);
  }
});

test('missing, invisible or invalid proposer, revision details and non-comment links fail closed',()=>{
  validateOrigins([entry]);
  for (const proposer of ['',undefined,'\u200b']) assert.throws(()=>validateOrigins([{...entry,proposer}]),/proposer/);
  for (const invalid of [
    {date:'2026-02-30'},{label:' '},{reason:undefined},{reason:'\u200d'},
    {contributors:[]},{contributors:['A',' ']},{contributors:undefined},
    {href:''},{href:'https://github.com/example/study/discussions/1'},{href:'https://github.com.example.org/'},
    {href:'javascript:void(0)'},{href:'https://example.com'}, {href:revision.href+'?track=1'},
  ]) {
    assert.throws(()=>validateOrigins([{...entry,revisions:[revision,{...revision,...invalid}]}]),/revision 2/);
  }
});

test('readers can trace a change to the suggestion, its contributors and the proposer',async()=>{
  const html=await (await isolatedPage({live:true,preview:false})).render();
  assert.match(html, /data-origin-proposer>Example team</);
  assert.match(html, /data-origin-revision>/);
  assert.match(html, /data-revision-reason>The table has two similar headings\.</);
  assert.match(html, /data-revision-credit>Example reader, Example reviewer</);
  assert.ok(html.includes('data-revision-source href="'+revision.href+'" rel="noopener noreferrer nofollow"'));
});

test('the Origins directory links the registered candidate, its own discussion and the proposal editor',async()=>{
  const html=await (await isolatedPage({live:true,preview:false})).render();
  const page=parse(html);
  const rows=all(page,'.origins-directory .candidate');
  assert.equal(rows.length,1);
  assert.equal(all(rows[0],'a[href="#ORIGINS-001"]').length,2);
  assert.equal(all(rows[0],'a[href="#reader-discussion"]').length,1);
  assert.equal(all(rows[0],'a[href="/research/demo#post-publication-stress-test-update"]').length,1);
  assert.equal(all(page,'.origins-directory article').length,0);
  assert.equal(all(page,'article[id="ORIGINS-001"]').length,1);
  assert.equal(all(page,'.origin-intro [data-propose][aria-haspopup="dialog"]').length,1);
  assert.equal(all(page,'#how-it-works [data-propose][aria-describedby="posting"]').length,1);
  assert.equal(all(page,'.instructions li').length,3);
  assert.equal(all(page,'.origins-directory a[href="/t1d-origins/proposals"]').length,1);
  const closed=parse(await (await isolatedPage({open:false})).render());
  assert.equal(all(closed,'.candidate a[href="#reader-discussion"]').length,0);
  assert.equal(all(closed,'.candidate a[href="#ORIGINS-001"]').length,2);
});

test('both actions share a public GitHub notice in the site banner and disappear when closed',async()=>{
  const html=await (await isolatedPage()).render();
  const hero=html.match(/<header class="banner[\s\S]*?<\/header>/)[0];
  assert.match(hero,/class="eyebrow\b[^"]*">OpenIslet<\/p>/);
  assert.match(hero,/<h1 class="h1"><a href="#candidates"[^>]*>.*T1D Origins<\/a><\/h1>/);
  for (const trigger of ['data-discuss-step="ORIGINS-001 · Suggested change"', 'data-propose']) {
    const button=(hero.match(/<button\b[^>]*>/g)??[]).find(tag=>tag.includes(trigger));
    assert.match(button,/aria-describedby="og-public"/);
  }
  assert.equal((hero.match(/id="og-public"/g)??[]).length,1);
  assert.match(hero,/id="og-public"[^>]*>\s*You post on GitHub\. Anyone can read it immediately\./);
  assert.doesNotMatch(html,/\bprivate(ly)?\b|og-private|data-review-proposals/i);
  assert.match(html,/Origins Candidate Proposal \(OCP\)/);
  assert.match(html,/href="\/t1d-origins\/proposals"/);
  assert.equal((html.match(/Submit an OCP/g)??[]).length,2);
  assert.deepEqual(html.match(/OCP-\d+/g),['OCP-0001']);
  assert.match(html,/sharing line to request review on OpenIslet/);
  assert.match(html,/Approved copies appear on the proposal board/);
  assert.match(html,/Adding a candidate [^<]+<code\b[^>]*>ORIGINS<\/code> number is a separate decision/);
  assert.match(html,/class="og-nav-guide" href="#how-it-works"/);
  assert.doesNotMatch(read('src/styles/origins.css'), /\.og-nav-guide[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(await (await isolatedPage({open:false})).render(),/data-propose|data-discuss-step|\/t1d-origins\/proposals/);
});

test('the proposal board only opens with approved Origins and comments, or in local simulation',async()=>{
  for (const live of [true,false]) for (const open of [true,false]) for (const preview of [true,false]) {
    const page=await isolatedPage({live,open,preview,filename:board});
    const expected=open && (!live || !preview);
    assert.deepEqual(page.paths(),expected?[{params:{board:'proposals'}}]:[]);
    if (!expected) continue;
    const html=await page.render();
    assert.match(html,/data-propose[^>]+aria-describedby="ocp-public"/);
    assert.match(html,/Anyone can read it immediately/);
    assert.match(html,/id="ocp-github"[^>]*hidden/);
    assert.match(html,/OCP-0001[^.]+\. Edits keep that number/);
    assert.match(html,/Only approved copies appear/);
    assert.match(html,/is a separate decision/);
    assert.doesNotMatch(html,/\bprivate(ly)?\b|#review-proposals/i);
  }
});

test('the founding candidate credits the same GitHub handle and Founder label as IIP-0001', async()=>{
  const founding = JSON.parse(read('src/data/contributions.json')).find(item => item.id === 'IIP-0001');
  assert.ok(founding.founding);
  const candidate = candidates[0];
  assert.equal(candidate.proposer, '@'+founding.contributor.github);
  const html = await (await isolatedPage({live:true, preview:false, candidate})).render();
  assert.ok(html.includes('href="https://github.com/'+founding.contributor.github+'" rel="noopener"><span data-origin-proposer>'+candidate.proposer+'</span></a>'));
  assert.ok(html.includes('<span class="chip chip--ink">Founder</span>'));
  assert.doesNotMatch((await (await isolatedPage()).render()), /chip--ink">Founder/);
});

test('every step distinguishes the observation from a challenge or open question and credits both',async()=>{
  const html=await (await isolatedPage({preview:false})).render();
  for(const doc of reviewPanels(parse(html))){
    assert.equal(all(doc,'details.oc-claim').length,61);
    assert.equal(all(doc,'.og-finding').length,334);
    assert.equal(all(doc,'[data-discuss-kind="issue"]').length,6);
    assert.equal(all(doc,'.og-exact').length,79);
    assert.equal(all(doc,'.og-weigh').length,6);
    assert.equal(all(doc,'[data-wording]').length,6);
  }
  assert.doesNotMatch(html,/Post-Pond Stress Test|No revisions published\.|searched beta-cell datasets lacked/);
  for (const change of [
    step=>step.points.pop(),
    step=>step.points[0].right.sources.length=0,
    step=>step.points[1].left.sources[0].href='javascript:void(0)',
    step=>step.methods.pop(),
    step=>step.methods[0].items=[],
    step=>step.methods[0].title='',
    step=>step.review='',
    step=>step.gap='',
    step=>step.reuse='',
    step=>step.points[0].point=2,
    step=>step.points[0].left.full=' ',
    step=>step.points[0].right.position='For',
    step=>step.points[0].left.sources[0].href='https://doi.org@192.0.2.1/path',
    step=>step.points[0].right.sources[0].href='//example.org',
    step=>step.points[0].right.sources[0].href='https://github.com.fake.com/abc',
    step=>step.answer=' '
  ]) {
    const mutated=structuredClone(candidates);
    change(mutated[0].steps[1]);
    assert.throws(()=>validateOrigins(mutated), /sources for step 2/);
  }
});

const kinds=['for','against','notes'];
const claimId=id=>'ORIGINS-001-claim-'+id.replace('.','-');
const allFindings=claim=>kinds.flatMap(kind=>claim[kind]);
const byStep=i=>claims.filter(claim=>claim.id.split('.')[0]===String(i+1));

test('each original observation has one claim, its original text and sources, and a stable public reference',()=>{
  const records=new Map();
  for(const [i,step] of candidates[0].steps.entries()){
    const add=(point,letter,record)=>{
      const key=step.step+'.'+point+letter;
      assert.ok(!records.has(key),key);
      records.set(key,withQualification(key,record));
    };
    for(const p of step.points){
      add(p.point,'L',p.left);
      add(p.point,'R',p.right);
    }
    const topics=findingsByStep[i];
    assert.equal(topics.length,[6,17,4,6,5,4][i]);
    for(const topic of topics){
      assert.ok(topic.title.trim() && topic.rows.length);
      for(const row of topic.rows){
        assert.ok(row.left.trim() && row.right.trim() && row.kind.trim() && row.refs.length);
        const left=row.leftRefs??row.refs, right=row.rightRefs??row.refs;
        assert.deepEqual(new Set([...left,...right]),new Set(row.refs));
        assert.ok(left.length && right.length);
        const sourceAt=index=>{
          assert.ok(Number.isInteger(index) && topic.sources[index]?.label.trim());
          assert.match(topic.sources[index].href,/^(?:https:\/\/[^\s]+|\/research\/[a-z0-9-]+#[a-z0-9-]+)$/);
          return topic.sources[index];
        };
        const shared={heading:topic.title,full:''};
        add(row.point,'L',{...shared,text:row.left,position:row.position,sources:left.map(sourceAt)});
        add(row.point,'R',{...shared,text:row.right,position:counter(row.kind,row.position),sources:right.map(sourceAt)});
      }
    }
    for(const [key,record] of Object.entries(additions)){
      if(!key.startsWith(step.step+'.'))continue;
      assert.ok(!records.has(key));
      assert.ok(record.full && record.text && record.sources.length===2);
      assert.equal(record.sources.at(-1).href,'https://doi.org/10.5281/zenodo.25668704');
      records.set(key,record);
    }
    // The record number follows the original source even when its claim moves to another step.
    const rows=claims.flatMap(allFindings).filter(row=>row.key.startsWith(step.step+'.'));
    assert.equal(rows.length,[38,161,32,44,35,24][i]);
    assert.equal(rows.flatMap(r=>r.sources).length,[118,353,100,128,125,114][i]);
    const primary=rows.filter(row=>Number(row.key.slice(2,-1))<=step.points.length);
    assert.equal(primary.length,[10,12,10,8,6,8][i]);
    assert.equal(primary.flatMap(r=>r.sources).length,[56,61,38,43,49,67][i]);
    assert.equal(primary.filter(r=>r.full).length,[10,12,8,8,6,7][i]);
  }
  assert.equal(Object.keys(additions).length,20);
  assert.equal([...records.keys()].filter(k=>!Object.hasOwn(additions,k)).length,314);
  assert.equal(records.size,334);
  assert.deepEqual(kinds.map(kind=>claims.flatMap(c=>c[kind]).length),[93,37,204]);
  const ids=new Set(claims.map(c=>c.id));
  assert.equal(ids.size,61);
  assert.deepEqual(claims.map(c=>c.id),claimIndex.map(c=>c.id));
  for(const [i,c] of claims.entries()){
    const group=claimIndex[i];
    assert.equal(c.claim,group.claim);
    assert.ok(c.claim.trim() && allFindings(c).length);
    assert.deepEqual(c.related,group.related);
    assert.equal(new Set(c.related).size,c.related.length);
    assert.ok(c.related.every(id=>id!==c.id && ids.has(id)));
    for(const kind of kinds){
      assert.deepEqual(c[kind].map(row=>row.key),group[kind]);
      for(const {key,position,original,ref,anchor,...record} of c[kind]){
        assert.ok(records.has(key),'Unknown or repeated finding '+key);
        const {position:previous,...source}=records.get(key);
        records.delete(key);
        assert.deepEqual(record,source,key);
        const note=["1.16b","3.1b","3.12b","5.3a","5.13a","5.13b","6.3b","6.9b","6.12b"].includes(ref)?'Limit':['Limit','Untested'].includes(previous)?previous:'Context';
        assert.equal(position,kind==='for'?'For':kind==='against'?'Against':note,key);
        assert.equal(ref,key.slice(0,-1)+(key.endsWith('L')?'a':'b'));
        assert.equal(anchor,'ORIGINS-001-finding-'+ref.replace('.','-'));
        assert.equal(original,Object.hasOwn(additions,key)?anchor:originsTarget('ORIGINS-001 · '+key.slice(0,-1)+' '+previous+' · Original heading'));
        for(const source of record.sources) {
          assert.match(source.href,/^(?:https:\/\/[^\s]+|\/research\/[a-z0-9-]+(?:#[a-z0-9-]+)?)$/);
        }
      }
    }
  }
  assert.deepEqual([...records.keys()],[],'Unassigned findings');
});

// Compare rendered text independently of inline emphasis, code spans and entity escaping.
const decode=value=>value.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"')
  .replaceAll('&#39;',"'").replaceAll('&#x27;',"'").replaceAll('&amp;','&');
const plain=value=>value.replace(/\s+/g,' ').trim();
// A literal asterisk inside a code span is part of the identifier.
const inline=value=>plain(value.replace(/\x60([^\x60]+)\x60|\*\*(.+?)\*\*|\*([^*]+)\*/g,
  (_,code,bold,em)=>code ?? inline(bold ?? em)));
const content=node=>node.type===TEXT_NODE?decode(node.value):(node.children??[]).map(content).join('');
const text=node=>plain(content(node));
function one(node,selector){
  const matches=all(node,selector);
  assert.equal(matches.length,1,selector+' in '+(node.attributes?.id || node.attributes?.class || 'page'));
  return matches[0];
}

// ultrahtml traverses inert template contents. Check each switch state in
// isolation so duplicated anchors across states cannot mask a missing target.
function reviewPanels(doc){
  const primary=one(doc,'div[data-review-panel="optional"]');
  const alternate=one(doc,'template[data-review-panel="required"]');
  assert.equal(all(doc,'[data-review-panel]').length,2);
  for(const panel of [primary,alternate]){
    const ids=all(panel,'[id]').map(node=>node.attributes.id);
    assert.equal(new Set(ids).size,ids.length);
    assert.equal(all(panel,'.orr-switch').length,8);
    for(const nav of all(panel,'.orr-switch')){
      const links=all(nav,'a');
      assert.deepEqual(links.map(text),['Middle allowed','Direction required']);
      const fragment=links[0].attributes.href.split('#')[1];
      assert.ok(ids.includes(fragment));
      assert.deepEqual(links.map(a=>a.attributes.href),['?round=optional#'+fragment,'?round=required#'+fragment]);
      assert.equal(one(nav,'a[aria-current="page"]'),links[panel===primary?0:1]);
    }
  }
  return [primary,alternate];
}

function checkFinding(node,finding){
  const {ref,full,sources}=finding;
  assert.equal(text(one(node,'p.og-short')),plain(finding.text),ref);
  assert.deepEqual(all(node,'p.og-exact').map(text),full?[inline(full)]:[],ref);
  const list=one(node,'ul.og-source-list');
  assert.equal(list.attributes['aria-label'],'Sources for E'+ref);
  assert.deepEqual(all(list,'li').map(li=>{
    const link=one(li,'a');
    assert.equal(link.attributes.rel,'noopener noreferrer');
    return {label:text(link),href:decode(link.attributes.href)};
  }),sources.map(s=>({label:inline(s.label),href:s.href})),ref);
}

test('current repository links leave both frozen Origins reviews intact', {
  skip: !process.env.CI_REQUIRE_DIST && !existsSync(new URL('../dist/t1d-origins/index.html',import.meta.url))
},()=>{
  assert.ok(activeRound && optionalRound);
  assert.equal(publications.find(p=>p.label==='Research repository')?.href,
    'https://github.com/OpenIslet/islet-gaze-rnase-l-t1d');
  for(const file of ['t1d-origins','research/islet-gaze-conjecture-26-evidence']) {
    const page=read('dist/'+file+'/index.html');
    assert.ok(page.includes('href="https://github.com/OpenIslet/t1d-origins"'));
    assert.ok(!page.includes('href="https://github.com/OpenIslet/islet-gaze-rnase-l-t1d"'));
  }
});

test('rendered claims retain the exact findings, sources, scope notes and methods for each step', {
  skip: !process.env.CI_REQUIRE_DIST && !existsSync(new URL('../dist/t1d-origins/index.html',import.meta.url))
},()=>{
  const html=read('dist/t1d-origins/index.html');
  assert.match(html,/An inconclusive result would leave the question open/);
  const panels=reviewPanels(parse(html));
  for(const [index,round] of [optionalRound,activeRound].entries()){
    assert.ok(round);
    checkHumanEvidence(panels[index],round);
    checkRenderedSteps(panels[index]);
  }
  for (const [,path,anchor] of html.matchAll(/href="(\/research\/[^"#]+)#([^"]+)"/g)){
    assert.ok(read('dist'+path+'/index.html').includes('id="'+anchor+'"'),path+'#'+anchor);
  }
  assert.match(html,/Pond Critique §3/);
  assert.match(html,/Pond Critique §5/);
  for(const value of ['12.22×','23.50×','10.33×','1.93×','2.79%','2.77%','782.5×','199 of 241','84 searches','63 distinct','10.5281/zenodo.25509820']) assert.ok(html.includes(value),value);
});

function checkRenderedSteps(doc){
  const steps=all(doc,'.og-step');
  assert.equal(steps.length,6);
  for(const [i,section] of steps.entries()) {
    const step=candidates[0].steps[i], id='ORIGINS-001-step-'+step.step;
    assert.equal(section.attributes.id,id);
    assert.equal(text(one(section,'#'+id+'-title')),step.shortQuestion);
    assert.ok(all(section,'a').every(a=>!/^(?:javascript:|undefined|#undefined)/.test(a.attributes.href)));
    assert.doesNotMatch(text(section),/Under review\./);
    const notes=one(section,'details.og-notes');
    assert.equal(notes.attributes.id,id+'-methods');
    assert.equal(text(one(notes,'.og-review')),'Scope note. '+step.review);
    const methods=all(notes,'.og-record');
    assert.equal(methods.length,step.methods.length);
    for(const [index,m] of step.methods.entries()){
      const part=methods[index];
      assert.ok(m.title && (m.text || m.items.length));
      assert.equal(text(one(part,'h5')),inline(m.title));
      assert.deepEqual(all(part,'p').map(text),m.text?[inline(m.text)]:[]);
      assert.deepEqual(all(part,'li').map(text),m.items.map(inline));
    }
    const scoped=byStep(i);
    const groups=[...scoped.filter(c=>c.id.includes('.')),scoped.find(c=>c.id===String(i+1))];
    assert.equal(one(section,'.oc-whole-link').attributes.href,'#'+claimId(String(i+1)));
    const rendered=all(section,'details.oc-claim');
    assert.deepEqual(rendered.map(el=>el.attributes.id),groups.map(c=>claimId(c.id)));
    assert.equal(all(section,'.og-finding').length,groups.flatMap(allFindings).length);
    for(const [j,c] of groups.entries()){
      const claim=rendered[j];
      const summary=one(claim,'summary');
      assert.ok(text(summary).includes(c.claim),c.id);
      if(c.id.includes('.')){
        const tally=one(summary,'.oc-tally').children.filter(el=>el.name==='span').map(text);
        assert.deepEqual(tally,kinds.map(kind=>kind[0].toUpperCase()+kind.slice(1)+' '+(c[kind].length || 'None listed')),c.id);
      }else{
        assert.deepEqual(all(summary,'.oc-wide-counts span').map(text),kinds.filter(k=>c[k].length)
          .map(k=>c[k].length+' '+(k==='notes'&&c[k].length===1?'note':k)),c.id);
      }
      const related=c.id.includes('.')?[String(step.step),...c.related]:c.related;
      assert.deepEqual(all(one(claim,'.oc-links'),'a').map(a=>a.attributes.href),related.map(id=>'#'+claimId(id)),c.id);
      for(const kind of kinds){
        const regions=all(claim,kind==='notes'?'.oc-notes':'.oc-side[data-kind="'+kind+'"]');
        assert.equal(regions.length,Number(kind==='notes'?c.notes.length>0:c.for.length+c.against.length>0),c.id+' '+kind);
        const findings=regions.flatMap(side=>all(side,'.og-finding'));
        assert.equal(findings.length,c[kind].length,c.id+' '+kind);
        for(const [n,finding] of c[kind].entries()) checkFinding(findings[n],finding);
      }
    }
  }
}

test('claims and evidence links round-trip from public comments, including every original point alias', {
  skip: !process.env.CI_REQUIRE_DIST && !existsSync(new URL('../dist/t1d-origins/index.html',import.meta.url))
},async()=>{
  assert.equal(originsTarget('ORIGINS-001 · Step 2 · Old title'),'ORIGINS-001-step-2');
  assert.equal(originsTarget('ORIGINS-001 · 2.1 For · Lung cells'),'ORIGINS-001-point-2-1-for');
  assert.equal(originsTarget('ORIGINS-001 · 2.1 Against · Lung cells'),'ORIGINS-001-point-2-1-against');
  for(const invalid of ['1.3 Whatever','2.1 For#','2.0 For','0.4 Against','7.1 For',
    'E2.0a','E0.2a','E7.1b','E2.1','E2.1c','E2.1a#','Claim 7','Claim 1.0','Claim 1.1#']){
    assert.equal(originsTarget('ORIGINS-001 · '+invalid+' · title'),undefined,invalid);
  }
  const built=parse(read('dist/t1d-origins/index.html'));
  const hasDiscussion=all(built,'#reader-discussion').length===1;
  if (process.env.PUBLIC_DISCUSSION_OPEN!==undefined) {
    assert.equal(hasDiscussion,process.env.PUBLIC_DISCUSSION_OPEN==='true');
  }
  for(const panel of reviewPanels(built)) checkReferenceLinks(panel,hasDiscussion);
  // The static build can run with discussions disabled. Exercise both versions
  // in every CI job, including every public comment locator in the open one.
  for (const open of [false,true]) {
    const page=await isolatedPage({live:true,preview:false,open});
    for(const panel of reviewPanels(parse(await page.render()))) checkReferenceLinks(panel,open);
  }
});

function checkReferenceLinks(doc,open){
  const ids=all(doc,'[id]').map(node=>node.attributes.id).filter(id=>id.startsWith('ORIGINS-001-'));
  assert.equal(new Set(ids).size,ids.length,'Repeated candidate anchor');
  const points=all(doc,'.og-point');
  assert.equal(points.length,334);
  const byId=new Map(points.map(point=>[point.attributes.id,point]));
  const groups=new Map(all(doc,'details.oc-claim').map(el=>[el.attributes.id,el]));
  for(const c of claims){
    const id=claimId(c.id), group=groups.get(id);
    const action=one(group,'.oc-actions');
    assert.equal(one(action,'button[data-copy]').attributes['data-copy'],id);
    assert.equal(all(action,'button[data-discuss-step]').length,open?1:0);
    if (open) {
      const label=decode(one(action,'button[data-discuss-step]').attributes['data-discuss-step']);
      assert.equal(label,'ORIGINS-001 · Claim '+c.id+' · '+c.claim);
      assert.ok(label.length<=160,label);
      assert.equal(originsTarget(label),id,label);
    }
    for(const f of allFindings(c)){
      const point=byId.get(f.anchor);
      assert.ok(point,f.anchor);
      assert.equal(point.attributes.tabindex,'-1');
      assert.equal(point.attributes['data-position'],f.position);
      if (Object.hasOwn(additions,f.key)) assert.equal(all(point,'span.oc-alias').length,0);
      else assert.equal(one(point,'span.oc-alias').attributes.id,f.original);
      assert.equal(one(point,'button[data-copy]').attributes['data-copy'],f.anchor);
      assert.equal(all(point,'button[data-discuss-step]').length,open?1:0);
      if (open) {
        const label=decode(one(point,'button[data-discuss-step]').attributes['data-discuss-step']);
        assert.ok(label.startsWith('ORIGINS-001 · E'+f.ref+' · ') && label.length<=160,label);
        assert.ok(label.includes(' · Claim '+c.id+' · '+f.heading),label);
        assert.equal(originsTarget(label),f.anchor,label);
      }
    }
  }
}

function checkApprovedReview(panel,round){
  assert.ok(round.manifest.models.length>=2);
  const overview=one(panel,'#step-assessments');
  assert.equal(overview.attributes['data-review-round'],round.manifest.roundId);
  assert.equal(all(panel,'.od-judgements').length,6);
  assert.equal(all(panel,'.od-line').length,13);
  assert.equal(all(panel,'.od-run').length,round.manifest.models.length*7*5);
  for(const [i,q] of round.questions.entries()){
    const section=one(panel,q.id==='overall'?'#ORIGINS-001-overall':'#ORIGINS-001-claim-'+(i+1)+'-review');
    const line=one(section,'.od-line');
    assert.equal(line.attributes['data-mark'],q.middle.join(','));
    assert.equal(one(line,'.od-track').attributes['data-range'],q.range.join(','));
    if('centreCount' in q){
      const runs=q.models.flatMap(m=>m.runs);
      assert.deepEqual(all(line,'.orr-reasons span').map(text),[
        runs.filter(r=>r.mark>0).length+' for',q.centreCount+' middle',runs.filter(r=>r.mark<0).length+' against'
      ]);
      assert.equal(all(line,'.od-forced').length,0);
      assert.deepEqual(all(line,'.od-notch').map(n=>n.attributes['data-tick']),['3','2','1','0','-1','-2','-3']);
    }else{
      assert.equal(text(one(line,'.od-forced')),q.forcedCount+' of '+(q.models.length*5)+' forced');
      assert.equal(all(line,'.orr-reasons').length,0);
    }
    const pins=text(one(section,'.od-record'));
    assert.ok(pins.includes(round.roundSha256) && pins.includes(round.manifest.evidenceSha256));
    const models=all(section,'.od-review');
    assert.equal(models.length,q.models.length);
    for(const [j,model] of q.models.entries()){
      const card=models[j];
      assert.ok(text(card).includes(model.modelId));
      assert.ok(text(card).includes(model.settingsSha256));
      assert.deepEqual(all(card,'.od-run .od-rating').map(el=>Number(el.attributes['data-mark'])),model.runs.map(r=>r.mark));
      assert.deepEqual(all(card,'.od-run-summary').map(text),model.runs.map(r=>plain(r.summary)));
    }
  }
}

function checkWithheldReview(doc,panel){
  // Removing the scores must also remove the hidden controls, scores in attributes
  // and links to retired assessments. A display:none rule would still leak them.
  for (const selector of ['[data-ai-toggle]','[data-hide-ai]','[data-grade]','.oc-ai','.oc-reason',
    '.oc-grade','.oc-assessor','.oc-plot','.od-judgements','.od-all','.od-review','.od-plot',
    '#step-assessments','#ORIGINS-001-overall','#choice-check','[data-impact-id]','[data-impact-sort]']) {
    assert.equal(all(doc,selector).length,0,selector);
  }
  assert.doesNotMatch(text(panel),/\b(?:AI|D1|D2)\b|judgements?|forced choice|models? agree|(?:slightly|moderately|strongly) (?:for|against)|no lean/i);
}

function checkHumanEvidence(doc,round=null){
  const panel=one(doc,'#evidence');
  if(round) checkApprovedReview(panel,round);
  else checkWithheldReview(doc,panel);
  const ids=new Set(all(panel,'[id]').map(el=>el.attributes.id));
  for (const a of all(panel,'a')) {
    const href=decode(a.attributes.href);
    if (href.startsWith('#')) assert.ok(ids.has(href.slice(1)),href);
  }
  const sections=all(panel,'.og-step');
  assert.equal(sections.length,6);
  assert.equal(all(panel,'.oc-claim').length,61);
  assert.equal(all(panel,'.og-finding').length,334);
  for (const [i,step] of sections.entries()) {
    const {paragraphs,context}=summaries[i], id='ORIGINS-001-step-'+(i+1);
    assert.equal(one(step,'.og-detail-head [data-copy]').attributes['data-copy'],id);
    assert.equal(one(step,'[data-wording]').attributes['aria-controls'],id+'-comparison');
    one(step,'[data-all-claims]');
    const summary=one(step,'.od-summary');
    const scope=one(summary,'.og-weigh');
    assert.deepEqual(all(scope,'p').map(text),[context.text,candidates[0].steps[i].gap].map(plain));
    assert.equal(one(scope,'.od-method').attributes.href,'#'+id+'-methods');
    const paragraphsRendered=all(summary,'.od-narrative p');
    assert.equal(paragraphsRendered.length,paragraphs.length);
    for (const [j,paragraph] of paragraphsRendered.entries()) {
      assert.ok(text(paragraph).startsWith(plain(paragraphs[j].text)),id);
    }
    const refs=[...paragraphs,context].flatMap(p=>p.refs);
    assert.deepEqual(all(summary,'.od-links a').map(link=>{
      const ref=text(link);
      if (ref==='Methods') {
        assert.equal(link.attributes.href,'#'+id+'-methods');
        return 'methods';
      }
      assert.equal(link.attributes.href,'#ORIGINS-001-finding-'+ref.slice(1).replace('.','-'),ref);
      assert.ok(link.attributes.title && !link.attributes.title.includes('undefined'),ref);
      return ref;
    }),refs,id);
  }
  const timed=one(panel,'#ORIGINS-001-claim-2-10');
  assert.equal(all(timed,'.oc-side[data-kind="for"] .og-finding').length,0);
  assert.match(text(one(timed,'.oc-notes #ORIGINS-001-finding-2-37b')),/24 hours/);
  assert.match(text(one(timed,'.oc-side[data-kind="against"] #ORIGINS-001-finding-2-38b')),/48 hours/);
  const matchClaim=one(panel,'#ORIGINS-001-claim-5-5');
  for(const number of [12,14]){
    assert.equal(all(matchClaim,'.oc-side[data-kind="for"] .og-finding').length,0);
    one(matchClaim,'.oc-side[data-kind="against"] #ORIGINS-001-finding-5-'+number+'a');
    one(matchClaim,'.oc-side[data-kind="against"] #ORIGINS-001-finding-5-'+number+'b');
  }
  for (const c of claims) {
    const group=one(panel,'#'+claimId(c.id)), note=claimNotes[c.id];
    const explanations=all(group,'.oc-explain');
    assert.deepEqual(explanations.map(text),note?[plain(note.text)]:[],c.id);
    if (note) assert.deepEqual(all(explanations[0],'a').map(a=>decode(a.attributes.href)),note.refs.map(r=>r.href),c.id);
    if(!c.for.length&&!c.against.length){
      assert.ok(c.notes.length>0);
      assert.equal(all(group,'.oc-compare,.oc-side').length,0,c.id+' shows only notes');
      continue;
    }
    for (const kind of ['for','against']) {
      const side=one(group,'.oc-side[data-kind="'+kind+'"]');
      assert.equal(all(side,'.og-finding').length,c[kind].length,c.id+' '+kind);
      if (!c[kind].length) assert.equal(text(side),text(one(side,'h6')),c.id+' '+kind+' must stay blank');
    }
  }
}

test('human evidence includes all sources, scope and open questions without any judgement controls',async()=>{
  for(const open of [true,false]){
    const html=await (await isolatedPage({live:true,preview:false,open,fixture:null})).render();
    const doc=parse(html);
    checkHumanEvidence(doc);
    assert.equal(all(doc,'.og-step-actions [data-discuss-kind="issue"]').length,open?6:0);
    assert.equal(all(doc,'.oc-actions [data-discuss-step]').length,open?61:0);
  }
});

test('the page withholds every assessment for unapproved, incomplete and stale rounds',async()=>{
  const draft=mappedSyntheticRound(claims);
  const incomplete=structuredClone(draft);
  incomplete.runs.pop();
  const stale=structuredClone(draft);
  stale.manifest.questions[5].text='Earlier synthetic question';
  const single=structuredClone(draft);
  single.manifest.models.pop();
  single.runs=single.runs.filter(run=>run.modelKey===single.manifest.models[0].modelKey);
  const changed=structuredClone(claims);
  const sample=changed.find(c=>c.for.length).for[0];
  sample.text='Superseded synthetic wording';
  const required=fixtureFor(draft);
  const optional=fixtureFor(asOptional(draft));
  for(const primary of [true,false]){
    const generate=round=>primary?asOptional(round):round;
    const submitted=primary?optional:required;
    for(const invalid of [
      {...submitted,release_authorized:false},
      {...submitted,impactBytes:undefined},
      {...submitted,impactSha256:'0'.repeat(64)},
      {...submitted,impactBytes:submitted.impactBytes+' '},
      {...submitted,mode:'judgements-only'},
      {...submitted,roundJson:submitted.roundJson.replace('Synthetic finding','Synthetic edit')},
      {...submitted,roundSha256:'0'.repeat(64)},
      fixtureFor(generate(single)),
      fixtureFor(generate(incomplete)),
      fixtureFor(generate(stale)),
      {...syntheticRelease({dossier,publications,claims:changed,claimNotes},generate(draft)),mode:'judgements-only'}
    ]){
      const args=primary?{fixture:required,optionalFixture:invalid}:{fixture:invalid,optionalFixture:optional};
      const html=await (await isolatedPage(args)).render();
      assert.doesNotMatch(html,/template data-review-panel|class="orr-switch"|synthetic-1/);
      const doc=parse(html);
      assert.equal(all(doc,'.og-finding').length,334);
      if(primary){
        // If the default fails validation, never silently replace it with the directional round.
        assert.doesNotMatch(html,/data-review-round|synthetic-middle|Synthetic finding|od-judgements|data-ai-toggle|step-assessments/);
      }else{
        // An invalid alternate cannot hide an intact primary or supply stale rankings.
        assert.equal(one(doc,'#step-assessments').attributes['data-review-round'],'synthetic-middle');
        assert.equal(all(doc,'.od-run').length,70);
        assert.equal(all(doc,'[data-impact-id]').length,389);
      }
    }
  }
});

test('repeat assessment plots use model medians, spread of all runs and a separate overall question',async()=>{
  const round=mappedSyntheticRound(claims);
  round.runs[0].summary='<b>Escaped reviewer text</b>';
  const fixture=fixtureFor(round);
  const optionalFixture=fixtureFor(asOptional(round));
  const html=await (await isolatedPage({fixture,optionalFixture})).render();
  const [,doc]=reviewPanels(parse(html));
  const approved=selectRound({dossier,publications,claims,claimNotes},fixture);
  assert.ok(approved);
  checkHumanEvidence(doc,approved);
  const overview=one(doc,'#step-assessments');
  assert.equal(overview.attributes['data-review-round'],round.manifest.roundId);
  assert.equal(all(overview,'.od-result').length,6);
  assert.equal(all(doc,'.od-judgements').length,6);
  assert.equal(all(doc,'[data-ai-toggle]').length,6);
  assert.equal(all(doc,'.od-line').length,13);
  assert.equal(all(doc,'.od-review').length,14);
  assert.equal(all(doc,'.od-run').length,70);
  assert.equal(all(doc,'.od-repeats a').length,70);
  assert.equal(all(doc,'[data-impact-sort="impact"]').length,6);
  const ranks=all(doc,'[data-impact-id]').map(el=>el.attributes['data-impact-id']);
  const expected=claims.flatMap(c=>[...(c.id.includes('.')?[c.id]:[]),...[...c.for,...c.against,...c.notes].map(f=>'E'+f.ref)]);
  assert.equal(ranks.length,389);
  assert.deepEqual(ranks.sort(),expected.sort());
  assert.equal(all(doc,'.og-finding').length,334);
  assert.doesNotMatch(text(overview),/\b(?:D1|D2|balanced|no lean)\b/i);
  assert.doesNotMatch(html,/<b>Escaped reviewer text/);
  assert.ok(text(overview).includes('full range'));
  const ids=all(doc,'[id]').map(el=>el.attributes.id);
  assert.equal(ids.length,new Set(ids).size);
  const anchors=new Set(ids);
  const rows=all(overview,'.od-result');
  for(const [i,row] of rows.entries()){
    const href=one(row,'a').attributes.href;
    assert.equal(href,'#ORIGINS-001-claim-'+(i+1)+'-review');
    assert.equal(text(one(row,'.od-line')),text(one(doc,href+' .od-line')));
  }
  for(const line of all(doc,'.od-line')){
    assert.deepEqual(all(line,'.od-notch').map(el=>el.attributes['data-tick']),['3','2','1','-1','-2','-3']);
    assert.equal(line.attributes['data-reviews'],'2');
    assert.equal(line.attributes['data-runs'],'10');
  }
  const checks=all(doc,'#choice-check .ocs-row');
  assert.equal(checks.length,7);
  for(const [i,q] of approved.questions.entries()) {
    assert.equal(checks[i].attributes['data-question'],q.id);
    const cells=all(checks[i],'[data-kept]');
    assert.deepEqual(cells.map(c=>Number(c.attributes['data-kept'])),q.models.map(m=>m.runs.filter(r=>!r.forcedChoice).length));
  }
  const dots=el=>all(el,'.od-dot').map(dot=>dot.attributes['data-tick']);
  assert.deepEqual(dots(rows[0]),['1']);
  assert.equal(all(rows[0],'.od-range').length,0);
  assert.deepEqual(dots(rows[1]),['1','-1']);
  assert.equal(one(rows[1],'.od-track').attributes['data-range'],'-2,1');
  assert.match(text(rows[1]),/1 for · 1 against/);
  assert.deepEqual(dots(rows[2]),['2','1']);
  assert.equal(one(rows[2],'.od-track').attributes['data-range'],'1,3');
  assert.deepEqual(dots(one(doc,'#ORIGINS-001-overall')),['-2']);
  assert.equal(text(one(doc,'#ORIGINS-001-overall .od-question')),round.manifest.questions.at(-1).text);
  assert.equal(text(one(doc,'#ORIGINS-001-overall .od-scope')),round.manifest.questions.at(-1).scopeNote);
  for(const group of [...all(doc,'.od-judgements'),one(doc,'.od-overall')]){
    const id=group.attributes.id;
    assert.equal(one(group,'.od-actions [data-copy]').attributes['data-copy'],id);
    const locator=decode(one(group,'.od-actions [data-discuss-step]').attributes['data-discuss-step']);
    assert.ok(locator.length<=160);
    assert.equal(originsTarget(locator,round.manifest.roundId),id);
    assert.equal(originsTarget(locator,'older-round'),undefined);
    assert.equal(originsTarget(locator),undefined);
    const record=one(group,'.od-record');
    assert.ok(text(record).includes(fixture.evidenceVersion));
    assert.ok(text(record).includes(fixture.roundSha256));
    const inputManifest=JSON.parse(fixture.roundJson).manifest;
    for(const name of ['evidenceSha256','questionsSha256','promptSha256','rubricSha256']){
      assert.ok(text(record).includes(inputManifest[name]));
    }
    for(const [i,model] of all(group,'.od-review').entries()){
      const identity=round.manifest.models[i];
      assert.equal(model.attributes.id,id+'-model-'+(i+1));
      for(const field of ['reviewer','modelId','effort','settingsSha256'])assert.ok(text(model).includes(identity[field]));
      const runs=all(model,'.od-run');
      assert.equal(runs.length,5);
      for(const [j,run] of runs.entries()){
        assert.equal(run.attributes.id,model.attributes.id+'-run-'+(j+1));
        assert.equal(one(run,'[data-copy]').attributes['data-copy'],run.attributes.id);
        const question=id.endsWith('overall')?'overall':'step-'+id.split('-').at(-2);
        const input=round.runs.find(r=>r.repeat===j+1 && r.modelKey===identity.modelKey && r.questionId===question);
        for(const value of [input.runId,input.summary,input.support,input.challenge,input.weight,input.uncertainty]){
          assert.ok(text(run).includes(value),value);
        }
        assert.equal(text(one(run,'summary')).includes('Forced choice'),input.forcedChoice);
        const links=all(run,'.od-links a');
        assert.deepEqual(links.map(text),[...input.forRefs,...input.againstRefs]);
        for(const link of links)assert.ok(anchors.has(link.attributes.href.slice(1)));
      }
    }
  }
  const model=one(doc,'#ORIGINS-001-claim-2-review-model-1');
  assert.deepEqual(all(model,'.od-metrics strong').map(text),['Slightly for','3/5','3/5','1/5']);
  assert.match(text(one(doc,'#ORIGINS-001-claim-2-review-model-1-run-3')),/Slightly against/);
});

test('each additional model contributes one median even if the majority of runs went the other way',async()=>{
  const round=mappedSyntheticRound(claims);
  const model={...round.manifest.models[1],modelKey:'model-C',modelId:'synthetic-C',reviewer:'Test C'};
  round.manifest.models.push(model);
  round.runs.push(...round.runs.filter(r=>r.modelKey==='model-A').map(run=>({
    ...run,runId:'test-c.'+run.runId,modelKey:model.modelKey,modelId:model.modelId,
    settingsSha256:model.settingsSha256,mark:run.repeat<=3?1:-1,forcedChoice:false
  })));
  const source={dossier,publications,claims,claimNotes};
  const required=selectRound(source,syntheticRelease(source,round));
  assert.deepEqual(required.questions[1].middle,[1]);
  assert.equal(required.questions[1].forCount,2);
  assert.equal(required.questions[1].againstCount,1);
  const optionalFixture={...syntheticRelease(source,asOptional(round)),mode:'judgements-only'};
  const doc=parse(await (await isolatedPage({fixture:null,optionalFixture,open:false})).render());
  const step=one(doc,'#ORIGINS-001-claim-2-review');
  assert.equal(all(step,'.od-review').length,3);
  assert.equal(all(doc,'.od-run').length,105);
  assert.equal(round.runs.filter(r=>r.questionId==='step-2' && r.mark<0).length,9);
  assert.equal(text(one(step,'.od-label')),'Slightly for');
  assert.deepEqual(all(step,'.od-review').map(m=>one(m,'.od-metrics .od-rating').attributes['data-mark']),['1','-1','1']);
  assert.deepEqual(all(step,'.orr-reasons span').map(text),['6 for','0 middle','9 against']);
  assert.equal(one(step,'.od-dot').attributes['data-tick'],'1');
  assert.equal(one(step,'.od-line').attributes['data-runs'],'15');
  assert.equal(all(doc,'.od-actions [data-discuss-step]').length,0);
});

test('the source reconciliation keeps the two viral studies, exclusions and uncertain matches distinct',()=>{
  const get=(claim,kind,ref)=>{
    const f=claims.find(c=>c.id===claim)?.[kind].find(f=>f.ref===ref);
    assert.ok(f,ref);
    return f;
  };
  assert.match(get('1.6','for','1.13a').text,/B4.*24 hours/);
  assert.match(get('2.10','against','2.38b').text,/48 hours/);
  assert.match(get('2.12','notes','2.46a').text,/cannot establish/);
  assert.equal(get('2.2','notes','2.28b').position,'Limit');
  assert.equal(get('2.4','notes','2.4b').position,'Limit');
  assert.equal(get('2.17','notes','2.66b').position,'Limit');
  assert.equal(get('3','notes','3.1b').position,'Limit');
  for(const ref of ['5.12a','5.14a'])assert.equal(get('5.5','against',ref).position,'Against');
  assert.equal(get('6.2','notes','6.7b').position,'Untested');
});

test('the evolutionary comparison belongs to the RNA repair claim with its original source IDs',()=>{
  const move=claims.find(c=>c.id==='2.23');
  assert.deepEqual(move.against.map(f=>f.ref),['6.4b']);
  assert.deepEqual(move.notes.map(f=>f.ref),['6.4a']);
  assert.equal(claims.some(c=>c.id==='6.6'||c.related.includes('6.6')),false);
  assert.equal(dossier[1].methods[4].title,'Evolutionary comparison');
  assert.equal(dossier[5].methods[2].title,'Conditions for interpreting a future T-cell test');
  assert.deepEqual(claims.find(c=>c.id==='2.13').notes.slice(-2).map(f=>f.ref),['2.53a','2.53b']);
});
