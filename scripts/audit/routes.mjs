// Shared canonical route inventory for all browser audits (imported by sweep, axe, contrast, keyboard, evenrows, taps, and xbrowser).
// Scripts may pass extra variant routes (e.g. '/start?route=mcp') or documented per-script exclusions.
export const AUDIT_ROUTES = [
  '/',
  '/start',
  '/facts',
  '/blueprint',
  '/checks',
  '/blueprint/reference',
  '/idea-graveyard',
  '/roadmap',
  '/future',
  '/t1d-origins',
  '/ceg',
  '/therapeutics',
  '/launch-film-transcript',
  '/contributions',
  '/contact',
  '/about',
  '/problem',
  '/just-diagnosed',
  '/submit',
  '/submit/finish',
  '/submit/orcid',
  '/nope',
];

export function auditPages({ extra = [], exclude = [] } = {}) {
  if (process.env.PAGES) return process.env.PAGES.split(',').filter(Boolean);
  const skip = new Set(exclude);
  return [...AUDIT_ROUTES.filter((r) => !skip.has(r)), ...extra];
}
