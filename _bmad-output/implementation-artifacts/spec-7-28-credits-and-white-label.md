---
title: 'Story 7.28 — Credits and white-label'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '20b54c34a25a777edc6dd236fca58ebfccb0c33a'
owner_test: passed
review_loop_iteration: 1
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-26-theme-zip-export.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-27c-the-compatibility-redeploy.md']
---

## In plain English

Every theme Inflozo makes now says "Built with Inflozo" in a small line at the bottom of every page of the live site and
on the last line of the README inside the theme, and a Pro customer can switch both off for one project from its Theme
settings page — under a new **Credits** heading — so the site reads as entirely theirs. A Free customer sees the same switch
greyed and on, with "Credits stay on with the Free plan." and a "Go Pro — $15/mo" link under it, and their themes always
carry the credit, even if the project's switch was turned off while the account was Pro. With credits off, the README no
longer names Inflozo either: its "Changing this theme" sentence is worded without the name.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-J15 exists only as data. `projects.credit_enabled` (default true) has been in the schema since Story 1.2,
and the catalog holds the three locked `credit.*` strings, but:
- nothing reads the column — not the compile, not a page;
- no theme carries a credit: README has none, `default.hbs` has no footer line, and the compiler writes no `{{t}}` of its own;
- Theme settings leaves the Credits row out on purpose (`theme-settings.tsx:62`, R-118: absent until this story);
- the plan never reaches the compile, so "Free deploys and exports always retain credits" cannot hold;
- the database lets a Free account write `credit_enabled = false` (the column grant allows it; by design no trigger reads
  `entitlements`).

Story 7.26 put the builder's name in README once more (`README_MARK`), exempted from the fingerprint scans as a named mark,
and left this story to decide its form with the credit off.

**Approach:** One rule decides whether a theme carries the credit: **shown = the account is Free, or the project's switch
is on** (`creditShown`, `lib/plan.ts`). It is read once, in `editsRead`, beside the project row — the plan with it, a failed
read thrown like every compile read — and it is part of the project's fingerprint. `CompileInput.credit` carries it to the
compiler, which emits three things only while it is true:
- a one-line footer before `{{ghost_foot}}` when the site doc places no visible footer;
- README's last line, `credit.readme`;
- the locale files' `credit.*` keys.

With it false, README's builder sentence takes a plain twin with no name, and the fingerprint scans exempt nothing beyond
`package.json`'s three marks. Theme settings gains D6a's Credits row: a working switch on Pro; on Free, D6b's greyed-on
switch with its reason and the Go Pro link. A new `setCredits` action refuses a Free "off" with the same sentence.

**No question is open.** The owner ruled all three option 1 on 2026-12-01, which is what this spec planned: **R-306** (what
credits off removes), **R-307** (the link is `nofollow`), **R-308** (A3's in-context switch is Story 9.9's). The ruled values live
in one table, Design Notes § Ruled values.

## Boundaries & Constraints

**Always:**
- **One rule:** `creditShown(plan, enabled)` is the only place the decision is made. The compile, the export, the
  fingerprint and the page all read it, and a stored `false` on a Free account never removes a credit.
- **The plan is read where the compile reads.** It is read inside `editsRead` from the account's own `entitlements` row, with
  `planFor` turning the state into a plan (`pro_past_due` counts as Pro). A failed read **throws as infra** through `must`, so
  the run retries once (AD-20). It never degrades to Free inside a compile: a blip must not put a credit on a paying
  customer's live site. AD-28's Free-on-failure stays the rule for display.
- **The credit is part of the fingerprint.** `edits.credit` goes into `editsHash` and, through `reads`, into `inputsHash`. A
  change of switch or plan therefore:
  - makes a stored artefact stale at Ship it, so it is re-made;
  - makes a compatibility redeploy an ordinary one (`compat_changed`).
- **The words stay in the catalog.** The footer's words are `{{t "credit.built_with"}}`, never a literal (V1
  `checkChromeText`). README's line is the catalog's `credit.readme` English. The app's label derives from
  `credit.built_with` too, as `Show "{credit.built_with}"` (R-170). `credit.*` stays locked on both plans: S7 and V7 are
  unchanged.
- **One list of credit marks.** The marks are exported from `compile.ts` beside `THEME_MARKS` and read by both fingerprint
  scans (`compile.test.ts`' and `tools/pilot-theme.mjs`'):
  - README's credit line;
  - `README_MARK`;
  - the footer's link line;
  - a locale file's `credit.*`.
  Both scans take the theme's `credit`. With it false they exempt nothing but `package.json`'s three marks, so a stray
  credit fails the scan.
- **The surface follows the established patterns.** The Kit `Toggle` (P0-0's greyed state, the `greyedProps`/`reason` slot)
  draws the switch. The save follows `PostsPerPage`: `useActionState` + `useOptimistic`, then `role="status"` "Saving…"
  while it posts. R-98 applies: the switch is `aria-busy` and `aria-disabled` while saving, never `disabled`. R-192 applies:
  the whole page's `ReadOnly` disables the switch when another session holds the lock.
- No migration and no Schema phase: the column and its grants exist.

**Ask First:**
- Anything that changes what Free shows or refuses beyond this spec.
- Emitting the credit anywhere else.
- Changing the theme's name, author or marker: R-306 keeps them.

**Never:**
- A database trigger or check that reads `entitlements` (the spine's rule; `20261125120000_pin_version.sql:4-6`).
- Drawing the credit on the canvas. The canvas paints sections only, and the line is the compiler's chrome.
- Building A3's in-context switch here (R-308: Story 9.9).
- A Pro badge on the row: D6a and D6b draw none, and `ProBadge` is never a button.
- Touching `tools/stress/` beyond running it.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Free, switch on | `free`, `credit_enabled` true, no footer placed; deploy or export | `default.hbs`: the credit footer is the last band before `{{ghost_foot}}`. README's last line is `credit.readme`. `README_MARK` is kept. Each locale file carries `credit.*`. Scans (credit true) are clean. | N/A |
| Pro, switch on | `pro_active`, true | identical to the row above | N/A |
| Pro, switch off | `pro_active`, false | No credit footer, so `default.hbs` ends `</main>…{{ghost_foot}}` as before. No README credit line. `README_PLAIN` replaces `README_MARK`. No `credit.*` keys in either locale file, which keeps the key sets equal. Scans (credit false) are clean: `/inflozo/i` matches only package.json's marks. | N/A |
| Lapsed Pro | `free`, stored false | Same as Free with the switch on. The stored false is kept, so the switch is off again on re-upgrade. Theme settings shows D6b greyed **on**. | N/A |
| Past due | `pro_past_due`, false | Pro: no credit | N/A |
| Visible footer placed | the site doc holds a visible `a3/…` instance (a test's stand-in library) | No appended line, because the footer draws the credit (Story 9.9, R-308) | N/A |
| Entitlement read fails in the compile | `entitlements` read errors | Throws `{ infra: true }`, the run retries once, and on a second failure the deploy or export fails as infra | AD-20's retry; nothing shipped |
| Plan or switch changes after Run checks | `inputsHash` moved at Ship it | The stale artefact is re-made with the new credit | existing stale path |
| Compat redeploy after a credit change | `editsHash` ≠ baseline | Ordinary gated redeploy (`compat_changed`, nothing uploaded) | existing 7.27c path |
| Free posts "off" by hand | `setCredits`, `credits=off`, Free | `{ error: 'Credits stay on with the Free plan.' }`, row unchanged | refused before `.update(` |
| Bad value | `credits=maybe` or missing, or no project id | `{ error: COULD_NOT.credits }` ("We couldn't change that just now. Try again in a moment."), nothing written | refused before `.update(` |
| Pro toggles | `setCredits`, `credits=off/on`, Pro | Row updated, `revalidateProject`, switch shows the new state at once (optimistic) | a write error or 0 rows → `COULD_NOT.credits` in a `role="alert"`, the switch back to the stored state |
| Reading along | another session holds the lock | The switch is disabled with the page (`ReadOnly`) and its value is readable | N/A |
| Duplicate | a project with stored false is duplicated | The copy keeps false (`projects/actions.ts:196`, unchanged); Free still ships the credit | N/A |

</frozen-after-approval>

## Code Map

- `packages/theme-compiler/src/compile.ts` — what the compiler changes:
  - `CompileInput` (:115-181): add a required `credit: boolean`, so TypeScript finds every caller.
  - README is assembled inline (:1297-1320): Scripts · Styles · `INSTALL` (:318) · `packSection` (:321) · `changingSection` (:333) · Routes.
  - `README_MARK` (:328-332).
  - `THEME_MARKS`, `THEME_MARKER`, `AUTHOR` (:337-346), which stay.
  - default.hbs `bands` (:1173-1181): headers, then `<main>`, then `isSiteFooter` footers, then `'{{ghost_foot}}'`.
  - `checkGhostMarkup` (:547-554): `{{ghost_foot}}` must stay the last line before `</body>`.
  - V1 `checkChromeText` (:622-628).
  - `localeFiles` (:770-799), which writes every non-canvas key, `credit.*` verbatim, and refuses an override (:785).
  - screen.css `global` (:1243): Tokens, then `BASE_CSS`; the credit rule goes after it.
  - The final checks run at :1324-1340.
- `packages/theme-compiler/src/compile.test.ts` — the tests that touch the credit:
  - `input()`/`build` (:189-193).
  - `unmarked` (:473-488) and the every-file scan (:515-534; `data-inflozo-` :531, `generated by|built with` :534).
  - The default.hbs tail asserts (:320, :810).
  - README text asserts (:1254 `MIDDLE()`, :2131 heading list, :2173 six headings).
  - 7.12's locale tests (:1909-1962).
  - Tests hand `library` as a function (:426, :711), so a stand-in `a3/` entry is possible.
- `packages/theme-compiler/gate/locales.test.ts:61`, `gate/custom-settings.test.ts:206` — other `compileTheme` callers, which need `credit`.
- `tools/pilot-theme.mjs` — the pilot theme's compile and its scans:
  - `compileTheme` call (:234).
  - `unmarked`/`unreadme`/`uncredited` (:267-291).
  - `textFailures` (:297-317), whose callers are `tools/check-snapshots.mjs` :686, :701, :804-810, :1046.
- `packages/section-runtime/src/tokens.ts` — read-only here:
  - `BASE_CSS` (:514) is shared with the canvas, so it is not touched.
  - The tokens `--text-muted`, `--bg-page`, `--font-body` and `--site-margin`.
  - `AA_PAIRS` holds muted-on-background at 4.5:1 per pack (`hardToRead`, quality gate :870).
- `packages/library/strings/catalog.json:152-154` — the three locked `credit.*` keys (read only).
- `packages/library/src/placement.ts:149` — `isSiteFooter` (`a3/` prefix). `placed` holds visible instances only (FR-D5).
- `apps/web/server/deploy/project-input.ts` — where the compile reads the project:
  - `ProjectRow` (:111) and `Edits` (:113-125).
  - `editsRead` (:133-170): the projects select at :138, and `edits` built at :155-165.
  - `editsNow` (:172).
  - `compileInputOf` (:176-281): the input at :242-261.
  - `must` (:105).
- `apps/web/lib/deploy.ts:214,222` — `inputsHash`, `editsHash`. `editsNow`'s readers are `read.ts:388`, `deploy/route.ts:104` and `dashboard/page.tsx:107`.
- `apps/web/lib/plan.ts` — `planFor` (:42), `readEntitlement` (:55), `goProLabel` (:100). Only `plan.ts` compares entitlement
  states (`server-wiring.test.ts:919`).
- `apps/web/lib/entitlement.ts:34` — `resolveEntitlement` (cached per request, AD-28 Free on failure).
- `apps/web/app/(app)/app/(authed)/projects/[id]/settings/actions.ts` — the save actions:
  - `setProjectMode` (:52-69) is the boolean precedent.
  - `setPostsPerPage` (:150-165) has the writer shape: `idOf` → validate → `signedIn` → `.update(` → `revalidateProject`.
- `…/settings/theme-settings.tsx` — the page:
  - Header comment :62 ("STILL ABSENT … Credits … Story 7.28").
  - Layout :112-127: the left column is `PostsPerPage`, then the rule, `SiteBasicsGroup`, `ModeBlock`; the Credits row goes after `ModeBlock`.
  - `PostsPerPage` (:136-172).
  - `ModeBlock` comment :707-709 ("D6a is labelled Pro for the Credits row").
  - `ModeBlock` (:740-760): a `border-t border-line-faint pt-[14px]` block.
- `…/settings/(theme)/page.tsx:82` — passes `project.*` to the page. It already calls `editorData(id)`, whose `plan` it ignores (`read.ts:315-317`).
- `…/projects/[id]/(editor)/read.ts:90-99` — `projectOf`'s select, which lacks `credit_enabled`.
- `apps/web/lib/theme-settings.ts:414` — `THEME_WORDS` (D6a's sentences, one list, R-170).
- `apps/web/components/kit/toggle.tsx` — the Kit switch:
  - `role="switch"`, `type="button"`, `onToggle`.
  - A `greyed` prop that shows the state in force, with its reason under the row.
  - No helper slot and no busy state.
- `apps/web/components/kit/greyed.ts` — `Greyed { reason }`, `greyedProps`, `reason()`, `ReadOnly`.
- `apps/web/app/(app)/app/(authed)/new-project-sheet.tsx:126-133` — `GoPro`, a marigold button. D6b draws a text link instead, so it is not reused.
- `apps/web/settings.test.ts:197, :245-260` — R-192 read-only and every writer's shape.
- `apps/web/deploy-input.test.ts:341-370` — the `edits` table.
- `apps/web/deploy.test.ts:751` — the export route asks for no plan. This stays true, because the plan is read in `editsRead`, not the route.
- `apps/web/server/snapshot.ts:122` — reads the `"inflozo": true` marker to skip Inflozo's own themes when capturing an
  original. This is why the marker stays (R-306).
- `tools/probe/run-verify-editor.cjs` — the deployed walk:
  - Steps end at 129 (:19154).
  - Plants: `STEP129_PLANT` (:32, :544-550), and the end-of-run plant list (:673).
  - Pro by `PATCH /rest/v1/entitlements` with the service key, restored after (:1324, :1328).
- `supabase/migrations/20260904120000_complete_schema.sql:228` — the column. The `authenticated` update grant is at :1210. Nothing to migrate.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/lib/plan.ts` — add `creditShown(plan: PlanId, enabled: boolean): boolean` (`plan === 'free' || enabled`) with its doc comment
  (FR-J15: Free always keeps the credit) — the one decision every reader calls.
- [x] `packages/theme-compiler/src/compile.ts` — make `CompileInput.credit` required, then:
  - **Footer:** while `credit` is true and `site` places no `isSiteFooter` instance, push Design Notes' footer block into
    `bands` after the footers, before `'{{ghost_foot}}'`.
  - **Stylesheet:** append the `.site-credit` rule to screen.css's `global` after `BASE_CSS`, only when that block is emitted.
  - **README:** add `credit.readme`'s English as README's last line when `credit` is true. `changingSection` takes
    `README_MARK` when the credit shows and the exported `README_PLAIN` when it does not (R-306).
  - **Locales:** `localeFiles` leaves out `credit.*` when `credit` is false (R-306).
  - **Marks:** export `CREDIT_MARKS` (README line, footer link line) beside `README_MARK`/`THEME_MARKS`, with a comment on
    why one list.
  - Rationale: FR-J15's three emissions, one input, one list of marks.
- [x] `packages/theme-compiler/src/compile.test.ts` — tests:
  - Pass `credit: true` in `input()`.
  - Re-expect the tail asserts (:320, :810) for a credit-on compile.
  - Re-expect the README asserts (:1254, :2131, :2173).
  - Make `unmarked` take `credit`.
  - Add one test per Matrix compile row:
    - Free/on, with the block exact and before `{{ghost_foot}}`;
    - off, with no `inflozo` anywhere outside `package.json`'s marks: the every-file scan with no credit exemption;
    - a stand-in `a3/` footer suppressing the block;
    - `README_PLAIN`;
    - key-set equality of `en.json` and the language file with credit off.
  - Each new assertion must be seen red under a planted reversion.
- [x] `packages/theme-compiler/gate/locales.test.ts`, `gate/custom-settings.test.ts` — pass `credit`. Add one gscan run, both
  pins, over a credit-on theme: 0 errors / 0 warnings with `{{t "credit.built_with"}}` read from `locales/`.
- [x] `tools/pilot-theme.mjs` (+ `tools/check-snapshots.mjs` callers) — `compileTheme` gets `credit: true`:
  - `textFailures(path, raw, instanceIds, { credit })`.
  - `unreadme`/`uncredited` and the footer-line exemption run only when `credit` is true and read `CREDIT_MARKS`.
  - Regenerate whatever pilot snapshot the default.hbs/README change moves, and say which.
- [x] `apps/web/server/deploy/project-input.ts` — in `editsRead`:
  - Select `credit_enabled`.
  - Read `entitlements.state` for `userId` through `must` (it throws as infra, never degrades).
  - Set `edits.credit = creditShown(planFor(state), p.credit_enabled !== false)`, with `credit_enabled` kept out of
    `edits.project` so the decision is hashed once.
  - In `compileInputOf`, set `input.credit = edits.credit`.
  - Comment: why a compile never degrades to Free.
- [x] `apps/web/deploy-input.test.ts` — tests:
  - Extend the `edits` table: credit true/false by plan × switch, `pro_past_due`.
  - The entitlement read error throws `infra`.
  - `editsHash` moves with the switch and with the plan.
  - Each must be seen red.
- [x] `apps/web/components/kit/toggle.tsx` — add the two props, each documented:
  - `helper?: ReactNode`, drawn under the label in the left column with the switch top-aligned (`mt-[2px]`), as D6a :125-130
    draws it. Story 10.82's Sharing switches are extrapolated from the same row.
  - `busy?: boolean`: `aria-busy` + `aria-disabled` and `onToggle` ignored while true (R-98).
  - Existing callers are unchanged.
- [x] `apps/web/lib/theme-settings.ts` — add to `THEME_WORDS`, all from Design Notes § Words:
  - `credits`;
  - `creditsLabel`, derived from `CATALOG.keys['credit.built_with'].en`;
  - `creditsCaption`;
  - `creditsFree`.
- [x] `apps/web/app/(app)/app/(authed)/projects/[id]/settings/actions.ts` — add `setCredits(previous, formData)` in the
  writers' shape:
  1. `idOf`.
  2. Validate `credits` ∈ {`on`,`off`}, else `COULD_NOT.credits` (a new key beside `COULD_NOT.mode`, same sentence).
  3. `signedIn`.
  4. `resolveEntitlement(user.id)`.
  5. A Free account posting `off` gets `{ error: THEME_WORDS.creditsFree }` and nothing is written.
  6. `.update({ credit_enabled })`, scoped like `setPostsPerPage`.
  7. `revalidateProject`.
- [x] `…/projects/[id]/(editor)/read.ts` + `…/settings/(theme)/page.tsx` — `projectOf` selects `credit_enabled`. The page
  passes `credit={{ enabled: project.credit_enabled, plan: data.plan }}` (`editorData`'s plan, already read).
- [x] `…/settings/theme-settings.tsx` — the Credits row (D6a :123-132, D6b :249-260; Design Notes § The row):
  - `Credits`, after `ModeBlock` in the left column.
  - On Pro, a live `Toggle`.
  - On Free, a `greyed` `Toggle` checked (in force), with its reason and D6b's "Go Pro — $15/mo" text link to `/billing`
    (`goProLabel()`).
  - Rewrite the :62 and :707-709 comments to say what is built.
- [x] `apps/web/settings.test.ts` + `apps/web/greyed.test.ts` — tests:
  - `setCredits` in the writer-shape table, refusal before `.update(`.
  - The row's words come from `THEME_WORDS`.
  - The Free branch passes `greyed` with `creditsFree` and the link.
  - Toggle's `busy` sets `aria-busy`/`aria-disabled` and swallows `onToggle`.
  - Each seen red.
- [x] `tools/probe/run-verify-editor.cjs` — write step 130 (Verification lists its rows) and `STEP130_PLANT` (two
  addresses: Pro linked to T1, Free with stored false). Add it to :673's list and the header's usage lines. It is written
  at Dev and run in the main session on the owner's go.
- [x] Story cards (R-308, R-195): Story 9.9's ACs and Epic 9's preamble carry the in-context switch word for word, with the
  Attribution/Credits naming note (R-170). Done by the ruling's commit, with Story 7.28's card annotated (R-306, R-307, R-308).
- [x] Propagation (standing rule 3), each a dated note, never a rewrite:
  - PRD FR-J15: what was built.
  - PRD FR-Q6: `credit.*` ships while the credit shows.
  - `appendix-h1` S7: the same, if INDEX marks it live.
  - EXPERIENCE.md's Theme Settings row: built.
  - `epic-7-context.md`: a Dev sub-bullet.
  - End with `git grep -n "README_MARK\|uncredited\|credit_enabled"` to catch a missed reader (standing rule 7).

**Acceptance Criteria:**
- Given Theme settings on a Pro account at 1440, when it loads, then the Credits row **matches the frame**
  `D6 Theme Settings Completed.dc.html` D6a (:123-132):
  - the last block of the left column, with a hairline above and 14px under it;
  - "Credits" in the display face at 16/700;
  - `Show "Built with Inflozo"` 12.5/500, with the helper sentence 11px soft under it;
  - the Kit's 36×20 coral switch on the right, top-aligned;
  - no Pro badge.
- Given Free, when it loads, then the row **matches the frame** D6b (:249-260) in D6a's flat shape (Story 7.9's Question 4):
  - label and helper in `ink-faint`;
  - the Kit's greyed switch, on, `aria-disabled`, focusable;
  - "Credits stay on with the Free plan." in the reason slot;
  - "Go Pro — $15/mo" as an 11.5/500 link to `/billing`.
- Given Pro presses the switch, when the save is in flight, then `role="status"` says "Saving…" and the switch is
  `aria-busy` + `aria-disabled` (R-98). The new state shows at once and survives a reload.
- Given a credit-on theme on T1, when its home page is read, then the bottom of the page carries the footer block, its link
  text "Built with Inflozo" from `locales/en.json`, and gscan is 0 / 0 on both pins.
- Given every compile in the repo's tests and the pilot theme, when scanned, then each is clean under the scan matching its
  own `credit` value.

## Spec Change Log

- **2026-12-01, Dev — routine calls, none of them a frozen decision moved:**
  - **The credit's rule carries a `/* Credit */` header** in `screen.css`, as every block of that file does (Tokens, Base, each
    design); it closes `css.global`, so the budget counts it on every page, and `BASE_CSS` (the canvas's too) is untouched.
  - **README's credit is its last line even after Routes**, at the margin after a blank line, so the indented routes file above it
    cannot hold it (`compile.test.ts`' AD-36 routes-sink row re-expected).
  - **`localeFiles` still JUDGES `credit.*` with the credit off** and only leaves the keys out of the files: an override of one
    still fails the build, so the off path cannot launder a tampered payload.
  - **The pilot scans default to the credit on** (`textFailures(…, { credit = true })`, `themeFailures` likewise), because
    `compilePilots` compiles credit-on by default: the recorder's and every existing `check-snapshots` caller stay as they are, and
    a credit-off compile passes `{ credit: false }`. The credit-on theme read with no exemption is `check-snapshots`' control.
  - **The Kit switch is described by its helper** (`aria-describedby`, beside the reason when greyed), so a screen reader hears
    the sentence the frame prints under the label.
  - **"Credits" is an `<h2>`** at D6a's 16/700, as the page's other blocks are headings; the row's `role="status"` is mounted
    empty and `empty:absolute` (the Backup rows' pattern), so it takes no room in the column until it says "Saving…".
  - **`deploy-run.test.ts`' `EDITS` fixture gains `credit: true`** — `Edits` gained the field, and TypeScript found the caller.
  - **Walk step 130 answers T1's Safety net Not now and confirms its Backup with the service key** (steps 116 and 117 walk those),
    and so does `STEP130_PLANT`, so the owner's first Ship it is Destination → Run checks → Ship it. **Step 52 is re-expected:**
    Credits was R-118's absence there and is drawn now — on the seeded Free project, D6b's greyed switch on.

- **2026-12-01, Review — five layers, patches applied, none of them a frozen decision moved:**
  - **With the credit off, no template may read `credit.*`** (`compile.ts`' final checks): `localeFiles` leaves the keys out, so a
    template that still read one would print the key itself on the live page. Nothing can today; a placed footer drawing the
    credit (Story 9.9, R-308) now fails the build with the switch off instead. Seen red with the check removed.
  - **The build's refusal of a `credit.*` override no longer says it "ships verbatim on every plan"** (false with credits off): it
    says the key "is never overridden, on any plan (S7, V7)"; both tests' patterns follow.
  - **R-297 reaches D6a's sentences:** the Credits helper says "…the README inside your downloaded zip." (the frame: "exported
    zip"), and Theme settings' freeze line "Keys freeze once you deploy or download your theme…" (the frame: "deploy or export"),
    a pre-existing miss of R-297's list, which now names both.
  - **Walk step 130 tightened before its first run:** 130a reads the switch off once the save has answered, not only mid-save and
    after a reload; 130d's replayed post must be answered as an action (`text/x-component`), since F's own page prints the same
    sentence as its reason; the capture takes only the post whose body names the switch's field.
  - **The Kit `Toggle`'s `helper` row draws no `aside` and keeps the fine-pointer size**, now said on the prop (no caller passes both,
    and no helper row is drawn in the editor yet).
  - **Walk step 130's first ship meets B12b, and the plant's with it.** Dev wrote that answering the Safety net Not now and
    confirming the Backup makes the first Ship it Destination → Run checks → Ship it. It does not: the site's first upload archives
    its live theme (FR-J13, `run.ts`' capture), which needs a Staff Access Token, so the job rests at B12b ("snapshot_needs_token")
    and ships on **Deploy without a snapshot** (Review run 2, below). The walk now presses it on the first ship, as step 117 does; the
    plant's note, the walk's header and the owner's test step 3 say it.
  - **A Run checks press that sends nothing in 10 s is pressed once more, with a note** (Review run 1, below: no POST reached Vercel
    in three minutes and no refusal was drawn; the next run's press worked).
  - **Deferred:** DW-419 (a Pro project shipped credits-off keeps its live site credit-less after a fall to Free, and Roll back or
    Re-activate of such a version puts a credit-less theme live on a Free account) to Story 12.4, whose card now carries it;
    DW-420 (the switch and its save are pressed only by the deployed walk, never in CI) to Story 15.1. Story 7.34's card notes the
    credit line is compiler chrome the canvas never draws, so its comparison excludes that band or compiles credit-off.

## Design Notes

### Ruled values (R-306, R-307, R-308 — owner, 2026-12-01)

| Value | Ruled |
|---|---|
| Q1 — what "credits off" takes out (**R-306**) | **Removed:** the footer line; README's credit line; README's builder sentence, which becomes `README_PLAIN`; the locale files' three `credit.*` keys. **Kept:** `package.json`'s `name` (`inflozo-{slug}`, frozen per site, FR-J10), `author` (Story 7.2's Question 3) and the hidden marker (FR-J13, `snapshot.ts:122`), plus the zip's file name, which is the theme's name. Ghost serves none of these to visitors (executed on T1 today: `/package.json/`, `/readme.md`, `/locales/en.json/`, `/default.hbs/` all 404; only `/assets/` is served). |
| Q2 — the footer link's `rel` (**R-307**) | `rel="nofollow"` |
| Q3 — A3's in-context switch (**R-308**) | Moved word for word to Story 9.9's ACs and Epic 9's preamble (R-195), done by the ruling's commit |

### Words

| Where | Text |
|---|---|
| Row heading | `Credits` |
| Switch label | `Show "Built with Inflozo"`, built as `Show "${credit.built_with}"` |
| Helper | `It appears twice: in your theme's footer, and in the README inside your downloaded zip.` — D6a draws "exported zip"; R-297's one name for the action (Review, 2026-12-01) |
| Free reason (also `setCredits`' refusal) | `Credits stay on with the Free plan.` |
| Free link | `goProLabel()` → `Go Pro — $15/mo`, href `/billing` |
| README last line | `credit.readme` → `Built with Inflozo — https://inflozo.com` |
| `README_PLAIN` | `This theme was built from the project “` + name + `”. To change it, edit that project and download its theme again, or ship it from there. The theme is built from the project, so edits made to these files by hand are not read back.` |

**The footer block** goes in `default.hbs`, between the footers and `{{ghost_foot}}`; the formatter decides the indent:

```hbs
<footer class="site-credit">
  <a href="https://inflozo.com" rel="nofollow">{{t "credit.built_with"}}</a>
</footer>
```

**Its rule** goes in screen.css, after Base:

```css
.site-credit { padding: 24px var(--site-margin); font-family: var(--font-body); font-size: 13px; line-height: 1.6; color: var(--text-muted); text-align: center; }
.site-credit a { color: inherit; }
```

**No frame draws it** (R-74). It is extrapolated from the nearest drawn line, A3's legal line (`A3 Footers - Spec.md` :62:
"13 px muted"; the credit "linking to inflozo.com"):
- 13px, muted, the credit alone, centred.
- A direct-child `<footer>` is the page's `contentinfo` landmark, and a page with no footer section has no other.
- The class name carries no builder's name. The scans' `/inflozo/i` exempts the link line by `CREDIT_MARKS` only while the
  credit shows.
- Muted-on-page is an `AA_PAIRS` pair, so every pack is already held to 4.5:1 for it, dark included.

### Why the plan is read in `editsRead`

`editsRead` is the one read that every fingerprint goes through: Story 7.27c's `editsNow` at the editor, at the route and on
Projects, and the compile's own `edits`. Putting `credit` there means the stored `edits_sha256` and the door's value cannot
disagree.

**One side effect, accepted:** every deploy stored before this story hashed no `credit`, so its fingerprint now reads
"changed". `compatOn` therefore answers the ordinary path for those projects until their next deploy. No compatibility fix
exists before Story 9.1 (R-304), so no customer loses anything; nothing else reads `edits_sha256`.

### The row

D6b's 720 detail draws the row in a white card. On the page it takes D6a's flat shape, as Story 7.9's Question 4 ruled for
the mode block (owner, 2026-10-10).

D6b's switch track is `#F2EFEA` with a `#EAE5DD` border; P0-0's greyed toggle, which the Kit implements, is `grey-track`. The
Kit's is used: one greyed vocabulary (R-74), and the frames disagree with each other.

The switch shows the state in force — on, for Free — never the stored value. That is the Kit's rule (P0-0, `toggle.tsx`'s comment) and the mode
block's ("a statement about what is in force, never about what is stored").

### Canvas

The canvas paints section stacks only. Ghost's own chrome (`{{ghost_foot}}`, the skip link to come) is not drawn there, and
neither is this line. Once Story 9.9 lands Minimal Line, the footer draws the credit on the canvas and in the theme alike.

## Questions for the owner

### Question 1 — When a Pro customer turns credits off, where must the name "Inflozo" disappear from?

The story says a Pro project with credits off "must carry no builder's name anywhere". Two of your earlier rulings put the
name inside every theme on purpose:
- the theme's name, `inflozo-{project}`, which is frozen per site so Ghost Admin never gathers orphaned copies (FR-J10);
- the theme file's author line, "Inflozo, hello@inflozo.com" (Story 7.2's Question 3: no customer's details go in the file).

Inflozo also needs a hidden mark in that file to tell its own themes from the customer's original when it backs one up.

**Example:** an agency turns credits off on "Field Notes" and hands the site to its client.
- The client's visitors see no "Built with Inflozo": Ghost never serves the theme's files to visitors (checked on our test
  site today).
- If the client opens the zip, the README says "This theme was built from the project “Field Notes”. To change it, edit that
  project and download its theme again…", and Inflozo appears nowhere in it.
- Ghost Admin's theme list still shows the theme as `inflozo-field-notes`.

1. **Everything a person reads loses the name: the footer line, the README's credit, and the README's "built in Inflozo"
   sentence (reworded as above), plus the theme's translation files. The theme's name, its author line and the hidden mark
   stay as they are. (RECOMMENDED)**
2. Also rename the theme and its author for credits-off projects. This undoes both rulings above:
   - an already-shipped site gets a second theme in Ghost Admin;
   - the author line needs some email address, because Ghost's checker refuses a theme without one;
   - it is its own story.
3. Only the two places the Theme settings screen names: the footer line and the README's credit. The README's
   "built in Inflozo" sentence stays.

**Ruled: option 1 (owner, 2026-12-01) — R-306.** In his words: *"1, 1, 1"* — with credits off, every word a person reads loses the name (the
footer line, README's credit and its sentence as `README_PLAIN`, the locale files' `credit.*`); the theme's name, `author` and the
marker stay.

### Question 2 — Should the footer's "Built with Inflozo" link tell Google not to count it?

Every Free site will carry this link at the bottom of every page.

Google's spam policy lists "Widely distributed links in the footers or templates of various sites" as link spam. It says such
links are fine "as long as they are qualified with a rel="nofollow" or rel="sponsored" attribute value"
(developers.google.com/search/docs/essentials/spam-policies, read today). Ghost's own Casper theme uses a plain link
("Powered by Ghost", checked on our test site today).

**Example:** 500 Free sites, each with "Built with Inflozo" at the bottom. Visitors see and click the same link either way.
The only difference is whether Google counts those 500 links towards inflozo.com's ranking.

1. **Mark the link `nofollow`: Google does not count it and cannot treat it as link spam. (RECOMMENDED)**
2. A plain link, as Casper does. It may help inflozo.com rank, with the risk Google's policy names.

**Ruled: option 1 (owner, 2026-12-01) — R-307.** In his words: *"1, 1, 1"* — the footer's link is `rel="nofollow"`.

### Question 3 — The footer section's own Credits switch: build it with the first footer, Story 9.9?

The story also asks for the same switch inside the footer section's panel ("surfaced in context"). No footer design exists
yet, so there is nothing to put it on or test it with. The first footer arrives with Story 9.9 (Minimal Line).

**Example:** when you place Minimal Line in Story 9.9, its panel shows the switch, greyed on Free with the same sentence, and
turning it off there turns off this project's credit everywhere.

1. **Move that sentence word for word into Story 9.9 and Epic 9's list of moved items, so it is not lost (R-195). One note
   goes with it: the footer frames call the switch "Attribution" while Theme settings calls it "Credits", and 9.9 picks one
   name (R-170). (RECOMMENDED)**
2. Build it here against a stand-in footer. Its real test would still wait for 9.9.

**Ruled: option 1 (owner, 2026-12-01) — R-308.** In his words: *"1, 1, 1"* — Story 9.9's card and Epic 9's preamble carry the in-context switch
word for word, with the note that 9.9 picks one name for "Attribution" and "Credits" (R-170).

## Owner's manual test

**Before you start:** Deploy planted two new test accounts on your go (2026-12-01, about 11:31 AM your time).
- **`umngkmr+credits728@gmail.com`** is on **Pro**. Its project **"Credits test"** (`63f59d0e-ce42-4ca3-be5d-c082049988d2`) is linked to our test site
  `ghost6.inflozo.com`, with credits on.
- **`umngkmr+free728@gmail.com`** is on **Free**. Its project **"Free credits"** (`64b8b0bb-5698-4706-bfea-b7fae7405396`) has its credits switch stored **off**, as
  if it had been turned off while the account was Pro.

Nothing was uploaded to `ghost6.inflozo.com`: it still shows Casper. You sign in only as these two.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in and open the link that arrives. **Type:**
   `umngkmr+credits728@gmail.com`. **See:** Projects, with "Credits test".
2. **URL:** `https://app.inflozo.com/projects/63f59d0e-ce42-4ca3-be5d-c082049988d2/settings`. **Screen:** Theme settings.
   **See:** at the bottom of the left column, under a thin line, **Credits** and `Show "Built with Inflozo"` with "It appears
   twice: in your theme's footer, and in the README inside your downloaded zip." under it. Beside it is an orange switch, on.
   There is no Pro badge.
3. **URL:** `https://app.inflozo.com/projects/63f59d0e-ce42-4ca3-be5d-c082049988d2`. **Screen:** the editor. **Do:** press **Ship it** (top right). The
   window opens on the site: press **Run checks**. When the checks finish, press **Ship it**. This first time, the window then
   says it could not back up the site's live theme because no Staff Access Token is stored: press **Deploy without a snapshot**,
   and wait for the ship to finish. **Then:** open `https://ghost6.inflozo.com` in a new tab and scroll to the very bottom.
   **See:** a small grey line, centred, **Built with Inflozo**. Click it: inflozo.com opens.
4. **URL:** `https://app.inflozo.com/projects/63f59d0e-ce42-4ca3-be5d-c082049988d2/settings`. **Do:** press the Credits switch. **See:** "Saving…"
   for a moment and the switch off. Reload the page: it is still off.
5. **URL:** `https://app.inflozo.com/projects/63f59d0e-ce42-4ca3-be5d-c082049988d2`. **Do:** open **Ship it ▾** (the small arrow) → **Download theme**,
   then open the zip's `README.md`. **See:** its last section is "Changing this theme": "This theme was built from the project
   “Credits test”. To change it, edit that project and download its theme again…". There is no "Built with Inflozo" line, and the
   word Inflozo appears nowhere in the file.
6. **URL:** `https://app.inflozo.com/projects/63f59d0e-ce42-4ca3-be5d-c082049988d2`. **Do:** press **Ship it** again: **Run checks**, then **Ship it**
   (no snapshot question this time), and wait for it to finish. Then reload `https://ghost6.inflozo.com` and scroll to the bottom.
   **See:** no "Built with Inflozo".
7. **URL:** `https://app.inflozo.com/sign-in`. **Do:** sign out first. Sign in as **`umngkmr+free728@gmail.com`** (step 1's way).
   Open `https://app.inflozo.com/projects/64b8b0bb-5698-4706-bfea-b7fae7405396/settings`. **See:** the same Credits row in pale grey. Its switch is
   pale and **on** (even though this project's switch was stored off). Under it: **Credits stay on with the Free plan.** and a
   **Go Pro — $15/mo** link. Press the switch: nothing changes.
8. **URL:** `https://app.inflozo.com/projects/64b8b0bb-5698-4706-bfea-b7fae7405396`. **Do:** **Ship it ▾ → Download theme**, then open
   `README.md`. **See:** "This theme was built in Inflozo from the project “Free credits”…", and its last line is **Built with
   Inflozo — https://inflozo.com**.

**When you are done,** say so: the test site is still showing "Credits test". On your go, Claude puts Casper back on it and
deletes both test accounts.

## Owner's test findings

**Owner's test (owner, 2026-12-01): passed.** The owner replied *"All good. Go"* on the deployed site (`dpl_5rYTooT7xYFhCQMYd6HAJ8S7yVqx`,
`https://app.inflozo.com`). No findings.

**Steps 5 and 8 were not walked by the owner, and he ruled to record it as passed anyway** (asked in R-83's shape, 2026-12-01:
"2. Record passed anyway"). Neither project has an `exports` row or an export `deploy_jobs` row, and every Download theme writes
both. What those two steps check, README with credits off and README on Free, was walked on production by Review's walk 130
run 3 (130b and 130d, above).

**What production showed before the record.** GET-only reads, keys read in process by name: `SUPABASE_URL` and
`SUPABASE_SECRET_KEY` (the auth admin users, `projects`, `deploy_jobs`, `deploys`, `exports`), and `VERCEL_TOKEN`, `VERCEL_TEAM_ID`
and `VERCEL_PROJECT` (Vercel's request-logs rows for paths holding either project id; that endpoint caps each window, so a missing
row proves nothing). All times UTC, 2026-12-01; the plant ran at 06:01.
- **Step 1:** `umngkmr+credits728@gmail.com` signed in at 06:07:23, after the plant's own sign-in.
- **Step 3:** the editor's `/deploy` posts at 06:08:32–06:08:47 (Run checks, Ship it, Deploy without a snapshot). The ship job
  started 06:08:35 and is `done`.
- **Step 4:** "Credits test"'s `credit_enabled` became false at 06:09:22. Theme settings was re-read at 06:09:39–06:09:42 (the
  reload), and it is still false.
- **Step 6:** `/deploy` posts at 06:10:12 and 06:10:23. The second ship job started 06:10:14 and is `done`. Its `deploys` row is
  `live` as `inflozo-credits-test`; the first one's is `uploaded`.
- **Step 7:** `umngkmr+free728@gmail.com` signed in at 06:11:25 and opened "Free credits"' Theme settings at 06:11:33. Its
  `credit_enabled` is still false, unchanged since the plant (06:01:38): the press wrote nothing.
- **Step 8:** the Free editor opened at 06:11:27, but no download followed.
- **T1, before the put-back** (staff token, read only): `inflozo-credits-test` active, its home the Inflozo theme with no
  `site-credit`, which is step 6's state. `routes.yaml` was Ghost's own, 130 bytes.

**T1 put back on the owner's go** (`GHOST6_URL`, `GHOST6_STAFF_ACCESS_TOKEN`, through the product's `adminRequest`, a scratchpad
script):
- `casper` was activated (200) and `inflozo-credits-test` deleted (204).
- Read back: `casper*`, `racer`, `source`, `inflozo-ghost6`, the same list as at the plant's start. `routes.yaml` is still 130
  bytes, Ghost's own, so there was nothing to restore. The home shows "Powered by Ghost", with no Inflozo stylesheet and no
  `site-credit`.

**Both accounts deleted on the same go** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, a scratchpad script):
- The ships' two zips under `deploy-artifacts/63f59d0e-…/` were removed (200). The first pass's DELETE carried a JSON content
  type with no body and got 400; a second pass, without the content type, removed both. Nothing was under `…/live`, under "Free
  credits"' prefixes, or in `site-snapshots` (no snapshot was taken). 0 objects are left.
- `umngkmr+credits728@gmail.com` and `umngkmr+free728@gmail.com` were deleted through the Auth Admin API (200, 200). Their site
  record and keys, projects, deploys, jobs and entitlements went with them: 0 rows of each are left.
- Users went from 31 to 29 and projects from 24 to 22, the counts before the plant.

## Verification

**Commands:**
- `pnpm check` — expected: green, every new test included, and each seen red under its planted reversion.
- `pnpm keyboard` — expected: green. The Kit `Toggle` changed, and its existing callers must hold. A Chrome crash is
  another session's load; re-run alone.
- `cd tools/stress && npm install && node build.js && node gate.js theme` (Node 24) — expected: 0 errors / 0 warnings on both
  majors.
- `node tools/check-snapshots.mjs` — expected: green, with any regenerated pilot snapshot named in the Dev commit.
- `python3 tools/doc-audit.py --check` (twice) — expected: pass.
- After the Dev push: CI `check`, `rls`, `deploy` green and the deployment READY (`GITHUB_TOKEN`, `VERCEL_*` from
  `tools/probe/.env`).
- `T1_WRITES=1 node tools/probe/run-verify-editor.cjs --grep 130`, from a clean worktree at the deployed sha, on the owner's
  in-session go. Expected: step 130 all PASS against production Supabase, Vercel and T1.
  - **130 control:** before any ship, GET `https://ghost6.inflozo.com/` holds Casper's "Powered by Ghost", which proves
    the read is the live site.
  - **130a (Pro, plant's entitlement `pro_active`, restored after):**
    - Theme settings draws the row's words and an `aria-checked="true"` live switch.
    - The press shows "Saving…".
    - `projects.credit_enabled` becomes false, and stays off on reload.
  - **130b:** Download theme. In the zip:
    - README matches no `/inflozo/i` and its Changing this theme section is the `README_PLAIN` sentence;
    - `locales/en.json` has no `credit.` key;
    - `default.hbs` has no `site-credit`;
    - `textFailures(…, { credit: false })` is empty for every file.
  - **130c:** ship with credits off. T1's home has no `site-credit`. Switch on and ship again: T1's home holds
    `<footer class="site-credit">` with `<a href="https://inflozo.com" rel="nofollow">Built with Inflozo</a>`, after
    `</main>`, before Ghost's foot scripts.
  - **130d (Free, stored false):**
    - The switch is `aria-disabled` and `aria-checked="true"`, with the reason and `/billing` link.
    - A crafted `setCredits` `off` answers "Credits stay on with the Free plan." and the row is unchanged.
    - Download theme: README has `README_MARK` and ends with `credit.readme`; `locales/en.json` has the three `credit.*`
      keys; `default.hbs` has the footer block.
  - **After:** T1's active theme is casper again (staff token), and the entitlement rows are as planted.

### Dev results (2026-12-01)

**Real services hit at Dev (R-82):**
- **T1 `ghost6.inflozo.com`, read only, no key** — plain visitor GETs:
  - `/` answered 200, Casper's: "Powered by Ghost" present, no `site-credit`. That is step 130's control holding today.
  - `/package.json/` and `/locales/en.json/` answered 404. `/README.md` answered 301 to `/readme.md`, which is 404. So R-306's
    "Ghost serves none of the kept marks to visitors" still holds.
- **Ghost's `{{t}}` reading `locales/en.json`** is not re-run here. It is cited: MEASUREMENTS §80 (T1, 2026-10-15, Story 7.12)
  read `nav.more` as "More" from `en.json`, and a locale with no file of its own fell back to `en.json`. Step 130c reads it again
  for `credit.built_with`.
- **Supabase, Vercel, Resend, Dodo: none were hit at Dev.** The story sends no email and takes no payment. The production writes
  (two throwaway accounts, one made Pro by `SUPABASE_SECRET_KEY`, the switch pressed, two exports, two ships to T1 with
  `GHOST6_STAFF_ACCESS_TOKEN` putting Casper back) are walk step 130's. It runs from a clean worktree at the deployed sha on the
  owner's in-session go, at Review. CI and the deployment (`GITHUB_TOKEN`, `VERCEL_*`) are read after this push, at Review.

**Local gates, all run at Dev:**
- `pnpm check` (Node 24.18.1): exit 0, 0 failures.
  - **Ran:** every new 7.28 test, in `compile.test.ts` (4), `gate/locales.test.ts` (gscan 0/0 on both pins, credit on and
    off), `deploy-input.test.ts` (3), `plan.test.ts`, `settings.test.ts` (3), `greyed.test.ts` (2), and check-snapshots' 7.28 row.
  - **Seen red:** 17 planted reversions, one per new assertion, each red and restored byte for byte. This was done by the Dev
    subagent; the main session re-ran `pnpm check` afterwards and it was green.
- `pnpm keyboard`: 432 passed, exit 0 (the Dev subagent's run). The Kit `Toggle`'s existing callers hold. CI's keyboard job
  re-runs it on the push.
- The stress harness under Node 24, `node build.js && node gate.js theme` (re-run in the main session): Ghost 5.x via gscan
  4.49.7 and Ghost 6.x via gscan 6.4.2, each 0 errors / 0 warnings.
  - `npm install` was skipped because `tools/stress/node_modules` is root-owned and already installed.
  - The harness renders its own fixture theme through `@inflozo/section-runtime` and never calls `compileTheme`, so no credit is
    in it; gscan over a credited theme is `gate/locales.test.ts`' run on both pins. `tools/stress/` is untouched (Never).
    *(Corrected at Review: Dev's line said the harness compiles without `credit`.)*
- `node tools/check-snapshots.mjs`: PASS. **No pilot snapshot moved**: the snapshots are per-design partials, and the credit
  lives in `default.hbs`, README and `locales/`.
- `python3 tools/doc-audit.py --check`: PASS on two consecutive runs.
- `node --check tools/probe/run-verify-editor.cjs`: clean. Step 130 was written but not run.

**Matrix audit (every row → a check that ran in that state):**

| Row | Check |
|---|---|
| Free/on · Pro/on | `compile.test.ts` (7.28) credit on, plus `deploy-input` (free\|null\|pro × true → true) |
| Pro/off | `compile.test.ts` (7.28, R-306) credit off, plus `deploy-input` (pro_active × false → false) |
| Lapsed Pro | `deploy-input` (free × false → true); the page's `useOptimistic(creditShown(…))` (`settings.test.ts`); walk 52 and 130d draw it |
| Past due | `deploy-input` (pro_past_due × false → false); `plan.test.ts` |
| Visible footer placed | `compile.test.ts` (7.28) visible footer (`a3/` stand-in), with a hidden footer as the control |
| Entitlement read fails | `deploy-input` 7.28 infra throw: `compileInputOf` and `editsNow` both reject `infra: true` |
| Plan/switch changes after Run checks · compat after a credit change | `deploy-input` 7.28 fingerprint moves; `reads` carries `credit` (7.27c parity test) |
| Free posts "off" · bad value | `settings.test.ts` 7.28 writer shape: refused before `.update(`. Executed for real at walk 130d |
| Pro toggles | `settings.test.ts` 7.28 Free/Pro row: optimistic, `busy`, "Saving…", `alert`. Executed for real at walk 130a |
| Reading along | `settings.test.ts` 7.28: `<Credits>` inside the page's `ReadOnly` |
| Duplicate | `projects.test.ts` "duplicateProject carries every column the insert grant allows" (`credit_enabled` included), plus `creditShown('free', false)` |

### Review results (2026-12-01)

**The five layers.** Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor and the real-infra verifier ran over
`20b54c34..2b898b00`. The Acceptance Auditor found no acceptance criterion, frozen constraint or Never rule broken. Patched: the
credit-off guard on `credit.*` readers, the refusal sentence, R-297's two D6a sentences, the walk's 130a, 130d and capture, the
Run checks re-press, B12b on the first ship, the stress-harness line and a count in a test comment (Spec Change Log, Review).
Deferred: DW-419 to Story 12.4 and DW-420 to Story 15.1. Story 7.34's card carries the credit line as a band the canvas never
draws. Dismissed, each read at its call site:
- a visible footer's credit (Story 9.9's card owns it, R-308; no `a3/` design exists);
- a runtime check on `credit` (both callers pass it: `deploy-io.ts`, typed, and `pilot-theme.mjs`);
- the scans' credit-on default (recorded at Dev) and their exemption by line rather than by file (each file's own test pins
  place and count);
- `editsNow` throwing on a plan-read blip (`updatesOnBaseline` catches it, as for its seven other reads);
- `setCredits` not asking the lock (no settings writer does; R-192 is the page's);
- AD-28's Free-on-failure for display;
- a raw `credit_enabled` in `reads` (a harmless re-make);
- the plan lapsing with the page open (unreachable until 12.2);
- D6b's 9 px gaps (the Kit's 5/8 px, one greyed vocabulary);
- the sprint-status value (the Review convention: `in-progress` until Done);
- and wording nits.

**Real services, read only (the real-infra verifier, its keys read in-process, none printed):**
- **CI on the Dev head `2b898b00`:** `rls`, `check` (keyboard included) and `deploy` succeeded, and so did the Render matrix.
  Vercel `dpl_5wPkMJqCQmb5quXJpnpZAieR3nkm` is READY on it, aliased to `app.inflozo.com`. `GET /sign-in` answered 200; signed
  out, `/projects/<zero uuid>/settings` answered 307 (the control).
- **T1:** `/` is Casper's (Ghost 6.58, "Powered by Ghost" once, no `site-credit`). `/package.json/`, `/locales/en.json/`,
  `/readme.md` and `/default.hbs/` all answered 404. The controls: the live `/assets/built/screen.css` answered 200, and a
  missing asset 404.
- **Ghost 6.58.0's source (npm tarball, read only):** `{{t}}` looks up `"credit.built_with"` as one flat key from the active
  theme's `locales/en.json`, and prints the key itself when it is missing. That is why the new credit-off guard exists.
- **Production schema (R-99), through the pooler in a read-only transaction:**
  - `projects.credit_enabled` is boolean, not null, default true. `entitlements.state` holds the three values `planFor` reads.
  - `authenticated` has SELECT and UPDATE on `credit_enabled` and SELECT on `state`. RLS owner policies cover both tables, and
    no `projects` trigger reads `entitlements`.
  - The controls: no `credit_shown` column; `anon` has no UPDATE; `authenticated` has no UPDATE on `state`.
  - No deploy stores an `edits_sha256` yet, so hashing `credit` stales nothing today.

**Walk step 130 on production and T1** (on the owner's in-session go at each run; from a clean worktree at the deployed
`2b898b00`, a cut of steps 1–5 and 130; the walk's own patches from this Review applied to step 130 only):
- **Run 1: 1 FAIL, 50 PASS.**
  - The control, the fixture, 130a and 130b passed.
  - The first ship's Run checks press sent nothing. Vercel's request rows hold no `POST /projects/<id>/deploy` in the three
    minutes after it, while the editor's lock beats every 15 s.
  - T1 was put back, both accounts were deleted, and the counts came back.
- **Diagnostic run: 0 FAIL, 50 PASS.** The same steps, stopped right after Run checks, with nothing uploaded. The press posted
  `/deploy` and the job reached `awaiting_ship` within 15 s, at 0 errors and 1 warning (`page_switch_unused`).
- **Run 2: 1 FAIL, 50 PASS.** Run checks posted at once. The first Ship it then rested at B12b (`snapshot_needs_token`, 403 on
  `GET /ghost/api/admin/themes/`): the site's first upload archives its theme, and the fixture holds no token. This was the walk's
  own error. Nothing was uploaded.
- **Run 3: 0 FAIL, 55 PASS** (one retried editor load, a `stall` note; no re-press of Run checks was needed):
  - **130a:** D6a's row in the frame's words. With its post held, "Saving…" showed while the switch was `aria-busy` and
    `aria-disabled` (never `disabled`) and already off. Once the save answered it was off with the status empty; the row was false;
    a reload kept it off.
  - **130b:** Download theme with credits off. README has no `/inflozo/i` and its sentence is `README_PLAIN`; `en.json` has no
    `credit.` key; `default.hbs` has no `site-credit`; `textFailures(…, { credit: false })` is empty for every file.
  - **130c, shipped off (through Deploy without a snapshot):** live on T1 as `inflozo-credits-test`, the Inflozo theme serving,
    no `site-credit`.
  - **130c, switched on and shipped again:** T1's home holds `<footer class="site-credit">` with
    `<a href="https://inflozo.com" rel="nofollow">Built with Inflozo</a>`. The words are Ghost's `{{t}}` over `locales/en.json`.
    It sits after `</main>` with only Ghost's foot scripts after it, once.
  - **130d (Free, stored off):** the greyed switch is on (`aria-disabled`, `aria-checked="true"`, focusable), with "Credits stay
    on with the Free plan." and "Go Pro — $15/mo" linking `/billing`. A press posts nothing.
  - **130d, the replayed post:** 130a's post replayed for F answered the sentence as the action's own `text/x-component` reply,
    and the row stayed false.
  - **130d, Free's Download theme:** README's `README_MARK` sentence, ending with `Built with Inflozo — https://inflozo.com`; the
    three `credit.*` keys in the catalog's words; the footer block in `default.hbs`; the scan with the credit on clean.
  - **Finally:** the entitlement rows were as planted; T1 was put back with the staff token (Casper active, every uploaded
    `inflozo-` theme deleted, `routes.yaml` byte for byte, read back); no object was left; T1 was disconnected; both accounts were
    deleted; users 31 → 31, projects 24 → 24; zero CSP violations.
- **Step 52's re-expected Credits row is not run here.** Its reading, D6b's greyed row on a Free project, is the one 130d ran on F.
  The full walk runs it next.
- The Review head's own changes are R-297's two sentences, which the walk reads from the module, and the credit-off guard,
  which no shipped project reaches. So run 3 at the Dev head stands for them. Ghost 5's half is postponed to DW-326 (R-238).

**Local gates over the Review's patches:**
- `pnpm check` (Node 24.18.1): exit 0, with 0 failures in every package. check-snapshots passed.
- The new credit-off guard test was seen red with the guard planted out, and restored byte for byte.

### Deploy results (2026-12-01)

**Deployment: `dpl_5rYTooT7xYFhCQMYd6HAJ8S7yVqx`** (`inflozo-5fg44fcsq-umangkagathara.vercel.app`), READY, target production, built
from `9c787580` (the Review's head), aliased to `app.inflozo.com`, `inflozo.com` and `www.inflozo.com`.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT` (`v6/deployments`, `v13/deployments/{id}`), keys read into the
  command's environment, none printed. `https://app.inflozo.com/sign-in` and `https://inflozo.com/` answered 200.
- **CI on `9c787580`, green** (`GITHUB_TOKEN`, read only): run 46581045872 (`rls`, `check`, `deploy`), and the Render matrix
  46581045823.
- **Schema: none.** `projects.credit_enabled` has been on production since Story 1.2 (read at Review); `git log 20b54c34..9c787580
  -- supabase/` is empty, so there is nothing to apply and no RLS gate to re-run here.

**The owner's test plant, on his in-session go ("1. Go (RECOMMENDED)", up to 3 tries), run in the main session:**
- **How:** walk step 130 with `STEP130_PLANT=umngkmr+credits728@gmail.com,umngkmr+free728@gmail.com` and `T1_WRITES=1`, as a cut copy
  (steps 1–5, hand back, then 130, then the walk's `finally`). It ran from a clean detached worktree at `9c787580`, with
  `tools/probe/.env` linked in (never copied). The copy was never committed, and the worktree was removed after. The launcher read
  `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` in-process, and the step read its own `GHOST6_*` keys.
  The walk confirmed Vercel serving its HEAD before it started.
- **Run 1 of 3: 0 FAIL, 44 PASS**, no `stall` note.
  - **Start:** T1 was read with the staff token: `casper*`, `racer`, `source`, `inflozo-ghost6`; no `inflozo-credits-test*` theme and
    no binding of that name. The control held: T1's home is Casper's, with "Powered by Ghost", no Inflozo stylesheet and no credit
    line. The plant's guard found both addresses new (they were also checked, GET only, before the ask: users 29, neither present).
  - **Pro:** `umngkmr+credits728@gmail.com` was made Pro by the service key (`pro_active`, read back). It connected T1 through the
    wizard. "Credits test" (`63f59d0e-ce42-4ca3-be5d-c082049988d2`) was seeded and linked, credits stored on, its Safety net answered
    Not now and its Backup confirmed. Its theme name is `inflozo-credits-test`.
  - **Free:** `umngkmr+free728@gmail.com`, Free, holds "Free credits" (`64b8b0bb-5698-4706-bfea-b7fae7405396`), no site, credits
    stored off.
  - Zero CSP violations. The step-1 throwaways were deleted: users 29 → 31 and projects 22 → 24 (two each kept by the plant).
    **Nothing was uploaded to T1**, which still serves Casper.
- **Read back afterwards, GET only** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`; key columns printed only as held or not):
  - `umngkmr+credits728@gmail.com`: confirmed, entitlement `pro_active`. One project, "Credits test" (slug `credits-test`,
    `credit_enabled` true), linked to `https://ghost6.inflozo.com`: Ghost 6.58.0, capability `full`, healthy, not disconnected,
    Admin and Content keys held, no staff token, Safety net declined and Backup confirmed. No deploy job.
  - `umngkmr+free728@gmail.com`: confirmed, entitlement `free`. One project, "Free credits" (slug `free-credits`, no site,
    `credit_enabled` false). No deploy job.
- **Owed after the owner's test, on his go:** T1 put back on Casper with `GHOST6_STAFF_ACCESS_TOKEN` (the `inflozo-credits-test`
  theme his ships upload deleted, `routes.yaml` checked), then both accounts deleted, their site record and keys with them.
- **The owner's test (R-80): pending.**
