# OpenIslet connector

An [MCP](https://modelcontextprotocol.io) server on Cloudflare Workers. It lets any AI assistant read the OpenIslet blueprint and the evidence behind it, check an idea against the Idea Graveyard, and send in an Islet Improvement Proposal (IIP), which becomes a public GitHub issue. To run your own copy, see [DEPLOY.md](DEPLOY.md). The contract with the website's form is [`../docs/connector/QUEUE-API.md`](../docs/connector/QUEUE-API.md).

## Try it

You need Node.js (see `engines` in `package.json`), Python 3 for the export step, and the blueprint repository, [openislet/openislet](https://github.com/openislet/openislet), cloned next to the website's folder and named `OpenIslet`. Run `npm ci` in the website's root folder first: three of the connector's tests read website files. Then, from this `connector/` folder:

```bash
npm ci
npm run export     # once: copy the public files out of the blueprint repository (it changes nothing there)
npm run bundle     # build the data bundle into bundle/islet-1-draft/
npm test           # rebuild the bundle, then run every test
npm run seed       # load the bundle into the local R2 that wrangler uses
npm run dev        # the Worker, at http://localhost:8787/mcp (leave it running; use a second terminal for the rest)
npm run smoke      # a real MCP client asks the running Worker a few questions
npm run mock-github   # a stand-in for GitHub, to try the submission queue (see "Queue")
```

`npm run export` reads the blueprint repository at `../../OpenIslet` (or `OPENISLET_REPO`) and writes nothing there. A plain clone of the public repository already is the export, so it is checked and copied as it is, without its `.git` folder and Python caches. Exporting it again would change its manifest, and the website's numbers would stop matching it. The full working repository is exported with its own allowlist instead (`export_public_bundle()`). Either way the result is verified before `npm run bundle` uses it.

## The tools

| Tool | What it does |
| --- | --- |
| `get_origins_proposal_template` | Read the proposal form, cited step summaries, claims, findings and methods for T1D Origins. Request published AI reviews and impact ranks separately. |
| `prepare_origins_proposal` | With permission, make a 30-minute link to the filled-in Origins form. Anyone with the link can read it. The contributor confirms public posting in their browser. |
| `get_blueprint_overview` | The blueprint in plain English. Sections: summary, tests, designs, edits, environment, odds, roadmap, versions, help. Direct `design` lookup covers all 12 published designs (accepting public names like `Open-R`, `Open-Z` and legacy aliases) plus the overview-only held concept (**`Open-G`**, `Auto-GINS-Open`, early concept · on hold; rejected outside `get_blueprint_overview`). `detail: "full"` adds the technical text |
| `list_versions` | The open draft, locked versions (frozen, citable) and the planned lock dates |
| `search_literature` | Find sources across the graph and wider bibliography, with descriptive findings, restrictions and source links |
| `search_studies` | Search the core studies and their findings by words, gene, test, direction, year. Paged |
| `get_study` | One study: groups compared, every finding, paper locations and SHA-256 quote fingerprints (zero third-party verbatim quotes are republished) |
| `get_conflicting_evidence` | For a gene: supporting, qualifying, noninformative and contradicting evidence side by side, with domain-applicability and eligibility preserved |
| `check_against_graveyard` | `exact`: a core Layer-1 design (`A`, `B`, `X`) from named modules (evaluates the 10 combinatorial-grid rules), or any of the 9 off-grid published designs (`Open-S`, `Open-N`, `Open-C`, `Open-M`, `O-miR-Open`, `Arm-Z-Open-EP`, `Y`, `D`, `Z`) for an honest off-grid Stage-0 guardrail lookup without fabricating grid modules. `suggest`: an idea in words, labelled as suggestions. `list`: every module and rule |
| `get_prelab_checks` | Read OpenIslet's claim-level pre-lab verification ledger (`openislet.org/checks`, IIP-0084): open holds, live contradictions, missing/withheld checks, worked retrospective clinical cases, 12-arm applicability, and verified synthetic transport bounds (`+0.00 pp`, non-authorizing) |
| `get_open_questions` | Known weak spots, each with how it could be settled |
| `get_layer_atlas` | The evidence, DNA, protein, tissue and patient layers |
| `find_repo_sources` | Exact lookup across authorized public release files (docs, protocols, crosswalks, constructs, scripts) by IIP/OQ/Gate ID, title, or path, with release-pinned URLs |
| `search_repo_docs` | Bounded BM25 full-text search across OpenIslet-authored Markdown, protocol/crosswalk JSON, FASTA constructs, and optionally scripts |
| `search_in_file` | Exhaustive exact literal substring search across every line of one allowlisted OpenIslet-authored public file, with 1-based line numbers, chunk indices, and pinned citations |
| `read_repo_file` | Bounded section or RFC 6901 JSON Pointer reader (`<= 24 KiB` per chunk) for any OpenIslet-authored public file, with chunk-pinned citation URLs |
| `get_research_contributions` | Read research and T1D Origins credit that the contributor has approved for assistant sharing. Available when the research credit service is enabled |
| `get_contributions` | Who has contributed, and what each IIP changed, in words. No scores or rankings |
| `list_open_submissions` | Live list of IIPs currently submitted and waiting in the public review queue (sanitized metadata only — never raw issue bodies) |
| `get_submission_status` | Where a submission is. Public, so no sign-in |
| `get_review_prompt` | The prompt for the blind review, built from the draft, to paste into a fresh chat |
| `check_draft` | A dry run of the submission checks. It posts nothing |
| `submit_proposal` | Sends an IIP to the public queue. Signed in with GitHub, it opens the public issue at once; not signed in, it saves the checked files for a day and returns a link to the web form with them filled in. When `SUBMISSIONS_OPEN` is `false`, it runs the same checks and reports that submissions are closed |

13 tools select a data bundle using `version` (`draft`, `latest` or a locked name such as `islet-1.0`). This includes `get_prelab_checks`, which reports checks unavailable if the selected bundle lacks them. There is no fixed-snapshot fallback. For `get_contributions`, version only filters the list. For `get_research_contributions`, `version` filters the published revision that adopted the work. Eight tools take no version argument. The list includes list_versions, list_open_submissions, get_submission_status, get_review_prompt, check_draft, submit_proposal, get_origins_proposal_template and prepare_origins_proposal. Every answer starts with a plain-English summary, ends with the version it came from, and comes with `structuredContent` for programs. Three prompts (`draft_a_proposal`, `blind_review`, `submit_my_proposal`) and six resources (the blueprint, the Idea Graveyard, versions, the review template, open questions and each study) are published too.

## Reading T1D Origins

Call `get_origins_proposal_template` with `{}` for the form and six-step index. The evidence is read-only, including when draft links are disabled. Readers weigh the findings themselves.

| Arguments | Result |
| --- | --- |
| `{"step":2,"view":"summary"}` | Cited summary, context, open question and a list of claim links |
| `{"step":2}` | One complete claim per page. Follow `evidence.next` through the last record, which covers the wider step. |
| `{"claim":"2.1"}` | All findings for and against claim 2.1, plus context, limits, gaps, sources and full wording where available |
| `{"claim":"2"}` | Findings about step 2 as a whole |
| `{"finding":"E2.1a"}` | The cited finding with its full claim and comparison. A finding keeps its original number when it moves to another claim. |
| `{"step":2,"view":"methods"}` | Data, methods and publication links |
| `{"point":"2.1"}` or `{"step":2,"view":"points"}` | Legacy source rows, with links to the present claims. Two entries in one source row can concern different claims. |

A claim may have several findings on either side. An empty side means there is no listed finding there. Missing tests and shared samples appear separately. New proposals can follow this structure in the steps field. Only the author can confirm public posting.

### Checking AI repeatability

Use `review` on its own with the same read-only tool, `get_origins_proposal_template`. It reads the website’s approved round. It cannot run an assessment, accept a ballot or publish anything. Publication requires an exact match to the current evidence, the authorised result digest and five complete blind reviews per question from each of at least two verified models. Until these checks pass, every valid lookup returns `review.status="unavailable"` and a link to the evidence. The connector never falls back to a previous round.

**Middle allowed (D3) is the default for every review lookup.** Use `"round":"optional"` to select it explicitly. Choose `"round":"required"` for Direction required (D2). Keep the selected round on each follow-up, including impact rankings. An omitted selector always opens D3, even after a D2 request. Each review link includes `?round=optional` or `?round=required`. Standalone evidence lookups such as `{"finding":"E2.1a"}` are independent of either round.

| Arguments | Result when published |
| --- | --- |
| `{"review":{}}` or `{"review":{"round":"optional"}}` | Middle allowed. Summaries for all six steps and the separately judged overall question, with round ID, evidence version and SHA-256 digests of the authorised results, evidence, questions, rubric and prompt |
| `{"review":{"round":"required"}}` | Direction required. The same seven questions with forced-choice counts and results excluding tie-breaks. |
| `{"review":{"round":"optional","question":"step-6"}}` or `{"review":{"round":"required","question":"overall"}}` | Per-model medians, ranges, agreement, middle or forced-choice counts, model keys, IDs, effort and settings digests |
| `{"review":{"round":"required","question":"overall","model":"MODEL_KEY"}}` | Five repeats with marks, dates and links. Substitute the key returned by the question lookup. |
| `{"review":{"round":"required","question":"overall","model":"MODEL_KEY","run":3}}` | One review with reasons, uncertainty and links to the findings cited on both sides |
| `{"review":{"round":"optional","impact":{"step":2}}}` | Numbered claims in step 2 ordered by impact, with a separate link to wider-step findings |
| `{"review":{"round":"optional","impact":{"claim":"2.1"}}}` | Findings ranked within claim 2.1. Each row links to its current evidence record and identifies its role. |
| `{"review":{"round":"optional","impact":{"claim":"2"}}}` | Findings about the wider step only |

Only D3 permits a middle mark of zero. A reviewer can mark the evidence balanced or the question unresolved. Opposing model medians remain separate. Never count them as a zero or pool reviews across rounds. In D2 a forced choice flags a slight preference when the evidence was too close to decide reliably. Excluding these choices does not change the original medians.

Each model contributes one median of five blind repeats. A split between the two central model medians stays visible. The range spans the observed repeat marks. Agreement describes consistency on the same evidence and gives no independent experimental confirmation. Review results have no effect on Islet-1 odds.

The comparison shows the middle marks in brackets on a scale from −3 (strongly against) to +3 (strongly for). Programs can use `review.direction_scale`, each question’s `middle` and `direction_plot`, and its optional `impact_lookup` for the next call.

Impact ranks require a separately authorised projection bound to the same round and evidence. Without it an impact request returns `review.status="unavailable"`. Use only `round` and `impact` inside `review` for rankings. In `review.impact.rows`, `middle` preserves both model medians, including equal values. A null pair means at least one model ranked the item in fewer than three of its five reviews. `ranked` counts reviews out of ten and `tied` counts reviews that assigned a shared rank. Rank 1 means greatest impact within that list. List position is never a substitute for a missing rank. Ranks cannot establish support, probability or effect size. Follow a row’s `lookup` to compare findings or read the full evidence.

## Reading the evidence

Start with `search_literature` for a paper, including reports outside the scoring data. An empty request browses all 10,671 publication records in stable key order. The graph covers 2,878 study and report records. Its core has 1,289 records. The other 1,589 reports include 4,249 descriptive findings and 69 restricted outcome entries. Different papers may describe the same people. Search labels and descriptive findings do not enter rankings, pooled estimates or odds.

- `{"query":"graft survival","scope":"graph","limit":3}` searches the titles, identifiers, authors, journal, subject terms, design tags and available descriptive findings. Each term must occur in the publication record. The words can occur in different outcomes.
- `{"pmid":"22996144"}` returns the publication, its outcome descriptions and the limits of each. Check the cited source before applying a result. A source link may point to a related edition.
- `{"reference":12}` locates a numbered reference in the paper. `{"hurdle":"H3"}` selects reports with an outcome related to recurrent autoimmunity. Reports include all outcomes to preserve context.
- Use `scope` to restrict the search to `core`, `descriptive` (including reports on hold), `graph` (both) or `bibliography` (references outside the graph). For detailed results on a core study, call `get_study`. Use `search_studies` to search structured core findings.
- Repeat all arguments with the returned `next_cursor` as `cursor` until it is null. Pages contain up to ten whole records. A changed query or data snapshot requires a fresh search.

The bundle reads the [expanded graph](https://github.com/openislet/openislet/blob/main/data/extracted/context_evidence_graph.json) through a separate checked index. Requests fetch matching pages on demand. The core search, study records and scoring inputs continue to use the compatibility graph.

## Switches

Set in `wrangler.jsonc` (`vars`) or the Worker's environment. [DEPLOY.md](DEPLOY.md) lists every setting.

| Variable | Default | Meaning |
| --- | --- | --- |
| `ACTIVE_BUNDLE` | `islet-1-draft` | The bundle that answers when no version is asked for |
| `SUBMISSIONS_OPEN` | `true` (`wrangler.jsonc`; `false` in code fallback) | The master switch for the whole queue: `submit_proposal`, the web API, and the connector's sign-in |
| `UNFREEZE_SCENARIO_SCORES` | `true` | Whether the design scores appear (only in the designs section, always with their caveat) |
| `SHOW_SIMULATED_SURVIVAL` | `true` | Whether the patient layer shows its simulated "5-year survival" percentages. They always come under the layer's scope note. Set to `false` to hold them back |

## Queue

Three ways to send an IIP, all ending as a **public GitHub issue opened by the OpenIslet bot** that names the contributor: the web form on openislet.org (`/api/*`), `submit_proposal` signed in (the connector's own GitHub sign-in), and `submit_proposal` not signed in (a link to the form with the files filled in). Identity is GitHub only. A name, an ORCID iD and an X handle are optional text, shown as stated by the contributor, except an ORCID iD verified with ORCID on the form (`/api/orcid/*`). The connector itself runs only deterministic format/duplicate checks and posts the first "Automatic checks" comment on each issue. Separately, a public shadow-mode automated reviewer (`OpenIslet/automated-reviewer`) logs non-binding benchmark evaluations to its own review log without closing or deciding issues; a human maintainer makes every final decision during the weekly AI-assisted review.

| Piece | Where |
| --- | --- |
| The rules: staging, sign-in state, retries, limits, posting | `src/core/queue/service.ts` |
| GitHub (sign-in code, who signed in, the bot's signed token, issue, comment) | `src/core/queue/github.ts` |
| The issue body, labels, the first comment, the signed marker | `src/core/queue/issue.ts` |
| The web API, CORS, request limits | `src/queue-http.ts` |
| The connector's sign-in for AI apps (`@cloudflare/workers-oauth-provider`) | `src/connector-oauth.ts`, `src/oauth-pages.ts` |
| Routing (`/mcp` open for reading; with a valid token it also says who is signed in) | `src/worker.ts` |
| A stand-in for GitHub, and a checker for the issue marker | `scripts/mock-github.mjs`, `scripts/verify-marker.mjs` |

**Try the whole flow on your computer (no accounts).**

```bash
npm run seed          # once, if you have not
npm run mock-github   # terminal 1. The first run writes .dev.vars (see .dev.vars.example) with throwaway secrets
npm run dev           # terminal 2: the Worker at http://localhost:8787
```

Then use the website's form (see "Step 0" in [DEPLOY.md](DEPLOY.md)), or drive it with `curl`. `draft.md` and `review.md` are any two files that pass `check_draft` (the tests build a pair in `tests/fixtures.ts`):

```bash
API=http://localhost:8787
SECRET=$(python3 -c 'import secrets; print(secrets.token_hex(16))')      # a browser keeps this in sessionStorage
HASH=$(printf %s "$SECRET" | shasum -a 256 | cut -d' ' -f1)               # and sends only its hash
BODY=$(jq -n --rawfile d draft.md --rawfile r review.md --arg h "$HASH" '{draft:$d, review:$r, consent:true, binding_hash:$h, contributor:{name:"Ada Lovelace"}}')

curl -s -X POST $API/api/begin -H 'content-type: application/json' -H 'origin: http://localhost:4321' -d "$BODY" | tee begin.json
# { "authorize_url": "http://127.0.0.1:8788/login/oauth/authorize?...", "expires_at": "...", "staged_id": "..." }

# The browser goes to authorize_url. The mock signs in at once and sends it back with a code and the state:
LOCATION=$(curl -s -i "$(jq -r .authorize_url begin.json)" | grep -i '^location:' | tr -d '\r' | cut -d' ' -f2)
CODE=$(python3 -c 'import sys,urllib.parse as u; print(u.parse_qs(u.urlparse(sys.argv[1]).query)["code"][0])' "$LOCATION")
STATE=$(python3 -c 'import sys,urllib.parse as u; print(u.parse_qs(u.urlparse(sys.argv[1]).query)["state"][0])' "$LOCATION")

curl -s -X POST $API/api/complete -H 'content-type: application/json' -H 'origin: http://localhost:4321' \
  -d "{\"code\":\"$CODE\",\"state\":\"$STATE\",\"binding\":\"$SECRET\"}"
# { "submitted": true, "issue": { "number": 1, "url": "..." }, "record_id": "IIP-0001", "contributor": { "github": "mock-contributor", "name": "Ada Lovelace" } }

curl -s http://127.0.0.1:8788/_mock/issues | jq '.[0]'                       # the issue as the Worker opened it
```

`open http://127.0.0.1:8788/_mock/` shows the same in a page. To rehearse a failure: `curl -X POST http://127.0.0.1:8788/_mock/mode -d '{"mode":"down"}'` (other modes: `refuse_code`, `decline`, `issues_fail`, `app_suspended` for a suspended or uninstalled app, `slow_issues` for an issue that takes six seconds to open, `ok`); to change who signs in: `curl -X POST http://127.0.0.1:8788/_mock/user -d '{"login":"someone"}'`. The local settings let the website's dev addresses (`localhost:4321`, `localhost:4400`, `127.0.0.1:4321`) call the API, and loosen the per-address and per-account limits so a day of testing is not cut short. Use `localhost`, not `127.0.0.1`, for the connector's own sign-in (`http://localhost:8787/authorize`): the sign-in is built on the address it was reached at.

## The data bundle

`npm run bundle` turns the public export plus the website's own content (read from its source files, so the two never disagree) into `bundle/<id>/`. `meta.json` lists every file with its SHA-256 and one fingerprint for the whole set. Building twice gives the same fingerprint, and a bundle built with `--frozen` is never overwritten with different content.

**The rights guard.** The export caps verbatim quotes at 240 characters per paper, but some other fields carried sentences from papers. The builder withholds those fields. When the source texts are on the machine it then proves that no sentence from a paper remains in the bundle except the capped quotes and bibliographic details, and fails the build if one does. `meta.json` records whether that proof ran.

## What the tests prove

- `graveyard.contract.test.ts`: the TypeScript Idea Graveyard checker gives the same rules, severities and reasons as the blueprint repository's Python for **every design**, and the counts equal the numbers on the website (blocked and remaining).
- `bundle.contract.test.ts`: counts, version dates and numbers equal the website; at most 240 verbatim characters per paper; the paper wording the export leaks is withheld; every file matches its SHA-256; the build is repeatable; a locked version cannot be rebuilt with different content.
- `tools.test.ts`: fixed questions to every tool through the real MCP server, including scores always carrying their caveat, aliases, paging, version handling, long and out-of-range input, the scope note on the patient layer and the closed queue.
- `queue-*.test.ts`: the submission queue, with a fake GitHub, a fake clock and in-memory KV (no network, no account). The contributor fields (ORCID check digit), the issue body and what is done to a contributor's text (mentions, `</details>`, fake markers), the GitHub module (the bot's signed token), every endpoint and error code, single-use sign-in state and the binding, repeated calls, rate limits, CORS, nothing written while closed, the connector's sign-in and `/mcp` (open for reading, a bad token is a 401), the three situations of `submit_proposal`, the design labels, and that no secret, token or address ever appears in a response, a log line, an issue or a storage key.
- `draft.test.ts`: `check_draft` and `submit_proposal` against drafts and reviews written to the website's templates, including a quote credited to the wrong paper, a quote matched by its fingerprint, and hostile files built to slow the parser (they run in milliseconds, because `check_draft` is open to anyone).

## Layout

```
src/core/       the work, with no dependency on the Worker runtime: search, studies, graveyard, draft checks, ...
src/core/queue/ the submission queue: rules, GitHub, the issue, limits (also runtime-free)
src/server.ts   wires the core to MCP (tools, prompts, resources)
src/worker.ts   the Cloudflare Worker (stateless, one McpServer per request; routes /mcp, /api/* and the sign-in)
src/queue-http.ts, src/connector-oauth.ts, src/oauth-pages.ts   the queue's web API and the connector's sign-in
src/queue-limits.ts   the QUEUE_LIMITS Durable Object: exact posting limits and one issue per IIP (rules in src/core/queue/limits.ts)
scripts/        export, build-bundle, golden-graveyard.py, seed-local-r2, smoke-http, mock-github, verify-marker, sign-out-account (ends one GitHub account's AI-app sign-ins)
tests/          the suites above, plus golden/graveyard-grid.json (what the Python says for every design)
.dev.vars.example   local settings for `npm run dev` with the GitHub mock (copied to .dev.vars, which is not committed)
data/           open-questions.json (curated: the weak spots listed in the blueprint)
```

## Licence

Code: Apache-2.0. Project-authored data and text: CC BY 4.0. Third-party verbatim excerpts remain the copyright of their authors and publishers.
