import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyseRound, describeMark, selectRound, validateManifest, validateRun
} from '../src/data/origins-repro.ts';

import {optionalRound,optionalImpact,optionalImpactSha256} from '../src/data/origins-optional-active.ts';
import {activeRound,activeImpact,activeImpactSha256} from '../src/data/origins-repro-active.ts';
import {recordJson,recordSha256} from '../src/data/origins-repro-evidence.ts';
import {mappedSyntheticRound,syntheticRound,syntheticRelease} from './fixtures/origins-repro.mjs';

const reject = (change,expected) => {
  const round=syntheticRound();
  change(round,round.manifest,round.runs[0]);
  assert.throws(()=>analyseRound(round),expected);
};

test('seventy independent observations remain attributable in deterministic order',()=>{
  const round=syntheticRound();
  validateManifest(round.manifest);
  for(const run of round.runs)validateRun(round.manifest,run);
  const result=analyseRound(round);
  assert.equal(result.questions.length,7);
  const runs=result.questions.flatMap(q=>q.models.flatMap(m=>m.runs));
  assert.equal(runs.length,70);
  assert.deepEqual(runs,round.runs);
  assert.equal(new Set(runs.map(r=>r.runId)).size,70);
  round.runs.reverse();
  assert.deepEqual(analyseRound(round),result);
  // Neither party may alter the other's records after aggregation.
  round.runs[0].mark=3;
  assert.equal(runs.at(-1).mark,-2);
  result.manifest.models[0].effort='other';
  assert.equal(round.manifest.models[0].effort,'high');
});

test('the directional scale has six named positions and no central grade',()=>{
  assert.deepEqual([3,2,1,-1,-2,-3].map(describeMark),[
    'Strongly for','Moderately for','Slightly for','Slightly against','Moderately against','Strongly against'
  ]);
  for(const bad of [0,NaN,1.5,4,-4,'1',null])assert.throws(()=>describeMark(bad),/directional grade/);
});

test('repeat direction and exact stability are independent from agreement across models',()=>{
  const [first,second,third]=analyseRound(syntheticRound()).questions;
  assert.deepEqual([first.agreement,first.middle,first.forCount,first.againstCount],['exact',[1],2,0]);
  assert.deepEqual([second.agreement,second.middle,second.range],['opposed',[1,-1],[-2,1]]);
  assert.deepEqual([second.forCount,second.againstCount,second.forcedCount],[1,1,2]);
  const [a,b]=second.models;
  assert.deepEqual([a.median,a.directionCount,a.exactCount,a.range,a.forcedCount],[1,3,3,[-1,1],1]);
  assert.deepEqual([b.median,b.directionCount,b.exactCount,b.range,b.forcedCount],[-1,5,3,[-2,-1],1]);
  assert.deepEqual([third.agreement,third.middle,third.range],['direction',[2,1],[1,3]]);
  assert.equal(third.models[1].directionCount,5);
  assert.equal(third.models[1].exactCount,3);
});

test('one vote per model, even when the raw run median and pooled mark differ',()=>{
  const round=syntheticRound();
  const model={...round.manifest.models[1],modelKey:'model-C',reviewer:'Test C',modelId:'synthetic-C'};
  round.manifest.models.push(model);
  const added=round.runs.filter(r=>r.modelKey==='model-A').map(run=>({
    ...run,runId:'test-c.'+run.runId,modelKey:model.modelKey,modelId:model.modelId,
    settingsSha256:model.settingsSha256,mark:run.repeat<=3?1:-1,forcedChoice:false
  }));
  round.runs.push(...added);
  const second=analyseRound(round).questions[1];
  assert.equal(second.models.flatMap(m=>m.runs).filter(r=>r.mark<0).length,9);
  assert.equal(second.agreement,'opposed');
  assert.deepEqual([second.forCount,second.againstCount,second.middle],[2,1,[1]]);
});

test('overall is separately judged and does not follow a step vote change',()=>{
  const round=syntheticRound();
  const result=analyseRound(round);
  assert.deepEqual(result.questions.at(-1).middle,[-2]);
  for(const run of round.runs) if(run.questionId!=='overall'){ run.mark=3; run.forcedChoice=false; }
  const changed=analyseRound(round);
  assert.deepEqual(changed.questions.at(-1),result.questions.at(-1));
  assert.ok(changed.questions.slice(0,-1).every(q=>q.middle[0]===3));
});

test('a different candidate can have fewer steps or one model without claiming consensus',()=>{
  const round=syntheticRound();
  round.manifest.models.pop();
  const [q]=round.manifest.questions;
  round.manifest.questions=[q,{...q,id:'overall',text:'Synthetic overall item'}];
  round.runs=round.runs.filter(r=>r.modelKey==='model-A' && ['step-1','overall'].includes(r.questionId));
  const result=analyseRound(round);
  assert.equal(result.questions.length,2);
  assert.equal(result.questions[0].agreement,'single');
  round.manifest.candidateId='ORIGINS-001';
  assert.throws(()=>validateManifest(round.manifest),/six steps/);
});

test('missing, excess, duplicated, legacy and mixed rounds fail closed',()=>{
  for(const bad of [null,{},[],undefined,'',0])assert.throws(()=>analyseRound(bad));
  reject((r)=>r.runs.pop(),/incomplete/);
  reject((r)=>r.runs.push(r.runs[1]),/oversized/);
  reject((r)=>r.runs[1]={...r.runs[0]},/duplicate blind run/);
  reject((r)=>r.runs[1].repeat=1,/duplicate repeat/);
  reject((r)=>r.runs[3].runId=r.runs.at(-1).runId.toUpperCase(),/duplicate blind/);
  reject((r,m)=>m.version='D2',/five repeats/);
  reject((r,m)=>m.models=[],/roster/);
  reject((r,m)=>m.questions.reverse(),/question order/);
  reject((r,m)=>m.questions.pop(),/question order/);
  reject((r,m)=>m.questions[0].text='',/question text/);
  reject((r,m)=>m.repeats=3,/five repeats/);
  reject((r,m)=>m.roundId='',/roundId/);
  reject((r,m)=>m.roundId='x'.repeat(81),/roundId too long/);
  reject((r,m,b)=>b.questionId='step-7',/unknown question/);
  reject((r,m,b)=>b.questionId='overall',/duplicate repeat/);
  reject((r,m,b)=>b.centre=null,/fields/);
  reject((r,m,b)=>b.step=1,/fields/);
  for(const field of ['roundId','candidateId','modelKey','modelId','effort','settingsSha256',
    'evidenceSha256','promptSha256','rubricSha256','questionsSha256']){
    reject((r,m,b)=>b[field]='9'.repeat(64),/mismatch|missing from roster/);
    reject((r,m,b)=>delete b[field],/fields/);
  }
  for(const field of ['evidenceSha256','promptSha256','rubricSha256','questionsSha256'])
    reject((r,m)=>m[field]='broken',/invalid/);
  for(const bad of [0,6,1.5,'1',true,null]) reject((r,m,b)=>b.repeat=bad,/repeat index/);
});

test('review identity, settings, isolation and date checks fail on unsigned or ambiguous metadata',()=>{
  for(const bad of ['',' ','unknown','unverified in runtime','unknown (host assumed)','unset','N/A','inherit',null]){
    for(const k of ['modelId','reviewer','effort'])reject((r,m)=>m.models[0][k]=bad,/invalid|verified/);
  }
  reject((r,m)=>m.models[1].modelId='SYNTHETIC-A',/duplicate model identity/);
  reject((r,m)=>m.models[1].modelKey=m.models[0].modelKey,/duplicate model key/);
  reject((r,m)=>m.models[0].identityVerified=false,/not been verified/);
  reject((r,m)=>m.models[0].settingsSha256='',/settingsSha256/);
  reject((r,m,b)=>b.blind=false,/blind/);
  reject((r,m,b)=>b.reviewedAt='2025-12-31T23:59:59.999Z',/predates/);
  for (const bad of ['2026-01-01','2026-02-30T00:00:00Z','2026-01-01T24:00:00Z','abcd']){
    reject((r,m)=>m.frozenAt=bad,/frozenAt/);
    reject((r,m,b)=>b.reviewedAt=bad,/reviewedAt/);
  }
});

test('every run chooses one side, and a forced ballot must be slight',()=>{
  for(const mark of [-3,-2,-1,1,2,3]){
    const round=syntheticRound(),b=round.runs[0];
    b.mark=mark;
    b.forcedChoice=false;
    validateRun(round.manifest,b);
    b.forcedChoice=true;
    if(Math.abs(mark)===1)validateRun(round.manifest,b);
    else assert.throws(()=>validateRun(round.manifest,b),/forced choice/);
  }
  for(const bad of [0,-0,1.1,-1.5,4,-4,'-1',true,null,undefined,NaN])
    reject((r,m,b)=>b.mark=bad,/directional grade/);
  for(const bad of ['false',0,null])reject((r,m,b)=>b.forcedChoice=bad,/forced choice/);
  for(const field of ['summary','weight','uncertainty','support','challenge']){
    reject((r,m,b)=>b[field]=' ',/invalid/);
    reject((r,m,b)=>b[field]='x'.repeat(321),/invalid/);
  }
});

test('citations must come from the assigned packet membership, even when IDs cross steps',()=>{
  for(const key of ['forRefs','againstRefs']){
    for(const bad of [[],null,['E1.1a','E1.1a'],['E2.1a'],['E1.99a'],['unknown']])
      reject((r,m,b)=>b[key]=bad,/references|Refs/);
  }
  reject((r,m)=>m.questions[1].evidenceRefs[1]='E1.1a',/duplicate finding/);
  reject((r,m)=>m.questions.at(-1).evidenceRefs.pop(),/cover all/);
  reject((r,m)=>m.questions.at(-1).evidenceRefs.push('E9.1a'),/cover all/);
  const round=syntheticRound();
  for(const q of round.manifest.questions)q.evidenceRefs=q.evidenceRefs.map(id=>id==='E1.1a'?'E4.15a':id);
  for(const b of round.runs) b.forRefs=b.forRefs.map(id=>id==='E1.1a'?'E4.15a':id);
  assert.doesNotThrow(()=>analyseRound(round));
});

// This synthetic source models the shape and ordering of the website, including
// empty evidence columns and a note whose stable ID was assigned to another step.
function sampleEvidence(){
  const refs=()=>[{label:'Test reference',href:'/research/one'},{label:'Second',href:'/research/two'}];
  const finding=(ref,position)=>({ref,position,text:'Test précis',full:'Full wording',sources:refs()});
  const dossier=Array.from({length:6},(_,index)=>({
    step:index+1,name:'Test section',question:'Test question?',reuse:'Same sample',
    methods:[{title:'Method title',text:'Text',items:['Item 1','Item 2']}]
  }));
  const claims=dossier.flatMap(({step:i})=>[
    {id:String(i),claim:'Synthetic step '+i,related:[i+'.1'],for:[],against:[],notes:[]},
    {id:i+'.1',claim:'Synthetic subclaim '+i,related:[],
      for:[finding(i+'.1a','For'),finding(i+'.2a','For')],against:[finding(i+'.1b','Against')],
      notes:[finding(i+'.2b','Limit')]}
  ]);
  claims[0].notes.push(finding('4.14b','Context'));
  return {dossier,publications:refs(),claims,claimNotes:{'1.1':{text:'Reuse limitation',refs:refs()}}};
}

test('only an approved canonical result with independently supplied byte digests is active',()=>{
  for (const [round, impact, impactHash, roundPin, impactPin] of [
    [activeRound,activeImpact,activeImpactSha256,'97f28ac827764f11911f3954a76a06795a292eab911d34112612534b77281f24','2ff212abd49d0f7145c19b0cee1ebd6a1f200eade8bd783b419541efa28f7a66'],
    [optionalRound,optionalImpact,optionalImpactSha256,'222bedb62d7688b223a1cc10f8664be78f2ead90de35215754ca56ff6a2db555','184ad96cfce641e2a52154d47e2423f6241458fbb6770151201e03b2986bd05f']
  ]) {
    assert.equal(round?.roundSha256,roundPin);
    assert.equal(round.manifest.evidenceSha256,'3438e5f38cf27cd370dff2463c81500b95e0db9a291ce05dac39511b7c6d5b9c');
    assert.equal(impact?.roundSha256,roundPin);
    assert.equal(impactHash,impactPin);
    assert.equal(impact.steps.length,6);
    assert.equal(round.questions.length,7);
  }
  const source=sampleEvidence(),release=syntheticRelease(source);
  const select=record=>selectRound(source,record);
  const result=select(release);
  assert.ok(result);
  const round=JSON.parse(release.roundJson);
  assert.deepEqual(result,{...analyseRound(round),evidenceVersion:release.evidenceVersion,roundSha256:release.roundSha256});
  for(const patch of [
    {release_authorized:false},{release_authorized:1},{release_authorized:'true'},
    {evidenceVersion:'stale'},{evidenceSha256:'e'.repeat(64)},{roundSha256:'f'.repeat(64)},
    {roundJson:null},{roundJson:release.roundJson+'\n'}
  ])assert.equal(select({...release,...patch}),null);
  for(const bad of [null,undefined,{}, {round}, {round,release_authorized:true}])assert.equal(select(bad),null);
  for(const key of Object.keys(release)){
    const incomplete={...release};
    delete incomplete[key];
    assert.equal(select(incomplete),null);
  }
  // Even a new pin on a non-canonical document cannot hide a duplicate JSON key.
  for(const roundJson of [
    'invalid JSON',release.roundJson+'\n',release.roundJson.replace('"mark": 1','"mark": -2, "mark": 1')
  ]){
    assert.notEqual(roundJson,release.roundJson);
    assert.equal(select({...release,roundJson,roundSha256:recordSha256(roundJson)}),null);
  }
});

test('a valid alternative ballot or missing model cannot reuse an approved result pin',()=>{
  const source=sampleEvidence(),release=syntheticRelease(source);
  for(const change of [
    r=>r.runs[0].mark=-1,
    r=>r.runs[0].summary='Alternative wording',
    r=>r.runs[0].forcedChoice=false,
    r=>r.runs.reverse(),
    r=>{r.manifest.models.pop();r.runs=r.runs.filter(b=>b.modelKey==='model-A');}
  ]){
    const changed=JSON.parse(release.roundJson);
    change(changed);
    assert.doesNotThrow(()=>analyseRound(changed));
    const roundJson=recordJson(changed);
    assert.notEqual(roundJson,release.roundJson);
    assert.equal(selectRound(source,{...release,roundJson}),null);
    // A sole model is useful for diagnostics but cannot pass release checks,
    // even after recalculating the digest of the smaller file.
    if(changed.manifest.models.length<2){
      assert.equal(selectRound(source,{...release,roundJson,roundSha256:recordSha256(roundJson)}),null);
    }
  }
});

test('same-ID edits to wording, scope, sides, order, sources or methods deactivate the entire review',()=>{
  const source=sampleEvidence(),release=syntheticRelease(source);
  for(const change of [
    s=>s.claims[1].for[0].text='Revised finding',
    s=>s.claims[1].against[0].full='Revised full text',
    s=>s.claims[1].for[0].sources[1].href='/research/changed',
    s=>s.claims[1].for[0].sources[1].label='Revised label',
    s=>s.claims[1].for[0].sources.reverse(),
    s=>s.claims[1].for.reverse(),
    s=>s.claims[1].against.unshift(s.claims[1].for.pop()),
    s=>s.claims[1].notes[0].position='Untested',
    s=>s.claims[1].notes[0].text='New note',
    s=>s.claims[0].related.push('2.1'),
    s=>s.claims[0].claim='Revised proposition',
    s=>s.claims[1].claim='Revised subclaim',
    s=>s.claims.unshift(s.claims.splice(1,1)[0]),
    s=>s.claims.push(s.claims.shift()),
    s=>s.claims[2].for.push(s.claims[1].for.pop()),
    s=>s.dossier[0].question='Revised question?',
    s=>s.dossier[0].name='Revised name',
    s=>s.dossier[0].reuse='Revised reuse note',
    s=>s.dossier[0].methods[0].text='Revised method text',
    s=>s.dossier[0].methods[0].title='Revised method title',
    s=>s.dossier[0].methods[0].items.reverse(),
    s=>s.dossier.reverse(),
    s=>s.publications.reverse(),
    s=>s.publications[0].href='/research/changed',
    s=>s.claimNotes['1.1'].text='New scope note',
    s=>s.claimNotes['1.1'].refs[0].href='/research/changed',
    s=>delete s.claimNotes['1.1']
  ]){
    const changed=structuredClone(source);
    change(changed);
    assert.equal(selectRound(changed,release),null,String(change));
  }
  // Interface-only details are outside the evidence packet.
  source.claims[1].for[0].badge='New design';
  assert.ok(selectRound(source,release));
});

test('web and MCP require exactly the ordered questions and findings from the current packet',()=>{
  const source=sampleEvidence();
  assert.equal(selectRound(source,syntheticRelease(source,syntheticRound())),null);
  for(const change of [
    questions=>questions[0].text='Revised step',
    questions=>questions.at(-1).text='Revised overall question',
    questions=>questions[0].evidenceRefs.reverse(),
    questions=>questions.at(-1).evidenceRefs.reverse(),

  ]){
    const round=mappedSyntheticRound(source.claims);
    change(round.manifest.questions);
    const release=syntheticRelease(source,round);
    assert.doesNotThrow(()=>analyseRound(JSON.parse(release.roundJson)));
    assert.equal(selectRound(source,release),null);
  }
  const release=syntheticRelease(source);
  const altered=JSON.parse(release.roundJson);
  for(const row of [altered.manifest,...altered.runs])row.questionsSha256='f'.repeat(64);
  const roundJson=recordJson(altered);
  assert.equal(selectRound(source,{...release,roundJson,roundSha256:recordSha256(roundJson)}),null);
});

test('display verified reviewer names without guessing a model or effort from a nickname',async()=>{
  const {reviewerLabel}=await import('../src/data/origins-reviewer-label.ts');
  const a={reviewer:'Astra',modelId:'gpt-6.3-astra',effort:'ultra',identityVerified:true};
  const n={reviewer:'Gemini 4 Neon',modelId:'example-host-checkpoint',effort:'extra high',identityVerified:true};
  assert.equal(reviewerLabel(a),'Astra · gpt-6.3-astra · ultra effort');
  assert.equal(reviewerLabel(n),'Gemini 4 Neon - extra high effort');
  assert.equal(reviewerLabel({...n,effort:'xhigh'}),reviewerLabel(n));
  assert.doesNotMatch(reviewerLabel({...n,effort:'1.00'}),/extra high/);
  assert.doesNotMatch(reviewerLabel({...n,reviewer:'Neon'}),/Gemini/);
  assert.doesNotMatch(reviewerLabel({...a,effort:'high'}),/ultra/);
  assert.throws(()=>reviewerLabel({...a,identityVerified:false}),/Unverified/);
});

test('reject a missing, misplaced or stale endpoint boundary before analysing a round',()=>{
  const source=sampleEvidence();
  for(const change of [
    questions=>delete questions.at(-1).scopeNote,
    questions=>questions.at(-1).scopeNote='Wrong endpoint',
    questions=>questions[0].scopeNote='Injected text',
    questions=>{questions[0].evidenceRefs.push('E1.99a');questions.at(-1).evidenceRefs.push('E1.99a');}
  ]){
    const round=mappedSyntheticRound(source.claims);
    change(round.manifest.questions);
    const release=syntheticRelease(source,round);
    assert.throws(()=>analyseRound(JSON.parse(release.roundJson)),/scope|fields/);
    assert.equal(selectRound(source,release),null);
  }
});
