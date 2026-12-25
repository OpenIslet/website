import type { MarkdownInstance } from 'astro';
import { existsSync } from 'node:fs';

type Publication = {
  id: string;
  date: string;
  title: string;
  paperTitle: string;
  status: string;
  summary: string;
  indexSummary?: string;
  sourceCredit?: { leadIn: string; label: string; href: string; note?: string };
  tags: string[];
  shows: string;
  limits: string;
  doi?: string;
  pdf?: string;
  artwork?: string;
  video?: {
    file: string;
    poster: string;
    captions: string;
    transcript: string;
    questions?: { seconds: number; question: string; answer: string; section: string }[];
  };
};

function validSourceCredit(credit: Publication['sourceCredit']) {
  if (credit === undefined) return true;
  if (!credit || ![credit.leadIn, credit.label, credit.href].every(t => typeof t === 'string' && t.trim())
      || (credit.note !== undefined && (typeof credit.note !== 'string' || !credit.note.trim()))
      || !credit.href.startsWith('https://') || /[\s\\]/.test(credit.href) || !URL.canParse(credit.href)) return false;
  const url = new URL(credit.href);
  return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
}

// The filename supplies the route. Dates are quoted ISO calendar dates in the frontmatter.
const sources = import.meta.glob<MarkdownInstance<Publication>>('../content/research/*.md', { eager: true });
const ids = new Set<string>();

export const papers = Object.entries(sources).map(([path, content]) => {
  const slug = path.split('/').pop()!.slice(0, -3);
  const p = content.frontmatter;
  const date = new Date(p.date + 'T00:00:00Z');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !/^OI-RES-\d+$/.test(p.id)
      || ids.has(p.id) || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== p.date
      || ![p.title,p.paperTitle,p.status,p.summary,p.shows,p.limits].every(s => typeof s === 'string' && s.trim())
      || (p.indexSummary !== undefined && (typeof p.indexSummary !== 'string' || !p.indexSummary.trim()))
      || !Array.isArray(p.tags) || !p.tags.length || !p.tags.every(t => typeof t === 'string')
      || (p.doi && !/^10\.5281\/zenodo\.\d+$/.test(p.doi))) {
    throw new Error('Invalid or duplicate research metadata in ' + slug);
  }
  if (!validSourceCredit(p.sourceCredit)) {
    throw new Error('Invalid research source credit in ' + slug);
  }
  ids.add(p.id);
  const href = '/research/' + slug;
  const files = [p.pdf, p.artwork, ...(p.video ? [p.video.file,p.video.poster,p.video.transcript,p.video.captions] : [])];
  if (files.some((file,i) => (i >= 2 || file) && (!file || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(file)
      || !existsSync('public' + href + '/' + file)))) {
    throw new Error('Missing or invalid research asset in ' + slug);
  }
  const headings = content.getHeadings();
  const questions = (p.video?.questions ?? []).map((q, i, entries) => {
    const heading = headings.find(h => h.text.split(' ')[0].replace(/\.$/, '') === q.section);
    if (!heading || ![q.question, q.answer].every(s => typeof s === 'string' && s.trim())
        || !Number.isFinite(q.seconds) || q.seconds < 0 || (i && q.seconds <= entries[i-1].seconds)) {
      throw new Error('Invalid video question or section reference in ' + slug);
    }
    const minutes = Math.floor(q.seconds / 60);
    const clock = minutes + ':' + String(Math.floor(q.seconds % 60)).padStart(2, '0');
    return { ...q, clock, target: '#' + heading.slug };
  });
  // The follow-up has a narrated film with open captions instead of a separate caption track.
  const hasFilm = !!p.video || (p.id === 'OI-RES-002' && !!p.artwork);
  return { ...p, questions, slug, href, content, hasFilm };
}).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

export type Paper = typeof papers[number];

export function citation(p: Paper) {
  const title = p.paperTitle.replace(/[&%$#_{}]/g, '\\$&');
  return [
    '@misc{' + p.id + ',',
    '  author = {{OpenIslet Contributors}},',
    '  title = {{' + title + '}},',
    '  year = {' + p.date.slice(0,4) + '},',
    ...(p.doi ? ['  doi = {' + p.doi + '},', '  url = {https://doi.org/' + p.doi + '},'] : []),
    '  note = {' + p.id + ' · ' + p.status + (p.doi ? '' : ' · Zenodo DOI pending') + '}',
    '}',
  ].join('\n');
}
