// In-memory simulations only. None of these amounts represent provider prices.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reservePanelBudget, type PanelMicros } from '../src/discussion/panel-budget';
import { makeDiscussionFixture } from './discussion-fixture';

const full:PanelMicros={openai:100_000_000,anthropic:100_000_000,gemini:100_000_000};
const unit:PanelMicros={openai:1,anthropic:1,gemini:1};
const keys = ['openai','anthropic','gemini'] as const;
let room: ReturnType<typeof makeDiscussionFixture>;
beforeEach(()=>{room=makeDiscussionFixture();});
afterEach(()=>room.close());

function claim(cost:PanelMicros, allowance:PanelMicros=full) {
  return room.storage.transactionSync(()=>reservePanelBudget(room.sql,cost,allowance));
}

describe('fixed per-provider simulation allowances',()=>{
  it.each(keys)('does not pool unused funds when %s would run over by one microdollar', provider=>{
    const almost={...unit,[provider]:99_999_999};
    expect(claim(almost)).toBe(true);
    expect(claim({...unit,[provider]:2})).toBe(false);
    // This uses every remaining microdollar. A partial deduction for the
    // denied request would leave at least one of the providers short.
    expect(claim({openai:99_999_999,anthropic:99_999_999,gemini:99_999_999,[provider]:1})).toBe(true);
    expect(claim(unit)).toBe(false);
  });
  it('accepts different worst-case costs per provider and per reservation',()=>{
    const reduced={openai:6_000,anthropic:13_000,gemini:24_000};
    expect(claim({openai:4_999,anthropic:1_100,gemini:7_030},reduced)).toBe(true);
    expect(claim({openai:1_002,anthropic:1_000,gemini:3_000},reduced)).toBe(false);
    expect(claim({openai:1_001,anthropic:11_900,gemini:16_970},reduced)).toBe(true);
    expect(claim(unit,reduced)).toBe(false);
  });
  it('matches independent balances across a burst of mixed-cost attempts',()=>{
    const opening={openai:7001,anthropic:5003,gemini:4007};
    const left={...opening};
    let accepted=0;
    for(let n=1;n<=150;n++) {
      const cost={openai:1+(n*41)%131,anthropic:1+(n*23)%97,gemini:1+(n*19)%79};
      const fits=keys.every(k=>cost[k]<=left[k]);
      expect(claim(cost,opening)).toBe(fits);
      if (fits) {
        accepted++;
        for(const key of keys) left[key]-=cost[key];
      }
    }
    expect(accepted).toBeGreaterThan(0);
    expect(accepted).toBeLessThan(150);
    const [row]=room.sql.exec('SELECT openai_used,anthropic_used,gemini_used FROM discussion_panel_budget').toArray();
    for (const key of keys) expect(row[key+'_used']).toBe(opening[key]-left[key]);
  });
  it('pins reduced opening amounts even when the first valid request is unaffordable',()=>{
    const reduced={...full,anthropic:2};
    expect(claim({...unit,anthropic:3},reduced)).toBe(false);
    expect(claim(unit,full)).toBe(false);
    expect(claim(unit,{...reduced,gemini:3})).toBe(false);
    expect(claim({...full,anthropic:2},reduced)).toBe(true);
  });
  it('cannot replenish by changing date or re-entering with a fresh SQL handle',()=>{
    expect(claim(full)).toBe(true);
    room.advance(500*86_400_000);
    const handle = {exec:room.sql.exec.bind(room.sql)} as SqlStorage;
    expect(room.storage.transactionSync(()=>reservePanelBudget(handle,unit,full))).toBe(false);
  });
  it('permits an exhausted opening balance but never spends it',()=>{
    const empty={...full,gemini:0};
    expect(claim(unit,empty)).toBe(false);
    expect(claim(unit,full)).toBe(false);
  });
  it.each(keys)('fails closed on invalid or missing %s cost and allowance', provider=>{
    for (const bad of [undefined,null,-1,0.01,'1',true,Infinity,NaN,Number.MAX_SAFE_INTEGER+1,100_000_001]) {
      const invalid={...full,[provider]:bad} as PanelMicros;
      expect(claim(invalid)).toBe(false);
      expect(claim(unit,invalid)).toBe(false);
    }
    expect(claim({...unit,[provider]:0})).toBe(false);
    expect(claim(full)).toBe(true);
  });
  it('rolls the reservation back with an aborted caller claim',()=>{
    expect(claim(unit)).toBe(true);
    const remaining={openai:99_999_999,anthropic:99_999_999,gemini:99_999_999};
    expect(()=>room.storage.transactionSync(()=>{
      if (!reservePanelBudget(room.sql,remaining,full)) throw new Error('unexpected denial');
      throw new Error('caller failed');
    })).toThrow('caller failed');
    expect(claim(remaining)).toBe(true);
    expect(claim(unit)).toBe(false);
  });
});
