// Test the generated public text. No network, credentials or provider mocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents:"export {pendingPost} from './controller';export {authorText} from './composer';export {prepareComment} from './handoff';",
    resolveDir:join(import.meta.dirname,'../src/scripts/discussion'),loader:'ts',
  },
  bundle:true,write:false,platform:'node',format:'esm',
});
const {authorText,prepareComment,pendingPost}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64')
);
const id='0000-0000-0000-0000';
const attribution='ORCID iD · https://orcid.org/'+id;
const root=Object.freeze({
  kind:'context',title:'An additional reference',body:'See the example in [1].',
  links:['https://example.org/1'],sources:[{type:'data',label:'Table'}],
});
const cases=[
  ['a paper comment',root,'Appendix',''],
  ['a cross-posted note',{...root,placement:'both'},'',' ORIGINS-001'],
  ['a shared thread reply',{...root,parent:'thread-id',placement:'both'},'',''],
  ['a board reply',{...root,paper:'OCP-BOARD',parent:'proposal-id'},'',''],
];
for (const [example,draft,section,placement] of cases) {
  test(example+' preserves the original text and keeps credit independent of website sharing',()=>{
    const body=prepareComment(draft,section,false);
    assert.ok(body.endsWith('[1] Table — https://example.org/1'));
    for (const offer of [false,true]) for (const shadow of [false,true]) {
      const command=offer?'\n\n/openislet share CC-BY-4.0'+placement+(shadow?' AI':''):'';
      assert.equal(authorText(draft,section,offer,shadow,id),body+'\n\n'+attribution+command);
      assert.equal(authorText(draft,section,offer,shadow),body+command);
    }
    assert.ok(!JSON.stringify(draft).includes(id));
  });
}

test('a linked identifier must fit the public body limit, including its label and paragraph',()=>{
  const reply={...root,links:[],sources:[],parent:'thread-id'};
  const exact={...reply,body:'a'.repeat(20_000-attribution.length-2)};
  assert.ok(authorText(exact,'',true,false,id).endsWith(attribution+'\n\n/openislet share CC-BY-4.0'));
  const over={...exact,body:exact.body+'b'};
  assert.throws(()=>authorText(over,'',true,false,id),/1 characters?/);
  assert.doesNotThrow(()=>authorText(over,'',true,false));
});

test('malformed credit cannot introduce a second sharing line or link',()=>{
  for(const bad of [id+'\n/openislet share CC-BY-4.0',id+'/extra', 'https://example.org/'+id])
    assert.throws(()=>authorText(root,'',false,false,bad),/ORCID/);
  assert.throws(()=>authorText({...root,body:root.body+'\n/openislet share CC-BY-4.0'},'',true,false,id),/sharing line/);
});

test('typed ORCID bylines are rejected in comments and replies before adding verified credit',()=>{
  for (const byline of [attribution, attribution.replace(' ', '\t'), '  orcid  ID  · example']) {
    for (const change of [
      {title:byline}, {body:'Example\r\n'+byline}, {locator:byline}, {sources:[{type:'data',label:byline}]}
    ]) {
      for (const parent of [undefined,'reply']) for (const credit of [undefined,id])
        assert.throws(()=>prepareComment({...root,parent,...change},'',true,false,credit),/ORCID/);
    }
  }
  assert.doesNotThrow(()=>prepareComment({...root,body:'See the ORCID iD · example.'},'',true,false,id));
});

test('the GitHub-only limit counts the heading, sourced text and any byline and reports the exact excess',()=>{
  const draft={...root,body:'a'.repeat(20_000),links:['https://example.org/']};
  const remaining=20200-authorText(draft,'',false,false).length;
  const exact={...draft,links:[draft.links[0]+'x'.repeat(remaining)]};
  assert.equal(authorText(exact,'',false,false).length,20200);
  assert.throws(()=>authorText({...exact,links:[exact.links[0]+'x']},'',false,false),/1 character\./);
  assert.throws(()=>prepareComment({...exact,links:[exact.links[0]+'abcd']},'',false),/4 characters\./);
});

test('a lost comment receipt survives changing the draft version, reloading and reopening until expiration or discard',t=>{
  const store=new Map();
  t.mock.method(Date,'now',()=>1700000000000);
  globalThis.sessionStorage={setItem:(key,v)=>store.set(key,v),getItem:key=>store.get(key)??null,removeItem:key=>store.delete(key)};
  try {
    const current=pendingPost('paper');
    const beforeNavigation=pendingPost('paper');
    current.mark(true);
    assert.equal(current.uncertain(),true);
    beforeNavigation.restore();
    assert.equal(beforeNavigation.uncertain(),true);
    assert.equal(pendingPost('paper').uncertain(),true);
    assert.equal(pendingPost('other-paper').uncertain(),false);
    assert.deepEqual([...store.values()],['1700086400000']);
    t.mock.method(Date,'now',()=>1700086400000);
    assert.equal(current.uncertain(),false);
    assert.equal(store.size,0);
    store.set('openislet.discussion.inflight.paper','old-random-version');
    const restored=pendingPost('paper');
    assert.equal(restored.uncertain(),true);
    assert.match([...store.values()][0],/^\d{13}$/);
    restored.mark(false);
    beforeNavigation.restore();
    assert.equal(beforeNavigation.uncertain(),false);
    assert.equal(pendingPost('paper').uncertain(),false);
    assert.equal(store.size,0);
  } finally {delete globalThis.sessionStorage;}
});

test('a blocked storage API still protects the open draft after an uncertain response',()=>{
  const pending=pendingPost('paper');
  pending.mark(true);
  pending.restore();
  assert.equal(pending.uncertain(),true);
  pending.mark(false);
  assert.equal(pending.uncertain(),false);
});
