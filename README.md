<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/openislet-mark-dark.svg">
    <img src=".github/openislet-mark.svg" width="80" height="80" alt="OpenIslet">
  </picture>
</p>

<h1 align="center">OpenIslet website</h1>

<p align="center">The code behind <a href="https://openislet.org">openislet.org</a>, and the connector that lets AI assistants read the blueprint and send ideas in.</p>

<p align="center"><a href="https://openislet.org">Website</a> · <a href="https://openislet.org/problem">The problem</a> · <a href="https://openislet.org/blueprint">Blueprint</a> · <a href="https://openislet.org/checks">Check-0</a> · <a href="https://openislet.org/start">Take part</a> · <a href="https://github.com/openislet/openislet">Blueprint repository</a></p>

OpenIslet is an open effort to design a personalised cure for type 1 diabetes. Anyone can help with the AI tools they already have.

The **Primary Open Pathway** model estimates that at least one design clears all four hurdles in **92.68%** of scenarios with five Open designs including Open-G, which is on hold, or **92.37%** with four designs without Open-G. The plan assumes a short course of anti-rejection (immune-calming) drugs around the time of transplant, followed by planned complete withdrawal — **no lifelong anti-rejection drugs**.

The **Zero-Drug Foundation** uses the same four options without Open-G and assumes no systemic anti-rejection drugs at any stage. Its unchanged four-design estimate is **78.52%**. The cell banks require no deceased organ donors. Reference Design C (formerly Open-C), regional fallback Open-M and academic backups are outside all three estimates.

These pre-lab estimates depend on untested assumptions. They do not predict a cure rate or establish that people can safely stop treatment.

**OpenIslet is a research design, not a medical product. Nothing here is medical advice.**

## Take part

You don't need to read any code. Go to [openislet.org/start](https://openislet.org/start), give the blueprint to your own AI, look for its weak spots, and send what you find as an Islet Improvement Proposal (IIP). IIPs become issues in [openislet/openislet](https://github.com/openislet/openislet/issues).

To fix something in this repository, see [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, see [SECURITY.md](SECURITY.md).

## What's here

| Folder | What it is |
| --- | --- |
| `src/` | The website, built with [Astro](https://astro.build). Pages are in `src/pages`, words and numbers in `src/data` and `src/content`. |
| `public/` | Pictures, icons and the blueprint's downloads. |
| `connector/` | The OpenIslet [MCP](https://modelcontextprotocol.io) server on Cloudflare Workers, and the queue that turns an IIP into a GitHub issue. |
| `site-worker/` | The small Worker in front of the site. It serves the launch film from Cloudflare storage, and a private preview behind a password. |
| `scripts/` | The data sync, and the site's checks for accessibility and layout. |
| `tests/` | The website's tests. The connector's are in `connector/tests`. |
| `docs/` | How to update the site, and the queue's API. |

## Run the website locally

Use [Node.js](https://nodejs.org) 24.12.0 or later, or Node 22 starting at 22.23.4. The repository includes the published data and downloads, so you can run the site without a separate blueprint checkout.

```bash
git clone https://github.com/openislet/website.git
cd website
npm ci
npm run dev
```

Open <http://localhost:4321>. The launch film streams from Cloudflare on the [live site](https://openislet.org/about). Its [transcript](https://openislet.org/launch-film-transcript) is available locally at `/launch-film-transcript`.

To build the site and run the tests against its generated pages, use a second terminal in the same folder. These commands do not deploy anything.

```bash
export PUBLIC_DISCUSSION_OPEN=false
npm run build:live
CI_REQUIRE_DIST=1 npm test
```

Use `npm run build:discussion-staging` to check the non-indexable preview in `dist-staging`. It points to the staging connector. For the joint release after approval, set `PUBLIC_DISCUSSION_OPEN=true` for both the build and `npm run check:live`. The connector has separate switches for website discussion and read-only GitHub imports. Authors post comments on GitHub. OpenIslet displays only contributions explicitly offered and approved for publication.

### Research credit in production

For a joint public release export `PUBLIC_DISCUSSION_OPEN=true`, `PUBLIC_ORIGINS_MCP=true` and `PUBLIC_RESEARCH_CREDITS=true` before the live build and checks. Keep these switches off for a closed preview. Enable the connector first. `DISCUSSION_CREDITS` attaches credit to the confirmed GitHub revision. `DISCUSSION_CREDIT_WRITE` permits decisions and preferences. `DISCUSSION_CREDIT_PUBLIC` enables the public directory. `DISCUSSION_CREDIT_MCP` exposes the read-only tool for people who opt into both the directory and assistant use. All four connector switches take the string `true`. Preserve the existing GitHub targets, moderator list and owner. Exclude any additional founders with `DISCUSSION_FOUNDER_IDS` (comma-separated numeric GitHub IDs).

If decisions need to pause, turn off `DISCUSSION_CREDIT_WRITE` and keep the master switch on so contributors can still withdraw. Disable the two public switches to suspend listings. Recheck all four GitHub topics, the signed-out directory, My research credit and MCP after a change. Never treat an old public comment as permission to list a credit.

## Find your way around

| Page | Start here |
| --- | --- |
| [The problem](https://openislet.org/problem) | [Page](src/pages/problem.astro) and [illustrated comparisons shared with the homepage](src/components/ProblemSection.astro) |
| [Blueprint](https://openislet.org/blueprint) | [Designs, drawings and specification](src/pages/blueprint.astro) |
| [Check-0](https://openislet.org/checks) | [Pre-lab checks](src/pages/checks.astro), [interactive guide](src/components/checks/Tunnel.astro) and [data validation](src/data/checks.ts) |
| [The future](https://openislet.org/future) | [Interactive chapters](src/pages/future.astro) and [model assumptions](src/data/future.ts) |

The connector has its own steps, because it also needs the blueprint repository: see [connector/README.md](connector/README.md). To run your own copy of it, see [connector/DEPLOY.md](connector/DEPLOY.md).

## Licence

- **Code:** [Apache License 2.0](LICENSE).
- **Blueprint data and the Idea Graveyard** (copied into `src/data` and `public/downloads` from openislet/openislet): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Please credit the OpenIslet community.
- **The home page photo** is by Masur, [CC BY 2.5](https://commons.wikimedia.org/wiki/File:PancreaticisletsDAPI.jpg), cropped and brightened.
- **The fonts** are IBM Plex, under the [SIL Open Font License 1.1](https://openfontlicense.org).
- **Company logos** on the Start here page belong to their companies and are not covered by any of these.
- **Dependencies** keep their own licences.

## Contact

[hello@openislet.org](mailto:hello@openislet.org) · [@OpenIslet on X](https://x.com/OpenIslet)
