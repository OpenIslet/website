// Site-wide constants. The version, counts and scores come from release.json, which
// `npm run sync-data` writes from the OpenIslet repository, so nothing here goes out of date.
import releaseData from './release.json';
import { originsPreview } from './origins';

export const release = releaseData;

/** Public graph, including both the structured core and the searchable literature. */
export const cegGraphUrl = 'https://raw.githubusercontent.com/openislet/openislet/main/data/extracted/context_evidence_graph.json';

/** The hand-held guide: give your AI the blueprint, explore, draft, review, submit. */
export const startHref = '/start';

/** The connector's address, shown on Start here and in the starter pack. PUBLIC_MCP_ENDPOINT changes it for the staging build
 *  (https://mcp-staging.openislet.org/mcp); the queue's address below follows it unless PUBLIC_QUEUE_API is set. */
export const mcpEndpoint: string = import.meta.env.PUBLIC_MCP_ENDPOINT ?? 'https://mcp.openislet.org/mcp';

/**
 * Where the web submission form (/submit) talks to the queue: the connector's Worker (docs/connector/QUEUE-API.md).
 * Set PUBLIC_QUEUE_API in .env to point it somewhere else, for example http://127.0.0.1:8787 when testing with a local Worker.
 */
export const queueApi: string = (import.meta.env.PUBLIC_QUEUE_API ?? new URL(mcpEndpoint).origin).replace(/\/$/, '');

/**
 * Where IIPs, reviews and the blueprint itself are published in the open.
 */
export const repo = {
  owner: 'openislet',
  name: 'openislet',
  url: 'https://github.com/openislet/openislet',
};
export const issuesUrl = `${repo.url}/issues`;

/** The site origin used in first-party file/source citation links. Override with PUBLIC_SITE_ORIGIN on staging builds if needed. */
export const siteOrigin: string = (import.meta.env.PUBLIC_SITE_ORIGIN ?? 'https://openislet.org').replace(/\/$/, '');

/** A first-party raw file URL served from the shared OpenIslet R2 release bundle. */
export const fileUrl = (path: string, generation = 'latest'): string => `${siteOrigin}/files/${generation}/${path}`;

/** A phone-friendly OpenIslet source recovery page URL ("Copy this section" and "Download as text"). */
export const sourceUrl = (slug: string, generation?: string): string =>
  generation && generation !== 'latest' ? `${siteOrigin}/source/${generation}/${slug}` : `${siteOrigin}/source/${slug}`;

/** A file in the repository, as a direct link (the latest version on the main branch). */
export const repoFile = (path: string): string => `${repo.url}/blob/main/${path}`;
export const fullBlueprintUrl = repoFile('ISLET-1-BLUEPRINT.md');

/**
 * The technical files behind each part of the blueprint: the data file, the code that makes it, and the section of the full
 * blueprint that explains it. The starter pack and the Start here guide both list these, so an AI that cannot search for a
 * file, or a person who has to hand it over, is never left guessing the name or where it lives.
 */
export { default as technicalSources } from './technical-sources.json';

/** How to reach a person. The address forwards to the project owner. The Contact page, footer and 404 page use it. */
export const contact = {
  email: 'hello@openislet.org',
  href: '/contact',
};

/** Indexable builds omit the preview route and its links, including the sitemap. */
export const indexable = import.meta.env.PUBLIC_INDEXABLE === 'true';
export const showOrigins = !indexable || !originsPreview;

/** Main destinations only. Individual views, the film transcript and submission form stay with their parent pages. */
export const menuSections = [
  { title: 'The project', icon: 'dawn', links: [
    { href: '/about', label: 'About', hint: 'Why OpenIslet started' },
    { href: '/problem', label: 'The problem', hint: 'What starts the attack and what a cure needs' },
    { href: '/just-diagnosed', label: 'Just diagnosed?', hint: 'What helped one family' },
  ] },
  { title: 'The science', icon: 'cell', links: [
    { href: '/blueprint', label: 'Islet-1', hint: 'Explore the replacement cell blueprint' },
    { href: '/checks', label: 'Checks', hint: 'Check-0 pre-lab testing' },
    { href: '/therapeutics', label: 'Therapeutics', hint: 'Proposed protein tools' },
    ...(showOrigins ? [{ href: '/t1d-origins', label: 'T1D Origins', hint: 'What could trigger type 1 diabetes?' }] : []),
  ] },
  { title: 'The evidence', icon: 'graph', links: [
    { href: '/research', label: 'Research papers', hint: 'Read OpenIslet’s own studies' },
    { href: '/ceg', label: 'Evidence graph', hint: 'See how studies fit together' },
    { href: '/ceg/library.html', label: 'Research library', hint: 'Find papers and their sources' },
    { href: '/idea-graveyard', label: 'Idea Graveyard', hint: 'Ideas ruled out or flagged as risky' },
    { href: '/contributions', label: 'Contributions', hint: 'Contributors, proposals and research credit' },
  ] },
  { title: 'Next steps', icon: 'route', links: [
    { href: '/roadmap', label: 'Roadmap', hint: 'Steps towards a first human trial' },
    { href: '/future', label: 'The future', hint: 'Where we could save time' },
    { href: startHref, label: 'Start here', hint: 'Choose how to contribute' },
  ] },
];

export const navItems = menuSections.flatMap(section => section.links);

/** Where the project posts updates. */
export const social = {
  x: { handle: '@OpenIslet', url: 'https://x.com/OpenIslet' },
};

/**
 * Whether the MCP connector is open to the public. Set PUBLIC_CONNECTOR_STATUS=live in .env when it opens.
 * The submission form talks to the Worker whenever this or `submissionsOpen` is on.
 */
export const connectorStatus: 'planned' | 'live' =
  import.meta.env.PUBLIC_CONNECTOR_STATUS === 'live' ? 'live' : 'planned';

/**
 * Whether sending an IIP is open. The connector can be live for reading (PUBLIC_CONNECTOR_STATUS=live) while the
 * public queue is still closed. Set PUBLIC_SUBMISSIONS_OPEN=true in .env when the public queue opens.
 */
export const submissionsOpen = import.meta.env.PUBLIC_SUBMISSIONS_OPEN === 'true';

/** Discussions have a separate private review queue. */
export const discussionOpen = import.meta.env.PUBLIC_DISCUSSION_OPEN === 'true';

/** Whether the form offers "Verify my ORCID iD". Set PUBLIC_ORCID_VERIFY=true once the connector has its ORCID client id and secret. */
export const orcidVerify = submissionsOpen && import.meta.env.PUBLIC_ORCID_VERIFY === 'true';

/**
 * Photo behind the home page hero: the nuclei of an islet of Langerhans in a confocal micrograph by Masur
 * (CC BY 2.5), cropped to the nuclei panel and brightened. The footer shows the credit.
 * To go back to the drawn field of cells, set PUBLIC_HERO_BACKGROUND=cells in .env, or set `heroPhoto` to null.
 */
const heroPhotoFile = {
  src: '/hero/pancreatic-islet-nuclei.jpg',
  credit: 'Masur, CC BY 2.5 (cropped and brightened)',
  href: 'https://commons.wikimedia.org/wiki/File:PancreaticisletsDAPI.jpg',
};
export const heroPhoto: { src: string; credit: string; href: string } | null =
  import.meta.env.PUBLIC_HERO_BACKGROUND === 'cells' ? null : heroPhotoFile;

/**
 * Scenario indices are prior-anchored model outputs unfrozen in v0.8.0 with mandatory
 * prior-dominance disclosure. Set PUBLIC_SHOW_SCENARIO_INDICES=false in .env to hide them everywhere.
 */
export const showScenarioIndices = import.meta.env.PUBLIC_SHOW_SCENARIO_INDICES !== 'false';

/**
 * The picture shown when a link to the site is shared (built by social/x-profile-pack/tools/render.sh). A new look gets a new file
 * name, because apps keep a shared picture by its address; /og.png holds the same picture for older shares.
 */
export const shareImage = {
  src: '/og-islet.png',
  width: 1200,
  height: 630,
  alt: 'OpenIslet: help develop an open blueprint to accelerate a cure for type 1 diabetes.',
};

/**
 * Share pictures for single pages, the same size as the one above (built by social/x-profile-pack/tools/page-cards.mjs, which
 * holds the words on each picture). A page asks for its own with the layout's `share` setting; every other page uses shareImage.
 */
export const pageShareImages = {
  ceg: { src: '/og/ceg.jpg', alt: 'OpenIslet, open method. Context–Evidence Graph (CEG): an open method to read studies with AI without losing the experimental context.' },
  blueprint: { src: '/og/reference-designs.png', alt: 'OpenIslet reference designs. Six research designs that may include patented parts.' },
  widerAccess: { src: '/og/wider-access.png', alt: 'OpenIslet open designs. Four proposals aiming to be patent-free.' },
  'idea-graveyard': { src: '/og/idea-graveyard.jpg', alt: 'OpenIslet, Idea Graveyard. Ideas ruled out on paper, or flagged as risky: a public list, so nobody repeats a dead end.' },
  roadmap: { src: '/og/roadmap-v3.jpg', alt: 'OpenIslet, Roadmap. The path to patients. Seven stages from computer design to a possible first trial and tailored treatment.' },
  future: { src: '/og/future.jpg', alt: 'OpenIslet, The future. Faster paths and full safety checks: how AI, automated labs and physics checks could shorten waiting without cutting safety.' },
  contributions: { src: '/og/contributions.jpg', alt: 'OpenIslet, Contributions. Who has helped, and what they did: every Islet Improvement Proposal, what it changed, and who sent it.' },
  start: { src: '/og/start.jpg', alt: 'OpenIslet, Start here. Help in six steps: give any AI chat the blueprint, and it leads, one question at a time.' },
} as const;

export function pubmed(pmid: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** "2026-10-24" becomes "24 October 2026". */
export function longDate(iso: string): string {
  return dateFormat.format(new Date(`${iso}T00:00:00Z`));
}
