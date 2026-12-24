// Private, inactive adapter for the static page and the read-only connector.
// Approval must provide independent pins. Only the coordinator sees raw priorities.
import {analyseRound, overallProposition, overallScope, type ReviewQuestion} from './origins-optional.ts';
import {recordJson, recordSha256, type projectEvidence} from './origins-repro-evidence.ts';

type Evidence = ReturnType<typeof projectEvidence>;
export interface ImpactRelease {
  release_authorized: boolean;
  evidenceSha256: string;
  roundSha256: string;
  impactSha256: string;
  impactBytes: string;
}
export interface ImpactRow {
  id: string;
  ranked: number;
  of: 10;
  tied: number;
  middle: [number,number] | null;
  side?: 'For' | 'Against' | 'Context' | 'Limit' | 'Untested';
}
export interface ImpactStep {
  question: string;
  claims: ImpactRow[];
  findings: Record<string,ImpactRow[]>;
}
export interface ImpactDisplay {
  version: 'origins-impact-v1';
  roundId: string;
  evidenceSha256: string;
  roundSha256: string;
  steps: ImpactStep[];
}

function check(ok:unknown):asserts ok {
  if(!ok) throw new Error('Invalid Origins impact projection');
}
function exact(obj:unknown, keys:string[]) {
  check(obj && typeof obj==='object' && !Array.isArray(obj)
    && Object.keys(obj).length===keys.length && keys.every(key=>Object.hasOwn(obj,key)));
}
function canonical(bytes:string):unknown {
  check(typeof bytes==='string');
  const value:unknown=JSON.parse(bytes);
  check(recordJson(value)===bytes); // also rejects repeated keys
  return value;
}
const compareIds=new Intl.Collator('en',{numeric:true}).compare;
function compare(a:ImpactRow,b:ImpactRow) {
  return (a.middle?.[1]??Infinity)-(b.middle?.[1]??Infinity)
    || (a.middle?.[0]??Infinity)-(b.middle?.[0]??Infinity)
    || compareIds(a.id,b.id);
}

function group(rows:ImpactRow[],expected:Map<string,string|undefined>) {
  check(Array.isArray(rows) && rows.length===expected.size);
  const seen=new Set<string>();
  let sumTies=0,maxTies=0;
  for(const [index,row] of rows.entries()) {
    const side=expected.get(row.id);
    exact(row,['id','ranked','of','tied','middle',...(side?['side']:[])]);
    check(expected.has(row.id) && !seen.has(row.id) && row.side===side);
    seen.add(row.id);
    check(row.of===10 && Number.isInteger(row.ranked) && row.ranked>=0 && row.ranked<=10
      && Number.isInteger(row.tied) && row.tied>=0 && row.tied<=row.ranked);
    // Two medians need three ranked repeats from each model. With eight
    // ranked repeats, each model necessarily provided at least three.
    const pair=row.middle;
    if(pair===null) check(row.ranked<=7);
    else {
      check(row.ranked>=6 && Array.isArray(pair) && pair.length===2 && pair[0]<=pair[1]
        && pair.every(n=>Number.isInteger(n) && n>=1 && n<=rows.length));
      // A last-place position cannot be in a tie under competition ranking.
      check(row.ranked-row.tied >= pair.filter(p=>p===rows.length).length);
    }
    sumTies+=row.tied;
    maxTies=Math.max(maxTies,row.tied);
    if(index>0) check(compare(rows[index-1],row)<0);
  }
  check(sumTies>=2*maxTies);
}

function validated(evidence:Evidence,roundBytes:string,impactBytes:string,synthetic:boolean):ImpactDisplay {
  const {candidate,version,publications,steps}=evidence;
  check(candidate===(synthetic?'ORIGINS-9999':'ORIGINS-001') && steps.length===6);
  if(synthetic) check(version==='synthetic');
  else check(typeof version==='string' && version.trim().length
    && recordSha256(recordJson({publications,steps}))===evidence.dossierSha256);
  const impact=canonical(impactBytes) as ImpactDisplay;
  exact(impact,['version','roundId','evidenceSha256','roundSha256','steps']);
  check(impact.version==='origins-impact-v1' && Array.isArray(impact.steps) && impact.steps.length===6);
  const {manifest}=analyseRound(canonical(roundBytes));
  check(manifest.models.length===2 && manifest.repeats===5 && manifest.candidateId===candidate
    && manifest.evidenceSha256===recordSha256(recordJson(evidence)) && impact.evidenceSha256===manifest.evidenceSha256
    && impact.roundId===manifest.roundId && impact.roundSha256===recordSha256(roundBytes));

  const questions:ReviewQuestion[]=steps.map((step,i)=>{
    const block=impact.steps[i], top=String(i+1);
    exact(block,['question','claims','findings']);
    check(step.step===i+1 && block.question==='step-'+top && step.claims.length>=2);
    const ids=step.claims.map(c=>c.id);
    check(ids.includes(top) && new Set(ids).size===ids.length);
    exact(block.findings,ids);
    group(block.claims,new Map(ids.filter(id=>id!==top).map(id=>[id,undefined])));
    const evidenceRefs:string[]=[];
    for(const c of step.claims) {
      check(typeof c.id==='string' && (c.id===top || (c.id.startsWith(top+'.') && /^[1-6]\.[1-9]\d*$/.test(c.id)))
        && c.scope===(c.id===top?'step':'point'));
      const sides=new Map<string,string>();
      // A historic E identifier can belong to another step. Use its current claim.
      for(const key of ['for','against','notes'] as const){
        const allowed=key==='for'?['For']:key==='against'?['Against']:['Context','Limit','Untested'];
        for(const finding of c[key]){
          check(allowed.includes(finding.position));
          sides.set(finding.ref,finding.position);
          evidenceRefs.push(finding.ref);
        }
      }
      group(block.findings[c.id],sides);
    }
    return {id:('step-'+top) as ReviewQuestion['id'],text:step.claims.find(c=>c.id===top)!.claim,evidenceRefs};
  });
  questions.push({id:'overall',text:synthetic?'Synthetic overall endpoint.':overallProposition,
    evidenceRefs:questions.flatMap(q=>q.evidenceRefs),...(synthetic?{}:{scopeNote:overallScope(questions)})});
  check(recordJson(questions)===recordJson(manifest.questions)
    && recordSha256(recordJson(questions))===manifest.questionsSha256);
  return impact;
}

// Any failed check leaves the human evidence visible without rank annotations.
export function selectImpact(evidence:Evidence,roundBytes:string,release:ImpactRelease|null):ImpactDisplay|null {
  try {
    if(release?.release_authorized!==true)return null;
    exact(release,['release_authorized','impactBytes','impactSha256','roundSha256','evidenceSha256']);
    check(recordSha256(release.impactBytes)===release.impactSha256
      && recordSha256(roundBytes)===release.roundSha256
      && recordSha256(recordJson(evidence))===release.evidenceSha256);
    return validated(evidence,roundBytes,release.impactBytes,false);
  } catch { return null; }
}

// Only invented ORIGINS-9999 data can pass this rehearsal entry point.
export function checkSyntheticImpact(evidence:Evidence,roundBytes:string,impactBytes:string):ImpactDisplay {
  return validated(evidence,roundBytes,impactBytes,true);
}

export function formatImpact(row:ImpactRow):string {
  const ranks=row.middle?[...new Set(row.middle)].map(n=>'#'+n).join(' / '):'';
  const coverage=row.ranked+' of '+row.of+' ranked';
  const ties=row.tied?'Tied in '+row.tied+' '+(row.tied===1?'review':'reviews'):'';
  return [ranks,coverage,ties].filter(Boolean).join(' · ');
}

// Stable ID lookup for both consumers. No reviewer text, receipts or votes.
export function lookupImpact(display:ImpactDisplay|null,id:string) {
  for(const step of display?.steps??[]) {
    const claim=step.claims.find(c=>c.id===id);
    if(claim)return {question:step.question,claimId:id,row:claim,label:formatImpact(claim)};
    for(const [claimId,rows] of Object.entries(step.findings)){
      const finding=rows.find(f=>f.id===id);
      if(finding)return {question:step.question,claimId,row:finding,label:formatImpact(finding)};
    }
  }
  return null;
}
