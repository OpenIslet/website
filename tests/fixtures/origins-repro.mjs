// Invented test identities, data, checksums and marks. No candidate is judged here.
export function syntheticRound() {
  const questions = Array.from({length:6}, (_,i)=>({
    id:'step-'+(i+1), text:'Synthetic item '+(i+1),
    evidenceRefs:['E'+(i+1)+'.1a','E'+(i+1)+'.1b']
  }));
  questions.push({id:'overall',text:'Synthetic overall item',evidenceRefs:questions.flatMap(q=>q.evidenceRefs)});
  const models = ['A','B'].map((key,i)=>({
    modelKey:'model-'+key,reviewer:'Test '+key,modelId:'synthetic-'+key,
    effort:'high',settingsSha256:String(i+1).repeat(64),identityVerified:true
  }));
  const pins = {
    roundId:'synthetic-1',candidateId:'ORIGINS-9999',evidenceSha256:'a'.repeat(64),
    rubricSha256:'b'.repeat(64),promptSha256:'c'.repeat(64),questionsSha256:'d'.repeat(64)
  };
  const manifest = {
    ...pins, version:'origins-repeat-v1', repeats:5, frozenAt:'2026-01-01T00:00:00Z',
    questions, models
  };
  const runs = questions.flatMap((q,j)=>models.flatMap((model,i)=>{
    const marks = j===6 ? [-1,-1,-2,-2,-2] :
      j===1 ? (i===0?[1,1,-1,1,-1]:[-1,-2,-1,-1,-2]) :
      j===2 && i===1 ? [2,1,2,2,3] : [1,1,1,1,1];
    return marks.map((mark,k)=>({
      ...pins, runId:[model.modelKey,q.id,k+1].join('.'),questionId:q.id,repeat:k+1,
      modelKey:model.modelKey,modelId:model.modelId,effort:model.effort,
      settingsSha256:model.settingsSha256, reviewedAt:'2026-01-02T00:00:00Z',blind:true,
      mark, forcedChoice:k===0&&Math.abs(mark)===1,summary:'Synthetic finding',
      support:'Test support', challenge:'Test challenge', weight:'Test weighting',
      uncertainty:'Test uncertainty',forRefs:[q.evidenceRefs[0]],againstRefs:[q.evidenceRefs[1]]
    }));
  }));
  return {manifest,runs};
}

// Render tests only. This adapter exercises real link targets with entirely
// invented, deterministic values. No model is called or result saved.
import { overallProposition, overallScope } from '../../src/data/origins-repro.ts';
export function mappedSyntheticRound(claims) {
  const round=syntheticRound();
  round.manifest.candidateId='ORIGINS-001';
  const questions=round.manifest.questions;
  for(const [i,q] of questions.slice(0,-1).entries()){
    const step=String(i+1);
    q.text=claims.find(c=>c.id===step).claim;
    q.evidenceRefs=claims.filter(c=>c.id.split('.')[0]===step)
      .flatMap(c=>[...c.for,...c.against,...c.notes].map(f=>'E'+f.ref));
  }
  questions.at(-1).text=overallProposition;
  questions.at(-1).scopeNote=overallScope(questions.slice(0,-1));
  questions.at(-1).evidenceRefs=questions.slice(0,-1).flatMap(q=>q.evidenceRefs);
  for(const run of round.runs) {
    const q=questions.find(q=>q.id===run.questionId);
    run.candidateId=round.manifest.candidateId;
    run.forRefs=[q.evidenceRefs[0]];
    run.againstRefs=[q.evidenceRefs.at(-1)];
  }
  return round;
}

// Test pins are created in memory only. Production requires the offline runner's
// reviewed digests to be supplied independently of both records.
import {projectEvidence,recordJson,recordSha256} from '../../src/data/origins-repro-evidence.ts';
export function syntheticRelease(source, round=mappedSyntheticRound(source.claims)){
  const evidenceVersion='synthetic-test-version';
  const evidenceSha256=recordSha256(recordJson(projectEvidence(source,evidenceVersion)));
  const copy=structuredClone(round);
  const questionsSha256=recordSha256(recordJson(copy.manifest.questions));
  for (const record of [copy.manifest,...copy.runs])Object.assign(record,{evidenceSha256,questionsSha256});
  const roundJson=recordJson(copy);
  return {release_authorized:true,evidenceVersion,evidenceSha256,roundSha256:recordSha256(roundJson),roundJson};
}

// Exercises a complete in-memory publication, without any private files.
// This fixture is used only for checking rendering and release boundaries.
export function testDisplayRelease(source,round=mappedSyntheticRound(source.claims)){
  const release=syntheticRelease(source,round);
  const {roundSha256,evidenceSha256}=release;
  const row=(id,n,side)=>({id,ranked:10,of:10,tied:0,middle:[n+1,n+1],...(side?{side}:{})});
  const steps=source.dossier.map(({step})=>{
    const list=source.claims.filter(c=>c.id.split('.')[0]===String(step));
    const claims=list.filter(c=>c.id.includes('.')).reverse().map((c,n)=>row(c.id,n));
    const findings=Object.fromEntries(list.map(c=>[c.id,[...c.for,...c.against,...c.notes]
      .reverse().map((f,n)=>row('E'+f.ref,n,f.position))]));
    return {question:'step-'+step,claims,findings};
  });
  const impactBytes=recordJson({version:'origins-impact-v1',roundId:round.manifest.roundId,
    evidenceSha256,roundSha256,steps});
  return {...release,mode:'pooled-with-impact',impactSha256:recordSha256(impactBytes),impactBytes};
}
