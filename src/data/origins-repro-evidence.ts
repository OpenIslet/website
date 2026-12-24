// Used only during the static site build, in the connector's server runtime
// (nodejs_compat) and by the offline runner. No application data is imported.
import {createHash} from 'node:crypto';

type Citation = { label:string; href:string };
type EvidenceFinding = {
  ref:string;
  position:string;
  text:string;
  full:string;
  sources:readonly Citation[];
};
type EvidenceClaim = {
  id:string;
  claim:string;
  for:readonly EvidenceFinding[];
  against:readonly EvidenceFinding[];
  notes:readonly EvidenceFinding[];
  related:readonly string[];
};
export type EvidenceSource = {
  dossier:readonly {
    step:number;
    name:string;
    question:string;
    reuse:string;
    methods:readonly { title:string; text:string; items:readonly string[] }[];
  }[];
  publications:readonly Citation[];
  claims:readonly EvidenceClaim[];
  claimNotes?:Readonly<Record<string,{text:string;refs:readonly Citation[]}>>;
};

// These are exactly the UTF-8 bytes used by the runner, including the final LF.
export const recordJson=(value:unknown):string=>JSON.stringify(value,null,2)+'\n';
export const recordSha256=(bytes:string):string=>createHash('sha256').update(bytes,'utf8').digest('hex');

// Explicitly list every field in the evidence packet. Editorial predictions,
// past grades and presentation state never enter a blind review.
export function projectEvidence({dossier,publications,claims,claimNotes={}}:EvidenceSource, version:string) {
  const cite=({label,href}:Citation)=>({label,href});
  const side=({ref,position,text,full,sources}:EvidenceFinding)=>({
    ref:'E'+ref,position,text,full,sources:sources.map(cite)
  });
  for(const id of Object.keys(claimNotes)){
    if(!claims.some(c=>c.id===id))throw new Error('Unassigned scope note');
  }
  const steps=dossier.map(({step,name,question,reuse,methods})=>({
    step,name,question,reuse,methods:methods.map(({title,text,items})=>({title,text,items:[...items]})),
    claims:claims.filter(c=>c.id.split('.')[0]===String(step)).map(c=>({
      id:c.id,claim:c.claim,scope:c.id.includes('.')?'point':'step',
      ...(Object.hasOwn(claimNotes,c.id)?{scopeNote:{text:claimNotes[c.id].text,refs:claimNotes[c.id].refs.map(cite)}}:{}),
      for:c.for.map(side),against:c.against.map(side),notes:c.notes.map(side),related:[...c.related]
    }))
  }));
  const ordered=steps.flatMap(s=>s.claims);
  if(ordered.length!==claims.length || ordered.some((c,i)=>c.id!==claims[i].id)){
    throw new Error('Unassigned or out-of-order claims');
  }
  const records={publications:publications.map(cite),steps};
  return {candidate:'ORIGINS-001',version,dossierSha256:recordSha256(recordJson(records)),...records};
}
