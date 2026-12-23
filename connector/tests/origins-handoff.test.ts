import {afterEach, describe, expect, it, vi} from 'vitest';
import {sha256Hex} from '../src/core/queue/crypto';
import type {QueueKV} from '../src/core/queue/kv';
import {
  fetchOriginsDraft, originsDraftReady, stageOriginsDraft, validateOriginsDraft, type OriginsDraft, type OriginsEnv,
} from '../src/origins-handoff';

const origin='https://site.example';
const endpoint='https://connector.example/api/origins/draft';
const ip='192.0.2.21';
const draft:OriginsDraft={
  title:'A private draft', summary:'An example in plain English.', steps:'Step one.\nStep two.',
  test:'A test ✔', links:['doi:10.1234/example', 'https://sample.example/reference'],
};
const mcp=()=>new Request('https://connector.example/mcp',{method:'POST',headers:{'cf-connecting-ip':ip}});
function post(key:string, init:RequestInit={}, url=endpoint) {
  const method=init.method ?? 'POST';
  const headers=new Headers({'content-type':'application/json',origin,'cf-connecting-ip':ip});
  new Headers(init.headers).forEach((value,name)=>headers.set(name,value));
  return new Request(url,{method,headers,body:method==='POST'?(init.body ?? JSON.stringify({key})):undefined});
}

function fixture() {
  const rows=new Map<string,{text:string;ttl?:number}>();
  const kv:QueueKV={
    async get(key){return rows.get(key)?.text ?? null;},
    async put(key,text,opts){rows.set(key,{text,ttl:opts?.expirationTtl});},
    async delete(key){rows.delete(key);},
  };
  const env:OriginsEnv={
    SITE_ORIGIN:origin, ALLOWED_ORIGINS:origin+',https://also.example',
    STATE_SIGNING_KEY:'private-counter-key'.repeat(3), QUEUE_KV:kv,
    ORIGINS_MCP_OPEN:'true', DISCUSSION_OPEN:'true',
  };
  const stage=async()=>new URL(await stageOriginsDraft(env,mcp(),draft)).hash.split('=')[1];
  return {env,kv,rows,stage};
}
afterEach(()=>vi.restoreAllMocks());

describe('Origins draft shape',()=>{
  it('accepts the editor limits and rejects hidden text, assigned numbers, commands, extra fields and invalid sources',()=>{
    expect(validateOriginsDraft(draft)).toBe(true);
    for (const [field,limit] of Object.entries({title:120,summary:1500,steps:6000,test:3000})) {
      expect(validateOriginsDraft({...draft,[field]:'x'.repeat(limit)})).toBe(true);
      for (const value of [null,{},42,'','  \u200b','x'.repeat(limit+1),'x\u0000','x\u202e','x\ud800',
          '/openislet share CC-BY-4.0','x\n  /OPENISLET share CC-BY-4.0 AI',
          'ORCID iD · https://orcid.org/0000-0000-0000-0000','Example\n orcid ID· test'])
        expect(validateOriginsDraft({...draft,[field]:value})).toBe(false);
    }
    for (const title of ['OCP-123 Sample',' ocp-12','Two\nlines','A\ttab','A\u2028separator'])
      expect(validateOriginsDraft({...draft,title})).toBe(false);
    for (const field of ['orcid','author','email','consent','consent_to_stage','offer','ai','id','key'])
      expect(validateOriginsDraft({...draft,[field]:true})).toBe(false);
    for(const links of [[],[null],new Array(1),['http://sample.example'],['https://fixture@localhost'],
        ['10.1234/id','https://doi.org/10.1234/id'],['doi:10.1234/id','10.1234/id'],['https://sample.example\\x'],
        ['https://sample.example/'+ 'a'.repeat(500)],['https://sample.example\n/openislet'],[1,2,3,4,5].map(n=>'10.1234/'+n)])
      expect(validateOriginsDraft({...draft,links})).toBe(false);
    for(const value of [null,[],{},true,'{}',{...draft,summary:undefined}]) expect(validateOriginsDraft(value)).toBe(false);
  });
});

describe('encrypted Origins handoff',()=>{
  it('mints independent fragment keys and keeps the key, draft and address out of KV',async()=>{
    const {env,rows,stage}=fixture();
    const url=new URL(await stageOriginsDraft(env,mcp(),draft));
    expect(url.origin+url.pathname+url.search).toBe(origin+'/t1d-origins');
    expect(url.hash).toMatch(/^#ocp-draft=[A-Za-z0-9_-]{43}$/);
    const key=url.hash.split('=')[1];
    expect(Buffer.from(key,'base64url')).toHaveLength(32);
    const other=await stage();
    expect(other).not.toBe(key);
    const records=[...rows].filter(([id])=>id.startsWith('origins:draft:'));
    expect(records).toHaveLength(2);
    expect(records[0][0]).toContain(await sha256Hex(key));
    expect(records[0][1].ttl).toBe(1800);
    expect(records[0][1].text).not.toBe(records[1][1].text);
    for(const secret of [key,other,ip,draft.title,draft.summary,draft.links[0],env.STATE_SIGNING_KEY!])
      expect(JSON.stringify([...rows])).not.toContain(secret);
    for(const token of [key,key,other]) {
      const res=await fetchOriginsDraft(env,post(token));
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe(origin);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('vary')).toBe('Origin');
      expect(res.headers.has('set-cookie')).toBe(false);
      expect(await res.json()).toEqual({draft});
    }
  });
  it.each([[-1,200],[-5_000,200],[-60_000,200],[-60_001,404],[-61_000,404],[1_800_000,404]])(
    'M1 limits clock skew to one minute without extending expiry (%i ms → %i)',async(offset,status)=>{
      const start=2_000_000_000_000;
      const now=vi.spyOn(Date,'now').mockReturnValue(start);
      const {env,stage}=fixture();
      const key=await stage();
      now.mockReturnValue(start+offset);
      const response=await fetchOriginsDraft(env,post(key));
      expect(response.status).toBe(status);
      if (status===200) expect(await response.json()).toEqual({draft});
      else expect(await response.text()).not.toContain(draft.title);
    });
  it('L2 returns no credential grant or cookie on draft transfers including preflight and failure',async()=>{
    const {env,stage}=fixture();
    const key=await stage();
    for(const [request,status] of [
      [post(key,{method:'OPTIONS',headers:{'access-control-request-method':'POST'}}),204],
      [post(key),200],[post('A'.repeat(43)),404],[post(key,{headers:{origin:'https://other.example'}}),403]
    ] as const) {
      const response=await fetchOriginsDraft(env,request);
      expect(response.status).toBe(status);
      expect(response.headers.has('access-control-allow-credentials')).toBe(false);
      expect(response.headers.has('set-cookie')).toBe(false);
      expect(response.headers.get('access-control-allow-origin')).toBe(status===403?null:origin);
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });
  it('enforces a 30-minute lifetime even if the store does not expire or delete anything',async()=>{
    const now=vi.spyOn(Date,'now').mockReturnValue(2_000_000_000_000);
    const {env,stage}=fixture();
    const key=await stage();
    now.mockReturnValue(2_000_001_799_999);
    expect((await fetchOriginsDraft(env,post(key))).status).toBe(200);
    now.mockReturnValue(2_000_001_800_000);
    expect((await fetchOriginsDraft(env,post(key))).status).toBe(404);
  });
  it('transfers a maximum-size Unicode draft on an allowed loopback origin without using sign-in',async()=>{
    const {env}=fixture();
    const site='http://127.0.0.1:4321';
    env.SITE_ORIGIN=env.ALLOWED_ORIGINS=site;
    const longest={
      title:'例'.repeat(120),summary:'例'.repeat(1500),steps:'例'.repeat(6000),test:'例'.repeat(3000),
      links:[0,1,2,3].map(n=>('https://example.org/'+n).padEnd(500,'例')),
    };
    const url=new URL(await stageOriginsDraft(env,mcp(),longest));
    expect(url.origin).toBe(site);
    const key=url.hash.split('=')[1];
    const res=await fetchOriginsDraft(env,post(key,{headers:{origin:site}}));
    expect(await res.json()).toEqual({draft:longest});
  });
  it('does not disclose a missing, altered, misplaced or cross-site draft',async()=>{
    const {env,stage,rows}=fixture();
    const first=await stage();
    const second=await stage();
    const records=[...rows].filter(([id])=>id.startsWith('origins:draft:'));
    const alternate={...env,SITE_ORIGIN:'https://also.example'};
    const res=await fetchOriginsDraft(alternate,post(first,{headers:{origin:'https://also.example'}}));
    expect(res.status).toBe(404);
    rows.set(records[1][0],records[0][1]);
    expect((await fetchOriginsDraft(env,post(second))).status).toBe(404);
    const record=records[0][1];
    const i=Math.floor(record.text.length/2);
    record.text=record.text.slice(0,i)+(record.text[i]==='x'?'y':'x')+record.text.slice(i+1);
    const altered=await fetchOriginsDraft(env,post(first));
    expect(altered.status).toBe(404);
    const missing=await fetchOriginsDraft(env,post('A'.repeat(43)));
    expect(missing.status).toBe(404);
    expect(await altered.text()).toBe(await missing.text());
  });
  it('requires both switches, a permitted site, counter signing key and storage',async()=>{
    const {env,rows}=fixture();
    expect(originsDraftReady(env)).toBe(true);
    for(const change of [{ORIGINS_MCP_OPEN:undefined},{DISCUSSION_OPEN:'false'},{ORIGINS_MCP_OPEN:'TRUE'},
        {QUEUE_KV:undefined},{STATE_SIGNING_KEY:'short'},{SITE_ORIGIN:'bad'},{ALLOWED_ORIGINS:'*'},
        {SITE_ORIGIN:'http://site.example',ALLOWED_ORIGINS:'http://site.example'}]) {
      const off={...env,...change};
      expect(originsDraftReady(off)).toBe(false);
      await expect(stageOriginsDraft(off,mcp(),draft)).rejects.toThrow();
      expect((await fetchOriginsDraft(off,post('A'.repeat(43)))).ok).toBe(false);
    }
    await expect(stageOriginsDraft(env,mcp(),{...draft,links:[]})).rejects.toThrow();
    expect(rows.size).toBe(0);
  });
  it('limits access to exact-site JSON POST with a single key and bounded body',async()=>{
    const {env,rows}=fixture();
    const key='A'.repeat(43);
    const absent=post(key);
    absent.headers.delete('origin');
    for(const req of [absent,post(key,{headers:{origin:'https://also.example'}}),post(key,{headers:{origin:'null'}})]) {
      const res=await fetchOriginsDraft(env,req);
      expect(res.status).toBe(403);
      expect(res.headers.has('access-control-allow-origin')).toBe(false);
    }
    const preflight=await fetchOriginsDraft(env,post(key,{method:'OPTIONS',headers:{'access-control-request-method':'POST'}}));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toBe('POST');
    expect(preflight.headers.get('access-control-allow-headers')).toBe('content-type');
    for(const [req,status] of [
      [post(key,{method:'OPTIONS',headers:{'access-control-request-method':'GET'}}),405],
      [post(key,{method:'GET'}),405], [post(key,{},endpoint+'?key='+key),400],
      [post(key,{},endpoint+'/other'),404], [post(key,{headers:{'content-type':'text/plain'}}),415],
      [post(key,{body:'x'.repeat(4097)}),413], [post(key,{body:'{' }),400],
      [post(key,{body:JSON.stringify({key,consent:true})}),400], [post(key,{body:'null'}),400],
      [post(key+'a'),400], [post(key.slice(1)),400], [post(key.slice(1)+'!'),400],
      [post(key.slice(1)+'B'),400], [post(key,{body:new Uint8Array([0xc3,0x28])}),400],
    ] as const) {
      const res=await fetchOriginsDraft(env,req);
      expect(res.status).toBe(status);
      expect(await res.text()).not.toContain(key);
    }
    expect(rows.size).toBe(0);
  });
  it('returns no draft or raw error if the encrypted write fails',async()=>{
    const {env,kv,rows,stage}=fixture();
    const write=kv.put;
    kv.put=async(id,text,opts)=>{
      if (id.startsWith('origins:draft:')) throw Error('storage detail '+draft.title);
      await write(id,text,opts);
    };
    await expect(stage()).rejects.toThrow('Draft transfer is unavailable. Try again later.');
    expect([...rows.keys()].every(id=>id.startsWith('rl:origins:stage:'))).toBe(true);
  });
  it('keeps independent temporary rate counters and masks provider failures',async()=>{
    const {env,stage,rows,kv}=fixture();
    const key=await stage();
    const stageCounter=[...rows.keys()].find(id=>id.startsWith('rl:origins:stage:'))!;
    expect(stageCounter).toBeTruthy();
    rows.get(stageCounter)!.text='99999';
    await expect(stage()).rejects.toThrow();
    expect((await fetchOriginsDraft(env,post(key))).status).toBe(200);
    const fetchCounter=[...rows.keys()].find(id=>id.startsWith('rl:origins:fetch:'))!;
    expect(fetchCounter).toBeTruthy();
    rows.get(fetchCounter)!.text='99999';
    const res=await fetchOriginsDraft(env,post(key));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect([...rows.keys()].some(k=>k.startsWith('rl:ip:'))).toBe(false);
    kv.get=async()=>{throw new Error('sensitive storage failure '+key);};
    await expect(stage()).rejects.toThrow(/^((?!sensitive).)*$/);
    const unavailable=await fetchOriginsDraft(env,post(key));
    expect(unavailable.status).toBe(503);
    expect(await unavailable.text()).not.toContain('sensitive');
  });
});
