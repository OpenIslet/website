import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { scoringInGraph } from '../scripts/build-ceg-library.mjs';
import { AUDIT_ROUTES } from '../scripts/audit/routes.mjs';

const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const release = JSON.parse(read('src/data/release.json'));
const odds = JSON.parse(read('src/data/success-probability.json')).portfolioScenarios;
const compiled = { skip: !existsSync(file('dist/index.html')) && 'Run again after build' };

test('Project facts are linked from the public reading paths and in the layout sweep', () => {
  assert.ok(AUDIT_ROUTES.includes('/facts'));
  for (const source of ['pages/index.astro','pages/about.astro','pages/blueprint.astro',
      'components/Footer.astro','pages/openislet-starter-pack.md.ts','pages/sitemap.xml.ts']) {
    assert.ok(read('src/' + source).includes('/facts'), source);
  }
  assert.ok(read('src/pages/llms.txt.ts').includes('../data/projectFacts'));
  assert.ok(read('src/pages/facts.astro').includes('../data/projectFacts'));
});

test('Built facts and the short text give the same dated counts, estimates and limitations', compiled, () => {
  const html = read('dist/facts/index.html');
  const text = read('dist/llms.txt');
  const c = release.counts;
  const dateLabel = new Date(release.specRevision.last_updated + 'T00:00:00Z')
    .toLocaleDateString('en-GB', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  assert.ok(text.length < 5000);
  for (const s of [text, html]) {
    for (const value of [release.specRevision.draft_revision, dateLabel,
      ...[c.cegBibliography,c.cegRecords,c.cegStudies,c.cegDescriptiveReports,c.studies,c.findings,c.scoringInGraph,c.studies-c.scoringInGraph]
        .map(n=>n.toLocaleString('en-US')),
      ...[odds.primaryOpenPathwayZeroLifelongIsPct,odds.primaryOpenPathwayExOpenGPct,
        odds.zeroDrugFoundationFourDesignUnchangedIip85Pct,odds.open80Class0SixArmCentralModularPct,
        release.variance.assumptions,release.variance.findings,release.variance.overlap].map(n=>n.toFixed(2)+'%'),
      'collections overlap','on hold pending lab checks','Neither is a patient success rate',
      'complete withdrawal','no systemic anti-rejection drugs']) assert.ok(s.includes(value), value);
    assert.doesNotMatch(s,/NaN%|undefined%|\/Users\/|\/private\/tmp\//);
  }
  assert.ok(html.includes('href="/llms.txt"'));
  assert.match(read('dist/sitemap.xml'), /\/facts<\/loc>/);
  assert.ok(read('dist/openislet-starter-pack.md').slice(0,500).includes('https://openislet.org/facts'));
});

test('Every internal evidence link and fragment in the short version resolves in the static build', compiled, () => {
  const text = read('dist/llms.txt');
  const links = [...text.matchAll(/\]\((https:\/\/openislet\.org\/[^)]+)\)/g)];
  assert.ok(links.length >= 10);
  for (const [,link] of links) {
    const { pathname,hash }=new URL(link);
    const base = 'dist' + pathname;
    const target = [base+'/index.html',base+'.html',base].find(f=>existsSync(file(f)));
    assert.ok(target, link);
    if (hash) assert.ok(read(target).includes('id="'+hash.slice(1)+'"'), link);
  }
});

test('The library join counts PubMed records once and refuses missing or ambiguous matches', () => {
  const paths = {'data/extracted/123.json':{},'data/extracted/456.json':{},'data/dossiers/789.json':{}};
  const a = {pmid:'123',graph_key:'s1'}, b = {pmid:'456',graph_key:''};
  assert.equal(scoringInGraph(paths,2,[a,b,{pmid:'789',graph_key:'s2'}]),1);
  assert.throws(()=>scoringInGraph(paths,2,[a]),/missing scoring/);
  assert.throws(()=>scoringInGraph(paths,2,[a,a,b]),/ambiguous scoring/);
  assert.throws(()=>scoringInGraph(paths,3,[a,b]),/inventory changed/);
});

test('Historical counts and design labels stay scoped on the pages people find via search', compiled, () => {
  const checks = read('dist/checks/index.html');
  const total = JSON.parse(read('src/data/checks_v1_public_snapshot.json')).study_denominators.ceg_studies;
  assert.ok(checks.includes('the evidence graph held '+total.toLocaleString('en-US')+' records'));
  assert.ok(read('dist/index.html').includes(release.counts.studies.toLocaleString('en-US')+' study records'));
  for (const page of ['blueprint', 'blueprint/reference']) {
    const body = read('dist/'+page+'/index.html');
    assert.ok(body.includes('Open-C is now Reference Design C'),page);
    assert.ok(body.includes('in the original registry'),page);
  }
  const spec = read('src/content/blueprint-spec.md');
  assert.ok(spec.includes('outside the current primary pathway'));
  assert.ok(spec.includes('Earlier six-design zero-drug Open comparison'));
});
