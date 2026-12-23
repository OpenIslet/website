// OCPs and IIPs intentionally have different publishing authorities. No IIP
// bearer token or user-supplied byline may turn a draft into a public comment.
import { z } from 'zod';
import type { Answer } from './core/answer';
import type { OriginsDraft } from './origins-handoff';
import { originsEvidence, originsIndex, originsLookupSchema } from './origins-evidence';

export const originsSchema=z.strictObject({
  title:z.string().min(1).max(120).describe('One line. Omit any OCP number.'),
  summary:z.string().min(1).max(1500).describe('Plain-English summary.'),
  steps:z.string().min(1).max(6000).describe('The proposed explanation, in the contributor’s own words.'),
  test:z.string().min(1).max(3000).describe('What result would rule it out?'),
  links:z.array(z.string().min(1).max(500)).min(1).max(4).describe('Different public HTTPS source links or DOIs.'),
  consent_to_stage:z.boolean().describe('True only after the author agrees to make a 30-minute draft link. Anyone with the link can read it.'),
});

// Optional guidance only. The proposal format, field limits and confirmation
// checks are identical whether the author uses this outline or ordinary prose.
const stepOutline = {
  optional:true,
  field:'steps',
  repeat:'Use as many steps as your explanation needs. Number specific claims within each step. A finding about the entire step belongs in a separate step-level record.',
  claim:'What specific claim could someone test?',
  comparison:{
    reference:'Step number and claim number, for example 1.1.',
    support:'List each result supporting this claim. Distinguish direct and indirect evidence.',
    challenge:'List each result that challenges this exact claim. Either side can have none, one or many findings. Never invent a match.',
    notes:'Keep context, limits, missing tests and other open questions in separate notes. Missing evidence alone does not count against a claim.',
    sources:'Cite each finding using the source numbers in your list of one to four public links or DOIs.',
    independence:'Identify shared samples and repeat analyses. Do not count points as votes or assign unsupported scores.',
  },
  gap:'What remains unknown? What observation would settle this step?',
};

export function originsTemplate(site:string, enabled:boolean, input:z.infer<typeof originsLookupSchema>={}):Answer {
  if (Object.values(input).some(value=>value!==undefined)) {
    return originsEvidence(site,input);
  }
  const index=originsIndex(site);
  return {
    summary:'An Origins Candidate Proposal (OCP) puts forward a different explanation for T1D Origins.',
    body:[
      'For a change to an existing candidate, use Suggest a change on the Origins page.',
      'For a new proposal, collect a short title, a plain-English summary, the proposed explanation, one to four public source links and a result that would rule it out.',
      'Keep identifying information and personal health data out. Leave out account details, ORCID, OCP numbers and sharing commands.',
      enabled?'Show the author the draft. Ask before preparing a 30-minute link. Anyone with the link can read the draft.':'Open the website form to continue. Draft links are currently unavailable.',
      'The author signs in with GitHub and can verify an ORCID iD on the form. Only the author confirms public posting. An optional website copy requires human approval.',
      site+'/t1d-origins#propose',
      'Optional outline for the proposed explanation. '+stepOutline.repeat,
      [stepOutline.claim,'1.1 For — '+stepOutline.comparison.support,
        '1.1 Against — '+stepOutline.comparison.challenge,'1.1 Notes — '+stepOutline.comparison.notes,stepOutline.comparison.sources,
        stepOutline.comparison.independence,stepOutline.gap].join('\n\n'),
      index.body,
    ].join('\n\n'),
    data:{form:site+'/t1d-origins#propose',board:site+'/t1d-origins/proposals',draft_links_enabled:enabled,
      step_outline:stepOutline,evidence:index.data,
      fields:{title:120,summary:1500,steps:6000,links:{min:1,max:4,each:500},test:3000}},
  };
}

export type StageOrigins = (draft:OriginsDraft)=>Promise<string>;
// Only pass expected, typed failures across the staging boundary. Never echo
// an exception message, a field value or a storage key to an assistant.
export class OriginsStageError extends Error {
  constructor(readonly code:'invalid_draft'|'rate_limited', readonly retryAfter=0) {
    super(code);
  }
}
export async function prepareOrigins(args:z.infer<typeof originsSchema>,stage?:StageOrigins):Promise<Answer> {
  const fail=(error:string,summary:string,wait?:number):Answer=>({
    summary,body:'Nothing was posted. Keep the original draft.',isError:true,
    data:{submitted:false,error,...(wait?{retry_after_seconds:wait}:{})},
  });
  const {consent_to_stage,...draft}=args;
  if (consent_to_stage!==true) return fail('consent_required','Ask the author to approve a 30-minute draft link. Anyone with the link can read it.');
  if (!stage) return fail('draft_unavailable','Draft links are unavailable. Use the Origins form instead.');
  try {
    const url=await stage(draft);
    return {
      summary:'Open the draft to review it. Nothing has been posted.',
      body:'[Review your proposal on OpenIslet]('+url+')\n\nAnyone with this link can read the draft for 30 minutes. Sign in with GitHub, optionally verify your ORCID iD and check the exact text. Only confirm if you want it public on GitHub immediately. You can also offer a copy for human review on OpenIslet.',
      data:{submitted:false,review_url:url,expires_in_seconds:1800},
    };
  } catch (err) {
    if (err instanceof OriginsStageError) {
      if (err.code==='invalid_draft') return fail(err.code,'Check the proposal fields and public sources. Remove any sharing commands, ORCID bylines or OCP numbers.');
      if (err.code==='rate_limited' && Number.isSafeInteger(err.retryAfter) && err.retryAfter>0) {
        const minutes=Math.ceil(err.retryAfter/60);
        return fail(err.code,`The hourly limit for draft links has been reached. Try again in ${minutes} minute${minutes===1?'':'s'}.`,err.retryAfter);
      }
    }
    return fail('draft_unavailable','Draft links are temporarily unavailable. Try again later or use the Origins form.');
  }
}
