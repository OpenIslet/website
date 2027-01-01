import type { APIRoute } from 'astro';
import { discussionOpen, showOrigins } from '../data/site';
import { theory } from '../data/origins-papers/theory';
import { papers } from '../data/research';
import { stamp, status, limit, collections, countNote, sections, urlFor } from '../data/projectFacts';

export const GET: APIRoute = () => {
  const sharedStatus = papers.length > 0 && papers.every(p => p.status === 'Exploratory preprint');
  const text = [
    '# OpenIslet',
    '> ' + stamp + '. ' + status + '. ' + limit,
    'OpenIslet uses AI to design replacement cells for type 1 diabetes (T1D). Its open-source Islet-1 project aims to end the need for injected insulin and lifelong anti-rejection drugs.',
    '## Evidence',
    collections.map(c => `- [${c.value} ${c.label.toLowerCase()}](${urlFor(c.href)}): ${c.detail}`).join('\n'),
    countNote,
    ...sections.flatMap(s => [
      '## ' + s.heading, ...s.paragraphs,
      s.links.map(l => `- [${l.title}](${urlFor(l.href)})`).join('\n'),
    ]),
    `## [Research](${urlFor('/research')})`,
    [
      `- [ORIGINS-000 ${theory.version} · Living theory](${urlFor(theory.home)}) · https://doi.org/${theory.doi}`,
      ...(showOrigins ? [`- [T1D Origins](${urlFor('/t1d-origins')})`] : []),
      ...(discussionOpen && showOrigins ? [`- [Origin proposals](${urlFor('/t1d-origins/proposals')})${import.meta.env.PUBLIC_ORIGINS_MCP==='true' ? ' · MCP prepare_origins_proposal' : ''}`] : []),
      ...papers.filter(p => p.id === 'OI-RES-003').map(p => `- [OI-RES-003 update](${urlFor(p.href)}#post-publication-stress-test-update)`),
      ...(sharedStatus ? ['\n### Exploratory preprints'] : []),
      ...papers.map(p => `- [${p.id} · ${p.title}](${urlFor(p.href)}) — ${p.date}${sharedStatus ? '' : ' · ' + p.status}${p.doi ? ' · https://doi.org/' + p.doi : ' · Zenodo DOI pending'}`),
    ].join('\n'),
    '## More',
    `- [Project facts](${urlFor('/facts')})\n- [Starter pack](${urlFor('/openislet-starter-pack.md')})`,
  ].join('\n\n') + '\n';
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
