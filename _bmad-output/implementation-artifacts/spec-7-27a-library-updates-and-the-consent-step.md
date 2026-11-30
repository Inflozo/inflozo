---
title: 'Story 7.27a — Library updates and the consent step'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '199f2ec65a2517f25da38787e92f27d290a5a7a8'
owner_test: passed
review_loop_iteration: 1
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-26-theme-zip-export.md']
---

## In plain English

When Inflozo improves a design that your site uses, your project's card on the Projects page now shows a yellow
**Updates available** box: "One design in this site was improved since you shipped." It has a **Review and redeploy** button.
Your live site does not change until you choose to ship. When you next ship, the Ship it window adds an **Updates** step before
the checks run. It lists each improved design with what was fixed and its version change (for example "Three Up · v1 → v2"),
and has **Update and ship** and **Not now**. Nothing is built until you press Update and ship.
Each deploy now records which library release it shipped and which designs were on it. That record is what tells Inflozo there is
something new for your site, so it never has to guess.

**No question is open.** The owner ruled Questions 1–3 option 1 on 2026-11-30 (R-300, R-301, R-302), which is what this spec
planned:
- Story 7.27 is two stories, and this is 7.27a;
- only changes that reach the site ask;
- DW-348 is the library's first release.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-J14's consent loop exists only on paper.
- The library has no version: `packages/library/package.json` says `0.0.0` and nothing exports a release.
- There is no machine-readable changelog. The spine names `packages/library/CHANGELOG.json` (ARCHITECTURE-SPINE.md:542), but the
  file does not exist.
- `deploys.library_version`, `deploys.variant_manifest` and `deploys.kind`'s `library_update` / `compat_redeploy` values have
  existed since the first schema, and nothing writes them. Every deploy row is `kind = 'normal'` with both columns null.
- So nothing can tell that a project's live site is behind the library. B14a and B14b are drawn and not built.
- **The gap that matters:** a library change already reaches a live site without consent today. Ship it's stale re-make
  (`run.ts:714-731`) recompiles against whatever library a new release brought, and nothing asks.
- The review that found FR-J14 undecomposable (`review-st-buildability.md` H4, A25) named exactly these missing parts.

**Approach (planned as 7.27a, Question 1):**
- **A library release is a fact in the repo.** `packages/library/CHANGELOG.json` holds numbered releases. Each release carries:
  - entries — kind, ids, and one line of prose;
  - the digest of each library unit that release changed.

  `LIBRARY_VERSION` is the newest release's number.
- **A guard makes the changelog honest.** `tools/check-library-release.mjs` runs in `pnpm check` and does three things:
  - it fails when any unit of the library differs from what the releases record;
  - it fails when a release's change is named by no entry;
  - it fails when a release already committed has been edited.

  So a design, a preset, the catalog, a module or a gscan pin cannot change without a release (7.7's ruling).
- **Every deploy records what it shipped:** `library_version`, `variant_manifest` (`[{sectionId, designId, template}]`) and
  `kind` (`library_update` when the customer consented to updates, else `normal`).
- **One rule says what is pending for a project's site, read on the server.** The baseline is drift's baseline: the newest upload
  of this project that Ghost accepted on the linked site (R-287). The rule takes every changelog entry after that baseline's
  release which touches what the site uses (Question 2), shaped into B14b's rows.
- **B14a** sits inside the project card on Projects. **B14b** is the wizard's **Updates** step, just before Check.
- **The server enforces consent.** Run checks is refused with 409 unless the request names the current release while updates are
  pending. Ship it's stale re-make refuses when a release that touches the project landed after the checks.

**Frames (R-74):**
- **B14a:** `B Missing Surfaces.dc.html` B14a `:1104-1140`. The marigold block is `:1126-1135`: ✦, **Updates available**, the
  sentence, and **Review and redeploy** at 32px. Only the block is built here. The card's Live dot, domain and "shipped" date are
  Story 13.5's (S3a's deploy chip) and stay unbuilt.
- **B14b:** `B Missing Surfaces.dc.html` B14b `:1142-1184`, re-specified by EXPERIENCE A9 item 12, which the frame already
  carries. Its parts:
  - the title and the caveat sentence `:1146-1147`;
  - the rows `:1151-1171` — design name, one line, and a mono chip `vN → vN+1`;
  - the history line `:1172-1175`;
  - **Update and ship**, **Not now** and "Nothing changes until you ship." `:1176-1181`.

  It is drawn inside the S8 wizard's own modal and rail as a step (`deploy-wizard.tsx`'s chrome as built), not as a second modal.
  This is extrapolated from D1's steps, which are drawn the same way.

**The epic's criteria, word for word (R-195), and how this story meets each:**
- **Given** a project whose last deploy used an older library **When** I deploy **Then** the project shows an **"Updates
  available"** notice with a **human-readable summary generated from a machine-readable library changelog** — one entry per
  change carrying its kind (new design · superseded design · schema migration · catalog key · Style Pack), the ids it touches and
  one line of prose — **grouped by category and naming the project's affected placed sections**
  - The notice is B14a on the project card. The summary is B14b's rows, built from `CHANGELOG.json`'s entries by the pending rule.
  - Each row names an affected placed section by its design's name (the frame, and EXPERIENCE F4: "Each row names the design").
    Rows are in category order, then Style Packs, then the parts every theme carries.
  - The kinds are the five named plus `design update` (FR-C5's own "design update"; B14b's rows are exactly that) and
    `theme checker` (7.7's gscan-pin ruling). FR-J14 gains a dated note at Dev.
- **And** "advanced beyond" is a **fact rather than a guess**, because **each deploy records its library version and the variant
  manifest it shipped** on its deploy row
  - `library_version` is written at the deploy insert, and again at a stale re-make. `variant_manifest` is written with the stored
    artefact.
  - The comparison is integer release numbers, never a timestamp or a hash.
- **And** **compiles always use the current library version** — a single live library, no per-project pinning — so **any
  redeploy includes all library changes since the last deploy**, and there is no way to redeploy without them
  - This holds by construction: one library is bundled with the app, and both `compileInputOf` and the export read it. No
    pinning is added.
- **And** because the update is inseparable from the redeploy, **a mandatory confirm step lists the changes before compile
  proceeds**
  - The Updates step comes before Check. The route refuses Run checks without consent (409), and an unreadable pending set fails
    closed (502).
- **And** **a live site never changes except through a user-initiated redeploy plus this confirmation**, with one exemption: the
  compatibility redeploy, which re-ships a design that already ran — and **that exemption is narrow and carries only the
  compatibility fix**, never a pending library advance, a Style Pack change or an unconfirmed design update
  - The first half is built, including closing the stale re-make's silent path. *(Question 1, option 1: the exemption's path
    moves to 7.27b. Until it lands, every redeploy that a pending release touches asks for consent.)*
- **And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two cannot be
  conflated after the fact
  - `deploys.kind` is `library_update` on a consented deploy and `normal` otherwise. `compat_redeploy` is the enum's own value
    and stays reserved for the exemption's path. `deploy_jobs.kind` matches.
- **And** the backward-compatibility contract holds: **designs are never deleted, only superseded** — hidden from the Picker,
  placed instances keep rendering — schema changes are append-only or ship a migration map, and the string catalog is inside the
  contract too
  - *(Question 1, option 1: moves to 7.27b word for word.)* This story's guard already refuses a unit that disappears.
- **And** because designs are never deleted, **a placed section can fail to resolve only when a schema migration fails**: that
  case, and only that case, degrades to **the design in the same category sharing the instance's `bindingContext` and
  `compileTarget` with the greatest content-schema overlap**, with a visible notice — **never a silent re-render, never a failed
  load, and no deletion path to build**
  - *(Question 1, option 1: moves to 7.27b word for word, with this Create's finding attached.)* `contentSchema` is the
    category's union, so every design in a category has the same content schema, and "greatest overlap" never decides between
    candidates. Today an unknown design id fails the editor load (`read.ts:394-395`) and the compile (`compile.ts:1043`).
- **And** user-facing copy about the library is **count-agnostic** — "hundreds of gorgeous sections" — because the count moves
  monthly
  - Every word below counts only the customer's own site's designs. None states a library total.
- **And** the notice matches B14a and the confirm matches B14b as re-specified.
- **And** *(given an owner by Story 7.7's Create, 2026-10-09)* **a gscan pin moves only as a library release**: a change to
  `GSCAN` (`@inflozo/theme-compiler/gate`) reaches a live site only through its owner's redeploy and this consent step — step 5
  of the bump procedure in `packages/theme-compiler/fixtures/gscan/README.md`.
  - `GSCAN` is the guard's `gscan` unit. A pin move needs a release with a `theme checker` entry, which touches every project, so
    it is consented to. README step 5 names the tool.
- *(Question 3, option 1)* **DW-348** — A17 #1's author photo takes `loading="lazy"` — moves here from Story 10.54. It is the
  library's first real release: release 2, with one `design update` entry. Without it, nothing on production would ever show
  B14a or B14b to test.

## Boundaries & Constraints

**Always:**
- **The library is AD-2's data plus the pins.** The guard's units, each named exactly as an entry names it:
  - a design, `a17/1`: every file in its directory;
  - a category's content model, `a17`: `content.json`;
  - each preset by its id, `paper`: its entry in `packs/packs.json`;
  - `packs`: the rest of `packs.json`, minus `presets` and `about`;
  - `strings`: `strings/catalog.json`;
  - `modules`: `modules/`, tests excluded;
  - `icons`: `icons/tabler.json`;
  - `fonts`: `fonts/pool.json` and `fonts/files/`;
  - `gscan`: `GSCAN`.

  Generated files (`snapshots/`, `baselines/`, `baseline.json`), sample data (`orbit-weekly/`), editor-only data
  (`control-groups.json`, `contexts/`, `fixtures/`) and code (`src/`, the compiler) are not the library. A product fix rides every
  redeploy, as it does today.
- **Releases are immutable once committed.** A release's number counts up from 1 by one. Release 1 is the baseline: it has no
  entries and records every unit's digest. Every later release's digests name only the units it changed. Each changed unit is
  covered by an entry:
  - one whose `ids` include the unit's name;
  - or, for `strings`, any `catalog key` entry.
- **The baseline:** the newest upload of this project that Ghost accepted on the linked site — drift's baseline
  (`deploy-io.ts:124`, `deploys.baseline`), read with its `library_version` and `variant_manifest`.
  - With no such row there is nothing to consent to (a first deploy to the site).
  - A row with `library_version` null counts as release 1. True: no library unit has changed since the first deploy — git's last
    change under `designs/` is 2026-10-18, before 7.18a's Dev.
- **The touch rule (Question 2, option 1).** An entry touches a project when one of these holds:
  - it names one of the baseline manifest's designs, or a category holding one;
  - it names the project's preset (`style_pack.preset`);
  - it names a part every theme carries (`packs`, `strings`, `modules`, `icons`, `fonts`, `gscan`).

  A `new design` or `superseded design` entry never touches a project. A null manifest (a pre-7.27 deploy) counts as holding every
  design.
- **A design's version** is 1, plus the number of later releases whose non-`new design` entries name it. The chip is the version
  at the baseline's release → the version now. No version is stored anywhere.
- **Consent is per deploy and checked by the server.**
  - Run checks posts `library: <version>` once the customer pressed Update and ship.
  - The route compares it with `LIBRARY_VERSION` whenever anything is pending.
  - Ship it's stale re-make refuses when the consented `library_version` is behind and the entries since it touch the project.
- **Every word comes from one object**, `UPDATE_WORDS` in `lib/library-updates.ts` (R-170). Numbers are said through
  `live-content.ts`'s `inWords`, exported rather than copied.
- **R-98:** Update and ship is a busy-labelled press ("Starting…", `aria-busy`, `aria-disabled`). Review and redeploy is a link
  into a route that has its own skeleton.
- **UX-DR12:** the step's title is said politely as it opens. **R-298:** B14a's button is `phone:hidden`; its sentence stays.

**Ask First:**
- Any library change Dev finds it must make besides DW-348's attribute (each needs its own release entry).
- A pending set that will not shape into rows, a 409 the wizard cannot show, or any migration.

**Never:**
- Write a count of the library's designs, categories or presets in any string, test name or comment that reaches a customer.
- Pin a project to a release, or compile against anything but the bundled library.
- Edit a committed release, `SCHEMA.sql`, the design export, or a generated file by hand.
- Show B14a or B14b while nothing touches the project. Ask for consent on an export, a Roll back, a Re-activate or a Restore
  original: they change no live site, or they replay a stored artefact.
- Build 7.27b's parts here: the Picker's supersede filter, the append-only schema check, migration maps, the nearest-design
  fallback, or the compatibility redeploy's path.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Up to date | baseline's `library_version` = `LIBRARY_VERSION` | no B14a; no Updates step; deploy `kind` `normal` | N/A |
| First deploy to the site | no accepted upload of this project on the linked site | no B14a; no Updates step | N/A |
| Pre-7.27 baseline, release 2 touches A17 #1 | `library_version` null, manifest null | B14a "One design in this site was improved since you shipped."; Updates: "One design has an update", row Three Up · DW-348's line · v1 → v2 | N/A |
| Only a new design released | release N: one `new design` entry | nothing pending: no B14a, no step | N/A |
| Project's preset changed | entry names `paper`; project's preset is `paper` | a row titled with the preset's name, no chip; mixed title and sentences | N/A |
| A part every theme carries | entry kind `theme checker`, ids `gscan` | touches every project; row "Ghost's theme check" | N/A |
| Not now | Updates step | wizard closes, focus back on Ship it; nothing posted; the next Ship it asks again | N/A |
| Update and ship | consent pressed | `preflight` posted with `library`; job and deploy `kind` `library_update`, `library_version` the current release, manifest written at store | N/A |
| Stale consent | a release landed after the page loaded | route 409 `library_update` with fresh rows | the step shows the server's rows and its title is said again |
| Client knew nothing | page loaded before the release; no `library` posted | route 409 | the Updates view opens from Run checks; the rail grows |
| Release during Ship it, touching | stale re-make; consented version behind; entries touch | Ship it ends failed `library_update`, nothing uploaded; `DEPLOY_WORDS.libraryMoved` | Run checks again → the route's 409 → the step |
| Release during Ship it, not touching | stale; no entry touches | re-make ships as today | N/A |
| Pending read fails | route cannot read the baseline | 502 "The library updates could not be read", nothing started | logged by code; the wizard's refusal line |
| Dashboard read fails | deploys unreadable | no B14a on any card | logged; the page renders |
| Roll back | an older version re-uploaded | no consent; it becomes the baseline, so the next deploy lists the changes since its release | N/A |
| Phone, 390 | B14a pending | the block and its sentence, no button | N/A |
| Guard: unit changed, no release | a design file edited | `check-library-release` fails naming the unit and its new digest | `--draft` prints the next release's skeleton |
| Guard: released history edited | release 1's entry or digest changed | fails naming the commit that held it | N/A |
| Guard: uncovered change | release N's delta has a unit no entry names | fails naming the unit | N/A |
| Guard: bad shape | non-consecutive numbers, release 1 with entries, an unknown kind, empty or multi-line prose, empty ids | fails naming the release | N/A |

</frozen-after-approval>

## Code Map

- `packages/library/CHANGELOG.json` -- NEW. `{ "releases": [{ "version": 1, "date": "YYYY-MM-DD", "entries": [], "digests":
  {…} }] }`, where each `date` is the day that release is committed — the spine's path (`ARCHITECTURE-SPINE.md:542`).
- `packages/library/src/changelog.ts` -- NEW, pure. Contents:
  - the import, `with { type: 'json' }` as `packs.ts:11` does;
  - `ENTRY_KINDS`, `Release`, `Entry`, `LIBRARY_VERSION`;
  - `changelogFailures(c)` (shape), `foldDigests(releases)`;
  - `entriesSince(since: number, c?)`, `touches(entry, { designs: ReadonlySet<string> | null, preset: string | null })`,
    `designVersion(id, at, c?)`.

  Re-exported from `src/index.ts`.
- `packages/library/src/packs.ts:118-126` -- `PRESETS` / `presetOf`. A preset's id and name are row titles.
- `packages/library/src/placement.ts` -- `byCategory` order (via `apps/web/lib/picker.ts:27-34`) orders the rows.
- `packages/theme-compiler/gate/gscan.ts:24-27` -- `GSCAN`, the `gscan` unit. `fixtures/gscan/README.md:34`, step 5.
- `tools/check-catalog.mjs:103-112,243` -- THE PATTERN: reads every committed file from git and fails on lost history. Controls
  run first. Its run sits in the root `test` chain (`package.json:15`).
- `apps/web/server/deploy/run.ts` -- the deploy writes:
  - `:443-445` the deploy insert: add `kind: job.kind`, `library_version`;
  - `:453` the stale reset: `library_version`, `variant_manifest: null`;
  - `:491` the stored patch: `variant_manifest`, built from `read.input.templates` and `pageTwo`, as `:522-523` walks them;
  - `:617-627` `start()`: takes `kind`, and the job insert carries it;
  - `:714-731` `ship()`'s stale branch: the refusal goes before the claim, beside `linkRefusal`'s.

  `DeployRow` (`:59-79`) and `JobRow` gain `library_version`, `variant_manifest` and `kind`.
- `apps/web/server/deploy/deploy-io.ts:42,117-125` -- `DEPLOY_COLUMNS`. `deploys.baseline` gains `library_version`,
  `variant_manifest` in its select, and an optional `except` (the route reads it before any row of its own).
- `apps/web/server/library-updates.ts` -- NEW, server-only. `updatesFor({ since, manifest, preset }, c?) → LibraryUpdates | null`
  shapes the rows. Design names come from `lib/pilots.ts:48`'s `pilot(id).name`, category titles from `categoryTitle`. The
  changelog is a parameter, defaulting to the real one, so tests hand in their own. `pendingFor({ projectId, siteId, userId,
  since? }, io)` is the baseline read plus `updatesFor`.
- `apps/web/lib/library-updates.ts` -- NEW, client-safe. It holds:
  - `LibraryUpdates = { version: string; rows: UpdateRow[] }` and `UpdateRow = { kind: 'design' | 'other'; title; lines: string[];
    from?: number; to?: number }`;
  - `UPDATE_WORDS`;
  - `updatesTitle(rows)`, `updatesBody(rows)`, `noticeSentence(rows)`.
- `apps/web/lib/live-content.ts:613` -- `inWords`, exported.
- `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/route.ts:61-82` -- the preflight arm. Reads `library` (a string or
  absent, else 400). Calls `pendingFor`; it answers 502 when unread, and 409 `{ code: 'library_update', message: updatesTitle,
  detail }` when pending and `library !== version`. Then `start({ …, kind })`.
- `apps/web/lib/deploy.ts` -- the wizard's rules:
  - `STEPS :41-48` gains `{ id: 'updates', label: UPDATE_WORDS.step }` before `check`;
  - `stepsFor :54` takes `updates`;
  - `afterSafety :1037` becomes the one onward rule: `'backup' | 'updates' | 'checks'`;
  - `DEPLOY_WORDS :310` gains `libraryMoved`; `ShipState :855-903` gains `updates: LibraryUpdates | null`;
  - `shipStateOf :915` passes it through, and the failed-code map (`:742-750`) gains `library_update`.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/read.ts:344,560` -- reads the baseline (the linked site's newest
  accepted row with its version and manifest) and computes `updates` beside `shipStateOf`.
- `apps/web/components/editor/deploy-wizard.tsx` -- the step:
  - `local` (`:512`) gains `'updates'`; `consented: string | null` lives in the mount;
  - `runChecks :697-731` posts `library`, and a 409 `library_update` sets the rows and opens the view;
  - every onward press uses the one rule (`addSafety :769`, `continueSafety :772`, `confirmGate :826`, Destination's Next);
  - the screen dispatch is `:2084-2090`;
  - the D1 views (`:1705`, `:1876`) are the pattern for a step's markup.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx:2733-2758` -- `?export`'s read-once and answer-when-settled.
  `?ship` mirrors it, through `openShip` (`:2608`).
- `apps/web/app/(app)/app/(authed)/(dashboard)/page.tsx:62-78` -- the projects read gains `linked_site_id`, plus one deploys read
  through the user's session: `project_id, site_id, library_version, variant_manifest`, uploaded or live, newest `accepted_at`
  then `created_at`. The newest row per project on its linked site goes to `updatesFor`.
- `apps/web/app/(app)/app/(authed)/project-card.tsx` -- gains `updates?: LibraryUpdates | null`; B14a's block goes under the
  badge row. Tokens: `marigold-tint`, `marigold-ink`, `marigold-text`, `marigold-edge` (`globals.css:56,92,93`).
- `apps/web/app/(app)/app/harness/editor/` + `lib/harness.ts` -- `x-inflozo-harness-ship: updates` gives a ShipState with rows.
  Journeys answer the 409 through `plantDeploy` (`journey.spec.mjs`).
- `packages/library/designs/a17/1/index.html:25` -- *(Q3, option 1)* `a17-1__photo` gains `loading="lazy"`. Its snapshot is
  regenerated (`tools/check-snapshots.mjs`).
- `tools/probe/run-verify-editor.cjs:17879` -- step 126's shape for walk step 127 and `STEP127_PLANT`. The count of plants at
  `:640` gains it.

## Tasks & Acceptance

**Execution:**
- [x] `packages/library/src/changelog.ts`, `CHANGELOG.json`, `src/index.ts` -- the types, the fold, the pending rules and release
  1 (every unit's digest, no entries). *(Q3, option 1)* Release 2 has one `design update` entry: ids `["a17/1"]`, prose "Author
  photos now wait until a visitor scrolls near them, so long post grids load faster." -- the changelog.
- [x] `packages/library/src/changelog.test.ts` -- covers:
  - the fold; null → release 1;
  - every touch rule, including `new design` never touching, a null manifest, a preset, and the shared parts;
  - `designVersion`;
  - each `changelogFailures` case in the matrix.

  Each assertion is seen red under a planted reversion.
- [x] `tools/check-library-release.mjs` -- the guard:
  - computes the units' digests (sha256 over sorted relative paths and bytes; a preset over its canonical JSON);
  - imports `GSCAN` and `changelogFailures`;
  - compares the computed digests with the fold;
  - checks coverage;
  - walks git for edited releases.

  Its controls run first: an in-memory edited unit and an in-memory edited release are each caught, and not caught with the check
  removed. `--draft` prints the next release's skeleton. It prints its own totals and stores none.

  Add it to the root `test` chain after `check-catalog.mjs`, and give it a row in `tools/doc-audit.py`'s catalogue, then
  `--generate`.
- [x] `packages/library/designs/a17/1/index.html` + snapshot -- *(Q3, option 1)* DW-348's attribute. DW-348 closes. Its move
  out of Story 10.54's card was recorded at the Create (R-302).
- [x] `apps/web/server/library-updates.ts`, `apps/web/lib/library-updates.ts` -- the rows and the words (Design Notes). Export
  `inWords`.
- [x] `apps/web/server/deploy/run.ts`, `deploy-io.ts` -- the writes; `start({ kind })`; Ship it's refusal; the baseline read.
- [x] `apps/web/app/(app)/app/(authed)/projects/[id]/deploy/route.ts` -- `library` validated; 409/502; the kind handed to
  `start`.
- [x] `apps/web/lib/deploy.ts`, `read.ts`, `components/editor/deploy-wizard.tsx` -- the step, the rail, the onward rule, and the
  409 path. On arrival focus goes to Update and ship. Esc and Not now close the wizard and focus returns to Ship it.
- [x] `editor.tsx` -- `?ship`, read once and answered once the lock settles. A reader meets D8g first.
- [x] `(dashboard)/page.tsx`, `project-card.tsx` -- the read and B14a.
- [x] Tests: `library-updates.test.ts` (new; rows and words: singular, plural, mixed, chip, category order); `deploy-run.test.ts`
  (insert, reset and store write the three fields; `start` carries the kind; Ship it's touching and not-touching re-makes);
  `deploy.test.ts` (the route's 400/409/502/202 and the onward rule); `read.test.ts` (`updates` through `shipStateOf`);
  `busy.test.ts` stays green. Each 7.27 assertion is seen red under a planted reversion.
- [x] `tools/keyboard/journey.spec.mjs` -- 7.27:
  - (a) Ship it → Next → Updates: title said, rows read, Not now closes with focus on Ship it; again → Update and ship posts
    `library`;
  - (b) a 409 from Run checks opens the step with the server's rows;
  - (c) Ship it's `library_update` ending and Run checks again;
  - (d) `?ship` opens the wizard once.

  `floor.spec.mjs` -- the Updates step at 1440 and 820. Pointer rows only there.
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 127 and `STEP127_PLANT` (Verification), written at Dev and run on the
  owner's go.
- [x] Propagation:
  - PRD FR-J14: a dated note on the kinds, the units, and null meaning release 1;
  - the spine's AD-2: a dated rule on the release, the guard and the baseline;
  - EXPERIENCE F4: the Updates step and the phone button;
  - `docs/section-authoring.md`: a new "§6 · Cutting a library release";
  - the gscan README's step 5: the tool;
  - the epic context.

  Then grep for `library_version` and `variant_manifest` to confirm every reader is named (standing rule: a propagation list
  cannot audit itself).

**Acceptance Criteria:**
- Given a project whose newest accepted upload to its linked site recorded an older release, and an entry since that release
  touches it, when Projects loads, then its card shows B14a with `noticeSentence` and Review and redeploy at 32px. That link opens
  `/projects/{id}?ship=1`, which opens the wizard once.
- Given that project, when Ship it → Next, then the Updates step draws B14b's rows, history line, actions and footnote, and the
  rail reads Destination · Updates · Check · Ship · Live.
- Given the step, when Update and ship is pressed, then the label reads "Starting…" with `aria-busy`, `preflight` carries
  `library`, and the job and deploy rows are `kind = 'library_update'` with `library_version` = `LIBRARY_VERSION`. The
  manifest names every placed instance's `designId` and template.
- Given any deploy of a project with nothing pending, then it is `kind = 'normal'`, and still records `library_version` and its
  manifest.
- Given the library unchanged and the guard run, then it passes. Given any unit changed without a release, or a committed release
  edited, then `pnpm check` fails naming it.
- Given 390px, then B14a shows its sentence and no button.
- Given B14a and the Updates step beside `B Missing Surfaces.dc.html` B14a `:1126-1135` and B14b `:1142-1184`, then they **match
  the frame**: tokens, sizes, order and words. The only change is the frame's "Three" becoming the site's own number, in words.
- Given every string this story adds, then none states a library total (count-agnostic).

### Review Findings

*Story 7.27a's Review (2026-11-30): five layers — Blind Hunter, Edge Case Hunter, Verification Gap and Acceptance Auditor as
subagents, and the Real-infra verifier in the main session on the owner's in-session go (production's catalogue read through the
pooler, CI and Vercel on the Dev head, and walk step 127 on production and T1 — Verification). The Dev head deployed green, so walk
run 1 ran on it. No question for the owner, nothing deferred; the dismissed findings and why are listed after the patches. Each
patch is Spec Change Log "Review".*

- [x] [Review][Patch] **The guard's immutable-release check compared each release only with the NEWEST commit holding it** — and an
  edit, once committed, IS the newest commit, so CI compared the edited release with itself and passed. Every committed copy is now
  held to the record; the control commits the edit and is caught by the commit before it (and goes red
  with the old rule planted back) [`tools/check-library-release.mjs` `historyFailures`]
- [x] [Review][Patch] **A change to a design a site carries could be filed as a `new design`, which asks nobody** (`touches`), and
  the guard passed it; a release could also re-record an unchanged digest (raising a design's version and asking for nothing) or
  name a unit it did not change. `changelogFailures` now holds the changelog both ways, each rule seen red under its reversion
  [`packages/library/src/changelog.ts` · `changelog.test.ts` · the guard's controls]
- [x] [Review][Patch] **Files of the library outside every unit were skipped without a word**, so a new kind of library file
  would reach a site outside any release; and a stray untracked-and-ignored file moved a digest CI cannot see. The units are read
  from git's listing, and every file is in a unit or named in `NOT_THE_LIBRARY` with its reason [`tools/check-library-release.mjs`]
- [x] [Review][Patch] **B14a showed on a card whose linked site is disconnected**, whose Review and redeploy opens a wizard with no
  site and no Updates step (`shipStateOf` keeps none there). Projects now reads the connected sites and shares the editor's
  reading [`(dashboard)/page.tsx`]
- [x] [Review][Patch] **Projects read every accepted deploy of the account, manifests and all, with no limit** — growing with
  history, and cut silently at PostgREST's row cap. One baseline row per shown card on a connected site, the editor's own read
  [`(dashboard)/page.tsx` · `server/library-updates.ts` `baselineRead`]
- [x] [Review][Patch] **The editor's mount-time `updates` and the card's were tested only by matching their source text.** One
  reading (`updatesOnBaseline`: disconnected, no read, a failed read logged by code, no baseline row, a pre-7.27a row) and one
  query (`baselineRead`, its calls recorded) are now executed [`server/library-updates.ts` · `library-updates.test.ts` · `read.test.ts`]
- [x] [Review][Patch] Ship it's stale re-make was never run on the Style Pack branch, and `compileInputOf`'s `preset` never
  asserted: a release naming the project's preset now fails `library_update`, one naming another preset ships, and the read's
  preset is `paper` [`deploy-run.test.ts` · `deploy-input.test.ts`]
- [x] [Review][Patch] Backup's press reading **Next** while updates are owed, and **Esc** on the Updates step, had no journey:
  7.27a (e) walks both by the keyboard [`tools/keyboard/journey.spec.mjs`]
- [x] [Review][Patch] B14b's caveat → rows and rows → history gaps were 18, the frame's 16 (`:1145`, `:1172`); the floor rows now
  measure 16 · 16 · 18 [`deploy-wizard.tsx` `updatesView` · `floor.spec.mjs`]
- [x] [Review][Patch] An address carrying both `?export` and `?ship` opened two windows; the export wins and the ship ask is
  dropped [`editor.tsx`]
- [x] [Review][Patch] Every card's Review and redeploy had the same accessible name; each is now described by its project's name
  [`project-card.tsx`]
- [x] [Review][Patch] `changelogFailures` threw a TypeError on a null entry instead of naming its release [`changelog.ts`]
- [x] [Review][Patch] **Walk run 1's one FAIL was the walk's own read**: Update and ship's `textContent` carries the Kit's hidden
  "Starting…" beside the label (the page was right). It reads `innerText` now, and the rows it expects come from the server's own
  rule rather than a single hard-coded row [`tools/probe/run-verify-editor.cjs` step 127]
- [x] [Review][Patch] A journey message restated a count ("four steps") [`journey.spec.mjs`]
- [x] [Review][Patch] The manifest leaves out hidden sections, which the spec did not say — recorded (Spec Change Log, Review)

**Dismissed, with the reason:**
- A 409 whose body cannot be read falls to the no-site sentence, and its rows are not shape-checked: the envelope is our own route's
  and always well formed; the one real skew, a tab opened before the Dev deploy, runs the old wizard, which no change here reaches.
- Consent names the newest release, not the newest that touches the site, so a release elsewhere landing mid-session redraws the
  same rows once: the spec's own rule ("compares it with `LIBRARY_VERSION`").
- Consent per release rather than per row digest: the spec's rule; a Style Pack edited after the wizard opened is the customer's
  own change.
- `designVersion` counts `superseded design` entries: the spec's definition; what superseding changes is 7.27b's.
- `DeployError.detail` is typed as text while the 409 sends rows: that body is the route's answer, never a job's error envelope,
  and nothing draws it as text.
- The stale re-make writes the deploy `failed` before failing the job: DW-374's `linkRefusal` shape, under the site's lock.
- "The real io may not write kind": it spreads the row (`deploy-io.ts` `insert`), and walk 127 read `library_update` rows on
  production.
- "The route's 409/502/202 are tested only by source text": walk 127 executed the 409 and the 202 on production.
- "Your settings are kept" before 7.27b's contract: no schema migration ships before 7.27b, which holds that contract.
- "`LIB` is not imported in step 127": it is step 1's (`:701`), in the cut's kept region, and the step ran.
- `DeployKind` restates the enum: production's `deploy_kind` was read at this Review and matches.
- The unit table restated in the guide, the tool's header and the catalogue row: each updated with this Review's rules.
- "`releaseOf`'s 'true by git' overclaims": checked, and false. Every unit's last change predates Story 7.18a's first deploys
  (2026-10-18). `gscan.ts`'s 2026-10-19 change added `require`s, not a pin, and before it every Pre-flight on Vercel failed.
- A compiler change reaching sites unasked: the spec's boundary ("A product fix rides every redeploy").
- The inline history `<svg>` and the ✦: both are the frame's own (`:1173`, `:1128`).
- B14b 600 wide inside the modal, where the frame's rows are 548: B12a/B12b's built convention for the same frame shape.
- The 8px above B14a, where the frame's card has 11: the card's chrome, Story 13.5's.
- **A project shipped before this story shows B14a and a Three Up row even when its site has no Three Up** — the spec's rule (a
  null manifest counts as every design, the safe side), corrected by that project's next ship. The owner's test now says so
  before he starts.

## Spec Change Log

- **2026-11-30, Dev — routine calls, each told to the owner in one line:**
  - **The manifest is the compiler's record, not the stored docs.** `CompiledTheme.placed` (`packages/theme-compiler/src/compile.ts`,
    `PlacedRecord`) names every section the theme draws — an untouched template's synthesised stack included, and Home's page 2 on
    `index.hbs` — so `variant_manifest` is "what this deploy actually shipped" (the schema's own comment). Built from
    `read.input.templates` alone, a library change to a synthesised design would reach the site with no consent asked; walk step
    127's "`a17/1` on `index.hbs`" holds only this way.
  - **`afterSafety` is renamed `onward`** (the one onward rule), every caller through `goOn`; Backup's press reads **Next** while the
    Updates step follows it (it starts nothing then).
  - **`DeployIo.changelog`** is the library's record as a value, the bundled one unless a test hands in its own (`server/library-
    updates.ts`' `c?` pattern), so `deploy-run.test.ts` never moves with a future release.
  - **`pendingFor` takes `preset`** (the route reads `style_pack` beside `linked_site_id`) and an optional `except`.
  - **B14a's hover is a new token**, `marigold-wash` `#FFFAEE` (the frame's `style-hover`, `:1134`), named in DESIGN.md.
  - **Walk step 127's control** is the same project after its first ship and before the rewrite (no block, a Run checks without
    `library` answered 202): R-299 allows one project per site, so a second project cannot link T1.

- **2026-11-30, Review — routine calls, each told to the owner in one line:**
  - **The manifest is what the theme DRAWS**: a hidden section is not drawn, so it is not placed and not in `variant_manifest`
    (`compile.test.ts`, "the hidden section is not drawn, so not placed"). That is R-301's own rule — a change to a section the
    site never shows reaches nothing — and the Acceptance Criteria's "every placed instance" reads as every drawn one.
  - **The guard now holds the changelog honest both ways**: a later release records only units it changed, an entry names only
    units its release changed, and a `new design` entry names only a design no earlier release holds (otherwise a change to Three
    Up filed as a new design would ask nobody). `superseded design` is exempt from the second rule until 7.27b says what
    superseding changes.
  - **Every file of `packages/library` is in a unit or named outside the library with its reason** (`NOT_THE_LIBRARY`): the
    record and the package files, generated files, sample data, editor-only data, code and tests, and the licence texts
    (`fonts/licences/`, `icons/LICENSE-tabler.txt`) — shipped verbatim beside what they license, so a licence edit is a legal
    obligation, never a design change a customer is asked about. The units are read from the files git lists (tracked, or new
    and not ignored), so an ignored stray file on one machine never moves a digest.
  - **Projects reads one baseline row per card**, exactly as the editor does (`baselineRead`, `updatesOnBaseline`), and only on a
    connected linked site: a disconnected one draws no block, because Ship it offers it no Updates step.
  - **Walk step 127's expected rows** come from the server's own rule (`updatesFor` over the rewritten baseline and the project's
    preset), so a later release that touches more is expected, not a failure.

## Design Notes

**The words (`UPDATE_WORDS`, R-170):**
- notice: **Updates available**; `noticeDesigns(n)`: "One design in this site was improved since you shipped." / "{N, in words,
  capitalised} designs in this site were improved since you shipped."; `noticeLibrary`: "Inflozo's library was improved since you
  shipped."; **Review and redeploy**.
- step: rail label **Updates**; `titleDesigns(n)`: "One design has an update" / "{N} designs have updates"; `titleLibrary`: "This
  deploy includes library updates" (FR-J14's own words); `bodyDesigns`: the frame's "Your settings are kept. These are fixes to
  the designs themselves, so the shapes may shift slightly."; `bodyLibrary`: "Your settings are kept. These are fixes to Inflozo's
  library, so your site may shift slightly."; `history`: "The version you're on now stays in history and rolls back in one
  click."; **Update and ship** (busy "Starting…"); **Not now**; "Nothing changes until you ship."; the chip `v{a} → v{b}`,
  spoken "version {a} to version {b}".
- shared rows: `strings` "Theme wording", `packs` "Style Packs", `modules` "Theme scripts", `icons` "Icons", `fonts` "Fonts",
  `gscan` "Ghost's theme check"; a category row is titled with the category's title, and a preset row with its name.
- The "designs" wording applies when every row is a design row. Otherwise the "library" wording applies.
- `libraryMoved`: "Inflozo's library was updated after your checks ran. Run checks again to review what changed."
- Rows: one per touched design, with its entries' lines in release order and its chip; then category rows; then preset rows;
  then shared rows.

**Routine calls, each told to the owner in one line:**
- **Kinds:** the PRD's five, plus `design update` and `theme checker`.
- **What counts as the library:** AD-2's data plus the pins. Product code is not the library.
- **Release numbers** are integers, stored as text.
- **The baseline is drift's:** the newest accepted upload of this project to the linked site.
- **No accepted upload, or one from before this story:** no upload means nothing to consent to. A null version is release 1,
  which is true by git. A null manifest counts as holding every design, which errs on the safe side.
- **Rows name the design** (frame and F4), in category order.
- **The Updates step is a wizard step**, not a second modal, and sits last before Check. It is never shown together with the
  Safety net in practice: both need a previous upload state that the other excludes. The rail rule still allows both.
- **Focus:** the step opens on Update and ship, because nothing ships until Ship it. The irreversible press stays Ship it.
- **Fail closed:** a pending set the route cannot read refuses Run checks.
- **The phone hides the button**, by R-298.
- **The export** takes no consent and records no release: it changes no live site, and `exports` has no column for one.

**Why the guard walks git:** the fold proves that the current library equals what the releases say. Only history proves that a
release nobody may edit was not edited to hide a change.

## Questions for the owner

All three were raised at the Create (2026-11-30) and ruled the same day as "1, 1, 1" (R-300, R-301 and R-302). None is open.

### Question 1 — Split Story 7.27 in two?

The story has two halves, and each could ship alone.

**The first half is the consent loop** (this spec):
- Inflozo learns which library release each deploy used;
- your project card says when something your site uses has been improved;
- the Ship it window lists the changes and waits for your OK before anything is built.

**The second half is the safety rules for changing the library later:**
- a design is replaced in the picker but never deleted;
- a section's settings can only be added to, or moved with a map that carries your choices across;
- if that map ever fails on one section, the section falls back to its nearest design with a visible note;
- the narrow "compatibility redeploy" that may skip the consent step when a Ghost update needs a fix.

The second half also has an open puzzle. "Nearest design" is defined as the one sharing the most content fields, but every design
in a category shares the same content fields, so that rule can never pick one.

**Example:** after option 1 you can test the card's yellow box and the Updates step straight away. The "replaced, never deleted"
rules are built next, before any design is actually replaced. No design is replaced before Epic 9.

1. **Two stories, done in order. 7.27a is this spec. 7.27b, straight after, takes the backward-compatibility contract, the
   nearest-design fallback (and its puzzle) and the compatibility redeploy's exemption, each criterion word for word. (RECOMMENDED)**
2. Keep one story: this spec grows to hold both halves before Dev.

**Ruled: option 1 (owner, 2026-11-30) — R-300.** *"1, 1, 1"*, which is *"Two stories, done in order."* This spec is 7.27a, renamed
from 7.27's; Story 7.27b's card in `epics.md` holds the moved criteria word for word.

### Question 2 — Which library changes need your OK before a redeploy?

Inflozo's library will grow every month: new designs, improved designs, Style Pack fixes. Your site changes only when you ship. The
question is which changes the Ship it window lists and asks you to approve, and which ones put the yellow box on your project
card.

**Example:** Inflozo adds a new header design. Your site uses Three Up and Inline Row, and no header at all. Next time you ship,
does Ship it stop to say "This deploy includes library updates: a new header design"?

1. **Only changes that reach your site: an improved design your site uses, your Style Pack, or a part every theme carries (its
   wording, scripts, icons, fonts, Ghost's theme check). A new design elsewhere never asks. Your site doesn't change, so there is
   nothing to approve. (RECOMMENDED)**
2. Every library change since your last ship, including new designs your site doesn't use, listed every time.

**Ruled: option 1 (owner, 2026-11-30) — R-301.** *"1"*, which is *"Only changes that reach your site."*

### Question 3 — What should the library's first real update be, so you can test this?

Since the first deploy nothing in the library has changed, so after this story no project would ever show the yellow box or the
Updates step. To see them on the real site, the library needs one real improvement.

The smallest one waiting is **DW-348**, which today belongs to Story 10.54. On Three Up, each post card's main picture waits until
the visitor scrolls near it, but the tiny author photo beside it loads at once. Adding one word to that photo (`loading="lazy"`)
makes it wait too. Nothing you can see changes: long grids just load faster.

**Example:** with option 1, your test project's card says "One design in this site was improved since you shipped." Ship it then
lists "Three Up — Author photos now wait until a visitor scrolls near them, so long post grids load faster. — v1 → v2".

1. **Move DW-348 into this story as the library's first release, so your test shows both screens with a real change. Story 10.54
   no longer carries it. (RECOMMENDED)**
2. Ship with no library change. Your test checks only that nothing new appears and that a ship works as before. You first see the
   two screens at the first story that improves a design (Story 10.54 or 10.4).

**Ruled: option 1 (owner, 2026-11-30) — R-302.** *"1"*, which is *"Move DW-348 into this story as the library's first update."*

## Owner's manual test

**Before you start:** Deploy planted one new Free test account on your go (2026-11-30, about 12:08 PM your time):
**`umngkmr+library727a@gmail.com`**. It has:
- a project **"Library test"** (`fb734315-c52d-4c87-9743-c5cb69511a80`) linked to T1 (`ghost6.inflozo.com`), whose Home has a
  **Three Up** section;
- that project shipped to T1 once, recorded as release 1 — that is, before the library's first update (Question 3, option 1).

T1 now shows the **inflozo-library-test** theme instead of casper. When your test is finished, tell Claude, and it puts T1 back on
casper and removes the test theme. You sign in only as that account.

**Expect this on your own projects too (the Review):** a project you shipped before today may also show the yellow box and a
**Three Up** row, even if its site has no Three Up. Deploys made before this story did not record which designs they carried, so
Inflozo assumes every design, the safe side. That project's next ship records its designs, and the box then shows only real
changes. A project linked to a disconnected site shows no box.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in with the plant's address and open the link
   that arrives. **Type:** `umngkmr+library727a@gmail.com`. **See:** Projects, with "Library test".
2. **URL:** `https://app.inflozo.com/`. **Screen:** Projects. **See:** inside "Library test"'s card, a yellow box with ✦,
   **Updates available**, "One design in this site was improved since you shipped." and a white **Review and redeploy** button.
3. **On your phone:** `https://app.inflozo.com/`, signed in as `umngkmr+library727a@gmail.com`. **See:** the yellow box and its sentence, and **no** Review and
   redeploy button.
4. **URL:** `https://app.inflozo.com/` on the computer. **Do:** press **Review and redeploy**. **See:** the editor of
   "Library test" (`https://app.inflozo.com/projects/fb734315-c52d-4c87-9743-c5cb69511a80`) opens with the Ship it window on
   Destination (T1), and its steps read Destination · Updates · Check · Ship · Live. **Do:** press **Next**. **See:**
   - **One design has an update**;
   - "Your settings are kept. These are fixes to the designs themselves, so the shapes may shift slightly.";
   - one row: **Three Up**, "Author photos now wait until a visitor scrolls near them, so long post grids load faster.", **v1 → v2**;
   - "The version you're on now stays in history and rolls back in one click.";
   - **Update and ship** (dark), **Not now**, and "Nothing changes until you ship."
5. **Do:** press **Not now**. **See:** the window closes and nothing was built. The clock's History still shows one version.
6. **Do:** press **Ship it**, then **Next**, then **Update and ship**. **See:** "Starting…", then the checks' rows. **Do:** press
   **Ship it**. **See:** the window reaches **Live**.
7. **URL:** `https://app.inflozo.com/`. **See:** "Library test"'s card has **no** yellow box.
8. **URL:** `https://app.inflozo.com/projects/fb734315-c52d-4c87-9743-c5cb69511a80` (the editor). **Do:** press **Ship it**. **See:** no Updates step. The steps read Destination · Check · Ship · Live,
   and the button on Destination reads **Run checks**. **Do:** close the window.

## Owner's test findings

**Owner's test (owner, 2026-11-30): passed.** The owner replied *"passed"* on the deployed site (`dpl_ATQ7jdNQSnbye6RBVG139poDc3ZK`,
`https://app.inflozo.com`). No findings.

**What production showed before the record**, on the owner's in-session go (*"1. Yes, read it"*). GET-only reads, keys read in
process by name: `SUPABASE_SECRET_KEY` (auth `last_sign_in_at`, `deploys`, `deploy_jobs` on "Library test" `fb734315-…`) and
`VERCEL_TOKEN` (the request-logs endpoint, two-minute windows). All times UTC, 2026-11-30; the plant at 06:37:
- `umngkmr+library727a@gmail.com` signed in at 08:12:41 (step 1) and Projects was read at once (step 2).
- Projects read from a phone at 08:13:39 (step 3), then on the computer at 08:13:46.
- The editor opened with `?ship=1` at 08:14:37 (step 4's Review and redeploy). No deploy POST for the next minute, only the lock's
  heartbeats (step 5's Not now builds nothing).
- `POST …/deploy` 202 at 08:15:41: a `library_update` job (`dd826fb6-…`) and deploy `2.0.0`, `kind` `library_update`,
  `library_version` `'2'`, its `variant_manifest` naming `a17/1`; the Ship press at 08:15:59 took it to `done` at 08:16:03 and
  the row to `live` (step 6).
- Projects read again at 08:16:07 (step 7).
- The editor at 08:16:16, then `POST …/deploy` 202 at 08:16:20: a `normal` job (`6ee7e5c6-…`), so nothing was asked; it ran the
  checks and rests at `awaiting_ship` with deploy `3.0.0` at `library_version` `'2'`, never shipped (step 8; Run checks was pressed
  before the window was closed — a resting check is the next Ship it, `lib/deploy.ts`).

**T1 restored on the owner's in-session go** (*"1. Yes, restore casper now"*), `GHOST6_STAFF_ACCESS_TOKEN` through
`record-shim.py`'s `restore_and_delete`: `inflozo-library-test` active before; `casper` activated and read back; `inflozo-library-test`
deleted, installed now `casper`, `racer`, `source`, `inflozo-ghost6`; `routes.yaml` 200, 130 bytes, as before the plant;
`https://ghost6.inflozo.com/` 200 on Casper's `screen.css`. The plant's account and project are left in place.

## Verification

**Commands:**
- `pnpm check` -- expected: lint, typecheck and every test green, with `check-library-release` printing its controls caught and
  the library equal to release {LIBRARY_VERSION}.
- `node tools/check-library-release.mjs` after a planted one-byte change to `designs/a17/1/style.css` -- expected: it fails naming
  `a17/1` and its new digest. Revert, and it passes. This is the control.
- `pnpm keyboard --grep 7.27` -- expected: journeys 7.27 (a)–(d) and the floor rows pass. Then the whole run, once, with no new red.
- `bash tools/matrix/run-matrix-gate.sh` -- *(Q3, option 1)* expected: A17 #1's cases unchanged, because a lazy author photo moves
  no pixel. Any moved photograph is shown to the owner before a re-baseline (R-116).
- `python3 tools/doc-audit.py --check` (twice) -- expected: green.

**Real infrastructure (R-82):**
- **Walk step 127**, on production and T1 with `T1_WRITES=1`, on the owner's in-session go. It plants a throwaway account whose
  project ships to T1. Then, with the service role, it sets that deploy's `library_version` to `'1'` and `variant_manifest` to
  null.
- **What step 127 asserts:**
  - the card's block and sentence;
  - the wizard's Updates step with the Three Up row and `v1 → v2`;
  - a Run checks posted without `library`, answered 409 `library_update`;
  - Update and ship → Live;
  - the new `deploys` row: `kind = 'library_update'`, `library_version` = the current release, and a `variant_manifest` naming
    `a17/1` on `index.hbs`;
  - the card's block gone;
  - a second ship with no Updates step and `kind = 'normal'`.
- **The step's control** is a second project of the same account that is up to date. It shows no block, and its Run checks without
  `library` answers 202.
- **Afterwards:** T1 is put back on casper with the staff token and the account is deleted.
- **Vercel:** the deployment READY on `app.inflozo.com`.
- **CI:** `check`, `rls` and `deploy` green on the Dev and Review heads, read through the public API.

**Executed — Dev (2026-11-30, Node 24.18.1):**
- `pnpm check` -- exit 0 in 2m43s on the final tree, run by the main session before the commit. Lint and typecheck passed. Every
  package's tests passed with 0 failing (`apps/web` 1241, `packages/library` 295, `section-runtime` 442, `theme-compiler` 228,
  `ghost-shim` 47). Then `check-baseline`, `check-catalog`, **`check-library-release`** and `check-snapshots` ran. The guard ran
  its controls first and every one was caught, then printed "PASS — the library equals release 2".
- **The guard's control, on disk:** one byte appended to `packages/library/designs/a17/1/style.css` → `node
  tools/check-library-release.mjs` exit 1. It named `a17/1 — changed since the release that last recorded it (digest now b920ec8e…)`.
  With the file restored (`git diff --quiet`), it passed. `--draft` on the clean tree printed "nothing changed since the newest
  release".
- **Release 1 is the tree before this story:** `a17/1`'s digest computed from `HEAD`'s blobs (`git show`) equals release 1's
  recorded digest. Release 2's digest equals the edited directory's.
- **Planted reversions** (the subagent): 15 unit-test reversions and 5 keyboard/floor reversions, each red under its own reversion.
  The main session added the matrix's Roll back row to `deploy.test.ts`: History's route and `put-back.ts` ask no consent. That
  assertion was seen red with `pendingFor(` planted in `put-back.ts`, and the file was restored.
- **Keyboard (main session):** `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27a" --repeat-each 2` passed 12 of 12: journeys
  (a)–(d) and B14b's floor rows at 1440 and 820, each twice. `-g "uses no pointer"` passed. The subagent's whole run passed 420 and
  failed 2: 5.22's D8b Paywall ⋯ and 5.23a's pointed-at section, each the cold canvas paint. Neither is a journey this story
  touches, and both passed 6 of 6 under `--repeat-each 3`.
- `bash tools/matrix/run-matrix-gate.sh` (the subagent) -- 576 passed, 0 violations. A17 #1's cases are unchanged: the lazy author
  photo moved no pixel, so there is no re-baseline.
- `pnpm build` + `node tools/check-traces.mjs` (the subagent) -- green. The Projects page's trace carries `packages/library/designs`,
  so the design names resolve there.
- **The propagation grep** for `library_version` / `variant_manifest`:
  - every source reader is named in the Code Map: the dashboard, `read.ts`, `deploy-io.ts`, `run.ts`, `server/library-updates.ts`,
    and the compiler's `placed`;
  - the rest are tests, the walk, and the planning record;
  - `afterSafety` survives only in the done specs of 7.19 and 7.20a, and in the epic context's history.
- **Schema, without a production read:** `deploys.kind`, `library_version` and `variant_manifest`, and `deploy_jobs.kind`, are in
  `supabase/migrations/20260904120000_complete_schema.sql:406-444`. That is the base migration, applied when the project began.
  `authenticated` has `select` on `deploys` (`:1103`), and the writes go through the service role (`:1167`). So the Dev push needs
  no Schema phase (R-99).
- **Real infrastructure (R-82): none touched at Dev.**
  - Walk step 127 is written (`node --check` passes) and **not run**. It writes to T1 (three ships and a put-back) and to
    production (a throwaway account, one deploy row rewritten as release 1). It runs at the Review, on the owner's in-session go,
    with `T1_WRITES=1`.
  - CI (`GITHUB_TOKEN`) and Vercel READY (`VERCEL_TOKEN`) are read on the Dev head at the Review.

**Executed — Review (2026-11-30, Node 24.18.1; keys read in-process by their variable names, never on argv, no value printed):**
- **The owner's in-session go first** (R-83, one ask with two questions, "1. Go" to both): walk step 127's whole run on production
  and T1, up to three runs; and a read-only look at production's catalogue.
- **Production's schema is at least as new as the code (R-99)** — `SUPABASE_DB_POOLER_URL`, a read-only scratch script on
  `postgres` from `apps/web`:
  - `deploys.kind` (`deploy_kind`, not null), `deploys.library_version` (text), `deploys.variant_manifest` (jsonb),
    `deploys.accepted_at`, `deploy_jobs.kind` (`deploy_kind`, not null) and `projects.style_pack` (jsonb, not null) all exist.
  - `deploy_kind` holds `normal, rollback, snapshot_restore, compat_redeploy, library_update`.
  - `authenticated` has SELECT on `deploys.library_version` and `deploys.variant_manifest`.
  - The control: a made-up `deploys.library_version_nope` reads as absent (0).
  - Before the Dev code ran: 28 `deploys` rows, all `kind = 'normal'`, none with a release or a manifest.
- **CI on the Dev head `f88feab3`** (`GITHUB_TOKEN`): `check`, `rls` and `deploy` succeeded, and so did the render matrix.
  **Vercel** (`VERCEL_TOKEN`): `dpl_6R8roh55H3Ea2oDYvF9ciAcsiVEt` READY on production, built from `f88feab3`.
- **Walk step 127, run 1, on that deployment** — a cut copy (steps 1–5, then 127, then the walk's `finally`) from a clean worktree
  at `f88feab3`, `T1_WRITES=1`: **55 PASS, 1 FAIL**.
  - The control (127a) held: at release 2 Projects drew no block, and a Run checks without `library` answered 202 with a `normal`
    job, which was cancelled.
  - The first ship's row was live at release 2, `normal`, its manifest naming `a17/1` on `index.hbs`. Its synthesised `author.hbs`
    carries Three Up too.
  - With the row rewritten to release 1 and no manifest:
    - B14a was drawn with the sentence, Review and redeploy 32 high on `?ship=1`, and no button on an iPhone 13;
    - Review and redeploy opened the wizard once on Destination, with Destination · Updates · Check · Ship · Live;
    - a Run checks without `library` got 409 `library_update` naming release 2, and no job was inserted;
    - Not now closed the wizard onto Ship it, with nothing started;
    - Update and ship posted `library: "2"` and went live on T1, and the job and row read `library_update` at release 2 with
      `a17/1` on `index.hbs`;
    - then no block, and the next ship was `normal` with no Updates step.
  - Finally T1 was back on casper: every theme the run uploaded deleted, `routes.yaml` 130 → 130 bytes byte for byte, read back.
    T1 was disconnected and the account deleted, with users and projects counted back. Zero CSP violations.
  - **The one FAIL was the walk's read, not the page.** The B14b check compared Update and ship's `textContent`, "Update and
    shipStarting…", because the Kit's BusyLabel keeps the hidden busy word in the box. Every part drawn was right: the title, the
    body, the Three Up row with DW-348's line and `v1 → v2`, the history line, the footnote, and focus on Update and ship. Fixed:
    `innerText`, as the walk's other BusyLabel reads do (`:7151`, `:16077`). The expected rows are now the server's own
    `updatesFor`.
- **The guard, by hand.** One byte appended to `designs/a17/1/style.css` names `a17/1` with digest `b920ec8e…`, Dev's own figure.
  Every control stays green while the disk is dirty, because the history control is held to the fold, not the disk. Restored,
  the guard passes, and `--draft` says nothing changed. The old newest-commit-only history rule, planted back, turns the
  committed-edit control red. Each of `changelogFailures`' new rules was planted out in turn, and `changelog.test.ts` went red
  each time.
- **Planted reversions of the new app tests, each red then restored:**
  - `updatesOnBaseline` without its connected rule, and `baselineRead` without its `created_at` order (`library-updates.test.ts`);
  - `libraryMoved` asking with no preset (`deploy-run.test.ts`);
  - `compileInputOf` returning no preset (`deploy-input.test.ts`);
  - Projects passing `connected: true` (`library-updates.test.ts`).
- `pnpm check` on the Review tree: **exit 0**. Lint and typecheck passed, and every package's tests passed with 0 failing.
  `check-library-release` ran its controls first, every one caught, then printed "PASS — the library equals release 2", reading
  every file git lists.
- **Keyboard (main session):** `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27a" --repeat-each 2` passed **14 of 14**:
  journeys (a)–(e), and B14b's floor rows at 1440 and 820 now measuring the frame's 16 · 16 · 18, each run twice.
  `-g "uses no pointer"` passed. Planted reversions went red on all three new rows: Backup's press back to "Run checks", which
  journey (e) caught ("Expected: Next, Received: Run checks"), and the rows' gap back to 18, which both floor rows caught. Then
  the file was restored byte for byte.
- **CI on the first Review push, `293ed097`:** `check` (full history), `rls` and the render matrix passed. **`deploy` failed.**
  `vercel build` runs `pnpm -w check` again on its shallow checkout, as `ci.yml` notes, and this Review's new shallow-clone refusal
  stopped it ("git history unreadable (a shallow clone)"). Nothing reached production, and `f88feab3` stayed live. The refusal
  was wrong for this repo: `check-catalog.mjs`' rule is that a shallow clone reads what it holds, and the full-history `check`
  job, which `deploy` needs, is the proof. So a shallow clone now reads what it holds and says so in its line. A run in a local
  depth-1 clone was refused by the session's permissions and not retried another way, so the next push's `deploy` job is the
  proof. In a shallow clone the code takes the same path as Dev's guard, which passed `deploy` on `f88feab3`.
- **CI on the fixed head, `5a95a87f`:** `check`, `rls`, **`deploy`** and the render matrix all passed. `deploy`'s own log shows the
  guard on its shallow checkout reading "1 committed changelog(s) read — a SHALLOW clone, so only what it holds", then PASS.
  **Vercel:** `dpl_9XAbg273fJFTbDe7vr2cCDtC94jB` READY on production, built from `5a95a87f`.
- **Walk step 127 on that deployment**, on the owner's second in-session go ("1. Go": the same writes, up to two tries), from the
  worktree moved to `5a95a87f`:
  - **Run 2: 55 PASS, 1 FAIL.** The B14b check passed now (the `innerText` fix), and so did consent (127c: `library: "2"` posted,
    live on T1, job and row `library_update` at release 2, `a17/1` on `index.hbs`). Then 127d stopped on a click that timed out
    after 30 s ("locator.click: Timeout 30000ms exceeded"), with no screenshot. Run 1 had passed that step on the same code path,
    so the debug copy (`tools/probe-debug/walk127.cjs`, never committed) was made to record the full error, a screenshot and the
    page's state should it fail again. Cleanup passed: T1 back on casper, `routes.yaml` 130 → 130 bytes, the account deleted.
  - **Run 3 (the last try): 56 PASS, 0 FAIL.** Every check passed:
    - the control at release 2 (no block, a 202 `normal` job, cancelled);
    - B14a with its sentence and the 32-high Review and redeploy, and no button on an iPhone 13;
    - `?ship` opened the wizard once, on Destination · Updates · Check · Ship · Live;
    - B14b's title, body, Three Up row with DW-348's line and `v1 → v2`, history line and footnote, with focus on Update and ship;
    - 409 `library_update` without `library`, with no job inserted, and Not now closing onto Ship it;
    - Update and ship → live, recorded `library_update` at release 2 with `a17/1` on `index.hbs`;
    - **127d: no block, then a `normal` ship with no Updates step**;
    - T1 put back, the account deleted, users and projects counted back, and zero CSP violations.
  - Run 2's timeout did not recur on the same deployment and the same code, so it is recorded as a transient hold of the walk's
    browser, the class of the walk's earlier intermittent Playwright timeouts (DW-220, DW-222), not a defect of the story.
- **Not run at the Review:** the owner's test plant (`STEP127_PLANT`), which is Deploy's, on the owner's go.

**Executed — Deploy (2026-11-30, Node 24.18.1; keys by their variable names, read in-process, never on argv, no value printed; the
production and T1 writes on the owner's in-session go, "1. Go (RECOMMENDED)", up to 3 tries, run in the main session):**
- **Deployment: `dpl_ATQ7jdNQSnbye6RBVG139poDc3ZK`** (`inflozo-qgrzggstg-umangkagathara.vercel.app`), READY, target production,
  built from `22f53118` (the Review's last commit), aliased to `app.inflozo.com`, `inflozo.com` and `www.inflozo.com` (`VERCEL_TOKEN`,
  `VERCEL_TEAM_ID`, `VERCEL_PROJECT`, `v6/deployments` and `v13/deployments/{id}`); `https://app.inflozo.com/sign-in` and
  `https://inflozo.com/` answer 200. CI on `22f53118` green: run 46366759164 (`check`, `rls`, `deploy`), the Render matrix
  46366759244 green (`GITHUB_TOKEN`, read only). `git diff --stat 5a95a87f 22f53118 -- apps packages tools` is empty, so it serves
  the same app as `dpl_9XAbg273fJFTbDe7vr2cCDtC94jB` (`5a95a87f`, the Review's fix and the story's last app change; CI run
  46361760663 and the matrix 46361760753 green), which was live while the plant ran and which it replaced at 06:54 UTC.
- **Schema: none.** The story has no Schema phase: its columns are in the base migration (Dev's record above), and `git log
  199f2ec6..22f53118 -- supabase/` is empty, so there is no migration to apply and no RLS gate to re-run (CI's `rls` green on both
  commits).
- **Before the plant, read only:** T1's themes with `GHOST6_STAFF_ACCESS_TOKEN` (`GET themes/`, 200): `casper*`, `racer`, `source`,
  `inflozo-ghost6`, no `inflozo-library-test*`; `routes.yaml` 200, 130 bytes. The plant's own guard checks the address is new.
- **The owner's test plant** — walk step 127's `STEP127_PLANT=umngkmr+library727a@gmail.com` with `T1_WRITES=1`, as a cut copy
  (steps 1–5, hand back, then 127, then the walk's `finally`) from a clean detached worktree at `5a95a87f`, the deployment live at the time
  (`tools/probe/.env` linked in, never copied; the copy never committed, the worktree removed after), the launcher reading
  `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` in-process and the step its own `GHOST6_*` keys; the walk
  confirmed Vercel serving its HEAD before it started:
  - **Run 1 of 3: 0 FAIL, 44 PASS**, no `stall` note: T1 on `casper` at the start with no `inflozo-library-test*` theme or binding;
    the plant's account connected T1 through the wizard, "Library test" (`fb734315-c52d-4c87-9743-c5cb69511a80`) seeded with Three
    Up on Home and linked; the first ship (Deploy & activate, Safety net and Backup answered) live on T1 as `inflozo-library-test`
    at release 2, `normal`, its manifest naming `a17/1` on `index.hbs`; that row then recorded as release 1 with no manifest, and
    Projects drew "Updates available", "One design in this site was improved since you shipped." and Review and redeploy (32 high,
    `?ship=1`); the step-1 throwaways deleted, users 27 → 28 and projects 20 → 21 (one each kept by the plant), zero CSP violations.
- **Read back afterwards, GET only** (`SUPABASE_SECRET_KEY`, `GHOST6_STAFF_ACCESS_TOKEN`): the account's entitlement `free`, no
  subscription, its one project "Library test" (slug `library-test`) linked to its connected `https://ghost6.inflozo.com`
  (capability `full`, Backup confirmed); one `deploys` row — `live`, `normal`, `library_version` `'1'`, `variant_manifest` null,
  theme `inflozo-library-test`; one `deploy_jobs` row, `normal`, `done`; one binding, `inflozo-library-test`. T1's themes: `casper`,
  `racer`, `source`, `inflozo-ghost6`, **`inflozo-library-test*`** (live, left on purpose for the owner's test).
- **Owed after the owner's test, on his go:** T1 put back on `casper`, `inflozo-library-test` deleted, `routes.yaml` read back.
- **The owner's test (R-80): pending.**
