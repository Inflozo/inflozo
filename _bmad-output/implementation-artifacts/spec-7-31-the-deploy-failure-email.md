---
title: 'Story 7.31 — The deploy-failure email'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '69881e782f7f2640531d105b35912af4c7d0d7c4'
owner_test: passed
review_loop_iteration: 1
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-18a-the-deploy-wizard.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-30-the-post-deploy-template-binding-checklist.md']
---

## In plain English

After this story, if you press Ship it and the deploy fails, Inflozo emails you once: which site, what went wrong in the same
words the window shows, and a button to the fix. You get no email when a theme reached your site but is not live yet, because you
can finish that with one click, and none about a deploy that died if you have since shipped again. And if Inflozo loses track of a deploy after it began sending your theme, it no longer says "before
anything reached your site", which may be untrue; it says your theme may already be there.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:**
- FR-P1's email (5), the deploy failure notice, does not exist. A customer who closed the tab learns of a failed deploy from their
  own site.
- AD-25 says E7 writes deploy outcomes to `notifications`. Nothing does (7.30 writes only its checklist nudge), so Story 13.4's
  feed would start empty.
- **DW-376:** a failure after Ghost may have taken the theme says "Something went wrong on our side before anything reached your
  site. Try again.", and the deploy's row stays at `checking`. Three roads lead there: the invocation killed mid-ship, a database
  write failing twice after the upload, and (found at this Create) the Admin chokepoint's own audit write failing after Ghost
  answered (`ghost-admin/index.ts:494`).
- A killed deploy is marked failed only when the open wizard polls (`view`'s stall rule). If the tab was closed, which is this
  story's own case, nobody ever marks it, so no email could ever go. Its stored zip is also held for ever.

**Approach:** One function, `tell`, runs once when a **Ship it** or **Re-activate** ends. It re-reads the job and its deploy, writes
one `deploy` notification for the outcome, and, when the deploy failed and Ghost does not hold the theme as `uploaded` or `live`,
sends one email built on the existing email shell. A new failure code, `deploy_lost`, carries R-316's sentence and replaces the
untrue one wherever the upload had begun; the deploy's row is settled in the same place. The stall rule becomes one function,
`settleStalled`, used by the wizard's poll and by a new first pass of E7's nightly `prune-artifacts` job, so a deploy that died with
nobody watching is still recorded and told. No migration, so no Schema phase. No new cron (AD-33's set is closed).

**No question is open.** The owner ruled both option 1 on 2026-12-07 ("1, 1"), which is what this spec planned, and the Review's
Question 3 option 1 the same day (**R-318**). Every value the first two decide sits in Design Notes § What the two questions decide:
- **R-316 (Question 1):** the sentence for a deploy lost after its upload began.
- **R-317 (Question 2):** the shipping window stays as it is; "we'll ping you" and closing it while it ships are Story 13.4's.

## Boundaries & Constraints

**Always:**
- **The email's one rule.** A Ship it press whose job ends `failed` while its deploy is not `uploaded` or `live` sends exactly one
  email, whether or not the customer is watching (the card's words). Nothing else sends one:
  - Run checks that fail or find errors, Cancel, and a job resting on B12b or D3a: no deploy happened;
  - an upload Ghost holds whose activation failed or was refused (D2e, or S8d′ with the deploy `uploaded`) and Deploy only (D2f):
    the card, and FR-J8's partial success;
  - Re-activate, and History's Roll back, Re-activate and Restore original (7.23a, 7.23b);
  - Download theme (an export has no site);
  - *(R-318, owner, 2026-12-07, at this story's Review)* a deploy that died unseen and that a newer version on the same site has since
    overtaken: no email, and no row either.
- **Told once, by the invocation that ended the job.** `tell` runs only when this invocation moved the row (its own clock reached
  `failed` or `done`, or its `claim` answered that it moved) **and** the re-read row agrees. A double press, a lock refusal that
  moved nothing and a second poll tell nothing. It runs after the site's lock is released, never inside it.
- **Telling never changes the deploy.** A failed send, a missing address or a failed insert is logged and swallowed. The email and
  the notification are independent: one failing does not stop the other. `tell` never throws.
- **The words are the window's (R-170).** The email's body is the job's own stored `error`: its `message`, its `detail` where S8d′
  shows it (never `compile_failed`'s), and its `action` and `href` as the one button. No second wording of any failure.
- **Never an untrue "nothing happened".** `deploy_infrastructure`'s sentence is said only when no upload began. From the moment
  before `sendUpload`, any failure of ours is `deploy_lost`. The email's "Your live site hasn't changed." is left out for
  `deploy_lost`, `ghost_unavailable`, `ghost_unreachable` and `deploy_running`, where Inflozo does not know.
- **The deploy's row is settled by the stage it reached (DW-376).** When a job ends `failed`, a deploy still at `compiling` or
  `checking` becomes `failed`; one already `uploaded` or `live` keeps its status. One place does it. An upload whose answer was lost
  therefore ends `failed`, which is what Story 7.32's DW-397 is written against.
- **A deploy that died unseen is settled the same night.** `prune-artifacts` runs `settleStalled` over every site job in a moving
  stage untouched for `STALLED_MS`. The write is a compare-and-set on the stage it read, so the poll and the job cannot both win.
- **Every string from the envelope or the site is escaped** in the HTML (`email-shell.ts`' `escape`): it can hold a layer name the
  customer typed or Ghost's own text. The plain-text part carries it as is.
- **The payload is declared and parsed on write** (AD-25): `deployOutcomeData` (zod), ids and codes only.
- **Never an address, host, title or key in a log line.** Ids, codes and the send's status.

**Ask First:**
- Any new sentence the customer reads beyond Design Notes § Words.
- An email for any case in the "nothing else" list above.
- A migration, a new cron route, a new `notification_kind`.

**Never:**
- No change to S8c, and no closing the wizard while it ships (Story 13.4, R-317).
- No bell, feed or unread badge (Story 13.4). No "Failed" chip on the project card (Story 13.5).
- No nudge and no reminder: one email per failed deploy, never a second (FR-P2).
- No success email. A live deploy writes a notification only.
- None of Story 7.32's work: D2d, DW-397, and FR-J8's consequences (1), (2), (3) and (6).
- No change to what `callTwice` retries, to the lock, or to any Ghost call.

## I/O & Edge-Case Matrix

"Row" is one `deploy` notification. "Email" is FR-P1's (5).

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Key refused | Ship it; Ghost answers the upload 401 | Job `failed` `ghost_key_refused`, deploy `failed`. Email: "Deploy failed on {host}", the key sentence and its fix, "Your live site hasn't changed.", button **Reconnect site** to `https://app.inflozo.com/sites/keys?site=…`. Row `failed` | — |
| Refused before upload | Ship it finds the link moved, a library release or a compat change | Job and deploy `failed`. Email with that sentence; button **Open your project**. Row `failed` | — |
| Re-made and blocked | Ship it re-makes a stale theme and the checks find an error | Job `failed` with a `Finding`. Email carries the finding's message alone. Deploy `failed`. Row `failed` | — |
| Lock not got | Another deploy held the site past the wait | Job `failed` `deploy_running`. Email without "hasn't changed". Row `failed` | — |
| Ours, before the upload | A read or the stored zip fails twice | `deploy_infrastructure`: the existing sentence. Deploy `failed`. Email, row | — |
| **Ours, after the upload began** | A database write after `sendUpload` fails twice, or the call threw infrastructure twice | `deploy_lost`: R-316's sentence. Deploy `failed` unless already `uploaded`/`live`. Email only if `failed`. Row either way | The row cannot be read: the settle is logged and the stall rule finishes it |
| **Killed mid-ship, watched** | Moving job at `uploading`, untouched 330 s, the wizard polls | The poll that wins the claim writes `failed` `deploy_lost`, settles the deploy, tells once. Other polls read it | — |
| **Killed mid-ship, tab closed** | The same, nobody polls | The next nightly run does the same, once. A second run finds nothing | One job's failure is counted; the rest go on; the run answers 500 |
| Killed while archiving | Moving job at `snapshotting` | `deploy_infrastructure` (nothing was sent). Email, row | — |
| Killed at `activating` | Deploy `uploaded` | Job `failed` `deploy_lost`. Deploy stays `uploaded`. Row `uploaded`, **no email** | — |
| Killed in Run checks | Moving job at `queued`, `compiling` or `checking` | Job `failed` `deploy_infrastructure`, deploy (if any) `failed`. **No email, no row** | — |
| Killed, then overtaken *(R-318)* | A killed ship found after Ghost accepted a newer upload on its site | Job `failed`, deploy settled. **No email, no row** | The newer upload cannot be read: told as above |
| Slow but alive | Moving job untouched under 330 s | Untouched | — |
| Not live yet | D2e, D2f, or activation refused (deploy `uploaded`) | **No email.** Row `uploaded` | — |
| Live | Deploy `live` | **No email.** Row `live`, with the warning count | — |
| Re-activate | From D2e, ends live, not live, or refused | **No email.** Row by the deploy's status | — |
| Double press | Two Ship it presses on one job | One invocation ships and tells; the other tells nothing | — |
| Resend down | The send fails or times out | The row is still written; the deploy's outcome is untouched | Logged by status |
| No address | The user's record cannot be read | The row is still written | Logged by code |
| Hostile text | A finding's message holds `<b>` or a quote | Shown as text in the email | — |

</frozen-after-approval>

## Code Map

**The job (server)**
- `apps/web/server/deploy/run.ts` -- the pure shell over `DeployIo`. Everything below is here unless named.
  - `clock` (`:344`): `claim` sets `current` only when it moved; `end` sets it **before** its write, so `c.stage` alone does not
    prove the row moved. Hence the re-read in `tell`.
  - `failInfra` (`:749`): the untrue sentence's home. Also called by `preflight` and the export (which passes its own envelope).
  - `ship` (`:780`) → `underLock` (`:942`) → `shipHeld` (`:787`). `c.claim('uploading')` comes **before** `artifacts.get`, so the
    stage alone does not say the upload began; a flag set just before `sendUpload` does.
  - `shipHeld`'s refusals before the claim (`site_changed`, `library_update`, `compat_changed`) end the job by an unconditional
    `fail(c, …)`; the lock serialises them, and a second press re-reads the row and returns.
  - `activate` (`:1004`) / `activateHeld` / `activateStep` (`:1038`): a thrown or not-live activation ends `done` (D2e); a key or
    plan refusal ends `failed` with the deploy `uploaded`. `write_not_allowed` there says the infrastructure sentence after an
    upload: it becomes `deploy_lost`.
  - `view` (`:1148`): the stall rule, an unconditional `jobs.update`. `STALLED_MS` (`:264`) is 330 s. `exportView` has its own
    stall rule: leave it.
  - `callTwice` (`:311`): `{ thrown: 'deploy_infrastructure' }` can follow a sent upload, because
    `ghost-admin/index.ts:494`'s audit write throws after Ghost answered. Treat it as begun.
- `apps/web/server/deploy/deploy-io.ts` -- `DEPLOY_IO` (service role). `jobs.claim` is the compare-and-set; `limits.site` answers
  the site's url.
- `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/route.ts` -- POST runs the work in `after()`, GET answers `view`.
- `apps/web/lib/deploy.ts` -- `DeployCode` (`:232`), `DeployError` (`:252`), `MOVING` (`:74`), `DEPLOY_WORDS` (`infrastructure`
  `:495`), `deployError` (`:712`, whose `default` is the infrastructure sentence), `hostOf`, `versionNumber`. A gate's error is a
  `Finding` (`isFinding`).

**The email and the row**
- `apps/web/lib/email.ts` -- `sendEmail({ to, subject, html, text })` → `Sent`. Never throws; 8 s timeout.
- `apps/web/lib/email-shell.ts` -- `emailShell` and `escape`. Its header names this story.
- `apps/web/lib/orphan-email.ts`, `health-email.ts` -- the shape to copy: pure, words from one list, html and text.
  `HEALTH.emailOnly` (`connect-rule.ts:508`) is the closing line.
- `apps/web/server/site-health.ts:316-343` -- the address through `auth.admin.getUserById`; `:264-288` the notification insert.
- `apps/web/lib/template-binding.ts:125` -- `bindingNudgeData`, the payload precedent.
- `apps/web/routing.ts` -- `APP` (`app.inflozo.com`).
- `apps/web/server-wiring.test.ts:215-260` -- who may import `supabaseAdmin`. Hand the client in (7.24's `heldNames` pattern) and
  the list does not grow.

**The nightly job**
- `apps/web/lib/artifact-sweep.ts` -- `runSweep` (`:102`), pure, four passes under `BUDGET_MS`, `BATCH`.
- `apps/web/app/api/cron/prune-artifacts/route.ts` -- builds its deps; pages with `collect` (`:60`). Pass 2 skips a zip a moving
  job holds, so settling first frees it the same night.

**The window (no change planned; two lines changed — Spec Change Log)**
- `apps/web/components/editor/deploy-wizard.tsx` -- `failedShip`, S8d′ (`:1657`), draws `message`, `detail`, `action` from the
  envelope; `shipping`, S8c (`:1634`).

**Tests**
- `apps/web/deploy-run.test.ts` -- `world()`, `begin()`; infrastructure `:418`, thrown and key `:586`, stall `:682-697`, lock
  `:825`, double press beside it. `deploy.test.ts:149-164` pins the infrastructure codes. `artifact-sweep.test.ts`,
  `email.test.ts`, `deletion-email.test.ts`.
- `tools/keyboard/journey.spec.mjs:9089` -- `plantDeploy` / `viewOf`, the refused-key journey on S8d′.

**Frames (R-74)**
- The email has none: a transactional email is not a drawn surface, so it is the sign-in email's shell.
- S8d′, `S8 Deploy.dc.html:215-249` -- the same failure in the window.
- S3e, `S3 Dashboard.dc.html:407` and B21, `B Missing Surfaces.dc.html:1998` -- the feed's row words.

## Tasks & Acceptance

**Execution:**

- [x] `apps/web/lib/deploy.ts` -- `deploy_lost` in `DeployCode`; `DEPLOY_WORDS.lost(host)` (R-316); its `deployError` case, host
  falling back to "your site" -- the sentence that is never untrue.
- [x] `apps/web/lib/deploy-email.ts` (new, pure) -- `outcomeOf`, `deployNotice`, `deployFailedEmail`, `deployOutcomeData` and
  `DEPLOY_MAIL` (Design Notes § Words) -- one home for what is said about an ended deploy.
- [x] `apps/web/server/deploy/tell-io.ts` (new) -- `tellIo(client)`: `notify(row)` and `mail(userId, email)`. Both log and swallow.
- [x] `apps/web/server/deploy/run.ts`
  - `failInfra` takes whether the upload began: `deploy_lost` with the site's host, else as now.
  - `shipHeld` sets that flag before `sendUpload`; a thrown `deploy_infrastructure` from the call is `deploy_lost`.
  - One `settleDeploy(io, job)`: `compiling`/`checking` → `failed`. Called wherever a site job ends `failed`.
  - `settleStalled(io, job)`: the claim, the code by stage, `settleDeploy`, then `tell`. `view` calls it.
  - `tell(io, job)`: the re-read, then the row and the email. Called by `ship` and `activate` after the lock, and by
    `settleStalled`. `shipHeld`, `activateHeld` and `underLock` answer whether this invocation ended the job.
- [x] `apps/web/server/deploy/deploy-io.ts` -- `DEPLOY_IO.tell = tellIo(client)`.
- [x] `apps/web/lib/artifact-sweep.ts`, `apps/web/app/api/cron/prune-artifacts/route.ts` -- pass 0, "deploys that died": `stalled`
  and `settle` deps, a `settled` total, the headers' pass lists.
- [x] Tests, each row of the I/O matrix mapped to one:
  - `apps/web/deploy-run.test.ts` -- who is told and how often (double press, lock refusal, resting, cancel, Re-activate), the
    code by whether the upload began, the deploy's status, the stall by stage, the two sends' independence;
  - `apps/web/deploy-email.test.ts` (new) -- subject, body, button, escaping, the "hasn't changed" rule over every `DeployCode`,
    the three notices, the payload;
  - `apps/web/artifact-sweep.test.ts` -- pass 0, its budget and its failure count.
- [x] `tools/keyboard/journey.spec.mjs` -- S8d′ shows and announces the `deploy_lost` sentence (a planted job).
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 132 (Verification), with `STEP132_PLANT` for the owner's test.
- [x] Documents -- a dated note in FR-P1 (`prd.md`) and in AD-25 and AD-33 (the spine); DW-376 resolved in `deferred-work.md`. *(R-316
  and R-317 are already recorded, at Create: the ledger, `EXPERIENCE.md`'s S8c row, and the cards of Stories 7.31 and 13.4.)*

**Acceptance Criteria:**
- Given a Ship it that Ghost refuses, when the job is recorded `failed`, then one email is delivered through Resend naming the host,
  carrying the window's own sentence and a button to the fix, and one `deploy` notification exists.
- Given an upload Ghost accepted and an activation it did not, when the job ends, then no email is sent and the notification says the
  version is on the site but not live.
- Given any failure after the upload began, when the customer reads it in the window or the email, then nothing says "before anything
  reached your site" or that the site has not changed, and the deploy's row is not `compiling` or `checking`.
- Given a deploy whose invocation died with the tab closed, when the nightly job runs twice, then the customer has exactly one email.
- Given S8d′ (`S8 Deploy.dc.html:215-249`), when it shows `deploy_lost`, then it matches the frame: the failed rail, the stage row,
  the tinted box with the sentence, and Close.
- Given the email in an inbox, when it is opened, then it matches the sign-in email's card: the same mark, width, ink button and
  footer (R-74's nearest drawn thing).

### Review Findings

*(Five layers, 2026-12-07. Every patch is applied; nothing is left open.)*

- [x] [Review][Decision] A deploy that died, then was shipped again, still emailed "Deploy failed" that night — **R-318** (Question 3): say
  nothing once a newer version has reached the site [`run.ts` `overtaken`]
- [x] [Review][Patch] The stall rule failed the job before settling its deploy, so a failed settle left the row at `checking` for ever
  [`run.ts` `settleStalled`]
- [x] [Review][Patch] A Cancel pressed while archiving or re-making could be told as "Deploy failed" [`run.ts` `tell`]
- [x] [Review][Patch] A Re-activate lost before its claim was headed "Uploading to Ghost failed" [`deploy-wizard.tsx` `reactivateRefused`]
- [x] [Review][Patch] The nightly pass read its rows through column lists of its own that a cast hid; both readers share one list now
  [`run.ts` `JOB_COLUMNS`, `DEPLOY_COLUMNS`]
- [x] [Review][Patch] One failed read of the site's record dropped the site's name from the email: read twice, as every other
  [`run.ts` `hostOfJob`]
- [x] [Review][Patch] Untested: a row that will not settle before the upload, the site unreadable, the name taken after Ghost accepted
  [`deploy-run.test.ts`]
- [x] [Review][Patch] Walk step 114 would send two real emails to a mailbox that does not exist, every run; walk 132 would delete any
  `inflozo-*` theme that appeared on T1 meanwhile; neither's stray account was swept [`run-verify-editor.cjs`]
- [x] [Review][Patch] Documents: DW-376 and DW-397 overstated or restated what was fixed; AD-20, AD-24, AD-33 and FR-P1 lacked it
- [x] [Review][Defer] History's put-backs still say "before anything reached your site" after a write to Ghost began [`put-back.ts`] —
  deferred, pre-existing (DW-424, Story 7.32)
- [x] [Review][Defer] D2e says "nothing on your site changed" when the activation's answer was lost [`run.ts` `activateStep`] — deferred,
  pre-existing (DW-425, Story 7.32)

## Spec Change Log

- **2026-12-07, Review — five layers; every patch applied, and one frozen line moved by the owner (R-318):**
  - **R-318 (Question 3, option 1): a dead deploy a newer version has overtaken says nothing.** Nothing abandons a job killed while
    uploading, so a customer who shipped again and went live was still emailed that night that the first had failed. `settleStalled`
    asks `overtaken`: has Ghost accepted another upload on the site since the job's last touch? If that cannot be read, the customer is
    told.
  - **The stall rule settles the deploy BEFORE it fails the job.** It failed the job first; a settle that then failed left the row at
    `checking` with nothing to look at it again, which is DW-376. Now it throws, the job stays moving, and the next poll or night does both.
  - **A Cancel tells nobody however the work then ended** (a job killed while archiving, a re-make refused after the press), unless the
    theme may be on the site.
  - **The window, two lines.** Dev: S8d′ announces its sentence after the stage's name, for every failure (the Dev results called the
    component unchanged). Review: `deploy_lost` with the theme on the site and Activating never entered is headed "Activating failed".
  - **One list of columns for both readers** (`run.ts`), and the tests named above, each red under its planted reversion.
  - **The walk:** step 114's account stands on Resend's sink; 132 deletes only its own theme, and plants a fifth job for R-318.

## Design Notes

### What the two questions decide (R-316, R-317 — owner, 2026-12-07; one table, so a later change touches only these rows)

| | Ruled (option 1 of each) | Declined |
|---|---|---|
| **Q1**, `DEPLOY_WORDS.lost(host)` | "We lost track of this deploy part-way, so your new theme may already be on {host}. Check your site, and ship again if it isn't there." | Option 2's shorter sentence |
| **Q2**, S8c while shipping | Unchanged: "Usually under a minute.", not closable. The sentence and the closing go to Story 13.4's card | Option 2, building it now with a message at the editor's foot; option 3, "You can close this tab. If it fails, we'll email you." |

### Words (`DEPLOY_MAIL`, R-170)

- **Subject and heading:** "Deploy failed on {host}" (S3e's own line).
- **Preheader:** the failure's message.
- **Body:** the message; the detail, where S8d′ shows it; "Your live site hasn't changed." where Inflozo knows it.
- **Button:** the failure's own action and link, made absolute; else "Open your project", to `/projects/{id}`.
- **Closing line:** `HEALTH.emailOnly`, "This is the only email we'll send about this."

The notification, by the deploy's status:

| Status | Title | Body |
|---|---|---|
| `live` | "{host} is live" | "Deploy v4 finished clean — 0 errors, 0 warnings." or, with warnings, "Deploy v4 finished — 0 errors, 2 warnings." |
| `uploaded` | "v5 is on {host} but isn't live yet" | the failure's message when activation was refused, else `DEPLOY_WORDS.notLiveTitle` |
| anything else | "Deploy failed on {host}" | the failure's message |

`link` is the failure's in-app `href`, else `/projects/{id}`. `data` is `{ event: 'deploy_outcome', outcome, deploy_id, site_id,
project_id, code? }`.

### Routine calls

1. **A live deploy writes a notification too.** FR-B7 lists "deploy outcomes" and no other story writes them.
2. **The email goes even while the customer watches.** The card says a failed deploy sends it. Knowing who is watching would need
   new machinery.
3. **`ponytail:` a send lost to a crash stays lost.** If the invocation dies between recording the failure and sending, nothing
   re-sends. A missed email beats two. The upgrade is a `told_at` column.
4. **`ponytail:` a Ship it killed while re-making a stale theme looks like Run checks** (it stands at `compiling` or `checking`),
   so the night's pass settles it without telling. A stage timing would tell them apart if it ever matters.
5. **`ponytail:` once the upload began, a failure of ours is always `deploy_lost`,** even where Ghost's refusal was read and only
   our write of it failed. "May already be there" stays true.
6. **The lost-answer deploy is `failed`, never guessed `uploaded`.** Its binding may be unwritten, and 7.32's DW-397 owns what to do.

## Questions for the owner

### Question 1 — What should Inflozo say when it loses track of a deploy after it started sending your theme?

This is rare: our server runs out of time, or our database fails, just after your theme was sent. Today the window says "Something
went wrong on our side **before anything reached your site**. Try again." That may be untrue.

**Example:** you press Ship it for `mayachen.example.com`. Ghost takes the theme, then our server stops. The site may already be
showing the new design. Shipping again is always safe.

1. "We lost track of this deploy part-way, so your new theme may already be on mayachen.example.com. Check your site, and ship again
   if it isn't there." **(RECOMMENDED)** It says what happened and what to do.
2. "This deploy stopped part-way, so mayachen.example.com may or may not have your new theme. Ship again to be sure." Shorter, and
   it sends everyone straight to shipping again.

**Ruled: option 1 (owner, 2026-12-07).** R-316.

### Question 2 — The shipping window's "You can keep editing — we'll ping you": now, or with the bell?

The design shows that sentence while a theme uploads, and lets you close the window. Story 7.18a held it back for this story. But the
"ping" is the bell at the top of the screen, and that is Story 13.4's. Uploading usually takes under a minute.

**Example:** you press Ship it, close the window and go on editing. Two minutes later the theme is live. With no bell yet, nothing on
screen would tell you. Only a failure would reach you, by email.

1. Leave the window as it is ("Usually under a minute.") and move the sentence, and closing the window while it ships, to Story 13.4
   with the bell. **(RECOMMENDED)** The promise arrives together with the thing that keeps it.
2. Build it now: you can close the window, keep editing, and a message at the foot of the editor says how it ended. More work here,
   and the bell replaces part of it later.
3. Keep the window, but add "You can close this tab. If it fails, we'll email you."

**Ruled: option 1 (owner, 2026-12-07).** R-317.

### Question 3 — A deploy died half-way, you shipped again and it worked. Should the email about the dead one still come? *(Review, 2026-12-07)*

When our server stops half-way and you have closed the tab, we find out that night and email you. The review found that we would send
that email even if you had shipped again in the meantime.

**Example:** at 3 pm you press Ship it for `mayachen.example.com` and our server stops half-way. You close the tab, come back at 4 pm,
ship again, and your site is live. That night you still get "Deploy failed on mayachen.example.com. We lost track of this deploy
part-way… ship again if it isn't there."

1. No, stay quiet. If a newer version has reached that site since, nothing is said about the dead one: no email and no notification. If
   you have not shipped again, the email still comes. **(RECOMMENDED)**
2. Yes, still send it: one email for every deploy that died, even when a newer one has already worked.

**Ruled: option 1 (owner, 2026-12-07).** R-318.

## Owner's manual test

**Before you start:** Deploy planted a new test account on your go (2026-12-07, about 3 PM your time). The story is live on
`app.inflozo.com` (`dpl_G9nG97ph3WTHfX7iiRrbWcnyV5xb`).
- **`umngkmr+email731@gmail.com`**, on Free, connected to our test site `ghost6.inflozo.com`. Its emails arrive in your own inbox.
- Its project, **"Email test"** (`7f3d7772-d7db-4e1c-9f23-7c56398f0545`), ready to ship.
- Nothing is uploaded to `ghost6.inflozo.com` yet, so it shows Casper.

Use a laptop at full width. You also need your own login to Ghost Admin on `ghost6.inflozo.com`.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in, then open the link that arrives. **Type:**
   `umngkmr+email731@gmail.com`. **See:** Projects, with "Email test".
2. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/integrations`. **Screen:** Ghost's Integrations. **Do:** press **Add custom
   integration**, then copy its **Admin API key**. **Type:** `Email test` as its name. **See:** the new integration with its keys.
   *Please do not touch the integrations already there: our tools use their keys.*
3. **URL:** `https://app.inflozo.com/sites`. **Screen:** Sites. **Do:** on the `ghost6.inflozo.com` card press **⋯**, then **Manage API
   keys**. Beside Admin API key press **Paste new**, paste the key from step 2, and press **Save key**. **See:** the key is saved.
4. **URL:** `https://app.inflozo.com/projects/7f3d7772-d7db-4e1c-9f23-7c56398f0545`. **Screen:** the editor. **Do:** press **Ship
   it**, then **Run checks**. **See:** the checks finish (a yellow "0 errors, 1 warning" is expected). Leave this window open.
5. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/integrations` (another tab). **Screen:** Ghost's Integrations, the **Custom** tab.
   **Do:** open **Email test** and **regenerate** its Admin API key. Do not copy it yet. **See:** Ghost shows a new key, so the one
   Inflozo holds no longer works.
6. **URL:** `https://app.inflozo.com/projects/7f3d7772-d7db-4e1c-9f23-7c56398f0545` (the window from step 4). **Do:** press **Ship
   it**. When asked about backing up your theme, press **Deploy without a snapshot**. **See:** "Uploading to Ghost failed", "Ghost said
   no — this Admin API key no longer works.", and **Reconnect site**.
7. **URL:** `https://mail.google.com` (your own inbox). **Do:** open the new email. **See:**
   - one email, "Deploy failed on ghost6.inflozo.com";
   - the same sentence as the window, how to fix it, and "Your live site hasn't changed.";
   - one **Reconnect site** button, and "This is the only email we'll send about this.";
   - the same look as the sign-in email.
8. **URL:** `https://mail.google.com` (the same email). **Do:** press **Reconnect site**. Beside Admin API key press **Paste new**, paste
   the new Admin API key from Ghost (step 5's tab), and press **Save key**. **See:** Inflozo opens on that site's keys
   (`https://app.inflozo.com/sites/keys?site=…`), and the key is saved.
9. **URL:** `https://app.inflozo.com/projects/7f3d7772-d7db-4e1c-9f23-7c56398f0545`. **Do:** press **Ship it**, choose **Deploy
   only**, press **Run checks**, then **Ship it**, then **Deploy without a snapshot** if asked. **See:** "Uploaded. Not live yet."
10. **URL:** `https://mail.google.com`. **Do:** wait two minutes. **See:** no second "Deploy failed" email.

**When you are done,** say so. On your go, Claude deletes the uploaded test theme from `ghost6.inflozo.com` and the test account. You
delete the "Email test" integration in Ghost.

## Owner's test findings

**Owner's test (owner, recorded 2026-12-07): passed.** The owner replied *"passed"* on the deployed site
(`dpl_G9nG97ph3WTHfX7iiRrbWcnyV5xb`, `https://app.inflozo.com`). No findings.

**What Resend and the test site showed before the record** (GET only; `RESEND_READ_API_KEY` and `GHOST6_STAFF_ACCESS_TOKEN`, read in process;
times UTC, 2026-12-07):
- **Step 1:** one sign-in email to `umngkmr+email731@gmail.com` at 09:32:30, `delivered`.
- **Steps 6 and 7:** exactly one "Deploy failed on ghost6.inflozo.com" at 09:35:17, `delivered`
  (`01a24fdb-88c5-7df2-8d90-debfac282a1c`).
- **Steps 8 to 10:** T1 holds `inflozo-email-test`, with `casper` still the live theme, so the new key worked and Deploy only landed. No
  second "Deploy failed" email.
- **Production, before anything was deleted** (GET only, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`): one deploy `failed` and one `uploaded`, and one
  `deploy` notification for each.
- The words on screen and the email's look are recorded on the owner's word.

**Cleaned up on the owner's go** (2026-12-07, *"1. Clean up everything"*), scratchpad scripts, keys read in process:
- **T1:** `inflozo-email-test` deleted (204). Read back: `casper*`, `racer`, `source`, `inflozo-ghost6`, the plant's starting list.
  `routes.yaml` is still 130 bytes, so nothing to restore.
- **Production:** `umngkmr+email731@gmail.com` deleted through the Auth Admin API (200), and its ships' two zips removed (200 each, 0
  left). 0 projects, sites, deploys, jobs, bindings, notifications or entitlements of it are left. Users 30 to 29, projects 23 to 22.
- **The owner's own:** deleting the "Email test" integration in Ghost.

## Verification

**Commands:**
- `pnpm check` -- expected: green, with the new tests and `server-wiring.test.ts` unchanged.
- `pnpm keyboard` -- expected: green, with the `deploy_lost` journey. **Control:** give it the old sentence and it goes red.
- `python3 tools/doc-audit.py --check` -- expected: green (run twice).

**Real infrastructure (R-82; T1 only, R-238, so the card's "T3" is T1 and its Ghost 5 half is DW-326's; T1 and production writes on
the owner's in-session go; every key by its variable name):**
- **A real forced failure and a real send (walk 132, production + T1 `ghost6.inflozo.com` + Resend).** A throwaway account on a
  +alias of `RESEND_TEST_INBOX`, connected to T1.
  - Run checks, then replace its stored Admin key with a well-formed wrong one, then Ship it: T1 really answers 401.
  - Read back with `RESEND_READ_API_KEY`: exactly one email to that address, its subject, the sentence, the button's link, and its
    last event. One `deploy` notification parsing under `deployOutcomeData`. The deploy `failed`.
  - **Controls:** with the right key, Deploy only ends `uploaded` with a row and no email; a blocked Run checks leaves neither.
- **The nightly pass (production, `CRON_SECRET`).** Plant jobs untouched for ten minutes, call
  `https://inflozo.com/api/cron/prune-artifacts`, then call it again.
  - At `uploading`: `failed` `deploy_lost`, the deploy `failed`, one email and one row after both calls.
  - At `activating` with the deploy `uploaded`: a row, no email. At `checking`: `failed`, neither. At `uploading`, overtaken by a newer
    upload (R-318): `failed`, neither.
  - **Control:** a moving job touched just now is left alone.
- **Put back:** T1's theme deleted and Casper active; the throwaway account deleted; production's counts as before.
- **Vercel and CI:** the Dev and Review heads READY, with check, rls, deploy and the matrix green.

**Dev results (2026-12-07).** What the Dev run executed, and against what:
- **Resend (real)** — `RESEND_API_KEY`, `RESEND_FROM`; read back with `RESEND_READ_API_KEY`. Two emails built by the app's own
  `deployFailedEmail` and sent by its own `tellIo().mail` (only the user lookup stood in for), to Resend's test sink
  `delivered@resend.dev`:
  - the refused key (id `01a24f6c-2b4e-7333-98b3-7baf811f29d1`): subject and text byte for byte the app's, "Your live site hasn't
    changed." in it, last event `delivered`;
  - `deploy_lost` (id `01a24f6c-3098-709e-aee0-35b38cf2af2e`): the same, R-316's sentence and no "hasn't changed", `delivered`.
- **Not touched in Dev, owed to Review on the owner's in-session go** (walk 132 is written and `node --check`ed; it needs this commit
  deployed):
  - **T1 `ghost6.inflozo.com`:** the real 401 and the Deploy only control.
  - **Supabase production:** the `deploys`, `deploy_jobs` and `notifications` rows, and `CRON_SECRET`'s two calls of `prune-artifacts`.
  - **Vercel and GitHub Actions:** the Dev head's CI and deployment.
- **Dodo:** not touched; the story reads no plan and bills nothing.
- **The email against the sign-in email's card:** rendered and looked at (400 px card, mark row, ink button, pasteable link, footer).
- **S8d′ against its frame** (`S8 Deploy.dc.html:215-249`): the component is 7.18a's, unchanged; `deploy_lost` fills it with its sentence
  in the tinted box and Close, and has no fix button because it has no action.
- **Local gates on the final tree, run by the main session:**
  - `pnpm check`: exit 0 (apps/web 1367/1367).
  - `pnpm keyboard`: exit 0, 440 passed (31.3m), the 7.31 journey included. The implementing agent's run had been red under another program's load on this
    machine (the canvas not drawn inside its 5 s); every one of those failures passed on its own re-run and again here.
  - **Controls:** `deploy_lost` given the old sentence, the 7.31 journey goes red on the sentence; the announcement put back to the stage
    alone, red on "said politely". Both put back.
  - `python3 tools/doc-audit.py --check`: green, twice.
- **One thing the main session changed after the implementing agent:** at `uploading`, a deploy row that will not settle leaves the job
  moving whatever Ghost answered, not only for `deploy_lost` (routine call 5 and the third acceptance criterion): a refusal read while our
  database failed could otherwise leave the row at `checking` for ever.

**The matrix, row by row, mapped to a check that ran (step-03's audit; every test named "7.31 …" is in `deploy-run.test.ts`):**

| Row | Covered by |
|---|---|
| Key refused | "key refused: ONE email…"; `deploy-email.test.ts` "the email, a refused key" |
| Refused before upload | "refused before the upload — the link moved, a library release, a compatibility redeploy…" |
| Re-made and blocked | "re-made and blocked at Ship it…" |
| Lock not got | "the lock: not got, one email without "hasn't changed"…" |
| Ours, before the upload | "ours, BEFORE the upload began…" |
| Ours, after the upload began | "(DW-376, R-316) ours, AFTER the upload began…"; "ours after Ghost HOLDS the theme…"; error column: "the deploy's row that cannot be settled…" |
| Killed mid-ship, watched | "killed mid-ship, WATCHED…" (two polls at once) |
| Killed mid-ship, tab closed | "killed mid-ship, the TAB CLOSED…"; `artifact-sweep.test.ts` pass 0; error column: "pass 0: one job's failure is counted…" |
| Killed while archiving, at `activating`, in Run checks | "killed, by the stage…" |
| Killed, then overtaken (R-318, the Review) | "(R-318) a dead deploy a newer version has overtaken says NOTHING…" |
| Slow but alive | "killed mid-ship, WATCHED…", its control |
| Not live yet | "not live yet — Deploy only (D2f), an activation Ghost did not take (D2e), one it refused…" |
| Live | "live: NO email, one row `live`…" |
| Re-activate | "Re-activate never emails, however it ends…" |
| Double press | "a double press tells once…" |
| Resend down, No address | `deploy-email.test.ts` "tell-io: everything is logged and swallowed…"; "telling never changes the deploy…" |
| Hostile text | `deploy-email.test.ts` "hostile text…" |

### Review results (2026-12-07)

Walk 132 ran once, on the owner's in-session go, against **production** (`app.inflozo.com`, `dpl_G9nG97ph3WTHfX7iiRrbWcnyV5xb`, READY, built
from the Review head `738bcddf`) as a cut copy of steps 1–5 and 132 in a detached worktree: **0 FAIL, 59 PASS.**

- **T1 `ghost6.inflozo.com` (6.58):** with the account's stored Admin key replaced by a well-formed wrong one, Ghost answered the upload
  **401**. The job is `failed` `ghost_key_refused`, the window S8d′ "Uploading to Ghost failed", its sentence announced. T1 held no
  theme of it and stayed on Casper. The read-only layer had the same 401 from a `GET themes/` first (`INVALID_JWT` for T1's own key id
  with another secret, `UNKNOWN_ADMIN_API_KEY` for a made-up one; the real key is the control).
- **Resend (`RESEND_READ_API_KEY`):** none for the address at the start; exactly **one** after that failure, `delivered`, subject and text
  byte for byte the app's, with "Your live site hasn't changed." and the button to the site's keys. After everything, exactly **two**.
- **Supabase (production):** one `deploy` row per ending, its payload parsing under `deployOutcomeData`, the failed deploy `failed`. The
  controls: a blocked Run checks left neither an email nor a row; **Deploy only** ended `uploaded` with a row and no email.
- **The nightly pass (`CRON_SECRET`, `https://inflozo.com/api/cron/prune-artifacts`):** 401 without the secret. The safety control first: no other
  site job on production stood stalled, so the first scheduled run has no old deploy to email about. The first call settled **4**, the
  second **0**.

  | Planted | Ended | Told |
  |---|---|---|
  | `uploading`, ten minutes | `failed` `deploy_lost`, deploy `failed` | one email in R-316's sentence, one row |
  | `activating`, deploy `uploaded` | `failed` `deploy_lost`, deploy `uploaded` | one row, no email |
  | `checking` | `failed` `deploy_infrastructure`, deploy `failed` | neither |
  | `uploading`, two hours, overtaken (R-318) | `failed` `deploy_lost`, deploy `failed` | neither |
  | `uploading`, touched now (the control) | left at `uploading` | neither |

- **Schema (R-99):** no migration. Production's catalogue (`SUPABASE_DB_POOLER_URL`, read-only) holds every enum value, column and grant used.
- **Vercel and CI:** `check`, `rls`, `deploy` and the render matrix green on the Dev head `2a04a135` and the Review head `738bcddf`.
- **Put back:** T1 on Casper with its `routes.yaml` byte for byte, no `inflozo-email-test*` left, no object left, users 29 and projects 22 as before.
- **Local:** `pnpm check` exit 0. The 7.31, 7.25 and Deploy only journeys passed; with `deploy_lost` out of `reactivateRefused` the 7.31 one
  went red ("Uploading to Ghost failed"). Each of eleven planted reversions in `run.ts` turned a test red.

### Deploy results (2026-12-07)

**Deployment: `dpl_G9nG97ph3WTHfX7iiRrbWcnyV5xb`** (`inflozo-b1jwwts03-umangkagathara.vercel.app`), READY, target production, built from
`738bcddf` (the Review's last code), and what `app.inflozo.com` and `inflozo.com` both answer with.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, keys read inside the process, none printed.
  `https://app.inflozo.com/sign-in` and `https://inflozo.com/` answered 200.
- **CI on `738bcddf`, green** (`GITHUB_TOKEN`, read only): run 47782907482 (`rls`, `check`, `deploy`) and the Render matrix 47782907446.
  `17ffab4e` after it is documents only (no file under `packages`, `apps`, `tools` or `supabase`), so it is the same app.
- **Schema:** none. The story has no migration, so nothing was applied.

**The owner's test plant, on his in-session go ("1. Go (RECOMMENDED)", up to 3 tries), run in the main session:**
- **How:** walk step 132 with `STEP132_PLANT=umngkmr+email731@gmail.com` and `T1_WRITES=1`, as a cut copy (steps 1–5, hand back, then
  132, then the walk's `finally`), from a detached worktree at `738bcddf`. The cut and its launcher were deleted after; never
  committed. The launcher read `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` inside the process, and the step
  read its own keys by name. Before the ask, production's users were listed (GET only): 29, and none on that address.
- **Run 1 of 3: 0 FAIL, 43 PASS**, with one retried page load (a `stall` note, in the harness's own project).
  - **Start:** T1 read with `GHOST6_STAFF_ACCESS_TOKEN`: `casper*`, `racer`, `source`, `inflozo-ghost6`; no `inflozo-email-test*` theme and
    no binding of that name.
  - **The fixture:** Free, T1 connected through the wizard, "Email test" (`7f3d7772-d7db-4e1c-9f23-7c56398f0545`) linked, theme name
    `inflozo-email-test`, the Safety net answered Not now and the Backup confirmed. So a ship rests on B12b and he presses **Deploy
    without a snapshot**, as steps 6 and 9 say.
  - Zero CSP violations. The run's two throwaway accounts were deleted: users 29 → 30 and projects 22 → 23 (one each kept by the plant).
    **Nothing was uploaded to T1**, which still serves Casper, and no deploy email was sent.
- **Owed after the owner's test, on his go:** delete `inflozo-email-test` from T1 with `GHOST6_STAFF_ACCESS_TOKEN` (Casper still active,
  `routes.yaml` checked), then `umngkmr+email731@gmail.com` (its site record, keys, deploys and notifications with it). The owner deletes
  the "Email test" integration in Ghost.
- **The owner's test (R-80): passed, 2026-12-07** (§ Owner's test findings).
- **A tooling fault found and fixed here:** the Deploy commit `0782f293`, made from a linked worktree, carried a stray `spec-9-9-demo.md`,
  and its pre-commit run set `core.bare=true` in the shared `.git/config`. The story board's self-test ran `git init` and `git add`
  under the hook's own `GIT_DIR` and `GIT_INDEX_FILE`. `tools/story-board.py`'s `_hook_dev_guard` now drops `GIT_*`, the file is
  removed and `core.bare` is `false` again.
