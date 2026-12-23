# Research discussion and T1D Origins

**Authors post publicly on GitHub. A human approves each copy on OpenIslet.** This applies to research comments, Origins Candidate Proposals (OCPs), responses and revisions, including the maintainer’s own work. A GitHub post is public immediately and may trigger notifications that OpenIslet cannot recall. By default, authors copy the text and post it themselves on GitHub. With the optional writer enabled they can also confirm the exact post from the website. Both routes create a public GitHub comment under the author’s account.

The connector reads four public GitHub Discussions through a dedicated read-only app. An explicit sharing line offers a copy for review. Only approved copies appear on the website. The reader cannot post, edit or remove GitHub comments. Optional posting uses a separate GitHub App and an explicit author action. Signing in alone publishes nothing. The IIP queue is separate.

Keep website discussion and imports closed until the operator approves the rehearsal, privacy wording and release. Use the simulator for offline checks. AI review stays off.

## Build order and recovery

1. Use `npm run build:discussion-staging` in an isolated copy to test the staging configuration. Use the loopback build for simulated interactions. Set `PUBLIC_DISCUSSION_OPEN=true` on the live build only after joint approval. An open build generates `connector/src/discussion/papers.json` from the public article identifiers, routes and heading anchors. Repeat after any heading or route change. Check the three paper entries before bundling or testing the connector. The connector registers the fourth topic, `OCP-BOARD`, separately. Keep it out of the article registry. Use `false` to test the closed layout. A closed build does not refresh the registry.
2. Preserve stable links to published sections. Reserve `reader-discussion`, `discussion-heading`, `rd-*` and `note-*` for the discussion UI. Keep preview data out of any real release.
3. Follow [the deployment and recovery guide](DEPLOY.md) for approved rehearsals. Migration `v2` adds the SQLite Durable Object `DiscussionRoom`, named `research` on binding `DISCUSSION`. The same Worker serves IIP submissions using a different object. The recovery version must support the applied migrations. Do not drop a database or reset a topic pin as a rollback.
4. Rehearse with local fictional identities and simulated GitHub responses. Before a joint opening, separately verify provider registrations, callbacks, Worker host and origin checks, the alarm, log redaction, strict cookies across the actual origins and independent IIP operation. Live provider actions require separate approval. The simulator cannot prove successful delivery.

## Access and shutdown

| Setting | Behaviour |
| --- | --- |
| `DISCUSSION_OPEN` | Only the string `true` permits discussion requests. Closing returns 503 for reads, writes and sign-in operations, including sign-out. Preflight and scheduled cleanup remain available. |
| `DISCUSSION_MODERATORS` | Comma-separated numeric GitHub account IDs. A missing list, username, wildcard, malformed entry or unsafe integer disables moderator privileges and new imports, including OCPs. With discussion open, reading, signing in and withdrawing an existing contribution remain possible. |
| `DISCUSSION_OWNER_ID` | Optional. Must exactly match the numeric account ID of the only configured moderator. Any additional moderator disables owner review. Keep actual IDs out of the public configuration. |
| `SITE_ORIGIN`, `ALLOWED_ORIGINS`, `PUBLIC_HOSTNAMES` | Use the exact website origin in both origin settings and the connector hostname in the host list. Every request, including GET, requires the configured website Origin. Deployed origins require HTTPS and a same-site relationship for the strict cookie. |
| `DISCUSSION`, `STATE_SIGNING_KEY` | Required even for public reads. The signing key protects address counters and derives GitHub PKCE verifiers. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | The existing client handles ordinary sign-in through `/submit/finish`. Discussion state and consent are separate from IIP submissions. |
| `DISCUSSION_AUTHOR_OPEN` | Omit or set to `"false"` for manual posting. The optional writer requires `"true"`, open discussions, a configured reader and separate author credentials. |
| `ORIGINS_MCP_OPEN` | Separate opt-in for encrypted proposal draft links. Requires `"true"`, open discussions, the correct site origin, signing key and `QUEUE_KV`. It does not enable posting. |
| `DISCUSSION_AUTHOR_CLIENT_ID`, `DISCUSSION_AUTHOR_CLIENT_SECRET` | Dedicated writer OAuth client. Store the secret only in the Worker environment. Never reuse the IIP client or change the reader app’s permissions. |
| `ORCID_CLIENT_ID`, `ORCID_CLIENT_SECRET` | Optional. With `PUBLIC_ORCID_VERIFY=true` on the site, verification uses the existing client and `/authenticate` through `/submit/orcid`. A linked author can choose to include their public ORCID URL in the text posted on GitHub. This is off by default. The importer credits the GitHub account and does not infer verification from that URL. |
| `DISCUSSION_MAX_AGE_MINUTES` | Set to `"360"` for a six-hour limit on public copies since the last successful full read of their topic. |
| `DISCUSSION_DECISION_DAYS` | Set to `"365"` for the agreed decision log cleanup. This has no effect on GitHub matching records. |

Settings apply per active environment. Check both environments independently. The IIP switch `SUBMISSIONS_OPEN` is separate. To suspend posting from the website, disable `DISCUSSION_AUTHOR_OPEN`. Keep the reader running to detect edits and withdrawals. To suspend new imports and moderation while retaining public reading, clear the moderator list. This cannot prevent people posting directly on GitHub. Turn off the importer separately if a complete stop is necessary. That also pauses detection of edits and revoked permission. Existing records remain stored and existing sessions keep their expiry times.

## Optional author posting

Use a dedicated author GitHub App. Choose **Any account** so outside contributors can authorise it. See [GitHub’s visibility rules](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private). This also lets other people install it. Limit the OpenIslet installation to the single approved repository containing the four pinned Discussions. Keep the destination checks enabled. Disable OAuth on installation and device flow. Allow Discussions read and write and Metadata read-only. Leave all other permissions off. Disable webhooks. Require expiring user access tokens. Never refresh or persist a writer token. Provider revocation is best effort. On service restart the grant disappears and the provider token may remain active until revocation or expiry. Authors can revoke the app in GitHub Settings under Applications → Authorized GitHub Apps. Use the site OAuth callback `https://YOUR-SITE/submit/finish` and the existing ORCID flow at `/submit/orcid`. Keep the app separate from the [read-only importer](#read-only-github-discussions-connection). The writer uses the author’s user access token. It needs no installation token or bot identity.

1. Inspect `GET /api/discussion/session`. The optional `authorEnabled` flag indicates configuration. A signed-in user’s `canPost` flag indicates an available temporary grant. The reader must separately confirm the intended destination. Ordinary sign-in and an MCP session grant no posting rights.
2. To request posting access, the website sends `POST /api/discussion/login` with `author: true`, the browser proof hash and remember choice. The existing callback completes the state-bound exchange against the dedicated client. Check the displayed GitHub name. Linking ORCID and including the URL in a particular post are separate choices.
3. Show the author the exact text, account, destination and reply parent if applicable. Offering a copy to OpenIslet is optional per post. Only that choice adds the relevant final sharing line. The writer sends the confirmed text unchanged. Only **Post publicly on GitHub** authorises a direct attempt. Keep the manual handoff available.
4. `POST /api/discussion/post` requires `paper`, `text`, `expectedLogin`, `confirmed: true` and a fresh 64-character lowercase hexadecimal `requestId`. Optional fields are the published opening note’s local `parent` ID and the selected linked `orcid`. Never accept a client-provided target URL or GitHub node ID. The Worker checks the session, GitHub account, pinned public Discussion, freshness, lock and any reply target before writing. The response must match the intended author and target.
5. The confirmed URL points to the GitHub source. The read-only importer independently checks the sharing line and eligibility. The writer cannot approve copies, edit, delete, assign OCP numbers, send email or request AI review.

**Failure and retry.** Keep the same request ID for the same attempt. Reserve a receipt before writing to GitHub. A prior success returns the earlier URL with `alreadyPosted: true`. The original may have been removed. Preserve the current draft. An explicit GitHub refusal clears the reservation. A timeout, unreadable response, unknown error or contradictory result leaves the receipt in place. An unresolved attempt blocks a matching write for 24 hours even if the sharing or credit suffix changes. A reused ID with different content is rejected. On an uncertain result, direct posting of this draft stays paused. Check the GitHub discussion and confirm the post is missing before a manual paste. Editing or reauthorising must never silently reset the warning. Do not automatically resend. A lost or expired author grant requires reconnecting to make a new attempt.

## Assistant-prepared OCP drafts

The existing MCP endpoint offers `get_origins_proposal_template` for instructions. Where draft transfer is enabled, show the draft to its author, explain who can read the link and obtain explicit agreement before passing `consent_to_stage: true` to `prepare_origins_proposal`. The result links to the ordinary proposal editor. Neither tool can post, authorise a writer, add a review offer or bypass the author’s confirmation, even with an authenticated MCP session.

Staged drafts are encrypted and available for 30 minutes. **Anyone with the complete link can read the draft during that time.** The key is in the link fragment. The browser removes the fragment before retrieval, submits the key to `/api/origins/draft` without sign-in cookies and validates the returned fields. Keep keys and complete links out of logs, screenshots, analytics and support messages. Chat history, browser history and copied text can outlast the link. The draft carries no linked identity, ORCID choice, sharing consent or posting authority. Review the text and links, especially before replacing an existing local draft.

## Moderation and credit

- **Sole owner.** With the explicit owner setting, the maintainer can publish, decline or remove their own notes and decide on responses to threads they opened. Their own publications carry the visible label “Maintainer · reviewed own contribution” on OpenIslet. The GitHub original stays unchanged. The label records who approved that version. A separate verification mark always requires someone other than the author.
- **Other moderators.** A moderator cannot decide on their own contribution, review a response in a thread they opened or remove a thread containing their active response. Ineligible moderators can withdraw their own work. Without an eligible reviewer, the offered copy stays in the private website queue until withdrawal or expiry. The original remains public on GitHub.
- **Review queue.** The moderator sees one queue. In the session response, `waitingProposals` counts pending OCP board openings, edits and replies. `waitingNotes` counts pending items on all other topics. A thread shown in two places counts once.
- **Author view.** Sign in on OpenIslet with the same GitHub account and check My notes. A decline reason is private to the author. To offer a revision, update the original on GitHub and keep the sharing line. An author can withdraw a website copy without changing the source on GitHub. Withdrawing a pending edit leaves the published version in place.
- **Withdrawal.** Withdrawing an opener removes its text and credit from OpenIslet. Published responses remain under a placeholder. The thread accepts no new responses. Already waiting responses can still be reviewed. A moderator removing an opener closes the thread and its active responses in one transaction. Other authors receive a generic explanation only.
- **Revocation.** Remove a numeric account ID from the active moderator list to revoke access. The service rechecks it on each request. A historic byline grants no privileges. There is no remote all-device sign-out. Closing for a full seven-day session lifetime lets existing sessions expire. Earlier invalidation requires a separate, authorised maintenance operation. Never rotate the shared IIP signing key to reset discussion sessions.

## Origins and proposals

For an existing candidate, use **Suggest a change**. A new explanation starts as a top-level comment in the dedicated GitHub Discussion for Origins Candidate Proposals. The public website board is `/t1d-origins/proposals`. The connector treats `OCP-BOARD` as a virtual paper with its own pinned topic. Omit `surface` on board requests.

1. Write directly on GitHub or choose **Submit an OCP** on the board to open a local draft. Enter a title without an OCP number, a summary, a proposed mechanism, supporting sources and a test. If you have linked ORCID, including its URL is optional. Anyone can read that URL once you post.
2. Choose **Preview proposal**. To offer a website copy, select the sharing option. Expand **Exact text for GitHub** and check that the last line of an offered copy is exactly `/openislet share CC-BY-4.0`. Leave a blank line before it.
3. For manual posting choose **Copy proposal**, then **Open GitHub**. Paste as a **new top-level comment** in the linked Discussion and post it yourself. Where direct posting is enabled, review the account and text and select **Post publicly on GitHub**. For a response, reply under the existing proposal. Each response needs its own sharing line to be considered for the website. The GitHub original remains public even if you omit the line or OpenIslet declines the copy.
4. The first eligible import of a top-level proposal assigns a sequential reference, starting at `OCP-0001`. The reference follows the same GitHub opening comment through revisions and eligible reoffers, even after local text cleanup. The author can sign in with the same account and check **My notes** for the reference and status. A new opening comment gets a new number. Replies receive no numbers. The approved website list can have gaps because assignment happens before review.
5. The moderator checks the source and decides separately on each version and reply. Approval makes the copy visible on the proposals board. Promoting a proposal to the candidate list requires a separate editorial release with its own `ORIGINS-…` identifier. An OCP reference grants no moderation rights.

For `OI-RES-003`, authors may offer a thread to the paper alone or to both the paper and `ORIGINS-001`. Responses inherit the opening comment’s destinations. A shared thread has one identifier, one moderation decision per contribution and the same responses in both places. Use the ordinary sharing line for the proposal board. Do not add a candidate suffix to board posts or responses.

## Read-only GitHub Discussions connection

### Preparation for a separately authorised installation

1. Use a dedicated GitHub App limited to **Discussions read** and metadata read on the selected public repository. Do not grant Discussions write access. Keep credentials separate from the IIP app and contributor sign-in. No webhook is needed. The app verifies the repository, topic and app identity. A private repository cannot exercise the public visibility check.
2. Map each of the three papers to a distinct public Discussion. Reserve a fourth, separate Discussion for `OCP-BOARD`. The introduction to each topic should disclose immediate public visibility, permission syntax, licence, review and attribution. Check each destination before offering its link.
3. Set numeric strings `DISCUSSION_GITHUB_APP_ID` and `DISCUSSION_GITHUB_INSTALLATION_ID`. Store the PKCS#8 signing key only in the Worker secret `DISCUSSION_GITHUB_PRIVATE_KEY`. The room reuses short-lived installation tokens in memory, scoped by repository. Credential changes replace the client.
4. Set `DISCUSSION_GITHUB_TARGETS` to a JSON array. Verify the repository database ID, discussion node ID, number, exact owner and repository case and app login. The `botLogin` field identifies the app for validation. It grants no permission to post. The example uses fictional values.

```json
[
  {"paper":"OI-RES-001","owner":"example","repo":"paper-discussions","repositoryId":123,"discussionId":"D_example1","number":1,"botLogin":"example-app[bot]"},
  {"paper":"OI-RES-002","owner":"example","repo":"paper-discussions","repositoryId":123,"discussionId":"D_example2","number":2,"botLogin":"example-app[bot]"},
  {"paper":"OI-RES-003","owner":"example","repo":"paper-discussions","repositoryId":123,"discussionId":"D_example3","number":3,"botLogin":"example-app[bot]"},
  {"paper":"OCP-BOARD","owner":"example","repo":"paper-discussions","repositoryId":123,"discussionId":"D_example4","number":4,"botLogin":"example-app[bot]"}
]
```

5. The string `DISCUSSION_GITHUB_OPEN=true` also requires open reader comments, a signing key and valid app credentials. A malformed array disables the importer. Invalid rows and both sides of duplicate mappings are excluded. Other valid topics continue independently.
6. A request schedules the room alarm. The first complete validated read pins each paper or board ID to its topic, URL and app binding. Until then, anonymous `GET bridge?paper=…` returns an empty object. A page visit alone cannot pin a typo. A previously pinned URL confirms an earlier read, while current connectivity requires a fresh check. Conflicts stop the affected link. Reassignment requires a separately reviewed migration. Never redirect an existing authorisation to another topic.

### Research comments and sharing rules

1. Write on GitHub directly, or preview a local draft on the website. Choose whether to offer a website copy. Check **See the exact text for GitHub**. To post manually, choose **Copy comment**, then **Open GitHub**. Check the destination, paste and post from your own account. Alternatively, use [optional author posting](#optional-author-posting) when enabled. A response belongs under the intended opener on GitHub. The URL carries no draft text. The device clipboard may retain copied text after you leave.
2. To offer the post to OpenIslet under CC BY 4.0, include one unindented sharing line by itself at the very end. Choose one of the following commands.

| Destination | Final line |
| --- | --- |
| Paper, OCP board or a response following its opener’s destinations | `/openislet share CC-BY-4.0` |
| New thread on both the linked paper and its candidate | `/openislet share CC-BY-4.0 ORIGINS-001` |

A single trailing full stop and variations in capitalisation are accepted. Keep the line outside quotes and code. Duplicate directives are invalid. A leading Markdown heading can supply the title. Omitting permission leaves the original on GitHub alone. No website sign-in is needed to post on GitHub.

3. The importer reads the mapped public discussion, skips bots and queues eligible offers under the original GitHub account. A response waits for a published opener. No acknowledgement, decline feedback or approval is posted back to GitHub.
4. Each eligible edit requires a new decision. The reviewer can compare text with the last approved version. Before publication the room reads the source again and then rechecks the local session, role, revision and destination in a transaction. If the source is unavailable or changed, publication fails. GitHub can still change after the last read. The next complete sync reconciles later changes.
5. If the sharing line is present but no longer last, the approved text can stay visible. Restore the final line to offer the edit. Removing permission, hiding or deleting the source withdraws the local copy after successful sync. Restoring permission requires fresh review. A scrubbed opener with surviving replies cannot be restored. Changing the opener’s scope withdraws the old grant. Start a fresh comment for a new destination.
6. An unchanged declined version stays declined. A revised offer can return. An expired pending version may return once only if a fresh complete read confirms consent. Withdrawal on OpenIslet or moderator removal of the canonical contribution suppresses its return. To remove the original post, the author must also act on GitHub.

### Private simulation of shadow review

**Leave AI off for release checks.** The separate offline simulator requires GPT-6.2 Sol (`gpt-6.2-sol`), Claude Sonnet 5.5 (`claude-sonnet-5-5`) and Gemini Helium (`gemini-helium`). Each request specifies low effort with a 512-token output cap. A missing or substituted identifier disables the entire comparison. The saved owner setting includes the three models, effort and output cap. An older setting cannot enable a revised panel. The demo uses fictional responses. It cannot establish provider compatibility, moderation quality or real cost.

The installed room has no AI transport. Its maximum is off. Only the offline fixture injects a fake transport, simulated prices and synthetic keys. In the local queue the sole owner may switch from Off to Shadow and back. There is no automatic publication mode. A change requires the current settings generation. The ordinary command requests human review alone. Only when the author explicitly requests optional comparison, append a space and `AI` after the command and any destination, as the last paragraph of the post. The owner still decides. Modifying the permission cannot revive declined text.

Only new, pending GitHub originals or replies with the separate permission can enter the simulator. The room skips moderator authors, backlog, edits to published notes, detected contact details and ordinary shares. A repaired, never-published draft gets a new review reference. A previously attempted comparison cannot be repeated for that GitHub comment with the same title and text. It rechecks permission, identity, source version and destination before sending simulated title and body and checks again before saving results. The application cannot guarantee a free-text comment is anonymous. The three simulated results stay out of public responses, author views and pending items. The sole owner sees the comparison once in the successful decision receipt. Leaving that view clears it.

One submission per successful poll can use the mock panel, subject to a daily attempt limit. A single transaction records a digest of the source comment ID, title and body and reserves the maximum costs of the three simulated requests if budget permits. A duplicate cannot reuse old votes. Set the retention period for attempt digests alongside the other source matching records before activation. The one-time ceiling is USD 100 per provider, with no automatic reset or borrowing. The demo has no connection to provider accounts or remaining balances. Real activation requires a separate code change, explicit approval, model and pricing checks, per-provider unspent allowances, limits on all billable usage, storage policies and provider tests. Never put real provider credentials in this demo.

### Monitoring and recovery

An active importer polls one topic per minute in rotation. With four healthy topics, a full rotation normally takes about four minutes. A complete read is required before inferring deletion. Each snapshot is capped at 500 entries, 20 query pages and 8 MiB. Failed or oversized reads defer imports, edits and source-side withdrawal detection. The private review queue shows the last success, failure and warning at 400 entries. With `DISCUSSION_MAX_AGE_MINUTES="360"`, public counts, lists and threads for that topic return `503 source_stale` before the first successful full check and once the last check is six hours old. A full check restores eligible copies. A single approval check cannot refresh this clock. An omitted setting disables this protection. An invalid setting hides the copies. Failed checks never count as deletions. My notes shows the author a reason for recognised malformed sharing attempts and replies awaiting an opener. Diagnostic metadata expires 24 hours after the issue was last seen. There are no email reminders. Escalate repeated failures before a topic becomes too large to read.

Inspect fixed error events such as `discussion_failure` with an allowlisted operation and HTTP status. The alarm can also log a paper ID and short reason. Keep raw request bodies, provider responses, account names, session material, codes, draft links and signed URLs out of diagnostics.

Disabling imports pauses detection of GitHub changes. If website discussion stays open, users can still withdraw their own contributions. Existing copies are readable only within any configured freshness window. Publication requires an active connection and a successful source check. Review stale copies when resuming. Use [compatible recovery steps](DEPLOY.md).

## Sessions, storage and retention

- Signing out in this tab clears your discussion and proposal drafts here. Drafts can remain if your session expires or you sign out in another tab. Assistant-prepared draft links have [separate storage and access rules](#assistant-prepared-ocp-drafts). Clear drafts and the clipboard on a shared device. A browser generates a one-use proof when sign-in starts. The Worker stores its digest. Single-use state is valid for at most ten minutes. GitHub uses PKCE S256. Browser local storage holds the proof, path and validity deadline for a same-browser return in another tab. Use consumes the entry. Unused expired entries are pruned at the next sign-in. If shared storage is unavailable, the initiating tab can still finish. Review the sharing choice in the initiating tab. Copying a draft uses the device clipboard, which can outlive the tab. A new tab returns to the public view.
- Ordinary sign-in and ORCID clients attempt immediate provider token revocation. The service uses a host-only `Secure`, `HttpOnly`, `SameSite=Strict` cookie scoped to `/api/discussion/`. SQLite stores its digest. A session expires after 12 hours or, when explicitly remembered, seven days. There is no sliding renewal. Signing out removes the server session and outstanding checks, and expires the cookie. Signing out cannot clear a device clipboard. Closing another tab or deleting a cookie alone does not revoke all sessions.
- A direct posting grant lasts at most ten minutes and permits one attempt. The author’s GitHub access token stays in volatile memory and can disappear earlier if the room restarts. The connector discards the grant and attempts revocation after use, sign-out or detected expiry. Provider revocation is best effort. Remembering the account does not extend the grant.
- The direct posting receipt stores keyed hashes of the request and content, plus the GitHub URL if confirmed, for 24 hours. It contains no draft or access token. These receipts are separate from imported copies, moderation decisions and GitHub matching records.
- ORCID verification is session-specific. The first import must match the direct post before its 24-hour credit receipt expires. Website review can happen later. Unlinking removes the session link and cancels pending checks. Unlinking cannot remove a public URL already pasted on GitHub. To change that text, the author must edit the original and offer the revision for human review.
- Pending copies, including OCPs, expire after 60 days. Private views show the deadline. Declined, removed or withdrawn copies are cleaned up after 30 days. Renewed GitHub permission can restart that window for a withdrawn version awaiting review. An opener needed by replies is scrubbed to an empty placeholder. A separate conflict record keeps its ID and original account number until the placeholder disappears. Published copies remain until withdrawal or removal, subject to the freshness check. Cleanup depends on successful processing and does not control GitHub or platform backups.
- With `DISCUSSION_DECISION_DAYS="365"`, the next successful alarm deletes decisions at least 365 days old, including older records already in storage. Without that exact setting decisions remain indefinitely. No browser request can set the period. The alarm normally runs daily or each minute with the importer active.
- **Matching records have no automatic expiry.** These include the topic, placement, source ID and URL, version fingerprints, revision identifiers, review state, suppression flags and the source-to-reference mapping in `discussion_ocp_numbers`. These records prevent re-import of removed contributions, preserve OCP numbers and identify later withdrawals. Keep them separate from the decision log and include them in privacy and recovery checks.

## Decision record

The service logs each publication, decline, removal, verification and reversal of verification in `discussion_decisions`. Each action and its log entry share a transaction. Failure to record a decision aborts it. Each row contains the time, action, item ID, paper or board ID, parent ID, author’s numeric GitHub ID and moderator’s numeric GitHub ID. Closing an opener adds a `remove_with_thread` row for each active response it closes. An author’s own withdrawal is a separate operation. The decision record contains no text or private reason.

SQL triggers block application updates and arbitrary deletions. The expiry transaction preserves the self-review label and leaves thread conflicts intact. The triggers do not protect against someone with unrestricted storage access. The website does not expose the record. For an authorised private inspection of the `research` object, keep the result out of support messages and public exports.

```sql
SELECT datetime(decided/1000, 'unixepoch') AS decided_utc, action, note, parent, author, moderator
FROM discussion_decisions ORDER BY id DESC LIMIT 100;
```

## Request limits and reading

| Resource | Limit |
| --- | --- |
| Query and body | 1,024 query characters. POST bodies are capped at 4 KiB while streaming, except `post` at 128 KiB. |
| Request rates | Per clock minute, 180 reads and 60 writes per address plus 60 writes per signed-in account. Sign-out stays available. GitHub and ORCID starts share 20 per address and 200 overall per clock hour. |
| Direct posting | Maximum 20,200 UTF-16 units including the heading and sharing line. Ten attempts per account per UTC day and 100 across all accounts per clock hour. These limits are separate from import quotas. |
| GitHub offer | Title up to 120 UTF-16 units and body up to 20,000 including context and sources. Allow room for the heading and sharing line within the overall 20,200-unit import limit. |
| Thread | One level of responses. At most three pending responses per author in a thread and 25 published responses. The service checks the published cap again at approval. |
| Import quotas | Ten contributions per account in 24 hours, 20 pending per account and 100 imported notes per hour. |
| OCP composer | Title up to 120, summary 1,500, proposed mechanism 6,000, test 3,000 and one to four HTTPS links or DOIs up to 500 characters each. The ordinary GitHub import limits apply to board posts and replies. |

Browser requests use JSON under `/api/discussion/`. Replies use `no-store`. Counts and bridge discovery omit credentials. All website offers come from GitHub, including those created through the separate author posting route. The retired routes `submit`, `propose`, `my-proposals`, `proposal-review`, `decide-proposal` and `withdraw-proposal` return 404. Never copy legacy inbox material into the public board.

- `GET counts?paper=…` returns published thread and response totals. A withdrawn opening placeholder counts only if published responses remain.
- `GET notes?paper=…` returns up to five thread summaries ordered by opening publication time. Previews contain at most 300 Unicode code points plus an ellipsis. No response bodies, citation URLs or pending activity appear in this list.
- `GET thread?paper=…&id=…` accepts a visible opener or response ID and shows the published thread with responses oldest first. A hidden ID cannot reveal a thread. Add `surface=ORIGINS-001` on the linked paper for the candidate view.
- Use `paper=OCP-BOARD` without `surface` on the standard routes. `GET bridge?paper=OCP-BOARD` identifies the verified GitHub topic. Opening entries carry an `ocp` field such as `OCP-0001` and the reference in their display title. Withdrawn placeholders omit the reference and source URL. Use the internal ID and current revision for decisions.
- Signed-in authors can inspect their own offers with `mine`. Moderators use `review` across topics or `review?paper=OCP-BOARD` for the board alone. Decline reasons stay out of public reads.

## Offline checks

After the open local build generates the registry, run from `connector/` using installed dependencies and Node 24.

```sh
node_modules/.bin/tsc --noEmit
node_modules/.bin/vitest run tests/discussion-*.test.ts tests/queue-*.test.ts tests/worker-host-boundary.test.ts
```

Fixtures use in-memory SQLite and simulated providers. Rehearse both modes, expired grants, uncertain write results, duplicate attempts, independent sharing consent, assistant link expiry and loss of the writer while the reader remains available. These checks do not exercise a deployed Worker, live migration, alarm delivery, real provider registration, browser cookies across deployed origins or GitHub publication.
