// Read only the curated candidate data used by the website. There is no
// draft, submission, account or queue dependency in these lookups.
import { z } from 'zod';
import { repeatLookup, repeatReview } from './origins-repeat';
import { md, problem, type Answer } from './core/answer';
import { evidence, publications } from './origins-evidence-data';
import { canonicalClaimId, methodNumber } from '../../src/data/origins-reference';
import { claims } from '../../src/data/origins-claims';
import { summaries, claimNotes, evidenceHref } from '../../src/data/origins-summaries';

export const originsLookupSchema = z.strictObject({
  review: repeatLookup.optional(),
  step: z.number().int().min(1).max(6).optional().describe('ORIGINS-001 step. Omit all fields for the proposal form and six-step index.'),
  claim: z.string().max(6).regex(/^[1-6](?:\.[1-9][0-9]{0,3})?$/).optional().describe('Use alone for a complete claim, e.g. "2.1". Use "2" for findings that address the wider step.'),
  finding: z.string().max(8).regex(/^E[1-6]\.[1-9][0-9]{0,3}[ab]$/).optional().describe('Use alone for a finding and the complete claim it bears on, e.g. "E2.1a".'),
  point: z.string().max(6).regex(/^[1-6]\.[1-9][0-9]{0,3}$/).optional().describe('Legacy source number, e.g. "2.1". Retrieves the original references, which may concern different claims.'),
  view: z.enum(['claims','summary','points','methods']).optional().describe('With step, use claims (default) for one complete claim per page, summary for a cited overview, methods for data and methods, or points for legacy source numbers.'),
  page: z.number().int().min(1).max(9999).optional().describe('With step, read one claim or six legacy source rows per page. Starts at 1. Omit for summary or methods.'),
});

const candidate = 'ORIGINS-001';
const pageSize = 6;
// Preserve old source links while pointing readers to the current claim and
// its classification. The original side may now apply to a different claim.
const locations = claims.flatMap(c=>[...c.for,...c.against,...c.notes].map(f=>({
  id:c.id, ref:f.ref, anchor:f.anchor, position:f.position, original:f.original,
})));
const locationByOriginal = new Map(locations.map(f=>[f.original,f]));
// The first digit in an E ID is historical. Use its actual claim for step scope.
const locationByRef = new Map(locations.map(f=>['E'+f.ref,f]));
const legacyNotice = 'Legacy source references. Two entries on one row may address different claims. Use the claims view to see what each finding supports or challenges.';
const claimRecords = (step:number) => claims.filter(c=>c.id.startsWith(step+'.')).concat(claims.filter(c=>c.id===String(step)));
type Source = { label: string; href: string };
type Side = (typeof evidence)[number]['points'][number]['left'];
const citations = (sources: Source[]) => sources.map(s => md.link(s.label,s.href)).join(' · ');

export function originsEvidence(site: string, input: z.infer<typeof originsLookupSchema>): Answer {
  if (input.review!==undefined) {
    if (Object.entries(input).some(([key,value])=>key!=='review' && value!==undefined)) {
      return problem('Use review on its own.', ['Keep review lookups separate from evidence requests.']);
    }
    return repeatReview(site,input.review);
  }
  const pageUrl = site + '/t1d-origins';
  const claimUrl = (id:string) => pageUrl+'#'+candidate+'-claim-'+id.replace('.','-');
  const url = (step: number) => pageUrl + '#' + candidate + '-step-' + step;
  const source = ({label,href}: Source) => ({label, href: href.startsWith('#') ? pageUrl+href : href.startsWith('/') ? site+href : href});
  const {step,claim,point,finding,page,view} = input;
  const match = finding ? locationByRef.get(finding) : undefined;
  const requestedClaim = match?.id ?? (claim ? canonicalClaimId(claim) : undefined);
  const n = step ?? Number((requestedClaim ?? point)?.split('.')[0]);
  const entry = evidence.find(e => e.step === n);
  const invalid = () => problem('Choose an available ORIGINS-001 claim, legacy source or step.', [
    'Omit all arguments for the index. Use a step from 1 to 6 and an available page with view="claims".',
    'Use claim, finding or point alone. For a step overview or data and methods, use step with view="summary" or view="methods".',
  ]);
  const singles = [claim,point,finding].filter(v=>v!==undefined).length;
  if (!entry || (finding && !match) || singles>1 ||
      (singles && (step!==undefined || page!==undefined || view!==undefined)) ||
      ((view==='methods' || view==='summary') && page!==undefined)) return invalid();
  const overview = {
    candidate, step:entry.step, name:entry.name, status:entry.status, url:url(entry.step),
    question:entry.question, summary:entry.summary, basis:entry.basis, reuse:entry.reuse, gap:entry.gap, review:entry.review,
  };
  const intro = [
    md.link(candidate+' · Step '+entry.step+' · '+entry.name,overview.url)+' — '+entry.status,
    '**Scope note.** '+entry.review,
    entry.question,entry.summary,entry.basis,entry.reuse,'**Open question**  '+entry.gap,
  ];
  if (view==='summary') {
    const stepSummary=summaries.find(s=>s.step===n)!;
    const methodsUrl=overview.url+'-methods';
    const paragraph=({text,refs}:{text:string;refs:string[]})=>({
      text,sources:refs.map(ref=>({label:ref==='methods'?'Methods':ref,href:pageUrl+evidenceHref(ref,n)})),
    });
    const paragraphs=stepSummary.paragraphs.map(paragraph);
    const context=paragraph(stepSummary.context);
    const register=claimRecords(n).map(c=>({id:c.id,claim:c.claim,url:claimUrl(c.id)}));
    const show=(p:ReturnType<typeof paragraph>)=>p.text+' '+citations(p.sources);
    return {
      summary:candidate+' · '+entry.name+' · Evidence summary',
      body:[
        intro[0],entry.question,...paragraphs.map(show),
        md.h(3,'Scope of the evidence'),show(context),intro[1],entry.reuse,'**Open question**  '+entry.gap,
        md.link('Data and methods',methodsUrl),
        md.h(3,'Claims and wider-step evidence'),
        md.bullets(register.map(c=>md.link(c.id,c.url)+' · '+c.claim)),
        'Use claim with a listed ID or finding with an E ID to read the complete comparison.',
      ].join('\n\n'),
      data:{evidence:{...overview,view:'summary',paragraphs,context,methods_url:methodsUrl,register}},
    };
  }
  if (view==='methods') {
    const papers = publications.map(source);
    const methodsUrl = overview.url+'-methods';
    const methodUrls = entry.methods.map((_,i)=>methodsUrl+'-'+methodNumber(entry.step,i));
    const sections = entry.methods.map((m,i)=>[md.h(3,md.link(m.title,methodUrls[i])),m.text,md.bullets(m.items)].filter(Boolean).join('\n'));
    return {
      summary: candidate+' · '+entry.name+' · Data and methods',
      body:[...intro,md.link('Data and methods',methodsUrl),...sections,citations(papers)].join('\n\n'),
      data:{evidence:{...overview,view:'methods',methods_url:methodsUrl,method_urls:methodUrls,methods:entry.methods,publications:papers}},
    };
  }

  const current = page ?? 1;
  if (requestedClaim || (!point && (view===undefined || view==='claims'))) {
    // One entire record per page keeps the evidence and all qualifications together.
    // A whole-step record is separate from every narrower claim.
    const records=claimRecords(entry.step);
    const record=requestedClaim ? records.find(c=>c.id===requestedClaim) : records[current-1];
    if (!record) return invalid();
    const scope=record.id.includes('.') ? 'claim' : 'step';
    const presentFinding=(f: (typeof record.for)[number]) => ({
      key:f.key, ref:f.ref, label:'E'+f.ref, position:f.position, anchor:f.anchor, url:pageUrl+'#'+f.anchor,
      heading:f.heading, text:f.text, full:f.full, sources:f.sources.map(source),
    });
    const note=claimNotes[record.id];
    const clarification=note ? {text:note.text,sources:note.refs.map(source)} : undefined;
    const item={
      id:record.id, claim:record.claim, scope,
      ...(clarification ? {clarification} : {}),
      url:claimUrl(record.id), related:record.related,
      for:record.for.map(presentFinding), against:record.against.map(presentFinding),
      notes:record.notes.map(presentFinding),
    };
    const section=(name:string,items:typeof item.for) => [
      md.h(3,name),
      ...(items.length ? items.map(f=>[
        md.link(f.label,f.url)+' · '+f.position+' · **'+f.heading+'**',
        f.text,f.full,citations(f.sources),
      ].filter(Boolean).join('\n\n')) : ['None recorded.']),
    ].join('\n\n');
    const next=!requestedClaim && current<records.length ? {step:entry.step,view:'claims',page:current+1} : null;
    const title=scope==='claim' ? 'Claim '+item.id : 'Wider step '+item.id;
    return {
      summary:candidate+' · '+title+' · '+item.claim,
      body:[
        ...intro,md.link(title,item.url)+' · '+item.claim,
        ...(match ? [md.link('E'+match.ref,pageUrl+'#'+match.anchor)+' · '+match.position+' · '+title] : []),
        ...(clarification ? [clarification.text+' '+citations(clarification.sources)] : []),
        scope==='step' ? 'These findings concern the whole step. Keep them separate from any narrower claim.'
          : 'An empty side means no evidence is listed there. It does not settle the claim.',
        section('For',item.for),section('Against',item.against),section('Context, limits and gaps',item.notes),
        ...(item.related.length ? ['Related claims · '+item.related.map(id=>md.link(id,claimUrl(id))).join(' · ')] : []),
        ...(next ? ['Next record `'+JSON.stringify(next)+'`.'] : []),
      ].join('\n\n'),
      data:{evidence:{...overview,view:'claims',claims:[item],
        ...(finding ? {requested_finding:finding} : {}),
        ...(!requestedClaim ? {page:current,pages:records.length,next} : {})}},
    };
  }

  // Keep old point links readable without treating the two source slots as an argument.
  const expanded = (p: (typeof entry.points)[number]) => p.left.full || p.right.full;
  const start = (current-1)*pageSize;
  const id = (value: number) => entry.step+'.'+value;
  const selected = point ? entry.points.filter(p => id(p.point)===point) : entry.points.slice(start,start+pageSize);
  if (!selected.length) return invalid();
  const present = (number: number, side: Side) => {
    const anchor=candidate+'-point-'+entry.step+'-'+number+'-'+side.position.toLowerCase();
    const location=locationByOriginal.get(anchor)!;
    return {
      label:id(number)+' '+side.position, position:side.position, url:pageUrl+'#'+anchor,
      current:{label:'E'+location.ref,position:location.position,url:pageUrl+'#'+location.anchor,
        claim_id:location.id,claim_url:claimUrl(location.id)},
      heading:side.heading, text:side.text,
      ...(point && side.full ? {full:side.full} : {}),
      sources:side.sources.map(source),
    };
  };
  const points = selected.map(p => ({point:id(p.point),left:present(p.point,p.left),right:present(p.point,p.right)}));
  const example=selected.find(expanded);
  const pages = Math.ceil(entry.points.length/pageSize);
  const next = !point && current<pages ? {step:entry.step,view:'points',page:current+1} : null;
  const sides = points.flatMap(p => [p.left,p.right]).map(side => [
    md.link(side.current.label,side.current.url)+' · '+side.current.position+' · '+
      md.link((side.current.claim_id.includes('.')?'Claim ':'Wider step ')+side.current.claim_id,side.current.claim_url),
    '**'+side.heading+'**',side.text,side.full,citations(side.sources),
    md.link('Legacy reference '+side.label,side.url),
  ].filter(Boolean).join('\n\n'));
  return {
    summary: candidate+' · '+entry.name+' · '+(point ? 'Legacy source '+point : 'Legacy sources · Page '+current+' of '+pages),
    body:[
      ...intro,legacyNotice,...sides,
      ...(!point && example ? ['For full wording, request a single legacy source by number, for example "'+id(example.point)+'".'] : []),
      ...(next ? ['More legacy sources available. Next call `'+JSON.stringify(next)+'`.'] : []),
      'Use step '+entry.step+' and view="methods" to read the data and methods.',
    ].join('\n\n'),
    data:{evidence:{...overview,view:'points',legacy:true,scope_note:legacyNotice,points,total_points:entry.points.length,
      ...(!point ? {page:current,pages,next} : {})}},
  };
}

export function originsIndex(site: string) {
  const steps = evidence.map(e => ({
    step:e.step,name:e.name,status:e.status,basis:e.basis,gap:e.gap,reuse:e.reuse,total_points:e.points.length,
    claim_ids:claimRecords(e.step).filter(c=>c.id.includes('.')).map(c=>c.id),wider_step:String(e.step),
    url:site+'/t1d-origins#'+candidate+'-step-'+e.step,
  }));
  return {
    body:[
      md.h(2,candidate+' · Existing candidate'),
      'Each claim has its own supporting findings, contrary findings and notes. Keep wider-step findings separate. The Islet-1 blueprint version describes a different project.',
      md.bullets(steps.map(s=>md.link(s.step+'. '+s.name,s.url)+' · '+s.status+'. '+s.gap)),
      'Use step=2 with view="summary" for a cited overview, view="claims" to page through comparisons or view="methods" for data and methods. Call get_origins_proposal_template with claim="2.1" for a specific claim, claim="2" for the wider step or finding="E2.1a" to see a finding in context. Use point="2.1" only for legacy source references.',
    ].join('\n'),
    data:{candidate,steps},
  };
}
