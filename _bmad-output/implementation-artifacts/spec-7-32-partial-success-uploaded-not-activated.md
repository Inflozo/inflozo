---
title: 'Story 7.32 — Partial success: uploaded, not activated'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: '3dcd703f188e12d7826ae092bd0b832e6db1d856'
owner_test: passed
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-31-the-deploy-failure-email.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-23a-roll-back-and-re-activate-from-history.md']
---

## In plain English

When your theme reaches your site but the switch to it fails, Inflozo keeps that version in History as "Uploaded, not live", and one
press of Re-activate makes it live. After this story, when Inflozo does not know whether a switch or a Roll back worked, it says so,
instead of "nothing on your site changed" or "before anything reached your site". And the check before you ship no longer says
"Something changed on your site" about files Inflozo itself put there.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Most of the partial success is already built: D2e and D2f (7.18a), the drift baseline (7.21), D2d's History row (7.23a)
and no email (7.31). Three untruths are left, each with this story as its owner:
- **DW-425:** an activation whose answer Inflozo lost is told as "nothing on your site changed", and its notification as "isn't live
  yet". Ghost may have switched.
- **DW-424:** History's Roll back, Re-activate and Restore original can say "before anything reached your site" after a write to Ghost
  was sent.
- **DW-397:** an upload Ghost kept, but Inflozo recorded as failed, makes the next drift check blame the customer's site for Inflozo's
  own files. So does a Roll back that History could not record.

**Approach:** Say "may already be live" wherever the outcome is unknown, from one rule per place. Before the drift check reports a
difference, it asks whether the site holds exactly a version Inflozo made for this project and site; if so, nothing changed. One test
and one real run hold FR-J8's consequences together. No migration, so no Schema phase.

**No question is open.** The owner ruled both option 1 on 2026-12-07 ("1, 1"), which is what this spec planned. Every value they decide
is in Design Notes § What the two questions decide:
- **R-319 (Question 1):** what History says when it loses track of a Roll back, a Re-activate or a Restore original.
- **R-320 (Question 2):** what the window and the notification say when an activation's answer was lost.

## Boundaries & Constraints

**Always:**
- **A partial success stays what FR-J8 says.** Upload taken, activation not:
  - the deploy is `uploaded`, `activated` false;
  - (1) its zip is kept, it is in History with no Live badge, and Re-activate sends the activation alone, with no compile;
  - (2) the theme name is frozen;
  - (3) it is the drift baseline (R-287);
  - (6) no deploy-failure email.
- **An activation is "lost" when Ghost's answer leaves its outcome unknown:** the call threw (no answer, or a failure of ours), or Ghost
  answered 5xx. A refusal Ghost gave (4xx, a 429 included, or a redirect) is known, and keeps today's words. One predicate, used by Ship it,
  Re-activate and History.
- **A lost activation never claims the site did not change:** not in the window, not in its notification, and not in History's
  outcome line. The deploy stays `uploaded`, and Re-activate stays one press.
- **History never says "before anything reached your site" once it sent Ghost a write.** From just before the first send, a failure of
  ours is `deploy_lost` in Question 1's sentence, and the list is read again.
- **History's second press works.** "Try again" after a record failed must record it: the site's other live versions are demoted before
  this one is written live, so a failed demote never leaves two Live rows that a second press cannot mend.
- **Drift is asserted only against files Inflozo did not write.** Live files that match exactly (`compareManifests` finds nothing) a
  version made for this project × site (`failed`, `uploaded` or `live`, its manifest stored, never the job's own) are `clean` since that
  version. One byte off is D3a, as today. Ship it's check and the Roll back's share it (`compareLive`).
- **Failing to ask is never a failed check:** if those versions cannot be read, the drift is reported as today, and logged.

**Ask First:**
- Any sentence the customer reads beyond Design Notes § What the two questions decide.
- A migration, a new write to Ghost, or sending an activation twice on its own.

**Never:**
- No email, no confetti and no new screen.
- No change to D2f, to S8d′, or to what D2d's row says. A row cannot hold "maybe" without a migration (routine call 5).
- No `failed` deploy is ever rewritten `uploaded`, however exact the match.
- No change to `callTwice`'s retries, to the lock or to any Ghost call.
- `actFailed` and `restoreFailed` (the browser's own request failed) keep their words: the list is read again first, and says live when
  it is.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Switch refused | Upload 200, activation 422 | D2e as today. `uploaded`, not activated, zip kept, name bound, the new baseline; D2d's row; no email. History's Re-activate: one `PUT`, no upload, no job | — |
| **Switch's answer lost** | Activation throws, or answers 5xx; from Ship it or Re-activate | Job `done`, deploy `uploaded`. Window: Question 2's heading, body and chip; no "live: v4" chip; announced politely. Notification: Question 2's title. No email | — |
| Switch lost, then Re-activate | 200 · 422 · lost again | Live · D2e's ordinary words · Question 2's again | — |
| Key or plan refused at the switch | 401 | S8d′ as today; deploy `uploaded`; notification "isn't live yet" | — |
| Killed while activating | The stall rule settles it | S8d′ as today. Notification: Question 2's title over R-316's sentence. No email | — |
| Ours after the upload, before any switch | Deploy only, a write fails twice | Notification "isn't live yet", as today | — |
| **History: ours, a write sent** | The upload's or activation's call throws ours twice | Question 1's sentence under the row; the list read again; nothing recorded | Logged by code |
| **History: Roll back's switch lost** | Upload taken, activation lost | The row `uploaded`, accepted now (D2d). Question 1's sentence under it, focus on Re-activate | — |
| History: Restore original, either | The same two | Question 1's sentence for the original, under its row | Logged by code |
| History: nothing sent | A read fails twice before any send | Today's sentence, which is true | — |
| History: the record fails | Ghost acted, the demote or the row's write fails twice | `unrecorded`, as today. Pressing again records it, with one Live row | — |
| **Drift: our own lost upload** | The live files are a `failed` version's, exactly | D3c "Nothing changed on your site since v{n}", n that version; Ship it not stopped; no live copy kept | — |
| Drift: an unrecorded Roll back | The live files are an older accepted version's, exactly | The same, since that version | — |
| Drift: a real edit | One file differs from every version | D3a, as today | — |
| Drift: versions unreadable | The read fails twice | D3a, as today | Logged |

</frozen-after-approval>

## Code Map

**The switch (DW-425)**
- `apps/web/lib/deploy.ts`
  - `Timing` (`:80`) -- gains `lost?: true`, on `stage_timings.activating` alone. `endingOf` (`:115`) -- gains a fourth ending from it.
  - `activateAnswer` (`:311`), `thrownCode` (`:327`) -- the "lost" predicate belongs beside them.
  - `DEPLOY_WORDS` (`:499` `infrastructure`, whose comment names DW-424; `:508` D2e's `notLive*`, `activatingDidnt`, `liveChip`).
- `apps/web/server/deploy/run.ts` -- `activateStep` (`:1174`) ends `done` for every throw but `write_not_allowed`, and for every
  `notLive`. `clock`'s `note(stage, patch)` (`:402`) writes the flag; `enter('activating')` starts the stage afresh, so a Re-activate
  clears it. `tell` (`:488`) hands `deployNotice` the whole job row, timings included.
- `apps/web/lib/deploy-email.ts` -- `deployNotice`, `DEPLOY_MAIL.uploaded`. "May be live" is the flag, or `deploy_lost` with
  `activating` entered.
- `apps/web/components/editor/deploy-wizard.tsx` -- `ending_` (`:661`), the announcement (`:714`), D2e/D2f's one card (`:1757-1807`).

**History (DW-424, and DW-397's second half)**
- `apps/web/server/deploy/put-back.ts` -- `putBackHeld` (`ghostSaid`; `goLive`, which writes live and then demotes; step 4's last
  lines, where any failed activation is `'uploaded'`; the `catch`, where `acted` decides) and `restoreHeld`, the same shape. `locked` sends
  nothing: its sentence stays.
- `apps/web/lib/retention.ts` -- `HISTORY_WORDS` (`:363`), `actOutcomeOf` (`:505`: a 502 with a code is already `refused` with its
  message), `actSaid` (`:518`), `restoreSaid` (`:538`). `history/route.ts`' `answered` needs no change.
- `apps/web/components/editor/deploy-history.tsx:242` and `small-screen-notice.tsx:161` -- the two `settle`s' "read the list again, then
  say it" condition: `deploy_lost` joins it.

**Drift (DW-397)**
- `apps/web/server/deploy/run.ts` -- `compareLive` (`:771`), called by `driftStep` (`:737`, which has the job's own deploy id as `own`)
  and by `put-back.ts`' `checkBeforePutBack`. The question is asked only after `compareManifests` finds something.
- `apps/web/server/deploy/deploy-io.ts:127` and `put-back-io.ts` -- each `baseline`'s query is the shape to copy. `put-back.test.ts:764`
  holds the two files' queries equal.
- Read-only: `apps/web/lib/drift.ts` (`compareManifests`, D3c's words). A `failed` deploy keeps the `content_manifest` written at
  Pre-flight, and its number recurs (`nextVersion`).

**Tests that assert today's untruth, so they are re-expected**
- `deploy-run.test.ts:2981` ("D2e, the call threw") and `:1311` (its control fails v2's row, which now reads as ours: null its manifest).
- `put-back.test.ts:206` (`ghost_unreachable` becomes lost; `write_not_allowed`, refused before any send, stays `uploaded`).

**Harness and walk**
- `tools/keyboard/journey.spec.mjs:9175` (D2e), `:11376` (History's put-backs); `app/harness/editor/actions.ts` `harnessAct`,
  `harnessRestore`.
- `tools/probe/run-verify-editor.cjs` -- 119 (Staff Access Token, Deploy only, drift), 121 (D2d), 132 (wrong key, Resend, the nightly
  pass).

**Frames (R-74)**
- `D2 Deploy History Completed.dc.html` D2d (`:191-209`), the row; D2e (`:294-345`), the wizard's card, which the lost switch
  extrapolates: same sky card, same rail, same two buttons, other words.

**Ghost, read in source (6.58.0, npm)**
- `core/server/api/endpoints/themes.js:62-63`: `activate` switches the running site, and only then writes the `active_theme` setting. A 500
  between the two leaves the theme live. Hence "5xx is lost".
- `core/server/services/themes/activate.js:46-62`: activating the theme that is already active is not refused, so pressing Re-activate is
  always safe.

## Tasks & Acceptance

**Execution:**

- [x] `apps/web/lib/deploy.ts` -- `Timing.lost`; the lost predicate; `endingOf`'s fourth ending; Question 2's window words; the
  `infrastructure` comment -- one home for "we do not know".
- [x] `apps/web/server/deploy/run.ts` -- `activateStep` notes a lost switch before it ends `done`; `compareLive` asks for the versions made
  when it finds a difference; `DeployIo.deploys` gains that read.
- [x] `apps/web/lib/deploy-email.ts` -- the notification's title and body where the switch may have landed.
- [x] `apps/web/components/editor/deploy-wizard.tsx` -- the lost switch on D2e's card, and its announcement.
- [x] `apps/web/lib/retention.ts` -- `HISTORY_WORDS.lost` and `restoreLost` (Question 1).
- [x] `apps/web/server/deploy/put-back.ts` -- a "sent" mark before the first send; `deploy_lost` for ours after it and for a lost switch;
  demote before live; the versions handed to `compareLive`.
- [x] `apps/web/server/deploy/deploy-io.ts`, `put-back-io.ts` -- the one query: this project × site's versions with a manifest, newest
  first, `user_id` scoped.
- [x] `apps/web/components/editor/deploy-history.tsx`, `small-screen-notice.tsx` -- `deploy_lost` reads the list again.
- [x] Tests, each matrix row mapped to one:
  - `apps/web/deploy-run.test.ts` -- "7.32 partial success, whole": one 422 activation, then every consequence asserted on it; the lost
    switch by each road and its Re-activates; the drift rows, through the real `compareManifests`;
  - `apps/web/put-back.test.ts` -- History's rows, "nothing sent" as the control, and the second press after a failed demote;
  - `apps/web/deploy.test.ts`, `deploy-email.test.ts`, `retention.test.ts` -- the predicate, the ending, the words, the notice.
- [x] `tools/keyboard/journey.spec.mjs`, `app/harness/editor/actions.ts` -- D2e's lost switch shown and announced; History's lost Roll
  back, on the drawer and on the phone's card.
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 133 (Verification), with `STEP133_PLANT` for the owner's test.
- [x] Documents -- dated notes in FR-J8 and FR-J16 (`prd.md`), AD-20 (the spine), `EXPERIENCE.md`'s Partial Success and Story 7.32's card;
  DW-397, DW-424 and DW-425 resolved; R-319's and R-320's Dev ticks in the ledger. *(The rulings themselves are recorded, at Create: the
  ledger, `EXPERIENCE.md`'s Partial Success and Deploy History rows, Story 7.32's card, DW-424 and DW-425.)*

**Acceptance Criteria:**
- Given an upload Ghost took and an activation it refused, when the outcome is recorded, then the deploy is `uploaded` and not activated,
  its zip is kept, its name is frozen, it is the drift baseline, no email is sent, and History's Re-activate makes it live with one
  request to Ghost and no compile.
- Given that version's row in History, when it is drawn, then it matches D2d: the sky row and chip, the line, the coral Re-activate, and no
  Live badge.
- Given an activation whose answer was lost, when the window ends, then it matches D2e's card (sky, the same rail, the same two buttons)
  in Question 2's words, and neither it nor the notification says "nothing on your site changed" or "isn't live yet".
- Given any failure of ours in History after a write was sent, when the customer reads it, then nothing says "before anything reached your
  site".
- Given a site holding exactly a version Inflozo made for it, when Run checks or a Roll back's check compares it, then it reads
  "Nothing changed on your site since v{n}"; and given one file edited by hand, then D3a still stops the ship.

### Review Findings

*(Five layers, 2026-12-07. Every patch is applied; nothing is left open.)*

- [x] [Review][Decision] On a phone, a Roll back that did not finish showed no sentence and offered another version's Roll back (DW-426) —
  **R-321** (Question 3): the sentence, and Re-activate for that version [`retention.ts` `phoneCard`, `small-screen-notice.tsx`]
- [x] [Review][Patch] A Roll back whose record failed half-way left the version it replaced offering Re-activate, which would have marked
  that one Live over the other's files: an upload Ghost took is recorded before anything else [`put-back.ts` `putBackHeld`]
- [x] [Review][Patch] When our database failed and the list could not be read again either, R-319's sentence was never seen: it is drawn
  above "Couldn't load your history", on the phone too [`deploy-history.tsx` `unread`, `small-screen-notice.tsx`]
- [x] [Review][Patch] "…but History couldn't record it" left the old list on screen: it is `deploy_lost` too, so the list is read again
  [`put-back.ts`]
- [x] [Review][Patch] A Restore original whose own request failed never read the list again, though the frozen list says it does
  [`deploy-history.tsx` `restoreBack`]
- [x] [Review][Patch] The notification said "may already be live" of a Re-activate that failed before it sent anything, after a switch Ghost
  had refused; and of an off-list write, never sent [`deploy-email.ts` `maybeLive`, `run.ts` `failInfra`]
- [x] [Review][Patch] A lost switch was forgotten when Re-activate met a busy or moved site or a refused key, and the window said "nothing on
  your site changed" again: only Ghost taking the theme, or its 422, settles it [`run.ts` `activateStep`]
- [x] [Review][Patch] History called an off-list upload "may already be live" though it was never sent [`put-back.ts`]
- [x] [Review][Patch] Untested: two of Restore original's branches, "a lost switch is never a re-upload", and the new query's columns; the
  tests' "ours" was a code the product never throws; nothing ran `put-back-io.ts`' copy of the query, and walk 133c now does
- [x] [Review][Patch] Documents and comments: FR-J8's (4), FR-J11, three places in `EXPERIENCE.md`, R-319's wider reading, `activateAnswer`,
  `DriftRecord`; and the logs now say whether a write was sent
- [x] [Review][Defer] Re-activate can mark the wrong version Live after an upload whose answer was lost [`retention.ts` `actionOf`] —
  deferred, pre-existing (DW-427, Story 15.5)
- [x] [Review][Defer] A ship whose last record fails can leave two Live rows [`run.ts` `goLive`] — deferred, pre-existing (DW-428, Story 15.5)

## Spec Change Log

- **2026-12-07, the Review (owner, R-321):** on a phone, a Roll back that did not finish shows its sentence and a Re-activate on D4f's card.
  The frozen section is unchanged: "no new screen" holds, and the matrix's "Roll back's switch lost" row (the sentence, focus on Re-activate)
  now holds on the phone too.

## Design Notes

### What the two questions decide (R-319, R-320 — owner, 2026-12-07; one table, so a later change touches only these rows)

| | Ruled (option 1 of each) |
|---|---|
| **Q1** `HISTORY_WORDS.lost(n, host)` | "We lost track part-way, so v3 may already be live on {host}. Try again to be sure." |
| **Q1** `HISTORY_WORDS.restoreLost(host)` | "We lost track part-way, so your original theme may already be live on {host}. Try again to be sure." |
| **Q2** the window's heading | "Your theme is on your site and may already be live." |
| **Q2** the window's body | "v5 uploaded cleanly, but we lost Ghost's answer when we asked it to switch, so {host} may already be showing it. Re-activate v5 to be sure." |
| **Q2** the stage row's chip | "Activating v5 · No answer" |
| **Q2** the notification | title "v5 is on {host} and may already be live"; body the heading, or R-316's sentence when the deploy was killed |

### Routine calls

1. **The match is any version Inflozo made, not only a newer `failed` one** (the card's words). An exact match is the proof whatever the
   row says, and it settles DW-397's unrecorded Roll back by the same rule. Such a site holds none of the customer's own edits, so nothing
   can be lost by shipping over it.
2. **"Since v5" while shipping v5.** A failed version's number recurs, so D3c may name the number about to ship. It is the same version
   tried again, so it stays.
3. **`ponytail:` the newest 20 versions are compared.** The read runs only on a found difference; widen it if one is ever missed.
4. **Once a History write was sent, ours is always lost,** even where Ghost's refusal was read and only our next step failed (7.31's
   routine call 5).
5. **`ponytail:` after a lost switch, D2d's row still reads "Uploaded, not live"** until Re-activate or the next ship. A stored "maybe"
   needs a migration. Question 2 tells the owner so.
6. **No second activation is sent on its own.** Re-activate is the same request, one press away.

## Questions for the owner

### Question 1 — What should History say when we lose track of a Roll back, a Re-activate or a Restore original?

This is rare: our database fails in the second after Ghost took it. Today History says "Something went wrong on our side **before
anything reached your site**. Try again." That may be untrue. Pressing the button again is always safe, and it sets everything right.

**Example:** you roll `mayachen.example.com` back to v3. Ghost takes it, then our database fails. The site may already show v3.

1. "We lost track part-way, so v3 may already be live on mayachen.example.com. Try again to be sure." For Restore original, "your original
   theme" in place of "v3". **(RECOMMENDED)** It says what may have happened, and the one press that settles it.
2. "We lost track part-way. Check mayachen.example.com, and try again if v3 isn't there." It sends you to look at your site first.

**Ruled: option 1 (owner, 2026-12-07).** R-319.

### Question 2 — Your theme uploaded, we asked Ghost to switch to it, and the answer never came. What should the window say?

Today it says "Your theme is on your site but isn't live yet… mayachen.example.com is still serving v4 — nothing on your site changed." If
Ghost did switch, that is untrue.

**Example:** your site is slow and takes 20 seconds to switch to v5; we stop waiting after 15. Your readers see v5 while the window says
they see v4.

1. Heading: "Your theme is on your site and may already be live." Then: "v5 uploaded cleanly, but we lost Ghost's answer when we asked it
   to switch, so mayachen.example.com may already be showing it. Re-activate v5 to be sure." The two buttons stay. The bell's notice, when
   it is built, says "v5 is on mayachen.example.com and may already be live". **(RECOMMENDED)** One press settles it.
2. Heading: "We're not sure your theme is live." Then: "v5 uploaded cleanly, but we lost Ghost's answer. Check mayachen.example.com, and
   press Re-activate v5 if it isn't there." The notice says "We're not sure v5 is live on mayachen.example.com".

With either, if you choose "Leave it for now", History goes on showing v5 as "Uploaded, not live" until you press Re-activate there.

**Ruled: option 1 (owner, 2026-12-07).** R-320.

### Question 3 — On a phone, what should the Deploy history card show when a Roll back didn't finish? *(Review, 2026-12-07)*

**Example:** on your phone you roll `mayachen.example.com` back from v5 to v4. Ghost takes v4, but the switch to it fails or its answer is
lost. Today the phone then shows "Live v5" and one button, "Roll back to v3", which is not the version you asked for. The sentence about what
happened to v4 is only read aloud by a screen reader. On a computer, History shows both the sentence and a Re-activate button for v4.

1. The phone shows the sentence, and the button becomes "Re-activate v4", the same as on a computer. One tap finishes what you started.
   **(RECOMMENDED)**
2. The phone shows the sentence, but the only button stays "Roll back to v3". You finish on a computer.
3. Leave it for later.

**Ruled: option 1 (owner, 2026-12-07).** R-321.

## Owner's manual test

**Before you start:** Deploy planted a new test account on your go (2026-12-07, about 9:10 PM your time). The story is live on
`app.inflozo.com` (`dpl_CRbCbfpM248yFz5rNvoCXJkoHsRt`).
- **`umngkmr+partial732@gmail.com`**, on Free, connected to our test site `ghost6.inflozo.com`. Its emails arrive in your own inbox.
- Its project, **"Partial test"** (`a42d086e-0d36-4a0b-ba90-6d7b0fd50472`), already shipped twice with Deploy only. Our record says v1 worked and v2 failed, though your site has
  v2: that is what a lost answer looks like.
- `ghost6.inflozo.com` still shows Casper.

Use a laptop at full width. You also need your own login to Ghost Admin on `ghost6.inflozo.com`. Nobody can force the two new sentences, or
the phone's Re-activate, by hand, so at Deploy Claude sent you a picture of each.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in, then open the link that arrives. **Type:**
   `umngkmr+partial732@gmail.com`. **See:** Projects, with "Partial test".
2. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/integrations`. **Screen:** Ghost's Integrations. **Do:** press **Add custom
   integration**, then copy its **Admin API key**. **Type:** `Partial test` as its name. **See:** the new integration with its keys.
   *Please do not touch the integrations already there: our tools use their keys.*
3. **URL:** `https://app.inflozo.com/sites`. **Screen:** Sites. **Do:** on the `ghost6.inflozo.com` card press **⋯**, then **Manage API
   keys**. Beside Admin API key press **Paste new**, paste the key from step 2, and press **Save key**. **See:** the key is saved.
4. **URL:** `https://app.inflozo.com/projects/a42d086e-0d36-4a0b-ba90-6d7b0fd50472`. **Screen:** the editor. **Do:** press the clock (**History**). **See:** v1
   with a blue "Uploaded, not live", the line "Your theme is on your site but isn't live yet.", **Re-activate**, and no green Live. Close
   History.
5. **URL:** the same. **Screen:** the editor. **Do:** press the **▾** beside Ship it, then **Deploy only**, then **Run checks**. **See:**
   "Nothing changed on your site since v2" among the checks, and no "Something changed on your site" (a yellow "0 errors, 1 warning" is
   expected). Press **Ship it**. **See:** "Uploaded. Not live yet." Leave this window open. *(It is called v2 again: a failed version's
   number is used again.)*
6. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/integrations` (another tab). **Screen:** Ghost's Integrations, the **Custom**
   tab. **Do:** open **Partial test** and **regenerate** its Admin API key. Do not copy it yet. **See:** Ghost shows a new key.
7. **URL:** `https://app.inflozo.com/projects/a42d086e-0d36-4a0b-ba90-6d7b0fd50472` (the window from step 5). **Do:** press **Re-activate v2**. **See:**
   "Activating failed", "Ghost said no — this Admin API key no longer works.", and **Reconnect site**.
8. **URL:** the same. **Do:** press **Reconnect site**. Beside Admin API key press **Paste new**, paste the new key from step 6's tab, and
   press **Save key**. **See:** the key is saved.
9. **URL:** `https://app.inflozo.com/projects/a42d086e-0d36-4a0b-ba90-6d7b0fd50472`. **Screen:** the editor. **Do:** open **History**. **See:** v2 at the top,
   "Uploaded, not live", and no green Live. Press its **Re-activate**. **See:** v2 now has the green **Live**, with no checks run again.
10. **URL:** `https://ghost6.inflozo.com`. **Screen:** the test site. **See:** "Partial test"'s design, not Casper.
11. **URL:** `https://mail.google.com`. **Do:** look for an email about this. **See:** no "Deploy failed" email.

**When you are done,** say so. On your go, Claude puts Casper back on `ghost6.inflozo.com`, deletes the test theme and deletes the test
account. You delete the "Partial test" integration in Ghost.

## Owner's test findings

**Owner's test (owner, 2026-12-07): passed.** The owner replied *"passed"* on the deployed site (`dpl_CRbCbfpM248yFz5rNvoCXJkoHsRt`,
`https://app.inflozo.com`). No findings.

**What production, Resend and the test site showed before the record** (GET only; `SUPABASE_SECRET_KEY`, `RESEND_READ_API_KEY` and
`GHOST6_STAFF_ACCESS_TOKEN`, read in process; times UTC, 2026-12-07):
- **Step 1:** the sign-in at 15:44:20.
- **Step 5:** his own check from 15:45:55, clean since v2; v2 accepted by Ghost at 15:46:16.
- **Steps 6 and 7:** that job ended on `ghost_key_refused` at 15:46:55, with v2 still on the site.
- **Steps 8 and 9:** v2 `live` at 15:48:17, with no new job, so nothing was compiled or checked again.
- **Step 10:** T1's live theme is `inflozo-partial-test`. **Step 11:** the only email to the address is its sign-in link.
- Step 4 and the words on screen are recorded on the owner's word.

**Cleaned up on the owner's go** (2026-12-07, *"Clean up everything"*), a scratchpad script, keys read in process:
- **T1:** `casper` activated (200) and `inflozo-partial-test` deleted (204). Read back: `casper*`, `racer`, `source`, `inflozo-ghost6`, the
  plant's starting list. `routes.yaml` is still 130 bytes, so nothing to restore.
- **Production:** the project's three zips and the site's snapshot removed (200 each, 0 left), then `umngkmr+partial732@gmail.com` deleted
  through the Auth Admin API (200). 0 projects, sites, deploys, jobs, bindings, notifications or entitlements of it are left. Users 30 to
  29, projects 23 to 22.
- **The owner's own:** deleting the "Partial test" integration in Ghost.

## Verification

**Commands:**
- `pnpm check` -- expected: green, with the new tests. **Controls:** each new rule reverted turns its own test red.
- `pnpm keyboard` -- expected: green, with the new journeys. **Control:** the lost switch given D2e's words, its journey goes red.
- `python3 tools/doc-audit.py --check` -- expected: green (run twice).

**Real infrastructure (R-82; T1 only, R-238, the Ghost 5 half DW-326's; T1 and production writes on the owner's in-session go; every key by
its variable name). Walk step 133, the Review's, on production + T1 `ghost6.inflozo.com` + Resend:** a throwaway Free account on a +alias
of `RESEND_TEST_INBOX`, connected to T1 with `GHOST6_STAFF_ACCESS_TOKEN`, "Partial test" linked.
- **(a) Uploaded.** Deploy only. Read back: the deploy `uploaded`, not activated, its zip in `deploy-artifacts`, its binding, one
  `uploaded` notification; T1 holds the theme and still serves its own; History draws D2d.
- **(b) A real activation failure.** The stored Admin key replaced by a well-formed wrong one (step 132's way), then Re-activate: T1's 401.
  The deploy is still `uploaded`; Resend (`RESEND_READ_API_KEY`) holds no deploy email for the address. With the right key back, History's
  Re-activate: exactly one `theme_activate` and no `theme_upload` in the audit rows, no new job, T1 serving the theme.
- **(c) DW-397.** A second ship, then its row planted as a lost answer leaves it (`failed`, nothing accepted), the first made live
  again. Run checks: D3c since v2. **Control:** that row's manifest set aside, the same check is D3a. *(The Review: and the check before a
  Roll back, both ways.)*
- **(e) R-321** *(the Review)*. v2 set as a Roll back that did not finish leaves it: on the phone, D4f's row is v2's Re-activate; one tap
  sends one `theme_activate`.
- **(d) Killed while activating.** One job planted untouched for ten minutes, 132's safety control first, then
  `https://inflozo.com/api/cron/prune-artifacts` with `CRON_SECRET`: one notification in Question 2's words, no email.
- **Not forced on real infrastructure:** a lost answer itself (T1 cannot be made to drop one). The unit tests and the journeys hold it.
- **Put back:** T1's theme deleted, its own theme active, `routes.yaml` byte for byte; the account and its objects deleted; production's
  counts as before. **Vercel and CI:** the Dev and Review heads READY, with check, rls, deploy and the matrix green.

### Dev results (2026-12-07)

**Real services: none was hit in Dev.** The story's real run is walk step 133, which writes to T1 and production and needs this commit
deployed, so it is the Review's, on the owner's in-session go. What is owed, by service:
- **T1 `ghost6.inflozo.com`** (`GHOST6_ADMIN_API_KEY`, `GHOST6_STAFF_ACCESS_TOKEN`): the Deploy only, the real 401, History's one `PUT`, and
  the drift check against files T1 really holds.
- **Supabase production** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`): the `deploys`, `deploy_jobs` and `notifications` rows, the audit's rows,
  and the new `made` query, which no test runs against a real database.
- **Resend** (`RESEND_READ_API_KEY`): no email for the address. **`CRON_SECRET`:** one call of `prune-artifacts`.
- **Vercel and GitHub Actions:** the Dev head's CI and deployment.
- **Dodo:** not the story's; it reads no plan and bills nothing.

Walk step 133 is written and `node --check`ed, never executed.

**Local gates on the final tree, run by the main session:**
- `pnpm check`: exit 0 (apps/web 1388/1388).
- `pnpm keyboard`: exit 0, 444 passed (36.1m), the four 7.32 journeys among them. The implementing agent's own full run was red on two: 7.32 (b),
  a race in that new test, since fixed, and "choosing a Layers row scrolls the canvas", code this story does not touch. Both passed here.
- **Controls, each put back:** the implementing agent reverted 23 rules one at a time, and each turned a unit test red; its lost-switch
  journey went red on D2e's words. The main session repeated four: a 5xx not lost, a version made never matching, the sent mark ignored,
  and live written before the demote. Each turned its own 7.32 test red.
- `python3 tools/doc-audit.py --check`: green, on its second run.

**Readings and limits, for the Review:**
- **A bare switch in History is lost too.** R-319 names one whose upload landed; the frozen "one predicate" covers History's Re-activate and
  Restore original's first switch as well. So a site that is offline at that moment reads "may already be live", not "We couldn't reach".
- **Tests re-expected beyond the Code Map's list:** `put-back.test.ts`' Re-activate 5xx rows and Restore original's 503 and no-answer rows
  (the reading above); `deploy-run.test.ts`' control in "the baseline follows a Roll back" (DW-397's unrecorded Roll back itself) and
  `write_not_allowed`'s title in "7.31 not live yet" (`deploy_lost` with `activating` entered).
- **On a phone** a Roll back's lost switch is said to screen readers only: DW-426, which Story 7.23c's `uploaded` ending already had.
  *(Fixed at the Review, R-321.)*
- **Left as it is:** `callTwice`'s first try throws ours after Ghost switched, and its second gets a 4xx: read as a refusal. The spec forbids
  touching `callTwice`.

**The matrix, row by row, mapped to a check that ran (step-03's audit):**

| Row | Covered by |
|---|---|
| Switch refused | `deploy-run.test.ts` "7.32 partial success, whole"; D2d's row: journey 7.23a (d) |
| Switch's answer lost | `deploy-run.test.ts` "(DW-425, R-320) the switch's answer lost", both roads; journey "7.32 · the switch's answer lost" |
| Switch lost, then Re-activate | `deploy-run.test.ts` "the switch lost, then Re-activate"; the 422 also in that journey |
| Key or plan refused at the switch | `deploy-run.test.ts` "7.31 not live yet", its refused row, and the 401 of "the switch lost, then Re-activate" |
| Killed while activating | `deploy-run.test.ts` "killed while activating"; `deploy-email.test.ts` "the notification where Ghost may have switched" |
| Ours after the upload, before any switch | "killed while activating", its control |
| History: ours, a write sent | `put-back.test.ts` "ours once a write was sent"; `retention.test.ts`; journeys 7.32 (a) and (c) |
| History: Roll back's switch lost | `put-back.test.ts` "History: the switch's answer lost"; journey 7.32 (a) |
| History: Restore original, either | `put-back.test.ts` "Restore original, either"; journey 7.32 (b) |
| History: nothing sent | `put-back.test.ts` "ours once a write was sent", its controls |
| History: the record fails | `put-back.test.ts` "History's second press works" |
| Drift: our own lost upload | `deploy-run.test.ts` "drift, our own lost upload"; `put-back.test.ts` "the check before a Roll back"; D3c drawn: journey 7.21 (e) |
| Drift: an unrecorded Roll back | `deploy-run.test.ts` "drift, an unrecorded Roll back"; `put-back.test.ts` "the check before a Roll back" |
| Drift: a real edit | "drift, our own lost upload", its control, and "the check before a Roll back"; D3a drawn: journey 7.21 (a) |
| Drift: versions unreadable | `deploy-run.test.ts` "the versions made cannot be read"; `put-back.test.ts` "the check before a Roll back" |

### Review results (2026-12-07)

**Real services, on the Dev head `3b0402d4`** (the owner's in-session go: "1. Go, up to 4 runs"). Keys read in-process by name, none printed.
- **Vercel and CI** (`GITHUB_TOKEN`, `VERCEL_TOKEN`): check, rls, deploy and matrix green; `dpl_3Atk2WW8Bzd2SWqAHG3SU8YoQdHx` READY, serving
  `app.inflozo.com` and `inflozo.com`.
- **Walk step 133, run 1** (a cut of steps 1–5 and 133, from a clean worktree at that sha): **0 FAIL, 56 PASS**, on its first run ever.
  - (a) T1 `ghost6.inflozo.com` held `inflozo-partial-test` and still served Casper; the deploy `uploaded`, its zip and binding, one
    notification "v1 is on ghost6.inflozo.com but isn't live yet".
  - (b) T1's real 401 (`ghost_key_refused`, S8d′): still `uploaded`. The right key back, History's Re-activate sent one `theme_activate`, no
    `theme_upload` and no job, and T1 served the theme. Resend (`RESEND_READ_API_KEY`) held no email for the address.
  - (c) Run checks read "Nothing changed on your site since v2"; **control:** that manifest set aside, D3a since v1.
  - (d) `prune-artifacts` (`CRON_SECRET`) settled the one planted job: "v92 is on ghost6.inflozo.com and may already be live", no email.
  - Put back: Casper active, the theme deleted, `routes.yaml` 130 bytes as before, the account and its objects deleted, counts equal.
- **Supabase production** (`SUPABASE_SECRET_KEY`, read-only): the new query's exact shape answered 200, its order and user scope held.
  **Controls:** an unknown column 400 `42703`, an unknown status 400 `22P02`, another user's id 0 rows. No site holds two Live rows.
- **Ghost 6.58.0's source** (npm): `themes.js:62-63` switches, then writes the setting; `activate.js:46-62` refuses only a theme it does not
  hold. Every refusal (4xx) comes before the switch, so "5xx is lost, 4xx is known" is right.

**Local gates on the reviewed tree:** `pnpm check` exit 0 (apps/web 1391/1391); `pnpm keyboard` exit 0, 445 passed (36.2m); the documentation
gate green twice. **Controls:** ten of the patches' rules reverted one at a time, each turning its own test red.

**Real services, on the Review head `ee6a429a`:**
- **Vercel and CI:** check, rls, deploy and matrix green; `dpl_5c2ggCbQtxF8VgXiFFbX4ymGUDFg` READY.
- **Walk step 133, run 2:** 57 PASS, 1 FAIL, the step's own clean-up: its Disconnect press sent nothing (Vercel's request rows show no POST in
  the 30 s after it). The account was deleted all the same, and production's Vault held no secret without a site (read through
  `SUPABASE_DB_POOLER_URL`). The walk now presses once more.
- **Walk step 133, run 3: 0 FAIL, 58 PASS** — (a) to (d) as in run 1, and the Review's two:
  - (c) the check before a Roll back, `put-back-io.ts`' copy of the query, read clean since v2; **control:** found since v1.
  - (e) R-321 on an iPhone 13: "Live v1", its row v2 in D2d's sky with "Re-activate v2" at 44 px; one tap sent one `theme_activate` and no
    upload to T1, and said "v2 is live on ghost6.inflozo.com."
  - Put back: Casper active, the theme deleted, `routes.yaml` byte for byte; the account, its objects and its keys gone; counts equal.

The owner-test address `umngkmr+partial732@gmail.com` is not on production yet (read by the verifier; Deploy reads it again).

### Deploy results (2026-12-07)

**Deployment: `dpl_CRbCbfpM248yFz5rNvoCXJkoHsRt`** (`inflozo-czmveq0t6-umangkagathara.vercel.app`), READY, target production, built from
`c96a24c3`, and what `app.inflozo.com` and `inflozo.com` both answer with. Its app code is the Review's `ee6a429a`: nothing under `apps`,
`packages` or `supabase` changed after it.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, keys read inside the process, none printed.
  `https://app.inflozo.com/sign-in` and `https://inflozo.com/` answered 200.
- **CI on `c96a24c3`, green** (`GITHUB_TOKEN`, read only): run 47845433143 (`check`, `rls`, `deploy`) and the Render matrix 47845433126.
- **Schema:** none. The story has no migration, so nothing was applied.

**The owner's test plant, on his in-session go ("Go (Recommended)", up to 3 tries), run in the main session:**
- **How:** walk step 133 with `STEP133_PLANT=umngkmr+partial732@gmail.com` and `T1_WRITES=1`, as a cut copy (steps 1–5, hand back, then 133,
  then the walk's `finally`), from this checkout at `c96a24c3`. The cut and its launcher were deleted after; never committed. The launcher
  read `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` inside the process, and the step read its own keys by
  name. Before the ask, production's users (GET only) held none on that address, and T1 (`GHOST6_STAFF_ACCESS_TOKEN`) was on `casper`.
- **Run 1 of 3: 0 FAIL, 44 PASS.**
  - **The fixture:** Free, T1 connected through the wizard, "Partial test" (`a42d086e-0d36-4a0b-ba90-6d7b0fd50472`) linked, the Staff Access
    Token stored and the Backup confirmed, so no ship rests on B12b.
  - Two Deploy only ships to T1, then v2's row set as a lost answer leaves it. Read back: History draws D2d on v1 alone; Run checks reads
    "Nothing changed on your site since v2"; T1 holds `inflozo-partial-test` and still serves `casper`.
  - Zero CSP violations. The run's two throwaway accounts were deleted: users 29 → 30 and projects 22 → 23 (one each kept by the plant).
- **The three pictures** (what he cannot force by hand): the window's R-320 words, History's R-319 sentence and the phone's R-321
  Re-activate, taken in the 7.32 journeys on the local harness (3 passed) and sent to him in the session.
- **Owed after the owner's test, on his go:** `casper` active on T1 again and `inflozo-partial-test` deleted (`GHOST6_STAFF_ACCESS_TOKEN`,
  `routes.yaml` checked), the project's zips and the site's snapshot, then `umngkmr+partial732@gmail.com`. The owner deletes the "Partial
  test" integration in Ghost.
- **The owner's test (R-80): passed, 2026-12-07** (§ Owner's test findings).
