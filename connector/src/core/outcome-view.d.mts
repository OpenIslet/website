export const FIGURE_WARNING: string;
interface OutcomeView {
  evidence_use?: 'descriptive_only';
  ranking?: false;
  pooling?: false;
  outcome: string;
  outcome_truncated: boolean;
  requires_figure_digitization: boolean;
  summary_fallback: boolean;
}
export function outcomeView(f: Partial<OutcomeView> & {outcome: string}, limit: number): OutcomeView;
