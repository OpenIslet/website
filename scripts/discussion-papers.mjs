// Use Astro's own heading IDs, including its disambiguation of duplicate names.
// The connector receives no manuscript prose, drafts or build paths.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
export function updatePapers(papers, target='connector/src/discussion/papers.json') {
  const list = papers.map(({id,slug,content}) => {
    const headings = content.getHeadings();
    for (const heading of headings) {
      if (/^(?:reader-discussion$|discussion-heading$|rd-|note-[a-f\d-]{36}$)/.test(heading.slug)) {
        throw new Error(id+' has a heading that conflicts with a discussion control: '+heading.slug);
      }
    }
    return {id,slug,sections: headings.filter(h=>[2,3].includes(h.depth)).map(h=>h.slug)};
  }).sort((a,b)=>a.id.localeCompare(b.id));
  const data = JSON.stringify(list, null, 2)+'\n';
  if (!existsSync(target) || readFileSync(target,'utf8')!==data) writeFileSync(target,data);
}
