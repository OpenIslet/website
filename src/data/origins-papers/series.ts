import paper from './v2/article.json';

const home = '/research/origins-001';
const pinned = home + '/v2';

export const v2 = {
  home, pinned, version: 'v2', date: '2026-12-27',
  title: paper.title,
  summary: 'The same six gaps recur in copies of insulin RNA. Did they form inside living cells, and could they change what the immune system sees?',
  pdf: pinned + '/ORIGINS-001-v2.pdf',
  archive: pinned + '/ORIGINS-001-v2-supplement.zip',
  supplement: pinned + '/supplement',
  doi: '10.5281/zenodo.25668704',
  paper,
};
export const latest = v2;
export const editions = [
  { label: 'ORIGINS-001 v2', date: v2.date, href: v2.pinned },
  { label: 'Earlier academic preprint · revision 2.6', date: '2026-12-22', href: 'https://doi.org/10.5281/zenodo.25509820' },
];

