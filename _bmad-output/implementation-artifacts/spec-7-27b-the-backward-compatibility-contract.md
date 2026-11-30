---
title: 'Story 7.27b — The backward-compatibility contract'
type: 'feature'
created: '2026-11-30'
status: 'done'
owner_test: passed
review_loop_iteration: 1
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-27a-library-updates-and-the-consent-step.md']
baseline_commit: '4a5f56691d12932fd1ce442d50d7e2a77de42148'
---

## In plain English

Today, if a project holds a section whose design Inflozo cannot load, the editor refuses to open and Ship it stops; after this
story the editor opens, the section is drawn as the closest design in its category, and a grey note at the top of Layers says
"Grid on Home uses a design Inflozo could not load, so it shows Three Up, the closest one, until you change it. Your text is kept."
Behind the scenes, Inflozo can now retire a design from the Section Picker without touching any site that already uses it, and a
check stops every library change that would lose a setting a customer saved — a renamed or dropped setting must say where the
saved choice goes, and the editor and every compile carry it there. Nothing else on your screens changes.

**No question is open.** The owner ruled Question 1 option 1 on 2026-11-30 (R-303), which is what this spec planned: the
"compatibility redeploy" is its own Story 7.27c, straight after this one, so Dev builds the safety rules and the fallback only.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-J14's backward-compatibility contract is enforced for one of its three parts.
- **The catalog part is built** (Stories 4.9, 5.24a): `check-catalog.mjs` refuses a key any committed catalog held that is gone
  (`droppedFailures`, `:106`), a superseded key carries its override through `resolveStrings`' migration map (`catalog.ts:240`),
  and 7.27a's guard asks a `catalog key` entry for any `strings` change. One gap: a key's placeholder set may change in place, which
  appendix-h1 S3 forbids ("fixed at creation"), and nothing checks it across commits.
- **Designs:** 7.27a's guard refuses a unit that disappears, so a design is never deleted. But there is no way to supersede one —
  the `superseded design` kind exists and nothing reads it (`changelog.ts`: exempt "until Story 7.27b says what superseding
  changes"), so the Picker would offer a retired design forever.
- **Schemas:** nothing stops a release from removing a control, a control value, a content prop, a compile target or a binding
  context. A removed value is resolved to the default with no word (`controls.ts` `resolveControls`: "a stored value outside the
  offered set is the default") — the silent re-render FR-J14 forbids — and a shrunk compile target blacks out the editor
  (`docRefusal`, `lib/pilots.ts:74`).
- **The failed load:** an instance whose design id the library does not hold fails the editor's load (`read.ts:398`, through
  `docRefusal` → `pilot()`) and the compile (`compile.ts:1049`, `staleDesign`). R-300's finding names this as the failed load the
  criterion forbids. It is reachable in practice: a Vercel rollback of the app to a build older than a design a customer placed.

**Approach (planned as Question 1's option 1):**
- **Supersede is a release fact, nothing more.** A design is superseded when a release's `superseded design` entry names it. The
  set is derived from `CHANGELOG.json` and stored nowhere else. The Picker (`offeredOn`) and the ring (`ringFor`, except the
  instance's own design) leave it out. Nothing else reads it: placed instances, synthesis and the compile draw it exactly as before.
- **The guard holds every schema append-only, or carried by a control map.** It compares the library now with the library at each
  release's commit. Compile targets, binding contexts and content props only grow. A control, or one of its values, may leave only
  through the design's own `migrations` map — renamed, re-valued or dropped. Each map is held total, so a value the product could
  have stored always has somewhere to go.
- **The map is applied at every door a stored doc enters through:** the editor's read, a kept local copy, and the compile's read.
  It is one pure function, idempotent, over the live values, the dark overrides and each parked record by its own design's map.
- **The fallback.** Because maps are total, a migration never fails on a value Inflozo stored. So the one section that cannot
  resolve is one whose design id the library does not hold. It degrades to the nearest design (Design Notes) through the ring's own
  `switchControls`, so its values are parked under the old id (R-205), not lost. A grey note at the head of Layers says so on every
  canvas, and the compile ships the same nearest design.

**Frame (R-74):** none is drawn for the fallback's note. It is **D5a's Layers row**, `D5 Canvas Markers and Template Switcher.dc.html`
`:53-56` — the D5a row with a 9px hollow dot and 11.5px `ink-soft-aa` words. It is extrapolated as Story 5.19's `FeedlessNote` was,
measure for measure, at the same head of Layers. The Section Picker (S5a) and the ring are unchanged; they lose only a design
nothing supersedes today.

**The epic's criteria, word for word (R-195), and how this story meets each:**
- **Given** a library release after a project's last deploy (Story 7.27a's changelog) **When** the project is opened, compiled or
  redeployed **Then** the backward-compatibility contract holds: **designs are never deleted, only superseded** — hidden from the
  Picker, placed instances keep rendering — schema changes are append-only or ship a migration map, and the string catalog is
  inside the contract too
  - Never deleted: 7.27a's guard (a unit recorded and gone fails).
  - Superseded: the changelog's set; `offeredOn` and `ringFor` leave it out; the renderers never read it.
  - Append-only or a map: the guard's schema rules and `migrateDoc`.
  - The catalog: built (above), plus the placeholder-set history check.
- **And** because designs are never deleted, **a placed section can fail to resolve only when a schema migration fails**: that
  case, and only that case, degrades to **the design in the same category sharing the instance's `bindingContext` and
  `compileTarget` with the greatest content-schema overlap**, with a visible notice — **never a silent re-render, never a failed
  load, and no deletion path to build**
  - The guard holds every map total, so a migration cannot fail on a stored value. The degrade therefore answers the one case that
    remains — an unknown design id — with the note, never a failed load, and builds no deletion path.
- **And** *(R-300's finding, Story 7.27's Create, 2026-11-30)* `contentSchema` is the category's union, so every design in a
  category has the same content schema and "greatest content-schema overlap" never decides between candidates; this story's Create
  states the tie-break, or asks the owner (R-83) — today an unknown design id fails the editor's load (`read.ts`' `docRefusal`) and
  the compile (`staleDesign`), which is the failed load this criterion forbids
  - Stated, a routine call (Design Notes, "The nearest design"). Both doors resolve before they judge.
- **And** **a live site never changes except through a user-initiated redeploy plus this confirmation**, with one exemption: the
  compatibility redeploy, which re-ships a design that already ran — and **that exemption is narrow and carries only the
  compatibility fix**, never a pending library advance, a Style Pack change or an unconfirmed design update
  - *(Question 1, option 1: moves to Story 7.27c word for word.)* Until it lands, every redeploy a pending release touches asks
    (7.27a).
- **And** the deploy record **distinguishes a compatibility redeploy from a library-update redeploy**, so the two cannot be
  conflated after the fact *(pasted from Story 7.27a, R-300: this story writes `deploys.kind = 'compat_redeploy'`)*
  - *(Question 1, option 1: moves to Story 7.27c word for word, with `compat_redeploy`.)* This story writes no deploy kind.

## Boundaries & Constraints

**Always:**
- **The contract binds from release 1.** Release 1 is the baseline, and history before it is not compared. Each release's state is
  the library at the commit that first holds that release in `CHANGELOG.json`. Every commit on `main` deploys, so those states are
  exactly what production has served. A release with no schema change reads nothing more.
- **It binds every design, the provisional pilots included** (AD-35). A category story that re-authors a pilot ships a map for
  anything it removes; its snapshot may still change once.
- **The schema rules**, each failure naming the design or category, the field, and the release that held it:
  - `compileTarget` and `bindingContext` never lose a member, and `surface` never changes.
  - Every `controlSchema` control a release held is still declared, or the design's `migrations` maps it. Every value it offered is
    still offered, or the map carries it to a value the target offers now.
  - A declared `universals` narrowing only grows, and a universal undeclared at a release is never newly narrowed.
  - Every content prop path (nested list items included) is still declared with the same `type`, and a richtext's `marks` only grow.
    There is no content map: a prop no design reads any more stays in the union, unused.
- **The control map** is `design.json` `migrations: [{ control, to?: string | null, values?: { old: new } }]`, applied in array order:
  - `to` omitted keeps the name; `to: null` drops the control.
  - The guard holds each map's sources not live now (no live control by that name; or, with `values`, no value offered now). Its
    targets are offered now. So applying it twice changes nothing and it never rewrites a live value.
  - A release in which a design's map grew carries a `schema migration` entry naming that design.
- **Supersede:**
  - a `superseded design` entry names only design ids the library holds (`DESIGN_ID`);
  - a release of supersede entries alone records no digest;
  - `designVersion` does not count `superseded design` entries, because superseding changes nothing a site draws;
  - `touches` already returns false (7.27a).
- **`migrateDoc` is pure and lives in the library**, so the browser runs the same function. One server function, `resolveDoc`,
  wraps it with the fallback. `read.ts` and `compileInputOf` call it before `docRefusal`; `docRefusal` is unchanged, and so is the
  sync door (a client posting an unknown id is still 422).
- **The fallback is a design switch** (`switchControls`):
  - the old id's stored values are parked under it (its declarations are the stored names);
  - content stays, since it is the category's union;
  - a later Undo or ring return restores them, by R-205.
- **Every word comes from one object**, `FALLBACK_WORDS` (R-170). None counts the library.

**Ask First:**
- A category or design change the rules refuse that needs more than a control map, such as a content prop's type, or a value
  transform.
- A journal or hydrate path that brings a stored doc into the editor other than through `read.ts` or `designated`.
- Anything that would write a resolved doc back from a read.

**Never:**
- Build the compatibility redeploy, a `compatibility fix` kind, a `compat_redeploy` write, or the edit-lock exemption here
  (Question 1, option 1 → Story 7.27c).
- Delete a design, a prop or a catalog key, or add a deletion path. Filter superseded designs out of the canvas, synthesis, the
  compile or B14b.
- Cut a library release in this story: no design, category, preset or catalog file changes.
- Edit a committed release, `SCHEMA.sql`, the design export, or a generated file by hand. Show a library count.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Today's library | no supersede entry, no map | Picker, ring, canvas and compile unchanged; the guard passes | N/A |
| Superseded design | a test changelog's release naming `a17/1` `superseded design` | absent from `offeredOn` on every file and from another a17 design's ring; a placed `a17/1` draws, compiles and keeps itself in its own ring | N/A |
| Supersede-only release | entries all `superseded design`, digests `{}` | shape passes; no project is touched | N/A |
| Bad supersede | ids `["a17"]`, `["paper"]` or an id no release holds | the guard fails naming the entry | N/A |
| Value removed, no map | `a17/1`'s `per-row` loses `four` | the guard fails: "a17/1 · per-row: four — offered at release N and gone; keep it or map it" | `pnpm check` red |
| Value mapped | map `{ control: per-row, values: { four: three } }` + `schema migration` entry | the guard passes; a stored `four` reads `three` in the editor and the theme; its dark override and a parked record too | N/A |
| Control renamed / dropped | map `{ control: per-row, to: columns }` / `{ control: first-cell, to: null }` | the value moves to `columns` / is dropped; applying twice is the same doc | N/A |
| Map not total or live | a source still offered, a target not offered, or a map with no `schema migration` entry | the guard fails naming the map | N/A |
| Target or context shrinks | `compileTarget` loses `tag.hbs`; `bindingContext` loses one; `surface` changes | the guard fails | N/A |
| Content prop removed or retyped | `a17`'s `linkUrl` gone, or `text` → `richtext`, or a mark dropped | the guard fails; no content map exists | N/A |
| Universal narrowed | a design newly declares `universals.bg.values`, or drops a value | the guard fails | N/A |
| Catalog placeholder changed in place | a key's `{count}` becomes `{n}` | `check-catalog` fails naming the key and the commit | N/A |
| Kept local copy, old schema | a tab's IndexedDB doc from before a release, revisions equal | `designated` migrates it at hydrate; the canvas draws the mapped value | N/A |
| Unknown id, a design fits | Home holds `a17/99` "Grid", controls `{ per-row: two }` | the editor opens; Grid draws as Three Up with `per-row: two`; the note on every canvas; `parkedControls['a17/99']` holds the stored values; export and ship compile Three Up | logged by code and ids |
| Two candidates | a test library: `a17/1` and `a17/2` both fit; the stored pairs match `a17/2` more | `a17/2`; on a tie the lower number | N/A |
| Nothing fits | an unknown category, or no current design of it compiles to the file | `docRefusal`'s refusal, as today: a doc nothing in Inflozo writes | `read.ts` throws as today |
| Edit after the fallback | any edit on that doc, then ⌘S | the flush stores `a17/1` and the parked record; the next load has no note | N/A |
| Sync door | a client posts `a17/99` | 422, as today | N/A |

</frozen-after-approval>

## Code Map

- `packages/library/src/changelog.ts` -- the supersede set and its rules:
  - `supersededIn(c)` / `SUPERSEDED`: the ids of every `superseded design` entry;
  - `changelogFailures`: the supersede rules, and a supersede-only release passes `:82`'s digest rule;
  - `designVersion :147` skips `superseded design`. The header's "exempt until 7.27b" note is answered.
- `packages/library/src/placement.ts:155` -- `offeredOn` takes `superseded = SUPERSEDED`. `ringFor :215` drops superseded entries
  but `entry` itself. `samePartition` is the fallback's "sharing" rule; read it, don't copy it.
- `packages/library/src/contract.ts` -- NEW, pure. Contents:
  - the `ControlMigration` type;
  - `schemaFailures(then, now)` over `{ designs: Record<id, DesignJson>, categories: Record<cat, CategoryContent> }`, as the guard
    calls it;
  - `migrateDoc(doc, entryOf)`: controls, dark overrides and each parked record, by its design's map.

  Re-exported from `src/index.ts`. It imports only types, so the browser can load it.
- `packages/library/src/registry.ts:127,262` -- `DesignJson.migrations?` and the assembled entry's `migrations`.
  `validate.ts` holds the shape only (an array of `{ control, to?, values? }`); the history rules are the guard's.
- `packages/section-runtime/src/controls.ts:605` -- `switchControls`, the fallback's move. Read it, unchanged: for an unknown id the
  `from` declares the stored names.
- `tools/check-library-release.mjs` -- reads each release's commit (as `committedChangelogs :174` does), then the `design.json` /
  `content.json` of the designs and categories that release recorded, at that commit. Calls `schemaFailures` against disk. Controls
  first, as `:231-305`.
- `tools/check-catalog.mjs:106` -- `droppedFailures` also compares each key's placeholder set (`placeholdersOf`) with the committed
  one. Its control is caught, and not caught with the comparison removed.
- `apps/web/lib/pilots.ts:74` -- beside `docRefusal`: `resolveDoc(key, doc, held, ids = pilotIds) → { doc, fallbacks }`:
  - `migrateDoc` first;
  - then the nearest design for each id `pilotIds` lacks, if one fits.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/read.ts:386-399` -- `resolveDoc` before `docRefusal`. `EditorData` gains
  `fallbacks`, logged by key and ids.
- `apps/web/server/deploy/project-input.ts:157-168` -- `resolveDoc` before `docRefusal`. The compile's `staleDesign`
  (`compile.ts:1049`) stays as the pure compiler's backstop.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/editor.tsx:1080` -- `designated` runs `migrateDoc` over a doc the hydrate
  kept (`journal.ts` `hydrationFor` → `local`).
- `apps/web/lib/library-updates.ts` -- `FALLBACK_WORDS` and `fallbackSentence({ layer, page, design })`. Page labels come from the
  editor's own canvas labels.
- `apps/web/components/editor/auto-generated.tsx:44` -- `FallbackNote`: `FeedlessNote`'s shape, `role="status"`,
  `data-fallback-note`, one row per fallback. `components/controls/layers.tsx:523` mounts it beside `FeedlessNote` on every canvas.
- `apps/web/app/(app)/app/harness/editor/layout.tsx` + `lib/harness.ts` -- a header that plants an unknown id on Home, for the
  journey and floor rows.
- `tools/probe/run-verify-editor.cjs` -- walk step 128 and `STEP128_PLANT`, in step 127's shape.

## Tasks & Acceptance

**Execution:**
- [x] `packages/library/src/changelog.ts`, `placement.ts` + tests -- the supersede set; `offeredOn` / `ringFor`; the changelog rules;
  `designVersion`. Each assertion is seen red under a planted reversion.
- [x] `packages/library/src/contract.ts`, `registry.ts`, `validate.ts`, `index.ts` + `contract.test.ts` -- covers:
  - every schema rule and map rule in the matrix, each red, then green;
  - `migrateDoc`: rename, re-value and drop; dark overrides and parked records; idempotence.
- [x] `tools/check-library-release.mjs` -- the schema check across the releases' commits; in-memory controls first (a dropped value,
  a shrunk target, a retyped prop, a map with no entry), each caught, and not caught with the check removed. Prints no count it
  stores.
- [x] `tools/check-catalog.mjs` -- the placeholder-set history rule and its control.
- [x] `apps/web/lib/pilots.ts`, `read.ts`, `server/deploy/project-input.ts`, `editor.tsx` -- `resolveDoc` at both server doors;
  `migrateDoc` at `designated`.
- [x] `apps/web/lib/library-updates.ts`, `components/editor/auto-generated.tsx`, `components/controls/layers.tsx` -- the words and the
  note.
- [x] Tests:
  - `pilots.test.ts`: `resolveDoc` — the nearest design, the tie-break with handed-in ids, nothing fits, and parked values;
  - `read.test.ts` and `deploy-input.test.ts`: the fallback flows through, and the compile ships the nearest design;
  - `library-updates.test.ts`: the sentence;
  - `busy.test.ts` stays green.

  Each is seen red under a planted reversion.
- [x] `tools/keyboard/journey.spec.mjs` -- 7.27b (a): the harness's planted Home opens, and the note is a status a screen reader
  reaches. `floor.spec.mjs`: the note's measures against D5a at 1440.
- [x] `tools/probe/run-verify-editor.cjs` -- walk step 128 and `STEP128_PLANT` (Verification), written at Dev and run on the owner's
  go.
- [x] Propagation:
  - PRD FR-J14: a dated note on supersede, the maps, the total-map rule and the tie-break;
  - the spine's AD-2: a dated rule;
  - EXPERIENCE F4: the note;
  - appendix-h1 S3: the history check;
  - `docs/section-authoring.md` §6: superseding a design and writing a map;
  - the epic context.

  Then grep for `superseded design`, `staleDesign`, `docRefusal(` and `migrations` to confirm every reader is named.

**Acceptance Criteria:**
- Given the library as it stands, when `pnpm check` runs, then the release guard and the catalog check pass, and each new control is
  caught.
- Given a project whose Home doc holds an instance of a design id the library does not hold, in a category with a design that fits
  Home, when the editor opens, then it opens. The section is drawn as the nearest design, and every canvas's Layers opens with the
  note naming the layer, its page and the design it now shows.
- Given that project, when it is exported or shipped, then the compile succeeds and the theme draws the section as the nearest design.
- Given an edit to that doc and a save, when the editor reloads, then the doc holds the nearest design, `parkedControls` holds the
  old id's values, and no note shows.
- Given a release superseding a design, then no Section Picker or ring offers it, and every placed instance of it renders and
  compiles unchanged.
- Given the note beside `D5 Canvas Markers and Template Switcher.dc.html` D5a `:53-56`, then it **matches the frame**: the row, the
  dot, the type and the place, as `FeedlessNote` does. Only the words are new.
- Given every string this story adds, then none states a library total (count-agnostic).

### Review Findings

*Story 7.27b's Review (2026-11-30): five layers — Blind Hunter, Edge Case Hunter, Verification Gap and Acceptance Auditor as
subagents, and the Real-infra verifier (CI and Vercel read by a subagent; walk step 128 on production in the main session, on the
owner's in-session go — Verification). No question for the owner; four findings deferred with named owners; the dismissed findings
and why follow the patches. Each patch is Spec Change Log "Review".*

- [x] [Review][Patch] **A browser's kept copy could redraw a section silently after the app is restored.** The hydrate saves the
  server's docs to this device's record, so a doc the server drew as the nearest design (unsaved) sat in the record; once the app
  holds the original design again, the record — equal in revision — was adopted, showing the stand-in with no note and storing it
  with the next edit. `hydratedDoc`: a kept doc still showing a stand-in the server no longer draws, with nothing owed on that
  doc, is the server's [`lib/journal.ts` · `editor.tsx` hydrate · `journal.test.ts`]
- [x] [Review][Patch] **Three more ways a saved setting could be lost passed the guard**: a control losing `darkOverride` (its
  stored dark value ignored), a `dataBindings` query key going (its stored Source, Count or Order orphaned), a prop losing a
  `tokens` entry (R-27: it prints as literal text). Each now only grows, or the map drops the control; each red under its
  reversion [`packages/library/src/contract.ts` · `contract.test.ts`]
- [x] [Review][Patch] **The guard's history check could pass with nothing compared**: a unit a release recorded that `git show`
  could not read was left out of the state, and `schemaFailures` skips what a state lacks. An unread unit is now a failure, with
  a control through the reader's own path; a broken reader planted (the path's prefix dropped) turns the subject red
  [`tools/check-library-release.mjs` `stateOf`]
- [x] [Review][Patch] **An unreadable history crashed the guard instead of failing a named check** (the read moved to top level):
  read once, inside the checks [`tools/check-library-release.mjs`]
- [x] [Review][Patch] **The paywall's ring would still offer a superseded design** (AC "no Section Picker or ring offers it"):
  `paywallRing` leaves it out but for the one the canvas holds; latent until A32 [`placement.ts` · `placement.test.ts` · `editor.tsx`]
- [x] [Review][Patch] **The note's rows were keyed by their sentence**, so two alike sections gave duplicate React keys; they named
  the layer as it was loaded, not as renamed; and the filter that drops a row when its section is switched or deleted was untested.
  `fallbackNotes` (pure, keyed by doc and instance, the live layer name, the same empty list when there is nothing to say so Layers
  gets no new prop on every edit), executed in `library-updates.test.ts` [`lib/library-updates.ts` · `auto-generated.tsx` ·
  `layers.tsx` · `editor.tsx`]
- [x] [Review][Patch] **`assembleEntry` passing `migrations` through was tested nowhere**, and every door's map comes from it: a
  test now assembles a design with a map (red with the line removed) [`validate.test.ts`]
- [x] [Review][Patch] **`read.ts`' door was held by text loose enough to pass with the resolved doc unused or the fallbacks
  dropped**: it now asserts `const doc = resolved.doc`, `fallbacks.push(...)`, `fallbacks` in what `editorData` returns, the slice's
  end marker, and the hydrate's door — each reversion red; paths from `import.meta.dirname` [`read.test.ts`]
- [x] [Review][Patch] The catalog's placeholder rule would compare nothing if the committed defaults stopped arriving as text (it
  skips a non-string): the subject check now refuses that; and its message printed `{}` for a key with no placeholders
  [`tools/check-catalog.mjs`]
- [x] [Review][Patch] The live-source control had no negative half (the schema and entry rules pass it) [`check-library-release.mjs`]
- [x] [Review][Patch] `compileInputOf` read every design again for each doc, and `docRefusal` again after it: one map for the
  project, as `read.ts`' `entries` [`server/deploy/project-input.ts`]
- [x] [Review][Patch] The note's mount sat between D5a's marker comment and the marker it describes [`layers.tsx`]
- [x] [Review][Patch] Walk 128's export waited out the download's five and a half minutes after a refused export [`run-verify-editor.cjs`]
- [x] [Review][Patch] The authoring guide did not say superseding cannot be undone, nor how to rename a control twice; it now does,
  with the Review's three rules [`docs/section-authoring.md` §6; AD-2's and FR-J14's dated notes]
- [x] [Review][Defer] A section of a category this app does not know (a rollback past a new kind), or one whose category has no
  un-superseded design offered on its file, still stops the editor and the compile — the spec's own "Nothing fits" row → DW-414
  (Story 7.27c's Create, to the owner)
- [x] [Review][Defer] A paywall design whose id the app does not hold stops the editor (`resolveDoc` skips non-placeable ids) →
  DW-415 (Story 10.107)
- [x] [Review][Defer] A map renaming a control a custom setting drives leaves `bound_to.controlKey` naming nothing → DW-416 (Story 9.1)
- [x] [Review][Defer] A kept copy naming an unknown id is set aside whole, unsent edits included (`vanishedDesign`, pre-existing)
  → DW-417 (Story 15.1)

**Dismissed, with the reason:**
- "The compile ships the nearest design with no notice": every ship and export starts in the editor — the card's Review and
  redeploy opens `?ship=1`, Sites' Download theme opens `?export` — where Layers shows the note; AC 3 asks the compile to succeed.
- "A kept local copy holding the unknown id is adopted": the hydrate's `vanishedDesign` refuses a record naming an id the server's
  `entries` lack, so the server's resolved doc wins (the opposite direction was real, and is the first patch).
- The sentence's "until you change it", and the note lasting until the reload after a save: the spec's words and its Change Log.
- No way back to the original design after a save in the rollback window: R-205 — it is parked, and the ring's return restores it.
- `role="status"` on a row present at mount: `FeedlessNote`'s pattern and the spec's; the journey reaches it as a status.
- The note above D5a's marker: AC 2, "Layers opens with the note".
- `fallbackPage` printing a raw key: only for a key with no canvas, and `read.ts` skips orphan route docs before resolving.
- PRD and EXPERIENCE keep the epic's sentence with a dated note after it: the project's propagation convention for live docs.
- `c.values` may be missing: `ControlDef.values` is required, and the validator holds it.
- "List items' sub-props are not held": `props` is flat by dotted path (`items[].label`), so each is a prop the rules walk.
- A shallow clone compares the library with itself: the project's rule — CI's `check` reads the whole history and says so.
- One `git show` per unit per release: the guard runs in under half a second today.
- `SUPERSEDED` cannot be handed to the app's callers: the spec's "by construction" — only `offeredOn`, `ringFor` and now
  `paywallRing` read it, each tested with a set.
- Totals written in "Executed — Dev": they record what a run printed, as every spec's Verification does.
- `fallbackSentence` and `FB` as pass-throughs: the spec names `fallbackSentence`; `FB` is the journey's alias.
- A map's keys reordered asks for a `schema migration` entry: a harmless false ask, one entry.
- A lowered `max` or `maxChars`: nothing stored is dropped — the limits govern editing (the panel's add, remove and typing), and the renderers never read them.
- An open tab on the newer bundle after a rollback is refused 422 on save: the spec keeps the sync door as it is; its next load
  serves the restored app.

## Spec Change Log

- **2026-11-30, Dev — routine calls, each told to the owner in one line:**
  - **The owner's test sets Per row to Four, not Two.** The plant stores Grid at Per row Two, so pressing Two changes nothing,
    ⌘S has nothing to store, and the grey row would still show after the reload. Four is a real edit (walk step 128 makes the
    same one).
  - **The note shows while the section still shows the design it fell back to** (the server's `fallbacks`, filtered by the live
    doc): it goes on the reload after a save, and at once if that layer is deleted or switched to another design. Within the
    session that saved, it stays until the reload.
  - **A map that changed in any way** (not only one that grew) needs its `schema migration` entry — a map edited in place changes
    what an old value becomes.
  - **`to: null` is allowed in `design.json`**: the one exception to the validator's no-null rule, since it is the map's own word
    for a dropped control. The validator holds the shape; history is the guard's.
  - **A rename onto a control already stored keeps the stored value** and drops the old one: a map never rewrites a live value.
  - **A `superseded design` entry covers no digest**, and a release of supersede entries alone that records one fails: a change
    to the design's files is a `design update`'s to name.
  - **The guard's new controls run over A17 #1's shape held in the guard**, not read from disk, so a library edited on disk
    leaves them their own result (7.27a's review rule); the subject on disk is the check after them.
  - **The page in the sentence**: the site doc's sections read "every page", a page 2's "{Canvas} page 2" (Layers' and the pill's
    words).
  - **The floor row reads the dot's 1.5px border as authored**: Chromium snaps a used 1.5px border to a whole device pixel, so
    the computed width cannot say it. Every other measure is computed.
  - **Walk step 128 needs no gate variable**: it writes no T1, only a throwaway production account, as the walk's other
    production plants do — run on the owner's go.
  - **`docRefusal`'s other callers are write doors** (the sync route, the routes page's `writeListedStart` and `restoreTemplate`)
    and stay unchanged, so a doc naming an unknown id is still refused where it would be written.

- **2026-11-30, Review — routine calls, each told to the owner in one line:**
  - **Three more schema rules** beside the Boundaries' list, because each loses a setting a customer saved: a control that took a
    dark value still does (or its map drops it), a `dataBindings` query key only grows, and a prop's `tokens` only grow.
  - **A browser's saved copy gives way to the real design**: after the app is restored, a page this browser kept while a section
    was shown as its nearest design opens on the real design — unless the customer edited that page, whose edit stores the stand-in
    as a save would.
  - **The paywall's ring leaves a superseded design out too**, but for the one the paywall holds (latent until A32).
  - **The note's rows name the layer as it is now** (renamed in the session, the row follows), one row per section even when two
    read alike.
  - **A section of a kind this app does not know still stops the editor**, as the spec's "Nothing fits" row says; it is DW-414,
    for Story 7.27c's Create to put to the owner.

## Design Notes

**The nearest design (R-300's finding, stated):**
- **Candidates** are the category's designs that are not superseded and that `offeredOn` the instance's file. An unknown id has no
  binding context or targets of its own, so "sharing" means "works where the section stands".
- **Ranking:** content overlap ties by construction, so rank by how many of the instance's stored `(control, value)` pairs the
  candidate offers unchanged. Ties go to the lower design number.
- **Nothing fits:** `docRefusal`'s refusal, as today.

**Why the maps are held total:** a runtime "migration failed" would need its own notice, its own logging and its own tests, for a
case the guard can refuse at build time. Refusing it there is the stronger promise and the smaller build. The degrade is kept for the
one case a build cannot see: a stored id from a newer app than the one serving it.

**The words (`FALLBACK_WORDS`, R-170):** `fallbackSentence`: "{Layer} on {Page} uses a design Inflozo could not load, so it shows
{Design}, the closest one, until you change it. Your text is kept." An empty layer name reads as the old id's category title.

**Routine calls, each told to the owner in one line:**
- **The tie-break:** the candidate keeping the most stored settings, then the lower number.
- **The fallback answers an unknown id;** a migration cannot fail, because maps are total.
- **The note shows on every canvas** until that doc is saved: it names its page, so it cannot hide on a template you never open.
- **Supersede is a changelog entry and nothing else:** no design file moves, so no site is asked.
- **Controls get a map; content props do not:** the union keeps an unused prop harmlessly.
- **The contract starts at release 1, and binds the provisional pilots too.**

## Questions for the owner

### Question 1 — Give the "compatibility redeploy" its own story, 7.27c?

Story 7.27b has two halves, and each could ship alone.

**The first half is this spec, the safety rules for changing Inflozo's library:**
- a design can be retired from the Section Picker but is never deleted;
- a library change can never lose a setting you saved;
- a section whose design cannot be loaded shows the closest one with a note, instead of stopping the editor.

**The second half is the "compatibility redeploy."** When a Ghost update breaks a design and Inflozo ships a fix, you could redeploy
just that fix with one press: no Updates step, even while another tab holds the editor. It needs:
- a database change;
- a new button that no drawn screen shows;
- a real compatibility fix to see it on the live site. None can exist until the watch that finds one, Story 9.1.

**Example:** Ghost 7 stops supporting something Three Up uses. Inflozo fixes Three Up and marks the fix "compatibility". With the
second half built, your project card offers "Redeploy the fix". It ships only that fix and records it as a compatibility redeploy
in your history.

1. **Two stories, in order. 7.27b is this spec. 7.27c, straight after it, takes the compatibility redeploy and "the deploy record
   distinguishes a compatibility redeploy from a library-update redeploy", word for word. (RECOMMENDED)**
2. Keep one story: this spec grows to hold the compatibility redeploy before Dev, with its database change pushed first.

**Ruled: option 1 (owner, 2026-11-30) — R-303.** *"Two stories, in order. 7.27b is this spec. 7.27c comes straight after it and
takes the compatibility redeploy, plus the rule that the deploy record tells a compatibility redeploy apart from a library-update
redeploy, word for word."* This spec is 7.27b, renamed "The backward-compatibility contract"; Story 7.27c's card in `epics.md`
holds the moved criteria word for word, with what this Create found the path needs.

## Owner's manual test

**Before you start:** Deploy planted one new Free test account on your go (2026-11-30, about 6:02 PM your time):
**`umngkmr+fallback727b@gmail.com`**. It has one project, **"Fallback test"** (`d6728da2-23d8-4adf-871a-0b2b70145454`), with no site linked. Its Home
holds four sections: Hero, **Post Grid — Three Up**, Newsletter, and last, **"Grid"**, stored with a design id Inflozo does not
have (`a17/99`, Per row Two), as an older version of the app could leave behind. Planting it took a direct database write: the app
itself refuses to save such a section. You sign in only as that account. When your test is finished, tell Claude, and it deletes
the account.

1. **URL:** `https://app.inflozo.com/sign-in`. **Screen:** Sign in. **Do:** sign in with the plant's address and open the link that
   arrives. **Type:** `umngkmr+fallback727b@gmail.com`. **See:** Projects, with "Fallback test".
2. **URL:** `https://app.inflozo.com/projects/d6728da2-23d8-4adf-871a-0b2b70145454`. **Screen:** the editor, on Home. **See:**
   - the editor opens (before this story it refused to);
   - the canvas shows **Grid**, the last section, as **Three Up** post cards, two per row;
   - at the top of Layers, a grey row: "Grid on Home uses a design Inflozo could not load, so it shows Three Up, the closest one,
     until you change it. Your text is kept."
3. **URL:** `https://app.inflozo.com/projects/d6728da2-23d8-4adf-871a-0b2b70145454`. **Do:** switch the template to **Post** with the switcher at the top. **See:** the same grey row at the top of Layers.
4. **URL:** `https://app.inflozo.com/projects/d6728da2-23d8-4adf-871a-0b2b70145454`. **Do:** switch back to **Home** and press **+** to open the Section Picker. Choose **Post Grids**. **See:** **Three Up** offered
   as before.
5. **URL:** `https://app.inflozo.com/projects/d6728da2-23d8-4adf-871a-0b2b70145454`. **Do:** close the Picker. Select **Grid** (its row in Layers) and set **Per row** to **Four**. **See:** four cards per row.
6. **URL:** `https://app.inflozo.com/projects/d6728da2-23d8-4adf-871a-0b2b70145454`. **Do:** press **Ctrl+S** (⌘S on a Mac), wait for "Saved", then reload the page. **See:** no grey row. Grid is Three Up with
   four per row.

## Owner's test findings

**Owner's test (owner, 2026-11-30): passed.** The owner replied *"passed"* on the deployed site (`dpl_5MCJH92PrxVK5FHuKJBK9uynBPYZ`,
`https://app.inflozo.com`). No findings.

**What production showed before the record.** GET-only reads, keys read in process by name: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`
(auth admin user, `projects`, `project_templates` of "Fallback test" `d6728da2-…`). All times UTC, 2026-11-30; the plant at 12:33:
- `umngkmr+fallback727b@gmail.com` signed in at 12:38:58 (step 1), after the plant's own sign-in.
- Home saved at 12:40:55 (steps 5 and 6): Grid stored as `a17/1` with `{"per-row":"four","first-cell":"off"}`, and its
  `parkedControls` holding `{"a17/99":{"controls":{"per-row":"two"},"darkOverrides":{}}}`, the planted values (R-205). The other three
  sections unchanged.
- Steps 2–4 and 6's reload write nothing, so they leave no row; the save above could only follow the editor opening on the planted
  `a17/99`.

The plant's account and project are left in place; deleting them is owed on the owner's go.

## Verification

**Commands:**
- `pnpm check` -- expected: lint, typecheck and every test green. `check-library-release` prints its controls caught (the new schema
  controls among them) and "the library equals release {LIBRARY_VERSION}". `check-catalog` prints its placeholder control caught.
- `node tools/check-library-release.mjs` after a planted removal of `four` from `a17/1`'s `per-row` -- expected: it fails naming
  `a17/1 · per-row: four`. Revert, and it passes. This is the control, on disk.
- `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27b"` -- expected: journey (a) and the floor row pass. Then the whole run once,
  with no new red.
- `python3 tools/doc-audit.py --check` (twice) -- expected: green.
- No matrix run: this story changes no design file.

**Real infrastructure (R-82):**
- **Walk step 128** on production, with the plant written by the service role, on the owner's in-session go. No T1 write is needed.
  It asserts:
  - the editor of a project whose Home doc holds `a17/99` "Grid" opens;
  - the canvas carries `a17-1` markup for Grid;
  - every canvas's Layers opens with `fallbackSentence`'s words;
  - the Picker's Post Grids offers Three Up, as on the control project;
  - **Download theme** answers 202 and its zip draws Grid with `a17-1` markup (before this story: `staleDesign`);
  - an edit, then ⌘S: the stored doc holds `a17/1` and `parkedControls['a17/99']` with the planted values;
  - after a reload, no note.

  **The step's control** is the same account's second project, unplanted: no note, and an export 202. Afterwards the account is
  deleted.
- **Vercel:** the deployment is READY on `app.inflozo.com`.
- **CI:** `check`, `rls` and `deploy` are green on the Dev and Review heads, read through the public API.

**Executed — Dev (2026-11-30, Node 24.18.1):**
- `pnpm check` -- exit 0 on the final tree (2m46s): lint and typecheck passed, and every package's tests passed with 0 failing
  (`apps/web` 1249, `packages/library` 317, `section-runtime` 442, `theme-compiler` 228, `ghost-shim` 47). `check-catalog` ran its controls first, the new placeholder control among them, then PASS.
  `check-library-release` ran its controls first, the five new contract controls among them, every one caught, then printed
  "PASS — the library equals release 2"; its contract check read each release at the commit that first holds it (`f88feab3`).
- **The guard's control, on disk:** `four` removed from `a17/1`'s Per row in `design.json` → `node tools/check-library-release.mjs`
  exit 1, naming `a17/1 · per-row: four — offered at release 1 and gone; keep it or map it` (and the same at release 2), beside the
  unit's new digest. The in-memory controls stayed green with the disk dirty. Restored (`git diff --quiet`), it passed.
- **Planted reversions, each red on its own test and restored byte for byte:**
  - 27 in the library: the supersede rules (4), `designVersion`, `offeredOn`, `ringFor` both ways, and every schema, map,
    `migrateDoc` and shape rule;
  - 12 in the app: `resolveDoc` (the fallback, the ranking, the tie-break, the parking, the file filter, the maps, the empty layer
    name), both doors, `designated`, and the sentence and its page;
  - 4 in the tools: the guard's schema, map and entry rules, each taken out of the subject's check, and the catalog's placeholder
    comparison. The map rule's control first stayed green with the rule removed (it called `mapFailures` directly). It now runs
    through the subject's own `contractFailures`, and goes red;
  - 3 in the keyboard gate: the Layers mount removed, the note's `role="status"` removed, and the note moved below the site
    group. Each turned 7.27b's rows red.
- **Keyboard:** `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27b|uses no pointer" --repeat-each 2`. Run 1: 5 passed and 1
  failed — the floor row's first paint on a cold `next dev` (`painted`, the first test of the run; the known cold-start class).
  Run 2: 6 of 6. The whole run, once: **425 passed, 0 failed** (37.8 min).
- `python3 tools/doc-audit.py --check`, twice -- the first regenerated INDEX and the story board, the second PASS.
- `pnpm build` + `node tools/check-traces.mjs` -- green: every route carries its files, and no client chunk carries the font
  pool.
- No matrix run: no design file changed.
- **The propagation grep:**
  - `superseded design` is read only by `changelog.ts` (the rules, `touches`, `designVersion`, `supersededIn`), and through
    `SUPERSEDED` by `offeredOn` and `ringFor`;
  - `staleDesign` is the compiler's backstop, with its words in `lib/deploy.ts`, unchanged;
  - `docRefusal(` is called by `read.ts` and `compileInputOf` after `resolveDoc`, and by three write doors that are unchanged: the
    sync route, and the routes page's `writeListedStart` and `restoreTemplate`;
  - `migrations` is read by `registry.ts`, `validate.ts`, `contract.ts` and the guard. The string catalog's own `migrations` is
    unrelated.
- **Real infrastructure (R-82): none touched at Dev.** Walk step 128 and `STEP128_PLANT` are written. `node --check` passes, and
  its imports were executed under Node 24. They were not run: they write a throwaway account and a planted doc to production
  (no T1), which is the main session's to run on the owner's go.
- **The main session's own checks, before the commit (Node 24.18.1):**
  - `pnpm check` on the final tree: **exit 0**. `check-catalog` printed its placeholder control caught, then PASS.
    `check-library-release` printed its five 7.27b controls caught, then the contract check ("each release read at the commit
    that first holds it"), then "PASS — the library equals release 2".
  - **The guard's control, on disk, again:** `four` taken out of `a17/1`'s Per row → exit 1, naming `a17/1 · per-row: four —
    offered at release 1 and gone; keep it or map it` (and release 2). The in-memory controls stayed green with the disk dirty.
    Restored from a copy (`git diff --quiet`), it passed.
  - **One planted reversion of a door:** `compileInputOf` without `resolveDoc` → `deploy-input.test.ts`' 7.27b test red (8 pass,
    1 fail). Restored, 9 of 9.
  - **Keyboard:** `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27b|uses no pointer"` → **3 of 3 passed** on the first run:
    journey 7.27b (a), the floor row at 1440, and the pointer-free sentinel.
- **The matrix, row by row:** every row maps to a test that ran in `pnpm check` or the keyboard gate above, with two that do not
  have their own:
  - **"a placed `a17/1` draws, compiles"** while superseded: by construction. `SUPERSEDED` is read only by `offeredOn` and
    `ringFor`, so the renderers and the compile run the code they ran before. `ringFor` keeping the instance's own design is
    tested.
  - **"Edit after the fallback"** (the flush stores `a17/1` and the parked record; the next load has no note): the parking is
    `pilots.test.ts`' and the flush is the ordinary sync of the doc the editor holds. The stored row after ⌘S, and the reload
    with no note, are walk step 128's, at the Review.

**Executed — Review (2026-11-30, Node 24.18.1), before the first Review push:**
- `pnpm check` on the patched tree -- exit 0: lint, typecheck, every package's tests with 0 failing; `check-library-release`
  printed its controls caught (the reader's own control among them) and PASS; `check-catalog` its placeholder control and PASS.
- **Planted reversions, each red on its own test and restored byte for byte:** the three new schema rules (dark value, query key,
  token), `paywallRing`'s filter, `assembleEntry`'s `migrations` line, `read.ts`' `const doc = resolved.doc` and its
  `fallbacks.push`, `hydratedDoc`'s rule, and `fallbackNotes`' design test.
- **The guard's reader, broken on purpose** (`unitJson`'s `git show` path without `packages/library/`): the subject check FAILS,
  naming each unit it could not read at `f88feab3`. Restored, PASS.
- `bash tools/keyboard/run-keyboard-gate.sh -g "7\.27b|uses no pointer"` -- 3 passed: journey 7.27b (a), the floor row at 1440,
  and the pointer-free sentinel.
- `python3 tools/doc-audit.py --check`, twice -- the first regenerated the story board, the second PASS.
- **CI on the Dev head `8c784485`:** `rls` and the matrix green; `check` still running when this push was made.

**Executed — Review, real infrastructure (R-82), on the owner's in-session go ("Go, up to 4 runs"):**
- **CI on the Dev head `8c784485`** (read with `GITHUB_TOKEN`): `check`, `rls`, `deploy` and the Render matrix green.
  **Vercel** (`VERCEL_TOKEN`): `dpl_2scjNyD6dwKpvTnq5hXXoC1K8gvR` READY on production, built from `8c784485`.
- **Walk run 1 — steps 1–5 and 128 on production, at the Dev head** (a cut copy run from a clean worktree at `8c784485`, the
  four keys read in-process by name): **0 FAIL, 49 PASS.** The walk named the READY deployment built from its HEAD; then:
  - the plant: "Fallback test"'s Home stored "Grid" under `a17/99` at Per row Two, written by the service key (HTTP 200);
  - 128a: the editor OPENS, the canvas carries `a17/1`'s markup at Per row Two, and Layers opens with the sentence on every
    canvas with Layers (home, post, page, tag, author, custom-signup, custom-signin, custom-member-home, error), naming Home;
  - 128b: the control project opens with no note, and both Pickers' Post Grids offer `a17/1`;
  - 128c: Download theme answers 202 on both, and the planted zip's `home.hbs` marks "Grid · Post Grids · Three Up" with
    Grid's partial drawn as `a17/1` at Per row Two (before this story: `staleDesign`);
  - 128d: Per row Four and ⌘S store Grid as `a17/1` at Four with `parkedControls['a17/99']` holding the planted values; after a
    reload, no note;
  - finally: no export object left, F deleted with its projects, users and projects counted back; zero CSP violations; A and B
    deleted, users and projects unchanged.
  **The step's control** — the same account's unplanted "Fallback control": no note and an export 202, as above.
- **CI on the Review head `77fb1eea`:** `check`, `rls`, `deploy` and the Render matrix green. **Vercel:**
  `dpl_DG6PTRRvyiTC5ZadB7v4rEY8mp1x` READY on production, built from `77fb1eea` — the Review's patches live.
- **Walk run 2 — the same cut at the Review head** (the worktree moved to `77fb1eea`, the cut rebuilt from its walk): **0 FAIL,
  49 PASS**, every step 128 row as in run 1 (the note now drawn through `fallbackNotes`), F, A and B deleted, users and projects
  counted back, zero CSP violations. Two of the owner's four runs used; the account plant for his test is Deploy's
  (`STEP128_PLANT`).
- **The Real-infra verifier (read-only subagent):** CI read for `8c784485` with two negative controls — a sha with no runs
  answered `total_count=0`, and 7.27a's `293ed097` read as `deploy` failure — so the green read means something; `deploy`'s
  shallow `vercel build` re-ran the new contract check and passed. R-99: no file under `supabase/` and no new `.from(` / `.rpc(`
  in the diff, so production's schema needs nothing. Unauthenticated GETs: `app.inflozo.com/` 307 to `/sign-in`, `inflozo.com`
  200, and `/harness/editor` 404 — the harness's planting header is not reachable on production. No finding.

**Executed — Deploy (2026-11-30, Node 24.18.1; keys by their variable names, read in-process, never on argv, no value printed; the
production writes on the owner's in-session go, "1. Go, up to 3 tries (RECOMMENDED)", run in the main session):**
- **Deployment: `dpl_5MCJH92PrxVK5FHuKJBK9uynBPYZ`** (`inflozo-h124hktap-umangkagathara.vercel.app`), READY, target production,
  built from `182d756f` (the Review's last commit), aliased to `app.inflozo.com`, `inflozo.com` and `www.inflozo.com`
  (`VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT`, `v6/deployments` and `v13/deployments/{id}`); `https://app.inflozo.com/sign-in`
  and `https://inflozo.com/` answer 200. CI on `182d756f` green: run 46409811193 (`check`, `rls`, `deploy`) and the Render matrix
  46409811205 (`GITHUB_TOKEN`, read only). `git diff --stat 77fb1eea 182d756f -- apps packages tools supabase` is empty, so it
  serves the same app as the Review head's `dpl_DG6PTRRvyiTC5ZadB7v4rEY8mp1x`.
- **Schema: none.** `git log 4a5f5669..182d756f -- supabase/` is empty: no migration to apply, no RLS gate to re-run (CI's `rls`
  green).
- **Before the plant, read only** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, Auth Admin `GET users`): 28 users, and
  `umngkmr+fallback727b@gmail.com` not among them.
- **The owner's test plant** — walk step 128's `STEP128_PLANT=umngkmr+fallback727b@gmail.com` (no T1 write), as a cut copy (steps
  1–5, hand back, then 128, then the walk's `finally`) from a clean detached worktree at `182d756f` (`tools/probe/.env` linked in,
  never copied; the copy never committed; the worktree removed after), the launcher reading `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `VERCEL_TOKEN` and `VERCEL_TEAM_ID` in-process; the walk confirmed `dpl_5MCJH92P…` READY and built from its HEAD before it started:
  - **Run 1 of 3: 0 FAIL, 43 PASS**, no `stall` note (12:32–12:33 UTC): "Fallback test" (`d6728da2-23d8-4adf-871a-0b2b70145454`)
    seeded, its Home given "Grid" under `a17/99` at Per row Two by the service key (HTTP 200); 128a: the editor OPENS, the canvas
    carries `a17/1`'s markup for Grid at Per row Two beside the seed's own Three Up, and Layers opens with `fallbackSentence`'s words,
    a status; the lock handed back and nothing edited; A and B deleted, users 28 → 29 and projects 21 → 22 (one each kept by the
    plant), zero CSP violations.
- **Read back afterwards, GET only** (`SUPABASE_SECRET_KEY`): the account's entitlement `free`, one project "Fallback test" (slug
  `fallback-test`, `linked_site_id` null), templates `home`, `post`, `site`; Home holds Hero — Latest Post `a4/13`, Post Grid — Three
  Up `a17/1`, Newsletter — Inline Row `a22/1`, then Grid `a17/99` `{"per-row":"two"}`; no `parkedControls`.
- **Owed after the owner's test, on his go:** `umngkmr+fallback727b@gmail.com` deleted (its project goes with it).
- **The owner's test (R-80): pending.**
