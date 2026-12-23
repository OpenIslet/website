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
import { claimIndex } from '../src/data/origins-claim-index.ts';
import { summaries, claimNotes } from '../src/data/origins-summaries.ts';
import { originsTarget } from '../src/data/origins-reference.ts';
import { candidates, originsPreview, validateOrigins } from '../src/data/origins.ts';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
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
async function isolatedPage({ live = false, open = true, preview = true, candidate = entry, filename = portal } = {}) {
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
      // Exercise the editorial components and their real discussion flags in isolation too.
      builder.onLoad({filter:/\/components\/origins\/[^/]+\.astro$/,namespace:'file'},
        ({path})=>({contents:compile(readFileSync(path,'utf8'))}));
      builder.onResolve({filter:/\.astro$|\.css$|\/data\/research$/},({path})=>{
        if (/\/(?:Claims|Finding|EvidenceNotes|Inline|StepSummary)\.astro$/.test(path)) return;
        return {path, namespace:'fixture'};
      });
      builder.onLoad({filter:/.*/,namespace:'fixture'},({path})=>{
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

test('both actions share a public GitHub notice in the site banner and disappear when closed',async()=>{
  const html=await (await isolatedPage()).render();
  const hero=html.match(/<header class="banner[\s\S]*?<\/header>/)[0];
  assert.match(hero,/class="eyebrow\b[^"]*">OpenIslet<\/p>/);
  assert.match(hero,/<h1 class="h1\b[^"]*">T1D Origins<\/h1>/);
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
  assert.match(html,/Adding a candidate [^<]+<code>ORIGINS<\/code> number is a separate decision/);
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
  const doc=parse(html);
  assert.equal(all(doc,'details.oc-claim').length,61);
  assert.equal(all(doc,'.og-finding').length,314);
  assert.equal((html.match(/data-discuss-kind="issue"/g)??[]).length,6);
  assert.doesNotMatch(html,/Post-Pond Stress Test|No revisions published\.|searched beta-cell datasets lacked/);
  assert.equal((html.match(/class="og-exact"|class="og-full og-exact"/g)??[]).length,51);
  assert.equal((html.match(/class="og-weigh"/g)??[]).length,6);
  assert.equal((html.match(/data-wording /g)??[]).length,6);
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
      records.set(key,record);
    };
    for(const p of step.points){
      add(p.point,'L',p.left);
      add(p.point,'R',p.right);
    }
    const topics=findingsByStep[i];
    assert.equal(topics.length,[6,16,4,6,5,4][i]);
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
    // The record number follows the original source even when its claim moves to another step.
    const rows=claims.flatMap(allFindings).filter(row=>row.key.startsWith(step.step+'.'));
    assert.equal(rows.length,[36,152,30,40,32,24][i]);
    assert.equal(rows.flatMap(r=>r.sources).length,[75,271,56,69,73,67][i]);
    const primary=rows.filter(row=>Number(row.key.slice(2,-1))<=step.points.length);
    assert.equal(primary.length,[10,12,10,8,6,8][i]);
    assert.equal(primary.flatMap(r=>r.sources).length,[35,41,22,25,29,36][i]);
    assert.equal(primary.filter(r=>r.full).length,[10,12,8,8,6,7][i]);
  }
  assert.equal(records.size,314);
  assert.deepEqual(kinds.map(kind=>claims.flatMap(c=>c[kind]).length),[100,38,176]);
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
        const note=['Limit','Untested'].includes(previous)?previous:'Context';
        assert.equal(position,kind==='for'?'For':kind==='against'?'Against':note,key);
        assert.equal(ref,key.slice(0,-1)+(key.endsWith('L')?'a':'b'));
        assert.equal(anchor,'ORIGINS-001-finding-'+ref.replace('.','-'));
        assert.equal(original,originsTarget('ORIGINS-001 · '+key.slice(0,-1)+' '+previous+' · Original heading'));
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

test('rendered claims retain the exact findings, sources, scope notes and methods for each step', {
  skip: !process.env.CI_REQUIRE_DIST && !existsSync(new URL('../dist/t1d-origins/index.html',import.meta.url))
},()=>{
  const html=read('dist/t1d-origins/index.html');
  assert.match(html,/An inconclusive result would leave the question open/);
  const doc=parse(html);
  checkHumanEvidence(doc);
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
    const groups=byStep(i);
    const rendered=all(section,'details.oc-claim');
    assert.deepEqual(rendered.map(el=>el.attributes.id),groups.map(c=>claimId(c.id)));
    assert.equal(all(section,'.og-finding').length,groups.flatMap(allFindings).length);
    for(const [j,c] of groups.entries()){
      const claim=rendered[j];
      const summary=one(claim,'summary');
      assert.ok(text(summary).includes(c.claim),c.id);
      const tally=one(summary,'.oc-tally').children.filter(el=>el.name==='span').map(text);
      assert.deepEqual(tally,kinds.map(kind=>kind[0].toUpperCase()+kind.slice(1)+' '+(c[kind].length || 'None listed')),c.id);
      const related=c.id.includes('.')?[String(step.step),...c.related]:c.related;
      assert.deepEqual(all(one(claim,'.oc-links'),'a').map(a=>a.attributes.href),related.map(id=>'#'+claimId(id)),c.id);
      for(const kind of kinds){
        const regions=all(claim,kind==='notes'?'.oc-notes':'.oc-side[data-kind="'+kind+'"]');
        assert.equal(regions.length,kind==='notes'&&!c.notes.length?0:1,c.id+' '+kind);
        const findings=regions.flatMap(side=>all(side,'.og-finding'));
        assert.equal(findings.length,c[kind].length,c.id+' '+kind);
        for(const [n,finding] of c[kind].entries()) checkFinding(findings[n],finding);
      }
    }
  }
  for (const [,path,anchor] of html.matchAll(/href="(\/research\/[^"#]+)#([^"]+)"/g)){
    assert.ok(read('dist'+path+'/index.html').includes('id="'+anchor+'"'),path+'#'+anchor);
  }
  assert.match(html,/Pond Critique §§3–4/);
  assert.match(html,/Pond Critique §5/);
  for(const value of ['12.22×','23.50×','10.33×','1.93×','2.79%','2.77%','782.5×','199 of 241','84 searches','63 distinct','10.5281/zenodo.25509820']) assert.ok(html.includes(value),value);
});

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
  checkReferenceLinks(built,hasDiscussion);
  // The static build can run with discussions disabled. Exercise both versions
  // in every CI job, including every public comment locator in the open one.
  for (const open of [false,true]) {
    const page=await isolatedPage({live:true,preview:false,open});
    checkReferenceLinks(parse(await page.render()),open);
  }
});

function checkReferenceLinks(doc,open){
  const ids=all(doc,'[id]').map(node=>node.attributes.id).filter(id=>id.startsWith('ORIGINS-001-'));
  assert.equal(new Set(ids).size,ids.length,'Repeated candidate anchor');
  const points=all(doc,'.og-point');
  assert.equal(points.length,314);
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
      assert.equal(one(point,'span.oc-alias').attributes.id,f.original);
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

function checkHumanEvidence(doc){
  const panel=one(doc,'#evidence');
  // Removing the scores must also remove the hidden controls, scores in attributes
  // and links to retired assessments. A display:none rule would still leak them.
  for (const selector of ['[data-ai-toggle]','[data-hide-ai]','[data-grade]','.oc-ai','.oc-reason',
    '.oc-grade','.oc-assessor','.oc-plot','.od-judgements','.od-all','.od-review','.od-plot',
    '#step-assessments','#ORIGINS-001-overall']) {
    assert.equal(all(doc,selector).length,0,selector);
  }
  assert.doesNotMatch(text(panel),/\b(?:AI|D1|D2)\b|judgements?|forced choice|models? agree|(?:slightly|moderately|strongly) (?:for|against)|no lean/i);
  const ids=new Set(all(panel,'[id]').map(el=>el.attributes.id));
  for (const a of all(panel,'a')) {
    const href=decode(a.attributes.href);
    if (href.startsWith('#')) assert.ok(ids.has(href.slice(1)),href);
  }
  const sections=all(panel,'.og-step');
  assert.equal(sections.length,6);
  assert.equal(all(panel,'.oc-claim').length,61);
  assert.equal(all(panel,'.og-finding').length,314);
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
    one(matchClaim,'.oc-side[data-kind="for"] #ORIGINS-001-finding-5-'+number+'a');
    one(matchClaim,'.oc-side[data-kind="against"] #ORIGINS-001-finding-5-'+number+'b');
  }
  for (const c of claims) {
    const group=one(panel,'#'+claimId(c.id)), note=claimNotes[c.id];
    const explanations=all(group,'.oc-explain');
    assert.deepEqual(explanations.map(text),note?[plain(note.text)]:[],c.id);
    if (note) assert.deepEqual(all(explanations[0],'a').map(a=>decode(a.attributes.href)),note.refs.map(r=>r.href),c.id);
    for (const kind of ['for','against']) {
      const side=one(group,'.oc-side[data-kind="'+kind+'"]');
      assert.equal(all(side,'.og-finding').length,c[kind].length,c.id+' '+kind);
      if (!c[kind].length) assert.equal(text(side),text(one(side,'h6')),c.id+' '+kind+' must stay blank');
    }
  }
}

test('human evidence includes all sources, scope and open questions without any judgement controls',async()=>{
  for(const open of [true,false]){
    const html=await (await isolatedPage({live:true,preview:false,open})).render();
    const doc=parse(html);
    checkHumanEvidence(doc);
    assert.equal(all(doc,'.og-step-actions [data-discuss-kind="issue"]').length,open?6:0);
    assert.equal(all(doc,'.oc-actions [data-discuss-step]').length,open?61:0);
  }
});
