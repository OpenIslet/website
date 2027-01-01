// The list of pages for search engines. It is built from the same list as the navigation, so a new page cannot be forgotten.
import type { APIRoute } from 'astro';
import { discussionOpen, showOrigins, contact, navItems, release, startHref } from '../data/site';
import { latest } from '../data/origins-papers/series';
import { theory } from '../data/origins-papers/theory';
import { papers } from '../data/research';
import changelog from '../data/changelog.json';

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL('https://openislet.org')).origin;
  const lastmod = changelog[0]?.date ?? release.date;
  const paths = ['/', '/facts', startHref, '/submit', '/ceg', '/blueprint/reference', '/launch-film-transcript', ...navItems.map((i) => i.href).filter((h) => !h.includes('#')), contact.href];
  const dates = new Map(papers.map(p => [p.href, p.date]));
  paths.push(theory.home);
  dates.set(theory.home, theory.date);
  if (showOrigins) {
    dates.set('/t1d-origins', [lastmod, theory.date].sort().at(-1)!);
    paths.push(theory.guide);
    dates.set(theory.guide, theory.date);
  }
  dates.set('/research', [theory.date, latest.date, ...papers.map(p => p.date)].sort().at(-1)!);
  for (const entry of [latest.home, latest.supplement]) { paths.push(entry); dates.set(entry, latest.date); }
  if (discussionOpen && showOrigins) paths.push('/t1d-origins/proposals', '/start/ocp', '/start/feedback');
  paths.push(...papers.map(p => p.href));
  const urls = [...new Set(paths)].map((p) => `  <url><loc>${origin}${p}</loc><lastmod>${dates.get(p) ?? lastmod}</lastmod></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
