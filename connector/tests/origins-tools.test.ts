// Exercise the actual remote Worker transport and both IIP connector identity states.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type World, callTool, installWorld, makeWorld, req, restore, signIn } from './queue-fakes';
import { originsTemplate } from '../src/origins-tools';
import { evidence, publications } from '../src/origins-evidence-data';
import { claims } from '../../src/data/origins-claims';
import { summaries, claimNotes } from '../../src/data/origins-summaries';
import { originsTarget } from '../../src/data/origins-reference';
vi.mock('agents/mcp', async()=>import('agents/mcp/server'));

const fields={title:'An example for review',summary:'Summary fixture',steps:'Example only',test:'A counterexample',links:['https://example.org/a']};
const origin='https://openislet.org';
const name='prepare_origins_proposal';
const input={...fields,consent_to_stage:true};
let w:World;
beforeEach(async()=>{
  w=await makeWorld({DISCUSSION_OPEN:'true',ORIGINS_MCP_OPEN:'true'});
  installWorld(w);
});
afterEach(restore);

describe('MCP Origins route',()=>{
  it('shows the template without writing or requiring sign-in',async()=>{
    const r=await callTool(w,'get_origins_proposal_template',{});
    const info=r.result!.structuredContent!;
    expect(info.draft_links_enabled).toBe(true);
    expect(info.form).toBe(origin+'/t1d-origins#propose');
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  });
  it.each([false,true])('only the author can finish even with connector sign-in = %s',async (signedIn)=>{
    const token=signedIn?(await signIn(w,{id:1234,login:'test-octocat'})).accessToken:undefined;
    const r=await callTool(w,name,input,{token});
    expect(r.result?.isError,JSON.stringify(r.result?.content)).toBeFalsy();
    const info=r.result!.structuredContent!;
    expect(info.submitted).toBe(false);
    expect(info.expires_in_seconds).toBe(1800);
    const url=new URL(info.review_url);
    expect(url.origin+url.pathname+url.search).toBe(origin+'/t1d-origins');
    expect(url.hash).toMatch(/^#ocp-draft=[a-zA-Z0-9_-]{43}$/);
    const key=url.hash.split('=')[1];
    const fetchLink=()=>w.call(req('/api/origins/draft',{origin,json:{key}}));
    const response=await fetchLink();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({draft:fields});
    w.clock.advance(1801);
    expect((await fetchLink()).status).toBe(404);
    expect(JSON.stringify(w.logs)).not.toContain(key);
    expect(JSON.stringify(w.logs)).not.toContain(fields.summary);
    expect(w.github.issues).toHaveLength(0);
  });
  it('keeps the draft out of the IIP path when transfer is disabled',async()=>{
    w.env.ORIGINS_MCP_OPEN='false';
    const {result}=await callTool(w,name,input);
    expect(result?.isError).toBe(true);
    expect(result?.structuredContent).toMatchObject({submitted:false,error:'draft_unavailable'});
    expect((await w.call(req('/api/origins/draft',{origin,json:{key:'a'.repeat(43)}}))).status).toBe(503);
    expect(w.kv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  });
  it('explains bad fields without echoing them or charging a transfer',async()=>{
    const {result}=await callTool(w,name,{...input,title:'OCP-99 Hidden example'});
    expect(result?.isError).toBe(true);
    expect(result?.structuredContent).toMatchObject({submitted:false,error:'invalid_draft'});
    expect(result?.content[0].text).toContain('fields');
    expect(JSON.stringify([result,w.logs])).not.toContain('Hidden example');
    expect(w.kv.writeCount).toBe(0);
  });
  it('reports the configured hourly limit and the time until the next window',async()=>{
    w.env.IP_LIMIT_MULTIPLIER='2';
    await callTool(w,name,input);
    const key=w.kv.keys().find(k=>k.startsWith('rl:origins:stage:'))!;
    w.kv.data.get(key)!.value='199';
    expect((await callTool(w,name,input)).result?.isError).toBeFalsy();
    const {result}=await callTool(w,name,input);
    expect(result?.isError).toBe(true);
    expect(result?.structuredContent).toMatchObject({submitted:false,error:'rate_limited',retry_after_seconds:1800});
    expect(result?.content[0].text).toContain('30 minutes');
    expect(JSON.stringify([result,w.logs])).not.toContain(key);
    w.clock.advance(1800);
    expect((await callTool(w,name,input)).result?.isError).toBeFalsy();
  });
  it('reports a transfer outage without exposing the draft or storage error',async()=>{
    w.kv.failPuts={match:/^origins:draft:/,times:1};
    const {result}=await callTool(w,name,input);
    expect(result?.isError).toBe(true);
    expect(result?.structuredContent).toMatchObject({submitted:false,error:'draft_unavailable'});
    expect(result?.content[0].text).toContain('unavailable');
    for (const secret of ['KV PUT failed',input.summary,'#ocp-draft=']) {
      expect(JSON.stringify([result,w.logs])).not.toContain(secret);
    }
    expect(w.github.issues).toHaveLength(0);
  });
  it('reports an unreadable counter as an outage rather than a wait time',async()=>{
    await callTool(w,name,input);
    const key=w.kv.keys().find(k=>k.startsWith('rl:origins:stage:'))!;
    w.kv.data.get(key)!.value='damaged counter detail';
    const {result}=await callTool(w,name,input);
    expect(result?.structuredContent).toMatchObject({submitted:false,error:'draft_unavailable'});
    expect(result?.structuredContent).not.toHaveProperty('retry_after_seconds');
    expect(JSON.stringify([result,w.logs])).not.toContain('damaged counter detail');
  });
  it('refuses implied consent, posting instructions and identity fields',async()=>{
    for (const args of [fields,{...input,consent_to_stage:false},{...input,orcid:'forged'},
        {...input,summary:'\n/openislet share CC-BY-4.0'},{...input,confirmed:true},{...input,expectedLogin:'someone'}]) {
      const result=await callTool(w,name,args);
      expect(result.message.error || result.result?.isError).toBeTruthy();
    }
    expect(w.kv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  });
});

describe('read-only evidence in the Origins proposal template',()=>{
  const read = 'get_origins_proposal_template';
  const base = origin+'/t1d-origins#ORIGINS-001-';
  it('keeps the form and offers an optional outline without imposing six steps on new proposals',async()=>{
    const {result} = await callTool(w,read,{});
    const info = result!.structuredContent!;
    expect(info.step_outline).toMatchObject({optional:true,field:'steps'});
    expect(info.step_outline.comparison.independence).toContain('shared samples');
    expect(info.fields).toEqual({title:120,summary:1500,steps:6000,links:{min:1,max:4,each:500},test:3000});
    expect(info.evidence.steps.map((s:{step:number})=>s.step)).toEqual([1,2,3,4,5,6]);
    for (const step of evidence) expect(result!.content[0].text).toContain(step.gap);
    expect(result!.content[0].text).toContain('1.1 Against');
    expect(result!.content[0].text).toContain('1.1 Notes');
    expect(result!.content[0].text).toContain('claim="2.1"');
    expect(info.step_outline.comparison.notes).toContain('Missing evidence alone');
    expect(info.step_outline.comparison.challenge).toContain('none, one or many');
    expect(info.evidence.steps[1].claim_ids).toContain('2.1');
    expect(info.evidence.steps[1].wider_step).toBe('2');
    expect(result!.content[0].text).toContain('point="2.1"');
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  });

  it('keeps both numbered links and sources through an author-approved draft transfer',async()=>{
    const {result}=await callTool(w,read,{point:'2.1'});
    const pair=result!.structuredContent!.evidence.points[0];
    const links=[pair.left.url,pair.right.url];
    expect(links).toEqual([base+'point-2-1-for',base+'point-2-1-against']);
    const text=result!.content[0].text;
    for(const side of [pair.left,pair.right]) {
      expect(text).toContain(side.url);
      expect(text).toContain(side.full);
      expect(side.sources.length).toBeGreaterThan(0);
      for (const source of side.sources) expect(text).toContain(source.href);
    }
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
    const draft={...fields,steps:'1.1 For — see [1]. 1.1 Limit — see [2].',links};
    const prepared=await callTool(w,name,{...draft,consent_to_stage:true});
    const info=prepared.result!.structuredContent!;
    expect(info.submitted).toBe(false);
    const key=new URL(info.review_url).hash.split('=')[1];
    const response=await w.call(req('/api/origins/draft',{origin,json:{key}}));
    expect(await response.json()).toEqual({draft});
    expect(w.github.issues).toHaveLength(0);
  });

  it('pages legacy source rows and returns methods while staging is disabled',async()=>{
    w.env.ORIGINS_MCP_OPEN='false';
    for (const step of evidence) {
      const index=await callTool(w,read,{step:step.step,view:'points'});
      const payload=index.result!.structuredContent!.evidence;
      expect(payload).toMatchObject({step:step.step,page:1,basis:step.basis,gap:step.gap,reuse:step.reuse,review:step.review});
      expect(payload.points.length).toBeLessThanOrEqual(6);
      const found:string[]=[];
      let page=payload;
      for (let i=1; i<=payload.pages; i++) {
        expect(page.page).toBe(i);
        for (const point of page.points) found.push(point.point);
        if(i===payload.pages) expect(page.next).toBeNull();
        else {
          expect(page.next).toEqual({step:step.step,view:'points',page:i+1});
          page=(await callTool(w,read,page.next)).result!.structuredContent!.evidence;
        }
      }
      expect(found).toEqual(step.points.map(p=>step.step+'.'+p.point));
      const {result}=await callTool(w,read,{step:step.step,view:'methods'});
      const data=result!.structuredContent!.evidence;
      expect(data.methods).toEqual(step.methods);
      expect(data.methods_url).toBe(base+'step-'+step.step+'-methods');
      expect(data.method_urls).toEqual(step.methods.map((_,n)=>data.methods_url+'-'+(step.step===6&&n===2?4:n+1)));
      for (const href of data.method_urls) expect(result!.content[0].text).toContain(href);
      expect(data.publications).toContainEqual({
        label:'Research repository',href:'https://github.com/OpenIslet/t1d-origins'
      });
      expect(data.publications.map((s:{href:string})=>s.href)).toEqual(publications.map(s=>new URL(s.href,origin).href));
      expect(result!.content[0].text).toContain(step.review);
      expect(result!.content[0].text).not.toContain('[Cut here');
    }
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  });

  it('keeps all numbered comparisons aligned with both website anchors and their exact sources',()=>{
    const urls=new Set<string>();
    const byOriginal = new Map(claims.flatMap(c=>
      [...c.for,...c.against,...c.notes].map(f=>[f.original,f] as const)
    ));
    const site='https://staging.openislet.org';
    for (const step of evidence) for (const pair of step.points) {
      const point=step.step+'.'+pair.point;
      const answer=originsTemplate(site,false,{point});
      const data=answer.data.evidence as {points:Array<{left:{url:string};right:{url:string}}>};
      expect(data.points).toHaveLength(1);
      for (const key of ['left','right'] as const) {
        const expected=pair[key], side=data.points[0][key];
        const id=originsTarget('ORIGINS-001 · '+point+' '+expected.position+' · '+expected.heading);
        expect(id).toBeTruthy();
        expect(side.url).toBe(site+'/t1d-origins#'+id);
        expect(expected.sources).toEqual(byOriginal.get(id!)?.sources);
        expect(urls.has(side.url)).toBe(false);
        urls.add(side.url);
        expect(side).toMatchObject({
          text:expected.text,position:expected.position,
          sources:expected.sources.map(s=>({label:s.label,href:s.href.startsWith('/')?site+s.href:s.href})),
        });
        if(expected.full) expect(side).toMatchObject({full:expected.full});
        expect(answer.body).toContain(expected.text);
        expect(answer.body).toContain(step.review);
      }
    }
    expect(urls.size).toBe(314);
  });

  it('reads the cited summaries, context and complete claim register with staging disabled',async()=>{
    w.env.ORIGINS_MCP_OPEN='false';
    expect(summaries.map(s=>s.step)).toEqual([1,2,3,4,5,6]);
    for (const {step,paragraphs,context} of summaries) {
      const {result}=await callTool(w,read,{step,view:'summary'});
      expect(result?.isError).toBeFalsy();
      const data=result!.structuredContent!.evidence;
      const text=result!.content[0].text;
      const methods=base+'step-'+step+'-methods';
      const register=claims.filter(c=>c.id.startsWith(step+'.')).concat(claims.filter(c=>c.id===String(step)))
        .map(c=>({id:c.id,claim:c.claim,url:base+'claim-'+c.id.replace('.','-')}));
      expect(data).toMatchObject({step,view:'summary',register,methods_url:methods});
      expect(text).toContain(methods);
      for (const c of register) {
        expect(text).toContain(c.claim);
        expect(text).toContain(c.url);
      }
      const cited=({text:body,refs}:{text:string;refs:string[]})=>{
        expect(text).toContain(body);
        return {text:body,sources:refs.map(ref=>{
          const href=ref==='methods' ? methods : base+'finding-'+ref.slice(1).replace('.','-');
          expect(text).toContain(href);
          return {label:ref==='methods'?'Methods':ref,href};
        })};
      };
      expect(data.paragraphs).toEqual(paragraphs.map(cited));
      expect(data.context).toEqual(cited(context));
      expect(text).not.toContain('[Cut here');
    }
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  });

  it('looks up findings by their current claim even when the original number belongs to another step',async()=>{
    const {result}=await callTool(w,read,{finding:'E3.10a'});
    expect(result!.structuredContent!.evidence).toMatchObject({
      step:2,requested_finding:'E3.10a',claims:[{id:'2'}],
    });
    expect(result!.content[0].text).toContain(base+'finding-3-10a');
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  });

  it('returns one complete claim at a time, separating wider evidence and keeping missing sides empty',async()=>{
    const visited = new Set<string>();
    const seen = new Set<string>();
    let noFor=false, noAgainst=false, many=false;
    for (const step of evidence) {
      const records=claims.filter(c=>c.id.startsWith(step.step+'.')).concat(claims.filter(c=>c.id===String(step.step)));
      let next:Record<string,unknown>|null={step:step.step};
      for (const [i,record] of records.entries()) {
        const response=await callTool(w,read,next!);
        expect(response.result?.isError).toBeFalsy();
        const data=response.result!.structuredContent!.evidence;
        expect(data).toMatchObject({view:'claims',step:step.step,page:i+1,pages:records.length});
        expect(data.claims).toHaveLength(1);
        const item=data.claims[0];
        expect(item).toMatchObject({
          id:record.id,claim:record.claim,related:record.related,scope:record.id.includes('.')?'claim':'step',
          url:base+'claim-'+record.id.replace('.','-'),
        });
        expect(visited.has(record.id)).toBe(false);
        visited.add(record.id);
        const text=response.result!.content[0].text;
        expect(text).toContain('Scope note.');
        expect(text).toContain(item.url);
        expect(text).not.toContain('[Cut here');
        expect(text).not.toContain('Under review.');
        expect(JSON.stringify(data)).not.toMatch(/"(?:score|mark|grade|weight|probability|rationale|judgement|ballot|reviewer|effort|model|forcedChoice|ratings|reviews)":/i);
        const note=claimNotes[record.id];
        if (note) {
          const sources=note.refs.map(s=>({label:s.label,href:new URL(s.href,origin+'/t1d-origins').href}));
          expect(item.clarification).toEqual({text:note.text,sources});
          expect(text).toContain(note.text);
          for (const source of sources) expect(text).toContain(source.href);
        } else expect(item.clarification).toBeUndefined();
        const direct=originsTemplate(origin,false,{claim:record.id});
        expect(direct.data.evidence).toMatchObject({claims:[item]});
        for (const group of ['for','against','notes'] as const) {
          expect(item[group]).toEqual(record[group].map(f=>({
            key:f.key,ref:f.ref,label:'E'+f.ref,position:f.position,anchor:f.anchor,url:origin+'/t1d-origins#'+f.anchor,
            heading:f.heading,text:f.text,full:f.full,
            sources:f.sources.map(s=>({label:s.label,href:s.href.startsWith('/')?origin+s.href:s.href})),
          })));
          for (const finding of item[group]) {
            expect(text).toContain(finding.url);
            expect(text).toContain('['+finding.label+']');
            expect(text).toContain(finding.text);
            if (finding.full) expect(text).toContain(finding.full);
            for (const citation of finding.sources) expect(text).toContain(citation.href);
            const lookup=originsTemplate(origin,false,{finding:finding.label});
            expect(lookup.data.evidence).toMatchObject({
              requested_finding:finding.label,step:step.step,claims:[{id:record.id}],
            });
            expect(lookup.body).toContain(finding.text);
            expect(seen.has(finding.anchor)).toBe(false);
            seen.add(finding.anchor);
          }
        }
        if (item.scope==='claim') {
          if (!item.for.length) noFor=true;
          if (!item.against.length) noAgainst=true;
          if (item.for.length>1 || item.against.length>1) many=true;
        }
        next=data.next;
      }
      expect(next).toBeNull();
      expect(records.at(-1)?.id).toBe(String(step.step));
    }
    expect([noFor,noAgainst,many]).toEqual([true,true,true]);
    expect(visited.size).toBe(claims.length);
    expect(seen.size).toBe(314);
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  });

  it('disambiguates claim IDs and legacy source rows, and only promises existing full wording',async()=>{
    for (const claim of ['2.1','2']) {
      const {result}=await callTool(w,read,{claim});
      expect(result!.structuredContent!.evidence.claims[0].id).toBe(claim);
      expect(result!.structuredContent!.evidence.points).toBeUndefined();
    }
    const legacy=await callTool(w,read,{point:'2.1'});
    const sources=legacy.result!.structuredContent!.evidence.points[0];
    expect(sources.left.current).toMatchObject({label:'E2.1a',url:base+'finding-2-1a',claim_id:'2.1'});
    expect(sources.right.current.label).toBe('E2.1b');
    expect(sources.right.current.claim_id).not.toBe(sources.left.current.claim_id);
    for (const step of evidence) {
      for (let page=1;page<=Math.ceil(step.points.length/6);page++) {
        const answer=originsTemplate(origin,false,{step:step.step,view:'points',page});
        const full=step.points.slice((page-1)*6,page*6).some(p=>p.left.full||p.right.full);
        expect(answer.body.includes('For full wording')).toBe(full);
        expect(answer.body).toContain('Legacy source references');
        expect(answer.data.evidence).toMatchObject({legacy:true,view:'points'});
      }
    }
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
  });

  it('rejects malformed or missing points, mismatched steps and unknown fields without writing',async()=>{
    for (const args of [{claim:2.1},{claim:'2.01'},{claim:'2.9999'},{claim:'7'},{claim:'2.1',point:'2.1'},
      {claim:'2',step:2},{claim:'2',view:'claims'},{claim:'1.1',page:1},{view:'claims'},{step:1,view:'claims',page:500},
      {finding:'E0.1a'},{finding:'E1.01a'},{finding:'E1.9999b'},{finding:'1.1a'},{finding:'E1.1c'},
      {finding:'E2.1a',step:2},{finding:'E2.1a',claim:'2'},{finding:'E2.1a',page:1},
      {step:1,view:'summary',page:1},{step:1,view:'judgements'},{step:1,rating:1},
      {step:0},{step:7},{point:2.1},{point:'2.01'},{point:'2.9999'},
      {point:'2.1',step:3},{point:'2.1',step:2},{point:'2.1',view:'points'},{view:'methods'},{point:'2.1',view:'methods'},{step:4,view:'methods',page:1},
      {page:2},{step:2,page:500},{point:'2.1',page:1},{step:2,consent_to_stage:true},{step:1,links:['https://example.org']}]) {
      const response=await callTool(w,read,args);
      expect(response.message.error || response.result?.isError,JSON.stringify(args)).toBeTruthy();
    }
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  });
});
