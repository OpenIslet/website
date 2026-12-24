// Shared by the offline assembler, the page and the read-only MCP.
// The assembler verifies file digests. This module validates the sealed records
// and their relationships, and never reads a file, contacts a model or scores evidence.
import {projectEvidence,recordJson,recordSha256,type EvidenceSource} from './origins-repro-evidence.ts';

export type Mark = -3 | -2 | -1 | 0 | 1 | 2 | 3;
export type QuestionId = `step-${number}` | 'overall';
export interface ReviewModel {
  modelKey: string;
  reviewer: string;
  modelId: string;
  effort: string;
  settingsSha256: string;
  identityVerified: true;
}
export interface ReviewQuestion {
  id: QuestionId;
  text: string;
  evidenceRefs: string[];
  scopeNote?: string;
}
export interface RoundManifest {
  version: 'origins-optional-middle-v1';
  roundId: string;
  candidateId: string;
  repeats: 5;
  frozenAt: string;
  evidenceSha256: string;
  rubricSha256: string;
  promptSha256: string;
  questionsSha256: string;
  questions: ReviewQuestion[];
  models: ReviewModel[];
}
export interface ReviewRun {
  runId: string;
  roundId: string;
  candidateId: string;
  modelKey: string;
  modelId: string;
  effort: string;
  settingsSha256: string;
  evidenceSha256: string;
  rubricSha256: string;
  promptSha256: string;
  questionsSha256: string;
  questionId: QuestionId;
  repeat: number;
  blind: true;
  reviewedAt: string;
  mark: Mark;
  middleReason: 'balanced' | 'unresolved' | null;
  summary: string;
  support: string;
  challenge: string;
  weight: string;
  uncertainty: string;
  forRefs: string[];
  againstRefs: string[];
}
export interface ReviewRound {
  manifest: RoundManifest;
  runs: ReviewRun[];
}
export interface ModelAnalysis extends ReviewModel {
  median: Mark;
  range: [Mark,Mark];
  forCount: number;
  againstCount: number;
  directionCount: number;
  exactCount: number;
  centreCount: number;
  runs: ReviewRun[];
}
export interface QuestionAnalysis extends ReviewQuestion {
  models: ModelAnalysis[];
  middle: Mark[];
  range: [Mark,Mark];
  forCount: number;
  againstCount: number;
  centreCount: number;
  agreement: 'exact' | 'direction' | 'mixed-centre' | 'opposed' | 'single';
}
export interface RoundAnalysis {
  manifest: RoundManifest;
  questions: QuestionAnalysis[];
}

export interface RoundRelease {
  release_authorized: boolean;
  evidenceVersion: string;
  evidenceSha256: string;
  roundSha256: string;
  roundJson: string;
}

export interface ActivatedRound extends RoundAnalysis {
  evidenceVersion: string;
  roundSha256: string;
}

const grades: readonly Mark[] = [3, 2, 1, 0, -1, -2, -3];
const hashes = ['evidenceSha256', 'rubricSha256', 'promptSha256', 'questionsSha256'] as const;
const lengths = { summary: 155, support: 320, challenge: 320, weight: 310, uncertainty: 220 };

function ensure(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Origins repeat review: ' + message);
}

// Use exact schemas to reject legacy grades, unexpected data and unrecognised flags.
function fields(value: unknown, required: string[], name: string): asserts value is Record<string, unknown> {
  ensure(value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === required.length && required.every(k=>Object.hasOwn(value,k)),
    'invalid fields in '+name);
}

function text(value: unknown, max: number, name: string): asserts value is string {
  ensure(typeof value === 'string' && value.trim() === value && value.length > 0
    && [...value].length <= max && !/[\u0000-\u001f\u007f-\u009f]/.test(value),
    'invalid '+name);
}

function identity(value: unknown, name: string): asserts value is string {
  text(value, 160, name);
  ensure(!/^(?:n[\/. ]?a|none|null|unset|tbd|unknown|unverified|unavailable|unspecified|not (?:available|known|verified|exposed)|inherit(?:ed)?)(?:\b|_)/i.test(value)
    && /[A-Za-z0-9]/.test(value), 'missing verified '+name);
}

function slug(value: unknown, name: string): asserts value is string {
  text(value, 160, name);
  ensure(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(value), 'invalid '+name);
}

function utc(value: unknown, name: string): asserts value is string {
  text(value, 24, name);
  const t = Date.parse(value);
  ensure(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)
    && Number.isFinite(t) && new Date(t).toISOString() === value.replace(/(:\d\d)Z$/, '$1.000Z'),
    'invalid '+name);
}

function digest(value: unknown, name: string): asserts value is string {
  ensure(typeof value === 'string' && /^[a-f0-9]{64}$/.test(value), 'invalid '+name);
}

function refs(value: unknown, name: string): asserts value is string[] {
  ensure(Array.isArray(value) && value.length > 0 && new Set(value).size===value.length,
    'missing or duplicate '+name);
  for (const ref of value) {
    ensure(typeof ref === 'string' && /^E[1-9]\d*\.[1-9]\d*[ab]$/.test(ref), 'invalid '+name);
  }
}

function register(seen: Set<string>, value: string, name: string) {
  const key=value.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
  ensure(!seen.has(key), 'duplicate '+name);
  seen.add(key);
}


// Derive the endpoint boundaries from step membership. Some historical
// finding IDs have prefixes that differ from their current claim's step.
export function overallScope(steps: ReadonlyArray<{id:string; evidenceRefs:readonly string[]}>) {
  ensure(steps.length===6 && steps.every((s,i)=>s.id==='step-'+(i+1)), 'expected six ordered steps for the overall scope');
  const n=steps.map(q=>q.evidenceRefs.length);
  const endpoint=n[0]+n[1]+n[3]+n[4];
  const total=endpoint+n[2]+n[5];
  return 'The question ends at HLA class I display on human beta cells (Step 5). '
    + 'Read all '+total+' findings. Steps 1, 2, 4 and 5 contain '+endpoint+' findings about the proposed route. '
    + 'Step 3 ('+n[2]+') concerns optional RNA rings. Step 6 ('+n[5]+') concerns subsequent T-cell recognition and disease, which are assessed separately. '
    + 'Neither is required for the display endpoint. Consider relevant evidence wherever it is filed. Counts describe coverage only. They do not determine the weight of evidence.';
}

export function validateManifest(value: unknown): asserts value is RoundManifest {
  fields(value,['version','roundId','candidateId','repeats','frozenAt',...hashes,'questions','models'],'manifest');
  ensure(value.version==='origins-optional-middle-v1' && value.repeats===5, 'expected five repeats under origins-optional-middle-v1');
  slug(value.roundId,'roundId');
  ensure(value.roundId.length<=80, 'roundId too long');
  slug(value.candidateId,'candidateId');
  ensure(/^ORIGINS-\d{3,}$/.test(value.candidateId), 'invalid candidateId');
  utc(value.frozenAt,'frozenAt');
  for (const key of hashes) digest(value[key],key);
  ensure(Array.isArray(value.models) && value.models.length, 'empty model roster');
  const keys=new Set<string>(), identities=new Set<string>();
  for (const model of value.models) {
    fields(model,['modelKey','reviewer','modelId','effort','settingsSha256','identityVerified'],'model');
    slug(model.modelKey,'modelKey');
    identity(model.reviewer,'reviewer');
    identity(model.modelId,'modelId');
    identity(model.effort,'effort');
    ensure(model.identityVerified===true, 'model identity has not been verified');
    digest(model.settingsSha256,'settingsSha256');
    register(keys,model.modelKey,'model key');
    // A second alias or effort level cannot grant the same model a second vote.
    register(identities,model.modelId,'model identity');
  }
  ensure(Array.isArray(value.questions) && value.questions.length>=2, 'steps and overall question required');
  const stepCount=value.questions.length-1;
  if (value.candidateId==='ORIGINS-001') ensure(stepCount===6, 'ORIGINS-001 requires all six steps');
  const assigned=new Set<string>();
  for (const [i,q] of value.questions.entries()) {
    const scoped=value.candidateId==='ORIGINS-001' && i===stepCount;
    fields(q,scoped?['id','text','evidenceRefs','scopeNote']:['id','text','evidenceRefs'],'question');
    if(scoped)ensure(q.scopeNote===overallScope(value.questions.slice(0,-1)), 'overall scope mismatch');
    ensure(q.id===(i===stepCount?'overall':'step-'+(i+1)), 'question order or scope mismatch');
    text(q.text,1000,'question text');
    refs(q.evidenceRefs,'question evidence references');
    if (q.id==='overall') {
      ensure(q.evidenceRefs.length===assigned.size && q.evidenceRefs.every(id=>assigned.has(id.toLowerCase())),
        'overall question must cover all evidence');
    } else {
      // Membership follows the frozen packet, including historical cross-step ID prefixes.
      for (const id of q.evidenceRefs) register(assigned,id,'finding assignment');
    }
  }
}

function checkRun(manifest: RoundManifest, value: unknown): asserts value is ReviewRun {
  fields(value,[
    'runId','roundId','candidateId','modelKey','modelId','effort','settingsSha256',...hashes,
    'questionId','repeat','blind','reviewedAt','mark','middleReason',...Object.keys(lengths),'forRefs','againstRefs'
  ],'run');
  slug(value.runId,'runId');
  for (const key of ['roundId','candidateId',...hashes] as const) {
    ensure(value[key]===manifest[key], key+' mismatch');
  }
  const model=manifest.models.find(m=>m.modelKey===value.modelKey);
  ensure(model, 'model missing from roster');
  for (const key of ['modelId','effort','settingsSha256'] as const) {
    ensure(value[key]===model[key], key+' mismatch');
  }
  const question=manifest.questions.find(q=>q.id===value.questionId);
  ensure(question, 'unknown question');
  ensure(value.blind===true, 'blind review required');
  ensure(typeof value.repeat==='number' && Number.isInteger(value.repeat)
    && value.repeat>=1 && value.repeat<=manifest.repeats, 'invalid repeat index');
  utc(value.reviewedAt,'reviewedAt');
  ensure(Date.parse(value.reviewedAt)>=Date.parse(manifest.frozenAt), 'review predates the lock');
  ensure(grades.some(m=>m===value.mark), 'expected a seven-point mark');
  ensure(value.mark===0 ? (value.middleReason==='balanced'||value.middleReason==='unresolved') : value.middleReason===null,'invalid middle reason');
  for (const [name,limit] of Object.entries(lengths)) text(value[name],limit,name);
  for (const name of ['forRefs','againstRefs'] as const) {
    const ids=value[name];
    refs(ids,name);
    ensure(ids.length<=5 && ids.every(id=>question.evidenceRefs.includes(id)), name+' outside question scope');
  }
}

export function validateRun(manifest: RoundManifest, value: unknown): asserts value is ReviewRun {
  validateManifest(manifest);
  checkRun(manifest,value);
}

export function describeMark(mark: Mark): string {
  ensure(grades.includes(mark), 'expected a seven-point mark');
  if(mark===0)return 'Middle';
  return ['','Slightly','Moderately','Strongly'][Math.abs(mark)]+(mark>0?' for':' against');
}

function byDirection(a: Mark,b: Mark) { return b-a; }

function analyseModel(model: ReviewModel, runs: ReviewRun[]): ModelAnalysis {
  const ordered=runs.map(r=>r.mark).sort(byDirection);
  const median=ordered[Math.floor(ordered.length/2)];
  const forCount=ordered.filter(n=>n>0).length;
  const againstCount=ordered.filter(n=>n<0).length;
  return {
    ...model,median,range:[ordered[ordered.length-1],ordered[0]],
    forCount,againstCount,directionCount:median>0?forCount:median<0?againstCount:ordered.filter(n=>n===0).length,
    exactCount:ordered.filter(m=>m===median).length,
    centreCount:ordered.filter(n=>n===0).length,
    runs:runs.slice().sort((a,b)=>a.repeat-b.repeat)
  };
}

// Pool one ordinal median per distinct model. Opposing central marks remain
// separate, even when two equal and opposite marks would average to zero.
// Range is the observed min and max of ALL runs, never a confidence interval.
function analyseQuestion(q: ReviewQuestion, models: ModelAnalysis[]): QuestionAnalysis {
  const marks=models.map(m=>m.median).sort(byDirection);
  const middle=[...new Set([marks[Math.floor((marks.length-1)/2)],marks[Math.floor(marks.length/2)]])];
  const forCount=marks.filter(m=>m>0).length;
  const againstCount=marks.filter(n=>n<0).length;
  return {
    ...q,models,middle,forCount,againstCount,
    range:[
      models.map(m=>m.range[0]).sort(byDirection).at(-1)!,
      models.map(m=>m.range[1]).sort(byDirection)[0]
    ],
    centreCount:models.reduce((n,m)=>n+m.centreCount,0),
    agreement:models.length===1?'single':forCount && againstCount?'opposed':
      marks[0]===marks[marks.length-1]?'exact':marks.includes(0)?'mixed-centre':'direction'
  };
}

export function analyseRound(value: unknown): RoundAnalysis {
  fields(value,['manifest','runs'],'round');
  const {manifest,runs}=value;
  validateManifest(manifest);
  ensure(Array.isArray(runs) && runs.length===manifest.models.length*manifest.questions.length*manifest.repeats,
    'incomplete or oversized round');
  const ids=new Set<string>();
  const groups=new Map<string,ReviewRun[]>();
  for (const run of runs) {
    checkRun(manifest,run);
    register(ids,run.runId,'blind run');
    const slot=run.questionId+'/'+run.modelKey;
    const group=groups.get(slot) ?? [];
    ensure(!group.some(r=>r.repeat===run.repeat), 'duplicate repeat assignment');
    group.push(run);
    groups.set(slot,group);
  }
  const questions=manifest.questions.map(q=>analyseQuestion(q, manifest.models.map(m=>{
    const group=groups.get(q.id+'/'+m.modelKey);
    ensure(group?.length===manifest.repeats, 'missing repeats');
    return analyseModel(m,group);
  })));
  return structuredClone({manifest,questions});
}

export const overallProposition='Antiviral cutting of insulin RNA by RNase L and rejoining of that RNA in human beta cells leads to surface display on HLA class I of a new peptide attributable to the join.';

// A stale or malformed release leaves the human-readable evidence available.
// Validation is separate from deployment approval. Verify both independent
// pins, including the unmodified round.json bytes, before exposing any result.
export function selectRound(source:EvidenceSource, release:RoundRelease | null): ActivatedRound | null {
  if (release?.release_authorized!==true) return null;
  try {
    const {evidenceVersion,evidenceSha256,roundSha256,roundJson}=release;
    text(evidenceVersion,160,'evidence version');
    digest(evidenceSha256,'evidenceSha256');
    digest(roundSha256,'roundSha256');
    if(typeof roundJson!=='string' || recordSha256(roundJson)!==roundSha256)return null;
    const raw:unknown=JSON.parse(roundJson);
    // The runner's canonical file also excludes ambiguous duplicate JSON keys.
    if(recordJson(raw)!==roundJson)return null;
    const result=analyseRound(raw);
    const {manifest}=result;
    if(manifest.models.length<2 || manifest.candidateId!=='ORIGINS-001'
      || manifest.evidenceSha256!==evidenceSha256)return null;

    const current=projectEvidence(source,evidenceVersion);
    if(recordSha256(recordJson(current))!==evidenceSha256)return null;
    // A review can only use the proposition and ordered findings actually
    // presented for each step, including historical cross-step E identifiers.
    const questions:ReviewQuestion[]=current.steps.map((s,i)=>{
      const target=s.claims.filter(c=>c.scope==='step');
      ensure(s.step===i+1 && target.length===1,'missing or duplicate proposition');
      return {
        id:('step-'+s.step) as QuestionId,text:target[0].claim,
        evidenceRefs:s.claims.flatMap(c=>[...c.for,...c.against,...c.notes].map(f=>f.ref))
      };
    });
    questions.push({id:'overall',text:overallProposition,evidenceRefs:questions.flatMap(q=>q.evidenceRefs),scopeNote:overallScope(questions)});
    const questionBytes=recordJson(questions);
    if(recordSha256(questionBytes)!==manifest.questionsSha256 || questionBytes!==recordJson(manifest.questions))return null;
    return {...result,evidenceVersion,roundSha256};
  } catch {
    return null;
  }
}
