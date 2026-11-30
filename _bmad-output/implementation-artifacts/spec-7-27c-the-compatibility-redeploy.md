---
title: 'Story 7.27c — The compatibility redeploy'
type: 'feature'
created: '2026-11-30'
status: 'in-progress'
baseline_commit: '12483d79366ba1a8a137d546244c462572234095'
owner_test: pending
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-27a-library-updates-and-the-consent-step.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-27b-the-backward-compatibility-contract.md']
---

## In plain English

After this story, when a Ghost update breaks one of your designs and Inflozo ships a fix marked as a **compatibility fix**, your
project card says "Compatibility fix ready" with a **Redeploy the fix** button, and that redeploy skips the Updates step and works
even while the editor is open in another tab of yours. That happens only when the fix is the one thing that would change on your
site: if you edited the project since you last shipped, or any other library update is waiting, it is an ordinary redeploy that
asks first and needs the editor, exactly as today. Every deploy now also records a fingerprint of your project as it shipped and
whether it was a compatibility redeploy — and since no real compatibility fix exists yet (Question 1), nothing on your screens
looks different until the first one does.

**No question is open.** The owner ruled both on 2026-11-30, each option 1, which is what this spec planned: **R-304** — no
pretend fix; your test here checks an ordinary redeploy is unchanged, and Story 9.1 carries your first press of Redeploy the fix on
the first real one; **R-305** (DW-414) — the release check refuses retiring the last design of a kind on a page type, a rollback
past a new kind keeps today's refusal, and the release guide says roll forward.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-C5's compatibility redeploy has no path. Story 7.27b's Create found what it needs, and nothing built answers any
of it:
- the changelog has no kind for a compatibility fix (`ENTRY_KINDS`, `packages/library/src/changelog.ts:19`);
- nothing records that a project holds no unshipped change since drift's baseline. `inputs_sha256` hashes the app's release in
  (`inputsHash`, `lib/deploy.ts:203`), as well as the Ghost version and the theme's number, so it moves with every app deploy;
- the deploy route refuses Pre-flight and Ship it without the edit lock (`deploy/route.ts:75`, 423);
- FR-J14's consent is mandatory whenever anything touching the site is pending (the route's 409; the wizard's Updates step);
- no frame draws the press.

**Approach:**
- **A new changelog kind, `compatibility fix`.** It is filed only for a change that restores a design's behaviour under a Ghost
  release, and is held like `design update`.
- **A new column, `deploys.edits_sha256`.** It is a fingerprint of everything the customer edits, written with every artefact.
- **One rule decides when a redeploy is a compatibility redeploy.** Every change pending for the site is a `compatibility fix`,
  and the project's fingerprint now equals the baseline's.
- **When it holds:**
  - the route asks no consent and no edit lock;
  - the job and its deploy row are `compat_redeploy`;
  - B14a speaks of the fix;
  - the wizard has no Updates step and names the fix on Destination.
- **When it does not hold,** everything is gated exactly as 7.27a left it.

**Frame (R-74):** none is drawn. Two surfaces are extrapolated from the nearest drawn one, **B14a**
(`B Missing Surfaces.dc.html:1104-1140`), the notice for the same subject:
- **The press** is B14a's marigold block in compatibility words. It keeps the block's ✦, title, sentence and its 32px button,
  inside the same card, `phone:hidden` (R-298).
- **The wizard's line** is the same block without its button. It sits on Destination (`S8 Deploy.dc.html` S8a) under the site row.

The wizard, its rail and every other step are otherwise S8 as built.

**The epic's criteria, word for word (R-195), and how this story meets each:**
- **Given** a library release after a project's last deploy (Story 7.27a's changelog) whose only change reaching the project's site
  is a compatibility fix **When** the user redeploys **Then** **a live site never changes except through a user-initiated redeploy
  plus this confirmation**, with one exemption: the compatibility redeploy, which re-ships a design that already ran — and **that
  exemption is narrow and carries only the compatibility fix**, never a pending library advance, a Style Pack change or an
  unconfirmed design update
  - **The exemption** is the compat rule (Boundaries). Every pending entry touching the site is a `compatibility fix`, and the
    project's fingerprint equals the baseline's.
  - **Its narrowness:**
    - a pending design update, Style Pack entry or any other kind breaks the rule;
    - so does any edit, the customer's own Style Pack included;
    - so does a baseline recorded before this story.
    Each of those is the ordinary deploy, which asks.
- **And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two cannot be
  conflated after the fact *(pasted from Story 7.27a, R-300: this story writes `deploys.kind = 'compat_redeploy'`)*
  - The job's kind is `compat_redeploy`, and the deploy row copies it at its insert (7.27a's `run.ts`). A consented deploy stays
    `library_update`.
- **And** *(Story 7.27b's Create, 2026-11-30 — what the path needs, found there)* FR-C5's exemption has three parts — no edit lock
  (FR-D18), no FR-J14 confirm, and no FR-L3 Pro-section exit block on a lapsed account — and "a redeploy that would also carry
  unshipped editor changes is an ordinary deploy and is gated normally". Nothing built answers any of them yet: the changelog has
  no kind for a compatibility fix (`ENTRY_KINDS`), nothing records that a project holds no unshipped change since drift's baseline
  (`inputs_sha256` hashes the app's release in, so it moves with every app deploy), the deploy route refuses Pre-flight and Ship
  it without the lock (`deploy/route.ts`' 423), and no frame draws the press. This story's Create decides each — a database
  change pushes first as `Schema` (R-99) — and its owner test names how a compatibility fix reaches production when none exists
  before Story 9.1's watch finds one.
  - **No lock:** the route's compat arm.
  - **No confirm:** no 409 and no Updates step.
  - **No FR-L3 block:** that gate is not built (Story 12.3, backlog). Its card gains the exemption word for word (R-195).
  - **"Unshipped editor changes":** `edits_sha256`, pushed first as `Schema`.
  - **The press:** extrapolated from B14a (Frame, above).
  - **The owner test:** Question 1.
- **And** *(given an owner by Story 7.27b's Review, 2026-11-30)* this story's Create puts to the owner (R-83) what a project shows
  when a stored section's whole category is unknown to the app (a rollback past a release that added the category), or when every
  design of its category offered on that template is superseded — today `resolveDoc` finds no nearest design and `docRefusal` stops
  the editor, the export and Ship it, the frozen "Nothing fits" row of Story 7.27b — and whether the release guard refuses a release
  that supersedes the last design of a category offered on a file (DW-414)
  - Put: Question 2.

## Boundaries & Constraints

**Always:**
- **The kind.** `compatibility fix` is the eighth entry kind. It is held exactly as `design update` is:
  - it names units its release changed and covers their digests;
  - `touches` treats it like every touching kind;
  - `designVersion` counts it, because it changes what a site draws.

  Its meaning is an authoring rule (`docs/section-authoring.md` §6): only a change restoring a design's behaviour under a Ghost
  release, filed as a release of its own.
- **The fingerprint.** `edits_sha256` = SHA-256 over the canonical JSON of the rows the compile read, as `compileInputOf` builds
  `reads` (`project-input.ts:211`). It leaves out:
  - `major` (the Ghost version — the very thing that moves before a compatibility fix);
  - `n` and `themeName` (they move with each deploy, or are frozen per site);
  - `project.rtl_ack_at` (an acknowledgement, not a design).

  It is computed by one pure function, `editsHash`, beside `inputsHash`. Its rows are read by one function, `editsRead`, which
  `compileInputOf` itself uses, so the two can never drift apart. It is written with the artefact at Pre-flight and at a stale
  re-make, cleared with the rest at the re-make's reset, and server-written only (AD-8). A row written before this story is null,
  and **null is never equal** (the safe side: the ordinary deploy, asked).
- **The compat rule** is one function, `compatOn`, in `server/library-updates.ts`. A redeploy is a compatibility redeploy when all
  four hold:
  1. the project's linked site is connected;
  2. it has a baseline (drift's: the newest upload Ghost accepted, R-287);
  3. the entries pending for it (7.27a's `pendingEntries`, R-301) are at least one, and all `compatibility fix`;
  4. `editsHash` over the project's rows now equals the baseline's `edits_sha256`.

  Every reader asks it: the route, Ship it's re-make, the editor's read and Projects. Its rows are 7.27a's `updatesFor`, and the
  result carries `compat: true`.
- **The route (`deploy/route.ts`):**
  - a Run checks the rule passes starts with no `library` and no lock, and its kind is `compat_redeploy`;
  - a Ship it or a re-activate on a job whose kind is `compat_redeploy` needs no lock;
  - every other request is judged exactly as today. A session without the lock is read only far enough to learn whether its
    request is a compatibility redeploy, else 423.
- **Ship it's re-make (`run.ts`).** A stale `compat_redeploy` job asks `compatOn` again (the baseline read `except` its own deploy)
  before the claim. If it no longer holds:
  - the deploy is failed and nothing is uploaded;
  - the code is `compat_changed`, with `DEPLOY_WORDS.compatChanged`.

  7.27a's `libraryMoved` refusal runs first, for every job, as today.
- **Gated as before:** drift (D3a), the compile budget (R-295), FR-J11's per-site limit, both gates, Preview-only, Ghost-version
  support, R-264 (a) and the site's advisory lock. A compatibility redeploy always has a baseline, so the Safety net and the
  Backup step never arise.
- **Every word comes from one object**, `COMPAT_WORDS` (R-170): one name, "compatibility fix". None counts the library.
- **A read-only session's wizard** greys Destination's site switch (R-192), since a site change writes the project.

**Ask First:**
- Anything that would let a compatibility redeploy skip a gate other than the three FR-C5 names.
- Writing a compatibility-fix entry into `CHANGELOG.json` (Question 1).
- A change to how drift's baseline is chosen.

**Never:**
- Commit a `compatibility fix` that is not one, or edit a committed release.
- Exempt Download theme (the export) from the lock, or any request whose rows moved since the baseline.
- Show the kind in History: the record is the column (YAGNI — nothing reads it on screen).
- Build FR-L3's exit gate, or Story 9.1's watch.
- Edit the design export, `INDEX.md` or a generated board by hand.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Fix only, unchanged, holder | baseline at release N with `a17/1`; release N+1 = one `compatibility fix` on `a17/1`; no edit since | card: "Compatibility fix ready", the sentence, **Redeploy the fix**; wizard rail Destination · Check · Ship · Live with the fix line; Run checks 202 with no `library`; job and deploy `compat_redeploy` | N/A |
| Fix only, read-only tab | the same, the lock held by another tab | Ship it opens the wizard (no D8g); Run checks, Ship it and re-activate each 202 without the lock | N/A |
| Fix only, edited since the ship | a synced edit after the baseline | card: 7.27a's "Updates available"; wizard: the Updates step lists the fix; read-only → D8g; kind `library_update` | N/A |
| Unsynced edit in the holder tab | the page loaded as compat; an edit not yet sent | Run checks flushes first; the route answers 409 with the rows; the Updates step opens (7.27a's path) | N/A |
| Fix plus another kind pending | a `design update`, `Style Pack`, `theme checker` … touching the site, in any release since | ordinary, asked | N/A |
| Customer changed the Style Pack | fix only; `projects.style_pack` changed after the baseline | fingerprint moved → ordinary, asked | N/A |
| Fix elsewhere | the fix names a design the site does not carry | nothing pending, no notice; the ordinary deploy, `normal` | N/A |
| Old baseline | the baseline's `edits_sha256` is null | never compat → ordinary, asked | N/A |
| No baseline | first deploy to the site | nothing pending (7.27a), `normal` | N/A |
| Edit between checks and Ship it | a `compat_redeploy` job; another tab syncs an edit | stale re-make: `compatOn` fails → deploy failed, nothing uploaded, `compat_changed` | the wizard says `compatChanged` |
| Non-fix release between checks and Ship it | any touching entry landing after the checks | 7.27a's `libraryMoved` → `library_update`, nothing uploaded | as today |
| App release between checks and Ship it | stale by the release only; rows equal; still fix only | the re-make ships as `compat_redeploy` | N/A |
| Read-only, no longer compat | page loaded as compat; an edit synced since | Run checks 423 → `LOCK_COPY.reading` | as today |
| Non-holder, nothing compat | any Run checks or Ship it on a `normal` / `library_update` job | 423, as today | as today |
| Holder's job resting elsewhere | a read-only tab starts a compat Run checks | `start` abandons the resting job, as any new Run checks does; that wizard reads it ended | N/A |
| Drift / budget / limit | a compat job meets D3a, R-295 or FR-J11 | each refuses or rests exactly as today | as today |
| Download theme, read-only | ▾ → Download theme | D8g, as today: the export is not exempt | N/A |
| Fingerprint parity | the same rows read by `editsRead` and inside `compileInputOf` | equal `editsHash`; jsonb key order ignored (`canonical`) | N/A |
| Q2: last design superseded | a release superseding the last design of a category offered on a file | the guard fails naming the category, the file and the release | `pnpm check` red |
| Q2: unknown category | a stored section of a category the app does not know (a rollback) | unchanged: `docRefusal`, the app's error page; the release guide's rule says roll forward | as today |

</frozen-after-approval>

## Code Map

- `packages/library/src/changelog.ts:19` -- `ENTRY_KINDS` gains `compatibility fix`; `fixOnly(entries)` (pure: at least one, all
  that kind) beside `touches :146`. `changelogFailures`, `touches` and `designVersion :159` need no special case (verify by test).
- `supabase/migrations/<Dev's date>120000_deploys_edits_sha256.sql` (NEW) + architecture `SCHEMA.sql` (`deploys`, after
  `accepted_at`) + `RLS-TEST.sql` ↔ `supabase/tests/rls.sql` -- 7.23a's `accepted_at` is the shape (43392c29).
- `apps/web/lib/deploy.ts:203` -- `editsHash(reads)` beside `inputsHash` (same `canonical`); `DeployCode` gains `compat_changed`;
  `DEPLOY_WORDS.compatChanged`; `ShipState.updates :922,:958` carries `compat?`; `stepsFor :58` / `onward :1062` treat
  `compat` as nothing owed.
- `apps/web/server/deploy/project-input.ts:112-130,211` -- `editsRead(db, { projectId, userId })`: the seven row reads `reads`
  is built from (ordered, user-scoped), returning `reads`' editable subset. `compileInputOf` uses it.
- `apps/web/server/deploy/run.ts` -- the stale reset `:480` clears `edits_sha256`, and the artefact patch `:520` writes it.
  `ship()`'s stale branch `:745`: after `libraryMoved :838`, a `compat_redeploy` job re-asks `compatOn` with `except`. `start
  :655` already takes `kind`.
- `apps/web/server/deploy/deploy-io.ts:118-130` -- the baseline select gains `edits_sha256`; `Baseline` type
  (`server/library-updates.ts:91`) too.
- `apps/web/server/library-updates.ts` -- `compatOn({ updates, baseline, edits })` → `LibraryUpdates & { compat: true }` or the
  plain rows; `baselineRead :106` selects `edits_sha256`; `updatesOnBaseline :115` takes the fingerprint now (read only when
  `fixOnly`).
- `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/route.ts:75-100` -- the compat arm (Boundaries); the 423 moves after it
  for a non-holder; `start({ kind: 'compat_redeploy' })`; Ship it / re-activate read `row.kind`.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/read.ts:363,598` -- `ShipState.updates` through `compatOn`
  (`editsRead` on the user's session, only when fix-only).
- `apps/web/app/(app)/app/(authed)/(dashboard)/page.tsx:101` + `project-card.tsx:70-90` -- B14a's compat form.
- `apps/web/lib/library-updates.ts` -- `COMPAT_WORDS`, `compatSentence(rows)`, `compatLine(rows)`; `updatesOf` keeps parsing the
  409 (never compat).
- `apps/web/components/editor/deploy-wizard.tsx:529-537,1212-1240,1060` -- `compat`: no Updates step, the line under the site
  row, the site switch greyed read-only.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx:2615` -- `openShip`: a non-holder with `ship.updates.compat`
  opens the wizard, not D8g; `flushForShip :2666` sends nothing read-only (verify).
- `apps/web/app/(app)/app/harness/editor/layout.tsx:492` -- shape `compat` (`updatesFor` + `compatOn` over a handed changelog
  with a fix-only release on `a17/1`).
- `tools/check-library-release.mjs` -- Q2's rule over `offeredOn` (`placement.ts:159`) per category × `NATIVE_FILES` + a route
  template, with and without the supersede set; controls first.
- `tools/probe/run-verify-editor.cjs` -- walk step 129, `STEP129_PLANT`, in 127's shape.

## Tasks & Acceptance

**Execution:**

*Schema — its own push, first (R-99), then applied on production by hand through the pooler on the owner's in-session go:*
- [x] `supabase/migrations/…_deploys_edits_sha256.sql` *(Dev: `20261130120000_deploys_edits_sha256.sql`; the control —
  the migration moved aside and `SCHEMA.sql` at the baseline — exited 3 at the F3 list, `column "edits_sha256" … does not
  exist`)* -- `add column if not exists edits_sha256 text`; `comment on column`
  naming FR-C5 and this story; no backfill (null is never equal); no grant (AD-8). `SCHEMA.sql` in place; `RLS-TEST.sql` and its
  copy: the protected list gains it, plus one existence assertion. RLS gate green, and red with the migration withheld.

*Library:*
- [ ] `packages/library/src/changelog.ts` + `changelog.test.ts` -- the kind, `fixOnly`; a fix release passes the rules, touches,
  counts in `designVersion`. Each red under a planted reversion.
- [ ] `tools/check-library-release.mjs` -- *(R-305)* no release supersedes the last design of a category offered on a
  file; an in-memory control (A17 #1's shape, superseded) caught, and not caught with the rule removed.

*Server:*
- [ ] `lib/deploy.ts`, `server/deploy/project-input.ts`, `run.ts`, `deploy-io.ts` -- `editsHash`, `editsRead`, the writes, the
  re-make's `compat_changed`.
- [ ] `server/library-updates.ts` -- `compatOn`, `fixOnly`'s use, the baseline's column.
- [ ] `deploy/route.ts` -- the compat arm and the lock rule.

*UI:*
- [ ] `lib/library-updates.ts` -- `COMPAT_WORDS`:
  - B14a: "Compatibility fix ready", `compatSentence` ("One design in this site was fixed for a change in Ghost. Redeploying
    ships only the fix." / "{N} designs …" / "Inflozo's library was fixed …"), **Redeploy the fix**;
  - the line: "Only the compatibility fix ships", then "{Design}: {prose}" per row;
  - `compatChanged`: "Your project changed after the checks, so this is no longer only the fix. Run the checks again."
- [ ] `read.ts`, `(dashboard)/page.tsx`, `project-card.tsx`, `deploy-wizard.tsx`, `editor.tsx` -- as the Code Map.
- [ ] Harness `compat` shape.

*Tests (each seen red under a planted reversion):*
- [ ] `deploy-run.test.ts` -- the compat job's kind on job and row; `edits_sha256` written and cleared; the re-make refusal and
  the app-release re-make that still ships.
- [ ] `library-updates.test.ts` -- `compatOn`: every matrix row from "Fix only" to "No baseline", with handed changelogs.
- [ ] `deploy-input.test.ts` -- fingerprint parity, and its exclusions (Ghost version, number, name, RTL ack).
- [ ] `deploy.test.ts` -- `stepsFor` / `onward` with `compat`.
- [ ] `busy.test.ts` -- green.
- [ ] The route by its source, as `read.test.ts` holds doors: the 423 after the compat arm, `kind: 'compat_redeploy'`, `row.kind`
  on Ship it.
- [ ] `tools/keyboard/journey.spec.mjs` 7.27c -- (a) holder: Destination's line, no Updates step, Run checks sends no `library`;
  (b) read-only tab: Ship it opens the wizard, the site switch is greyed, Download theme still meets D8g. `floor.spec.mjs`: the
  card's compat block and the wizard's line against B14a's measures at 1440.
- [ ] `tools/probe/run-verify-editor.cjs` -- walk step 129 (Verification), written at Dev and run on the owner's go at Review.

*Propagation:*
- [ ] Dated notes:
  - PRD FR-C5 (as built) and FR-J14 (the eighth kind);
  - the spine's AD-2;
  - EXPERIENCE F4's exemption paragraph, plus two IA rows ("Compatibility Fix Notice" and "Compatibility line", undrawn,
    extrapolated from B14a);
  - `docs/section-authoring.md` §6: the kind, its one meaning, a release of its own, and *(Q2)* "roll forward, never back past
    a release that adds a category";
  - the epic context.
- [x] Story cards: 12.3's card already holds the FR-L3 exemption, and 9.1's card and Epic 9's preamble the owner's
  first test of Redeploy the fix, word for word.
- [ ] Close DW-414 (R-305) once the guard rule and the guide's line land.
- [ ] Then grep `compat_redeploy`, `ENTRY_KINDS`, `inputs_sha256` and `holdsLock(` to confirm every reader is named.

**Acceptance Criteria:**
- Given a fix-only pending set and an unchanged project, when the customer presses Redeploy the fix and ships, then:
  - the deploy row's `kind` is `compat_redeploy`;
  - no Updates step showed;
  - no take-over was asked in a read-only tab.
- Given any other pending set, or any edit since the baseline, when the customer redeploys, then it is 7.27a's ordinary deploy:
  - the Updates step;
  - the lock;
  - `library_update` or `normal`.
- Given a compat job whose project changed between the checks and Ship it, then nothing is uploaded and the wizard says
  `compatChanged`.
- Given every deploy after this story, then its row's `edits_sha256` equals `editsHash` over the rows it compiled.
- Given B14a's compat form and the wizard's line beside `B Missing Surfaces.dc.html:1104-1140`, then each **matches the frame**:
  the block, ✦, the title and sentence type, the button, the place. Only the words are new, and the line drops the button.
- Given a pressed Redeploy the fix or Run checks, then each control says it is working (R-98); no new route needs a skeleton.
- *(R-305)* Given a release superseding the last design of a category offered on a file, then `pnpm check` fails naming it.
- Given every string this story adds, then none states a library total.

## Spec Change Log

## Design Notes

**Why a fingerprint, and why these exclusions.** "No unshipped change" must survive every app deploy and the Ghost upgrade that
prompts the fix. So it hashes only what the customer edits. `inputs_sha256` stays the staleness test: that one *should* move with
the app's release. A Roll back's re-upload becomes drift's baseline, with that older version's fingerprint. Docs newer than it
therefore make the redeploy ordinary, which is right: they would ship unshipped changes.

**Why the server decides at every door.** The page's `compat` is a hint. The route, then Ship it's re-make, re-judge it on the
rows as they stand. A stale hint therefore only ever costs the customer one more question (409 → the Updates step, or 423 →
`LOCK_COPY.reading`). It never lets a change ship unasked.

**Routine calls, each told to the owner in one line:**
- **The press is the project card's notice, reworded:** "Compatibility fix ready … Redeploy the fix". It opens Ship it, as Review
  and redeploy does.
- **No Updates step for the fix.** The wizard names the fix in one line on its first screen instead.
- **A redeploy of the fix works from a second tab without taking over the editor.** Download theme still asks to take over.
- **Every other safety check still runs:** the live-theme check, the deploy limits, Ghost's theme check.
- **The kind of each deploy is recorded, and not shown on screen.**
- **The Pro-sections gate is not built yet.** Story 12.3's card now says it never blocks this redeploy.

## Questions for the owner

### Question 1 — How do you first see "Redeploy the fix", when no real fix exists yet?

A compatibility fix only exists once a Ghost update breaks one of our designs and we fix it. None has happened. Story 9.1's watch is
what will spot the first one. Until then, no project anywhere can show "Compatibility fix ready" on the live site, so your test of
this story cannot press it.

**Example:** Ghost 7 changes how it marks up image cards, and Three Up's photos stop lining up. We fix Three Up and file the fix as
a compatibility fix. Your project card then says "Compatibility fix ready — One design in this site was fixed for a change in
Ghost" and offers **Redeploy the fix**.

1. **Wait for the first real fix. (RECOMMENDED)** This story builds everything and proves it two ways: with automated tests that
   plant a fix, and on the live site with everything a customer can reach today. Every deploy records its fingerprint, and an
   ordinary redeploy still asks and still needs the editor. Your test now checks that an ordinary redeploy is unchanged. You press
   Redeploy the fix for the first time on the first real fix, and Story 9.1's card carries that test, word for word.
2. **A practice fix now.** We make a tiny change to Three Up and file it as a compatibility fix, so you can press Redeploy the fix
   on your own project this week. But the library's permanent record would hold a "compatibility fix" that was not one. It would
   also reach every site using Three Up at its next redeploy, without asking.
3. **Test on your own computer, not the live site,** with a planted fix. This is a one-off exception to your rule
   (2026-09-04) that every test runs on the live site.

**Ruled: option 1 (owner, 2026-11-30) — R-304.** *"Wait for the first real fix."* No pretend fix is committed. This story's owner
test checks that an ordinary redeploy is unchanged; Story 9.1's card and Epic 9's preamble carry the first test of Redeploy the fix,
and the end-to-end Review on production, on the first real compatibility fix, word for word (R-195).

### Question 2 — A section from a newer Inflozo, after Inflozo's app is rolled back (DW-414)

If we ever had to roll Inflozo's app back past a release that added a whole new kind of section, a project holding one would not
open, export or ship until the app was restored. Today the customer sees an error page. A related case is when every design of a
kind is retired for one page type. A rollback past a new **design** of a kind we already have is handled already (Story 7.27b).

**Example:** Monday we add a new kind, "Podcast players". Tuesday you put one on Home. Wednesday a bug makes us roll the app back
to Sunday's version. Under option 1, your project shows an error page until we roll forward again, usually within the hour.

1. **Close what can be closed, and write the rest down. (RECOMMENDED)**
   - The release check refuses any release that retires the last design of a kind offered on a page type. So "every design
     retired" can never happen.
   - The rollback case keeps today's behaviour, and the release guide gains the rule "roll forward, never back past a release
     that adds a kind of section".
   - Small, inside this story.
2. **Also build the gentle version.**
   - The editor opens with that section hidden and a grey note.
   - Ship it and Download theme say why they cannot run, until the app knows the section again.
   - The page holding it cannot be saved meanwhile.
   - About a day more, in this story.
3. **Change nothing.** Both cases keep today's behaviour, with no release check and no written rule.

**Ruled: option 1 (owner, 2026-11-30) — R-305.** *"Close what can be closed, and write the rest down."* Dev builds the guard's
rule and the release guide's line; a stored section of a kind the app does not know keeps today's refusal. DW-414 is owned here.

## Owner's manual test

*(Question 1, option 1 — R-304.)*

**Before you start:** on your go, Deploy plants one new Free test account, `umngkmr+compat727c@gmail.com`. It has one project,
"Compat test", linked to T1 (`ghost6.inflozo.com`). Its last ship is recorded as made at library release 1, with Three Up on Home,
so release 2's Three Up improvement is waiting. Release 2 is an ordinary update, not a compatibility fix. Nothing is uploaded to
T1. The project's id: `{filled at Deploy}`.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in with the plant's address and open the link that
   arrives. **Type:** `umngkmr+compat727c@gmail.com`. **See:** Projects, and the "Compat test" card holding the marigold block:
   - **Updates available**;
   - "One design in this site was improved since you shipped.";
   - **Review and redeploy**.

   Not "Compatibility fix ready": an improvement still asks.
2. **URL:** the same page. **Do:** press **Review and redeploy**. **See:** the editor opens with the Ship it window. Press
   **Next**. **See:** the **Updates** step listing Three Up (`v1 → v2`), with **Update and ship** and **Not now**. **Do:** press
   **Not now**.
3. **URL:** `https://app.inflozo.com/projects/{filled at Deploy}`, in a **second** tab. **Screen:** the editor, read-only (the bar
   says it is open elsewhere). **Do:** press **Ship it**. **See:** the take-over window, "Take over to ship?", with **Take over
   and ship** and **Wait** — not the Ship it window: an ordinary redeploy still needs the editor. **Do:** press **Wait**.

Tell Claude when you are done, and it deletes the account.

## Verification

**Commands:**
- `pnpm check` -- expected: lint, typecheck and every test green. `check-library-release` prints its controls caught (Q2's
  among them), then PASS.
- `bash supabase/tests/run-rls-gate.sh` -- expected: green, and red with the migration withheld (Schema).
- `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27c|uses no pointer"` -- expected: journeys (a) and (b), the floor rows, and
  the sentinel pass. Then the whole run once, with no new red.
- `python3 tools/doc-audit.py --check` (twice) -- expected: green.
- No matrix run: no design file changes.

**Real infrastructure (R-82) — the Review's, on the owner's in-session go (T1 writes, production plants):**
- **Schema:** the column is present in production's catalogue and PostgREST cache, read back through the pooler before the Dev
  push.
- **Walk step 129 on production + T1:**
  - a throwaway project ships to T1, and its row reads `kind normal` with `edits_sha256` equal to `editsHash` over its stored
    rows (service key);
  - Run checks again unedited gives the same fingerprint, and after an edit a different one;
  - narrowness: a second tab without the lock gets Run checks 423;
  - a baseline planted at release 1 carrying `a17/1` gets Run checks 409 `library_update` without `library` (release 2 is not a
    fix);
  - `compatOn` executed over these production rows with a handed-in fix-only changelog: compat before the edit, not after;
  - the control is the same project before the plant: no 409.
- **Vercel** READY on `app.inflozo.com`; **CI** `check`, `rls`, `deploy` green on the Schema, Dev and Review heads.
- **The compatibility redeploy end to end on production** waits for the first real fix (Question 1, option 1 → Story 9.1).
