// One ledger for the whole discussion room. All values are integer millionths
// of a US dollar. No clock, transfers, refunds or automatic replenishment.
export type PanelMicros = Record<'openai' | 'anthropic' | 'gemini',number>;
const ceiling = 100_000_000;

function amounts(input:PanelMicros,minimum:number) {
  const values = [input?.openai,input?.anthropic,input?.gemini];
  return values.every(n=>Number.isSafeInteger(n) && n>=minimum && n<=ceiling) ? values : undefined;
}

// Call inside the same storage.transactionSync as the unique attempt claim.
// Supply an opening allowance net of any prior usage and a conservative upper
// bound for each request. An attempt consumes its full reservation even on error.
// DB failures propagate so that the caller's entire transaction rolls back.
export function reservePanelBudget(sql:SqlStorage,worstCaseMicros:PanelMicros,allowanceMicros:PanelMicros):boolean {
  const cost = amounts(worstCaseMicros,1);
  const cap = amounts(allowanceMicros,0);
  if (!cost || !cap) return false;

  sql.exec(`CREATE TABLE IF NOT EXISTS discussion_panel_budget (
    slot INTEGER PRIMARY KEY CHECK (slot=1),
    openai_cap INTEGER NOT NULL CHECK (openai_cap BETWEEN 0 AND ${ceiling}),
    anthropic_cap INTEGER NOT NULL CHECK (anthropic_cap BETWEEN 0 AND ${ceiling}),
    gemini_cap INTEGER NOT NULL CHECK (gemini_cap BETWEEN 0 AND ${ceiling}),
    openai_used INTEGER NOT NULL DEFAULT 0 CHECK (openai_used BETWEEN 0 AND openai_cap),
    anthropic_used INTEGER NOT NULL DEFAULT 0 CHECK (anthropic_used BETWEEN 0 AND anthropic_cap),
    gemini_used INTEGER NOT NULL DEFAULT 0 CHECK (gemini_used BETWEEN 0 AND gemini_cap)
  )`);
  // The first valid configuration pins all three allowances, even if a
  // provider already has zero left. Subsequent configuration drift blocks use.
  sql.exec(`INSERT INTO discussion_panel_budget(slot,openai_cap,anthropic_cap,gemini_cap)
    VALUES (1,?,?,?) ON CONFLICT(slot) DO NOTHING`,...cap);
  return sql.exec(`UPDATE discussion_panel_budget SET
      openai_used=openai_used+?, anthropic_used=anthropic_used+?, gemini_used=gemini_used+?
    WHERE slot=1 AND openai_cap=? AND anthropic_cap=? AND gemini_cap=?
      AND openai_cap-openai_used>=? AND anthropic_cap-anthropic_used>=? AND gemini_cap-gemini_used>=?
    RETURNING slot`, ...cost,...cap,...cost).toArray().length===1;
}
