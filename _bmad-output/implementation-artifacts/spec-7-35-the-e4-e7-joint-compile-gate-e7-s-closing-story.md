---
title: "Story 7.35 — The E4/E7 joint compile gate, E7's closing story"
type: 'chore'
created: '2026-12-08'
status: 'done'
owner_test: passed
review_loop_iteration: 0
baseline_commit: 2dd44d3f6e7571209bb5d6c6ff44caaf5dc8484e
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/tools/probe/RESET-PROTOCOL.md']
---

## In plain English

This adds nothing new to press: it is the final exam for everything that turns a design into a live Ghost site. One project holding our five
finished designs is shipped to your test site, changed, shipped again, rolled back and taken off, and you will see that the site always matches
the editor. When it passes, Epics 4 and 7 are finished.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Each part of "what you see is what ships" was proved by its own story. No one run has taken the five pilots from the editor to a real
Ghost and back, and Epics 4 and 7 may not close until one has (PRD §8). Two parts have never run end to end: Ship it uploading a routing
with the Staff Access Token, and the three mode inputs on a theme Inflozo compiled.

**Approach:** One new step of the production walk, 134, is the gate. It ships the pilot project to T1 through the live app and checks T1 apart
from the app. Beside it run the checks that already hold a criterion (`pnpm check`, `pnpm fidelity`). The stress theme is put right (DW-296).
The owner then does the same by hand.

**No question is open.** The owner ruled both option 1 on 2026-12-08 ("1, 1"), which is what this spec planned:
- **R-325 (Question 1):** the gate closes on T1 alone; its Ghost(Pro) half is Story 15.7's.
- **R-326 (Question 2):** `page_switch_unused` is allowed, and any other warning fails the gate.

**Frame (R-74): no new surface.** The gate is walked through `S8 Deploy.dc.html` S8a–e, `D2 Deploy History Completed.dc.html` and the pilots' own:
`A1-1 Rail`, `A4-13 Latest Post`, `A17-1 Three Up`, `A22-1 Inline Row`, `A24-1 Centred`.

## Boundaries & Constraints

**Always:**
- **The product does it.** Every ship, Roll back, Restore original and Verify upload is pressed on `app.inflozo.com`. T1 is read apart from it, with
  the staff token.
- **A result stands behind its control** (the matrix names each).
- **T1 is left as found**, read back whatever failed: its theme, its `routes.yaml` byte for byte, and the gate theme's Color scheme at Auto before the
  theme is deleted, because Ghost keeps a deleted theme's settings and would hand them to the next one of that name.
- **T1 is written only on the owner's go in that session**, in the main session, worded for the whole run, and never during a Fidelity run.
- **A defect the gate finds is fixed here**, with a test that fails without the fix.
- Keys are read in-process by name, never printed.

**Ask First:** a change to an emitter or under `packages/library/designs/` (AD-35); calling the gate green with a criterion unmet, a second
checker warning included; anything left on T1.

**Never:** Ghost 5 (R-238, DW-326); the Ghost(Pro) Starter clause (Story 15.7); a migration, a dependency, or a new app surface; a pilot project
that only the gate knows how to build.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Control |
|----------|--------------|---------------------------|---------|
| One source | the five pilots | both emitters draw each from its one `index.html`; the theme compiles to the same bytes twice | `check-snapshots`' own |
| The checkers | the pilots' theme | 0 errors on both gscans; `page_switch_unused` the one warning, and none behind `SCAFFOLD`; an empty quality verdict | `cards.css` taken out blocks |
| Ship | T1 wears Ghost's own theme; token stored | "Live!"; T1's theme downloads with no difference from the deploy's `content_manifest`; each pilot's root on its page, in order | T1's `/` carried none before |
| Routing, by itself | one collection | "Your routing is live on {host}."; T1's `routes.yaml` is `routesYaml`'s bytes; its address lists its own posts alone | that address answered 404 before |
| Routing, by hand | the token removed, the routing changed | B16; the card's own file uploaded as Ghost Admin does; Verify says "Ghost has your routes.yaml. Your routing is live."; the bytes equal | Verify before the upload: "Ghost doesn't have this file yet…" |
| The modes | Color scheme Auto, Light, Dark × device light, dark × `data-mode` none, light, dark | every per-mode token as R-239 rules; A4 #13 draws its dark Background whenever the page is dark | its hook taken off, it draws its light value's ground |
| R-324's notes | linked, few posts in a collection | "{address} lists {n} posts; this section shows up to {m} per page.", and Home's, {n} as T1's Content API counts | with no collection, "This site has {n} posts; …" |
| Roll back | v2 live, its headline changed | v1's files on T1, no difference from v1's manifest; `routes.yaml` untouched | v2's download differed |
| Restore original | any version live | T1's own theme live again | — |
| T1 in use | another theme on, or `inflozo-joint-gate*` there | refused, nothing written | — |
| The stress theme | an archetype on a template whose scope refuses it | `test-vocabulary.mjs` FAILs, naming both | a feed at `post.hbs` |

</frozen-after-approval>

## Code Map

- `tools/probe/run-verify-editor.cjs` -- step 133 (`:20983`) is the newest shape: header comment, in-process keys, start guard, plant, `finally`. Take from:
  113b (`:12112`) a collection made on Routes & Templates; 117 (`:13677`, `:13728`) Add token and Remove token; 121 Roll back; 122 (`:15838`) `liveOf122`, Restore
  original; 124's plant (`:17163`) the token stored through Manage keys; 112 (`:11486`) B16's `data:` file. Run it as a cut (steps 1–5 and 134) from a
  clean worktree.
- `tools/probe/seed-editor-project.mjs` `seed({ email, name })` -- the five-pilot project, as it is. A4 #13's `darkOverrides: { bg: 'contrast' }` and Posts per page are
  patched in by the service key.
- `apps/web/server/routes-upload.ts` `offerRoutes`, `verifyRoutes` · `packages/section-runtime/src/routes.ts` `routesYaml` · `lib/deploy.ts:484` `routesLive` -- read-only.
- `apps/web/lib/live-content.ts:714` `SHORTFALL` -- the notes' words; `editor.tsx:4957` draws them in the grid's panel.
- `tools/keyboard/mode.spec.mjs:45` `ruled` -- R-239's table as one line · `tools/probe/record-mode-resolution.py` `DRIVER_JS` -- the reading, on a probe theme (§69) ·
  `record-theme-assembly.py:1770` -- Color scheme set by `PUT custom_theme_settings/`, and put back.
- `tools/check-snapshots.mjs:710`, `:1219-1245` -- the first two matrix rows, already in `pnpm check`.
- `tools/stress/build.js:73` `TEMPLATES`, `:92` the render with no target · `sections.js:246` `QUERIES`, `TARGET`, `stackFor` · `test-vocabulary.mjs:169-196`.
- `packages/library/src/contexts.ts:106` `matrixKey` -- `custom-stress.hbs` already reads the static-route row (Story 7.16b), so no matrix change is needed.

## Tasks & Acceptance

**Execution:**
- [x] `tools/stress/sections.js`, `build.js`, `test-vocabulary.mjs`, `README.md` -- DW-296: each kind names the templates it may stand on (the header and footer on
  `default.hbs`; a feed on index, tag and author; `content` on post and page; a query nowhere on error); `stackFor` cycles what a template allows up to its count; every
  render names its target; the test holds each template's list to what the runtime accepts, both ways.
- [x] `tools/probe/run-verify-editor.cjs` -- step 134, the gate, each matrix row from Ship to T1 in use; `STEP134_PLANT=<email>` is Deploy's plant for the hand test.
- [x] T1 and production, on the owner's go -- run step 134, `pnpm fidelity` and `pnpm fidelity routes` until all are green. No app code waits for a deploy, so Dev runs it.
- [x] `apps/web/lib/drift.ts`, `lib/retention.ts` and their tests -- the defect the gate found: History's Changed line said "Theme settings" of every version after the first,
  because `package.json` carries the version. Step 134f reads the line.
- [x] `MEASUREMENTS.md` (§97, the gate; §14, a dated line for the restacked stress theme), `epics.md` (this card), `prd.md` §8 (the gate's dated result),
  `epic-7-context.md`, `deferred-work.md` (DW-296, DW-433), `tools/doc-audit.py`'s stress row, `tools/matrix/cases.mjs:30` (its six synthesized stacks are Story 15.2's) --
  then grep for "7.35" and settle every line that promises it.

**Acceptance Criteria:**
- Given T1 at rest, when step 134 runs on production, then every row holds in one run and T1, the account and its rows are as before.
- Given T1 at rest, when `pnpm fidelity` and `pnpm fidelity routes` run, then every pilot's live page matches the canvas at 1%.
- Given the hand test's screens, then the wizard and History match S8a–e and D2, and each design on the site matches its own frame.
- Given the stress theme, when it is built, then both gscans answer 0 errors and 0 warnings, and no template carries a section its scope refuses.
- Given a green gate and the owner's test passed, when the story is Done, then `epic-4` and `epic-7` are `done` in `sprint-status.yaml`, as Story 3.9's Done set `epic-3`.

### Review Findings

*(Five layers, 2026-12-08. Every patch is applied; nothing is left open for the owner.)*

- [x] [Review][Patch] Medium: nothing tested that a real deploy stores the hash History's Changed line reads: handing the files on as bytes brought the defect back with every
  test green (executed). The stored manifest is now asserted, and `pnpm check` compiles the pilots at two versions and expects "No changes since v1" [`deploy-run.test.ts`,
  `check-snapshots.mjs`]
- [x] [Review][Patch] Medium: step 134 could have changed Casper's own Color scheme. Ghost writes the active theme's, and nothing asked which that was; it now refuses unless the
  gate's theme is on [`setScheme134`]
- [x] [Review][Patch] Medium: "T1 in use" was read once, minutes before the first ship; it is read again just before it [134b]
- [x] [Review][Patch] Low: T1 could have been put back under a ship or a Roll back still running: a failed read counted as none running, and a Roll back was waited on for less
  time than it may take [`moving134`, `heard134`]
- [x] [Review][Patch] Low: the gate did not see a theme file a visitor was refused, or an error in the theme's script; step 134d now reads both
- [x] [Review][Patch] Low: S8c was never photographed, so the frames criterion had no evidence for it; the step takes it
- [x] [Review][Patch] Low: the stress check let a header or footer stand inside a page, which DW-296 was closed to stop [`test-vocabulary.mjs`]
- [x] [Review][Patch] Low: the hand test promised things its screens do not show: a second yellow line, what a post begins with, and what to read before Roll back. Its clean-up
  left out the Color scheme
- [x] [Review][Patch] Low: a storage listing that failed read as nothing left; R-326's warning was required where it is only allowed; an unloaded page read as Auto; one assertion
  lost from `drift.test.ts`; SCHEMA.sql's comment without the new field
- [x] [Review][Defer] An older commit can be published over a newer one (DW-435) [`ci.yml`] — deferred, pre-existing
- [x] [Review][Defer] On a dark page the browser's own scroll bar stays light (DW-436) [`tokens.ts`] — deferred, pre-existing
- [x] [Review][Defer] Fidelity's first nightly is not due until 16:23 UTC (DW-433)

## Design Notes

**What the Create run executed** (2026-12-08; nothing written anywhere):
- **DW-296 is small.** In a scratch copy, the stack above built 78 sections over 8 templates: 0 errors and 0 warnings on both gscans, an empty quality verdict, no leak.
- **T1, read only:** Casper on; 33 posts, 5 of them under the primary tag `interviews`, so `/interviews/` lists 5 and Home 28, and Posts per page at 40 makes
  both notes show.
- **Fidelity's first nightly had not started** at 10:27 UTC. Its one run, by hand, is green.

**Why a walk step and no new tool.** Every press it needs has a working step to copy, and a second driver would be a second spelling of the sign-in, the wizard and
the put-back. It is long for that reason, and it need not be clever.

**Fidelity and the gate share T1.** Fidelity refuses, and is red, on any night T1 wears another theme. The nights between the plant and the owner's test stay
green, because the plant uploads nothing; a night he leaves the gate's theme on will not.

**The six synthesized stacks** that `tools/matrix/cases.mjs` promised to this story stay out: Page and Error synthesize to nothing until Epic 10, so their
photographs would be thrown away. Story 15.2's card names them.

## Verification

**Commands** (Node 24):
- `pnpm check` -- expected: exit 0, the pilot rows of `check-snapshots` in it
- `cd tools/stress && node build.js && node gate.js theme` -- expected: no leak, 0 errors and 0 warnings on both majors
- `T1_WRITES=1 … node <the cut of run-verify-editor.cjs>` -- expected: every line PASS, T1 put back
- `pnpm fidelity`, `pnpm fidelity routes` -- expected: every control caught, every design `ok`, T1 read back
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Dev's results (2026-12-08):**
- **The gate, on the owner's go in the session: green.** Step 134 in a cut (steps 1–5 and 134) from a clean worktree at `2dd44d3f`, which production served
  (`dpl_8SVEJiSqD28QCqar1EXCTTEiD1fY`): 0 FAIL, 64 PASS, every row from Ship to T1 in use in one run, in about four minutes. T1 read back as found (Casper on, no
  `inflozo-joint-gate*` theme, `routes.yaml` its 130 bytes); the account, its rows and its files gone, users and projects counted back. MEASUREMENTS §97.
- **One defect, fixed here.** History said "Changed: Read me, Theme settings, Hero — Latest Post" of a v2 that changed no setting. `retention.test.ts` and `drift.test.ts` failed
  before the fix and pass with it. Step 134 gained a check of that line; run again on production, which does not have the fix yet, that check failed and nothing else did
  (64 PASS, T1 put back). **The Review's run, on the Dev deployment, is the first that can pass it.**
- **T1 against the canvas:** `pnpm fidelity` exit 0 (the control caught; A1 #1, A4 #13, A17 #1, A22 #1 and A24 #1 all `ok`; 3.9 minutes) and `pnpm fidelity routes` exit 0 (2.1 minutes;
  T1's `routes.yaml` back byte for byte), Casper read back by both.
- **The frames:** the run's pictures were read beside S8a, S8b, S8d, S8e, D2a, D2c and the pilots' own. They match. A4 #13's picture is its title on a panel, the frame's own
  "no feature image" state, because T1's newest post has no picture. Not photographed: S8c, on screen for a few seconds, and A22 #1, below the fold; the step now takes the
  site's pages whole, so the Review's run has it.
- **Locally:** `pnpm check` exit 0, the two first rows' checks in it (the pilots compiled twice to the same bytes; both gscans' verdicts and the `cards.css` control). `tools/stress`: no leak, an empty
  quality verdict, 0 errors and 0 warnings on both majors.

**The Review's results (2026-12-08):**
- **The gate, on the owner's go in the session: green on the Dev deployment** (`95fdfe30`, `dpl_2Ue27W9nZne293XtbqKg9H9uJxj8`, CI's three jobs green), with every review patch in step 134:
  0 FAIL, 66 PASS in one run, T1 read back as found, the account and its files gone. History says "Changed: Read me, Hero — Latest Post" of v2, so the defect's fix is proved live.
- **Two runs before it.** One stopped on a page that did not load, before step 134 and before any write to T1. One failed on the review's own new check alone: it counted what the
  theme's script says of a module not written yet (`nav-drawer`, Story 9.1; `member-form`, Story 10.75), which Story 7.5 ships at rest on purpose.
- **T1 against the canvas:** `pnpm fidelity` exit 0 (the control caught; the five pilots `ok`) and `pnpm fidelity routes` exit 0 (both controls caught; T1's `routes.yaml` back byte for byte), Casper read
  back by both.
- **The frames:** S8c and A22 #1, the two Dev had no picture of, read beside theirs. Both match.
- **Locally:** `pnpm check` exit 0. Its run before that lost `deploy-input.test.ts` as it loaded, with no message; the file has passed in every run since, alone and in the suite.
- **Read apart, read only:** the owner's 28, 5 and 33 as T1 counts them; no migration owed (R-99): `deploys.content_manifest` is `jsonb`; controls, a wrong Content key 401 and the
  deleted gate theme's download refused.

**Read at Done (DW-433, 2026-12-09):** run 48209028618, event `schedule`, started 01:56 UTC (more than nine hours late), success on `c849b83f`: the control caught, A1 #1, A4 #13, A17 #1, A22 #1 and
A24 #1 all `ok`, "T1 wears casper, read back". T1 read apart after it (`GHOST6_STAFF_ACCESS_TOKEN`): `casper` on, `routes.yaml` Ghost's default. What stood here until then:
 `fidelity.yml`'s first nightly, event `schedule`: green and Casper read back, or its cause. Due 16:23 UTC on 2026-12-08, often hours late, so it was not
due at the Review's push either. The owner gave it to the Review ("1", in Dev's session); whichever phase comes first after the run reads it, and Done waits for it. The Deploy
(12:57 UTC) came before it too, so **Done reads it**.

**Deploy's results (2026-12-08):**

**Deployment: `dpl_7pbxwcxEMnZhEKG72rxEYABEb3JR`**, READY, target production, built from `7529b4d7` (the Review's commit), and what `app.inflozo.com` and `inflozo.com` both serve.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, keys read inside the process, none printed. `https://app.inflozo.com/sign-in` and `https://inflozo.com/` answered 200.
- **CI on `7529b4d7`, green** (`GITHUB_TOKEN`, read only): run 48058036300 (`check`, `rls`, `deploy`) and the Render matrix 48058037171.
- **Schema:** none. The story has no migration.

**The owner's test plant, on his in-session go ("1. Go (Recommended)", up to 3 tries), run in the main session:**
- **How:** step 134 with `STEP134_PLANT=umngkmr+joint735@gmail.com` and `T1_WRITES=1`, as a cut copy (steps 1–5 and 134), from this checkout at `7529b4d7`; the cut and its launcher deleted
  after. Keys read inside the process by name: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and the step's own `GHOST6_*`. Before the ask, read only:
  production held no account on that address, and T1 was on Casper with its 130-byte default `routes.yaml`.
- **Run 1 of 3: 0 FAIL, 47 PASS.** Free, T1 connected through the wizard, "Joint gate" (`8445e0ac-5125-4a2f-ad40-5e59ec2798fc`) linked, the Staff Access Token stored and the Backup confirmed. Read back
  on the canvas: step 2's and step 3's sentences, word for word, each count T1's own. Nothing was uploaded to T1. The run's two throwaway accounts were deleted (one account and one
  project kept by the plant).
- **Owed after the owner's test, on his go:** T1's `routes.yaml` back to Ghost's default, `inflozo-joint-gate`'s Color scheme at Auto, Casper on and the theme deleted
  (`GHOST6_STAFF_ACCESS_TOKEN`); then the project's zips, the site's snapshot and `umngkmr+joint735@gmail.com`. Before the next nightly: it compares Home's posts, which the gate's routing changes.

**Real infrastructure (R-82):** production `app.inflozo.com`, Supabase (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`), T1 `ghost6.inflozo.com` 6.58.0 (`GHOST6_URL`,
`GHOST6_ADMIN_API_KEY`, `GHOST6_CONTENT_API_KEY`, `GHOST6_STAFF_ACCESS_TOKEN`), GitHub Actions (`GITHUB_TOKEN`, read only). The Review runs step 134 again itself.

## Owner's manual test

**Before you start:** Deploy planted a new test account on your go (2026-12-08, about 6:25 PM your time): `umngkmr+joint735@gmail.com`, connected to your test site
`ghost6.inflozo.com`, with one project, **"Joint gate"** (`8445e0ac-5125-4a2f-ad40-5e59ec2798fc`). Its emails arrive in your own inbox. The story is live on `app.inflozo.com`
(`dpl_7pbxwcxEMnZhEKG72rxEYABEb3JR`). Nothing is uploaded yet, so the site shows Casper. Use a laptop at full width. You also need your own login to Ghost Admin there.

**When to do it:** in one sitting, all ten steps, and not between 9:30 PM and midnight your time. A nightly check of ours uses the same test site from 9:53 PM, sometimes hours late.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in, then open the link that arrives. **Type:** `umngkmr+joint735@gmail.com`. **See:**
   Projects, with "Joint gate".
2. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** the editor, Home. **Do:** click the grid of posts and look at the panel beside the canvas.
   **See:** "Home lists 28 posts; this section shows up to 40 per page."
3. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** the same editor. **Do:** open the Template menu (top centre), choose **Interviews**, and click its grid. **See:** "/interviews/ lists 5 posts; this section shows
   up to 40 per page."
4. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** the same editor. **Do:** press **Ship it**, then **Run checks**, then **Ship it**, and wait. **See:** two yellow lines among the checks, "0 errors · 1 warning"
   and "Not viewed as every visitor" (both expected), then confetti, "Live! Your site just got gorgeous." and "Your routing is live on ghost6.inflozo.com."
5. **URL:** `https://ghost6.inflozo.com`, then `https://ghost6.inflozo.com/interviews/`. **Screen:** your test site. **See:** Home looks as it did in the editor. The second
   page lists five posts. Open any post: under the header, its title is centred.
6. **URL:** `https://ghost6.inflozo.com/ghost/#/settings/design/edit`. **Screen:** Ghost's design settings, the **Theme** tab. **Do:** set **Color scheme** to **Dark**, save, and
   reload the site. **See:** a dark page where the big headline's section stands out on a pale background. Set **Light** and save: everything is light. Set it back to **Auto** and save.
7. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** the editor, Home. **Do:** click the big headline, change it, press ⌘S, then press **Ship update** (the same button, renamed), **Run checks** and **Ship it**. **Type:**
   `Second version`. **See:** "Live!" again, and the new headline on `https://ghost6.inflozo.com`.
8. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** the same editor. **Do:** press the clock (**History**). **See:** v2 says "Changed: Hero — Latest Post".
9. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** History, still open. **Do:** press **Roll back** on v1. A window opens and compares your site for a few seconds; then press its **Roll back**. **See:** v1 has the green
   **Live**, and the site shows the first headline again. `https://ghost6.inflozo.com/interviews/` still lists five posts.
10. **URL:** `https://app.inflozo.com/projects/8445e0ac-5125-4a2f-ad40-5e59ec2798fc`. **Screen:** History. **Do:** press **Restore original**. **See:** `https://ghost6.inflozo.com` is Casper again.

**When you are done,** say so. On your go, Claude checks that the test theme's Color scheme is back at Auto, puts the site's routing back, deletes the theme and deletes the test
account.

## Owner's test findings

**Owner's test (owner, 2026-12-08): passed.** The owner replied *"passed"* on the deployed site (`dpl_7pbxwcxEMnZhEKG72rxEYABEb3JR`, `https://app.inflozo.com`). No findings.
Done waited for Fidelity's first nightly run (DW-433), read on 2026-12-09: green (§ Verification). Epics 4 and 7 are done with it.

**What production and the test site showed before the record** (GET only; `SUPABASE_SECRET_KEY` and `GHOST6_STAFF_ACCESS_TOKEN`, read in process; times UTC, 2026-12-08):
- **Step 1:** the sign-in at 13:05:29.
- **Step 4:** v1 shipped, 13:06:20 to 13:07:20: no errors, `page_switch_unused` the one warning (R-326). T1's `routes.yaml` became the routing's file (344 bytes, its sha the one stored).
- **Step 7:** Home saved with "Second version" at 13:09:16, and v2 live at 13:09:37 with the same one warning.
- **Step 9:** v1 live again at 13:10:05. T1's copy of the theme differed from v1's manifest in nothing, and from v2's in the headline's two files and `package.json`.
- **Step 10:** T1 on `casper`. **Step 6:** the theme's Color scheme read Auto, as he was asked to leave it.
- Steps 2, 3, 5 and 8 and the words on screen are recorded on the owner's word.

**Cleaned up on the owner's go** (2026-12-08, *"Clean up everything"*), a scratchpad script, keys read in process:
- **T1:** the theme switched on to read its Color scheme (Auto, so nothing set), `casper` on again (200), `routes.yaml` put back (200) and `inflozo-joint-gate` deleted (204). Read back:
  the plant's starting list with `casper*`, `routes.yaml` Ghost's own 130 bytes, `/` 200 and `/interviews/` 404.
- **Production:** the project's two zips and the site's snapshot removed (200 each, 0 left), then `umngkmr+joint735@gmail.com` deleted through the Auth Admin API (200). 0 projects, sites,
  deploys, jobs, templates, notifications or entitlements of it are left. Users 30 to 29, projects 23 to 22.

## Questions for the owner

### Question 1 — Does the exam pass on your test site alone, or do we rent a Ghost(Pro) site first?

The plan has this exam run on three Ghost sites. One is your test site. One was the Ghost 5 site, which you already moved to the end of the project (R-238). The third is
a site rented from Ghost's own hosting, Ghost(Pro). We never rented it; the plan's price is $29 a month, billed yearly.

**Example:** everything passes on `ghost6.inflozo.com`. A customer on Ghost(Pro) runs the same Ghost on Ghost's own machines, which may have limits ours does not, such as a smaller
theme. We meet those limits now, or before launch.

1. **Your test site alone. (RECOMMENDED)** The Ghost(Pro) part joins the Ghost(Pro) check already planned before launch (Story 15.7). Nothing to buy now.
2. Rent one now. You set it up and give me its keys, and Epics 4 and 7 stay open until the exam has passed there too.

**Ruled: option 1 (owner, 2026-12-08).** R-325.

### Question 2 — Does the one yellow warning you always see count as a pass?

The plan says Ghost's theme checker must find no errors and no warnings. Our five designs get no errors and one warning, the same one in every test you have done.

**Example:** step 4 will say "0 errors, 1 warning". The warning is "The switch that hides a page's title and feature image does nothing on this site." It goes away once post
headers can be placed on pages, which is Story 10.79, and that story cannot start until this exam has passed.

1. **Yes, that one warning is allowed. (RECOMMENDED)** Any other warning fails the exam, and Story 10.79 removes this one.
2. No. I build that piece of Story 10.79 now, so the exam shows 0 and 0. This story grows, and Epic 10 goes over the same design again.

**Ruled: option 1 (owner, 2026-12-08).** R-326.
