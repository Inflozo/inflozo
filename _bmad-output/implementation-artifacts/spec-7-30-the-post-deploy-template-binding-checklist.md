---
title: 'Story 7.30 — The post-deploy template-binding checklist'
type: 'feature'
created: '2026-12-01'
status: 'in-progress'
baseline_commit: '2589b339e8e6e5b95983bab50132899291291970'
owner_test: pending
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-17-uploading-routes-yaml-and-the-guided-fallback.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-18a-the-deploy-wizard.md']
---

## In plain English

After this story, when you ship a theme that carries templates of your own (the ones you make in Routes & Templates, and
later the Signup, Signin and Member home pages), the success screen keeps its confetti and adds a card, "Point a Ghost page at
each template". It lists each template by the exact name Ghost will show in its Template dropdown and by its file name, shows a
small sketch of that dropdown, and opens your site's Pages in Ghost in one click. The card says plainly that Inflozo cannot see
whether you picked a template on a page. You tick each one off yourself, your ticks are kept, and the card can be opened again
from the Template switcher in the editor and from your site's card on Sites. If you have not looked at it a day after shipping,
a note waits for you in your notifications. The bell that shows notifications is Story 13.4's.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-I6 exists only as text and two unused database tables:
- A designed custom template compiles to `custom-{name}.hbs` and gets no route. It reaches a page only when someone picks it
  from the **Template** dropdown in Ghost's page editor. Nothing in the product says so.
- The schema already holds `deploys.emitted_custom_templates` (commented "FR-I6's post-deploy checklist reads this") and
  `template_binding_checklist (deploy_id, user_id, filename, marked_done_at)`, with the client allowed to update
  `marked_done_at` only. No code writes or reads either one.
- `deployed_template_names` (FR-I3's "a name this project has already deployed can never be reused", enforced by
  `guard_custom_template_name`) has no writer either, so the refusal 7.16a built never fires (**DW-423**, found at this Create;
  given to this story because its write is the same moment and the same list).

Today a deploy can emit a `custom-*.hbs` only from a Routes Manager template: one that is designed, or one that a route names
(`compile.ts:811-818`). The membership canvases emit nothing until Story 10.100 places the first Members Pages design.

**Approach:** The compile records every `custom-*.hbs` it ships in `deploys.emitted_custom_templates`. It writes one
`template_binding_checklist` row for each of those files that no route names (Question 1). Each row carries the newest tick the
user gave that file on the same site, because Ghost keeps a page's template choice by filename across theme swaps.

One client component draws B19 as corrected and is mounted in three places:
- the deploy wizard's Live ending, below the routing ending, while any row is unticked (Question 2);
- a dialog opened from a new "Template checklist" row in the Template switcher;
- a disclosure at the foot of the site card on Sites.

A tick updates that file's rows on every deploy to that site. Mounting the card stamps the deploy `binding_opened_at`.
`prune-artifacts` (E7's own nightly job) gains a fourth pass. It raises one `deploy` notification for a live deploy whose
checklist is unopened and unticked a day after it went live, claimed once through `binding_nudged_at`. The two new columns are
this story's migration, which is pushed first as `Schema` (R-99).

**No question is open.** The owner ruled both option 1 on 2026-12-01 ("1, 1"), which is what this spec planned. Every value the
rulings decide sits in one table, Design Notes § What the two questions decide:
- **R-312 (Question 1):** only the templates no route shows go on the checklist.
- **R-313 (Question 2):** ticks carry over, and the Live ending shows the card only while something is unticked.

## Boundaries & Constraints

**Always:**
- **The frame is `B Missing Surfaces.dc.html` B19 · MEMBERSHIP PAGE BINDING, as corrected 2026-09-04** (EXPERIENCE A7 item 1).
  Draw it with the same components, layout, colour and density:
  - the 15px title and the intro line;
  - three numbered 19px discs;
  - step 1's chip: the file in mono, a 1px rule, "Ghost shows it as **{label}**";
  - the "We can't see whether you did this" box;
  - the checklist rows: an 18px box, a 600 label and a mono filename at the right;
  - the 272px "WHAT YOU WILL SEE IN GHOST" sketch of Ghost's page settings with the Template dropdown open;
  - the footer line with **Open Ghost pages**.

  Two departures from the frame's fixture:
  - **The words come from the deploy.** R-129 makes the first membership row `custom-signup.hbs` "Signup", not the frame's
    `custom-membership.hbs` "Membership". Steps 1 and 2 name the first checklist row.
  - **The layout follows the card's width.** At a card width of 640px or more, the sketch sits right of the steps, as the
    frame draws it. Narrower, for example in the 520px wizard or on a phone, the sketch drops below the steps. This is a
    container query, extrapolated from the frame (R-74).
- **The label is Ghost's.** Each row's label is `ghostLabel(file)` (`packages/section-runtime/src/routes.ts:647`, gscan's
  `generateName`, MEASUREMENTS §15e): `custom-member-home.hbs` reads "Member Home", even where the switcher's canvas name says
  "Member home". The card names the dropdown's option, so it uses the dropdown's word. The intro, step 2 and the sketch use the
  same label.
- **It is a checklist the user marks.** Inflozo never claims a binding is done. The box is a native checkbox, and nothing ticks
  one on the user's behalf. The words "We can't see whether you did this" and "Ghost doesn't tell us which template a page
  picked, so tick it off yourself when it's done." appear verbatim, always.
- **It is never a modal in front of the confetti.** On the Live ending it is inline content after the routing ending and before
  **View site** and **Done**. Confetti and the title are unchanged. On D2e/D2f (uploaded, not live), no card is drawn: Ghost
  lists only the **active** theme's templates (`customTemplates` reads `activeTheme`, 6.58.0's admin bundle). The rows wait
  for the deploy to go live, and Re-activate's Live ending draws them.
- **A deploy with no checklist file never shows the card**, the switcher row or the site-card disclosure. This covers every
  starter's first deploy. The confetti stays clean.
- **"Open Ghost pages"** opens `{sites.url}/ghost/#/pages/` in a new tab, with `(opens in a new tab)` read to screen readers. It
  is built by `adminAt` with a new `pages` anchor (`apps/web/lib/paywall.ts:122`). Read in source on both majors (Design Notes §
  Ghost, read in source).
- **One words list** (R-170): `BINDING_WORDS` in `apps/web/lib/template-binding.ts`. The short name is **Template checklist**,
  used for the switcher row, the site-card disclosure and the notification. The card's heading is the frame's sentence.
- **Ticks follow the site.** `markBinding` sets or clears `marked_done_at` on the user's rows for that file across every deploy
  to that site, on the user's own session (the column grant and RLS decide). A failed write turns the box back and says
  `BINDING_WORDS.saveFailed`. The row is `aria-busy` while its write runs (R-98).
- **"Opened" means drawn in front of the user.** `sawBinding(deployId)` stamps `deploys.binding_opened_at` where it is null,
  filtered to the session's user. It runs once per mount, from any of the three hosts. A failed stamp is logged and never shown.
- **The nudge is a row, never an email** (FR-P2). Its kind is `deploy`, with no new enum value (7.20b's precedent). Its `data`
  is validated by `bindingNudgeData` (zod, declared beside its words, AD-25), and its link is `/sites`. The claim is a
  compare-and-set on `binding_nudged_at` **before** the insert (`orphan-rule.ts:223-280`'s pattern). An insert that fails
  after the claim is logged and never retried: a missed nudge is better than two.
- **Service-role writers stay on the allow-list** (`apps/web/server-wiring.test.ts:229-250`):
  - the compile's rows (`DEPLOY_IO`);
  - the sweep (`SWEEP_ROUTE`);
  - `sawBinding`, which lives in the editor's `actions.ts` (`EDITOR_ACTIONS`). The Sites host imports it from there.

**Ask First:**
- A new cron route, or a fourth host for the card. AD-33's set is closed, and 7.17's B16 needed the owner for any other place.
- Any wording that implies Inflozo saw or verified a binding.
- Anything that changes `notification_kind`.

**Never:**
- No notifications bell, feed or badge. That is Story 13.4's, which renders these rows.
- No email.
- No `page-{slug}.hbs`, and no route emitted for a checklist file (FR-I1, FR-I5).
- Never create, read or change a Ghost page. Pages belong to the user's writers, as the frame's footer says.
- No badge saying a binding matched (the deleted MATCHED badge).
- No checklist for an export (Download theme): no site, no rows.
- No change to the wizard's endings other than this card.
- No FR-N4 docs page. The docs site is Epic 14's.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| One step left | Ship it goes live. The theme ships `custom-long-read.hbs` and `custom-landing.hbs`, and no route names either. | The compile writes `emitted_custom_templates` with both files and two unticked rows. The Live ending draws confetti, the title and chips, then B19 with both rows. `binding_opened_at` is set. | A failed row write is logged. The deploy still succeeds and shows no card. |
| No custom template | The theme ships no `custom-*.hbs`. | `emitted_custom_templates` is `{}` and no rows are written. No card, no switcher row and no site-card disclosure. The Live ending is unchanged. | — |
| Only routed | The only custom file is named by a route. | `emitted_custom_templates` lists it, but it gets no row and there is no card (Q1 opt 1). | — |
| Deploy only | D2f: uploaded, not activated. | The rows are written, but no card shows on D2f. Re-activate's Live ending draws it. | — |
| Ticked before | The user ticked `custom-long-read.hbs` on this site's v3. v4 ships it again. | v4's row carries v3's `marked_done_at`. If every row is ticked, the Live ending shows no card (Q2 opt 1). The switcher row stays, with no count, and the disclosure is closed. | — |
| New template | v5 adds `custom-gallery.hbs` beside the two ticked ones. | The card shows all three: two ticked and Gallery unticked. | — |
| Tick / untick | The box is pressed. | `marked_done_at` is set (or cleared) on that file's rows on every deploy to the site. The box flips at once, and the row is `aria-busy` until the write lands. | A failure turns the box back and says `saveFailed` (polite live region). |
| Rolled back | Roll back to v3 after ticking on v4. | v3's rows read the latest ticks, because the tick wrote every deploy's row. | — |
| Dropped template | v6 no longer emits `custom-landing.hbs`. | It is not listed, because only the live deploy's rows are read. | — |
| Another's deploy | `sawBinding` or `markBinding` is called with another account's deploy id. | Nothing changes, because of the user filter and RLS. | The call answers `ok: false`, with no detail. |
| Nudge due | A live deploy, the site's newest live one. Some row is unticked. `binding_opened_at` and `binding_nudged_at` are null. `activated_at` is more than 24 h ago. | One `notifications` row: kind `deploy`, title `nudgeTitle(host)`, body `nudgeBody(labels)`, link `/sites`, `data` `{event:'template_binding', deploy_id, site_id, project_id}`. `binding_nudged_at` is set. | A claim lost to a parallel run means no insert. An insert error after the claim is logged and not retried. |
| Nudge not due | The checklist was opened, or every row is ticked, or the deploy is not the site's newest live one, or it went live under 24 h ago, or it was already nudged. | No row is written. | — |
| Name reuse (DW-423) | Ghost accepted an upload that emitted `custom-long-read.hbs`. | `deployed_template_names (project_id, filename)` gets the row (`on conflict do nothing`). A new template named "Long Read" in that project is refused with 7.16a's collision sentence. | A failed insert is logged and is never the job's failure, like `freeze`. |

</frozen-after-approval>

## Code Map

**Database (the Schema phase, R-99)**
- `supabase/migrations/20260904120000_complete_schema.sql:445` -- `deploys.emitted_custom_templates text[] not null default '{}'`.
  It already exists and nothing writes it.
- `:487-494` -- `template_binding_checklist`, PK `(deploy_id, filename)`.
  - The owner reads it (`:861-868`) and marks it (`tbc_owner_mark`, `:878-880`).
  - The grant is `update (marked_done_at)` only (`:1259-1261`).
  - `supabase/tests/rls.sql:260-266, :608` prove that `filename` stays the server's.
- `:292-300, :1316-1348` -- `deployed_template_names`: append-only, with `filename` frozen, plus the
  `guard_custom_template_name` trigger on `custom_templates` insert and rename.
- `:673-693, :896-900, :1114-1118` -- `notifications` and `notification_kind` (`deploy` exists). Only the service role inserts.
- `supabase/migrations/20261130120000_deploys_edits_sha256.sql` + commit `8bde4634` -- the newest Schema precedent. It touches
  seven files, listed in Tasks. Header: Story, reason, grants, "Pushed ALONE, before the code (R-99)", "RE-RUNNABLE".
  `add column if not exists`, `comment on`, `notify pgrst, 'reload schema'`.
- `_bmad-output/planning-artifacts/architecture/architecture-Inflozo-2026-08-19/SCHEMA.sql:492-549` (deploys) and `RLS-TEST.sql`
  -- the cumulative picture and the gate. `supabase/tests/rls.sql` must be byte-identical to `RLS-TEST.sql`.

**Compile and ship (server)**
- `apps/web/server/deploy/run.ts:520-562` -- the compile.
  - `read.input.routed` (the custom files a route names, from `project-input.ts:379`) is in hand here.
  - `preflightFacts(theme)` is at `:432-443`.
  - The stored-artefact `patch` (`:557`) is where `emitted_custom_templates` joins.
  - The checklist rows are written beside the patch.
  - A blocked compile (`:544`) writes neither. Ship it's stale re-make passes through the same code, so the rows are replaced.
- `run.ts:860-872` -- `shipHeld`, the upload Ghost accepted, where `io.freeze` runs. `deployed_template_names` is written here
  from the deploy's `emitted_custom_templates`, in `freeze`'s logged-never-fatal shape.
- `apps/web/server/deploy/deploy-io.ts` -- the io the two writes go through (`DEPLOY_IO`, already service role).
- `run.ts:1116-1140` -- the job view (`DeployView`, `lib/deploy.ts:1145-1167`). It gains
  `binding: { deployId, rows: {file, label, done}[], offered: string[] } | null`, read for the job's `deploy_id`.
- `packages/library/src/vocabulary.ts:134` -- `CUSTOM_TARGET_RE`, which picks the `custom-*.hbs` out of `theme.files`.
  `:151` is `MEMBERSHIP_FILES`.
- `packages/section-runtime/src/routes.ts:647` -- `ghostLabel(file)`. `routedOf` is at `:682`. `apps/web/lib/connect-rule.ts:140`
  is a different `ghostLabel` (a version label), so don't import it.

**The card and its three hosts (client)**
- `apps/web/components/editor/deploy-wizard.tsx:1674-1725` -- the `live` const. The card goes after the routing ending
  (`:1700-1710`) and before the View site / Done row. Here are the `RoutesFallback` mount (`w-full text-left`) to copy and
  `Confetti` (`:335-364`).
- `deploy-wizard.tsx:2287-2306` -- `GateBox`, D1d's native 18px checkbox. Lift it to `components/kit/check-box.tsx`, because a
  second surface now needs it, and repoint D1d.
- `apps/web/components/editor/template-switcher.tsx` -- `memo` (`:113`), so data arrives as a new `binding` prop. The tail rows
  are "New template" (`:317-331`) and "Manage routes" (`:334-348`). `CountBadge` is imported at `:9` and used at `:199`.
  `BarMenuRow` is in `components/editor/bar-menu.tsx:59-75`.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/read.ts:369-385` -- the R-264 (a) read: the site's newest activated
  `live` deploy, any project. Add `id, emitted_custom_templates` to its select. When its `project_id` is this project, read
  that deploy's checklist rows on the user's session.
- `projects/[id]/(editor)/editor.tsx:6046` -- the switcher's only mount. The dialog is mounted beside it.
- `apps/web/components/kit/dialog.ts` -- `wideSheet` (`:47`) for the shape. B19 needs `w-[700px] max-w-[calc(100vw-76px)]`.
- `apps/web/app/(app)/app/(authed)/sites/(list)/page.tsx:261-303` -- the Sites read (the site select and the `linking` map). It
  adds each site's newest live deploy and its rows on the user's session.
- `apps/web/app/(app)/app/(authed)/sites/site-notices.tsx:155-231` -- the early-return condition (`:164`) and the B16 draw
  (`:231`). The disclosure is the last block, and it joins the early return. DW-57 puts notice blocks here.
- `apps/web/lib/paywall.ts:122-126` -- `AdminAnchor` / `adminAt`. Add `pages`, which yields `/ghost/#/pages/`, and cite it in the
  header comment beside the others.

**The nudge (cron)**
- `apps/web/lib/artifact-sweep.ts` -- the pure loop over injected deps. `BATCH` is 200, `BUDGET_MS`, each item in its own `try`,
  and the header "THREE PASSES" becomes four.
- `apps/web/app/api/cron/prune-artifacts/route.ts` -- builds the deps. `collect` is at `:48-65`.
- `apps/web/lib/orphan-rule.ts:223-280` -- the claim-before-send pattern.
- `apps/web/server/site-health.ts:264-288` and `lib/health-rule.ts:60-70` -- the one notification writer, and a payload zod
  declared for E13's reader.
- `apps/web/artifact-sweep.test.ts`, `apps/web/purge.test.ts:337-401` -- the cron tests. No new `CRON_PATH`.

**Ghost (read in source at this Create, Design Notes)**
- 6.58.0: `core/built/admin/assets/ghost-ba408063a5922b458b4a8f216cf23251.js`.
- 5.130.6: `core/built/admin/assets/ghost-060c0f303364be7ed22510336af44764.js`.

## Tasks & Acceptance

**Schema (pushed alone first, R-99; applied to production by hand through `SUPABASE_DB_POOLER_URL` on the owner's in-session go):**
- [x] `supabase/migrations/20261201120000_template_binding.sql` *(Dev: applied to production through the pooler on the owner's
  in-session go, 2026-12-01 — `deploys` 25 → 27 columns, both `timestamptz`, nullable, no default, commented, `authenticated`
  INSERT/UPDATE false on both)* -- add `deploys.binding_opened_at timestamptz` and
  `deploys.binding_nudged_at timestamptz`, both nullable, server-written (AD-8, no grant), each with a `comment on`. Use
  7.27c's header and body shape.
- [x] `SCHEMA.sql`, `RLS-TEST.sql`, `supabase/tests/rls.sql` -- mirror the columns. *(Dev: the gate green with `PASS (7.30)` on
  both databases; the control — the migration moved aside and `SCHEMA.sql` at HEAD — exited 3 at the F3 list, `column
  "binding_opened_at" of relation "deploys" does not exist`.)*
  - Both columns join the server-only column list (`rls.sql:604-610`).
  - Add a 7.30 block asserting type, nullability and comment text, and that `authenticated` cannot update either column.
  - Commit with the spec, `sprint-status.yaml` and the board, as `Story 7.30 - Schema - …`.

**Execution:**
- [x] `apps/web/lib/template-binding.ts` (new) -- the pure module: *(Dev: as listed, plus `emittedOf`, `bindingOf` (null with no
  row) and `andList`; `bindingRows(rows, emitted)` takes the deploy's emitted list, so the rows keep the compile's order — Long Read
  before Landing, as the owner's test reads them; `NUDGE_AFTER_MS` is the day.)*
  - `BINDING_WORDS` (Design Notes § Words);
  - `checklistFiles(templates, routed)`: the `custom-*.hbs` files no route names, in compile order;
  - `bindingRows(rows)`, which turns rows into `{file, label: ghostLabel(file), done}`;
  - `offered(emitted)`: the sketch's labels, Default then every emitted label, alphabetical;
  - `showOnLive(rows)` (Q2);
  - `bindingNudgeData` (zod);
  - `nudgeDue(candidate, now)`.
  Unit-test every I/O row it decides in `apps/web/template-binding.test.ts`.
- [x] `apps/web/server/deploy/run.ts`, `deploy-io.ts` -- at the stored artefact: *(Dev: `DeployIo` gains `checklist`,
  `checklistRows` and `deployedNames`; the carry is one read over the user's rows on deploys to the site (`deploys!inner(site_id)`),
  then this deploy's rows deleted and written; a stale re-make's reset empties `emitted_custom_templates`; `DEPLOY_COLUMNS` reads it
  back for the names write. Six `deploy-run.test.ts` rows, each with its control.)*
  - `emitted_custom_templates` joins the patch;
  - the rows for `checklistFiles(theme files, read.input.routed)` are upserted, each carrying the newest non-null
    `marked_done_at` among the user's rows for that file on deploys to the same site;
  - rows for files no longer emitted are deleted, for the stale re-make;
  - no rows for an export.
  At `shipHeld`, after `freeze`: `deployed_template_names` is upserted from `emitted_custom_templates`, with `twice`, logged and
  never fatal (DW-423). Add the job view's `binding`. Tests sit beside `run.test.ts`'s: rows written, carried, replaced, none
  for routed or export, and the names row written at acceptance only.
- [x] `apps/web/components/kit/check-box.tsx` (new, lifted from `GateBox`) and `deploy-wizard.tsx` -- D1d uses the Kit's box
  unchanged. The Live ending mounts `BindingChecklist` when `showOnLive(view.binding.rows)`. *(Dev: `labelledBy` optional — B19's box is named by its
  row's `<label>` — and `className` carries D1d's `mt-[2px]`, so D1d draws as before)*
- [x] `apps/web/components/binding-checklist.tsx` (new, client) -- B19: *(Dev: the sketch's open dropdown casts the frame's
  `0 4px 16px rgba(28,27,26,.12)` (`B Missing Surfaces.dc.html:1880`), which no token held, so `DESIGN.md` gains `elevation.sketch-menu`
  and `globals.css` its `--shadow-sketch-menu` twin — `tokens.test.ts` holds both. The main session's matrix audit added: the
  rules lifted into `markWith`/`sawWith` (unit-tested; the actions keep only their reads and writes); the card's writes injectable,
  the harness's `harnessMark`/`harnessSaw` and `x-inflozo-harness-binding` (`open | one | done`); the Live ending's tick told to the
  editor's overlay (`onBindingMarked`), since production re-reads the page before it; and six `pnpm keyboard` journeys (the Live
  ending's parts and place, its three controls, Space held and refused, the container query at 520 and 700, the switcher's row,
  count, dialog and focus return, one stamp per mount, and the owner's steps 6 → 7). Pass 4 reads newest first.)*
  - the parts listed under Always, with the container query;
  - each row a `<label>` around the Kit box;
  - optimistic ticks through `markBinding`, `aria-busy`, and `saveFailed` in a polite region;
  - `sawBinding` once on mount;
  - the sketch as `role="img"` with an `aria-label` naming the dropdown and its options.
- [x] `projects/[id]/(editor)/actions.ts` -- `markBinding({deployId, file, done})`, on the session client, writes every row for
  `file` whose deploy is on that deploy's site. `sawBinding(deployId)`, on the service role, filters `user_id` to the session
  user and only fills a null.
- [x] `projects/[id]/(editor)/read.ts`, `editor.tsx`, `template-switcher.tsx` -- read the live deploy's rows. *(Dev: the rows ride the
  R-264 (a) read as an embed, so no second query. The row's glyph is Tabler `list-check` — R-171 gives every switcher row a Tabler
  glyph, as 7.16a's `route` — emitted from `tabler.json`. Opening the modal dialog hides the menu, so focus returns to the row by
  reopening the menu on it (`reopenOnChecklist`). The editor lays its own ticks over the read, so the count and a reopened dialog
  follow a tick at once.)* The switcher gains
  "Template checklist" after "Manage routes", with `CountBadge` for unticked rows (none at 0), shown only when this project's
  deploy is live on the linked site and has rows. Pressing it opens the card in a 700px dialog with a Close button. Focus goes
  to the dialog, and back to the row on close.
- [x] `sites/(list)/page.tsx`, `sites/site-notices.tsx` -- read each site's newest live deploy and its rows. *(Dev: one read of the
  user's live deploys, newest activation first, with the rows embedded. A closed disclosure still mounts the card, so it stamps
  "opened" — only when every row is ticked, where no nudge is owed.)* Draw a native
  `<details>`, whose summary is `BINDING_WORDS.name` and `progress(done, n)`, `open` while any row is unticked, holding the
  card. It joins the early return.
- [x] `apps/web/lib/paywall.ts` -- the `pages` anchor and its read-in-source comment. *(Dev: read again in both admin builds,
  MEASUREMENTS §95.)*
- [x] `apps/web/lib/artifact-sweep.ts`, `app/api/cron/prune-artifacts/route.ts` -- pass 4. *(Dev: deps `unopened`, `facts` (null for
  a gone or disconnected site), `claim`, `notify`; `SweepTotals` gains `nudged`; the route test holds the four queries.)*
  - Candidates: live, activated, non-empty `emitted_custom_templates`, both stamps null, `activated_at` before now minus a day.
  - For each candidate, re-check it is the site's newest live deploy, read its rows and apply `nudgeDue`, then claim and insert.
  - Tests in `artifact-sweep.test.ts` cover every nudge row of the matrix, plus a lost claim and an insert failing after the
    claim.
- [x] `apps/web/server-wiring.test.ts` -- no new service-role file. *(Dev: none moved; R-213's list names `markBinding` and
  `sawBinding` with `{ ok: false }`.)* If Dev moves `sawBinding`, the new file joins the list with
  its reason.
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 131, with its `STEP131_PLANT`. *(Dev: written and `node --check`ed only — never
  run; its T1 and production writes wait for the owner's in-session go in the main session. (f)'s control ships "Bare test" in
  "Binding test"'s place on the same site. The main session's review: `STEP131_PLANT` seeds "Binding test" alone, as the owner's
  test names it — "Bare test" is the walk's control only.)* It runs on production after the Dev
  deploy, on the owner's in-session go for T1 writes. It plants a Free `+alias` account connected to T1, plus a project with two
  designed unrouted templates and one routed one, and then:
  - ships it and asserts the Live ending's card (two rows, not the routed one);
  - ticks one and reloads;
  - checks the switcher row's count and the Sites disclosure;
  - re-ships with all ticked and asserts no card;
  - controls: a project with no custom template shows nothing;
  - restores T1 and deletes the plant.
- [x] Docs: *(Dev: all four; DW-423 is `done`.)*
  - `ARCHITECTURE-SPINE.md` AD-33: a dated sub-rule saying that E7's artifact job carries FR-I6's one nudge as its fourth pass,
    with no new cron.
  - `MEASUREMENTS.md`: a new § recording Design Notes § Ghost, read in source, plus what the walk saw on T1.
  - `deferred-work.md` DW-423: resolved by this story's Dev.
  - `epic-7-context.md`: a sub-bullet.

**Acceptance Criteria:**
- Given a deploy whose theme ships one or more checklist files, when it goes live, then the Live ending keeps its confetti and
  title and ends on B19, which names each file, its exact Ghost label, the click path and **Open Ghost pages**. It is not a
  modal, and no press is needed to reach the confetti.
- Given the card in any host, when it is compared with `B Missing Surfaces.dc.html` B19 as corrected, then it **matches the
  frame**: same components, layout, colours and density, with the deploy's words in the fixture's place. Below a 640px card
  width, the sketch sits under the steps.
- Given the card, when it is read, then "We can't see whether you did this" and its sentence are present. No word claims Inflozo
  saw a binding, and no box is ticked unless the user ticked it.
- Given a deploy that emitted no checklist file, when it goes live, then no card, switcher row or site-card disclosure appears
  anywhere.
- Given a ticked row, when the editor or Sites is reloaded on another device, then it is still ticked. Unticking clears it in the
  same way.
- Given the switcher on a project whose live deploy has rows, when "Template checklist" is pressed, then the card opens in a
  dialog, and focus returns to the row when it closes. Given the Sites page, then the site card's disclosure holds the same card.
- Given a live deploy that is unopened with an unticked row a day after it went live, when `prune-artifacts` runs, then exactly
  one `deploy` notification is written for it, and no run after that writes another.
- Given an upload Ghost accepted, when its emitted custom templates are read, then each is in `deployed_template_names`, and
  7.16a's naming step refuses that name in the project (DW-423).

## Spec Change Log

## Design Notes

### What the two questions decide (R-312, R-313 — owner, 2026-12-01; one table, so a later change touches only these rows)

| Value | Ruled (option 1 of each) | Declined (option 2) |
| --- | --- | --- |
| Checklist files (Q1) | `custom-*.hbs` shipped, minus `read.input.routed` | every `custom-*.hbs` shipped |
| Live ending shows the card (Q2) | `showOnLive` = some row is unticked | some row exists |
| Switcher row / disclosure | whenever the live deploy has rows (both options) | same |

### Words (`BINDING_WORDS`, one list — R-170)

- `name`: "Template checklist"
- `title`: "Point a Ghost page at each template" (the frame)
- `intro(labels)`: "You designed {A}, {B} and {C}. Ghost lets you pick each one on a page from its Template dropdown — so the last
  step happens in Ghost, not here." With one label: "You designed {A}. Ghost lets you pick it on a page from its Template dropdown
  — so the last step happens in Ghost, not here."
- `step1`: "Ship this template. It arrives in Ghost as a page template." and the chip "Ghost shows it as {label}" (the frame)
- `step2(label)`: "In Ghost, open a page, open its Settings, and pick {label} from the Template dropdown." The frame's sentence
  gains "open its Settings": the AC asks for the click path, and Ghost's sidebar toggle is titled "Settings" on both majors.
- `step3`: "That's it — Ghost remembers your choice on that page, even if you rename or re-slug it later." (the frame)
- `cantSee`: "We can't see whether you did this" · "Ghost doesn't tell us which template a page picked, so tick it off yourself
  when it's done." (the frame, verbatim)
- `sketch`: "WHAT YOU WILL SEE IN GHOST" · "Ghost · Page settings" · "Template" · "Default" · "Every template we ship is listed
  here by the name we give it."
- `footer`: "We cannot create the Ghost page for you — page content belongs to your writers." · `open`: "Open Ghost pages"
- `progress(done, n)`: "{done} of {n} done" · `saveFailed`: "That tick didn't save. Try again."
- `nudgeTitle(host)`: "One step left on {host}" · `nudgeBody(labels)`: "Pick {labels} from the Template dropdown in Ghost. We
  can't see whether you did this, so tick each one off yourself."

### Ghost, read in source (standing rule 1). The owner's test executes it on T1. The Ghost 5 half is DW-326's (R-238)

- **Admin route.** Both 6.58.0 and 5.130.6 declare `this.route("pages")` in the admin router, with `locationType:
  "trailing-hash"` (`core/built/admin/index.html`). The Pages list is therefore `{site}/ghost/#/pages/`.
- **The Template select.** It is labelled "Template" and sits in the post settings menu. It is rendered only `if customTemplates`.
  Its options are `activeTheme.customTemplates` by `name`, so only the active theme's templates are offered. The menu opens from
  the editor's `settings-menu-toggle` button, `title="Settings"`. This holds on both majors.
- **"Open Ghost pages" goes to the list, not `#/editor/page`.** The frame's button names the list. Step 2 says "open a page", and a
  link into a blank editor would start a page, which the footer says we never do.

### Routine calls

1. **The rows are written at the stored artefact, not at Ghost's acceptance.** `read.input.routed` exists only at the compile.
   A row for a deploy that never ships is never read, because every host reads a live deploy.
2. **Ticks carry by site and filename,** because Ghost stores the choice on the page row by filename and keeps it across theme
   swaps (EXPERIENCE F6). `markBinding` writes every row for the file on that site, so rollback and Re-activate read the same tick.
3. **"Opened" is the card drawn in front of the user,** stamped from all three hosts. On the Live ending this is nearly every
   ship, so the nudge catches the ending nobody saw: a closed tab, a lost connection, or Story 7.31's closable wizard.
4. **The nudge's clock is `activated_at`.** The checklist means nothing until the theme is active. A nightly pass lands it between
   one and two days after.
5. **The fourth pass rides `prune-artifacts`,** E7's own nightly job, because AD-33's set is closed.
6. **The site card uses a disclosure, not B16's always-open card.** B19 is 700px with a sketch, and a done checklist need not fill
   every visit, so it stays closed once all rows are ticked.
7. **The sketch lists every emitted label, routed ones included,** because Ghost's real dropdown does. The selected row is step
   2's label.
8. **DW-423 is built here.** The write is one upsert at the same moment, from the same list. It is safe: only `routes`-kind rows
   pass through `custom_templates` (`routes/actions.ts:151, :422`), and membership canvases are never inserted there.

## Questions for the owner

### Question 1 — Which of your templates go on the checklist?

In Routes & Templates you can make templates of your own. Some you also give an address with a route, for example "show Long
Read at /longreads/". Ghost then shows that template at that address by itself, and nobody has to pick anything. The others
have no route. They appear on your site only when someone opens a page in Ghost and picks them from its Template dropdown. Ghost
lists both kinds in that dropdown.

**Example:** you made "Landing" (no route) and "Archive" (shown at /archive/ by a route). You ship.

1. **Only the templates no route shows.** The checklist lists "Landing". "Archive" already works at /archive/, so you are not
   asked to put it on a page. Ghost's sketch on the card still shows both, because Ghost's own dropdown does.
   **(RECOMMENDED)**
2. **Every template you made, as the story card words it ("each emitted template").** The checklist lists both, and asks you to
   pick "Archive" on a page, which it does not need.

**Ruled: option 1 (owner, 2026-12-01).** R-312.

### Question 2 — After you have ticked everything, does the checklist come back when you ship again?

Ghost remembers which template a page uses, even when you ship a new version of your theme. So your ticks carry over from one
ship to the next. That part is not a choice: it follows from how Ghost works. The question is only what the success screen shows
when every template is already ticked.

**Example:** last week you ticked "Long Read" and "Landing". Today you change a colour and ship again.

1. **Plain success screen with confetti, and no checklist.** It comes back only when a ship brings a template you have not ticked
   yet, for example a new "Gallery". Then it lists all three, with your two old ticks kept. You can always open it from the
   Template switcher and from your site's card. **(RECOMMENDED)**
2. **Show the checklist on every ship that has your own templates,** even when everything on it is ticked.

**Ruled: option 1 (owner, 2026-12-01).** R-313.

## Owner's manual test

**Before you start:** after this story deploys, on your go, Deploy plants a test account. Its sign-in, project id and the
deployed URL are filled in here at Deploy.
- **`umngkmr+binding730@gmail.com`**, on Free, connected to our test site `ghost6.inflozo.com`.
- Its project, **"Binding test"**, has two templates of its own, **Long Read** and **Landing**. Each has one section, and no route
  shows either.
- Nothing is uploaded to `ghost6.inflozo.com` yet, so it shows Casper.

Use a laptop at full width. You also need to sign in to Ghost Admin on `ghost6.inflozo.com` (your own login).

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in, then open the link that arrives. **Type:**
   `umngkmr+binding730@gmail.com`. **See:** Projects, with "Binding test".
2. **URL:** `https://app.inflozo.com/projects/<project id>`. **Screen:** the editor. **Do:** open the Template switcher (top
   centre). **See:** Long Read and Landing under "FROM ROUTES & TEMPLATES". There is no "Template checklist" row yet, because
   nothing has been shipped.
3. **Same page. Do:**
   1. Press **Ship it**, then **Run checks**, then **Ship it**.
   2. When asked about backing up the live theme, press **Deploy without a snapshot**, and wait.

   **See:**
   - Confetti, "Live! Your site just got gorgeous." and, below it on the same screen (not a pop-up), the card **Point a Ghost page
     at each template**.
   - "You designed Long Read and Landing…".
   - Step 1 with `custom-long-read.hbs` | "Ghost shows it as **Long Read**".
   - Step 2: "In Ghost, open a page, open its Settings, and pick Long Read from the Template dropdown."
   - The box **We can't see whether you did this**.
   - Two unticked rows: **Long Read** `custom-long-read.hbs` and **Landing** `custom-landing.hbs`.
   - The sketch "WHAT YOU WILL SEE IN GHOST" (under the steps, since the window is narrow).
   - At the bottom, **Open Ghost pages**.
4. **Same screen. Do:** press **Open Ghost pages**. **See:** a new tab on `https://ghost6.inflozo.com/ghost/#/pages/`, the Pages
   list in Ghost (sign in to Ghost first if it asks).
5. **In that Ghost tab. Do:**
   1. Press **New page** and type the title. **Type:** `Binding test page`.
   2. Open the page's **Settings** (the sidebar button in the editor). In **Template**, pick **Long Read**.
   3. Publish the page, then open it on the site.

   **See:**
   - The Template dropdown lists Default, then Landing and Long Read.
   - The published page shows the section you placed on Long Read in Inflozo.
6. **Back in the Inflozo tab. Do:** tick **Long Read**, then press **Done**. **See:** the box fills dark with a white tick and the
   row's words go grey, at once. The window closes.
7. **URL:** `https://app.inflozo.com/projects/<project id>`. **Do:** open the Template switcher. **See:** a last row **Template
   checklist** with **1** beside it. Press it. **See:** the same card in a window, with Long Read ticked and Landing not. Close
   it, reload the page, and open it again: still ticked.
8. **URL:** `https://app.inflozo.com/sites`. **Screen:** Sites. **See:** on the `ghost6.inflozo.com` card, at the bottom, an
   open **Template checklist** with "1 of 2 done" and the same card. **Do:** tick **Landing**, then reload. **See:** the line
   reads "2 of 2 done" and is closed. Open it: both are ticked.
9. **URL:** `https://app.inflozo.com/projects/<project id>`. **Do:** ship again: **Ship it**, then **Run checks**, then **Ship
   it**. **See:** confetti and "Live!…" with **no** checklist card (Question 2, option 1). The switcher's "Template checklist"
   row is still there, with no number.

**When you are done,** say so. On your go, Claude:
- deletes "Binding test page" in Ghost;
- puts Casper back on `ghost6.inflozo.com`;
- deletes the test account.

The one-day reminder is not shown anywhere yet, because the notifications bell is Story 13.4's. Claude checks its row on
production instead (Verification).

## Verification

**Commands:**
- `pnpm check` -- expected: green. This includes `template-binding.test.ts`, `artifact-sweep.test.ts`'s pass 4,
  `run.test.ts`'s row writes, `server-wiring.test.ts`, `busy.test.ts` and `purge.test.ts`'s cron list, which is unchanged.
- `bash supabase/tests/run-rls-gate.sh` -- expected: green, with the 7.30 block passing. **Control:** withhold the migration and
  the gate goes red (exit 3).
- `python3 tools/doc-audit.py --check` -- expected: green (run twice).

**Real infrastructure (R-82; T1 only, R-238; T1 writes on the owner's in-session go):**
- **Supabase (production, pooler):**
  - Before Dev's push, `\d deploys` shows both columns after the hand apply.
  - After walk 131, read back:
    - the plant's deploys' `emitted_custom_templates`;
    - the checklist rows (two, not the routed file), with `marked_done_at` after the tick;
    - `deployed_template_names` holding the shipped files;
    - `binding_opened_at` set.
- **The nudge on production:**
  - Set a planted deploy's `binding_opened_at` to null and its `activated_at` 25 h back (service role, by key name).
  - Call `https://inflozo.com/api/cron/prune-artifacts` with `Authorization: Bearer $CRON_SECRET`: exactly one `deploy`
    notification for that deploy, with `data` parsing under `bindingNudgeData`.
  - Call it again: still one.
  - **Controls:** an opened deploy, and a deploy with every row ticked, get none.
- **T1 `ghost6.inflozo.com`** (walk 131, staff token for the read-backs):
  - the active theme lists both custom templates;
  - `/ghost/#/pages/` answers with the admin;
  - T1 is restored to `casper` with the plant's theme deleted, and `routes.yaml` is byte-identical.
- **Vercel:** the Dev and Review heads are READY, with CI's check, rls, deploy and the matrix green.

**Dev results (2026-12-01).** What the Dev run executed, and against what:
- **Supabase production** (`SUPABASE_DB_POOLER_URL`, `postgres` from `apps/web`, the key read inside the process; the owner's
  in-session go):
  - before the apply: `deploys` had 25 columns and no `binding_*` one;
  - the apply: `20261201120000_template_binding.sql` in one transaction;
  - read back: 27 columns; `binding_opened_at` and `binding_nudged_at` are both `timestamp with time zone`, nullable, with no default
    and their comment; `authenticated` has INSERT and UPDATE false on both.
- **The RLS gate** (`bash supabase/tests/run-rls-gate.sh`, postgres:17): exit 0, `PASS (7.30)` on both databases. **Control:** with the
  migration moved aside and `SCHEMA.sql` at HEAD, it exits 3 at the F3 list (`column "binding_opened_at" of relation "deploys" does not exist`).
- **GitHub Actions and Vercel** (`GITHUB_TOKEN`; `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`) for the Schema head `01feb37f`:
  CI's check, rls and deploy are green, the Render matrix is green, and `dpl_GPJ9rZQFB7AqEQPPQLVrosrXfihb` is READY. The Dev head is
  read at Review.
- **Ghost source** (registry.npmjs.org, `ghost-6.58.0.tgz` and `ghost-5.130.6.tgz`, read-only): MEASUREMENTS §95.
- **Not touched in Dev:**
  - **T1:** walk 131 is written and `node --check`ed. It runs after the Dev deploy, on the owner's in-session go.
  - **Resend and Dodo:** the story sends no email (FR-P2) and bills nothing.
- **Local gates on the final tree, run by the main session:**
  - `pnpm check`: exit 0 (apps/web 1326/1326).
  - `bash tools/keyboard/run-keyboard-gate.sh --grep "7\.30 ·" --repeat-each 3`: 18/18.
  - The implementation subagent's whole `pnpm keyboard`, its final run: 439/439.
  - `python3 tools/doc-audit.py --check`: green.

**The matrix, row by row, mapped to a check that ran (step-03's audit):**

| Row | Covered by |
|---|---|
| One step left | `deploy-run.test.ts` 7.30 "Pre-flight records every custom template…" and "Ship it: … the Live ending's view carries the checklist"; journey "7.30 · B19 on the Live ending" (place, parts, one "opened" stamp); error column: "a checklist write that fails twice is logged…" |
| No custom template | `template-binding.test.ts` "a deploy with no checklist row has no binding at all"; journeys "the CONTROLS" (`binding: null`) and "the switcher's CONTROLS" |
| Only routed | `template-binding.test.ts` "R-312 …"; `deploy-run.test.ts` "Pre-flight records … the routed one has none" |
| Deploy only | `deploy-run.test.ts` "Deploy only: … no checklist until Re-activate"; journey "the CONTROLS" (D2f with rows in the view) |
| Ticked before | `deploy-run.test.ts` "a tick carries to the next deploy…"; `template-binding.test.ts` "R-313 …"; journeys "the CONTROLS" (every row ticked) and "the switcher's CONTROLS" (no count) |
| New template | `deploy-run.test.ts` "a tick carries … a new template arrives unticked beside it" |
| Tick / untick | `template-binding.test.ts` `markWith` rows (every deploy to the site, untick to null, a refused update is logged); journey "a tick from the keyboard" (held → `aria-busy`, 500 → turns back, `saveFailed` polite); journey "a tick on the Live ending reaches the switcher" |
| Rolled back | `template-binding.test.ts` `markWith` "three deploys to the site … the older two included" |
| Dropped template | `deploy-run.test.ts` "… a stale re-make replaces the rows with what it now ships"; `bindingRows` reads one deploy's rows |
| Another's deploy | `template-binding.test.ts` `markWith` "a deploy the session cannot read" and `sawWith` "another account's"; the floor is RLS (`rls.sql`'s `tbc_owner_mark` block) |
| Nudge due | `artifact-sweep.test.ts` "pass 4 (FR-I6): … exactly one deploy notification … claimed before the insert" (and its second run writing none) |
| Nudge not due | `artifact-sweep.test.ts` "pass 4: not due — …" (each condition its own control); `template-binding.test.ts` `nudgeDue` |
| Name reuse (DW-423) | `deploy-run.test.ts` "Ship it: the emitted files join deployed_template_names at the upload Ghost accepts"; 7.16a's refusal is `templateName`'s `deployed` (unchanged) over the database guard |

The rows that only production can execute stay owed to Review, as planned above: walk 131 (Sites' disclosure included) and the
production cron call.

