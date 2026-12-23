import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { build } from 'esbuild';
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
      builder.onResolve({filter:/\.astro$|\.css$|\/data\/research$/},({path})=>({path, namespace:'fixture'}));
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
