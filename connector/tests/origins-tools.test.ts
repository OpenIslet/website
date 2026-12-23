// Exercise the actual remote Worker transport and both IIP connector identity states.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type World, callTool, installWorld, makeWorld, req, restore, signIn } from './queue-fakes';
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
