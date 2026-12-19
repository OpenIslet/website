import type { APIRoute } from 'astro';
import { stamp, purpose, status, limit, collections, countNote, sections, urlFor } from '../data/projectFacts';

export const GET: APIRoute = () => {
  const text = [
    '# OpenIslet',
    '> ' + stamp + '. ' + status + '. ' + limit,
    purpose,
    '## How many studies are in OpenIslet?',
    collections.map(c => `- [${c.value} ${c.label.toLowerCase()}](${urlFor(c.href)}): ${c.detail}`).join('\n'),
    countNote,
    ...sections.flatMap(s => [
      '## ' + s.heading, ...s.paragraphs,
      s.links.map(l => `- [${l.title}](${urlFor(l.href)})`).join('\n'),
    ]),
    '## Further reading',
    `- [Dated project facts](${urlFor('/facts')})\n- [Full starter pack](${urlFor('/openislet-starter-pack.md')})`,
  ].join('\n\n') + '\n';
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
