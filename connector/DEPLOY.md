# Running your own copy of the connector

This guide takes you from a clone to a live connector that reads the blueprint and, when you switch it on, turns each Islet Improvement Proposal (IIP) into a public GitHub issue. Nothing here needs OpenIslet's accounts: you use your own. Every address below is a placeholder: `YOUR-SITE` is where your website runs, `YOUR-CONNECTOR` is the Worker's address, and `YOUR-ORG/YOUR-QUEUE` is the repository that receives the issues.

**What you create:** one GitHub App (it is both the sign-in and the bot), two Cloudflare KV stores, one R2 bucket for the data bundle, three secrets and a few settings. Before deploying your own copy, change `"SUBMISSIONS_OPEN"` from `"true"` to `"false"` in `wrangler.jsonc` so the Worker answers "not open yet" while you finish steps 1 to 9.

The values already in `wrangler.jsonc` (the `openislet` names, the GitHub App numbers, the store ids) belong to OpenIslet. Replace all of them with yours. The contract between the website's form and the Worker is [`../docs/connector/QUEUE-API.md`](../docs/connector/QUEUE-API.md).

Steps 0–10 cover the IIP queue. Research comments and Origins Candidate Proposals (OCPs) use a [separate read-only GitHub App](DISCUSSION.md#read-only-github-discussions-connection). Keep IIP posting permissions separate. Authors post publicly on GitHub themselves. A sharing line offers a copy to OpenIslet. A human reviews each original, reply and revision before the website shows it. For that deployment, follow [Upgrading an existing connector](#upgrading-an-existing-connector).

## Before you start

- Node.js as in the root `package.json` (`engines`), and `npm ci` done in this folder. Every command below runs from `connector/`.
- A GitHub organisation or account to own the App and the queue repository, and a Cloudflare account (see "Limits").
- **Make the queue repository public before you open the queue.** Issues in a private repository are private too, so a public submission promise needs a public repository.

## Step 0. Try it all on your computer first

A small program stands in for GitHub, so you can watch the whole flow, and its errors, with no account. Follow "Queue" in [`README.md`](README.md). To see the website's form against it, set `PUBLIC_QUEUE_API=http://127.0.0.1:8787`, `PUBLIC_SUBMISSIONS_OPEN=true` and `PUBLIC_CONNECTOR_STATUS=live` in the website's `.env`.

## Step 1. Create the labels (optional)

The Worker puts labels such as `submission`, `status:queued`, `type:*`, `test:*` and `design:*` on each issue; they are listed in `src/core/queue/issue.ts`. GitHub creates a missing label on first use, without a colour or description. Create them yourself with `gh label create NAME --repo YOUR-ORG/YOUR-QUEUE --color RRGGBB --description "..."` if you want a tidy list.

## Step 2. Create the GitHub App

On GitHub, open **Settings > Developer settings > GitHub Apps > New GitHub App** (for an organisation, under the organisation's settings, so contributors see it as the owner). Fill in only this:

| Field | What to put |
| --- | --- |
| GitHub App name | Any unique name. The bot shows as `<name>[bot]` |
| Homepage URL | `https://YOUR-SITE` |
| Callback URLs | `https://YOUR-SITE/submit/finish` and `https://YOUR-CONNECTOR/callback`. For testing on your computer also add `http://localhost:4321/submit/finish` and `http://localhost:8787/callback` (remove them when you launch) |
| Expire user authorization tokens | Leave it ticked |
| Request user authorization (OAuth) during installation | Leave it unticked |
| Enable Device Flow, Setup URL | Leave them off and empty |
| Webhook > Active | **Untick it.** No webhook |
| Repository permissions > Issues | **Read and write** |
| Repository permissions > Metadata | **Read-only** (GitHub sets it) |
| Every other permission, and all events | No access |
| Where can it be installed | Only on this account |

Press **Create GitHub App**.

## Step 3. Copy the two numbers

At the top of the App's page, copy the **App ID** and the **Client ID** (it starts with `Iv`). They are not secret.

## Step 4. Make the client secret and the private key

On the App's page:

1. **Client secrets > Generate a new client secret.** Copy it at once: GitHub shows it only once.
2. **Private keys > Generate a private key.** A `.pem` file downloads.
3. GitHub's key is in an older format (PKCS#1). The Worker needs PKCS#8. Convert it with OpenSSL:

   ```bash
   openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in downloaded-key.pem -out app-key-pkcs8.pem
   head -1 app-key-pkcs8.pem    # must print -----BEGIN PRIVATE KEY----- (not RSA PRIVATE KEY)
   ```

Keep both files out of the repository and delete them after step 8.

## Step 5. Install the App on the queue repository

On the App's page choose **Install App**, pick your account, then **Only select repositories** and choose the queue repository. The number at the end of the address you land on (`.../settings/installations/12345678`) is the **installation ID**. Copy it.

## Step 6. Create the stores and the bucket

```bash
npx wrangler login
npx wrangler kv namespace create QUEUE_KV     # staged drafts, sign-in state, counters
npx wrangler kv namespace create OAUTH_KV     # the connector's own sign-in records
npx wrangler r2 bucket create YOUR-BUCKET     # the data bundle
```

Each KV command prints an `id`. Copy both. The bucket name must match `bucket_name` in `wrangler.jsonc` and `bucket` in `scripts/seed-remote-r2.mjs`.

## Step 7. Put your values in `wrangler.jsonc`

| Find | Replace with |
| --- | --- |
| the two `kv_namespaces` ids | the two ids from step 6 |
| `bucket_name` (and `bucket` in `scripts/seed-remote-r2.mjs`) | your bucket from step 6 |
| `GITHUB_CLIENT_ID`, `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID` | the numbers from steps 3 and 5 |
| `QUEUE_REPO` | `YOUR-ORG/YOUR-QUEUE` |
| `SITE_ORIGIN`, `ALLOWED_ORIGINS` | `https://YOUR-SITE` |
| `PUBLIC_HOSTNAMES` | your connector's hostname alone, for example `mcp.example.org` (no `https://`). The Worker answers only on this address and on this machine, and refuses any other host with `403 host_not_allowed`. Leave it out and it answers on OpenIslet's own address instead |
| the `routes` pattern | your connector's hostname, for example `mcp.example.org` |

Change `"SUBMISSIONS_OPEN"` from `"true"` to `"false"` in every environment you intend to deploy (the repository's live OpenIslet config has `"true"`). Verify the queue is closed in Step 9, and enable it only in the intended environment in Step 10. The `env.staging` block is a second, private copy for a dress rehearsal (`wrangler deploy --env staging`); fill it in the same way or delete it. A deploy from your account fails while any of OpenIslet's ids is left in, because they belong to another account. Until every setting and secret is in place, the Worker answers `queue_not_configured` on every submit path and does nothing else.

## Step 8. Load the bundle, deploy (still closed) and set the secrets

**Check the storage migration first.** The configuration includes `v2` for reader comments, even when comments are closed. If this Worker already exists, follow [Upgrading an existing connector](#upgrading-an-existing-connector) before deploying. Keep both discussion switches off for a first install.

```bash
npm run export          # copies the public blueprint files out of the blueprint repository (see README.md)
npm run bundle          # builds bundle/islet-1-draft/
npm run seed:remote     # uploads the bundle to your R2 bucket
npx wrangler deploy
```

Then the three secrets. Each command stores one in Cloudflare; none goes in a file:

```bash
npx wrangler secret put GITHUB_CLIENT_SECRET                          # paste the client secret from step 4
npx wrangler secret put GITHUB_APP_PRIVATE_KEY < app-key-pkcs8.pem   # the converted key
openssl rand -base64 32 | npx wrangler secret put STATE_SIGNING_KEY  # random; keep a copy
```

Keep a copy of the signing key in a password manager: you need it to check the hidden marker on an issue, and Cloudflare never shows a secret again. If you lose it, set a new one; markers made earlier can no longer be checked. For a staging copy, add `--env staging` to each command.

## Step 9. Check it while it is closed

```bash
curl https://YOUR-CONNECTOR/healthz
curl -s -X POST https://YOUR-CONNECTOR/api/begin -H 'content-type: application/json' -d '{}'    # {"error":"queue_not_open", ...}
curl -s -X POST https://YOUR-CONNECTOR/api/check -H 'content-type: application/json' -d '{}'    # works, and says the files are not ready
npm run smoke -- https://YOUR-CONNECTOR/mcp                                                     # a real MCP client asks a few questions
```

Reading must work: connect an AI assistant to `https://YOUR-CONNECTOR/mcp` and ask it a question.

Then check that Cloudflare's automatic request log line is off, because an address in it can hold the sign-in code or a staged draft's id. In the dashboard, open the Worker's Observability settings; or ask the API for `GET /accounts/<ACCOUNT_ID>/workers/scripts/<WORKER_NAME>/script-settings`. `observability.logs.invocation_logs` must be `false` and `observability.redact_query_string` must be `true` (`wrangler.jsonc` sets both). The connector's own log events stay on; they hold names and counts only. Check again after every deploy.

## Step 10. Open the queue, and close it again

1. In `wrangler.jsonc` set `"SUBMISSIONS_OPEN": "true"` and run `npx wrangler deploy`. It takes about ten seconds.
2. Rehearse with a spare GitHub account: the web form, an AI app that signs in to the connector, an AI app that does not (it gets the link), and a draft that fails the basic rules. After each, look at the new issue: its title, its labels (including `status:queued`), the line `Submitted by @name (verified through GitHub)`, and the first comment headed `## Automatic checks`.

**To close it in a hurry:** set `"SUBMISSIONS_OPEN": "false"` and deploy. Within seconds every submit path answers "not open yet" and nothing is saved or posted. Reading is not affected, and issues already opened stay on GitHub.

**Recovery depends on the storage migration.** Choose a known compatible version as described below. Avoid a blind rollback to the previous version.

## Upgrading an existing connector

The IIP queue and reader comments share this Worker. Migration `v1` created `QueueLimits` on `QUEUE_LIMITS`. Migration `v2` adds the separate SQLite Durable Object `DiscussionRoom` on `DISCUSSION`. Treat the first deployment of `v2` as a rollback boundary. Plan to recover with a version that already supports `v2`. Closing comments cannot undo this migration.

### Local build and simulator

Run these commands from the website root after the usual dependency and data setup. The first command builds local files. It never deploys or signs in.

```bash
npm run build:discussion-staging
npm run bundle --prefix connector
npm run typecheck --prefix connector
npm test --prefix connector
npm test
```

The first command writes `dist-staging/` for `https://staging.openislet.org`. It disables indexing and checks the rendered forms, callbacks, comments, proposal board and connection policy against `https://mcp-staging.openislet.org`. Inspect the generated `connector/src/discussion/papers.json` before bundling the Worker. Rebuild it whenever article IDs, routes or headings change. A closed build leaves it untouched. The connector registers `OCP-BOARD` separately as a virtual paper.

#### Offline rehearsal for all four Discussions

Use local fixtures, fictional accounts and invented text. Keep AI off. For the proposed release settings, test `DISCUSSION_MAX_AGE_MINUTES="360"` and `DISCUSSION_DECISION_DAYS="365"` in the rehearsal environment. Verify each step before requesting an online test.

1. Use distinct synthetic topic bindings for `OI-RES-001`, `OI-RES-002`, `OI-RES-003` and `OCP-BOARD`. Check that a complete successful read pins each destination. A missing or conflicting board binding must never point the composer at a paper Discussion.
2. With the optional writer disabled, rehearse a new proposal from `/t1d-origins/proposals`. Check the preview, the optional public ORCID URL and the copied text. Only a deliberate sharing choice adds `/openislet share CC-BY-4.0`. No text goes in the link. Confirm no automatic submission. Verify the [retired routes](DISCUSSION.md#request-limits-and-reading) return 404 and no discussion code writes to GitHub in this mode. Rehearse [optional author posting](DISCUSSION.md#optional-author-posting) separately with mock services. Keep the reader app read-only throughout.
3. Simulate an author posting the text as a top-level GitHub comment on the fourth Discussion. The source is already public. Without the sharing line, no website offer enters review. With the line, the first eligible import on an empty board receives `OCP-0001`. Check the reference in the author view and moderator queue. Public website reads must omit the proposal until human approval.
4. Verify duplicate polls, a revised offer, an independently shared reply and withdrawal. A reply requires review and gets no new OCP number. The same GitHub opener keeps its number. Other openers get fresh numbers. Test that withdrawing the website opener preserves published replies under a placeholder and leaves GitHub unchanged. Test normal paper comments and the shared `OI-RES-003` and `ORIGINS-001` thread separately.
5. Simulate failed and interrupted reads, then advance the test clock. Verify that a six-hour lapse hides public copies for the affected topic and that a complete successful read restores eligible copies. Verify pending expiry at 60 days, cleanup of declined or withdrawn records after 30 days and decision expiry at 365 days. Check that matching and numbering survive cleanup. See [retention details](DISCUSSION.md#sessions-storage-and-retention) for placeholder and suppression rules.

### Isolated staging with separate approval

1. Use a separate access-controlled site, Worker, Durable Objects, KV, R2, signing key, provider registrations and private IIP queue. The example staging block shares the live R2 bucket and GitHub client. Replace those settings before any rehearsal. Verify the effective routes, origin restrictions and log redaction. Disable unrelated dispatches. The staging site must require access control even with indexing disabled.
2. Record the current staging Worker version, site artifact, binding names and IDs, migration tags, switches and callback addresses privately. Record where secrets are managed without copying their values. Preserve the IIP signing key, queue App, `QUEUE_LIMITS`, both KV namespaces and `SUBMISSIONS_OPEN`. Test IIPs against the private staging queue with prior permission. Check a draft, sign-in, a single issue and a duplicate retry producing no second issue. Keep another test draft across the upgrade.
3. Deploy the storage change separately from opening comments. Retain existing IIP code and configuration and add the `v2` migration, class export, binding and closed discussion handler with both discussion switches set to `"false"`. Confirm the applied migration tag and save this **closed v2** version ID. Verify `GET /api/discussion/session` with the exact site `Origin` returns `503 discussion_closed`. Complete the earlier draft, check retries and repeat the IIP baseline. Stop if any check fails.
4. Test the full connector with explicit numeric moderator IDs on the isolated Worker. Keep `DISCUSSION_GITHUB_OPEN=false` for this private test. Check the access-controlled staging site, same-browser return in another tab, access controls, the board’s unavailable state without a verified topic and withdrawal of any existing test copies. Confirm that no GitHub link targets an unverified Discussion and that no fallback submission form appears. ORCID is off in the staging command. To test it separately, provision dedicated staging credentials and an approved callback, then repeat that command with only `PUBLIC_ORCID_VERIFY` changed to `true`. Do not use real sign-ins without approval.
5. Rehearse shutdown and recovery below. Record the version IDs, times, checks and outcomes without user data.

### Public GitHub integration requires separate approval

A deployed importer calls `https://api.github.com` and requires a **public** discussion. It cannot use a private IIP repository or a simulated endpoint. Leave imports disabled and mark this test outstanding until the operator expressly approves a dedicated throwaway public repository and synthetic posts. No such repository is needed for the isolated checks above.

If authorised, follow [read-only importer setup](DISCUSSION.md#read-only-github-discussions-connection). Use the staged connector, a distinct read-only app and invented content in the approved public topics. Map three paper Discussions and a fourth dedicated to `OCP-BOARD`. Verify all four bindings with complete reads and compare the returned links with the intended destinations. Check the alarm, provider errors, recovery, sharing commands, authorship, review, edits, withdrawals and moderation conflicts. Verify that a reviewer checks each proposal against its current GitHub source, that approval displays it on the board and that any permitted owner self-review carries the disclosure. Removing the website copy must leave the GitHub original untouched. Treat GitHub write permission on the importer as a release blocker.

### Production build and recovery layout

Prepare a closed recovery layout from the website root. This excludes discussion controls, the OCP board route, links to it and its sitemap entry while preserving IIP submissions. The main Origins page has its own content release setting.

```bash
export PUBLIC_DISCUSSION_OPEN=false
npm run build:live
npm run check:live
CI_REQUIRE_DIST=1 npm test
```

For the joint release, confirm the Origins content and credits, privacy notice and operator approval. Repeat the commands with `PUBLIC_DISCUSSION_OPEN=true` in a separate clean workspace. Verify that `/t1d-origins` links to `/t1d-origins/proposals` and that the board uses `OCP-BOARD`. Verify the paper registry and run the connector bundle, type checks and tests above before `npm run check:live`. Save the checked closed layout separately. Never release `dist-staging`, a preview, a simulator or a review folder.

Static checks cannot inspect Worker settings. `PUBLIC_DISCUSSION_OPEN` controls the site, `DISCUSSION_OPEN` controls the Worker and `DISCUSSION_GITHUB_OPEN` enables scheduled imports. After explicit production approval, record the production baseline, repeat the closed migration and verify IIP continuity with read-only probes. Check `DISCUSSION_MAX_AGE_MINUTES="360"`, `DISCUSSION_DECISION_DAYS="365"` and AI off in the effective Worker environment. Confirm all four pinned links, healthy snapshots and approved moderation settings before exposing the matching site. A check of `GET /api/discussion/bridge?paper=OCP-BOARD` with the exact site `Origin` should return the dedicated Discussion URL. Confirm anonymous board reads contain only approved copies. Any real post requires separate approval.

### Shutdown and recovery

1. If only GitHub is affected, pause imports with `DISCUSSION_GITHUB_OPEN="false"`. Scheduled checks for **withdrawals and edits** pause too. Track unresolved changes privately. While the website service remains open, authors can withdraw existing website copies directly. If stale copies cannot safely stay public, close both Worker switches and serve the checked closed site. Verify the effective settings, closed response and normal IIP reads. Leave the IIP switch and signing key alone.
2. If code recovery is needed, select the recorded closed version with the same applied migrations and compatible data layout. If unavailable, deploy a forward fix based on the last working IIP code that retains all applied migrations, class exports and bindings. Preserve all four topic pins, the OCP numbering and GitHub matching tables. Never drop an object or remove a migration to roll back. A code rollback does not reverse storage changes, GitHub posts or notifications.
3. Repeat the baseline and inspect pending imports and removals. Confirm that the scheduled reader completes a full snapshot and reconciles changed permissions before restoring the site. Keep the closed page available if checks fail.

### When a GitHub discussion approaches capacity

The reader caps a complete snapshot at **500 entries** including replies, **20 query pages** and **8 MiB**. Monitor all three limits, repeated deferrals and `too_large` for each linked paper and the proposal board. Treat incomplete reads as unknown. A successful single-comment approval check cannot establish whether other authors have withdrawn permission.

The implementation pins one topic per paper and one for the OCP board after successful reads. **Changing a topic ID in configuration cannot migrate it.** Before the limit, pause new sharing for the affected destination under the approved shutdown plan. Keep a private inventory of pending imports, approvals and withdrawals by ID. Do not delete authors’ comments to make space.

A successor topic requires a separately reviewed migration that preserves historical mappings and the ability to detect removals on the original topic. Keep existing consent confined to that topic. Obtain fresh permission for a new destination. Rehearse with synthetic IDs on isolated storage. Verify both targets, duplicates, unresolved withdrawals and recovery before switching. Until then, keep affected sharing paused and track outstanding removals privately.

## Every setting in one place

For comments and OCPs see [discussion settings](DISCUSSION.md#access-and-shutdown) and [GitHub topic configuration](DISCUSSION.md#read-only-github-discussions-connection).

| Name | Kind | Set with | What it is |
| --- | --- | --- | --- |
| `SUBMISSIONS_OPEN` | variable | `wrangler.jsonc` | The master switch. Ships `"true"` for OpenIslet's live copy — set to `"false"` in your own copy until step 10 |
| `ACTIVE_BUNDLE` | variable | `wrangler.jsonc` | The bundle that answers when no version is asked for |
| `ALLOWED_ORIGINS` | variable | `wrangler.jsonc` | Web pages allowed to call `/api/*` |
| `PUBLIC_HOSTNAMES` | variable | `wrangler.jsonc` | The connector's own address (hostname only, comma-separated if there are several). Any other host is refused |
| `SITE_ORIGIN` | variable | `wrangler.jsonc` | Where the form lives. GitHub sends people back to `<SITE_ORIGIN>/submit/finish` |
| `QUEUE_REPO` | variable | `wrangler.jsonc` | The repository that gets the issues |
| `DAILY_LIMIT_PER_ACCOUNT`, `HOURLY_LIMIT_EVERYONE` | variable | `wrangler.jsonc` | Posts per GitHub account per UTC day, and per clock hour from everyone together |
| `GITHUB_CLIENT_ID`, `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID` | variable | `wrangler.jsonc` | From steps 3 and 5 |
| `GITHUB_CLIENT_SECRET`, `GITHUB_APP_PRIVATE_KEY`, `STATE_SIGNING_KEY` | secret | `wrangler secret put` | From steps 4 and 8 |
| `QUEUE_KV`, `OAUTH_KV` | KV stores | `wrangler.jsonc` | Step 6 |
| `BUNDLE` | R2 bucket | `wrangler.jsonc` | The data bundle |
| `GITHUB_WEB_BASE`, `GITHUB_API_BASE`, `IP_LIMIT_MULTIPLIER` | local testing only | `.dev.vars` | Point the Worker at the mock and loosen the hourly limits. Never set them when deployed |

## Reading what comes in

New IIPs carry the label `status:queued`:

```bash
gh issue list --repo YOUR-ORG/YOUR-QUEUE --label status:queued --limit 100 --json number,title,labels,createdAt
```

The last line of each issue is a hidden marker the Worker signed. To check one (with your signing key):

```bash
gh issue view 42 --repo YOUR-ORG/YOUR-QUEUE --json body -q .body | STATE_SIGNING_KEY='the key' node scripts/verify-marker.mjs
```

It says `genuine` or `NOT genuine`: that the bot signed the marker, and that the issue text above it is still what the bot posted. There is no spam filter and no AI review bot in the Worker; the only automatic step is the first comment.

## If something goes wrong

| What you see | Likely cause | What to do |
| --- | --- | --- |
| The form says the queue "is not fully set up" (`queue_not_configured`) | A setting or secret is missing | In the Cloudflare dashboard open the Worker's **Logs**. A `queue.not_configured` line lists the **names** (never the values) of what is missing |
| GitHub shows "redirect_uri is not associated with this application" | The callback list in step 2 is wrong | Edit the App's callback list. It must match exactly, including `http`/`https` and the port |
| After signing in: GitHub "did not accept the sign-in" (`github_refused`) | The code was used or expired, or the client ID or secret is wrong | Press the button again. If it keeps happening, check `GITHUB_CLIENT_ID` and set `GITHUB_CLIENT_SECRET` again |
| GitHub "did not answer" (`github_unavailable`) and the drafts are kept | GitHub is down, or the bot cannot open issues | Check the log line `queue.github_error`. Is the App installed on the repository, does it have Issues: Read and write, is the installation ID right, is the key the PKCS#8 one, are issues switched on for the repository? |
| `wrangler deploy` says a KV namespace is not found | One of OpenIslet's ids is still in `wrangler.jsonc` | Step 7 |
| `403 host_not_allowed` on every request | The address you call is not in `PUBLIC_HOSTNAMES` | Put your connector's hostname in `PUBLIC_HOSTNAMES` (step 7), hostname only, and deploy again |
| An AI app cannot sign in | It must reach `/authorize` on the connector and GitHub, and `https://YOUR-CONNECTOR/callback` must be in the App's callback list | Step 2. Also check that `SUBMISSIONS_OPEN` is `true` |

## Limits

- The posting limits (per account per day, and everyone per hour) and the one-issue-per-IIP rule are kept exactly by a Durable Object. The per-address request counters live in Cloudflare KV, which is eventually consistent and cannot count atomically, so they slow abuse down but are not exact.
- Cloudflare limits how many KV writes a Worker may make in a day, and one submission uses about five to eight. Check your account's limit if you expect many submissions.
- An IIP larger than one GitHub issue allows (about 64,000 characters) is refused before anyone signs in.
- Whether an AI app starts the sign-in itself is up to that app: `/mcp` is open for reading, so no app is forced to sign in. Where it does not, the person gets a link to the form, which works the same.
