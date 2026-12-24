// Compare transport output with both independently activated website records.
// Only projection modules are imported here. No runner or file inputs.
import { expect } from 'vitest';
import { type World, callTool } from './queue-fakes';
import { activeRound, activeImpact, activeImpactSha256 } from '../../src/data/origins-repro-active';
import { optionalRound, optionalImpact, optionalImpactSha256 } from '../../src/data/origins-optional-active';

export async function verifyOriginsPair(w:World){
  async function read(review:Record<string,unknown>){
    const response=(await callTool(w,'get_origins_proposal_template',{review})).result!;
    expect(response.isError).toBeFalsy();
    return response.structuredContent!.review;
  }
  expect(activeRound).toBeTruthy();
  expect(optionalRound).toBeTruthy();
  expect(activeRound!.manifest.evidenceSha256).toBe(optionalRound!.manifest.evidenceSha256);
  expect(activeRound!.manifest.questionsSha256).toBe(optionalRound!.manifest.questionsSha256);
  expect(activeRound!.roundSha256).not.toBe(optionalRound!.roundSha256);
  expect(await read({})).toEqual(await read({round:'optional'}));
  for(const [round,record,projection,pin] of [
    ['required',activeRound,activeImpact,activeImpactSha256],
    ['optional',optionalRound,optionalImpact,optionalImpactSha256],
  ] as const){
    if(!record||!projection||!pin) throw new Error('Missing '+round+' activation or impact.');
    const result=await read({round});
    expect(result.comparison_url).toContain('?round='+round+'#step-assessments');
    const {manifest,questions}=record;
    expect(result.round).toMatchObject({id:manifest.roundId,version:manifest.version,round_sha256:record.roundSha256,
      evidence_sha256:manifest.evidenceSha256,questions_sha256:manifest.questionsSha256,
      rubric_sha256:manifest.rubricSha256,prompt_sha256:manifest.promptSha256});
    expect(result.questions).toHaveLength(7);
    let runs=0,balanced=0,unresolved=0;
    for(const [index,q] of questions.entries()){
      const detail=await read({round,question:q.id});
      expect(result.questions[index]).toEqual(detail.question);
      expect(detail.question).toMatchObject({question:q.id,middle:q.middle,repeat_range:q.range,agreement:q.agreement});
      for(const [i,m] of q.models.entries()){
        const selector={round,question:q.id,model:m.modelKey};
        const listing=await read(selector);
        expect(detail.models[i]).toEqual(listing.model);
        expect(listing.model).toMatchObject({key:m.modelKey,model_id:m.modelId,effort:m.effort,settings_sha256:m.settingsSha256,
          median:m.median,repeat_range:m.range,for_count:m.forCount,against_count:m.againstCount});
        expect(listing.runs).toHaveLength(5);
        for(const r of m.runs){
          const {run,model}=await read({...selector,run:r.repeat});
          expect(model).toEqual(listing.model);
          expect(run).toMatchObject(listing.runs[r.repeat-1]);
          expect(run).toMatchObject({id:r.runId,mark:r.mark,reviewed_at:r.reviewedAt,summary:r.summary,challenge:r.challenge,
            support:r.support,weight:r.weight,uncertainty:r.uncertainty});
          expect(run.for_refs.map((ref:{id:string})=>ref.id)).toEqual(r.forRefs);
          expect(run.against_refs.map((ref:{id:string})=>ref.id)).toEqual(r.againstRefs);
          if('middleReason' in r){
            expect(run.middle_reason).toBe(r.middleReason);
            expect(run).not.toHaveProperty('forced_choice');
            if(r.middleReason==='balanced') balanced++;
            if(r.middleReason==='unresolved') unresolved++;
          }else{
            expect(run.forced_choice).toBe(r.forcedChoice);
            expect(run).not.toHaveProperty('middle_reason');
          }
          runs++;
        }
      }
    }
    expect(runs).toBe(70);
    if(round==='optional') expect(result.round_totals).toMatchObject({repeat_count:runs,
      centre_count:balanced+unresolved,balanced_count:balanced,unresolved_count:unresolved});
    let findings=0;
    for(const [index,step] of projection.steps.entries()){
      expect(result.questions[index].impact_lookup.review.round).toBe(round);
      const ranks=await read(result.questions[index].impact_lookup.review);
      expect(ranks.impact).toMatchObject({impact_sha256:pin,rows:step.claims,question:step.question});
      for(const [claim,rows] of Object.entries(step.findings)){
        const next=claim.includes('.')?ranks.impact.rows.find((r:{id:string})=>r.id===claim).lookup:ranks.impact.wider_step_lookup;
        expect(next.review.round).toBe(round);
        const {impact}=await read(next.review);
        expect(impact).toMatchObject({impact_sha256:pin,claim,rows,question:step.question});
        expect(impact.claims_lookup).toEqual(result.questions[index].impact_lookup);
        findings+=impact.rows.length;
      }
    }
    expect(findings).toBe(questions.at(-1)!.evidenceRefs.length);
  }
}
