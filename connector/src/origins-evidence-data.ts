// Read the same editorial records as the website. Never fetch a user-supplied
// source, a discussion or a draft while answering a read-only evidence request.
import { dossier, type EvidenceStep } from '../../src/data/origins-dossier';
import { withQualification } from '../../src/data/origins-v2-findings';
import { findingsByStep, counter } from '../../src/data/origins-findings';
export { publications } from '../../src/data/origins-publications';

export const evidence: EvidenceStep[] = dossier.map((step,index) => ({
  ...step,
  points: step.points.concat(findingsByStep[index].flatMap(topic => topic.rows.map(row => {
    const side = (refs:number[]) => ({heading:topic.title, full:'', sources:refs.map(ref=>topic.sources[ref])});
    return {
      point:row.point,
      left:withQualification(step.step+'.'+row.point+'L',{...side(row.leftRefs ?? row.refs),position:row.position,text:row.left}),
      right:withQualification(step.step+'.'+row.point+'R',{...side(row.rightRefs ?? row.refs),position:counter(row.kind,row.position),text:row.right})
    };
  }))),
}));
