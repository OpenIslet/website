// Only invented marks and reviewers, supplied in memory. Exercise the real
// MCP transport with no network, posting, review execution or disk releases.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type World, callTool, installWorld, makeWorld, restore } from './queue-fakes';
import { verifyOriginsPair } from './verify-origins-pair';
import { claims } from '../../src/data/origins-claims';
import { dossier, publications } from '../../src/data/origins-dossier';
import { claimNotes } from '../../src/data/origins-summaries';
import { selectRound, type ActivatedRound, type ReviewRound } from '../../src/data/origins-optional';
import { selectRound as selectRequired, type ActivatedRound as Required, type ReviewRound as RequiredRecord } from '../../src/data/origins-repro';
import type { ImpactDisplay } from '../../src/data/origins-impact';
// @ts-expect-error Shared JavaScript test fixture.
import { mappedSyntheticRound, testDisplayRelease } from '../../tests/fixtures/origins-repro.mjs';

vi.mock('agents/mcp',async()=>import('agents/mcp/server'));
const gates=vi.hoisted(()=>({
  required:{activeRound:null as Required|null,activeImpact:null as ImpactDisplay|null,activeImpactSha256:null as string|null},
  optional:{optionalRound:null as ActivatedRound|null,optionalImpact:null as ImpactDisplay|null,optionalImpactSha256:null as string|null},
}));
vi.mock('../../src/data/origins-repro-active',()=>gates.required);
vi.mock('../../src/data/origins-optional-active',()=>gates.optional);

const source={dossier,publications,claims,claimNotes};
const page='https://openislet.org/t1d-origins?round=optional';
const optional={round:'optional'};
const zero={...optional,question:'step-1',model:'model-A'};
let w:World;
beforeEach(async()=>{
  const original:RequiredRecord=mappedSyntheticRound(claims);
  const a=testDisplayRelease(source,original);
  gates.required.activeRound=selectRequired(source,a);
  gates.required.activeImpact=JSON.parse(a.impactBytes);
  gates.required.activeImpactSha256=a.impactSha256;
  const roundId='synthetic-middle';
  const record:ReviewRound={
    manifest:{...original.manifest,roundId,version:'origins-optional-middle-v1',
      models:original.manifest.models.map(m=>({...m,modelId:m.modelId+'-middle'}))},
    runs:original.runs.map(({forcedChoice,...r})=>{
      const middle=(r.questionId==='step-1'||r.questionId==='overall'||(r.questionId==='step-3'&&r.modelKey==='model-A'))&&r.repeat<=3;
      return {...r,roundId,modelId:r.modelId+'-middle',mark:middle?0:r.mark,
        middleReason:middle?(r.repeat===1?'balanced':'unresolved'):null};
    }),
  };
  const b=testDisplayRelease(source,record);
  gates.optional.optionalRound=selectRound(source,b);
  gates.optional.optionalImpact=JSON.parse(b.impactBytes);
  gates.optional.optionalImpactSha256=b.impactSha256;
  expect(gates.optional.optionalRound).not.toBeNull();
  expect(gates.required.activeRound).not.toBeNull();
  w=await makeWorld({DISCUSSION_OPEN:'false',ORIGINS_MCP_OPEN:'false'});
  installWorld(w);
});
afterEach(()=>{
  restore();
  expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  expect(w.github.issues).toHaveLength(0);
});
async function lookup(review:Record<string,unknown>) {
  return (await callTool(w,'get_origins_proposal_template',{review})).result!;
}
async function read(review:Record<string,unknown>) {
  const response=await lookup(review);
  expect(response.isError).toBeFalsy();
  return response.structuredContent!.review;
}

describe('Distinct required and optional review records',()=>{
  it('checks both complete in-memory records and all rank lookups',async()=>verifyOriginsPair(w));

  it('defaults to the optional round and never substitutes one for a missing round',async()=>{
    expect(await read({})).toEqual(await read(optional));
    expect(JSON.stringify(await lookup({round:'required'}))).not.toMatch(/synthetic-middle|middle_reason|centre_count/);
    for(const round of ['all','synthetic-middle',false,null,{}]) expect((await lookup({round})).isError).toBe(true);
    gates.optional.optionalRound=null;
    for(const args of [{},{question:'overall'},{impact:{step:1}},optional,zero,{...zero,run:1},{...optional,impact:{step:1}}]) {
      expect(await read(args)).toMatchObject({status:'unavailable',evidence_url:page+'#evidence'});
      expect(JSON.stringify(await lookup(args))).not.toMatch(/synthetic-|_sha256|settings|median|ranked/);
    }
    expect((await read({round:'required'})).round.id).toBe('synthetic-1');
  });

  it('counts only observed middle marks, including overall, and preserves both mixed and opposed medians',async()=>{
    gates.required.activeRound=null;
    expect((await read({round:'required'})).status).toBe('unavailable');
    expect((await read({})).round.id).toBe('synthetic-middle');
    const response=await lookup(optional);
    expect(JSON.stringify(response)).not.toMatch(/forced|tie-break|abstain|synthetic-1/i);
    const review=response.structuredContent!.review;
    expect(review.comparison_url).toBe(page+'#step-assessments');
    expect(review.round).toMatchObject({id:'synthetic-middle',round_sha256:gates.optional.optionalRound!.roundSha256});
    expect(review.direction_scale.map((x:{mark:number})=>x.mark)).toEqual([3,2,1,0,-1,-2,-3]);
    expect(review.round_totals).toEqual({repeat_count:70,centre_count:15,balanced_count:5,unresolved_count:10,by_model:[
      {key:'model-A',repeat_count:35,centre_count:9,balanced_count:3,unresolved_count:6},
      {key:'model-B',repeat_count:35,centre_count:6,balanced_count:2,unresolved_count:4},
    ]});
    expect(review.step_agreement).toEqual({step_count:6,same_direction:3,same_mark:4,all_middle:1,mixed_middle:1,opposed:1});
    for(const index of [0,6]){
      expect(review.questions[index]).toMatchObject({middle:[0],labels:['Middle'],models_middle:2,
        centre_count:6,balanced_count:2,unresolved_count:4,agreement:'exact'});
      expect(review.questions[index].direction_plot).toContain('[0]');
    }
    expect(review.questions[1]).toMatchObject({middle:[1,-1],centre_count:0,agreement:'opposed'});
    expect(review.questions[1].direction_plot).not.toContain('[0]');
    expect(review.questions[2]).toMatchObject({middle:[2,0],centre_count:3,agreement:'mixed-centre'});
    expect(response.content[0].text).toContain('15 of 70 middle marks (5 balanced, 10 unresolved)');
  });

  it('preserves every run, reason, model identity, evidence link and mark without a forced-choice flag',async()=>{
    const detail=await read(zero);
    expect(detail.model).toMatchObject({median:0,centre_count:3,balanced_count:1,unresolved_count:2,matching_mark:3});
    expect(detail.model).not.toHaveProperty('matching_direction');
    expect(detail.runs.map((r:{middle_reason:string|null})=>r.middle_reason)).toEqual(['balanced','unresolved','unresolved',null,null]);
    for(const q of gates.optional.optionalRound!.questions) for(const [i,m] of q.models.entries()) for(const r of m.runs){
      const response=await lookup({...optional,question:q.id,model:m.modelKey,run:r.repeat});
      const {model,run}=response.structuredContent!.review;
      expect(model).toMatchObject({model_id:r.modelId,settings_sha256:r.settingsSha256,effort:r.effort});
      const anchor=q.id==='overall'?'overall':'claim-'+q.id.slice(5)+'-review';
      expect(run).toMatchObject({id:r.runId,reviewed_at:r.reviewedAt,mark:r.mark,middle_reason:r.middleReason,
        summary:r.summary,challenge:r.challenge,support:r.support,weight:r.weight,uncertainty:r.uncertainty,
        url:page+'#ORIGINS-001-'+anchor+'-model-'+(i+1)+'-run-'+r.repeat});
      expect(run.for_refs.map((f:{id:string})=>f.id)).toEqual(r.forRefs);
      expect(run.against_refs.map((f:{id:string})=>f.id)).toEqual(r.againstRefs);
      expect(JSON.stringify(response)).not.toMatch(/forced|tie-break|synthetic-1/i);
      if(r.middleReason) expect(response.content[0].text).toContain('Middle (0) · '+r.middleReason);
    }
  });

  it('keeps rank links and pins with their own round and refuses mismatched projections',async()=>{
    const first=(await read(optional)).questions[0].impact_lookup;
    expect(first).toEqual({review:{...optional,impact:{step:1}}});
    const {impact}=await read(first.review);
    expect(impact.impact_sha256).toBe(gates.optional.optionalImpactSha256);
    expect(impact.impact_sha256).not.toBe(gates.required.activeImpactSha256);
    expect(impact.url).toBe(page+'#ORIGINS-001-register-1');
    for(const item of [...impact.rows.map((row:{lookup:unknown})=>row.lookup),impact.wider_step_lookup]){
      expect(item.review.round).toBe('optional');
      expect((await read(item.review)).impact.claims_lookup).toEqual(first);
    }
    gates.optional.optionalImpact=gates.required.activeImpact;
    gates.optional.optionalImpactSha256=gates.required.activeImpactSha256;
    expect((await read(first.review)).status).toBe('unavailable');
    expect((await read(optional)).questions[0]).not.toHaveProperty('impact_lookup');
    expect((await read({impact:{step:1}})).status).toBe('unavailable');
    expect((await read({round:'required',impact:{step:1}})).impact.impact_sha256).toBe(gates.required.activeImpactSha256);
  });
});
