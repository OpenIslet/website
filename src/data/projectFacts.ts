// Shared public copy for /facts and /llms.txt. Pull counts and scores from the same
// release as the blueprint. The release date identifies a snapshot, never a crawl.
import { release, longDate, repo, siteOrigin } from './site';
import { oddsPortfolioScenarios as odds } from './successProbability';
import { primaryKeys, primaryWithoutG } from './primaryPathway';

const c = release.counts;
const number = (n: number) => {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid project facts count');
  return n.toLocaleString('en-US');
};
const percent = (n: number) => {
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('Invalid project facts percentage');
  return n.toFixed(2) + '%';
};
if (c.scoringInGraph > c.studies || c.scoringInGraph > c.cegRecords ||
    c.cegRecords !== c.cegStudies + c.cegDescriptiveReports || c.cegRecords > c.cegBibliography ||
    c.cegStudies !== c.cegEmpiricalStudies + c.cegNonEmpiricalStudies || c.feasible + c.blocked !== c.designs) {
  throw new Error('Reconcile the public evidence and ranking counts before building project facts.');
}
const a = release.designs.find(d => d.id === 'A');
if (!a || a.rank !== 1 || !Number.isFinite(a.composite) ||
    primaryKeys.join(',') !== 'open-s,open-n,open-mir,open-z,open-g' || primaryWithoutG.length !== 4) {
  throw new Error('Review the design descriptions on the project facts page.');
}

export const revision = release.specRevision;
export const stamp = `Blueprint updated ${longDate(revision.last_updated)} · ${revision.draft_revision}`;
export const description = 'OpenIslet is an open-source project using AI to research a cure for type 1 diabetes (T1D). See the evidence, designs and limits of the computer models.';
export const purpose = 'OpenIslet is an open-source research project using AI to pursue a cure for type 1 diabetes (T1D). Its Islet-1 blueprint proposes replacing the cells that make insulin. The goal is to live without injected insulin or lifelong anti-rejection drugs.';
export const status = 'Stage 0 · Computer design';
export const limit = 'The combined designs still need laboratory testing. No one knows the chance of a cure in people.';
export const collections = [
  { value: number(c.cegBibliography), label: 'Library sources', detail: 'Publications and other sources in the searchable bibliography.', href: '/ceg/library' },
  { value: number(c.cegRecords), label: 'Evidence graph records', detail: `${number(c.cegStudies)} core records plus ${number(c.cegDescriptiveReports)} reports for comparison. Those extra reports carry no scoring weight.`, href: '/ceg#sources' },
  { value: number(c.studies), label: 'Scoring records', detail: `The separate ranking dataset contains ${number(c.findings)} extracted findings.`, href: '/blueprint/reference#reference-comparison' },
];
export const countNote = `These collections overlap. All ${number(c.studies)} scoring records appear in the library. Of those, ${number(c.scoringInGraph)} have a matching PubMed ID in the graph and ${number(c.studies - c.scoringInGraph)} do not. Several papers can describe one study, so these figures cannot give a total of distinct studies.`;
export const sections = [
  {
    id: 'designs', heading: 'Which design is the priority?',
    paragraphs: [
      'OpenIslet leads with the Open designs. The Primary Open Pathway assumes a short course of anti-rejection drugs around transplant followed by complete withdrawal. Whether patients could safely stop is unknown.',
      'The Zero-Drug Foundation assumes no systemic anti-rejection drugs at any stage. The project aims to avoid commercial patent licences. Patent clearance is still open.',
    ],
    links: [{ title: 'Compare Open designs', href: '/blueprint#open-designs' }],
  },
  {
    id: 'estimates', heading: 'What do the percentages mean?',
    paragraphs: [
      `In the Primary Open Pathway model, at least one cell design with a compatible delivery route clears all four hurdles in ${percent(odds.primaryOpenPathwayZeroLifelongIsPct)} of scenarios. This includes Open-G, which is on hold pending lab checks. Without it, the estimate is ${percent(odds.primaryOpenPathwayExOpenGPct)}. Both estimates assume lab, safety and patent checks pass. Neither is a patient success rate.`,
      'The cells must control blood sugar, avoid rejection and survive the autoimmune attack that caused diabetes. The delivery route must keep them supplied with oxygen.',
      'The four remaining designs are Open-S, Open-N, Open-R and the provisional null variant of Open-Z.',
      `The four-design Zero-Drug Foundation baseline is ${percent(odds.zeroDrugFoundationFourDesignUnchangedIip85Pct)}. The earlier six-design zero-drug comparison gave ${percent(odds.open80Class0SixArmCentralModularPct)}. Assumptions and delivery options differ, so the gap cannot tell us how much a drug would help.`,
    ],
    links: [{ title: 'Read the model assumptions', href: '/blueprint#open-odds' }],
  },
  {
    id: 'ranking', heading: 'Why does Design A rank first?',
    paragraphs: [
      `A separate model ranks ${number(c.designs)} Reference combinations. Design A’s score of ${a.composite.toFixed(4)} puts it first in that comparison. The score measures relative rank and does not enter the Open pathway estimates.`,
      `Before the model combines the paediatric test scores, its assumptions account for ${percent(release.variance.assumptions)} of the variation on the log-odds scale. Gene evidence contributes ${percent(release.variance.findings)} and the two vary together, accounting for another ${percent(release.variance.overlap)}. These rounded shares describe the Reference model alone. They cannot tell us how accurate the Open estimates are.`,
    ],
    links: [{ title: 'See the Reference comparison', href: '/blueprint/reference#reference-comparison' }, { title: 'Check the calculations', href: '/checks' }],
  },
  {
    id: 'project', heading: 'How does the project use AI?',
    paragraphs: [
      'Contributors use AI to compare studies, draft proposals and look for flaws. Anyone can inspect the code (Apache 2.0) and blueprint (CC BY 4.0). The 2030 goal in the launch film is an ambition. A trial date has yet to be established.',
      'For current figures, check the blueprint revision and date above against the latest changes. The launch letter, older proposals and search excerpts can describe earlier versions.',
    ],
    links: [{ title: 'Latest changes', href: '/blueprint#changelog' }, { title: 'Roadmap', href: '/roadmap' }, { title: 'GitHub repository', href: repo.url }, { title: 'How to contribute', href: '/start' }],
  },
];
export const urlFor = (href: string) => new URL(href, siteOrigin).href;
