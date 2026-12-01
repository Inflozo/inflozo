---
title: 'Story 7.27c — The compatibility redeploy'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '12483d79366ba1a8a137d546244c462572234095'
owner_test: passed
review_loop_iteration: 1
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
- [x] `packages/library/src/changelog.ts` + `changelog.test.ts` -- the kind, `fixOnly`; a fix release passes the rules, touches,
  counts in `designVersion`. Each red under a planted reversion.
- [x] `tools/check-library-release.mjs` -- *(R-305)* no release supersedes the last design of a category offered on a
  file; an in-memory control (A17 #1's shape, superseded) caught, and not caught with the rule removed.

*Server:*
- [x] `lib/deploy.ts`, `server/deploy/project-input.ts`, `run.ts`, `deploy-io.ts` -- `editsHash`, `editsRead`, the writes, the
  re-make's `compat_changed`.
- [x] `server/library-updates.ts` -- `compatOn`, `fixOnly`'s use, the baseline's column.
- [x] `deploy/route.ts` -- the compat arm and the lock rule.

*UI:*
- [x] `lib/library-updates.ts` -- `COMPAT_WORDS`:
  - B14a: "Compatibility fix ready", `compatSentence` ("One design in this site was fixed for a change in Ghost. Redeploying
    ships only the fix." / "{N} designs …" / "Inflozo's library was fixed …"), **Redeploy the fix**;
  - the line: "Only the compatibility fix ships", then "{Design}: {prose}" per row;
  - `compatChanged`: "Your project changed after the checks, so this is no longer only the fix. Run the checks again."
- [x] `read.ts`, `(dashboard)/page.tsx`, `project-card.tsx`, `deploy-wizard.tsx`, `editor.tsx` -- as the Code Map.
- [x] Harness `compat` shape.

*Tests (each seen red under a planted reversion):*
- [x] `deploy-run.test.ts` -- the compat job's kind on job and row; `edits_sha256` written and cleared; the re-make refusal and
  the app-release re-make that still ships.
- [x] `library-updates.test.ts` -- `compatOn`: every matrix row from "Fix only" to "No baseline", with handed changelogs.
- [x] `deploy-input.test.ts` -- fingerprint parity, and its exclusions (Ghost version, number, name, RTL ack).
- [x] `deploy.test.ts` -- `stepsFor` / `onward` with `compat`.
- [x] `busy.test.ts` -- green.
- [x] The route by its source, as `read.test.ts` holds doors: the 423 after the compat arm, `kind: 'compat_redeploy'`, `row.kind`
  on Ship it.
- [x] `tools/keyboard/journey.spec.mjs` 7.27c -- (a) holder: Destination's line, no Updates step, Run checks sends no `library`;
  (b) read-only tab: Ship it opens the wizard, the site switch is greyed, Download theme still meets D8g. `floor.spec.mjs`: the
  card's compat block and the wizard's line against B14a's measures at 1440.
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 129 (Verification), written at Dev and run on the owner's go at Review.

*Propagation:*
- [x] Dated notes:
  - PRD FR-C5 (as built) and FR-J14 (the eighth kind);
  - the spine's AD-2;
  - EXPERIENCE F4's exemption paragraph, plus two IA rows ("Compatibility Fix Notice" and "Compatibility line", undrawn,
    extrapolated from B14a);
  - `docs/section-authoring.md` §6: the kind, its one meaning, a release of its own, and *(Q2)* "roll forward, never back past
    a release that adds a category";
  - the epic context.
- [x] Story cards: 12.3's card already holds the FR-L3 exemption, and 9.1's card and Epic 9's preamble the owner's
  first test of Redeploy the fix, word for word.
- [x] Close DW-414 (R-305) once the guard rule and the guide's line land.
- [x] Then grep `compat_redeploy`, `ENTRY_KINDS`, `inputs_sha256` and `holdsLock(` to confirm every reader is named.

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

### Review Findings

*Story 7.27c's Review (2026-11-30): five layers — Blind Hunter, Edge Case Hunter, Verification Gap and Acceptance Auditor as
subagents, and the Real-infra verifier (CI, Vercel, production's catalogue and deploy rows and public pages read by a read-only
subagent; walk step 129 on production and T1 in the main session, on the owner's in-session go — Verification). No question for the
owner; one finding deferred with a named owner; the dismissed findings and why follow the patches. Each patch is Spec Change Log
"Review".*

- [x] [Review][Patch] **Run checks skipped FR-J14's consent when the sites read failed, or the site was disconnected** (every
  layer): `compatOn` answered null for "not connected", so the route's `pendingFor` said nothing was pending, the 409 never came,
  and the job started `normal` — Pre-flight's service read found the site and compiled the unconsented release, and a fresh
  artefact never meets `libraryMoved`. Not connected is now never compat but keeps its rows (the route asks, as 7.27a left it), and
  a failed sites read is logged [`server/library-updates.ts` `compatOn` · `deploy/route.ts` · `library-updates.test.ts`]
- [x] [Review][Patch] **An edit synced while the checks ran could ship as the fix, with no lock** (Blind, Edge, Verification Gap,
  Acceptance): the route judged `compatOn`, then Pre-flight read the rows later (`after()`); an edit in between was in the
  artefact while its hash stayed unmoved, and `stillCompat` ran only on a stale re-make — so a reading tab shipped it as
  `compat_redeploy`. A Roll back since the checks (a new baseline) went unseen the same way. Every Ship it of a `compat_redeploy`
  job now asks `compatOn` again over the fingerprint of what would ship — the stored artefact's own — and fails `compat_changed`
  with nothing uploaded [`server/deploy/run.ts` `shipHeld` · `stillCompat` · `deploy-run.test.ts`]
- [x] [Review][Patch] **A stale re-make re-asked over one read and compiled a later one** (Edge, Acceptance): an edit between Ship
  it's read and the re-make's was in the new artefact unjudged. The re-made artefact is judged again by its own fingerprint
  [`server/deploy/run.ts` · `deploy-run.test.ts`]
- [x] [Review][Patch] **Production never checked that the doors read the same fingerprint the compile stores** (Blind,
  Verification Gap): the route, the editor and Projects read it on the customer's own session (RLS and column grants on), step 129
  only on the service key. Walk 129a now computes `editsNow` on a real signed-in client and compares it with the stored row; the
  control is the publishable key with no session; it never signs that client out (`signOut()` is global and ended the browser's
  session on run 3) [`tools/probe/run-verify-editor.cjs`]
- [x] [Review][Patch] **The card's compat sentence was asserted by no executed test** (Verification Gap): the floor row now holds
  it, red when the card says 7.27a's sentence under the compat title [`tools/keyboard/floor.spec.mjs`]
- [x] [Review][Patch] `compatOn` was untested with two fix releases pending (Blind) [`library-updates.test.ts`]
- [x] [Review][Patch] **Counts written down** (Blind, Acceptance; CLAUDE.md "counts are derived"): "the eighth kind", "the kinds are
  eight", "the seven row reads", and tests pinning the kind's position and the reads' number. Reworded in the live documents and the
  code; the tests assert membership. This spec's frozen Boundaries keep their words [`prd.md` · `ARCHITECTURE-SPINE.md` ·
  `epic-7-context.md` · `project-input.ts` · `changelog.test.ts` · `deploy-input.test.ts`]
- [x] [Review][Patch] The release guard's control printed one case under another case's label (Blind) [`check-library-release.mjs`]
- [x] [Review][Patch] Walk 129's lines said "cancelled at rest" where Cancel answers 409 at `awaiting_ship` (walk run 1)
  [`run-verify-editor.cjs`]
- [x] [Review][Defer] Re-activate on an `uploaded` row followed by a newer upload makes the newer file live (Ghost keeps one per
  theme name) and records the older row live; 7.27c lets a reading tab press it on a `compat_redeploy` job (Edge) → DW-418
  (Story 9.1, before the first real fix; pasted into its card)

**Dismissed, with the reason:**
- "Redeploying ships only the fix" while an app release rides along: the matrix row "App release between checks and Ship it" and
  7.27a's "a product fix rides every redeploy".
- A fix's "a release of its own" lives only in the guide: it fails safe — a fix beside any other entry is not fix-only, so it asks;
  a fix on a part every theme carries is a fix for every site, which `compatSentence`'s library wording exists for.
- A reading tab's compat Run checks abandons the holder's resting check: the matrix row "Holder's job resting elsewhere".
- A holder's failed fingerprint read is the route's 502, the editor's "not equal": the Spec Change Log's routine call — fail closed,
  as an unread pending set already was.
- The route reads before a reader's 423, and an unread pending set's 502 now precedes the budget's 429: the Spec Change Log's
  routine call; the holder's answers keep their order.
- The route's compat arm is held by its source and by journeys that stub it: the spec's own task ("The route by its source"); its
  rule is executed (`compatOn`, `pendingFor` — the first patch moved the fail-open into that executed rule), and the press end to end
  on production is Story 9.1's (R-304).
- After `compat_changed`, a reading tab's "Run the checks again" meets a 423, and the line stays until the page re-reads: Design
  Notes — a stale hint costs one more question, and the 423 says `LOCK_COPY.reading`.
- Only the site switch is greyed for a reading tab: it may ship (FR-C5), and Overwrite and ship anyway is part of shipping; a Backup
  owed again after a reconnect still asks — confirming a backup is the customer's word about the site, not an edit of the project.
- FR-J14's body still lists the PRD's first five kinds: the PRD's convention since 7.27a — kinds arrive as dated notes.
- Projects and the editor read the fingerprint's rows again: only while a fix is pending, and none is (R-304).
- The fingerprint hashes stored rows, not resolved docs: a save that only re-stores a migrated doc moves it — the ordinary deploy,
  the safe side.
- `edits.project` carries the project's `id`: constant per project; the verifier executed equality on production rows.
- The harness's compat baseline written three ways, `lib/harness.ts` importing the record: harness-only (no client file imports it).
- The compat card at a phone width, `?ship=1` into a reading tab: the same classes as 7.27a's block, and the same `openShip` that
  journey (b) holds.
- The test named "Drift / budget / limit" holds the budget by the route's order: its comment says so; the name is the matrix row's.
- `sprint-status.yaml` still `in-progress`: this project's practice — Done is the Record prompt's (R-80); DW-414 closed with
  R-305's guard at Dev, which walk 129 does not touch.
- The column comment's "null before 7.27c": a baseline is an accepted upload, and every one stores its artefact and fingerprint.

## Spec Change Log

- **2026-11-30, Dev — routine calls, each told to the owner in one line:**
  - **`compatOn` takes the baseline, not the rows** (`{ connected, baseline, preset, edits }`): it computes `updatesFor`'s rows
    itself, so no reader can hand it rows and a baseline that disagree; `edits` is a reader, called only once the site is
    connected, a baseline holds a fingerprint and every pending entry is a fix — so no door pays for it today.
  - **The route reads the user's connected sites beside the project** (one more query in the same round trip) for the rule's
    "connected"; a sites read that fails counts as not connected — the ordinary deploy, the safe side.
  - **The route reads the pending set before the budget**, since a session without the lock must learn from it whether it may
    go on. The answers keep their order (the budget's 429 before the consent's 409), so a holder sees nothing new. Only a pending
    set that cannot be read now answers its 502 before the budget is read *(corrected by the main session's audit: the first draft
    of this line said the Updates step now came first, and the route says otherwise)*.
  - **A session without the lock is answered 423 for every refusal before its verdict** (the project unread or not found, no site,
    the pending set unread, a job not found): it learns nothing more than whether it may go on, as the spec's lock rule says.
  - **A fingerprint that cannot be read** is logged and counted as not equal at the editor and Projects (the ordinary block and
    step), and is the route's 502 — 423 for a session without the lock — exactly as an unread pending set already was.
  - **R-305's guard covers the membership canvases too**, beside every native template and a Routes Manager template: each is a
    file a design can be offered on, so a supersede emptying one would strand a section there just the same.
  - **The card's compat block is measured on a harness page of its own** (`/app/harness/card`: the real `ProjectCard` twice, the
    compat form and 7.27a's block as the control), because Projects needs a database and no real fix exists to plant on
    production (R-304). It answers 404 in production like every harness page (HARNESS_ONLY, NO_SKELETON, walk step 79's list).
  - **One handed changelog for every harness use** (`HARNESS_FIX_LOG`, `lib/harness.ts`): the real record plus one release whose
    only entry is a compatibility fix on Three Up — the editor harness's `compat` shape, the card page and the journeys' expected
    rows all read it; nothing in production does.
  - **The site switch is greyed with R-192's own `ReadOnly`** (a disabled fieldset, the button at 35% opacity), as every other
    editing control in a read-only editor is.
  - **`DEPLOY_WORDS.compatChanged` is `COMPAT_WORDS.changed`** — one object holds the words (R-170); the wizard says it where it
    says every Ship it refusal.
  - **Walk step 129's owner-test plant uploads nothing to T1**, as the owner's test says: the service key records the ship (a
    `live` row at release 1 carrying Three Up with today's fingerprint), its binding (so no Safety net) and the site's Backup
    confirmation (so no Backup step).

- **2026-11-30, Review — routine calls, each told to the owner in one line:**
  - **A site not connected is never a compatibility redeploy, and its updates still ask** (`compatOn` keeps the rows): before, the
    route read "nothing pending" and skipped the confirm when the sites read failed. The Dev line above on the sites read is now
    true.
  - **Every Ship it of a compatibility redeploy is judged again**, over what would ship (the stored artefact's fingerprint, and a
    re-made one's after the re-make), not only a stale one — an edit made while the checks ran, or a Roll back since, makes it the
    ordinary deploy.
  - **Walk 129 also checks your own signed-in session reads the same fingerprint** the compile stores.
  - **Counts reworded** in the PRD, the spine, the epic context, a code comment and two tests; this spec's frozen text keeps its own.
  - **Re-activate's gap goes to Story 9.1** (DW-418), the first time a reading tab could reach it.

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

**Before you start:** Deploy planted one new Free test account on your go (2026-12-01, about 7:32 AM your time):
**`umngkmr+compat727c@gmail.com`**. It has one project, **"Compat test"** (`834755d1-5e80-4966-9d87-ecb337b67be3`), linked to T1
(`ghost6.inflozo.com`). Its last ship is recorded as made at library release 1, with Three Up on Home, so release 2's Three Up
improvement is waiting. Release 2 is an ordinary update, not a compatibility fix. Nothing was uploaded to T1: it still shows
Casper. You sign in only as that account. When your test is finished, tell Claude, and it deletes the account.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in with the plant's address and open the link that
   arrives. **Type:** `umngkmr+compat727c@gmail.com`. **See:** Projects, and the "Compat test" card holding the marigold block:
   - **Updates available**;
   - "One design in this site was improved since you shipped.";
   - **Review and redeploy**.

   Not "Compatibility fix ready": an improvement still asks.
2. **URL:** `https://app.inflozo.com/` (Projects, where step 1 ends). **Do:** press **Review and redeploy**. **See:** the editor
   opens with the Ship it window. Press **Next**. **See:** the **Updates** step listing Three Up (`v1 → v2`), with **Update and
   ship** and **Not now**. **Do:** press **Not now**.
3. **URL:** `https://app.inflozo.com/projects/834755d1-5e80-4966-9d87-ecb337b67be3`, in a **second** tab. **Screen:** the editor, read-only (the bar
   says it is open elsewhere). **Do:** press **Ship it**. **See:** the take-over window, "Take over to ship?", with **Take over
   and ship** and **Wait** — not the Ship it window: an ordinary redeploy still needs the editor. **Do:** press **Wait**.

Tell Claude when you are done, and it deletes the account.

## Owner's test findings

**Owner's test (owner, 2026-12-01): passed.** The owner replied *"passed"* on the deployed site (`dpl_ANhTyDh1dbm3hzLxNEuBA4UsMzxU`,
`https://app.inflozo.com`). No findings.

**What production showed before the record.** GET-only reads, keys read in process by name: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
(the auth admin user, `deploys`, `deploy_jobs`, `projects` of "Compat test" `834755d1-…`) and `VERCEL_TOKEN`, `VERCEL_TEAM_ID`
(Vercel's request-logs rows for paths holding the project id). All times UTC, 2026-12-01; the plant at 02:02:
- `umngkmr+compat727c@gmail.com` signed in at 02:48:37 (step 1), after the plant's own sign-in.
- The editor opened at 02:49:06, then a server action on the project at 02:49:08–02:49:10 (step 2: Review and redeploy, the
  Ship it window and Next).
- The editor opened a second time at 02:49:29, with its own action at 02:49:30 (step 3's second tab); the lock's beats ran on to
  02:50:00.
- Nothing shipped, as the steps intend: the one `deploys` row is still the plant's (`live`, `normal`, release `'1'`), no
  `deploy_jobs` row exists, and the project is unchanged since the plant (`updated_at` 02:02:31). Not now, the take-over window
  and Wait write nothing, so they leave no row.

**The plant deleted on the owner's go** (2026-12-01, "1. Delete it now (RECOMMENDED)"; `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, read
in process): the id checked against the address first, then Auth Admin `DELETE` 200; users 30 → 29, projects 23 → 22; the
project, its site record, its `deploys` row and its binding all read back as gone. Nothing on T1 to put back.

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

**Executed — Dev (2026-11-30, Node 24.18.1):**
- **Schema** (its own push, before this): `20261130120000_deploys_edits_sha256.sql`, the RLS gate green and red (exit 3) with it
  withheld — the Schema commit's record above (8bde4634; its CI `check`, `rls` and `deploy` green, the render matrix green,
  Vercel `dpl_HUMCCr3gkBPd1s6Z4cHxDmy2RZY4` READY). **Applied on production BEFORE the Dev push** (R-99), on the owner's
  in-session go (AskUserQuestion, "1. Go", 2026-11-30): a scratch script reading `SUPABASE_DB_POOLER_URL` inside the process
  ran the file in one transaction (`postgres` from `apps/web`). Read back: `deploys` went from 24 columns (last `accepted_at`) to
  25, `edits_sha256` `text`, nullable, no default; its comment equal to the file's; `authenticated` INSERT false, UPDATE false,
  SELECT true; and PostgREST (`SUPABASE_URL` + `SUPABASE_SECRET_KEY`) `GET /rest/v1/deploys?select=id,edits_sha256&limit=1` →
  **200**, the value null — the schema cache holds it. The Dev code selects it in drift's baseline (`deploys.baseline`,
  `baselineRead`), so a production without it would have answered every Run checks 502.
- `pnpm check` -- **exit 0**: lint, typecheck and every package's tests with 0 failing (`apps/web` 1268). `check-library-release`
  ran its controls first — R-305's among them, caught — then "Story 7.27c (R-305) — no release supersedes the last design of a
  category offered on a file" and PASS at release 2.
- **Planted reversions, each red on its own test and restored byte for byte** (a script swapping one anchor, running the file's
  tests, restoring): the kind taken out of `ENTRY_KINDS`; `fixOnly` without "at least one"; `designVersion` skipping the fix;
  `compatOn` without the fingerprint, without `fixOnly`, without "connected", and reading the fingerprint always; `updatesOwed`
  ignoring `compat`; `editsHash` with a release in it; `compat_changed`'s words gone; `edits` keeping `rtl_ack_at`; the compile's
  `edits` drifting from `editsRead`'s; no fingerprint written with the artefact; the reset keeping it; no compat re-ask at Ship
  it; the route's reader door, its kind and its Ship it door; the compat sentence; the card's button words; `read.ts` handing no
  fingerprint; and the guard's supersede set taken out of R-305's rule (its control went FAIL). 22 of 22 red.
- **Keyboard:** `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27c|uses no pointer" --repeat-each 2` → **10 of 10**: journeys
  7.27c (a) (with Ship it's `compat_changed` on Check) and (b), both floor rows at 1440 and the sentinel, each twice. Planted
  reversions, each red: the reader meeting D8g (`openShip` without `compat`) → (b); no compat line → (a), (b) and the floor's
  line row; the switch live while reading along → (b); the rail growing for `compat` → (a). **The whole run once: 429 passed,
  0 failed** (33.8 min; its (a) before the `compat_changed` lines were added, which the 10-of-10 run holds).
- `pnpm build` + `node tools/check-traces.mjs` -- green: every route carries its files, no client chunk carries the font pool.
- `python3 tools/doc-audit.py --check`, twice -- the first regenerated INDEX and the story board, the second PASS.
- No matrix run: no design file changed.
- **The propagation grep** (`compat_redeploy`, `ENTRY_KINDS`, `inputs_sha256`, `holdsLock(`, build output excluded): `compat_redeploy`
  is written by the route and copied by `run.ts`, typed in `lib/deploy.ts`, the enum's in the base migration; `ENTRY_KINDS` is
  `changelog.ts`' and the guard's; `inputs_sha256` keeps its meaning (`run.ts`, `deploy-io.ts`, the migrations, the RLS proof, the
  walk); `holdsLock(` is the deploy route's (now asked once, before the compat arm), the export route's (unchanged — Download
  theme is never exempt) and `switchSite`'s (the one wizard action that writes the project, greyed while reading along).
- **Real infrastructure (R-82) at Dev:**
  - **Supabase (production):** the Schema apply and its read-back above — the pooler (`SUPABASE_DB_POOLER_URL`) and PostgREST
    (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`), 200 with the column null. Nothing else written.
  - **GitHub Actions (`GITHUB_TOKEN`, read-only) and Vercel (`VERCEL_TOKEN`, read):** the Schema head 8bde4634 — CI `check`,
    `rls`, `deploy` success, the render matrix success, `dpl_HUMCCr3gkBPd1s6Z4cHxDmy2RZY4` READY.
  - **T1, Resend, Dodo:** not touched. Walk step 129 and `STEP129_PLANT` are written (`node --check` passes, and their imports —
    `project-input.ts`, both `library-updates.ts`, supabase-js from `apps/web` — were executed under Node 24) and never run. They
    write to T1 (one ship and the put-back) and to production (a throwaway account, three Run checks, one row rewritten, a rename).
    The main session runs them at the Review, on the owner's in-session go. Their fixture order was read: the ship and the
    unedited Run checks come before the release-1 plant, so (b)'s 202 is a real control, and (d)'s 409 and 423 follow the plant.

**Matrix audit (main session, 2026-11-30) — each row of the I/O & Edge-Case Matrix, and the check that ran in its state.** The first
pass left five rows with no such check. The same subagent added each one, and each was seen red under its own planted reversion:
journeys (c), (d), (e) and the two `deploy-run.test.ts` tests marked "the matrix's …".
- *Fix only, unchanged, holder* -- the rule: `library-updates.test.ts` "compatOn — fix only"; the card: `library-updates.test.ts`
  "B14a's compat form on the card" and floor "the card's compat block"; the wizard and Run checks without `library`: journey (a)
  and `deploy.test.ts` "the route's compat arm"; the job and row kind: `deploy-run.test.ts` "a compatibility redeploy's job and its
  deploy row".
- *Fix only, read-only tab* -- journey (b): opens with no D8g, switch greyed, Run checks without `library`. Journey (e): Ship it
  posts with the tab's own session and reaches Live. The doors (Ship it, re-activate by `row.kind`): `deploy.test.ts`.
- *Fix only, edited since the ship* -- `library-updates.test.ts` "narrow: an edit since the ship"; the reader's D8g: journey (b)'s
  control (the `updates` shape).
- *Unsynced edit in the holder tab* -- journey (c): the flush first (`['sync', 'deploy']`), the 409's rows, then the Updates step.
- *Fix plus another kind pending* -- `library-updates.test.ts` "narrow: a fix beside any other kind".
- *Customer changed the Style Pack* -- the same "narrow: an edit" test (its Style Pack case), and `deploy-input.test.ts` "the
  fingerprint's exclusions" (an edit, the Style Pack included, moves both hashes).
- *Fix elsewhere*, *Old baseline*, *No baseline* -- `library-updates.test.ts` "a fix elsewhere … an old baseline … no baseline".
- *Edit between checks and Ship it* -- `deploy-run.test.ts` "Ship it's stale re-make … `compat_changed`"; its words on Check:
  journey (a).
- *Non-fix release between checks and Ship it*, *App release between checks and Ship it* -- `deploy-run.test.ts` "an app release
  alone … a release that is no fix landing first".
- *Read-only, no longer compat* -- journey (d): the 423 says `LOCK_COPY.reading`, and nothing else is posted. The route's 423 for
  this case: `deploy.test.ts`.
- *Non-holder, nothing compat* -- `deploy.test.ts` "the route's compat arm" (the 423 after the verdict, and every other job's
  Ship it).
- *Holder's job resting elsewhere* -- `deploy-run.test.ts` "(the matrix's "Holder's job resting elsewhere")".
- *Drift / budget / limit* -- `deploy-run.test.ts` "(the matrix's "Drift / budget / limit")" covers D3a and FR-J11. The budget is
  held by `deploy.test.ts`' order: the verdict comes before `compileBudget`.
- *Download theme, read-only* -- journey (b) (D8g in the export's words).
- *Fingerprint parity* -- `deploy-input.test.ts` "fingerprint parity".
- *Q2: last design superseded* -- `check-library-release`'s control "7.27c (R-305)", caught inside `pnpm check`.
- *Q2: unknown category* -- unchanged: `docRefusal`'s existing tests (`pilots.test.ts`, 7.27b's "Nothing fits"), plus the
  guide's line in `docs/section-authoring.md` §6.

**The main session's own runs on the final tree (2026-11-30, Node 24.18.1):**
- `pnpm check` -- exit 0. Tests: `packages/library` 323/323, `ghost-shim` 47/47, `section-runtime` 442/442, `theme-compiler`
  228/228, `apps/web` 1270/1270. `check-library-release`: its controls first (R-305's caught), then PASS at release 2.
- `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27c|uses no pointer" --repeat-each 3` -- **24 passed**: journeys (a)–(e), both
  floor rows and the sentinel, three times each.
- `bash tools/keyboard/run-keyboard-gate.sh` (whole) -- **432 passed, 0 failed** (42.3 min).
- `bash supabase/tests/run-rls-gate.sh` -- green, and exit 3 with the migration withheld (Schema).
- `apps/web/next-env.d.ts`, rewritten by the harness's `next dev`, was restored and is not committed.

**Executed — Review, real infrastructure (R-82), on the owner's in-session go (2026-11-30: walk 129 "1. Go, up to 3 runs
(RECOMMENDED)"; database reads "1. Go, read only (RECOMMENDED)"); Node 24.18.1; keys by their variable names, read in-process,
never on argv, no value printed:**
- **CI on the Dev head `02be9541`** (`GITHUB_TOKEN`, read only): run 46451523356 — `rls`, `check`, `deploy` success; the Render
  matrix 46451523181 success. **Vercel** (`VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`): `dpl_2vt6cu1hhu2wdUknAQS1QinAoet1`
  READY on production, built from `02be9541`, aliased to `app.inflozo.com`, `inflozo.com` and `www.inflozo.com`.
- **Walk run 1 of 3 — steps 1–5 and 129 on production and T1, at the Dev head** (a cut copy from a clean detached worktree at
  `02be9541`, `tools/probe/.env` linked in, never copied; the launcher reading `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, step 129 its `GHOST6_*` names itself): **0 FAIL, 50 PASS.** The walk named the READY deployment
  built from its HEAD; then:
  - T1 read with the staff token at the start: `casper` live, no `inflozo-compat-test*` theme, no binding of that name;
  - 129a: the first ship of "Compat test" done and live on T1 under `inflozo-compat-test`; its row `normal`, its `edits_sha256`
    equal to `editsNow` over the stored rows (service key);
  - 129b (the control, before the plant): Run checks without `library` 202, `normal`, its artefact the same fingerprint;
  - 129c: `compatOn` over the planted release-1 baseline — with the handed fix-only changelog, compat with Three Up's row; over the
    real record (release 2 an improvement), the ordinary rows;
  - 129d: Run checks without `library` 409 `library_update` naming release 2, no job inserted; a second tab reading along 423, with
    and without the consented release, no job inserted;
  - 129e: after the rename, Run checks with release 2 consented 202, `library_update`, its artefact's fingerprint moved and equal to
    `editsNow` again; `compatOn` with the handed fix the ordinary rows;
  - finally: T1 put back — `casper` live, the run's `inflozo-` theme deleted, `routes.yaml` 130 → 130 bytes byte for byte, read
    back; no object left, T1 disconnected, the account deleted, users 31 → 31, projects 24 → 24; zero CSP violations; A and B
    deleted, users 29 → 29, projects 22 → 22.
- **The Real-infra verifier (read-only subagent; every database script in `begin read only`, `transaction_read_only = on`):**
  - CI for the Schema head `8bde4634` (run 46428238242 green, matrix green) and the Dev head (above), with two negative controls —
    a made-up sha answered `total_count=0`, and a known failed run read `failure`; the Schema deployment now holds no aliases.
  - **R-99 held:** production's `deploys.edits_sha256` is `text`, nullable, no default, the last column, its comment equal to the
    migration's; `authenticated` INSERT false, UPDATE false, SELECT true, `anon` SELECT false; `deploys.kind` and `deploy_jobs.kind`
    are `deploy_kind` holding `compat_redeploy`; every column the diff selects, filters or writes exists (12 tables), and
    `authenticated` may SELECT every column the user-session reads touch, RLS on; PostgREST `select=id,edits_sha256` 200. Controls:
    `edits_sha512` absent in the catalogue and 400 `42703` at PostgREST; no `compat_fix` enum value. Applied (by transaction id)
    between about 12:33Z and 13:37Z, before the Dev push (15:32Z) and the Dev deploy (16:11Z).
  - **Deploy rows:** every one made before the Dev deploy has a null fingerprint (the control); none since but the walk's own
    (fingerprinted, then deleted with its account); no `compat_redeploy` row exists (R-304). The product's `editsNow` over a real
    pre-Dev project: a 64-hex hash, stable across reads, equal to `sha256(canonical(edits))` computed apart and to
    `compileInputOf`'s; `null` for the wrong user and for no project; an edited field hashes apart.
  - **Public pages:** `app.inflozo.com/` 307 to sign-in; `inflozo.com` 200; `/harness/card` 404 with none of its words (the
    route is built, `HARNESS` off), `/app/harness/card` 308 to it; the control `/harness/editor` 404 in the same shape.
  - `supabase/tests/rls.sql` byte-identical to `RLS-TEST.sql`; the migration's column and comment equal `SCHEMA.sql`'s. No finding.
- **The main session's runs on the review tree:**
  - `pnpm check` -- exit 0. Tests: `packages/library` 323/323, `ghost-shim` 47/47, `section-runtime` 442/442, `theme-compiler`
    228/228, `apps/web` 1273/1273. `check-library-release`: its controls first (R-305's caught), then PASS.
  - `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27c|uses no pointer"` -- 8 passed: both floor rows (the card's sentence now
    held), journeys (a)–(e) and the sentinel.
  - **Planted reversions, each red and restored byte for byte:** `compatOn` answering null when not connected (2 tests red); the
    compat re-ask on a stale re-make only (the "EVERY Ship it" test red); the re-made artefact's check removed (the "stale re-make
    … own fingerprint" test red); the card's compat sentence swapped for 7.27a's (the floor row red: received "One design in this
    site was improved since you shipped.").
- **CI on the Review head `c226f49e`:** run 46466602792 — `rls`, `check`, `deploy` success; the Render matrix 46466602675 success.
  **Vercel:** `dpl_2bKEqn3vdXLe53PDNqrLBGUTKGci` READY on production, built from `c226f49e` — the Review's patches live.
- **Walk runs 2–4 at the Review head** (the worktree moved to `c226f49e`, the cut rebuilt; every run named that READY deployment):
  - **Run 2 — void, a harness hold:** 1 FAIL, 44 PASS — "T1 did not connect". Vercel's request rows: `POST /sites/connect` 200,
    then `GET /sites/brand` 200, and no `POST /sites/brand` ever arrived (run 1's came 0.7 s after its page) — the press never
    reached Vercel; no file this story touched is on that path. Nothing reached T1; `finally` read T1 back on `casper` and deleted
    the account (its site record and, by the Vault trigger, its keys with it), users and projects counted back.
  - **Run 3 — 3 FAIL, 48 PASS, voided by the walk itself:** 129a's new own-session read PASSED (equal; the no-session control
    refused), then 129b, 129d and 129e met 401 "Not signed in" — the new check's `signOut()` is GLOBAL by default and ended the
    browser's session too. The walk now never signs that client out (`persistSession: false`, the account deleted in `finally`).
    T1 put back on `casper`, routes byte for byte, everything deleted and counted back.
  - **Run 4 (one more, on the owner's second in-session go, "1. Go, one more run (RECOMMENDED)"), the walk as committed here: 0 FAIL,
    51 PASS** — 129a: shipped live on T1, `normal`, `edits_sha256` equal to `editsNow` on the service key, and **equal on the
    customer's own signed-in session** (the no-session control refused); 129b: 202 `normal`, the same fingerprint; 129c: compat with
    the handed fix, the ordinary rows over the real record; 129d: 409 `library_update` naming release 2 with no job, the reading tab
    423 both ways; 129e: after the rename 202 `library_update`, the fingerprint moved and equal to `editsNow`; finally T1 on
    `casper`, the run's theme deleted, `routes.yaml` 130 → 130 bytes, no object left, T1 disconnected, users 31 → 31, projects
    24 → 24, zero CSP violations; A and B deleted, users 29 → 29, projects 22 → 22.
- **The compatibility redeploy end to end on production** stays Story 9.1's, on the first real fix (R-304), with DW-418 beside it.

**Executed — Deploy (2026-12-01, Node 24.18.1; keys by their variable names, read in-process, never on argv, no value printed; the
production writes and T1 reads on the owner's in-session go, "1. Go, up to 3 tries (RECOMMENDED)", run in the main session):**
- **Deployment: `dpl_ANhTyDh1dbm3hzLxNEuBA4UsMzxU`** (`inflozo-p3dwkv8r4-umangkagathara.vercel.app`), READY, target production,
  built from `f9e0764b` (the Review's last commit), aliased to `app.inflozo.com`, `inflozo.com` and `www.inflozo.com` (`VERCEL_TOKEN`,
  `VERCEL_TEAM_ID`, `VERCEL_PROJECT`, `v6/deployments` and `v13/deployments/{id}`); `https://app.inflozo.com/sign-in` and
  `https://inflozo.com/` answer 200. CI on `f9e0764b` green: run 46478648235 (`rls`, `check`, `deploy`), the Render matrix
  46478648141 green (`GITHUB_TOKEN`, read only). `git diff --stat c226f49e f9e0764b -- apps packages supabase` is empty (only the
  walk changed), so it serves the same app as the Review head's `dpl_2bKEqn3vdXLe53PDNqrLBGUTKGci`.
- **Schema:** `20261130120000_deploys_edits_sha256.sql` was applied on production at Dev, before the Dev push (R-99), and read back
  there and by the Review's verifier (above); `git log 8bde4634..f9e0764b -- supabase/` is empty, so nothing more to apply.
  `bash supabase/tests/run-rls-gate.sh` on this tree -- exit 0, its last row "PASS (7.27c): deploys.edits_sha256 is a nullable text
  with no default, commented and client-unwritable"; CI's `rls` green on `f9e0764b`.
- **The owner's test plant** — walk step 129's `STEP129_PLANT=umngkmr+compat727c@gmail.com` with `T1_WRITES=1`, as a cut copy (steps
  1–5, hand back, then 129, then the walk's `finally`) from a clean detached worktree at `f9e0764b` (`tools/probe/.env` linked in,
  never copied; the copy never committed, the worktree removed after), the launcher reading `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `VERCEL_TOKEN` and `VERCEL_TEAM_ID` in-process and the step its own `GHOST6_*` keys; the walk confirmed Vercel serving its HEAD
  before it started:
  - **Run 1 of 3: 0 FAIL, 43 PASS**, no `stall` note. T1 read with the staff token at the start: `casper*`, `racer`, `source`,
    `inflozo-ghost6`, no `inflozo-compat-test*` theme and no binding of that name. The plant's guard found the address new; the
    account connected T1 through the wizard; "Compat test" (`834755d1-5e80-4966-9d87-ecb337b67be3`) seeded with Three Up on Home and
    linked; the service key recorded a `live` deploy at release 1 carrying `a17/1` with today's fingerprint, its binding and its
    Backup confirmed — nothing uploaded to T1, which still serves `casper`. Projects drew "Updates available", "One design in this
    site was improved since you shipped." and Review and redeploy (`?ship=1`), with no "Compatibility fix ready". Zero CSP
    violations; the step-1 throwaways deleted, users 29 → 30 and projects 22 → 23 (one each kept by the plant).
- **Read back afterwards, GET only** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`): the account `umngkmr+compat727c@gmail.com`, confirmed,
  entitlement `free`, its one project "Compat test" (slug `compat-test`) linked to `https://ghost6.inflozo.com` (capability `full`,
  healthy, not disconnected, Admin and Content keys held, no staff token, Backup confirmed); one `deploys` row — `live`, `normal`,
  activated, `library_version` `'1'`, theme `inflozo-compat-test`, manifest `a17/1` on `index.hbs`, `edits_sha256` a 64-hex hash;
  one binding, `inflozo-compat-test`.
- **Owed after the owner's test, on his go:** the account deleted (its site record and keys with it). Nothing on T1 to put back.
- **The owner's test (R-80): pending.**
