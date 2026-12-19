# Updating the website

The website's numbers, design scores, downloads, and unified specification tables come from data files via `npm run sync-data` (and are verified fail-closed via `npm run sync-data -- --check`), so no metric or design registry entry is typed twice. Plain-English blueprint explanations, per-edit notes, odds and open questions live in the hand-written files listed in Step 3 and in the table below.

## Keep project facts current on every release

Someone arriving from a search should be able to check what a number counts, when it was current and where it came from. Keep the homepage about the goal, the blueprint about the designs and Start here about contributing. Link to [project facts](https://openislet.org/facts) for figures and sources. Its [plain text edition](https://openislet.org/llms.txt) uses the same data.

1. **Review the meaning.** Check the draft revision and its date, the research stage, the Open designs in the primary model, which are on hold and which assumptions change the results. Distinguish the Reference ranking from the Open pathway. A model estimate describes a scenario and cannot predict a patient's outcome. Keep library sources, graph records and ranking records separate. Their overlaps prevent adding them up.
2. **Refresh the sources.** After updating the science registry and its manifest, run `npm run facts:readme` in the website checkout. It updates only the dated count sentence in the science README. Review the prose and model figures by hand. Regenerate the science manifest if the README changed. Run the sync, export and bundle steps below, even for changes confined to the contributor prompts or connector. Use the same checked public science export for the bundle and the public repository.
3. **Check the science files before publishing.** In a clean copy of the public science repository with its Python dependencies installed, run `python3 -B scripts/generate_release_manifest.py --verify-public-bundle` and `python3 -B -m pytest -p no:cacheprovider tests`. If a checksum differs, trace the source change and regenerate the affected verification records. Confirm which results changed before updating the manifest. Keep historical records intact.
4. **Check the release.** When the public bundle changes, publish its verified generation and run `node scripts/published-sources.mjs --write` before building the live site. Run `npm run build:live`, `npm run check:live` and `CI_REQUIRE_DIST=1 npm test`. The live build check includes `npm run check:facts`. It compares the release, pinned sources, README, connector bundle, facts pages, starter pack and copy buttons. Resolve differences at their source and repeat the affected steps.
5. **Try both routes.** On desktop and mobile, check the one-line link and full pack in step 1 of [Start here](https://openislet.org/start), then copy a sample proposal for a fresh chat in step 4. The browser checks the pack against the page digest. A mismatch should ask for a refresh. Check the connector route separately. Keep the review independent and never submit a test proposal.
6. **Verify what readers receive.** Once the public README, website and connector are live, run `npm run check:facts:live` from the checkout used for the build. It compares the served pages, text, pack, pinned README and public GitHub README to the build and checks the live MCP overview. Stop on a mismatch, check the active generation and rebuild or roll back the affected surface. Record the generation and both public commits with the result.

## When the blueprint changes (a new version or merged IIP)

1. Update the blueprint and regenerate `data/protocols/blueprint_spec_registry.json` (`PYTHONDONTWRITEBYTECODE=1 python3 -B scripts/build_blueprint_spec_registry.py`) in the OpenIslet repository (`../OpenIslet`) as usual.
2. Refresh the website's numbers, downloads, and generated `src/content/blueprint-spec.md`:

   ```bash
   npm run sync-data
   npm run sync-data -- --check
   ```

   This copies the data files, compiles `src/content/blueprint-spec.md` deterministically from `src/data/spec-template.md` + `../OpenIslet/data/protocols/blueprint_spec_registry.json` (never edit `src/content/blueprint-spec.md` by hand!), and rewrites `src/data/release.json` (version, date, counts, design scores, registry SHA-256) and `src/data/references.json` (citations for the specification). Every number on the site is read from those files.

3. Walk all hand-written website surfaces so prose never lags behind the registry: `/blueprint` Open track (`src/data/openTrack.ts`, `src/components/OpenTrack.astro`, `src/components/OpenDesignBlueprint.astro`), `/blueprint/reference` Reference track (`src/components/BlueprintFigure.astro`, `src/data/blueprint.ts`), unified `/blueprint#spec` & `/blueprint/reference#spec` prose template (`src/data/spec-template.md` + `src/data/references.extra.json`, then re-run `npm run sync-data`), `/blueprint#odds` (`src/data/success-probability.json`), open questions (`connector/data/open-questions.json`), `/idea-graveyard` (`src/data/graveyard.json`), Home tests & layers (`src/data/gates.ts`, `src/components/BuildLayers.astro`, `connector/src/core/layers.ts`), and `/roadmap` (`src/data/roadmap.ts`).

4. Record the contribution in `src/data/contributions.json` and the change in the changelog. **Only after release.** The changelog starts when the open draft opens on 1 November 2026, and nothing done before then is reported, so `src/data/changelog.json` is empty until that day and the script refuses entries dated earlier. From 1 November:

   ```bash
   npm run changelog -- \
     --version v0.8.1 \
     --title "A short title" \
     --summary "One plain sentence." \
     --fixed "What changed." \
     --contribution IIP-0002
   ```

   Use `--added`, `--changed`, `--fixed` and `--removed` as many times as you need. The date defaults to today.

5. Rebuild the connector's data bundle (after any edits to `blueprint-spec.md`, `open-questions.json`, `graveyard.json` or `roadmap.ts`), so the connector and `/openislet-starter-pack.md` match the site:

   ```bash
   npm --prefix connector run export    # copies the public blueprint files from the sibling folder OpenIslet (or OPENISLET_REPO)
   npm --prefix connector run bundle    # builds connector/bundle from that copy and this site's src/data
   npm --prefix connector test          # checks that every number the connector gives equals the site's
   ```

6. Complete the release and live checks under [Keep project facts current](#keep-project-facts-current-on-every-release).

## Where each thing lives

| To change | Edit |
| :-- | :-- |
| The concise specification on both `/blueprint#spec` and `/blueprint/reference#spec` | `src/data/spec-template.md` (source template) + `../OpenIslet/data/protocols/blueprint_spec_registry.json`, then run `npm run sync-data` to compile `src/content/blueprint-spec.md` (do **not** edit `src/content/blueprint-spec.md` by hand; verify with `npm run sync-data -- --check`). Cite papers as `[Author 2024](#ref-PMID)`. |
| The "Realistic chance of working" estimates and wording on the Blueprint page | `src/data/success-probability.json` (change a percentage and `lastUpdated`; the combined figures work themselves out. See "The chance-of-working estimates" below) |
| The changelog (empty until the open draft opens on 1 November 2026) | `npm run changelog`, or `src/data/changelog.json`. The entries from before release are kept privately in `private/` |
| Who has contributed, and what each IIP changed | `src/data/contributions.json` (one record per IIP, with its outcome in words and any follow-ups. The outcomes and their wording are in `src/data/contributions.ts`. There are no scores) |
| Idea Graveyard entries | `src/data/graveyard.json` |
| Shared facts and their evidence links | `src/data/projectFacts.ts` feeds `src/pages/facts.astro` and `src/pages/llms.txt.ts`. Check the opening of `connector/src/core/blueprint.ts` and the connector instructions in `connector/src/server.ts` too. |
| Copy-paste prompts in the Start here guide (connector route and copy-and-paste route) | `src/data/prompts.ts`. Each explore prompt has `text` (with the connector) and `pasteText` (with the starter pack) |
| The copy-and-paste starter pack | `src/pages/openislet-starter-pack.md.ts` (it reads the specification, the Idea Graveyard rules and `connector/data/open-questions.json`) |
| The web form for sending an IIP, and where GitHub sends people back | `src/pages/submit.astro`, `src/pages/submit/finish.astro`, `src/scripts/submit.ts`. The contract with the Worker is `docs/connector/QUEUE-API.md` |
| Open designs (see `src/data/primaryPathway.ts` for the current model subset) and Reference designs (including Design C, formerly Open-C) | `src/data/openTrack.ts` & `src/components/OpenDesignBlueprint.astro` (Open track), `src/data/blueprint.ts` (Reference edits, notes and Design X proposals), `src/components/BlueprintFigure.astro` (Reference drawing), `src/components/designs/DesignScene.astro`, `src/components/Designs.astro`. Scores and registry tables come from `npm run sync-data` |
| How to connect each AI assistant, and the date its steps were last checked (`checkedOn`, shown on Start here). An assistant can have a second way, folded away (`alt`: the command line, or a browser) | `src/data/connect.ts` |
| The company marks on the assistant buttons | `src/data/assistantMarks.ts` (read the note at the top first: where each file came from, each company's rules, and the Anthropic check before launch) |
| The five tests, in plain English | `src/data/gates.ts` |
| Downloads on the Blueprint page | `src/data/assets.json` |
| The contact address (`hello@openislet.org`) | `contact.email` in `src/data/site.ts`, and `CONTACT_EMAIL` in `connector/src/core/contact.ts` (a test checks they match) |
| The version plan (open draft, quarterly locks) | `src/data/versions.ts` (the connector reads it too). The 1 November dates assume the launch is ready. If it is not, move `opens` (and the locks, if they move too) there and nowhere else: every page, the changelog picture and the connector read it, and `tests/launch-date.test.mjs` fails if a date is typed in anywhere else. |
| The roadmap: Stage 0 in full, Stages 1 to 6 as a short outline and the partner and open-source statement | `src/data/roadmap.ts` (see "Changing the roadmap" below). The connector's `roadmap` section reads it too |
| Roadmap illustrations and stage icons | `src/components/roadmap/` (`StageArt0` to `StageArt6`, `StageIcon`, `WayArt`) |
| Whether the connector is live, whether IIPs can be sent, whether search engines may list the site | `PUBLIC_CONNECTOR_STATUS`, `PUBLIC_SUBMISSIONS_OPEN` and `PUBLIC_INDEXABLE` in `.env` (see `README.md` for the launch-day settings). Start here always opens on the copy-and-paste route, with "Connect with MCP" as the other choice (`/start?route=mcp` opens it); `PUBLIC_CONNECTOR_STATUS` is read by the Submit page only |
| The picture shown when a link is shared | `social/x-profile-pack/tools/gen.mjs`, then `social/x-profile-pack/tools/render.sh` (writes `share-card-1200x630.png`; copy it into `public/` under a new name and point `shareImage` in `src/data/site.ts` at it) |

## Changing the roadmap

Each stage on `/roadmap` is one object in `src/data/roadmap.ts`. Keep the page current as the plan evolves.

**The rule (decided 25 October 2026).** OpenIslet's own work is Stage 0, the blueprint, and it is shown in full: what happens, a pass, a stop, what is not known, where it stands, and the detail for scientists. Stages 1 to 6 are a short outline only (a summary, why the stage exists, and who carries it out). They are meant for partner organisations (a research institute, an AI lab or a biotech company) or for any organisation that takes the open blueprint (CC BY 4.0). Do **not** add steps, sizes, schedules, protocols or pass and stop numbers for Stages 1 to 6, in the data, the pictures or the connector. Detailed plans stay private. The text that was on the site before the rule is kept in the git-ignored `private/` folder.

1. To change Stage 0, edit its object. Plain English first; technical detail goes in `science`, which sits under "For scientists".
2. To change a later stage, edit its `summary` and `why` only. Keep later stages conditional and undated.
3. The statement about partners and open-source adopters is `afterBlueprint` in the same file (`heading`, `lead`, `ways`, `note` and `oneLine`). The page and the connector both show it. The cards for Stages 1 to 6 stay free of detail: a connector test checks this.
4. Run `npm --prefix connector run bundle && npm --prefix connector test` (`npm test` rebuilds the bundle too). That rebuilds the connector's data bundle so the connector's roadmap matches the website, and checks that the later stages carry no steps or numbers.

The long blueprint download (`ISLET-1-BLUEPRINT.md`) comes from the science repository and may hold more than the website shows. Whether it should is for the science side to decide.

## The Blueprint drawing

`src/components/BlueprintFigure.astro` draws the cell, the DNA strip and the graft for the original six Reference designs (`A`, `B`, `X`, active Wave-6/Mega-Wave `Y` [`ISLET1_DESIGN_Y_V3`], autologous `D` [`ISLET1_DESIGN_D1B_LEAN_K2`], and `Z` [`Arm Z-EnSC`]) on one sheet, and shows the design the buttons choose. It is built so that it cannot drift from the rest of the site:

- **The DNA strip** is made from `src/data/blueprint.ts`: each box is one element of the locus the edit-by-edit diagrams show (protein-coding, control region, linker, insulator, switched off, kept, single-letter change), with the same widths. Change a locus there and the strip changes. The key under the strip lists only the kinds this design uses.
- **The cell** is placed with a few numbers at the top of the file (`C`, `R`, the angles in `flags`, `balls` and `hex`, and the `pins` table). Surface proteins sit on stalks around the membrane; what is inside (SERPINB9, iCasp9, TYK2, the INS mark) has a fixed slot.
- **The graft** is to scale: 350 µm thick, clusters of 120 µm or less, the central oxygen layer about a third of the thickness (the model's own proportion, `CENTRAL_LAMINA_HALF_WIDTH_FRACTION = 0.34` in the science repository). The scores for all three designs assume the same graft.
- **The rule for any change:** a number sits beside the part it names and never on it, a leader line joins them when they are more than a few units apart, and no label touches another. After a change, run `node scripts/audit/figure-shots.mjs` and look at the three designs, then `axe.mjs`, `keyboard.mjs` and `sweep.mjs`.

## The chance-of-working estimates

The "Realistic chance of working" section on `/blueprint` reads `src/data/success-probability.json`. Each of the four hurdles has two percentages, `singleArmPct` (one design on its own) and `threeArmPct` (three designs tested side by side), plus its wording. The two combined figures are worked out from them (each hurdle's percentages multiplied together), so to update the odds you change a percentage, set `lastUpdated`, and nothing else. A value outside 0 to 100, or an empty text, stops the build with a message. These are the blueprint team's estimates, not measurements (26 October 2026), and the page says so. Change them when new human trial data or OpenIslet lab results arrive, and say what moved in the changelog once the changelog has started.

## Design X

Design X (the challenger) is Design A plus one INS base edit, with three proposals that are not built or scored. Its scores are read from the science export by `npm run sync-data` (the grid challenger in `champion_challenger_portfolio`). The sentence comparing it with Design A is worked out from the scores (`xAgainstA` in `src/data/scenarios.ts`), so it cannot go stale. The name covers two separate ideas, shown as two cards (`twoIdeas` in `designX`): the scored comparison, and the molecular proposal, a written proposal whose DNA is not built, with no score. The scored comparison ties for second place with another one-edit design, so its rank says "tied". To change its words, edit `designX` in `src/data/blueprint.ts` and section 4.6 of `src/content/blueprint-spec.md`. If the science side materialises the proposals and scores them, replace the "Still on paper" cards with real edits and scores.

## Share pictures

The picture an app shows when a link is shared is `shareImage` in `src/data/site.ts`. Six pages have their own (`pageShareImages` in the same file, files in `public/og/`): a page asks for its picture with `share="…"` on its `<Layout>`. Each picture needs its own `alt` there, saying what the picture says. A changed picture gets a new file name, because apps keep a shared picture by its address.

## The home page's sliding rows and tabs

On a narrow screen the three designs, the five layers and the six steps each sit in a row that slides sideways (`data-slider` on the row; `src/scripts/slider.ts` adds the dots under it). The five tests share one panel with five tabs (`src/components/FiveTests.astro`); without scripts all five show, one under the other, so nothing depends on the script to be read. The "Latest changes" row is `latestCredited()` in `src/data/contributions.ts`: it shows each record's own summary in full, never cut short.

## The launch film

On a first visit to Home the film opens full screen in the browser's own player, always with its sound on: it is never started muted. A browser starts a video with sound by itself only on a site the person has used before, so most first visits wait on the film's first picture until the player's play button is pressed (or, before it starts, a click anywhere on the picture, which Chrome on a computer does not do by itself). A small ✕ in the top-right corner is the site's only button on it; Esc closes it too, and it closes itself at the end. The picture is as big as fits, with nothing under it (the player's controls fade over it, as in any player), and it always leaves that corner clear: above the picture on an upright phone, beside it on a phone on its side. It opens by itself once per browser. It waits for play on a device set to reduce motion or save data, and it stays shut for a link to part of Home and in automated browsers (so the audits see the page). The hero's "Watch the launch film" link and the poster at the top of About open it any time (About never opens it by itself: `<FilmIntro auto />` is on Home only). The code is `src/components/FilmIntro.astro`, and the names of the files are in `src/data/film.ts`.

The two video files (1080p for computers, 720p for phones) are in the R2 bucket `openislet-media`. `site-worker/media.js` serves them at `/media/<file>`, with byte ranges, which iPhone Safari needs (static files can't answer ranges, and must be under 25 MiB). The live site sends only `/media/*` to the Worker (`run_worker_first` in `wrangler.site.jsonc`); staging serves it behind the password. The bucket must exist, with the files in it, before either site is deployed. The poster is a static file in `public/film/`.

**A new cut:** make its 1080p and 720p web copies with new file names, upload both (`wrangler r2 object put openislet-media/<name> --file <file> --content-type video/mp4 --remote`), add its poster to `public/film/`, change the names in `src/data/film.ts`, then build and deploy. Old files can stay in the bucket until nobody can have the old page open.

## Security headers

Every build ends by writing the site's security headers (`scripts/security-headers.mjs`, run from `astro.config.mjs`): a Content-Security-Policy that lets in only the site's own files, the connector named in each page's `data-api`, the small scripts written into the pages, each by its hash, and Cloudflare Web Analytics' script (`static.cloudflareinsights.com`, which Cloudflare adds to each page for the visitor counts). Nothing is typed in by hand, so a new inline script or connector address needs nothing from you. The live site gets the headers from `<outDir>/_headers`; staging answers from its password Worker, which `_headers` does not reach, so `site-worker/staging-gate.js` imports the same list from `dist-staging/security-headers.json` (build before deploying). The build stops on an inline event handler (`onclick="…"`) or a `javascript:` link, because the policy would block it: put the handler in the page's script instead. To see the headers locally (`astro preview` does not send them), build, then run `connector/node_modules/.bin/wrangler dev -c wrangler.site.jsonc --port 4601` for the live setup, or add `--env staging --var STAGING_PASSWORD:local-only-test` for the password copy (it serves `dist-staging`).

## Dependencies and `npm audit`

`npm audit` lists advisories against Astro 5 and the packages it pulls in (sharp, zod and esbuild). The only fix it offers is Astro 7, a major upgrade that is planned for after launch, not made in a hurry. None of the advisories reaches visitors:

- The site is built into static files (`astro.config.mjs` sets no `output` and no adapter), and the Worker in front of it, `site-worker/`, has no dependencies. Astro, sharp, zod and esbuild run only on a computer that builds or previews the site.
- The advisories concern server rendering, the dev server, image optimisation, view transitions and templates fed with user input. The site renders nothing on a server, uses no `astro:assets` images, view transitions or MDX, and puts no visitor input into a template (the Submit page works in the visitor's browser).

The connector shows no advisories, in its production dependencies or its development tools (`npm --prefix connector audit`). When you update Astro, run `npm test`, `npx astro build` and the checks in `scripts/audit`, then run both audits again.

## Plain-English rules for copy

- Write for someone who has type 1 diabetes and no science background. Put gene names and technical detail after the plain explanation.
- Say "test", not "gate". Say "design", not "stack". Say "switch off", not "knock out".
- Leave money out of the copy.
- Do not type a number that is in `release.json`. Use the data, or a `{{token}}` (see `src/data/specTokens.ts`), so it cannot go stale.
