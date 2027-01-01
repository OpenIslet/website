import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'ultrahtml';
import { querySelectorAll } from 'ultrahtml/selector';
import { theory } from '../src/data/origins-papers/theory.ts';
import { links, findings } from '../src/data/origins-papers/theory-guide.ts';

const path = (url) => new URL('../dist'+url, import.meta.url);
const built = {skip:!process.env.CI_REQUIRE_DIST && !existsSync(path('/index.html'))};
const read = (url) => readFileSync(path(url),'utf8');
const doc = (url) => parse(read(url+'/index.html'));
const matches = (view, s) => querySelectorAll(view,s);
const one = (view,s) => {
  const nodes=matches(view,s);
  assert.equal(nodes.length,1,s);
  return nodes[0].attributes;
};
test('ORIGINS-000 has its own title, identifier, version and discoverable address',built,()=>{
  const entry=doc(theory.home);
  assert.equal(one(entry,'meta[name="citation_doi"]').content,'10.5281/zenodo.25862079');
  assert.equal(one(entry,'meta[name="citation_title"]').content,theory.title);
  assert.equal(one(entry,'meta[name="citation_author"]').content,theory.author);
  assert.equal(one(entry,'meta[name="citation_pdf_url"]').content,'https://openislet.org'+theory.pdf);
  assert.equal(one(entry,'link[rel="canonical"]').href,'https://openislet.org'+theory.home);
  assert.ok(read('/sitemap.xml').includes(theory.home+'</loc><lastmod>'+theory.date));
  assert.ok(read('/llms.txt').includes(theory.home));
  one(doc('/research'),'main a[href="'+theory.home+'"]');
  const shown=existsSync(path('/t1d-origins/index.html'));
  assert.equal(theory.mirror, '/t1d-origins/origins-000');
  assert.equal(theory.guide, theory.mirror+'/guide');
  assert.equal(existsSync(path(theory.mirror+'/index.html')),shown);
  assert.equal(read('/sitemap.xml').includes(theory.mirror+'</loc>'),false);
  assert.equal(existsSync(path(theory.guide+'/index.html')),shown);
  assert.equal(read('/sitemap.xml').includes(theory.guide+'</loc>'),shown);
  if (shown) {
    const origin=doc('/t1d-origins');
    assert.equal(one(origin,'#theory-title a').href,theory.mirror);
    one(origin,'.theory-links a[href="'+theory.mirror+'"]');
    one(origin,'.theory-links a[href="'+theory.guide+'"]');
    const mirror=doc(theory.mirror);
    assert.equal(one(mirror,'link[rel="canonical"]').href,'https://openislet.org'+theory.home);
    assert.equal(one(mirror,'a.nav__link[href="/t1d-origins"]')['aria-current'],'location');
    assert.equal(one(mirror,'meta[name="citation_doi"]').content,theory.doi);
    for(const view of [mirror, entry]) {
      one(view,'.reading-modes a[href="'+theory.guide+'"]');
      one(view,'article #abstract');
      one(view,'article #references');
    }
    const article=url=>read(url+'/index.html').match(/<article class="text"[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert.ok(article(theory.home)?.includes('ref-150'));
    assert.equal(article(theory.mirror),article(theory.home));
    const guide=doc(theory.guide);
    assert.equal(one(guide,'a.nav__link[href="/t1d-origins"]')['aria-current'],'location');
    assert.equal(one(guide,'link[rel="canonical"]').href,'https://openislet.org'+theory.guide);
    assert.equal(one(guide,'nav[aria-label="T1D Origins"] a').href,'/t1d-origins');
    assert.equal(one(guide,'.actions .btn').href,theory.home);
    one(guide,'.actions a[href="'+theory.pdf+'"]');
    one(guide,'.actions a[href="'+theory.zip+'"]');
    one(guide,'.anatomy image[href="/problem/human-islet.webp"]');
    one(guide,'.map image[href="'+theory.figure+'"]');
    one(guide,'#prediction');
    one(guide,'#cite');
    for (const selector of ['meta[name="citation_doi"]','.oi-paper','#abstract']) {
      assert.equal(matches(guide,selector).length,0,selector);
    }
  }
  one(doc('/research'),'#origins-paper a[href="/research/origins-001"]');
  one(doc('/research'),'#theory-paper a[href="/research/origins-000"]');
});
test('all ORIGINS-000 entry points use one feedback destination, separate from ORIGINS-001',built,()=>{
  assert.equal(theory.feedback,theory.home+'#feedback');
  const target='a[href="'+theory.feedback+'"]';
  one(doc('/research'),'main '+target);
  one(doc(theory.home),'.downloads '+target);
  one(doc(theory.home),'#feedback a[href="mailto:hello@openislet.org?subject=ORIGINS-000%20v0.6"]');
  if (existsSync(path('/t1d-origins/index.html'))) {
    one(doc('/t1d-origins'),'.theory-links '+target);
    one(doc(theory.mirror),'.downloads '+target);
    one(doc(theory.guide),'.actions '+target);
    for (const url of [theory.home,theory.mirror,theory.guide]) {
      for (const sel of ['#reader-discussion','[data-paper]','[data-surface]','a[href$="#reader-discussion"]']) {
        assert.equal(matches(doc(url),sel).length,0,url+' '+sel);
      }
    }
  }
});
for (const url of [theory.home, theory.mirror, theory.guide]) {
  test(url+' exposes eight questions and eleven findings with stable IDs',built,()=>{
    if (url!==theory.home && !existsSync(path('/t1d-origins/index.html'))) return;
    const page=doc(url);
    assert.equal(links.length,8);
    assert.equal(findings.length,11);
    for (let i=1;i<=8;i++) {
      one(page,'details#M0'+i+' summary');
      one(page,'rect[data-frame="M0'+i+'"]');
      const step=links[i-1];
      one(page,'.step-links a[href="#'+step.id+'"]');
      one(page,'.map a[href="#'+step.id+'"]');
      one(page,'a[href="#'+step.id+'"] rect[data-frame="'+step.id+'"]');
      one(page,'#'+step.id+' a[href="#finding-'+step.finding+'"]');
      one(page,'#finding-'+step.finding+' a[href="#'+step.id+'"]');
      one(page,'#'+step.id+' a[href="'+theory.pdf+'#page='+step.page+'"]');
    }
    one(page,'button[data-prev]');
    one(page,'button[data-next]');
    for (let i=1;i<=11;i++) one(page,'details#finding-'+i+' summary');
    one(page,'#finding-2 a[href="/research/origins-001"]');
    for(const a of matches(page,'main a[href^="#"]')){
      const href=a.attributes.href;
      one(page,'[id="'+href.slice(1)+'"]');
    }
  });
}
test('ORIGINS-000 v0.6 article, diagram and supplement retain their accepted bytes',built,()=>{
  const page=doc(theory.home);
  for(const [url,hash] of [
    [theory.pdf,'80772be2ea7decdcc18fb690a2ea32c74eb1c9f645980e11e77c70c4a65faeb2'],
    [theory.zip,'e77de8e1a9153a3e78e9035c55042cd23f2049390aebfefcc4bf68c94b7f8945'],
    [theory.figure,'3ab96a869ee9420f2ac45b1893cf12555bb5b382efa102af55005176f4f83e73'],
  ]) {
    assert.ok(matches(page,'main a[href="'+url+'"]').length>0);
    assert.equal(createHash('sha256').update(readFileSync(path(url))).digest('hex'),hash);
  }
});

test('The living theory uses the journal reader and keeps the complete published article',built,()=>{
  const page=doc(theory.home);
  const article=JSON.parse(readFileSync(new URL('../src/data/origins-papers/v0.6/article.json',import.meta.url),'utf8'));
  for(const selector of ['.oi-paper .kicker','h1 span','.oi-paper .byline',
    '.downloads a[download][href="'+theory.pdf+'"]','aside nav',
    '.compact nav','article #abstract','#prediction','#findings','#diagram','#steps','#cite']){
    one(page,selector);
  }
  const contents=nav=>matches(page,nav+' a').map(el=>el.attributes.href);
  assert.deepEqual(contents('aside'),contents('.compact'));
  for(const {id} of article.chapters){
    one(page,'article section#'+id);
    assert.ok(contents('aside').includes('#'+id));
  }
  assert.equal(matches(page,'#abstract > p').length,4);
  assert.equal(matches(page,'#findings .result').length,11);
  assert.equal(matches(page,'article.text figure').length,13);
  for(const img of matches(page,'figure img')){
    const {src,alt}=img.attributes;
    assert.ok(alt && src.startsWith(theory.home+'/'+theory.version+'/') && existsSync(path(src)),src);
  }
  const refs=matches(page,'.refs a');
  assert.equal(refs.length,150);
  const cited=new Set(matches(page,'.cite a').map(el=>el.attributes.href));
  for(let n=1;n<=150;n++){
    assert.ok(cited.has('#ref-'+n));
    assert.match(refs[n-1].attributes.href,/^https:\/\//);
  }
  assert.deepEqual(matches(page,'#supplement tbody').map(body=>matches(body,'tr').length),[11,31,7,8,8]);
});
