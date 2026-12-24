import type { ReviewModel } from './origins-repro';

// Only the approved manifest may supply the reviewer name, raw ID and effort.
// A short alias, inherited model or numeric budget never implies a model family.
export function reviewerLabel(model: Pick<ReviewModel, 'reviewer'|'modelId'|'effort'|'identityVerified'>): string {
  if (model.identityVerified !== true) throw new Error('Unverified reviewer');
  const tier=model.effort.replace(/\s+effort$/i,'');
  if (model.reviewer==='Gemini 4 Neon' && /^(extra[ _-]?high|xhigh)$/i.test(tier)) {
    return model.reviewer+' - extra high effort';
  }
  return [model.reviewer,model.modelId,tier+' effort'].join(' · ');
}
