// Both public rounds must match through the Worker transport, including ranks.
import { it, expect, vi } from 'vitest';
import { installWorld, makeWorld, restore } from './queue-fakes';
import { verifyOriginsPair } from './verify-origins-pair';

vi.mock('agents/mcp',async()=>import('agents/mcp/server'));
it('matches both published rounds, all 140 reviews and every impact row over the offline Worker transport',async()=>{
  const w=await makeWorld({DISCUSSION_OPEN:'false',ORIGINS_MCP_OPEN:'false'});
  installWorld(w);
  try {
    await verifyOriginsPair(w);
    expect(w.kv.writeCount+w.oauthKv.writeCount).toBe(0);
    expect(w.github.issues).toHaveLength(0);
  } finally {
    restore();
  }
});
