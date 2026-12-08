---
title: 'Story 7.33 — Compile CI: synthetic themes over the whole library'
type: 'feature'
created: '2026-12-07'
status: 'done'
baseline_commit: 'bc7567448ce7d11b2ae28e4765d545a615ebf398'
owner_test: none
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md']
---

## In plain English

Every night, and after every change to the library, GitHub now builds a test Ghost theme from each design and runs it through
both of Ghost's own theme checkers and Inflozo's quality check. A design that would have broken a customer's deploy shows up
as a failed run on GitHub first, on one list with a pass or a fail beside each design, which is also the list each category's
sign-off reads from Epic 9 on. Nothing changes on any screen, so there is no hand test.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** CI compiles and judges one theme, the five pilots' (`tools/check-snapshots.mjs`). Nothing proves that every design
in the library compiles to a theme Ghost accepts. From Epic 9 on, a defect in one design or in a shared primitive would first
show in a customer's deploy, and every category gate asks for that proof (PRD §4, NFR-6(b)).

**Approach:** One tool, `pnpm themes`, compiles one synthetic theme per design and judges it with the checks that already
exist, plus the one that does not (every emitted guard names a real field). It prints one sheet. It runs in its own GitHub
workflow: nightly, on a push that touches its inputs, and on demand. DW-339 and DW-340 close with it.

**Frame (R-74): none.** A CI lane draws no surface, so there is no "matches the frame" criterion and no owner's test.

## Boundaries & Constraints

**Always:**
- **The design list is the directory.** No design, category or total is written down; totals are printed.
- **Coverage is the compile's own record.** For every file a design targets, `compileTheme`'s `placed` must name the lane's
  own instance on that file. A miss fails that design.
- **The designed state.** Every content field with no start is filled, because an unset picture or link ships no markup at all
  and no check would ever read it.
- **One function judges a theme.** Each control is a broken copy of a passing theme handed to that same function, and runs
  first. A control that is not caught fails the run.
- **No second spelling.** Every check that exists is called, or moved to where both callers can call it.
- **gscan is literally empty:** `runGscan`'s `results` is `[]` on both majors. One stand-in is allowed (Design Notes).
- **Failures exit 1. `WARNING FR-G7` and `WARNING NFR-2` lines never do.**
- **R-116:** `ci.yml`'s `deploy` keeps `needs: [check, rls]`. The lane is not in `pnpm check`, which `vercel build` re-runs.

**Ask First:** any exemption beyond the page-switch stand-in; any edit under `packages/library/designs/` (AD-35: a defect the
lane finds is raised against the owning category).

**Never:** a Ghost host, or any network call from the tool; a new dependency; a customer-facing word; comparing against real
Ghost (Story 7.34); the stress harness (DW-296, Story 7.35); every Style Pack (the presets' contrast is already in CI).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| The whole library | `pnpm themes` | controls, then one line per design under its category, warnings, totals; exit 0 | — |
| One category or design | `pnpm themes a17`, `pnpm themes a4/13` | only those designs; the controls still run | an argument matching no design, or no design at all: exit 1, naming it |
| A design fails a check | any finding | `FAIL a17/1`, then each finding with its check and file; the other designs are still judged | exit 1 |
| A compile refuses | `compileTheme` throws | that design's FAIL carries the compile's sentence; the rest run | exit 1 |
| A section draws nothing on a target | the placement is missing from `placed` | `FAIL`: the design and the file it draws nothing on | exit 1 |
| Every control value | one copy of the section per non-start value | no rule a placed copy reaches is missing from `screen.css` | exit 1 |
| A dead rule ships | `cssFailures` warns | its `WARNING FR-G7` line | exit 0 |
| `main.js` past 40,960 B gzipped | the heaviest `main.js` of the run | a `WARNING NFR-2` line | exit 0 |
| A guard on no field | `{{#if YYYY}}` in a template | named, with the template and why | exit 1 |
| A customer's words (DW-339) | a heading or a layer named "Story 3", "R-1" | the reference scan says nothing | — |
| Our notes (DW-339) | `{{!-- Story 7.1 --}}`, `/* FR-G7(4) */` | each named as an internal reference | exit 1 |
| The gscan pin moves | a push touching the pin | `check` runs `pnpm themes`; red publishes nothing | — |

</frozen-after-approval>

## Code Map

- `tools/pilot-theme.mjs` -- `library():91` (every design validated, `.ids`), `compilePilots():229` (the one compile input: split it), `SCAFFOLD:140`, `textFailures:318` (DW-339's scan), `themeFailures:347`, `cssFailures:474` (strip soundness, gap, AD-37, the 50 KB budget), `axeOn`, `axeIds`.
- `packages/theme-compiler/src/compile.ts` -- `CompileInput:127`, `stacksOf:784` (which files compile), `CompiledTheme.placed`. Read-only, bar the comment at `:250`.
- `packages/theme-compiler/gate/` -- `runGscan`, `GSCAN`, `qualityGate`, `readPages`, `QUALITY_RULES`, `AXE_CORE`. Read-only.
- `packages/library/src/contexts.ts` -- `resolve():227`: a path at a place is a field, or the sentence saying why not.
- `packages/library/src/modules.ts` -- `checkThemeJs:244`, `checkThemeScripts:324`: `assets/js/` is ours, `cards.js` the exception.
- `tools/check-baseline.mjs` -- to share: `sizeLimit:394`, `measured`, `sizeRow:430`, `markup:656`, `judgeMarkup:673`, `emitted:731`, `lintSheets:745`. The file runs on import, so they move out.
- `tools/check-snapshots.mjs` -- `:789-830`, `:1206-1325`: how the pilots' gscan, quality and axe rows are run today.
- `packages/theme-compiler/src/compile.test.ts:553` -- the reference scan's second copy.
- `packages/section-runtime/src/format.ts:53,64` -- DW-340's `attrs === null` branch, and a `ponytail:` note naming this story.
- `.github/workflows/matrix.yml` -- the shape to copy; `ci.yml` -- `check` has the full history.

## Tasks & Acceptance

**Execution:**
- [x] `tools/pilot-theme.mjs` -- split `compilePilots` so the pilots and the lane hand `compileTheme` one shared input; return `placed` -- one compile input.
- [x] `tools/theme-floor.mjs` (new), `tools/check-baseline.mjs` -- move the markup, emitted-CSS and size helpers there; `check-baseline` imports them, its rows and output unchanged.
- [x] `tools/check-library-themes.mjs` (new), `package.json` (`"themes"`) -- the lane: build, judge, controls, sheet (also appended to `$GITHUB_STEP_SUMMARY`), exit code.
- [x] `.github/workflows/themes.yml` (new) -- nightly, `workflow_dispatch` with a `designs` input, and push to `main` on the lane's inputs; `contents: read`, a timeout, no `needs` from anything.
- [x] `.github/workflows/ci.yml` -- in `check`: when the push's diff touches `gate/gscan.ts`, `theme-compiler/package.json` or its `vendor/`, run `pnpm themes`; a diff that cannot be read runs it too.
- [x] `packages/theme-compiler/src/references.ts` (new), `compile.test.ts`, `tools/pilot-theme.mjs` -- DW-339: one scan, anchored to comments, letter-bearing ids included (Design Notes).
- [x] `packages/section-runtime/src/format.test.ts`, `format.ts` -- DW-340: a long tag with the attribute name `a"b` ships on one line, as the serializer wrote it; the control, the same tag without it, breaks. Answer the `ponytail:` note with the measured time.
- [x] `fixtures/gscan/README.md` step 4, `docs/section-authoring.md` §4, `CLAUDE.md` ("Verify the ground"), `tools/doc-audit.py` (rows), `prd.md` NFR-6(b), `VERIFY-AT-BUILD.md` row 49, the card, `epic-7-context.md`, `deferred-work.md` -- name the command; then grep the repo for "7.33" and settle every line that promises it.

**Acceptance Criteria:**
- Given the library on disk, when the lane runs, then each design's synthetic theme scans 0 errors and 0 warnings on gscan 4.49.7 at `v5` and 6.4.2 at `v6`, with no Ghost host.
- Given each theme, then `qualityGate` finds nothing at either level, and axe-core at `AXE_CORE` agrees over every page `readPages` assembles.
- Given each theme, then `assets/js/` holds only Inflozo's files (`cards.js` the one exception), no stylesheet carries another design's rule, every `size=` is a key of the emitted `image_sizes`, and every guard names a real field.
- Given each theme, then its markup and emitted CSS are within the Baseline floor, by the rows `check-baseline` runs on the pilots.
- Given a category gate, when it runs `pnpm themes a17`, then the sheet it reads names every design of that category.
- Given the lane's checks, when each control is run, then each is caught; and with that check taken out of the judge, its control fails the run.
- Given the workflow is pushed, then GitHub runs it on that push, and `deploy` neither waits for it nor reads it.

### Review Findings

*(Five layers, 2026-12-07. Every patch is applied; nothing is left open for the owner.)*

- [x] [Review][Patch] High: a gscan pin that turned `check` red was published by the NEXT push, whose own diff no longer touched it; the
  step now asks what moved since the last push that published [`.github/workflows/ci.yml`]
- [x] [Review][Patch] Medium: every paywall design would have failed falsely, because axe read Ghost's paywall partial as a whole page
  (`html-has-lang`) [`tools/check-library-themes.mjs` `axe`]
- [x] [Review][Patch] Medium: the `values` control was caught even with no other control value compiled; it now plants the starting sheet
  [`controls`]
- [x] [Review][Patch] Medium: a feed's second form, the `{{#get}}` a customer's second list ships, was read by the stylesheet's check
  alone; a feed now stands twice on each file [`synthetic`]
- [x] [Review][Patch] Medium: only pictures were proved filled, so a link or a text could stop being filled unseen; `pictures` is now
  `filled`, over every field the design draws [`CHECKS`]
- [x] [Review][Patch] Low: two unset picture fields shared one picture, so one that shipped hid one that did not [`sample`]
- [x] [Review][Patch] Low: `placed` took its list from the loop it checks; it now asks for each of the design's own targets [`CHECKS`]
- [x] [Review][Patch] Low: no control for a gscan warning, nor for a guard inside an `{{else}}` [`controls`]
- [x] [Review][Patch] Low: a refused second compile hid everything about the first; it is now a `values` finding [`synthetic`]
- [x] [Review][Patch] Low: a control that threw, or size-limit failing to run, ended the sheet early [`run`]
- [x] [Review][Patch] Low: a stylesheet finding did not name its file, and `pnpm themes A17` was refused [`sheetFailures`, `run`]
- [x] [Review][Patch] Low: `themes.yml`'s one concurrency group let GitHub drop a run still waiting; the group is gone
- [x] [Review][Patch] Low: the ceiling of "every other control value" is written beside it: one control moves at a time [`otherValues`]
- [x] [Review][Patch] Low: `docs/section-authoring.md` claimed more than the lane compiles; `epics.md` named 7.33 for the joint gate
  (7.35); stale lines in `epics.md` and `epic-7-context.md`
- [x] [Review][Patch] Low: the keyboard journey 7.23c (g) counted the card's History reads before its second opening read had landed,
  so CI saw one too many; pre-existing, test only, fixed because it kept this Review from publishing
  [`tools/keyboard/journey.spec.mjs`]
- [x] [Review][Patch] Low: after a Roll back on the phone whose answer was lost, focus could land on the button, not the card's heading;
  it kept the keyboard journey 7.23c (e) red on two of this Review's heads (DW-406); pre-existing, closed
  [`apps/web/components/editor/deploy-history.tsx` `RollBackConfirm`]
- [x] [Review][Defer] CI is red on the Dev's second head `2b3e8818`, at the Layers-row keyboard journey (DW-402) — deferred, pre-existing;
  that push changed no code

## Design Notes

**What the Create run executed** (a scratch prototype, not committed, Node 24.18.1). All five designs pass every check above bar
the floor rows, which it did not run. About one second a design, so the full library is minutes. Memory stays flat under a
500 MB heap.

**One theme per design**, never one per category: a failure names its design, and a page stacked with a whole category would
fail the 50 KB budget for a reason no customer meets. Paper, English, dark on, credit on. Where each target goes:
- `index.hbs` is handed in as `pageTwo['home.hbs']`; `custom-{name}.hbs` as `custom-synthetic.hbs`, in `lists` when the design is a feed;
- every other target is its own file. Two docs can share the key `home.hbs`, so collect instance ids from both maps.

**Filling.** `defaultContent`, then each top-level field with no value gets a sample of its type; a catalog label keeps its own
words. Every picture id, a design's own start included, gets one synthetic `pictures` row. Executed: the controls fixture ships
no `<img>` without its row and one with it, which is the control.

**Every control value** is a second compile on the design's first target, judged by `cssFailures` alone. At its starting values
a design's other rules are the ones the strip removes, so a strip that cuts too much would otherwise never be seen.

**The page switch.** No design reads Ghost's page switch until Story 10.79, so GS110 fires on every theme. When no compiled
template reads `@page.show_title_and_feature_image`, gscan (and gscan alone) is also handed `page-switch.hbs` with `SCAFFOLD`'s
text: a name the compiler never writes, so it cannot hide a compiled `page.hbs`. The sheet says how many themes needed it.

**Guards.** Parse each root template and the paywall with Handlebars 4.7.9, following partials in place, with the file as target:
- `{{#foreach p}}` adds `p` to the scope, or `{ get: source }` when it is inside a `{{#get}}`. The block a template opens
  (`{{#post}}`) adds nothing: `rootScope` already holds it;
- an `{{#if x}}` or `{{#unless x}}` is real when: `@custom.k` is declared in `config.custom`; or it is `@member` or
  `@member.paid`; or, between a `{{#get "s"}}` and its `{{#foreach}}`, `x` is `s`; or `resolve(x, place)` answers a field.

**The reference scan (DW-339)** matches `(DW|AD|FR|NFR|R)-` then an optional capital and a digit, `Story` and a digit, and
`ponytail`:
- in a `.hbs`, inside comments only, a boundary comment read without its layer's name, which is the customer's;
- in a `.css`, inside comments only; in `.json` and `.md`, nowhere, since they carry the customer's words and no comment;
- in any other file, everywhere.

## Verification

**Commands** (Node 24):
- `pnpm themes` -- expected: every control caught, every design `ok`, exit 0; `pnpm themes a99` -- exit 1, naming `a99`
- each check removed from the judge in turn -- expected: its control fails the run
- `node tools/check-baseline.mjs` before and after the move -- expected: the same rows, PASS
- `ci.yml`'s diff command over a past range that touched `gate/gscan.ts`, then over one that did not -- expected: runs, then skips
- `pnpm check` -- expected: green; `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Real infrastructure (R-82):** the lane reads no Supabase, Vercel, Resend, Dodo or Ghost; its real infrastructure is GitHub
Actions. After the push (`GITHUB_TOKEN`, read only): the workflow's run on the Dev head is green and its log carries the sheet;
`deploy` ran without it. The Review reads the first nightly run, or says that it has not come yet.

### Dev results (2026-12-07)

**Real services.** The lane reads no Supabase, Vercel, Resend, Dodo or Ghost (T1 or T3), so none was called. GitHub Actions is its
one real service, and it was read after the Dev push: the result is below.

**GitHub Actions, on the Dev head `af6261e1` (read with `GITHUB_TOKEN`):**
- **Library themes**, run 47871337934, started by the push: success in 67 s. Its log carries the sheet: every control caught, every
  design `ok`, PASS.
- **CI**, run 47871337849: `check`, `rls` and `deploy` all success. `check`'s new step printed "this push did not touch the gscan pin"
  and ran no lane. `deploy` started when `check` ended, and its `needs` is still `[check, rls]`, so it neither waits for the lane nor
  reads it. The lane happened to finish first, so the `needs` line is the proof and not the clock.
- **Render matrix**, run 47871337837: success.
- **Not run yet:** the nightly (21:00 UTC) and a run on demand. The Review reads the first nightly.

**Local gates on the final tree, run by the main session (Node 24.18.1):**
- `pnpm themes`: exit 0 in 24 s. Every control caught, every design `ok`, no warning; the stand-in was handed to gscan for every theme.
- `pnpm themes a99`: exit 1, naming `a99`. `pnpm themes a17 a4/13`: exit 0, those two designs, the controls run first.
- **Each check taken out of the judge in turn:** exit 1 every time, on that check's own controls and no other's. A check added with
  no control: exit 1, "it has no control".
- `node tools/check-baseline.mjs`, `HEAD`'s copy and the new one: the same output byte for byte, PASS.
- `ci.yml`'s diff: runs over `f11efbeb` (it touched `gate/gscan.ts`), skips over `4d9bde5d..7d5c37e3`, and runs on a `before` git
  cannot read (all zeros, and empty).
- `pnpm check`: exit 0. `python3 tools/doc-audit.py --check`: green on its second run.

**The matrix, row by row (step-03's audit).** The faults were planted in memory as the tool read its files; no design was edited.

| Row | What ran |
|---|---|
| The whole library | `pnpm themes`, exit 0 |
| One category or design | `pnpm themes a17 a4/13`, exit 0; `a99`, exit 1, named; a `designs/` with nothing in it, exit 1 |
| A design fails a check | A17 #1 given a stylesheet feature below the floor: FAIL, with its check and file, every design still judged, exit 1 |
| A compile refuses | the `compile` control (a target that is no Ghost template); A22 #1 with an `!important`, refused before the compile: its own FAIL, the others `ok`, exit 1 |
| A section draws nothing | A17 #1's `tag.hbs` taken out of `placed`: `tag.hbs: a17/1 draws nothing here`, the others `ok`, exit 1 |
| Every control value | the `values` control, and every design's second compile |
| A dead rule ships | one planted in A17 #1's compiled sheet: its `WARNING FR-G7` line, exit 0 |
| `main.js` past 40,960 B | a 63,678 B one: its `WARNING NFR-2` line, exit 0 |
| A guard on no field | the two `guards` controls, in a template and in a partial |
| A customer's words · our notes (DW-339) | `compile.test.ts`' DW-339 test, inside `pnpm check`; the two `text` controls |
| The gscan pin moves | `ci.yml`'s diff command, above |

**For the Review:**
- **A defect in A17 #1 or A24 #1 can fail every theme**, because an untouched template is synthesized with them. When nothing passes, no
  control can run; the sheet says so, and the run is red either way.
- **A guard between a `{{#get}}` and its `{{#foreach}}`** may also be any field of the place around the `{{#get}}`, as the Design Notes
  list it. Whether Ghost resolves one there was not executed.
- **The `pictures` check is proved on the controls fixture alone:** no design in the library draws an owner's picture yet.
- **Filled beyond the Design Notes' "top-level":** a list item's empty fields too, because the frozen text says every field.

### Review results (2026-12-07)

**Real service: GitHub Actions** (`GITHUB_TOKEN`, read only). No Supabase, Vercel, Resend, Dodo or T1 call: the story reads none, and
its diff holds no migration (R-99).
- **The Dev head `af6261e1`:** Library themes run 47871337934 green, its sheet the local run's line for line. `check`, `rls` and
  `deploy` green; `deploy` still needs `[check, rls]`; no annotation on the new workflow; the job ran Node 24 with `contents: read`.
- **`2b3e8818`, the results commit, is red:** CI run 47878844913 failed at `pnpm keyboard`, 444 passed, 1 failed (DW-402). It changed
  no code and published nothing; production stays on `af6261e1`. Render matrix green; no Library themes run, as its paths ask.
- **The nightly has not come yet:** no `schedule` run by 17:54 UTC, the first due at 21:00 UTC, and GitHub starts this repository's
  nightlies hours late. No on-demand run either. The step summary has no API, so it was read locally and not on GitHub.
- **Negative controls:** `bc756744`, before the workflow existed, has no Library themes run; `pnpm themes a99` exits 1, naming it.

- **This Review's first head `5263d9c6`:** Library themes run 47886843169 and the render matrix 47886843345 green; CI run 47886843144
  red at `pnpm keyboard`, 443 passed, 2 failed: 7.23c (e) (DW-406) and (g). `deploy` skipped, and the pin step was not reached.
  (g)'s cause was executed: with the card's second read held 2.5 s, the old test fails as CI's did (expected 2, received 3) and the
  new one passes; unheld, five of five.
- **The second head `98916c24`:** CI run 47956323836 red at `pnpm keyboard`, 444 passed, 1 failed: 7.23c (e) again, so its cause was
  found and fixed (DW-406's resolution). `pnpm check` exit 0 and every Roll back and History journey green, locally, on the fix.
- **The third head `f0ed5713` is green and published (2026-12-08):** CI run 47961301276, `check`, `rls` and `deploy` success, 445
  keyboard journeys passed; render matrix 47961301336 green. The pin step's first real run skipped as it should: "the gscan pin has not
  moved since af6261e1…, the last push that published". It passed over the three red heads between, which is what it was changed for.
  No Library themes run, as its paths ask. The race's fix was not walked on production by hand: its journey is the check.
- **The nightly:** still no `schedule` run at 01:52 UTC on 2026-12-08, so the Deploy reads the first one.

**The pin step, its shell run against this history with `gh` stubbed:** a pin push runs the lane; the push after a pin push that never
published runs it (it skipped before); the push after one that published skips; `gh` failing, naming nothing or naming a commit git
lacks runs it. Its first real run is `f0ed5713`'s, above.

**Local, on the reviewed tree (Node 24.18.1):** `pnpm themes` exit 0, every control caught and every design `ok`; `pnpm check` exit 0.
- **Each check taken out in turn:** exit 1 every time, on its own controls and no other's; a check with no control, exit 1.
- **What passed before and fails now:** no other control value compiled; gscan's errors alone; pictures alone filled; the first
  target alone compiled; the `{{else}}` not walked. The paywall fixture, which failed falsely, passes.

### Deploy results (2026-12-08)

Keys read only into each command's environment, by name (`GITHUB_TOKEN`; `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`); nothing
was written to any service. No migration: the story's diff touches nothing under `supabase/`.
- `Deployment: dpl_9faufpfDX16CjbSRb9FyLHuFfv1G` (`inflozo-cgbz14xqu-umangkagathara.vercel.app`), `READY`, production, built from the
  last Review head `6cc4a48b`. `app.inflozo.com` and `inflozo.com` both point at it; `app.inflozo.com/sign-in` 200, `inflozo.com/` 200.
- **GitHub Actions on `6cc4a48b`:** CI run 47966263133, `check`, `rls` and `deploy` success; render matrix 47966263031 success.
- `pnpm themes` on that head (Node 24.18.1): every control caught, every design `ok`, PASS.
- **The first nightly:** not started by 03:10 UTC. The workflow is active, and the render matrix's own nightly had not started either, so
  it is GitHub that is late. Two push runs (47871337934, 47886843169) prove the lane itself; Story 7.34's card carries the read.
- `owner_test: none`: the lane has no screen, and the one app change (DW-406's focus fix) is held by its keyboard journey, so the story
  is Done at Deploy.
