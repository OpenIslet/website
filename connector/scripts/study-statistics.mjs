// Project only a complete expression attached to one test. A caption, a list,
// a range and a threshold may be useful context without being a result.
const EXPR = /^(?:p\s*(<=|>=|<|>|≤|≥|=)\s*)?((?:0?\.\d+|\d+(?:\.\d+)?)(?:[eE][-+]?\d+)?)$/i;
const TEST = /\s+\((?:(?:one|two)[- ]tailed )?(?:(?:paired|unpaired) )?(?:student['’]s? )?(?:t[- ]test|wilcoxon(?: signed[- ]rank)?(?: test)?|log[- ]rank(?:, Mantel-Cox)?|fisher['’]s exact test)\)$/i;
const PAIR = /^(A\d+[\w.-]*)\s+(?:vs\.?|versus)\s+(A\d+[\w.-]*)$/i;
const AMBIGUOUS = /\b(?:unresolved|ambiguous|not (?:assigned|specified|mapped|reported)|not a (?:pairwise|contrast-specific)|omnibus|cutoff|selection (?:threshold|criteria)|no separate (?:test|p)|no (?:direct|between-group) p[- ]?value|for another contrast|unspecified comparison)\b/i;
export const withheld = value => typeof value === 'string' && /^\[(?:REDACTED_|Structured\s+)/i.test(value.trim());
const available = value => value != null && !withheld(value) ? String(value).trim() : '';

export function parsePValue(o) {
  const raw = o.p_value_or_ci;
  if (withheld(raw)) return { p: null, status: 'withheld_descriptor' };
  const text = available(raw);
  if (!text) return { p: null, status: 'unavailable' };
  const context = { p: null, status: 'narrative_or_context', p_text: text };
  if (/^\s*(?:\d+(?:\.\d+)?%\s*)?(?:ci|confidence interval)\b/i.test(text) &&
      !/\b(?:p|significance|sig\.)\s*(?:[=<>≥≤]|\d)/i.test(text)) {
    return { ...context, status: 'ci_only' };
  }
  if (/\b(?:selection (?:criterion|criteria|threshold)|detection criterion|inclusion rule|per-gene cutoff|DEG-selection threshold|defines DE genes|DMC criteria|genes counted at|criterion for target)\b/i.test(text)) {
    return { ...context, scope: 'Selection criterion only' };
  }
  const ep = available(o.endpoint_name);
  const arms = available(o.comparison_arms);
  if (/do not use numerically|inconsistent with|sign appears reversed|reports no significant differences|source statements conflict|conflicting significance/i.test(text+' '+ep)) {
    return { ...context, scope: 'Conflicting source statements. Check the source before using any number.' };
  }
  if (!ep || !arms || !o.stat_type || ['qualitative_no_pvalue', 'qualitative_statement_only', 'unspecified'].includes(o.stat_type)) return context;

  // These complete clauses name the tested contrast and a separate,
  // untested comparison. Never strip an arbitrary trailing caveat.
  const pair = PAIR.exec(arms);
  let scope;
  let expression;
  if (/^within-group\b/i.test(ep) && /90 min vs baseline in the same .*group\)$/i.test(arms) &&
      /^p\s*[<=>≤≥]/i.test(text) && / for within-group baseline vs 90-min glucose response; Fig 5B specifies two-tailed paired Student t-test; no between-group p-value supplied$/i.test(text)) {
    expression = text.split(' for within-group')[0];
    scope = 'Within the same group, 90 minutes versus baseline only';
  } else if (/between-exposure relative-growth comparison/.test(text) &&
      /relative to .+ vs the corresponding genotype contrast without/i.test(arms) && /exposure effect on relative .*growth/i.test(ep)) {
    expression = /^Unpaired Student t-test (p\s*[=<>≥≤]+\s*[.\d]+) for between-exposure relative-growth comparison \([^;]+\); paired within-exposure genotype-test numeric p not supplied\.$/i.exec(text)?.[1];
    scope = 'Between-exposure relative growth only. No paired within-exposure value supplied.';
  } else if (pair && pair[1] !== pair[2] && !AMBIGUOUS.test(ep) &&
      !/\b(?:and|or|multiple|combined|across|pooled)\b|[;]/i.test(ep)) {
    if (/ \(source statement; time-specific p-values not supplied\)$/i.test(text)) {
      expression = text.slice(0, text.indexOf(' (source statement'));
      scope = 'Reported comparison only. No separate time-point tests supplied.';
    } else {
      expression = text.replace(TEST, '');
      const summary = available(o.quantitative_summary);
      if (AMBIGUOUS.test(summary) || /\b(?:per[- ]gene|selection criterion|omnibus|multiple comparisons|unassigned|discrepancy|compared across|not attributable|no individual test|no pairwise comparison)\b/i.test(summary)) return context;
      // A bare number in a combined p/CI field needs corroboration.
      if (!/^p/i.test(text)) {
        const corroboration = /\bp\s*=\s*([.\d]+)(?![.\de])/i.exec(summary);
        if (!corroboration || corroboration[1] !== text) return context;
      }
      scope = /time-specific contrast (?:is|are) not supplied/i.test(summary)
        ? 'Reported comparison only. No separate time-point tests supplied.'
        : 'Recorded endpoint and comparison';
    }
  }
  const match = expression && EXPR.exec(expression);
  if (!match) return context;
  const value = Number(match[2]);
  if (!Number.isFinite(value) || value < 0 || value > 1 || (value === 0 && /[1-9]/.test(match[2].split(/e/i)[0]))) return context;
  const relation = ({ '≤': '<=', '≥': '>=' })[match[1]] ?? match[1] ?? '=';
  if (relation === '=') return { p: value, status: 'exact', scope };
  return { p: null, p_relation: relation, p_bound: value, status: 'bound', scope };
}

const MEANS = new Set(['mean_sem', 'mean_sd', 'mean_unspecified_spread']);
const label = value => available(value).replace(/_/g, ' ').replace(/\s+/g, ' ').trim().replace(/\bGate\s?(\d[AB]?)/gi, 'Test $1');
function scalar(value) {
  const text = available(value);
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

// Keep each permitted field complete, including signs, units and caveats.
export function projectStudyFields(o) {
  const arms = available(o.comparison_arms);
  const [first, ...rest] = arms.split(/\s+(?:vs\.?|versus)\s+/i);
  const factor = label(first || o.focal_arm_id || o.outcome_id) || o.outcome_id;
  const comparator = label(rest.join(' vs ')) || 'see study arms';
  const stat = { type: o.stat_type ?? 'unspecified', ...parsePValue(o) };
  for (const [field, mean] of [['intervention_value', 'treatment_mean'], ['comparator_value', 'control_mean']]) {
    const raw = available(o[field]);
    const numeric = MEANS.has(stat.type) ? scalar(raw) : null;
    if (numeric !== null) stat[mean] = numeric;
    else if (raw) stat[field] = raw;
  }
  // A general sample size does not identify a treatment arm. Retain it in the full outcome text.
  return { factor, comparator, stat };
}
