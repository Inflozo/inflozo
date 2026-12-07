---
title: 'Story 7.30 — The post-deploy template-binding checklist'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '2589b339e8e6e5b95983bab50132899291291970'
owner_test: passed
review_loop_iteration: 1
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
    `custom-membership.hbs` "Membership". Steps 1 and 2 name the first checklist row. *(R-315, owner, 2026-12-01, at Review: the
    first row still unticked, else the first — and the sketch's choice with them.)*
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
  before Landing, as the owner's test reads them *(corrected at Review, 2026-12-01: the compile emits a theme's files by name, so
  walk 131's production read-back was archive, landing, long-read and the card drew Landing first; the owner's test now says so)*; `NUDGE_AFTER_MS` is the day.)*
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
  never fatal (DW-423). Add the job view's `binding`. Tests sit beside `run.test.ts`'s *(in `deploy-run.test.ts`)*: rows written, carried, replaced, none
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

- **2026-12-01, Review — five layers, patches applied, none of them a frozen decision moved:**
  - **The notification names the checklist** (`nudgeBody`: "…so tick each one off in your Template checklist."): the Always line
    says the short name is used for the notification (R-170), and the Words list had not.
  - **The switcher's count says what it shows:** the badge's digit is the rows still unticked, and its screen-reader words were
    `progress` ("0 of 2 done" beside a "2"); they are `left(n)`, "2 left to tick" (`CARD_WORDS.count`'s way).
  - **The nudge is built and parsed BEFORE the claim** (`artifact-sweep.ts`): a payload AD-25 refused used to spend the claim, so
    the one nudge was lost for good. Tested, with the control.
  - **Pass 4 reads only deploys with an unticked row** (`template_binding_checklist!inner` with `marked_done_at is null`): an
    all-ticked re-ship (R-313 draws no card, so nothing stamps it opened) and a routed-only deploy were candidates every night for
    ever and could fill `BATCH` ahead of a due one. And the nudge names the rows in the card's order (`bindingRows` over the
    deploy's emitted list), where it read them in no order.
  - **`markWith` refuses a deploy that holds no row for the file** even when the site's other deploys do: it answered ok over the
    siblings' rows while the one named stayed as it was. Tested.
  - **A tick that lands clears an earlier failure's "That tick didn't save."**, and a write that throws is logged.
  - **The Sites disclosure's progress follows a tick made in it** (`BindingDisclosure`, in the card's client file): it read "1 of 2
    done" above two ticked boxes until a reload. It still opens as the page read it, and never shuts under the user's hand.
  - **The switcher's dialog closes for good when a re-read takes the checklist away**, so a later checklist never pops one open.
  - **Source pins for what the fakes stand in for** (`template-binding.test.ts`, `artifact-sweep.test.ts`): the site filter on a
    tick and on a carried tick, a re-make clearing only its own rows, `DEPLOY_COLUMNS` reading back `emitted_custom_templates`,
    `read.ts`' "this project's live deploy", the Sites early return, and the cron's newest-live and row reads.
  - **Walk 131, from its two production runs:** Deploy without a snapshot is pressed only once it is live, and again if nothing was
    sent (run 1: the press landed while it still read `aria-disabled` and sent nothing for five minutes); the rows are expected in
    the compile's order, which is by file name — Landing before Long Read (run 2's read-back) — and Ghost's theme list names a
    template by its file WITHOUT `.hbs`, with its label beside it (run 2, T1). The owner's test step 3 now reads Landing first.
  - **Words that were wrong:** the owner's test said the sketch drops "since the window is narrow" (it is the wizard that is
    narrow); `restoreTemplate`'s comment said the deployed-name refusal was "a sentence, not a path" (DW-423 makes it a path,
    Question 3); the cron route and its test said "three passes". MEASUREMENTS §95 records the dropdown's order, read in source.
  - **Deferred:** the Sites read reads the user's whole live history (every activation stays `live`), marked `ponytail:` with its
    upgrade; deploys before this story wrote no names and are not backfilled before launch (DW-423's note).

- **2026-12-01, Review — Questions 3 and 4 ruled option 1 by the owner ("1, 1"), built:**
  - **R-314 — a shipped template's delete says so and has no Undo** (`routes-manager.tsx`, `ROUTES_WORDS.shippedGoes`): for a file
    in `deployed_template_names` the confirm always opens — even for a template neither routed nor designed — and reads "Long Read
    has shipped. Deleting it can't be undone, and its name can't be used again." with what else it removes after it; the delete
    then sets no Undo. A template that never shipped keeps its Undo. `restoreTemplate`'s server refusal stands as the floor.
    `routes.test.ts` holds the four sentences and the page's wiring; the owner's test gains step 10.
  - **R-315 — the card's example is the first row still unticked, else the first** (`binding-checklist.tsx`): step 1's chip, step
    2's label and the sketch's choice. The journeys check both halves (the `one` fixture names Landing, the `done` fixture Long
    Read); the owner's test step 7 says it. The frozen "Steps 1 and 2 name the first checklist row" carries the dated note.
  - **Gates:** `pnpm check` exit 0 (apps/web 1329/1329); `run-keyboard-gate.sh --grep "7\.30 ·|7\.16"` 11/11. **Control:** with the
    example put back to `rows[0]`, the switcher journey failed ("Expected substring: custom-landing.hbs", received Long Read's chip);
    restored, green. Both rulings deploy with this push; walk 131 checks neither, so the owner's steps 7 and 10 are their run on
    production.

## Design Notes

### What the two questions decide (R-312, R-313 — owner, 2026-12-01; one table, so a later change touches only these rows)

| Value | Ruled (option 1 of each) | Declined (option 2) |
| --- | --- | --- |
| Checklist files (Q1) | `custom-*.hbs` shipped, minus `read.input.routed` | every `custom-*.hbs` shipped |
| Live ending shows the card (Q2) | `showOnLive` = some row is unticked | some row exists |
| Switcher row / disclosure | whenever the live deploy has rows (both options) | same |
| Steps 1–2 and the sketch's choice (Review Q4, **R-315**) | the first row still unticked, else the first | always the first row |
| A shipped template's delete (Review Q3, **R-314**, Routes Manager) | says it can't be undone and the name can't come back; no Undo | Undo restores it (a Schema change) |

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
- `left(n)`: "{n} left to tick" — the switcher's amber count, said; the digit counts the unticked rows, so its words do too *(Review,
  2026-12-01: the badge said `progress`, so a screen reader heard "0 of 2 done" beside a "2")*
- `nudgeTitle(host)`: "One step left on {host}" · `nudgeBody(labels)`: "Pick {labels} from the Template dropdown in Ghost. We
  can't see whether you did this, so tick each one off in your Template checklist." *(Review, 2026-12-01: the Always line says the
  notification uses the short name, R-170; this said "…tick each one off yourself.")*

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
   *(Review, 2026-12-01: `:422` is `restoreTemplate`, the Undo of a template's delete, so the refusal now reaches the Undo of a
   SHIPPED template's delete — Question 3.)*
9. **A tick is not an edit (R-192)** *(Review, 2026-12-01).* R-192 disables every control that would edit the project in a tab
   reading along. A tick edits no project: it is the user's own note about their Ghost site, made on Sites with no lock at all, so
   the switcher dialog's boxes stay live in a reading tab, as the site card's do.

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

### Question 3 — You delete a template that has already shipped, then press Undo. What should happen? *(Review, 2026-12-01)*

This story finally records which of your templates have shipped, so a new template can never take an old one's file name (a Ghost
page may still point at it). That record now also catches Undo, because Undo puts the template back under the same name.

**Example:** you shipped "Long Read". In Routes & Templates you delete it. The warning says "Its design goes with it. Undo brings it
back." You press Undo, and Inflozo refuses: "custom-long-read.hbs was already published by this project, so Ghost may still have
pages using it." The design is gone for good.

1. **Say so before the delete, and offer no Undo.** For a shipped template only, the warning reads: "Long Read has shipped. Deleting
   it can't be undone, and its name can't be used again." No Undo button afterwards. A template that never shipped keeps its Undo.
   No database change. **(RECOMMENDED)**
2. **Undo brings it back.** It is the same template under the same file name, so any Ghost page using it is unharmed. This needs a
   database change first (its own Schema push), so the record can tell "the same template coming back" from "a new template taking
   the name".
3. **Leave it as it is:** the warning promises Undo, and Undo then refuses.

**Ruled: option 1 (owner, 2026-12-01).** R-314.

### Question 4 — Which template should the card use as its example in steps 1 and 2? *(Review, 2026-12-01)*

The card's steps show one template as the example: step 1's file chip, step 2's "pick Landing from the Template dropdown", and the
template shown as chosen in the small sketch of Ghost. Today that is always the first template on the list, even one you have
already ticked.

**Example:** last week you ticked "Landing" and "Long Read". Today's ship adds "Gallery", so the success screen shows the card again.
Its step 2 still says "pick Landing", the one you already did, and never names Gallery.

1. **The first one you have not ticked yet** — here "Gallery". When every row is ticked (in the Template switcher or on Sites), the
   first one on the list. **(RECOMMENDED)**
2. **Always the first one on the list,** as the spec says now.

**Ruled: option 1 (owner, 2026-12-01).** R-315.

## Owner's manual test

**Before you start:** Deploy planted a new test account on your go (2026-12-01, about 10:41 PM your time). The story is live
as `dpl_BGEukEovo8pWLVx89RjQ1GyWBbeu` on `app.inflozo.com`.
- **`umngkmr+binding730b@gmail.com`**, on Free, connected to our test site `ghost6.inflozo.com`. *(Not `binding730`: that address
  was already made by a sign-in at 10:09 PM, before the plant, and is empty. You chose a new address, option 1.)*
- Its project, **"Binding test"** (`99ae378a-cacf-4ddb-803e-d8225ebbad02`), has two templates of its own, **Long Read** and **Landing**. Each has one section, and no route
  shows either.
- Nothing is uploaded to `ghost6.inflozo.com` yet, so it shows Casper.

Use a laptop at full width. You also need to sign in to Ghost Admin on `ghost6.inflozo.com` (your own login).

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in, then open the link that arrives. **Type:**
   `umngkmr+binding730b@gmail.com`. **See:** Projects, with "Binding test".
2. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02`. **Screen:** the editor. **Do:** open the Template switcher (top
   centre). **See:** Long Read and Landing under "FROM ROUTES & TEMPLATES". There is no "Template checklist" row yet, because
   nothing has been shipped.
3. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02` (the same editor). **Do:**
   1. Press **Ship it**, then **Run checks**, then **Ship it**.
   2. When asked about backing up the live theme, press **Deploy without a snapshot**, and wait.

   **See:**
   - Confetti, "Live! Your site just got gorgeous." and, below it on the same screen (not a pop-up), the card **Point a Ghost page
     at each template**.
   - "You designed Landing and Long Read…" (the card lists them by file name, A to Z, as the theme ships them).
   - Step 1 with `custom-landing.hbs` | "Ghost shows it as **Landing**".
   - Step 2: "In Ghost, open a page, open its Settings, and pick Landing from the Template dropdown."
   - The box **We can't see whether you did this**.
   - Two unticked rows: **Landing** `custom-landing.hbs` and **Long Read** `custom-long-read.hbs`.
   - The sketch "WHAT YOU WILL SEE IN GHOST" (under the steps, because the wizard is narrow, whatever your window).
   - At the bottom, **Open Ghost pages**.
4. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02` (the same success screen). **Do:** press **Open Ghost pages**. **See:** a new tab on `https://ghost6.inflozo.com/ghost/#/pages/`, the Pages
   list in Ghost (sign in to Ghost first if it asks).
5. **URL:** `https://ghost6.inflozo.com/ghost/#/pages/` (the Ghost tab step 4 opened). **Do:**
   1. Press **New page** and type the title. **Type:** `Binding test page`.
   2. Open the page's **Settings** (the sidebar button in the editor). In **Template**, pick **Long Read**.
   3. Publish the page, then open it on the site.

   **See:**
   - The Template dropdown lists Default, then Landing and Long Read.
   - The published page shows the section you placed on Long Read in Inflozo.
6. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02` (back in the Inflozo tab, still on the success screen). **Do:** tick **Long Read**, then press **Done**. **See:** the box fills dark with a white tick and the
   row's words go grey, at once. The window closes.
7. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02`. **Do:** open the Template switcher. **See:** a last row **Template
   checklist** with **1** beside it. Press it. **See:** the same card in a window, with Long Read ticked and Landing not, and
   step 2 now says "…and pick Landing from the Template dropdown." (the one left, R-315). Close it, reload the page, and open it
   again: still ticked.
8. **URL:** `https://app.inflozo.com/sites`. **Screen:** Sites. **See:** on the `ghost6.inflozo.com` card, at the bottom, an
   open **Template checklist** with "1 of 2 done" and the same card. **Do:** tick **Landing**, then reload. **See:** the line
   reads "2 of 2 done" and is closed. Open it: both are ticked.
9. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02`. **Do:** ship again: **Ship it**, then **Run checks**, then **Ship
   it**. **See:** confetti and "Live!…" with **no** checklist card (Question 2, option 1). The switcher's "Template checklist"
   row is still there, with no number.
10. **URL:** `https://app.inflozo.com/projects/99ae378a-cacf-4ddb-803e-d8225ebbad02/routes`. **Screen:** Routes & Templates. **Do:** on Long Read's row,
    press its **⋯** menu, then **Delete**. **See:** "Delete Long Read?" and "Long Read has shipped. Deleting it can't be undone, and
    its name can't be used again. Its design goes with it." (R-314). **Do:** press **Delete**. **See:** Long Read leaves the list,
    and no Undo appears. **Do:** press **+ New template** and type `Long Read`. **See:** it is refused: "custom-long-read.hbs was
    already published by this project, so Ghost may still have pages using it."

**When you are done,** say so. On your go, Claude:
- deletes "Binding test page" in Ghost;
- puts Casper back on `ghost6.inflozo.com`;
- deletes the test account, and the empty `umngkmr+binding730@gmail.com` with it.

The one-day reminder is not shown anywhere yet, because the notifications bell is Story 13.4's. Claude checks its row on
production instead (Verification).

## Owner's test findings

**Owner's test (owner, recorded 2026-12-07): passed.** The owner replied *"passed"* on the deployed site
(`dpl_BGEukEovo8pWLVx89RjQ1GyWBbeu`, `https://app.inflozo.com`). No findings.

**What the test site and production showed** (the public pages at the record; then, on the owner's clean-up go, GET-only reads of T1 with
`GHOST6_STAFF_ACCESS_TOKEN` and of production with `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, keys read in process, before anything was
deleted). All times UTC, 2026-12-01; the plant ran at about 17:11.
- **Step 1:** `umngkmr+binding730b@gmail.com` signed in at 17:24:18.
- **Step 3:** the first ship started 17:25:11 and is `done` (1.0.0); its two checklist rows were there.
- **Step 5:** "Binding test page" was published at 17:27:21 with `custom-long-read` picked in Ghost, and showed the Three Up section.
- **Step 6:** Long Read ticked at 17:28:24, 14 seconds after a second ship started (17:28:10, 2.0.0, `done`), one more than the steps ask.
- **Step 8:** Landing ticked at 17:29:40.
- **Step 9:** the last ship started 17:30:04 and is `live` (3.0.0), carrying both ticks (R-313).
- **Step 10:** Long Read is gone from the project's templates, and `deployed_template_names` still holds `custom-long-read.hbs`.
- Steps 2, 4 and 7 write nothing.

**Cleaned up on the owner's go** (2026-12-07, *"1"*: clean up everything), scratchpad scripts:
- **T1:** "Binding test page" deleted (204, now 404), `casper` activated (200), `inflozo-binding-test` deleted (204). Read back:
  `casper*`, `racer`, `source`, `inflozo-ghost6`, the plant's starting list. `routes.yaml` is still 130 bytes, so nothing to restore.
- **Production:** the ships' three zips under `deploy-artifacts/99ae378a-…/` removed (200 each, 0 left), then
  `umngkmr+binding730b@gmail.com` and `umngkmr+binding730@gmail.com` deleted through the Auth Admin API (200, 200). 0 projects, sites,
  deploys, jobs, checklist rows, template names or entitlements of either are left. Users 31 to 29, projects 23 to 22.

## Verification

**Commands:**
- `pnpm check` -- expected: green. This includes `template-binding.test.ts`, `artifact-sweep.test.ts`'s pass 4,
  `run.test.ts`'s row writes *(they live in `deploy-run.test.ts`)*, `server-wiring.test.ts`, `busy.test.ts` and `purge.test.ts`'s cron
  list, which is unchanged.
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


### Review results (2026-12-01)

**The five layers.** Blind Hunter, Edge Case Hunter, Verification Gap and the Acceptance Auditor ran over `2589b339..5291a83d`; the
real-infra layer ran in the main session (T1 and production writes are the main session's, on the owner's in-session go). The
Acceptance Auditor found no acceptance criterion, frozen constraint or Never rule broken, and B19 matched value by value with the two
departures the spec names. Patched: the list in Spec Change Log, Review. **Two questions for the owner** (Questions 3 and 4). Deferred:
the Sites read's whole live history (`ponytail:`) and the pre-7.30 names (DW-423's note). Dismissed, each read at its call site:
- step 1's "Ship this template" on a post-ship card (the frame's words, the spec's Words list);
- the intro and step 2 built in JSX rather than through `intro()`/`step2()` (the journeys assert the drawn text equals both);
- the "opened" stamp from a Sites card below the fold (the spec's "drawn", from all three hosts; the nudge links to Sites itself);
- the switcher dialog reopening the menu on close (the spec's "focus back to the row", and the row lives in the menu);
- a read-only tab's live boxes (routine call 9: a tick edits no project, and Sites has no lock);
- rows that can never be rebuilt after a twice-failed write (the I/O matrix's own "no card");
- the editor's tick overlay outliving a cross-tab untick until a reload (it exists for the post-ship re-read, which the race favours);
- a failed checklist embed also hiding the Deploy-only block (the server re-checks, `uploadOnlyRefused`);
- the owner's plant carrying no routed template (walk 131 proves R-312 on T1);
- the dropped-template warning (EXPERIENCE F6's Empty Template Warning, D5f, built by Story 7.3);
- the tick glyph and `ink` for the frame's #3A3835 (the Kit's box lifted unchanged, as the spec says; B16's precedent);
- a 600 ms wait in one journey, and the duplicate dialog class string.

**CI and Vercel on the Dev head `5291a83d`** (`GITHUB_TOKEN`, `VERCEL_*`, read in-process): CI's `rls`, `check` and `deploy`
succeeded and the Render matrix succeeded; `dpl_28UE7SjV8fjJsWeNufKuiRmKYTrF` READY on it.

**Walk 131 on production and T1** (the owner's in-session go for at most two runs; a clean worktree at the deployed `5291a83d`, a cut
of steps 1–5 and 131, `T1_WRITES=1`; keys read in-process by name):
- **Run 1: 1 FAIL, 45 PASS.** The start control (T1 on `casper`, no `inflozo-binding-test*`/`inflozo-bare-test*` theme or binding)
  and the fixture passed. The first ship rested at B12b (`snapshot_needs_token`, as planned), and the walk's press of **Deploy without
  a snapshot** sent nothing: Vercel's request rows hold the Run checks and Ship it POSTs (15:09:37Z, 15:09:46Z, both 202) and then
  only lock beats for five minutes. The button still read `aria-disabled` from Ship it's own press. Patched in the walk. `finally`
  put T1 back (`casper` active, the run's themes deleted, `routes.yaml` 130 → 130 bytes) and deleted the account (users 31 → 31).
- **Run 2: 4 FAIL, 50 PASS — every failure the walk's own expectation, every fact the spec claims held:**
  - 131a, read back on production: `emitted_custom_templates` = archive, landing, long-read; two checklist rows (not the routed
    Archive), unticked; `binding_opened_at` set; `deployed_template_names` holding all three (DW-423). So production's schema carries
    both new columns and the three tables are written (R-99).
  - 131a, the Live ending: confetti and "Live! Your site just got gorgeous.", B19 inline (no modal), before Done, its title and "We
    can't see whether you did this", two unticked rows and **Open Ghost pages** at `https://ghost6.inflozo.com/ghost/#/pages/`,
    `target="_blank"`, " (opens in a new tab)" said. FAILED on the order only: the rows read **Landing, Long Read** — the compile emits
    a theme's files by name — where the walk (and the owner's test) expected Long Read first.
  - 131a, T1 with the staff token: `inflozo-binding-test` active, its templates `custom-archive`, `custom-landing`,
    `custom-long-read`; `/ghost/` answered 200 with the admin. FAILED because Ghost names a template by its file WITHOUT `.hbs`.
  - 131b PASSED: the tick held mid-write was `aria-busy` and flipped at once; released, `marked_done_at` set.
  - 131c: the switcher's last row "Template checklist" with count 1; B19 in a 700px dialog with focus on it, Long Read ticked and
    Landing not; Escape returned focus to the row. FAILED on the row order only.
  - 131d: T1's Sites card ended on an OPEN disclosure "1 of 2 done"; Landing ticked there and reloaded: closed, "2 of 2 done", both
    ticked. FAILED on the row order only.
  - 131e PASSED: re-shipped with both ticked, the Live ending had no card (R-313), the new deploy's rows carried both ticks, and the
    switcher's row stayed with no count. 131f PASSED (the control): "Bare test" shipped live with no card, no switcher row, no
    disclosure on T1's Sites card, and nothing emitted.
  - `finally`: T1 back on `casper`, every run theme deleted, `routes.yaml` byte for byte (130 → 130); the account, its deploys and
    rows deleted; users 31 → 31, projects 24 → 24; zero CSP violations.
  - The walk now derives the order from the compile and strips `.hbs` (it also checks Ghost's labels), and the owner's test reads
    Landing first.
- **Run 3, on the Review head `717ae3b3` (`dpl_8xz6f9EGJt1dJXYFrz8XVMnyEADm` READY; CI's `check`, `rls`, `deploy` and the Render
  matrix green; the owner's in-session go for one more run): 0 FAIL, 54 PASS.** Every 131 check above passed as patched: the rows
  Landing then Long Read; Ghost's labels for the live theme read "Archive", "Landing", "Long Read" beside `custom-archive`,
  `custom-landing`, `custom-long-read`; the switcher's count said "1 left to tick"; the Sites disclosure (now `BindingDisclosure`)
  open at "1 of 2 done" and closed at "2 of 2 done" after the reload; R-313's re-ship with no card; the control with nothing.
  `finally` put T1 back (`casper`, run themes deleted, `routes.yaml` 130 → 130 bytes) and deleted the account (users 31 → 31,
  projects 24 → 24).

**The nudge on production, on the Review head** (the owner's in-session go; `nudge730.mjs` in the session's scratchpad, the service
key and `CRON_SECRET` read in-process by name): a throwaway account with three made-up `*.invalid` sites (never contacted), one
project and three live deploys activated 25 h ago — DUE (two unticked rows, both stamps null), OPENED (`binding_opened_at` set) and
TICKED (both rows ticked).
- Before any run: no notification for the account (the control).
- `GET https://inflozo.com/api/cron/prune-artifacts` with `Authorization: Bearer $CRON_SECRET`: 200,
  `{"abandoned":0,"dropped":0,"pruned":0,"nudged":1,"failed":0}`. Exactly one notification: kind `deploy`, title "One step left on
  nudge-due-….invalid", body "Pick Long Read and Landing from the Template dropdown in Ghost. We can't see whether you did this, so
  tick each one off in your Template checklist.", link `/sites`, `data` `{event:'template_binding', deploy_id, site_id, project_id}`
  parsing under `bindingNudgeData`; DUE's `binding_nudged_at` set. OPENED and TICKED: no notification and no claim. So PostgREST
  accepts pass 4's new `!inner` filter on production (`failed: 0`).
- The same call again: 200, `nudged: 0` — still one notification.
- `finally`: the account deleted (its deploys and its notification with it); users 29 → 29, projects 22 → 22.

**Ghost's source (6.58.0 and 5.130.6 admin, npm tarball, read only):** the Template dropdown is "Default" first, then the templates by
`name` through Ember's `sortBy`, which compares with `localeCompare` — `offered()`'s order. Recorded in MEASUREMENTS §95.

**Local gates on the Review's patches:** `pnpm check` exit 0 (apps/web 1328/1328, the new pass-4 claim test and the source pins
among them). Control: with `.eq('deploys.site_id', siteId)` removed from the carried-tick read, the source-pins test failed; restored,
it passed. `bash tools/keyboard/run-keyboard-gate.sh --grep "7\.30 ·"`: 6/6.

### Deploy results (2026-12-01)

**Deployment: `dpl_BGEukEovo8pWLVx89RjQ1GyWBbeu`** (`inflozo-c7i8dvi8l-umangkagathara.vercel.app`), READY, target production, built
from `2594dfe6` (the Review's head: R-314's delete words and R-315's first unticked row), aliased to `app.inflozo.com`, `inflozo.com`
and `www.inflozo.com`.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT` (`v6/deployments`, `v13/deployments/{id}` and
  `v13/deployments/app.inflozo.com`), keys read inside the process, none printed. `https://app.inflozo.com/sign-in` and
  `https://inflozo.com/` answered 200.
- **CI on `2594dfe6`, green** (`GITHUB_TOKEN`, read only): run 46693515393 (`rls`, `check` with the whole `pnpm keyboard`, `deploy`),
  and the Render matrix 46693515652. *The run before it, `ba7cc297` (docs only: the Review's real-infra results), went red in
  `pnpm keyboard` on one journey of Story 5.23a ("every whole-page change repaints the whole page…", `Error: a subject`; 438
  passed), so it deployed nothing. Nothing 7.30 touches. The same journey passed on `717ae3b3` before it and on `2594dfe6` after it,
  so it is recorded as a hold, not a defect.*
- **Schema:** applied at the Schema phase (`20261201120000_template_binding.sql`, production 25 → 27 columns, read back) and used
  on production since (Review's walk 131 read both columns back, and the nudge claimed through `binding_nudged_at`). `git log
  01feb37f..2594dfe6 -- supabase/` holds no later migration. The RLS gate is green on this head: CI's `rls` job ran
  `bash supabase/tests/run-rls-gate.sh` (and `check-schemas-off-rest.py`), success.

**The owner's test plant, on his in-session go ("1. Go, new address (RECOMMENDED)", up to 3 tries), run in the main session:**
- **The address.** Before the ask, production's users were listed (GET only, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, read inside the
  process): the spec's `umngkmr+binding730@gmail.com` already existed, made by one sign-in at 16:39:48Z, two minutes after the Review
  push, with no project, no site and no job. The owner chose a new address, `umngkmr+binding730b@gmail.com`, and the owner's test
  now names it. The empty `binding730` account is deleted at the clean-up.
- **How:** walk step 131 with `STEP131_PLANT=umngkmr+binding730b@gmail.com` and `T1_WRITES=1`, as a cut copy (steps 1–5, hand back,
  then 131, then the walk's `finally`), from the main tree at `2594dfe6` (clean under `packages apps tools/probe`). The cut and its
  launcher lived in `tools/probe-debug/` only for the run and were deleted after; never committed. The launcher read
  `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` inside the process, and the step read its own `GHOST6_*`
  keys. The walk confirmed Vercel serving its HEAD before it started.
- **Run 1 of 3: 0 FAIL, 43 PASS**, no `stall` note.
  - **Start:** T1 read with the staff token: `casper*`, `racer`, `source`, `inflozo-ghost6`; no `inflozo-binding-test*` or
    `inflozo-bare-test*` theme and no binding of those names.
  - **The fixture:** U, Free, connected T1 through the wizard. "Binding test" (`99ae378a-cacf-4ddb-803e-d8225ebbad02`) was linked
    to T1 with Long Read and Landing designed (one Three Up section each) and no route. Its Safety net was answered Not now and its
    Backup confirmed, so its first ship rests on B12b and the owner presses **Deploy without a snapshot**, as step 3 says. Its theme
    name is `inflozo-binding-test`.
  - Zero CSP violations. The step-1 throwaways were deleted: users 30 → 31 and projects 22 → 23 (one each kept by the plant).
    **Nothing was uploaded to T1**, which still serves Casper.
- **Read back afterwards, GET only** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`; key columns printed only as held or not):
  `umngkmr+binding730b@gmail.com` confirmed, entitlement `free`. One project, "Binding test" (slug `binding-test`), its templates
  `site`, `home`, `post`, `custom:custom-landing.hbs` and `custom:custom-long-read.hbs`, `linked_site_id` set to its site record for
  `https://ghost6.inflozo.com`: Ghost 6.58.0, capability `full`, healthy, not disconnected, Admin and Content keys held, no staff
  token, Safety net declined and Backup confirmed. No deploy job, no deploy, no checklist row and no `deployed_template_names`.
- **Owed after the owner's test, on his go:** delete "Binding test page" in Ghost; put T1 back on Casper with
  `GHOST6_STAFF_ACCESS_TOKEN` (the `inflozo-binding-test` theme his ships upload deleted, `routes.yaml` checked); then delete both
  `umngkmr+binding730b@gmail.com` (its site record, keys, deploys and checklist rows with it) and the empty
  `umngkmr+binding730@gmail.com`.
- **The owner's test (R-80): pending.**
