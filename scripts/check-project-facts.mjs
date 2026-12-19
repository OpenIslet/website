// Run after sync, connector export, bundle and the site build.
// The optional public check compares deployed bytes, including the actual contributor hand-off.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const day = iso => new Date(iso+'T00:00:00Z').toLocaleDateString('en-GB',
  {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const fmt = n => {
  assert.ok(Number.isSafeInteger(n) && n > 0, 'Missing evidence count');
  return n.toLocaleString('en-US');
};
const pct = n => {
  assert.ok(Number.isFinite(n) && n >= 0 && n <= 100, 'Missing model estimate');
  return n.toFixed(2)+'%';
};
const includes = (text, fields, label) => {
  for (const field of fields) assert.ok(field && text.includes(field), label+' missing '+field);
};
export function snapshot(date,c) {
  assert.match(date,/^\d{4}-\d\d-\d\d$/);
  assert.equal(new Date(date).toISOString().slice(0,10),date);
  return 'In the ['+day(date)+' blueprint](https://openislet.org/blueprint#changelog), the library lists **'+
    fmt(c.cegBibliography)+' sources**, the evidence graph covers **'+fmt(c.cegRecords)+
    ' study and report records** and the ranking dataset contains **'+fmt(c.studies)+' study records**. These collections overlap.';
}

// Explicit maintainer action. Change just the dated paragraph. Never silently rewrite a claim or score.
function refreshReadme() {
  const root = resolve(process.env.OPENISLET_REPO || '../OpenIslet');
  const file=join(root,'README.md');
  assert.ok(lstatSync(file).isFile(), 'Expected regular README');
  const manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
  const path='data/protocols/blueprint_spec_registry.json';
  const registry=readFileSync(join(root,path));
  assert.equal(sha(registry),manifest.artifacts[path].sha256,'Regenerate the manifest first');
  const line=snapshot(JSON.parse(registry).versioning.last_updated,{
    cegBibliography:manifest.expanded_ceg.publications,cegRecords:manifest.expanded_ceg.studies,
    studies:manifest.counts.extracted_studies_total});
  const text=readFileSync(file,'utf8');
  const re=/^In the \[\d{1,2} [A-Za-z]+ \d{4} blueprint\]\(https:\/\/openislet\.org\/blueprint#changelog\), the library lists \*\*[\d,]+ sources\*\*, the evidence graph covers \*\*[\d,]+ study and report records\*\* and the ranking dataset contains \*\*[\d,]+ study records\*\*\. These collections overlap\.$/gm;
  assert.equal([...text.matchAll(re)].length,1,'Review the README snapshot manually');
  const updated=text.replace(re,line);
  if (updated!==text) {
    writeFileSync(file,updated);
    console.log('README snapshot updated. Review the remaining prose and regenerate the manifest before sync.');
  } else console.log('README snapshot already current.');
}

export function checkFacts({release,odds,meta,published,overview,readme,catalog,html,text,pack,start}) {
  const v=release.specRevision,c=release.counts;
  const gen=meta.generation;
  assert.match(gen,/^gen-[a-f0-9]{16}$/);
  assert.equal(published.generation,gen,'Stale starter pack source generation');
  assert.deepEqual(published.pendingR2??[],[],'Pending sources are for previews only');
  assert.ok(published.entries.some(x=>x.path==='README.md'),'Missing pinned README');
  const index=catalog.entries.filter(x=>x.path==='README.md');
  assert.equal(index.length,1);
  assert.equal(index[0].shipped_in_r2,true);
  assert.equal(sha(readme),index[0].sha256,'README and MCP disagree');
  for(const key of ['draft_revision','last_updated','latest_iip','latest_decision']) {
    assert.ok(v[key] && v[key]===meta[key] && v[key]===overview.release[key], 'MCP version mismatch '+key);
  }
  for(const key of ['studies','findings','cegRecords','cegStudies','cegBibliography','scoringInGraph']) {
    assert.equal(overview.counts[key],c[key],'Stale MCP '+key);
  }
  const m=overview.odds.open_designs;
  const five=odds.primaryOpenPathwayZeroLifelongIsPct;
  const four=odds.primaryOpenPathwayExOpenGPct;
  const zero=odds.zeroDrugFoundationFourDesignUnchangedIip85Pct;
  assert.equal(m.primary_open_pathway.five_design_including_open_g_pct,five);
  assert.equal(m.primary_open_pathway.four_design_without_open_g_pct,four);
  assert.equal(m.zero_drug_foundation_four_design_pct,zero);
  const common=[v.draft_revision,day(v.last_updated),fmt(c.studies),fmt(c.cegRecords),fmt(c.cegBibliography),
    pct(five),pct(four),'complete withdrawal','Open-G','on hold'];
  includes(readme.slice(0,1600),['https://openislet.org/facts','https://openislet.org/llms.txt',
    snapshot(v.last_updated,c)],'README introduction');
  // Long-form details can be quoted without their surrounding introduction.
  assert.doesNotMatch(readme,/\bcurrent six-design (?:zero-drug )?model\b/i,
    'Label the historical six-design comparison in the README details');
  const intro=readme.split('\n## ')[0];
  const primary=intro.split('\n').find(s=>s.startsWith('The **Primary Open Pathway** model')) ?? '';
  includes(primary,['**'+pct(five)+'**','**'+pct(four)+'**','without Open-G','on hold'],'README primary estimates');
  includes(intro,['**'+pct(zero)+'**','complete withdrawal'],'README');
  for(const [label,value] of [['facts',html],['plain text',text]]) {
    includes(value,[...common,fmt(c.findings),pct(zero),'Neither is a patient success rate'],label);
  }
  includes(pack.slice(0,1600),[...common,gen,'/facts','/llms.txt','Neither predicts'], 'Starter pack introduction');
  includes(pack,['/files/'+gen+'/README.md',pct(zero)],'Starter pack');
  includes(start,['data-pack-sha256="'+sha(pack)+'"','data-line="Read https://openislet.org/openislet-starter-pack.md ('+
    v.draft_revision+')','/llms.txt','/facts'],'Start copy buttons');
  assert.equal(start.split('This guide uses '+v.draft_revision+'.').length-1,2,'Stale contributor route');
}

async function run() {
  assert.ok(process.argv.length===2 || (process.argv.length===3 && ['--live','--refresh-readme'].includes(process.argv[2])));
  if(process.argv[2]==='--refresh-readme') return refreshReadme();
  const read = path=>readFileSync(path,'utf8'), json=path=>JSON.parse(read(path));
  const bundle='connector/bundle/islet-1-draft/';
  const meta=json(bundle+'meta.json');
  function bound(path) {
    const data=read(bundle+path);
    assert.equal(sha(data),meta.files.find(f=>f.path===path)?.sha256,'MCP file drift '+path);
    return JSON.parse(data);
  }
  const release=json('src/data/release.json');
  assert.deepEqual(bound('release.json'),release,'Rebuild connector from current website data');
  const data={release,odds:json('src/data/success-probability.json').portfolioScenarios,meta,
    published:json('src/data/published-sources.json'),overview:bound('blueprint/overview.json'),
    readme:read('connector/export/README.md'),catalog:bound('repo/catalog.json'),
    html:read('dist/facts/index.html'),text:read('dist/llms.txt'),pack:read('dist/openislet-starter-pack.md'),
    start:read('dist/start/index.html')};
  checkFacts(data);
  console.log('Project facts agree across the README, site, pack and connector',meta.draft_revision,meta.generation);
  if(process.argv[2]!=='--live') return;
  const origin='https://openislet.org';
  async function get(url) {
    const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});
    assert.ok(r.ok,url+' returned '+r.status);
    if(url===origin+'/llms.txt')assert.match(r.headers.get('content-type')||'',/^text\/plain\b/i);
    return Buffer.from(await r.arrayBuffer());
  }
  const latest=JSON.parse(await get(origin+'/files/latest/catalog.json'));
  assert.equal(latest.generation,meta.generation,'Published catalog has a different generation');
  for(const [path,key] of [['/facts','html'],['/llms.txt','text'],['/openislet-starter-pack.md','pack'],['/start','start'],
    ['/files/'+meta.generation+'/README.md','readme']]) {
    assert.equal(sha(await get(origin+path)),sha(data[key]),'Public bytes differ at '+path);
  }
  const repo='https://api.github.com/repos/OpenIslet/openislet';
  const {sha:head}=JSON.parse(await get(repo+'/commits/main'));
  assert.match(head,/^[a-f0-9]{40}$/);
  const doc=JSON.parse(await get(repo+'/readme?ref='+head));
  assert.equal(sha(Buffer.from(doc.content,'base64')),sha(data.readme),'Public main README differs');
  console.log('Published site, contributor materials, pinned sources and GitHub main verified',head);
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) await run();
