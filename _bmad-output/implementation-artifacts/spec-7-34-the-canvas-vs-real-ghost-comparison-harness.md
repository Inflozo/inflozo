---
title: 'Story 7.34 — The canvas-vs-real-Ghost comparison harness'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '305bd1d41c46e7550c1451b119c07cae07b67d51'
owner_test: none
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/docs/render-matrix.md']
---

## In plain English

A machine now puts each design on your real test site, photographs the page, and lays the photograph over what the editor shows for
that same page. A design that looks different on a live site from how it looked in the editor is caught here, and from Epic 9 on no
category can be signed off until its designs match. The only thing that changes on a screen is one sentence in the editor, about a
collection that lists few posts.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** "The canvas is the page" is the product's central claim, and no check compares the two. The render matrix photographs the
canvas alone, and the T1 recorders read HTML. Every category gate from Epic 9 asks for that comparison (PRD §4, NFR-6(c3)), so Story 9.1
cannot open without it.

**Approach:** One tool, `pnpm fidelity`. For each design it compiles a theme, uploads it to T1, photographs the live page and the canvas
drawn from T1's own content, and compares the two in the render matrix's image at its 1%. It prints one sheet and puts T1 back. A workflow of
its own runs a rotating batch every night. DW-333, DW-347, DW-365 and DW-368 close with it.

**No question is open.** The owner ruled all three option 1 on 2026-12-08 ("1, 1, 1"), which is what this spec planned:
- **R-322 (Question 1):** GitHub runs it on T1 every night. Dev gives the owner the steps for the two keys, once, and waits for them.
- **R-323 (Question 2):** he approves a difference in the chat, with the two pictures side by side.
- **R-324 (Question 3):** the sentence for a route's short list of posts names the page.

**Frame (R-74): none for the harness, which draws no surface.** DW-365 changes the words of the panel's existing note and nothing about how it
looks; the owner reads it in Story 7.35's hand test, so this story has none.

## Boundaries & Constraints

**Always:**
- **Each side is the product's own code.** The canvas comes from the functions the editor's `paint()` calls; the theme from
  `compileProject`, zipped by `zipTheme`. No second spelling of either, nor of the matrix's two numbers, its image or its viewports.
- **T1 is left as it was found.** A run starts only while T1 wears Ghost's own theme, Casper or Source. It puts that theme back and reads
  it back whatever failed. If another theme turns up mid-run, someone is using T1: stop, and leave theirs on.
- **A result stands behind its control.** Each run first plants a change on a live page, and the comparison must fail it. Every live
  page must prove it is this run's theme.
- **The exclusions are one closed list**, found by Ghost's own anchors and hidden on both sides: `#announcement-bar-root`,
  `#ghost-portal-root`, `#sodo-search-root`, Ghost's comments, the post and page body, and the canvas's `[data-ghost-surface]`. The credit is
  compiled off. T1 holding code injection, or a font chosen in Ghost Admin, refuses the run.
- **Nothing is listed that can be derived:** the designs, the risky ones and every total.
- **Keys are read in-process, and never printed.** GitHub holds T1's Admin and Content API keys, never the staff token.
- **R-116:** `ci.yml`'s `deploy` keeps `needs: [check, rls]`.

**Ask First:** a change to either emitter beyond DW-333's; an exclusion beyond the list; anything left on T1 beyond the `inflozo-fidelity`
theme (inactive) and two probe members; an edit under `packages/library/designs/` (AD-35).

**Never:** Ghost 5 (R-238: its half joins DW-326); a committed photograph or a new dependency; a network call in `pnpm check`; a commit made
by CI.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Everything, or some | `pnpm fidelity`, `pnpm fidelity a17 a4/13` | the control, then a line per design under its category, totals; exit 0 | an unknown name: exit 1, naming it, T1 untouched |
| Tonight's batch | `pnpm fidelity --tonight` | the date's designs; over any 30 nights every design at least twice | past its time budget: FAIL, naming what was left |
| A design differs | over 1%, or another size | `FAIL a17/1`, with page, width, mode and ratio; canvas, Ghost and difference pictures kept; the rest still compared | exit 1 |
| An approved difference | in `approved.json`, the design's files unchanged | `ok`, with the reason | the design changes: FAIL again |
| T1 is in use | its theme is not Ghost's own | "T1 is wearing {theme}, so nothing was compared"; nothing written | exit 1 |
| Someone ships mid-run | another theme is active | the run stops and leaves it | exit 1 |
| The run dies | killed, or timed out | a second step puts T1's theme back | exit 1 |
| The control is missed | the planted change passes | the run is void | exit 1 |
| A live page is not ours | its sections are not the canvas's, in order | that design FAILs; no photograph is compared | exit 1 |
| No page for a design | none of its targets has one on T1 | `FAIL`, naming the targets | exit 1 |
| A module with no file (DW-347) | A1 #1 | compared at rest on both sides; the line says `nav-drawer has no file yet` | — |
| A route's list is short (DW-365) | linked site, `/tutorials/` lists 2, page size 3 | R-324's sentence; with no collection, today's | — |

</frozen-after-approval>

## Code Map

- `tools/check-library-themes.mjs` -- the project to share: `filled:74`, `rowsFor:99`, `projectOf:131`. It runs on import, so they move out.
- `tools/pilot-theme.mjs` -- `library()`, `compileProject()` (the one compile input; `credit: false`), `pageStacks()`. `js.atRest` in its answer names modules with no file.
- `apps/web/server/deploy/zip.ts` `zipTheme` · `server/ghost-admin/admin-rule.ts` `adminRequest` · `lib/deploy.ts` `uploadAnswer`, `activateAnswer`.
- `tools/probe/record-deploy.mjs` -- T1 from Node: keys in-process, upload, activate, restore, and `homeLeg`'s routes restore. The pattern to copy.
- `apps/web/lib/live-client.ts` `liveStore` (the reads) · `lib/canvas.ts` `sitePage`, `renderSection`, `rowsFor` · `lib/page-two.ts` `stackOf`, `pageFileOf` · `lib/preflight.ts` `queriesFor` · `editor.tsx:3745` `paint()` -- the order to follow. Read-only.
- `packages/section-runtime/src/routes.ts` `listsOf`, `routeList`, `homeList`, `routesYaml` · `editor.tsx:968` `routeLists`.
- `tools/matrix/` -- `Dockerfile`, `serve.mjs` (canvas document, fonts), `run-matrix-gate.sh` (image, drift refusal), `playwright.config.mjs` (the two numbers), `cases.mjs` (`MODES`, `VIEWPORTS`).
- `packages/section-runtime/src/core.ts:2061` `expandRepeats` -- DW-333, the canvas's half; the theme's is `:2040`.
- `editor.tsx:4961` `shortfall` · `lib/live-content.ts` `SHORTFALL.feed`, `feedShortfall` · `live-content.test.ts:748` -- DW-365.
- `tools/keyboard/journey.spec.mjs:5267` `answeringSite` and `x-inflozo-harness-routes: on` -- DW-368's editor half, both already there.
- `.github/workflows/matrix.yml` -- the workflow's shape.

## Tasks & Acceptance

**Execution:**
- [x] DW-429 *(done by hotfix `933bc5be`, 2026-12-08)* -- if no push has cleared GitHub's alerts on `next`, `sharp` and `zod`, do that first, as a push of its own. At Create another session had it in this working tree, uncommitted.
- [x] `tools/synthetic-project.mjs` (new), `tools/check-library-themes.mjs` -- move the shared project there; `pnpm themes` prints the same sheet.
- [x] `tools/fidelity/cases.mjs` (new) -- pure: a design's pages and cases, what is risky, tonight's batch, an approval's standing.
- [x] `tools/fidelity/t1.mjs` (new) -- T1's door: at rest or not, the premises, upload, the mid-run check, restore, the probe members, the routes.
- [x] `tools/fidelity/fidelity.test.mjs` (new), `package.json` (`test`) -- offline: the batch over 30 nights, approvals, and every guard and restore row against a fake Ghost.
- [x] `tools/fidelity/fidelity.spec.mjs`, `playwright.config.mjs`, `run-fidelity.sh`, `approved.json` (new), `package.json` (`"fidelity"`) -- the two photographs, the comparison, the control, the sheet (also `$GITHUB_STEP_SUMMARY`), `--approve`.
- [x] `packages/library/fixtures/inline/` (new), `packages/section-runtime/src/core.ts` and its test -- DW-333: a fixture whose repeat is inline; measure it, then make the two agree.
- [x] `apps/web/lib/live-content.ts`, `editor.tsx`, `live-content.test.ts` -- DW-365: R-324's sentences, below.
- [x] `tools/keyboard/journey.spec.mjs` -- DW-368: on a linked site with a collection, Home's read carries `homeList`'s filter, the collection's its own filter and `limit`, and the panel says the sentence.
- [x] `.github/workflows/fidelity.yml` (new) -- nightly `--tonight` at `23 16 * * *`, `workflow_dispatch` with `designs`; `contents: read`, concurrency group `ghost-t1` that never cancels, a timeout, an always-run restore, the pictures kept on failure.
- [x] `docs/render-matrix.md` (a section), `docs/section-authoring.md` (§ what the theme carries; whitespace between rows), `CLAUDE.md`, `tools/probe/RESET-PROTOCOL.md`, `tools/doc-audit.py` (rows), `prd.md` NFR-6(c3) and Appendix F's CI row, the spine's AD-33 (this story, no longer E15) and tree, `MEASUREMENTS.md` (the run), the cards of 7.34, 15.3, 10.83, 10.107 and 10.110 (each adds its row to the harness's pages), `epic-7-context.md`, `deferred-work.md` -- then grep for "7.34" and settle every line that promises it.

**Acceptance Criteria:**
- Given T1 at rest, when `pnpm fidelity` runs, then every design on disk is compared on every page its targets have there, animations frozen, in the matrix's image, and T1 wears the theme it wore before, read back.
- Given A17 #1, then Home's `/page/2/` and page 2 of an archive whose posts run past one page are each compared with the canvas's page 2.
- Given `pnpm fidelity routes`, then a collection's listed template and Home under it match the canvas drawn by `sitePage` handed the routes' lists, and T1's `routes.yaml` is back byte for byte. The control: handed no lists, they differ.
- Given the inline fixture, when it is compared before DW-333's change and after, then it fails, and then passes, with the gap measured.
- Given `lists: routeLists` taken out of `editor.tsx`'s call, then the journey fails.
- Given a design that gates by member, then it is also compared as a Free and a Paid member signed in on T1.
- Given an owner's yes to a difference, when `pnpm fidelity --approve` records it, then the next run passes it with its reason.
- Given the workflow on `main`, when it is started by hand, then it is green on GitHub, and `deploy` neither waits for it nor reads it.
- Given the PRD's Appendix F, then the CI row carries this lane's measured minutes and what they cost.

### Review Findings

*(Five layers, 2026-12-08. Every patch is applied; nothing is left open for the owner.)*

- [x] [Review][Patch] High: `pnpm fidelity routes` could lose T1's own `routes.yaml` and say it was back. Asked twice, after a failure, it saved
  its own file as T1's; what is saved is now never overwritten [`t1.mjs` `routes`]
- [x] [Review][Patch] Medium: a failure to put the routes back left the test theme on too; the theme now goes back whatever failed [`restore`]
- [x] [Review][Patch] Medium: the second step deleted the only copy of T1's `routes.yaml` after a bad read-back, and a new run wrote over
  what an earlier one had left saved; it is kept, and no run starts while it is there [`restore`, `begin`]
- [x] [Review][Patch] Medium: after a GitHub machine lost mid-run, every night would refuse and point at a command that did nothing; it now
  fails and says where to activate Casper [`resting`]
- [x] [Review][Patch] Medium: "every design twice in thirty nights" was false while the library grows, which is all of Epics 9 and 10: each new
  design moved every other's night. A design's night is now its own, and a run GitHub starts after midnight is still that night's [`tonight`]
- [x] [Review][Patch] Medium: a design drawn on neither side passed as a match; it now fails. The sheet also says what the exclusions hide
  inside a design, and a sign-up closed on T1, which hides every form, refuses the run [`fidelity.spec.mjs`, `begin`]
- [x] [Review][Patch] Medium: the cards of 10.83 and 10.110 promised a failure that cannot happen (A25 and A33 would pass with their body
  uncompared), and A30 and A31, which have no page, were told nothing; `epics.md` now says both
- [x] [Review][Patch] Medium: one page that never loads would have taken the whole night; Playwright's waits are now bounded [`playwright.config.mjs`]
- [x] [Review][Patch] Medium: a recorder started during a run would have put `inflozo-fidelity` back as T1's own theme; it now refuses
  [`record-shim.py` `start_guard`, `record-deploy.mjs`, `record-rollback.mjs`]
- [x] [Review][Patch] Medium: an edit to the moved project no longer started Library themes [`themes.yml`]
- [x] [Review][Patch] Low: T1's two keys were given to every step of the job, the install included; now to the two that need them [`fidelity.yml`]
- [x] [Review][Patch] Low: a failed request's message carried the probe member's cookie to a public log (executed) [`why`]
- [x] [Review][Patch] Low: the control could be "caught" by a difference already there, and the own section had none [`fidelity.spec.mjs`]
- [x] [Review][Patch] Low: a theme switched on during the first upload was replaced; an activation T1 did not answer read as someone else's [`upload`]
- [x] [Review][Patch] Low: edge rails, which PRD §4 names, were not risky; the weighting, the routes' saving order and the note's count
  (R-324) had no test that failed without them [`cases.mjs`, `fidelity.test.mjs`, `editor.test.ts`]
- [x] [Review][Patch] Low: a forgotten reason approved one case fewer in silence; code injection on one post or tag; a wrong sentence for
  `--tonight`; the 45-minute budget undocumented; `--restore` asking for things it does not need; a dead line
- [x] [Review][Patch] Low: the category gate names `pnpm fidelity <category>` (`build-sequence.md`); stale lines in the spine, `epics.md`,
  `epic-7-context.md`, `docs/section-authoring.md`, `docs/render-matrix.md` and `RESET-PROTOCOL.md`
- [x] [Review][Defer] Fidelity's first nightly cannot be read yet, due 16:23 UTC (DW-433) — the Deploy reads it
- [x] [Review][Defer] An approval covers any later difference of its case (DW-434) — deferred: as ruled and planned, and none is recorded

## Design Notes

**What the Create run executed** (2026-12-08; T1 read only, nothing written):
- **The canvas half works in the matrix's image.** A scratch script drew the pilots' Home, Home page 2, Tag page 2 and a post from T1's Content
  API through the functions above, then ran the theme's own `main.js` on the canvas: 8 reads, about 1.2 s a photograph.
- **Playwright compares two photographs with no baseline:** the canvas's written to `testInfo.snapshotPath()` in a temporary folder, then
  `expect(ghost).toMatchSnapshot()`. Identical passes; another mode and another size fail, with the ratio and a difference picture.
- **T1 is available:** Casper active, no code injection, no Ghost Admin font, the Portal button off, the announcement bar on. Its three roots
  stand where MEASUREMENTS §55 says, and hiding the bar's leaves no gap.
- **The Admin key alone is enough for the nightly.** Its `GET settings/` names `active_theme` (executed); uploading and activating are §86.
  It cannot delete a theme (`admin/middleware.js`, 6.58.0), which is why the theme is `inflozo-fidelity`, outside the recorders'
  `inflozo-probe-` guard, and stays installed. `GET members/{id}/signin_urls/` is read in source only: execute it first.
- **The Library themes nightly (DW-431)** had not started by 03:24 UTC, due 21:00; nor had the render matrix's, whose last four began between
  02:32 and 10:43 UTC. Dev reads it again.

**Pages.** A design's first page is compared at 1440, 834 and 390 in light and dark; its other pages, and each member's, at 1440 light. Dark is the
device's preference on T1 and `data-mode` on the canvas.

| Target | Page on T1 |
|---|---|
| `default.hbs`, `home.hbs` | `/` |
| `index.hbs` | `/page/2/` |
| `tag.hbs`, `author.hbs` | the busiest archive, and its page 2 for a feed |
| `post.hbs`, `page.hbs` | the newest public post; a published page |
| `error.hbs` | an address that does not exist |
| `custom-{name}.hbs` | under `pnpm fidelity routes` only (the staff token, so never on GitHub) |

`posts_per_page` is set low enough that every page 2 exists. The table grows with the category that first needs a row: a design with no page fails. The
first are A25 (Story 10.83, the body), A32 (10.107, the paywall) and A33 (10.110, the cards, through T1's style-guide page, NFR-6(c3)).
Pictures are a real WebP made in the browser, the same bytes on both sides.

**One theme name, one upload a design.** An upload under the active theme's name is live at once (§86), so only the first is activated. Ask for the
active theme before each upload. The theme to put back is saved to a file before the first write, so the second restore step knows it.

**Tonight's batch is a function of the date.** *(Restated by the Review.)* A design's night is one in fourteen, by a hash of its own id; a risky one's, one in
seven; a night with fewer than 10 takes the next ones' too. No state is stored, and a design's night never depends on the others', so the promise
holds while the library grows. Risky is read off a design's own files: `position: sticky` or `fixed`, `data-members=`, an edge rail, or the
announcement bar and card categories. Story 15.3 proves the coverage.

**Approval (R-323).** Claude shows the owner both pictures and the difference, and runs `--approve` on his yes. `approved.json` maps a case to `{ why, date, design }`, `design` the sha256 of its folder, so an edited design asks again.

**DW-333, planned and then measured:** the canvas writes the line break Ghost renders, around each row (`expandRepeats`). The theme's other way, `~`,
would rewrite every snapshot and make the code the customer edits harder to read.

**DW-365 (R-324).** Where a route decides the list (`routeLists` answers for the file), `{page}` is its address, or `Home`: `{page} lists {n} posts;
this section shows up to {m} per page.`, singular at 1; at none, `{page} lists no posts yet, so this section shows its empty state.` Everywhere else
today's sentences stand.

**DW-347:** the canvas half runs the theme's own `main.js`, so a module with no file rests on both sides, and the sheet says so from `js.atRest`.
Preview keeps its no-op until Story 9.1 writes `nav-drawer`.

**Cost.** The repository is public, where GitHub's standard runners are free; a private one pays $0.006 a Linux minute past $12 a month (GitHub's
billing page, read 2026-12-08). GitHub may delay or drop a scheduled run, and stops them after 60 days with no activity.

## Verification

**Commands** (Node 24):
- `node tools/fidelity/fidelity.test.mjs` -- expected: every row held; each guard taken out in turn fails its own row
- `pnpm fidelity`, `pnpm fidelity routes` -- expected: the control caught, every design `ok`, T1 restored and read back, exit 0
- `pnpm fidelity a99` -- expected: exit 1, naming it, no request to T1
- `pnpm themes` before and after the move -- expected: the same sheet
- `pnpm check`, `pnpm keyboard`, `pnpm matrix` -- expected: green, with no baseline changed; `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Real infrastructure (R-82):**
- **T1** `ghost6.inflozo.com` (6.58.0), by `GHOST6_URL`, `GHOST6_ADMIN_API_KEY`, `GHOST6_CONTENT_API_KEY` and, for `routes`,
  `GHOST6_STAFF_ACCESS_TOKEN`: the owner's go in that session, in the main session (RESET-PROTOCOL.md). Ghost 5's half joins DW-326.
- **GitHub Actions** (`GITHUB_TOKEN`, read only): a run by hand on the Dev head, then the first nightly, and DW-431's.

### Dev results (2026-12-08)

**Real services.** T1 and GitHub Actions. Supabase, Vercel, Resend and Dodo were not called: the lane reads none of them.

**T1** (`ghost6.inflozo.com`, 6.58.0; the owner's go in the session, every write from the main session; `GHOST6_URL`,
`GHOST6_ADMIN_API_KEY`, `GHOST6_CONTENT_API_KEY`, and `GHOST6_STAFF_ACCESS_TOKEN` for `routes`; MEASUREMENTS §96):
- `pnpm fidelity`: the control caught, every design on disk `ok` on every page its targets have there, exit 0 in 3.4 minutes. Casper read back.
- `pnpm fidelity routes`: a collection's template and Home under it `ok`; the canvas handed no routes caught; `routes.yaml` back byte for byte.
- `pnpm fidelity inline/1` without DW-333's change: FAIL at every width, 7 to 10%, the rows 9 px apart on Ghost and 0 on the canvas. With it: `ok`.
- The Admin key made both probe members and signed each in; Ghost's `members/api/member/` named them.

**GitHub Actions** (read with `GITHUB_TOKEN`):
- **Fidelity, started by hand by the owner**, run 48023405619 on the Dev head `91f6dfda`: success. The control caught, every design `ok`, Casper
  read back: 2.2 minutes of comparison in a 3.4-minute job, with the owner's two secrets and no staff token.
- **CI**, run 48017781691 on the same head: `check` (the whole keyboard gate in it), `rls` and `deploy` all success. `deploy` had finished before
  Fidelity began, and its `needs` is still `[check, rls]`. **Render matrix** 48017781505 and **Library themes** 48017781406: success.
- Library themes' first nightly, run 48006297438, is green (DW-431). **Fidelity's own first nightly has not come yet**; the Review reads it.

**Two changes the real runs brought:**
- **A page's 1% hid a header.** A1 #1's links turned red on the canvas alone passed the whole page's 1%, so the design's own section is
  now photographed and held to it too. The same fault then fails at 834 and 390, and at 1440 is under R-117's limit.
- **The first run failed A24 #1 by one blank row of pixels.** Stripe's script, which Ghost loads on T1, leaves a transparent one-pixel frame under the
  page. A photograph's height now counts only what is visible. Nothing is hidden for it, so the exclusion list is unchanged.

**The matrix, row by row (step-03's audit).** Faults were planted in the tool and taken out again.

| Row | What ran |
|---|---|
| Everything, or some | on T1: `pnpm fidelity`; `a1 a17`; `a99`, exit 1, named, T1 not asked |
| Tonight's batch | `fidelity.test.mjs`, any thirty nights over five library sizes; on T1, a budget of 0 minutes: FAIL, naming what was left |
| A design differs | on T1: `inline/1` before DW-333, by ratio; A24 #1's first run, by size; the rest still compared |
| An approved difference | on T1: A1 #1's red links approved by `--approve`, `ok` with the reason (then taken out); an edited design asks again, `fidelity.test.mjs` |
| T1 is in use · someone ships mid-run | `fidelity.test.mjs`, against a fake Ghost |
| The run dies | on T1: the container killed with the theme on; the second step put Casper back |
| The control is missed | on T1: the planted change not planted; the run void, exit 1 |
| A live page is not ours | on T1: the canvas without the design's section; FAIL, nothing compared |
| No page for a design | on T1: `post.hbs`'s row taken out; FAIL, naming it |
| A module with no file | on T1: A1 #1 `ok`, "nav-drawer has no file yet" |
| A route's list is short | `live-content.test.ts`, and the DW-368 journey |

**Local gates on the final tree (Node 24.18.1):**
- `node tools/fidelity/fidelity.test.mjs`: every row held. `pnpm check`: exit 0. `pnpm themes`: the same sheet before and after the move. `pnpm matrix`:
  green, no baseline changed. `python3 tools/doc-audit.py --check`, twice: PASS.
- The DW-368 journey passes, and with `lists: routeLists` taken out of `editor.tsx`'s call it fails ("Home's read: the posts no collection owns").
- **`pnpm keyboard` was not wholly green here.** Two whole runs failed on one journey and then on three others, each at the same wait: the canvas
  not painted five seconds after its page loaded, on a machine in use. Each passes every time alone (36 of 36 for the last three and
  DW-368's). CI's whole run of it on the Dev head is green (above).

**For the Review:** an approval covers its case whatever the size of a later difference, until the design's own files change, as planned (Design Notes).

### Review results (2026-12-08)

**Schema (R-99):** no migration in the diff, and no database was called.

**T1** (`ghost6.inflozo.com`, 6.58.0; the owner's go in the session, every write from the main session; the four `GHOST6_*` keys by name):
- **On the reviewed tree:** `pnpm fidelity`, every design `ok` behind the control. `pnpm fidelity routes`, every design `ok`, both controls caught.
  `pnpm fidelity controls/1 inline/1`, both `ok`: the first is the only design with a picture, which no run had compared. `a99`: exit 1, named.
- **The High, planted:** the collection's wait failed for the first design, so the second asked for the routes again. T1's `routes.yaml` came back:
  130 bytes, sha256 `b2d675260a6071be…`, before and after, read apart from the lane.
- **Other faults, planted and taken out:** a design hidden on both sides, FAIL ("drawn on none of its pages"; it passed before); a change planted
  outside the header alone, "THE CONTROL WAS MISSED".
- **A run killed with the theme on:** with its saved file taken away, as on a lost machine, `--restore` exits 1 naming Ghost Admin's page and a run
  refuses; with the file there, the next run refuses and puts Casper back. T1 ends on `casper`, read apart from the lane.
- **R-324's sentence over T1's own posts** (read only, by the editor's functions; 33 posts): "/tutorials/ lists 5 posts; …", "Home lists 28 posts; …",
  and with no routes "This site has 33 posts; …". The owner reads it on a screen in Story 7.35.
- **Left there:** Casper, `inflozo-fidelity` inactive, the two members (free and comped, no newsletter). **Negative controls:** a wrong signature
  401; no credential 403; the Admin key on `GET themes/` 403.

**GitHub Actions** (read only): the five runs the Dev names exist with the heads and results it gives; no key's value is in their logs. CI
48024515076 on `08670bc2` is green. Fidelity has had no `schedule` run yet: DW-433. **Vercel:** `dpl_448fVvT9soNc6qng7k47MuKhUjKy`, the Dev head, READY
on `app.inflozo.com` and `inflozo.com`.

**The Review's head `a38672bc`:** CI 48031831867, `check` (the keyboard gate in it), `rls` and `deploy` success, so it is published; Library themes
48031831806 and the render matrix 48031831809, success.

**Local (Node 24.18.1):** `pnpm check` and `pnpm themes` exit 0. `fidelity.test.mjs`: every row held; 17 faults put in `t1.mjs` and `cases.mjs` one at a
time each turn it red. In the matrix's image: a page that never answers is given up on, and the cookie is out of the message.

### Deploy results (2026-12-08)

Keys read only into each command's environment, by name (`GITHUB_TOKEN`; `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`); nothing
was written to any service. No migration: the story's diff touches nothing under `supabase/`.
- `Deployment: dpl_CePjA3CG8C43CT1hnFtcgxthLUHS` (`inflozo-hbx1u44l2-umangkagathara.vercel.app`), `READY`, production, built from the
  Review's head `a38672bc`, the last commit that changed code. `app.inflozo.com` and `inflozo.com` both point at it;
  `app.inflozo.com/sign-in` 200, `inflozo.com/` 200.
- **GitHub Actions:** CI run 48031831867 on `a38672bc`, `check`, `rls` and `deploy` success. `0548e10e` after it changed this spec and the
  board alone: render matrix 48038135070 success; its CI run 48038134986 was still going at 10:20 UTC.
- **T1** `ghost6.inflozo.com`, its public page read only: Ghost 6.58, wearing Casper.
- **Fidelity's first nightly:** not due until 16:23 UTC, and this ran at 10:20, so there is nothing to read yet. The workflow is active and
  the run by hand (48023405619) is green. DW-433 stays open, and Story 7.35's Create reads it, as its card says.
- `owner_test: none`: the lane has no screen, and the owner reads R-324's sentence in Story 7.35's hand test, so the story is Done at Deploy.

## Questions for the owner

### Question 1 — May GitHub try designs on your test site every night?

The plan promises that every design is checked against a real Ghost site at least once every 30 days. To do that on its own, GitHub has to change
the theme on `ghost6.inflozo.com` each night, and put it back.

**Example:** at 4 in the morning GitHub puts a test theme on `ghost6.inflozo.com`, photographs some pages for anything from a few minutes to an hour,
and puts Casper back. If one of your own themes is on the site that night, it touches nothing and reports that it skipped. It also keeps two
made-up members there, one free and one paid, to see pages as they would.

1. **Yes, every night. (RECOMMENDED)** You do one thing, once, when I ask in Dev: copy two of the test site's keys into GitHub's locked settings. I will
   give you the steps. GitHub never shows them again, and they open the test site only.
2. No. I run it from this computer before each category's sign-off, and you add nothing. Between sign-offs nothing checks older designs, so the
   30-day promise goes.

**Ruled: option 1 (owner, 2026-12-08).** R-322.

### Question 2 — When a difference is fine by you, where do you press Approve?

The plan says you approve an intended difference "in one click".

**Example:** Ghost changes how it draws a form. Your newsletter section now looks slightly different on the live site than in the editor, and you are
happy with it. The check stays red until you say so.

1. **Here, in our chat. (RECOMMENDED)** I show you the two pictures side by side with an Approve button. I record your answer, and the check turns green.
2. On GitHub. You download the pictures from the failed run, open another page there, type the design's name and press Run.

**Ruled: option 1 (owner, 2026-12-08).** R-323.

### Question 3 — What should the editor say when a collection has few posts?

When your project is linked to your site, a note under the post grid says when there are too few posts to fill the page. On a collection it gets this
wrong: it gives the collection's number and calls it your whole site's.

**Example:** your site has 40 posts and your collection `/tutorials/` lists 2. The note says "This site has 2 posts; this section shows up to 3 per page."

1. **"/tutorials/ lists 2 posts; this section shows up to 3 per page." (RECOMMENDED)** On Home, once you have a collection: "Home lists 2 posts; …". With
   none: "/tutorials/ lists no posts yet, so this section shows its empty state." It names the page, as the Routes & Templates screen does.
2. "This page lists 2 posts; this section shows up to 3 per page." One sentence everywhere.

With either, you will see it in Story 7.35's test, so this story has no test of its own.

**Ruled: option 1 (owner, 2026-12-08).** R-324.
