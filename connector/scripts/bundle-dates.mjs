// Distinct components may have different effective dates. A newer component
// or a mismatched revision would hand the reader a false snapshot identity.
export function checkBundleDates(registry, revision, dates) {
  const valid = date => typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date) &&
    !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  if (!registry || !valid(registry.last_updated)) throw new Error('Missing or invalid specification registry date.');
  for (const key of ['last_updated', 'latest_iip', 'latest_decision', 'draft_revision']) {
    if (!registry[key] || registry[key] !== revision?.[key]) throw new Error('Website and export registry mismatch for ' + key);
  }
  for (const [name, date] of Object.entries(dates)) {
    if (!valid(date) || date > registry.last_updated) throw new Error('Invalid or newer component date for ' + name);
  }
}
