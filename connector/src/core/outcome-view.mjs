export const FIGURE_WARNING = '(figure-only readout; requires digitization)';

// A compact view is never the source of numerical, arm or directional data.
export function outcomeView(f, limit) {
  const text = f.outcome.trim();
  const figure = f.requires_figure_digitization === true || text.includes(FIGURE_WARNING);
  const suffix = figure ? ' ' + FIGURE_WARNING : '';
  const fallback = f.summary_fallback === true;
  // Legacy compact rows used an ellipsis without a flag. Do not guess which
  // portion of a summary, statistic or qualification was dropped.
  const legacy = f.outcome_truncated == null && text.endsWith('…');
  const body = text.endsWith(FIGURE_WARNING) ? text.slice(0, -FIGURE_WARNING.length).trimEnd() : text;
  const truncated = Boolean(f.outcome_truncated || legacy || body.length + suffix.length > limit);
  let outcome = body;
  if (truncated && f.evidence_use === 'descriptive_only') {
    outcome = 'Descriptive only. Open the full study for the observation and its limitations.';
  } else if (truncated && (fallback || legacy)) {
    outcome = 'Outcome truncated. Check the full study and primary source.';
  } else if (body.length + suffix.length > limit) {
    // Avoid breaking a surrogate pair. Reserve room for the whole warning.
    outcome = body.slice(0, limit - suffix.length - 1).replace(/[\uD800-\uDBFF]$/, '').trimEnd() + '…';
  }
  return {
    outcome: outcome + suffix,
    outcome_truncated: truncated,
    requires_figure_digitization: figure,
    summary_fallback: fallback,
    ...(f.evidence_use === 'descriptive_only' ? {evidence_use: 'descriptive_only', ranking: false, pooling: false} : {}),
  };
}
