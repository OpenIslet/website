import {dossier,type Side} from './origins-dossier.ts';
import {findingsByStep,counter} from './origins-findings.ts';
import {additions,withQualification} from './origins-v2-findings.ts';
import {claimIndex} from './origins-claim-index.ts';

export type Finding = Side & {key:string;ref:string;anchor:string;original:string};
export type Claim = {id:string;claim:string;for:Finding[];against:Finding[];notes:Finding[];related:string[]};
const source=new Map<string,Side>();
const add=(id:string,side:Side)=>{
  if(source.has(id)||!side.text.trim()||!side.sources.length||side.sources.some(ref=>
      !ref?.label.trim()||!(/^(?:https:\/\/[^\s]+|\/research\/[a-z0-9-]+(?:#[a-z0-9-]+)?)$/.test(ref.href))))throw Error('Check source '+id);
  source.set(id,withQualification(id,side));
};
for(const s of dossier){
  for(const p of s.points){
    add(s.step+'.'+p.point+'L',p.left);
    add(s.step+'.'+p.point+'R',p.right);
  }
  for(const t of findingsByStep[s.step-1])for(const r of t.rows){
    const shared={heading:t.title,full:''};
    const left=(r.leftRefs ?? r.refs).map(i=>t.sources[i]);
    const right=(r.rightRefs ?? r.refs).map(i=>t.sources[i]);
    add(s.step+'.'+r.point+'L',{...shared,position:r.position,text:r.left,sources:left});
    add(s.step+'.'+r.point+'R',{...shared,position:counter(r.kind,r.position),text:r.right,sources:right});
  }
}
for (const [id,side] of Object.entries(additions)) add(id,side);
// Retain legacy point URLs when an older label no longer describes the evidence.
export const previousPointAnchors:Readonly<Record<string,string>> = {
  "2.56b": "ORIGINS-001-point-2-56-against",
  "2.68b": "ORIGINS-001-point-2-68-against",
  "2.8b": "ORIGINS-001-point-2-8-against",
  "2.15b": "ORIGINS-001-point-2-15-against",
  "2.2b": "ORIGINS-001-point-2-2-against",
  "2.20b": "ORIGINS-001-point-2-20-against",
  "2.21b": "ORIGINS-001-point-2-21-against",
  "2.22b": "ORIGINS-001-point-2-22-against",
  "2.28b": "ORIGINS-001-point-2-28-against",
  "2.29b": "ORIGINS-001-point-2-29-against",
  "2.4b": "ORIGINS-001-point-2-4-against",
  "2.5b": "ORIGINS-001-point-2-5-against",
  "2.48b": "ORIGINS-001-point-2-48-against",
  "2.43b": "ORIGINS-001-point-2-43-against"
};

// Current notes may describe limitations even if originally listed as background.
const noteKinds:Readonly<Record<string,'Limit'|'Untested'|'Context'>> = {
  "1.16b": "Limit",
  "3.1b": "Limit",
  "3.12b": "Limit",
  "5.3a": "Limit",
  "5.13a": "Limit",
  "5.13b": "Limit",
  "6.3b": "Limit",
  "6.9b": "Limit",
  "6.12b": "Limit"
};
const seen=new Set<string>();
export const claims:Claim[]=claimIndex.map(g=>{
  if(!/^[1-6](?:\.[1-9]\d?)?$/.test(g.id)||seen.has(g.id)||!g.claim.trim())throw Error('Check claim '+g.id);
  seen.add(g.id);
  const read=(kind:'for'|'against'|'notes')=>g[kind].map(key=>{
    const v=source.get(key);
    if(!v)throw Error('Unknown or repeated source '+key);
    source.delete(key);
    const position:Side['position']=kind==='for'?'For':kind==='against'?'Against':v.position==='Untested'?'Untested':v.position==='Limit'?'Limit':'Context';
    const stem=key.slice(0,-1).replace('.','-');
    const ref=key.slice(0,-1)+(key.endsWith('L')?'a':'b');
    const current=kind==='notes' ? (noteKinds[ref] ?? position) : position;
    const anchor='ORIGINS-001-finding-'+ref.replace('.','-');
    // Only paired observations had links before finding IDs were introduced.
    const original=Object.hasOwn(additions,key) ? anchor : 'ORIGINS-001-point-'+stem+'-'+v.position.toLowerCase();
    return {...v,key,original,ref,anchor,position:current};
  });
  return {...g,for:read('for'),against:read('against'),notes:read('notes')};
});
if(source.size||claims.some(c=>c.related.some(id=>!seen.has(id))))throw Error('Check unassigned findings and related claims');
