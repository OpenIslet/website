import type { QuestionAnalysis } from './origins-repro.ts';

// Descriptive check only. Preserve the locked equal-model result. A missing
// set of unforced reviews is never a vote, and blank positions have no sign.
export function sensitivity(question:QuestionAnalysis) {
  const by_model=question.models.map(model=>{
    const retained=model.runs.filter(run=>!run.forcedChoice);
    const positive=retained.filter(run=>run.mark>0).length;
    return {key:model.modelKey,reviewer:model.reviewer,of:model.runs.length,
      excluded:model.runs.length-retained.length,remaining:retained.length,
      for:positive,against:retained.length-positive,
      marks:retained.map(run=>run.mark)};
  });
  const total=(key:'remaining'|'of'|'excluded'|'for'|'against')=>by_model.reduce((n,m)=>n+m[key],0);
  return {by_model,remaining:total('remaining'),of:total('of'),excluded:total('excluded'),
    for:total('for'),against:total('against'),models_remaining:by_model.filter(m=>m.remaining>0).length};
}

export function sensitivityText(row:{of:number;remaining:number;for:number;against:number}){
  if(!row.remaining)return 'All '+row.of+' needed a tie-break';
  if(row.for&&row.against)return row.for+' for · '+row.against+' against';
  return row.remaining+' of '+row.of+(row.for?' for':' against');
}
