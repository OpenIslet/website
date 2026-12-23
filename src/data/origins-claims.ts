import {dossier,type Side} from './origins-dossier.ts';
import {findingsByStep,counter} from './origins-findings.ts';
import {claimIndex} from './origins-claim-index.ts';

export type Finding = Side & {key:string;ref:string;anchor:string;original:string};
export type Claim = {id:string;claim:string;for:Finding[];against:Finding[];notes:Finding[];related:string[]};
const source=new Map<string,Side>();
const add=(id:string,side:Side)=>{
  if(source.has(id)||!side.text.trim()||!side.sources.length||side.sources.some(ref=>
      !ref?.label.trim()||!(/^(?:https:\/\/[^\s]+|\/research\/[a-z0-9-]+(?:#[a-z0-9-]+)?)$/.test(ref.href))))throw Error('Check source '+id);
  source.set(id,side);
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
    const original='ORIGINS-001-point-'+stem+'-'+v.position.toLowerCase();
    const ref=key.slice(0,-1)+(key.endsWith('L')?'a':'b');
    return {...v,key,original,ref,anchor:'ORIGINS-001-finding-'+ref.replace('.','-'),position};
  });
  return {...g,for:read('for'),against:read('against'),notes:read('notes')};
});
if(source.size||claims.some(c=>c.related.some(id=>!seen.has(id))))throw Error('Check unassigned findings and related claims');
