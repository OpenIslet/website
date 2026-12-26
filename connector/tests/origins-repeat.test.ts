// Exercise the actual Worker transport offline. All reviewers,
// judgements and release records below are synthetic and live only in tests.
import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type World, callTool, installWorld, makeWorld, restore } from './queue-fakes';
import { claims } from '../../src/data/origins-claims';
import { dossier, publications } from '../../src/data/origins-dossier';
import { claimNotes } from '../../src/data/origins-summaries';
import { selectRound, type ReviewRound, type RoundRelease, type ActivatedRound } from '../../src/data/origins-repro';
import { recordJson, recordSha256 } from '../../src/data/origins-repro-evidence';
import type { ImpactDisplay } from '../../src/data/origins-impact';
import type { ReviewDisplayRelease } from '../../src/data/origins-repro-active';
// @ts-expect-error JavaScript fixture shared with the website tests.
import { syntheticRound, mappedSyntheticRound, syntheticRelease, testDisplayRelease } from '../../tests/fixtures/origins-repro.mjs';

vi.mock('agents/mcp',async()=>import('agents/mcp/server'));
const gate=vi.hoisted(()=>({active:null as ActivatedRound|null,impact:null as ImpactDisplay|null,sha:null as string|null}));
vi.mock('../../src/data/origins-repro-active',()=>({
  get activeRound(){return gate.active;},
  get activeImpact(){return gate.impact;},
  get activeImpactSha256(){return gate.sha;},
}));
const candidate='ORIGINS-001';
const page='https://openislet.org/t1d-origins?round=required';
const source={dossier,publications,claims,claimNotes};
const actualModule=()=>vi.importActual<typeof import('../../src/data/origins-repro-active')>('../../src/data/origins-repro-active');
const display=async(release:ReviewDisplayRelease=testDisplayRelease(source))=>{
  const active=(await actualModule()).selectDisplay(source,release);
  gate.active=active?.round??null;
  gate.impact=active?.impact??null;
  gate.sha=active?.impactSha256??null;
};
const testRound=():ReviewRound=>mappedSyntheticRound(claims);
const releaseFor=(round=testRound()):RoundRelease=>syntheticRelease(source,round);
const publish=(round=testRound())=>{
  const release=releaseFor(round);
  gate.active=selectRound(source,release);
  return release;
};
let w:World;
beforeEach(async()=>{
  gate.active=null;
  gate.impact=null;
  gate.sha=null;
  w=await makeWorld({DISCUSSION_OPEN:'false',ORIGINS_MCP_OPEN:'false'});
  installWorld(w);
});
afterEach(()=>{
  restore();
  expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  expect(w.github.issues).toHaveLength(0);
});
const lookup=async(args:Record<string,unknown>)=>(await callTool(w,'get_origins_proposal_template',args)).result!;
const read=async(review:Record<string,unknown>)=>{
  const result=await lookup({review:{round:'required',...review}});
  expect(result.isError,JSON.stringify(result.content)).toBeFalsy();
  return result.structuredContent!.review;
};
const unavailable={candidate,status:'unavailable',evidence_url:page+'#evidence'};

describe('Read-only Origins review rounds',()=>{
  it('keeps unpublished reviews out of evidence and returns an explicit unavailable response',async()=>{
    const actual=await actualModule();
    // The real published pair is pinned. This mocked gate starts empty.
    expect(actual.selectDisplay(source,null)).toBeNull();
    expect(actual.activeRound?.roundSha256).toBe('0cbb660ad54b761dfa2717e9b6b409a16c1cff9a3600077b71b1c3bb562798cd');
    expect(actual.activeImpact?.roundSha256).toBe(actual.activeRound?.roundSha256);
    expect(actual.activeImpactSha256).toBe('88e6beb2c4a64c8d6b0b54efc8c9fd67428ef1e269ae66ea011479648cd4caa2');
    expect(await read({})).toEqual(unavailable);
    for(const impact of [{step:2},{claim:'2.1'},{claim:'2'}]) expect(await read({impact})).toEqual(unavailable);
    expect(await read({question:'overall',model:'model-A',run:2})).toEqual(unavailable);
    const empty=await lookup({review:{round:'required',question:'step-6'}});
    expect(JSON.stringify(empty)).not.toMatch(/Astra|Neon|D1|D2|Slightly|Moderately|Strongly|synthetic-|forced_choice/);
    await display();
    expect(gate.impact).not.toBeNull();
    for(const args of [{},{step:6},{step:2,view:'summary'},{claim:'1.1'},{finding:'E2.1a'}]) {
      const result=await lookup(args);
      expect(result.isError).toBeFalsy();
      expect(JSON.stringify(result)).not.toMatch(/synthetic-|repeats_per_model|forced_repeats|settings_sha256|impact_lookup|impact_sha256|"ranked"/);
    }
  });

  it('refuses to show stale, incomplete, malformed and wrongly scoped records',async()=>{
    gate.active=selectRound(source,{...releaseFor(),evidenceSha256:'f'.repeat(64)});
    expect(await read({})).toEqual(unavailable);
    const partial=testRound();
    partial.runs.pop();
    publish(partial);
    expect(await read({question:'step-1'})).toEqual(unavailable);
    const invalid=testRound();
    invalid.runs[0].mark=0 as never;
    publish(invalid);
    expect(await read({question:'overall'})).toEqual(unavailable);
    publish(syntheticRound());
    expect(await read({})).toEqual(unavailable);
    const changed=testRound();
    changed.manifest.questions[0].text='Different question';
    publish(changed);
    expect(await read({})).toEqual(unavailable);
    const missing=testRound();
    missing.manifest.questions[0].evidenceRefs.push('E1.9999b');
    missing.manifest.questions.at(-1)!.evidenceRefs.push('E1.9999b');
    publish(missing);
    expect(await read({question:'step-6'})).toEqual(unavailable);
  });

  it('binds every lookup to the exact current evidence and authorised result bytes',async()=>{
    const release=releaseFor();
    gate.active=selectRound(source,release);
    expect(gate.active).not.toBeNull();
    const before=await read({question:'step-1'});
    expect(before.round.round_sha256).toBe(createHash('sha256').update(release.roundJson).digest('hex'));
    expect(before.round.evidence_version).toBe(release.evidenceVersion);
    expect(before.round.evidence_sha256).toBe(release.evidenceSha256);
    const tampered:ReviewRound=JSON.parse(release.roundJson);
    tampered.runs[0].summary='Changed without authorisation';
    for(const suspect of [
      {...release,release_authorized:false},
      {...release,roundSha256:'1'.repeat(64)},
      {...release,roundJson:JSON.stringify(tampered)},
      {...release,roundJson:release.roundJson+' '},
      {...release,evidenceVersion:release.evidenceVersion+'a'},
    ]){
      gate.active=selectRound(source,suspect);
      expect(await read({question:'step-1',model:'model-A',run:1})).toEqual(unavailable);
    }
    // All IDs and propositions still match. A change to the underlying text
    // or to a cited URL alone must invalidate every review in this round.
    for(const property of ['text','source']) {
      const current=structuredClone(source);
      const finding=current.claims.flatMap(c=>c.for)[0];
      if(property==='text') finding.text+=' Revised wording.';
      else finding.sources[0].href='https://example.org/revised';
      gate.active=selectRound(current,release);
      expect(await read({})).toEqual(unavailable);
      expect(await read({question:'overall'})).toEqual(unavailable);
    }
  });

  it('rejects unknown, mixed, unscoped or write-like inputs',async()=>{
    await display();
    const scope={question:'step-1',model:'model-A'};
    for(const review of [false,'step-1',{question:'step-7'},{model:'model-A'},{run:1},
        {question:'overall',run:1},{...scope,run:'1'},{...scope,run:0},{...scope,run:1.5},
        {...scope,run:6},{...scope,model:'invalid'},{release_authorized:true},{round:testRound().manifest.roundId}]) {
      expect((await lookup({review})).isError).toBe(true);
    }
    for(const selector of [{step:1},{claim:'1.1'},{point:'1.1'},{finding:'E2.1a'},{page:1},{view:'claims'}]) {
      expect((await lookup({...selector,review:{}})).isError).toBe(true);
    }
    for(const impact of [0,{},null,{step:0},{step:7},{step:'1'},{claim:2},{claim:'2.0'},{claim:'2.9999'},
        {step:2,claim:'2.1'},{step:2,rows:[]},{claim:'2',votes:[]},{claim:'2',release_authorized:true}]) {
      expect((await lookup({review:{round:'required',impact}})).isError).toBe(true);
    }
    for(const mixed of [{question:'overall'},{question:'step-2'},{model:'model-A'},{run:1}]) {
      expect((await lookup({review:{impact:{step:2},...mixed}})).isError).toBe(true);
    }
  });

  it('pools model medians once and preserves a split, strength differences and the separate overall result',async()=>{
    const release=publish();
    expect(gate.active).not.toBeNull();
    const overview=await read({});
    expect(overview).toMatchObject({
      status:'published',comparison_url:page+'#step-assessments',candidate,
      round:{id:'synthetic-1',evidence_sha256:release.evidenceSha256,round_sha256:release.roundSha256,rubric_sha256:'b'.repeat(64),
        prompt_sha256:'c'.repeat(64),questions_sha256:JSON.parse(release.roundJson).manifest.questionsSha256,repeats_per_model:5},
    });
    expect(overview.questions).toHaveLength(7);
    expect(overview.questions[6].scope).toContain('Step 6 (22)');
    expect(overview.questions[6].scope).toContain('Read all 334 findings');
    expect(overview.questions[6].scope).toContain('282 findings');
    expect(overview.step_agreement).toEqual({step_count:6,same_direction:5,same_mark:4});
    expect(overview.questions[1]).toMatchObject({
      question:'step-2',middle:[1,-1],labels:['Slightly for','Slightly against'],agreement:'opposed',
      models_for:1,models_against:1,forced_repeats:2,repeat_count:10,repeat_range:[-2,1],
      url:page+'#ORIGINS-001-claim-2-review',
    });
    expect(overview.direction_scale.map((x:{mark:number})=>x.mark)).toEqual([3,2,1,-1,-2,-3]);
    const plot=overview.questions[1].direction_plot;
    expect(plot).toMatch(/^For .*\[\+1\] \[-1\].* Against$/);
    expect((await lookup({review:{round:'required'}})).content[0].text).toContain(plot);
    expect(overview.questions[1].impact_lookup).toBeUndefined();
    expect(await read({impact:{step:2}})).toEqual(unavailable);
    expect(overview.questions[2]).toMatchObject({middle:[2,1],agreement:'direction',scope:'Optional branch'});
    expect(overview.questions[3].scope).toBe('Lung-cell evidence only');
    expect(overview.questions[6]).toMatchObject({question:'overall',middle:[-2],agreement:'exact',url:page+'#ORIGINS-001-overall'});
    for(const q of overview.questions) expect((await read({question:q.question})).question).toEqual(q);
    expect(await read({})).toEqual(overview);
  });

  it('keeps a stale impact release unavailable and never substitutes its order for evidence',async()=>{
    const release=testDisplayRelease(source);
    for(const change of [{impactSha256:'a'.repeat(64)},{impactBytes:release.impactBytes+' '},{release_authorized:false}]){
      await display({...release,...change});
      expect(await read({impact:{step:1}})).toEqual(unavailable);
      expect(await read({})).toEqual(unavailable);
      expect((await lookup({step:1})).structuredContent!.evidence.claims[0].id).toBe('1.1');
    }
    await display();
    gate.impact!.roundSha256='b'.repeat(64);
    expect(await read({impact:{claim:'1.1'}})).toEqual(unavailable);
  });

  it('keeps both middle ranks, tied counts and missing pairs in structured content and Markdown',async()=>{
    const release=testDisplayRelease(source);
    const data:ImpactDisplay=JSON.parse(release.impactBytes);
    const rows=data.steps[0].claims;
    Object.assign(rows[0],{middle:[1,2],ranked:8,tied:1});
    Object.assign(rows[1],{middle:[2,2],tied:1});
    Object.assign(rows.at(-1)!,{middle:null,ranked:7});
    const impactBytes=recordJson(data);
    await display({...release,impactBytes,impactSha256:recordSha256(impactBytes)});
    const answer=await lookup({review:{round:'required',impact:{step:1}}});
    const review=answer.structuredContent!.review;
    expect(review.impact).toMatchObject({impact_sha256:recordSha256(impactBytes),rows});
    const text=answer.content[0].text;
    expect(review.impact.rows[0].rank_plot).toBe('●●'+'·'.repeat(rows.length-2));
    expect(review.impact.rows[1].rank_plot).toBe('·●'+'·'.repeat(rows.length-2));
    expect(review.impact.rows.at(-1).rank_plot).toBeNull();
    expect(text).toContain('`'+review.impact.rows[0].rank_plot+'`');
    expect(text).toContain('#1 / #2 · 8 of 10 ranked · Tied in 1 review');
    expect(text).toContain('Unranked · 7 of 10 ranked · 0 ties');
    expect(text).not.toContain('#2 / #2');
    expect(JSON.stringify(review)).not.toMatch(/"(?:score|mark|votes|ballots|runs|strength|priority|weight|direction_scale)":/);
  });

  it('resolves all six lists, every numbered claim and wider step, and every finding by current anchor and side',async()=>{
    await display();
    const overview=await read({});
    expect(overview.questions[6].impact_lookup).toBeUndefined();
    const visited=new Set<string>();
    for(const [i,block] of gate.impact!.steps.entries()){
      const step=i+1;
      const {impact}=await read(overview.questions[i].impact_lookup.review);
      expect(impact).toMatchObject({view:'claims',step,question:block.question,item_count:block.claims.length,
        url:page+'#ORIGINS-001-register-'+step,rows:block.claims,wider_step_lookup:{review:{round:'required',impact:{claim:String(step)}}}});
      for(const row of [...impact.rows,{id:String(step),lookup:impact.wider_step_lookup}]){
        const c=claims.find(c=>c.id===row.id)!;
        const url=page+'#ORIGINS-001-claim-'+c.id.replace('.','-');
        if(c.id.includes('.')) expect(row).toMatchObject({text:c.claim,url,lookup:{review:{round:'required',impact:{claim:c.id}}}});
        const result=await lookup(row.lookup);
        const findings=result.structuredContent!.review.impact;
        expect(findings).toMatchObject({view:'findings',step,claim:c.id,url,item_count:block.findings[c.id].length,
          rows:block.findings[c.id],evidence_lookup:{claim:c.id},claims_lookup:overview.questions[i].impact_lookup});
        for(const f of [...c.for,...c.against,...c.notes]){
          const id='E'+f.ref;
          expect(visited.has(id)).toBe(false);
          visited.add(id);
          expect(findings.rows).toContainEqual(expect.objectContaining({id,side:f.position,text:f.heading,
            url:page+'#'+f.anchor,lookup:{finding:id}}));
          expect(result.content[0].text).toContain('['+id+']('+page+'#'+f.anchor+')');
        }
      }
    }
    expect(visited.size).toEqual(claims.reduce((n,c)=>n+c.for.length+c.against.length+c.notes.length,0));
  });

  it('allows every repeat to be inspected with its own evidence, model and settings',async()=>{
    const round=testRound();
    publish(round);
    for(const expected of round.runs) {
      const {model,run}=await read({question:expected.questionId,model:expected.modelKey,run:expected.repeat});
      expect(model).toMatchObject({key:expected.modelKey,model_id:expected.modelId,effort:expected.effort,settings_sha256:expected.settingsSha256});
      expect(run).toMatchObject({id:expected.runId,mark:expected.mark,forced_choice:expected.forcedChoice,
        reviewed_at:expected.reviewedAt,summary:expected.summary,support:expected.support,
        challenge:expected.challenge,weight:expected.weight,uncertainty:expected.uncertainty});
      const ids=(refs:{id:string}[])=>refs.map(f=>f.id);
      expect(ids(run.for_refs)).toEqual(expected.forRefs);
      expect(ids(run.against_refs)).toEqual(expected.againstRefs);
    }
  });

  it('requires at least two distinct, verified models before showing any marks',async()=>{
    const round=testRound();
    round.manifest.models.splice(1);
    round.runs=round.runs.filter(r=>r.modelKey===round.manifest.models[0].modelKey);
    publish(round);
    expect(await read({})).toEqual(unavailable);
    expect(await read({question:'overall',model:'model-A',run:1})).toEqual(unavailable);
    const duplicate=testRound();
    const [a,b]=duplicate.manifest.models;
    b.modelId=a.modelId;
    for(const run of duplicate.runs) if(run.modelKey===b.modelKey) run.modelId=a.modelId;
    publish(duplicate);
    expect(await read({question:'step-5'})).toEqual(unavailable);
    const unverified=testRound();
    unverified.manifest.models[0].identityVerified=false as never;
    publish(unverified);
    expect(await read({})).toEqual(unavailable);
  });

  it('shows model identity, repeat stability, run provenance and only the requested review text',async()=>{
    const round=testRound();
    const run=round.runs.find(r=>r.modelKey==='model-A'&&r.questionId==='step-2'&&r.repeat===3)!;
    const cross=claims.flatMap(c=>[...c.for,...c.against,...c.notes].map(f=>({c,f})))
      .find(({c,f})=>c.id.split('.')[0]==='2'&&!f.ref.startsWith('2.'))!;
    run.againstRefs=['E'+cross.f.ref];
    run.summary='Selected review';
    round.runs.reverse();
    publish(round);
    const detail=await read({question:'step-2'});
    const model=detail.models[0];
    expect(model.display_label).toBe('Test A · synthetic-A · high effort');
    expect(detail.round.reviewers[0]).toMatchObject({display_label:model.display_label,model_id:model.model_id,effort:model.effort});
    expect(model).toMatchObject({
      key:'model-A',reviewer:'Test A',model_id:'synthetic-A',effort:'high',settings_sha256:'1'.repeat(64),
      median:1,repeat_range:[-1,1],repeat_count:5,for_count:3,against_count:2,matching_direction:3,matching_mark:3,forced_count:1,
    });
    const selector={question:'step-2',model:model.key};
    const repeats=await read(selector);
    expect(repeats.model).toEqual(model);
    expect(repeats.runs.map((r:{mark:number})=>r.mark)).toEqual([1,1,-1,1,-1]);
    expect(JSON.stringify(repeats)).not.toContain('Selected review');
    const single=await read({...selector,run:3});
    expect(single.run).toMatchObject({
      id:run.runId,run:3,mark:-1,label:'Slightly against',forced_choice:false,blind:true,reviewed_at:run.reviewedAt,
      summary:run.summary,weight:run.weight,support:run.support,challenge:run.challenge,uncertainty:run.uncertainty,
      url:page+'#ORIGINS-001-claim-2-review-model-1-run-3',
      against_refs:[{id:'E'+cross.f.ref,claim:cross.c.id,url:page+'#'+cross.f.anchor}],
    });
    expect(JSON.stringify(single)).not.toContain('Synthetic finding');
    expect((await read({question:'overall',model:'model-B',run:5})).run.url).toBe(page+'#ORIGINS-001-overall-model-2-run-5');
  });
});
