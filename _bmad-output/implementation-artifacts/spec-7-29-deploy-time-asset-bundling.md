---
title: 'Story 7.29 — Deploy-time asset bundling'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '5b5203f15cd360329860466723670295e615c073'
owner_test: none
review_loop_iteration: 1
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-28-credits-and-white-label.md', '{project-root}/_bmad-output/implementation-artifacts/spec-7-26-theme-zip-export.md']
---

## In plain English

After this story, every image you place in a section travels inside the theme Inflozo sends to your Ghost, in four sizes,
so a phone downloads the small one and your live site never fetches a picture from Inflozo; in the editor the same image
is shown straight from Inflozo's storage. Before every deploy and every theme download, Pre-flight now weighs the whole
theme, and a theme too big to send stops on a red row that names the images taking the most room, links to where they sit,
and keeps Ship it greyed; a theme may be at most 45 MB. You will not see any of it yet: no section can hold an image of your
own until the image library (Epic 8) and the first headers with a logo (Story 9.1), so you ruled that the hand test moves
there (Question 1).

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** FR-K5's deploy half, FR-J3's pictures and theme-size budget, and FR-J5's bundled-asset `srcset` exist only as text:
- the deploy and the export hand the compile `assets: {}` (`project-input.ts:264`), and nothing in the app reads an `assets` row
  or a Storage object;
- a picture reaching the theme today would be a URL written as user text, with no `srcset`, and `checkGhostMarkup` rule 4 would
  refuse any `srcset` that is not `srcsetExpr` of a Ghost field;
- nothing weighs a theme before it is sent. Ghost's own refusal is only read after the upload (`tooBig`, 7.18a), and our own
  store refuses an artefact over **50 MiB** (`LIVE_COPY_MAX_BYTES`'s note, read at Story 7.22) as an infrastructure failure;
- no inline icon's bytes are counted anywhere (DW-108's budget half);
- the promoted picture writes no `srcset` over a section's own picture (DW-354, `core.ts:1415`'s `ponytail:` note).

No customer can place an image yet: there is no upload (Epic 8), and no library design declares an `image` prop until Story
9.1 (A1's authored logo, DW-150). So this story is proven on fixtures, on planted rows in production and on T1.

**Approach:** The shell reads the project owner's `assets` rows that its visible sections' image props name, and their
rendition bytes from the `assets` bucket. The compile copies only the files its own markup references into `assets/images/`,
named from the row's content hash. The runtime writes `src` and `srcset` as `{{asset}}` expressions over the fixed 400 / 800 /
1600 + original set, never `image_sizes`, and the promoted picture asks on both branches.

One pure measure checks the three limits after the zip, and a guard checks the rows' stored sizes before any bytes are
downloaded *(R-311, owner, 2026-12-01, Question 3: each picture's original, `bytes`, once per file)*. Over a limit, Pre-flight blocks on a check row naming what takes the most room, for both deploy and export.

The canvas route serves a real asset id from Storage through a short-lived signed URL. The T1 recorder proves Ghost serving
the bundled files and records Ghost's real limits; the limits live in one table (Design Notes § Ruled values).

**No question is open.** The owner ruled both option 1 on 2026-12-01 ("1, 1"), which is what this spec planned *(and the
Review's Question 3, option 1 — R-311 — moved the guard's measure, dated where it lands)*:
- **R-309** — the over-budget message's hand test moves word for word to Story 9.1, with the test of the logo packed into the
  theme; this story is `owner_test: none`, Done on its Deploy commit;
- **R-310** — a theme may be at most 45 MB (45 MiB), under today's 50 MiB storage ceiling.

## Boundaries & Constraints

**Always:**
- **The owner's own rows, read by the server.** The read runs on the service role, so it filters `user_id` to the project's
  owner. Every object name it downloads must have the owner's id as its first folder in the `assets` bucket. Another account's
  id in a doc is never read and never shipped: it is unset, as an unknown id is today.
- **Only what the theme references ships.** After rendering, the compile writes exactly the `assets/images/` files that some
  emitted template names in an `{{asset "images/…"}}` expression. A picture on a tag without `sizes` ships its original
  alone. A hidden section's picture is never read.
- **The fixed set, never `image_sizes`** (AD-12, FR-J3). The keys are `400`, `800`, `1600` and `original`; any other key in
  `renditions` is ignored. Each candidate's width descriptor is its key, and the original's is the row's `w` when it is a
  positive integer not already in the set. A `srcset` is written only on a tag that carries the design's own `sizes`.
- **The compile never decodes an image** (AD-12). It copies bytes through a callback the shell fills, as `fonts` does.
- **AD-36: the file name is rebuilt, never interpolated.** It is `{hash16}` (the first 16 characters of the row's `hash`,
  which must be lowercase hex) plus `-{key}` for a rendition, plus the extension the mime allowlist gives (Design Notes).
  - The runtime accepts a bundled path only if it matches `BUNDLED_PICTURE_RE`.
  - No text from an `assets` row reaches a theme file. `display_name` appears only in Pre-flight's words.
- **One table and one measure.** The limits are `THEME_BUDGET`, and `themeBudget` is the only judge.
  - Deploy and export both run it on the zip they would store.
  - The guard runs before the download, over the rows' `stored_bytes`. *(R-311, owner, 2026-12-01: over each picture's original,
    `bytes`, once per bundled name — the one file every placed picture sends.)*
  - Both produce the same `Finding` (code `theme-too-big`), stored in the `quality` verdict.
  - When it fires, nothing is stored, nothing is uploaded, and Ship it is greyed by `fixErrors` through the existing check-row
    path.
- **The words live in one list** (`DEPLOY_WORDS`, R-170), and every size is printed with `themeSize`. "Image" is the word,
  as the S8b frame says it.
- **A changed picture makes the artefact stale.** The rows read (id, hash, `renditions_version`, `renditions`, mime, w)
  join `ProjectRead.reads`.
- **AD-13: no bytes in a response.** Picture bytes stay inside the function. The canvas answers a 302 to a signed URL.
- **R-82 and the classifier:** every T1 write and every production write, read or plant runs in the MAIN session, only on the
  owner's go given in that session, and never through a subagent.

**Ask First:**
- Raising the Storage project's 50 MiB file size limit. That limit is the owner's call (Story 7.22).
- Any `THEME_BUDGET` number other than the ruled table. Ask also when a probe observes a limit lower than the one the table
  assumes.
- Any edit to Story 8.1's card beyond appending the dated contract sentence (Task 13).

**Never:**
- No image codec (`sharp` or any other), no resizing and no re-encoding, in the compile or in the shell.
- None of Epic 8's work:
  - no upload, no Image Picker change, no usage index;
  - no "compile blocks until resolved" for a deleted image (that is FR-K4, Story 8.4);
  - no per-image weight warning. S8b draws one ("hero.jpg is 2.1 MB … We'll convert it to WebP on upload"); FR-K2 converts
    at upload, and 7.18b's row list left it out.
- No `image_sizes` candidate on a bundled picture, and no Storage or CDN URL in any theme file.
- No change to a picture Ghost hosts: `data-bind-srcset` and `srcsetExpr` stay as Story 7.6 left them.
- No migration and no Schema phase. The `assets` table, its grants and the four buckets stay as they are.
- `zip.ts` is not changed: it still deflates every entry, pictures included.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bundled picture, responsive | An image prop holds the owner's id. Its row is WebP with `400/800/1600/original` and `w` 2400, on an `<img sizes="…">` | Four files `assets/images/{h}-400.webp` … `{h}.webp`. `src="{{asset "images/{h}.webp"}}"`, and `srcset` is the four candidates ascending (400w, 800w, 1600w, 2400w). `sizes` is untouched | N/A |
| No `sizes` | The same picture on a tag without `sizes` | `src` only. Only `{h}.webp` ships | N/A |
| SVG | Mime `image/svg+xml`, `renditions` holds `original` alone | One file `{h}.svg`, `src` only | N/A |
| Placed twice | The same id on two sections or two templates | Each file is written once | N/A |
| Promoted, own picture bundled (DW-354) | Story 7.10's promoted picture, the section holding a bundled picture, on a tag with `sizes` | `src="{{#if f}}{{img_url f}}{{else}}{{asset …}}{{/if}}"`, and `srcset="{{#if f}}<srcsetExpr(f)>{{else}}<bundled candidates>{{/if}}"` | N/A |
| Promoted, no own picture | As Story 7.10 | Unchanged | N/A |
| Another account's id | A doc holds a real `assets.id` whose `user_id` is not the owner | Not read, not downloaded, unset in the theme (the element hides, or keeps its authored `src`) | N/A |
| Pool id | `feature-03` (Orbit Weekly's sample) | Not read. Unset in the theme, as today | N/A |
| Hidden section | `visible: false` holding a picture | Not read, not shipped | N/A |
| Zip over budget | Zip > `THEME_BUDGET.zip` | Pre-flight blocks on a red row (message and detail as in Design Notes § Words) linking to the template of the largest image. Status `failed`, nothing stored, nothing uploaded | `theme-too-big` Finding |
| One file over | An entry, unpacked, > `THEME_BUDGET.entry` | The same row with the per-file sentence naming the file, or its image's name | same |
| Unpacked over | The sum of entries > `THEME_BUDGET.unpacked` | The same row with the unpacked sentence | same |
| Too big before download | Σ `stored_bytes` of the rows to read > `THEME_BUDGET.zip` *(R-311, owner, 2026-12-01: Σ each picture's original, `bytes`, once per bundled name)* | The same row and words before any download or compile. The deploy row is `failed` with `quality: { blocked: true, errors: [finding] }` | same |
| Export over | Export of an over-budget project | The export fails with the same Finding; no `export.zip` is stored | same |
| Missing object | A row's object is absent or unreadable in Storage | Our fault: `twice()` retries once, then the deploy fails as an infrastructure error and nothing is stored | logged with the asset id |
| Contract break | `hash` not lowercase hex ≥ 16, mime outside the allowlist, an object outside the owner's folder, or two rows whose same file name holds different bytes | Our fault: the read or compile throws, and the job fails as ours | logged (`compile_failed`-class) |
| Picture replaced | The same id with a new `hash`/`renditions` after Pre-flight | `inputsHash` moves, so Ship it re-makes the artefact | N/A |
| Canvas, own id | `GET /canvas?image=<own uuid>&w=800` signed in | 302 to a signed URL of the `800` rendition. `w` absent or unknown → the original | N/A |
| Canvas, stranger | Another account's id, or no row | 404, as an unknown picture is today | N/A |
| Host lower than ours | A host refuses with 413 or `_TOO_LARGE` anyway | The existing `tooBig` sentence (7.18a), unchanged | existing |

</frozen-after-approval>

## Code Map

- `packages/section-runtime/src/core.ts` — the runtime, where pictures are written:
  - `RenderInput.assets?` (:201-203): `Readonly<Record<string, string>>`. It widens to `string | Picture`.
  - Image prop resolution (:1402): `ASSET_ID_RE` then `own(input.assets, raw)`.
  - Promoted picture (:1405-1419):
    - the empty branch writes `srcsetExpr(field)` where `sizes` is present (:1411-1413);
    - the own-picture branch has the `ponytail:` note naming 7.29 (:1415).
  - Non-promoted emission (:1437-1444): `safeUrl(oneLine(…))` then `users.put(path, safe, 'attribute', def)`, which writes a URL as
    user text.
  - `srcsetExpr` (:540-544), `data-bind-srcset` (:1007-1031) — unchanged.
  - `tokens.put` is how a Handlebars expression enters markup.
- `packages/library/src/vocabulary.ts` — `ASSET_ID_RE` (:445), `IMAGE_SIZES` (:34, and the comment at :29-33 that keeps FR-J3's
  set apart), `safeUrl` (:68).
- `packages/theme-compiler/src/compile.ts` — the compiler:
  - `CompileInput` (:120-192): `assets` (:146), whose comment "Story 7.4 points these at bundled files" was never true, and
    `fonts` (:171).
  - `CompiledTheme` (:245-249): `files` is `string | Uint8Array`.
  - `themeFonts` (:760-794) is the pattern to copy: a callback, a length check, then bytes into `assets/fonts/`.
  - `noC0('an asset URL', …)` (:1019); `renderTheme` handed `assets` (:1111).
  - `checkGhostMarkup` rule 4 (:552-553 doc, :613-622 code). The comment at :616 says it widens here.
  - The icon licence tracking (:1055-1077, :1320-1322) — `iconSvg` draws each icon inline.
  - The files merge and sort (:1404-1405).
  - `CSS_BUDGET_BYTES` (:205-207), whose comment names 7.29.
- `packages/theme-compiler/src/refusal.ts` — `REFUSAL` (:15-38). There is no new customer refusal kind: the budget is a gate
  `Finding`, not a refusal.
- `packages/theme-compiler/gate/verdict.ts:18-30` — `Finding`.
- `packages/theme-compiler/gate/quality.ts` — `QualityVerdict` (:37), `qualityGate` (:859), `TEXTUAL` (:275, skips bytes).
- `apps/web/server/deploy/project-input.ts` — where the compile's input is read:
  - `ProjectRead` (:48-68, `reads` at :51).
  - `editsRead` (:145-180).
  - `compileInputOf` (:190-296): `assets: {}` (:264), `fonts` read off disk (:270).
- `apps/web/server/deploy/run.ts` — deploy and export:
  - `preflightFacts` (:426-436), `beforeCompile` (:440-445).
  - `compileAndCheck` (:451-541):
    - the deploy row is inserted or reset (:477-493);
    - `io.compile` and `refusalWords` (:501-506);
    - `io.zip` and `c.note('compiling', { bytes })` (:509-510);
    - the blocked branch (:520-524) writes `status: 'failed', gscan, quality, preflight` and calls `fail(c, first)`;
    - the artefact is put (:529).
  - `exportTheme` (:1127-1182), which fails on the first blocked error (:1168-1170) before it puts `export.zip`.
  - `twice()` is the infra retry.
- `apps/web/server/deploy/deploy-io.ts:58-63` — `DEPLOY_IO`: `read`, `compile`, `zip`. `artifacts.get` (:153-156).
- `apps/web/server/deploy/zip.ts` — `zipTheme`, in memory with DEFLATE 9 (:23-77). The comment at :10-11 names 7.29.
  `LIVE_MAX_BYTES` (:84) is 256 MiB unpacked, the drift reader's ceiling.
- `apps/web/lib/drift.ts:247-253` — `LIVE_COPY_MAX_BYTES` and the read of the store's 50 MiB `fileSizeLimit` (Story 7.22, the
  owner's go, `GET /v1/projects/{ref}/config/storage`).
- `apps/web/lib/deploy.ts` — the words and the rows:
  - `isTooLarge` (:266-268, comment names 7.29), `tooBig` (:482, :703-704);
  - `compiledMeta` (:395), `fixInEditor` (:402), `themeSize` (:664), `refusalWords` (:745);
  - `placeOf` (:795-813) — `CANVASES[k].file` maps a template key to its file; `checkRows` (:834-866).
- `apps/web/components/editor/deploy-wizard.tsx` — `block` (:671-682: a Finding error gives `fixErrors(n)`), the
  compiled row's meta (:1376-1377), `canShip` (:1394), `FindingRow` in the checks box (:1419-1424), Ship it bound (:1546-1548).
  No change is expected here.
- `apps/web/app/(app)/app/(authed)/canvas/route.ts` — `?image=` serves Orbit Weekly's SVGs only (:43-49). The guard comes first
  (:23).
- `apps/web/lib/canvas.ts:224` — `canvasAssets(pool)`. Its callers are `editor.tsx` (via `section-preview.tsx:165`) and
  `pilots/review.tsx:124`. `controls/review.tsx:114` keeps its own `frame?image=` map, untouched.
- `apps/web/app/(app)/app/(authed)/projects/[id]/(editor)/read.ts:310` — `editorData`, where the owner's rows join the
  editor's data.
- `apps/web/components/controls/image-picker.tsx:7-12` — picks from the pool. Its comment "Uploading is Epic 5's" is stale
  (Epic 8).
- `supabase/migrations/20260904120000_complete_schema.sql`:
  - `assets` (:369-386): `hash` "FR-J3's hashed filenames derive from it"; `renditions` `{"400","800","1600","original": path}`;
    `stored_bytes` = primary + every rendition.
  - `authenticated` may only select, delete and update `display_name` (:1242-1243).
  - The `assets_owner` storage policy (:1557-1561): folder 1 = `auth.uid()`. Buckets (:1490-1498): all private.
- Tests:
  - `packages/section-runtime/src/agreement.test.ts` (:1085-1120, `featureInput` hands URL strings; promoted at :1721-1751);
  - `ad36.test.ts`;
  - `packages/theme-compiler/src/compile.test.ts` (promoted with `asset-1` → URL at :1609-1656; C0 in an asset URL at
    :439-441; the tests hand `library` as a function, so a stand-in picture design is possible);
  - `gate/custom-settings.test.ts:207` and `gate/locales.test.ts`, the other `compileTheme` callers;
  - `apps/web/deploy-run.test.ts`, `deploy-input.test.ts`, `deploy.test.ts`.
- `packages/library/fixtures/reference-design/index.html:22` — `<img data-prop-attr="src:logos[].src;…">`, which carries no
  `sizes` and is outside the registry.
- `tools/probe/record-theme-assembly.py` — the T1 recorder (no flags; any argument prints its text and exits). It compiles
  through `tools/pilot-theme.mjs`. Casper is always restored.
- `_bmad-output/planning-artifacts/epics.md` — the cards this story updates:
  - Story 7.29 (:4998), Story 8.1 (:5266, DW-345 at :5294-5296);
  - Story 9.1 (:5471; 7.10's moved picture hand test at :5514 is the precedent);
  - Story 15.7 (:10327); the Epic 7 preamble (:2909-2921, :2996).

## Tasks & Acceptance

**Dev gate:** none left. Questions 1 and 2 were ruled option 1 (R-309, R-310), which is what this plan builds; R-310's numbers
live in one table (Design Notes § Ruled values).

**Execution:**
- [x] `packages/section-runtime/src/core.ts` — the picture the runtime writes:
  - `RenderInput.assets` values become `string | Picture`, with `Picture = { src: string; set: readonly { url: string; w: number }[] }`;
  - the theme emitter writes a `Picture`'s `src` and each `url` as `{{asset "…"}}` through `tokens.put`, after
    `BUNDLED_PICTURE_RE` (exported) admits it — anything else throws;
  - the canvas emitter writes them through `safeUrl`;
  - a `srcset` of the set's candidates, ascending, goes only on a tag with `sizes`, and only where the set is non-empty;
  - the promoted picture's own-picture branch asks on both branches (I/O row "Promoted, own picture"); the `ponytail:` note goes;
  - a plain string behaves exactly as today.
  - Why here: one writer for both emitters (§7.3).
- [x] `packages/section-runtime/src/ad36.test.ts` -- add the pair:
  - a `Picture` whose path is `images/x"}}{{@site.title}}.webp` is refused (inert);
  - `images/0123456789abcdef-400.webp` renders.
- [x] `packages/section-runtime/src/agreement.test.ts` -- add a picture case. Both emitters agree on the element, its `sizes`, the
  `srcset` widths in order, and each address naming the same picture and width; the promoted case is decided both ways.
  The existing string cases stay.
- [x] `packages/theme-compiler/src/compile.ts` -- the compile's pictures:
  - **Input.** `CompileInput.assets` is replaced by `pictures` (id → `{ name, mime, w, hash, renditions }`) and
    `pictureBytes: (objectName) => Uint8Array`. A missing picture is absent, never an error.
  - **Naming.** Build each picture's theme `Picture` from Design Notes § Files.
  - **Render, then keep what is used.** Render, then write only the files an emitted `.hbs` references, as bytes, through
    `pictureBytes`. Throw if two names collide with different bytes.
  - **Record.** Add `pictures` (each shipped id: its name, files, bytes and the template files that reference it) and `iconBytes`
    (the UTF-8 bytes of every inline `<svg>…</svg>` in the emitted `.hbs`; R-26, DW-108).
  - **Rule 4.** Widen `checkGhostMarkup` rule 4 to admit exactly three shapes: `srcsetExpr(path)`; a list of
    `{{asset "images/…"}} Nw` candidates, each file present and each width a fixed key or the original's; and the `{{#if}}` pair
    of the two. `sizes` is still required.
  - **Comments.** Fix the stale `assets` comment.
- [x] `packages/theme-compiler/src/compile.test.ts` (+ `gate/*.test.ts` callers) -- the matrix's compile rows:
  - use a stand-in library entry with an image prop and `sizes`;
  - rule 4's refusals: a candidate outside the set, a missing file, and no `sizes`;
  - only referenced files ship;
  - move the URL-handing tests to `pictures`.
- [x] `packages/theme-compiler/src/budget.ts` (new, exported) -- `THEME_BUDGET` (Design Notes § Ruled values) and
  `themeBudget(files, zipBytes, record)`:
  - it returns `null`, or `{ over: 'zip' | 'entry' | 'unpacked', size, limit, file?, top }`;
  - it checks in that order;
  - `top` is at most five contributors, largest first: each image by name, `Icons` (`iconBytes`), `Fonts` (`assets/fonts/*`),
    and `Everything else`.
  - Add a test with a control: a theme 1 byte under each limit passes.
- [x] `apps/web/server/deploy/project-input.ts` -- read the pictures:
  - collect the ids that image props hold in visible sections of every stored doc. Each design's content schema says which
    props are images, and only UUID-shaped ids count;
  - read those rows with `user_id` = the owner through `must`, and check the contract;
  - **the guard:** if Σ `stored_bytes` > `THEME_BUDGET.zip`, set `read.tooBig` (the same structured verdict, with names) and
    download nothing; *(R-311, the Review: Σ each original, `bytes`, once per bundled name)*
  - otherwise download each object from the `assets` bucket and hand `pictures` and `pictureBytes` to the compile;
  - add the rows to `reads`;
  - the export reads the same way (`siteId: null`).
- [x] `apps/web/server/deploy/run.ts` -- the budget in deploy and export:
  - in `compileAndCheck`, after the deploy row exists, `read.tooBig` writes the blocked verdict and `fail`s before `io.compile`;
  - after `io.zip`, `themeBudget` runs; its Finding joins `quality.errors`, so `quality.blocked` takes the existing blocked branch;
  - `exportTheme` does both and fails on the same Finding.
- [x] `apps/web/lib/deploy.ts` -- the words and the place:
  - add `budgetFinding(verdict, names)` and the words to `DEPLOY_WORDS` (Design Notes § Words). Its `refs[0]` is the template file
    that first places the largest named image (`CANVASES[key].file` for the guard), so `checkRows` gives "Fix in editor";
  - re-point `isTooLarge`'s comment.
- [x] `apps/web/app/(app)/app/(authed)/canvas/route.ts` + `apps/web/lib/canvas.ts` + `read.ts` -- the canvas's own images:
  - **the route:** for a UUID `image`, read the row with the user's own session (RLS), then 302 to `createSignedUrl` of
    `renditions[w]` (`w` ∈ 400/800/1600) or the original, with `cache-control: private, max-age` below the URL's lifetime; a row
    not found is a 404;
  - **the map:** `canvasAssets(pool, rows)` maps each owner row to a canvas `Picture` (`canvas?image=<id>[&w=]`);
  - **the data:** `editorData` reads the owner's rows (id, renditions keys, w).
  - Fix `image-picker.tsx`'s stale comment.
- [x] `apps/web/deploy-run.test.ts`, `deploy-input.test.ts`, `deploy.test.ts` (+ a canvas route test) -- cover the matrix's shell rows:
  - the guard downloads nothing;
  - a stranger's id is never read;
  - over budget stores nothing and uploads nothing, on both deploy and export;
  - the words and the place;
  - staleness;
  - the canvas 302 and 404.
- [x] `tools/probe/record-theme-assembly.py` (+ a probe design beside it, never in `packages/library/designs/`) -- §94. The
  recorder:
  - **renditions:** makes them with Chrome's `canvas.toBlob('image/webp', 0.82)` (AD-12's own encoder) at 400/800/1600 plus a 2400
    original;
  - **compile and gate:** compiles the pilots plus the probe design, and runs both gscans locally;
  - **render on T1:** uploads to T1 and reads the page. Every `src` and `srcset` file answers 200 with the bundled bytes. At a
    400 px and a 1600 px viewport (DPR 1), `currentSrc` picks `-400` and `-1600`. The control is a planted candidate for a missing
    file, which answers 404;
  - **limits:** probes them (Design Notes § Probe);
  - **largest theme:** uploads a theme at `THEME_BUDGET.zip` to T1 and sees it accepted;
  - restores Casper.
  *(Dev: written and its local half proven — `LOCAL_ONLY=1` holds 22 rows; the T1 and store run is the main session's, on the
  owner's go — Verification.)*
- [x] Propagation -- the documents this story changes (standing rule 3):
  - **PRD:** FR-J3, FR-J5 and FR-K5 dated notes (`prd.md`).
  - **Spine:** AD-12 (the `renditions` contract in Design Notes § Files) and AD-13 (the canvas's signed 302).
  - **MEASUREMENTS §94**, and VERIFY-AT-BUILD item 3, closed for T1 and our store.
  - **`deferred-work.md`:**
    - DW-108 and DW-354 done;
    - DW-345 noted with the contract;
    - new **DW-421**, Ghost(Pro)'s theme limit, owned by Story 15.7.
  - **`epics.md`:**
    - 7.29's card as landed;
    - 8.1's card: append the contract, dated;
    - 9.1's card and Epic 9's preamble list: the moved hand test, word for word — already pasted when R-309 was recorded
      (2026-12-01); Dev only checks the words still match this spec's `## Owner's manual test`;
    - 15.7's card: DW-421's criterion, word for word;
    - the Epic 7 preamble.
  - **EXPERIENCE.md**'s Pre-flight row: the over-budget block, the second block after RTL.
  - **`docs/section-authoring.md`**: a bundled picture's `srcset` needs the design's `sizes`.
  - **`epic-7-context.md`**: sub-bullets.
  - **Then grep** for `7.29's` and `assets: {}` (standing rule 7).

**Acceptance Criteria:**
- **Picture files.** Given a deploy whose visible sections hold the owner's images, when the zip is assembled, then:
  - only the referenced files are in `assets/images/`, content-hashed, each image as the fixed 400 / 800 / 1600 px + original set;
  - each `srcset` is composed from that set on a tag carrying the design's `sizes`, never from `image_sizes`;
  - the editor shows the same images from Supabase Storage before that;
  - nothing large crosses a function boundary (AD-13).
- **The compile.** Given `packages/theme-compiler`, when it is built and tested, then no image codec is imported and an image's
  bytes are only copied (AD-12).
- **The budget.** Given a project over budget, when Pre-flight runs (deploy or export), then:
  - the theme-size budget is enforced before anything is stored or sent: total zip, per entry and unpacked total;
  - the message names the images responsible (and Icons, Fonts or Everything else when those take the room), so the inline icons'
    bytes count in the budget (R-26, DW-108).
- **The real limits.** Given T1 and our store, when the recorder and the Review run, then:
  - the real limits are probed and recorded in MEASUREMENTS §94;
  - `THEME_BUDGET` sits below the lowest observed in each dimension;
  - a theme at the zip budget is accepted by T1 and stored by `deploy-artifacts`.
- **Promoted picture.** Given a picture promoted to a Ghost setting on a section that has its own picture, when the theme renders,
  then it asks for its sizes on both branches: `srcsetExpr` of the setting while it is set, and the bundled set otherwise, on the
  tag that carries `sizes` (DW-354).
- **Matches the frame (R-74).** Given the over-budget row, when it is drawn in the wizard's checks box, then it matches
  `S8 Deploy.dc.html` S8b, extrapolated from the expanded warning row (`:106-107`) at error weight: an icon, a 600-weight title, a
  grey body with the names, and "Fix in editor" in the brand red. Pre-flight's own rows stay as drawn.
- **R-98.** Given R-98, when Dev ends, then `apps/web/busy.test.ts` is green. This story adds no pressed control and no route
  with a page, so there is no new busy label and no new skeleton.
- **Gates.** Given the gates, when Dev ends, then `pnpm check` and `python3 tools/doc-audit.py --check` are green, and the
  pilot theme (no pictures) compiles byte for byte as before.

### Review Findings

*Story 7.29's Review (2026-12-01): five layers: Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor, and the
real-infra verifier, which was read only (CI, Vercel, production's schema and Storage, T1 and Ghost's source; Verification §
Review results). One question for the owner. Two deferrals, each with a named owner. Each patch is in Spec Change Log "Review",
and the dismissed findings, with the reason for each, are in Review results.*

- [x] [Review][Decision] **The early size check counts all four sizes of a picture, so it can stop a theme that fits**
  (Verification Gap, Edge, Blind, Acceptance). The frozen row "Too big before download" weighs `stored_bytes`, but a picture on
  a tag without `sizes` ships its original alone, and two rows of one hash ship one file. → Question 3, **ruled option 1
  (R-311)**: the guard now weighs each original (`bytes`) once per file [`server/deploy/project-input.ts`]
- [x] [Review][Patch] **Ship it, Re-activate and a refused run downloaded every picture** (Edge, Blind, Acceptance). A picture
  gone from Storage would fail Re-activate on a theme already uploaded. Downloads now run only before a compile, through
  `loadPictures` [`server/deploy/project-input.ts`, `server/deploy/run.ts`]
- [x] [Review][Patch] **The export could fail on gscan's error beside the budget's** (Acceptance). It now weighs before the
  checkers [`server/deploy/run.ts`]
- [x] [Review][Patch] **Any prop holding a picture's shape was written as a picture** (Acceptance). Only an `image` prop is now
  [`section-runtime/src/core.ts`]
- [x] [Review][Patch] **Rule 4 admitted two pictures' candidates in one list, or the original anywhere** (Blind, Acceptance),
  **and its promoted pair could throw** (Edge, Blind) [`theme-compiler/src/compile.ts`]
- [x] [Review][Patch] **`BUNDLED_PICTURE_RE` restated its two lists by hand** (Blind) [`section-runtime/src/core.ts`]
- [x] [Review][Patch] **The canvas drew a candidate, or a picture, that the theme would not ship** (Edge, Blind, Acceptance)
  [`lib/canvas.ts` `ownImages`]
- [x] [Review][Patch] **The moved owner test's step 3 printed a size the guard cannot print** (46.3 for 46.0)
  [this spec, `epics.md` Story 9.1]
- [x] [Review][Patch] **Untested:**
  - the canvas's own addresses, and the route's failure answers (Verification Gap);
  - the codec check had no control, and its refs were ones no producer emits (Blind).
  [`frame-guard.test.ts`, `deploy.test.ts`]
- [x] [Review][Patch] **Propagation:**
  - VERIFY-AT-BUILD item 3 was still conditional;
  - DW-108's resolution contradicted itself;
  - `epic-7-context.md` lacked the run;
  - `zip.ts`'s comment edit was unlogged (Acceptance).
- [x] [Review][Defer] **The shell's picture wiring has no end-to-end test** (Verification Gap) [`server/deploy/project-input.ts`].
  Deferred: no library design holds an `image` prop until Story 9.1 — **DW-422**, Story 9.1.
- [x] [Review][Defer] **Four facts only the upload can make true** (Edge, Blind) — deferred to Story 8.1's Create, as notes on
  **DW-345**:
  - `stored_bytes` trusted while an owner may overwrite their objects;
  - one hash, one set of bytes;
  - an SVG sanitised before its row exists;
  - the editor's images read once.

## Spec Change Log

- **2026-12-01, Dev — routine calls, none of them a frozen decision moved:**
  - **`pictures` and `pictureBytes` are optional** on `CompileInput`: absent is no picture, so the pilots, the gate tests and every
    caller with none hand nothing (the spec's "a missing picture is absent, never an error").
  - **`PICTURE_EXT` lives in the runtime beside `BUNDLED_PICTURE_RE`**, whose extensions are its values: the compile's names and
    the shell's contract check read the one list, and the shell needs no compiler import.
  - **A picture with no rendition (an SVG, a small upload) is `src` alone**: `pictureOf` adds the original to the set only beside a
    fixed key it holds, since one candidate says nothing `src` does not. The promoted pair over such a picture writes
    `{{#if f}}srcsetExpr(f){{/if}}` (Ghost's alone while set); rule 4's third shape admits the pair with its `{{else}}` absent.
  - **Rule 4's bundled shape** checks the candidates ascending, each `BUNDLED_PICTURE_RE`'s and present, a rendition's width its
    key and the original's a whole number past them (Story 8.1's "no rendition wider than the original"), not the row's `w`,
    which `checkGhostMarkup` is not handed. `checkGhostMarkup` takes a file record with bytes, so the compile hands it the
    bundled files beside the text.
  - **A picture in another URL attribute** writes its `src` there; the `srcset` goes only on `src`.
  - **`budgetFinding(verdict)` takes the verdict alone:** `themeBudget`'s parts carry each image's name and the file that first
    places it, so no second map is handed. **The guard asks `themeBudget` too** — over no files, the rows' stored bytes as the
    zip, the rows as the record — so it stays the only judge.
  - **The wizard draws the guard's row** (`weighedOnly`): blocked before any compile, the job fails in Compiling with only the
    quality verdict stored, and `checksDone` (which waits for gscan's verdict) never drew the box — the row sits under the failed
    Compiling row. The Code Map expected no change there; without it the I/O row "Too big before download" showed only the
    greyed Ship it. Journey 7.29 (`tools/keyboard/journey.spec.mjs`, keyboard only) holds it: the guard's row, the zip weighed's row and the
    control (a failed compile with no deploy row draws no box).
  - **`reads.pictures` is written only when there are rows**, so every pre-7.29 artefact keeps its `inputsHash` and is not re-made.
  - **`editorData` asks for every lowercase UUID a doc's content holds**, hidden sections included (the canvas draws them on
    un-hide), RLS deciding whose; no library walk, and no query when there is none.
  - **The canvas route signs on the user's own session** (the `assets_owner` policy), so no service role joins it: a 600 s signed
    URL, the redirect kept privately 300 s; a sign whose object is gone is a 404 (`deploy/live`'s rule).
  - **`@inflozo/theme-compiler/budget`** is its own export, so `lib/deploy.ts` and `run.ts` load no compile.
  - **The codec check** (AD-12's "no image codec is imported") is `deploy.test.ts`' 7.29 row: the compiler's own tests may read no
    file (AD-1's lint).
  - **The recorder's probe design is JSON** (`tools/probe/picture-probe-design.json`, held to `validateDesign`): `doc-audit.py`
    catalogues every `.mjs` under `tools/`. Its zero-filled entry is the zip's FIRST entry, since Ghost cleans up only an
    extraction that passed (`storage.js:149-157`) and a refusal leaves the entries before it in T1's tmp. gscan pins
    `@tryghost/zip` 3.5.0 (Ghost's direct dependency is 3.5.1; the two `extract.js` are byte-identical).
- **2026-12-01, Review — patched, none of them a frozen decision moved** (Question 3 is the one that would be):
  - **The pictures download only when a compile follows.** `readPictures` hands `download`, and `ProjectRead.loadPictures` fills
    `pictureBytes`. `run.ts` calls it through `twice` just before `io.compile`, in Pre-flight and the export. A non-stale Ship
    it, Re-activate, the guard and a run refused before its compile download nothing. A picture gone from Storage fails only
    the compile that needs it, not Re-activate on a theme already uploaded.
  - **The export weighs its zip before the checkers.** It fails on `theme-too-big` even when gscan would also refuse, so the
    one row it draws is the budget's (I/O row "Export over"). Pre-flight keeps both verdicts, as built.
  - **Only an `image` prop is written as a picture.** A text prop whose stored value has a picture's shape takes the text path.
  - **`BUNDLED_PICTURE_RE` is built from `RENDITION_KEYS` and `PICTURE_EXT`.** Its source is byte-identical to Design Notes'
    pattern, and `assetExpr`'s error quotes it.
  - **Rule 4's bundled list is one picture's.** It holds one hash and one extension, with the original last, as the comment
    already claimed. The promoted pair compares its `{{#if}}` path with the path Ghost's list names, so a malformed condition is
    a finding, never a throw out of `checkGhostMarkup`.
  - **`ownImages` matches how the compile reads a row.** It keeps only the keys that name an object, and drops a row with no
    original. The canvas never draws a candidate, or a picture, that the theme would not ship.
  - **The moved owner test's step 3 reads "Your theme is 46.0 MB".** A planted 46 MB image is stopped by the guard, which
    weighs the pictures alone (since R-311 each original once per file), so it cannot print 46.3. Both copies changed together: this spec and Story 9.1's card
    (R-195). Question 1's example keeps the words the owner ruled on.
  - **R-311 (owner, 2026-12-01, Question 3, option 1) — the guard weighs each picture's original once per file.** `readPictures`
    selects `bytes` (the `original` object's size) in place of `stored_bytes`, and sums it once per bundled name
    (`{hash16}.{ext}`, the first row by id carrying it). This is a frozen decision moved by the owner: the Intent, the Always rule,
    the matrix row and Design Notes carry the dated change.
  - **`zip.ts`'s header comment** names `THEME_BUDGET` where it named "Story 7.29's". This is the Never rule's "`zip.ts` is not
    changed" read as behaviour: every entry is still deflated. The Code Map flagged that comment for standing rule 7.

## Design Notes

### Ruled values (R-310 — owner, 2026-12-01; one table, so a later change touches only this table)

| Limit | Lowest observed | Where it was observed | `THEME_BUDGET` |
|---|---|---|---|
| The zip (compressed) | 50 MiB (52,428,800 B) | our store: `deploy-artifacts` is bound by the project's `fileSizeLimit` (Story 7.22). Above it: nginx `1g` (§15h), Ghost `COMPRESSED_TOO_LARGE` 1 GiB | **45 MiB** (47,185,920 B), shown "45.0 MB" |
| One file, unpacked | 512 MiB | Ghost 6.58.0 `ENTRY_TOO_LARGE` (to be probed, §94) | **230 MiB**, bounded by the unpacked total |
| All files, unpacked | 256 MiB | our drift reader, `LIVE_MAX_BYTES`. Above it: Ghost `TOTAL_TOO_LARGE` 4 GiB | **230 MiB** (90%, whole MiB down) |

- The rule is 90% of the lowest limit observed in each dimension, rounded down to a whole MiB.
- If the §94 probe observes a limit lower than this table assumes, recompute the row by the same rule and say so in the Dev
  commit (Ask First applies only to a different rule).
- Ghost(Pro)'s theme limit is unmeasured (T2, Publisher; T4 Starter cannot upload a theme). It is DW-421's, owned by Story
  15.7, whose Create decides how to reach a Ghost(Pro) site that uploads themes.

### Files

- **The contract with Story 8.1** (AD-12, appended to its card):
  - `renditions` holds keys `400`, `800`, `1600` and `original`. Each value is an object name in the `assets` bucket whose first
    folder is the owner's id.
  - `hash` is lowercase hex, at least 16 characters, of the original's bytes.
  - `mime` is one of the allowlist below.
  - `w` is the original's width.
  - `stored_bytes` is the sum of every object.
  - `bytes` is the `original` object's size *(R-311, appended at the Review, 2026-12-01)*.
  - Epic 8 makes no rendition wider than the original.
- **Names.** The original is `images/{hash16}.{ext}`, and a rendition is `images/{hash16}-{key}.{ext}`.
- **The mime allowlist:** `image/webp` → `webp`, `image/svg+xml` → `svg`, `image/png` → `png`, `image/jpeg` → `jpg`,
  `image/gif` → `gif`.
- **`BUNDLED_PICTURE_RE`** = `^images/[0-9a-f]{16}(-(400|800|1600))?\.(webp|svg|png|jpg|gif)$`.
- **No compile-side hash.** Ghost already appends `?v=` to every `{{asset}}`. The name is from `hash` because the schema says
  FR-J3's names derive from it, and so the compile needs no hash function.

### Words (`DEPLOY_WORDS`, one list — R-170)

- **Over the zip budget:** "Your theme is {size}, and a theme can be at most {limit}."
- **One file over:** "{name or file} is {size}, and one file in a theme can be at most {limit}."
- **Unpacked over:** "Unpacked, your theme is {size}, and it can be at most {limit}."
- **The detail:** "These take the most room: {name — size · …}. Use smaller or fewer images, then run the checks again."
- **The link:** the existing "Fix in editor", to the template that places the largest image.

### Why a guard before the download

- Story 8.3 lets a Pro library hold 5 GB. Without the guard, one project referencing most of it would be downloaded into a 4096 MB
  function (AD-11) before it was weighed.
- `stored_bytes` counts every object, and every object ships. So "the rows' sum > the zip budget" already means "the zip would be
  over", and the customer sees the same row either way.
- *(R-311, owner, 2026-12-01 — Question 3.)* Not every object ships: a picture on a tag without `sizes` ships its original
  alone, and two rows of one hash ship one file. So the guard weighs each picture's original (`bytes`), once per bundled name — the
  one file every placed picture sends. Over the budget, the zip would certainly be over; under it, at most about four times the
  budget is downloaded, and the zip is weighed exactly. A theme that fits is never stopped.

### Why the canvas has a `srcset` too

- §7.3's agreement test compares the canvas with the theme node by node. A theme-only `srcset` would need a carve-out.
- The canvas's candidates are cheap: `canvas?image=<id>&w=<key>`. Every read is a short-lived signed URL (AD-13; the buckets
  are private).

### Probe (§94, T1 only, R-238 — the Ghost 5 half is DW-326's)

1. **Read Ghost's unzip code first.** Before the run, read `@tryghost/zip`'s extract in its source (the npm tarball) and check it
   refuses before it writes. If it writes first, skip the total probe and record the limit from source, with that reason.
2. **Per entry.** A valid theme plus one zero-filled entry of 512 MiB + 1 B, a deflated upload of about 0.5 MB, expects
   `ENTRY_TOO_LARGE` with `errorDetails.limitBytes`. The control is the same entry at 1 MiB, which is accepted, and the probe
   theme is then deleted.
3. **Unpacked total.** Nine 500 MiB zero entries expect `TOTAL_TOO_LARGE`, subject to step 1.
4. **Compressed.** A POST declaring `Content-Length: 1073741825` expects nginx's 413 before any body is sent. The control is a
   1 KiB zip, which gets no 413.
5. **Our store.** With the owner's go, re-read the store's `fileSizeLimit` and put a 45 MiB object to a probe path in
   `deploy-artifacts`, then remove it.

## Questions for the owner

### Question 1 — Where do you test the "theme too big" message, when nothing can make a theme too big yet?

You moved this hand test here from Story 7.4. To make a theme too big you need images in it, and today you can't add any:
- you can't upload an image until the image library (Epic 8);
- no section in the library takes an image of yours until Story 9.1, whose headers carry your own logo;
- a theme today is only fonts and code, about 2 MB, so it never comes near the limit.

You ruled the same way for "promoting a picture" at Story 7.10: its hand test already waits in Story 9.1.

**Example:** at Story 9.1, our test robot plants a project whose header logo is a planted 46 MB image. You open that project,
press Deploy, then Run checks, and Pre-flight stops on a red row: "Your theme is 46.3 MB, and a theme can be at most 45.0 MB.
These take the most room: Huge logo — 46.0 MB." Ship it is greyed. You also ship your own project and see its logo served from
your Ghost (`…/assets/images/…`), not from Inflozo.

1. **Move the hand test, word for word, to Story 9.1, with the test of your logo being packed into the theme.** If none of 9.1's
   headers prints your own logo, it travels with that logo to the story that does. This story is proven by our automated checks,
   by planted images in our real storage and by our test Ghost site, and it is done when it deploys green. **(RECOMMENDED)**
2. **Keep the hand test here and leave this story open (not Done) until Story 9.1 has shipped.** You then test it here.
   Epic 7's closing story waits on Epics 8 and 9.
3. **Test it now with a test switch that lowers the limit for one planted account.** The message would then name only "Fonts"
   and "Everything else", never an image, and we would have a test-only switch living on the real site.

**Ruled: option 1 (owner, 2026-12-01) — R-309.** In his words: *"1, 1"*. The hand test, with the test of his logo packed into the
theme, is pasted word for word into Story 9.1's card and Epic 9's preamble list (R-195); this story is `owner_test: none` and Done on
its Deploy commit.

### Question 2 — How big may a theme be?

Before a theme reaches your Ghost, Inflozo saves a copy of it in our storage. That copy is what Ship it sends, what History rolls
back to, and what "Download theme" hands you. Our storage takes at most **50 MB per file** today. Ghost itself takes up to
**1 GB**. So our storage is the real ceiling, and the plan says the limit must sit just below the lowest real ceiling.

**Example:** an image you upload is kept in four sizes, about 1 MB together for a typical photo. A 45 MB limit therefore holds
roughly 40 to 60 photos placed across the whole site. Logos and icons are tiny next to that. Ghost's own blog posts don't count,
because their images live in Ghost, not in the theme.

1. **45 MB — just under today's storage ceiling.** Nothing to change and nothing extra to pay. **(RECOMMENDED)**
2. **Raise our storage ceiling to 200 MB, and allow 180 MB themes.**
   - Every kept version holds the whole theme, so storage costs grow.
   - Each deploy takes longer.
   - Ghost(Pro)'s own theme ceiling is still unknown and might refuse such a theme anyway.
3. **20 MB** — deploys stay fast and Ghost(Pro) is less likely to refuse, but a gallery-heavy home page could hit it.

**Ruled: option 1 (owner, 2026-12-01) — R-310.** In his words: *"1, 1"*. `THEME_BUDGET.zip` is 45 MiB, shown "45.0 MB", and the
store's 50 MiB ceiling stays; Design Notes § Ruled values holds the three numbers.

### Question 3 — Should the early size check count all four sizes of a picture, when the theme may carry only one?

*(Asked at the Review, 2026-12-01. It changes a rule fixed in this story's plan, the matrix row "Too big before download", so it
is yours.)*

Before Inflozo downloads your pictures to build a theme, it adds up their sizes. A theme that is clearly too big then stops at
once, without a wasted download. Every picture is kept in four sizes, and today the check counts all four. But a picture placed
where the design offers no choice of size, such as a small logo, sends only its largest size. The check can therefore stop a
theme that would fit, and the red row then states a size bigger than the real theme. Nothing is wrong on the live site today:
no section can hold a picture of yours until Story 9.1.

**Example:** your site uses 15 pictures of about 2 MB each, all in logo-like spots. Each is kept in four sizes, about 3.2 MB
together. The real theme weighs about 30 MB, which is under the 45 MB limit. The early check counts 48 MB, so Pre-flight stops
it: "Your theme is 48.0 MB, and a theme can be at most 45.0 MB."

1. **Count only the size every picture always sends.** The early check adds up each picture's largest size, the one file
   every placed picture sends, so it never stops a theme that would fit. The exact check after the theme is built still stops
   a theme that really is too big, with its real size. In the example, the 30 MB theme passes. Before the exact check, Inflozo
   may download up to about four times the limit, which our servers handle. Story 8.1 records each picture's largest size,
   which its upload already keeps. **(RECOMMENDED)**
2. **Keep it as built.** The early check counts all four sizes. This is the simplest, but in the example Pre-flight stops a
   30 MB theme and calls it 48 MB.
3. **Keep counting all four sizes, but word it differently.** The early check's red row says "Your pictures take 48.0 MB, and
   a theme can be at most 45.0 MB." It still stops the 30 MB theme, but no longer calls it a 48 MB theme.

**Ruled: option 1 (owner, 2026-12-01) — R-311.** In his words: *"1"*. The guard weighs each picture's original (`assets.bytes`)
once per bundled name. The Intent, the Always rule, the matrix row "Too big before download" and Design Notes § Files and § Why a
guard carry the dated change, and Story 8.1's contract gains "`bytes` is the `original` object's size".

## Owner's manual test

None in this story (R-309, owner, 2026-12-01): nothing on the live site can make a theme too big, or put an image of yours in
a section, until Story 9.1 (`owner_test: none`, Done on its Deploy commit). This test moved word for word to Story 9.1's card when
R-309 was recorded (R-195). It runs on the real site after 9.1's Deploy, on a laptop at full width. The walk plants **Too big**,
a project whose header logo is a planted 46 MB image.

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<your project's id>` | Editor | Click a header from Story 9.1 that shows its own logo, and choose one of your uploaded images as its **Logo**. | any image you uploaded | The canvas shows your image at once. |
| 2 | the same page | Deploy | Press **Deploy**, choose the test site `ghost6.inflozo.com`, press **Run checks**, then **Ship it**. Open the live site, right-click the logo and choose **Open image in new tab**. | — | Pre-flight passes, and **Theme compiled** shows a size under 45.0 MB. The new tab's address is on `ghost6.inflozo.com` and contains `/assets/images/`: the image travels inside your theme, not from Inflozo. |
| 3 | `https://app.inflozo.com/projects/<Too big's id>` | Deploy | Open the planted project **Too big**, press **Deploy**, choose `ghost6.inflozo.com`, press **Run checks**. | — | Pre-flight stops on a red row: "Your theme is 46.0 MB, and a theme can be at most 45.0 MB." Under it: "These take the most room: Huge logo — 46.0 MB. Use smaller or fewer images, then run the checks again." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 4 | the same | Editor | Press **Fix in editor**, remove the header's logo, then **Deploy** → **Run checks** again. | — | The editor opens on the page with that header. After the logo is gone, Pre-flight passes. |

## Verification

**Commands:**
- `pnpm check` -- expected: green. It prints its own test count; never write one down.
- `python3 tools/doc-audit.py --check` (twice after adding a document) -- expected: passes.
- `node tools/pilot-theme.mjs` (as `check-snapshots` runs it) -- expected: the pilot theme is unchanged byte for byte. It has no
  pictures, so it has no `assets/images/`.
- `python3 tools/probe/record-theme-assembly.py` -- T1 writes, so run it only on the owner's in-session go, in the main session.
  Expected in §94:
  - both local gscans 0/0 on the picture theme;
  - every bundled `src`/`srcset` file 200 with identical bytes, and `currentSrc` `-400` at 400 px and `-1600` at 1600 px;
  - the control 404;
  - `ENTRY_TOO_LARGE` `limitBytes` 536870912 (control accepted);
  - nginx 413 at a declared 1 GiB + 1 (control not 413);
  - the total per Design Notes § Probe;
  - a 45 MiB theme accepted;
  - T1 back on Casper, with `routes.yaml` Ghost's own.

**Real infrastructure (R-82, the owner's go in the main session):**
- **Our store:** `GET /v1/projects/{ref}/config/storage` `fileSizeLimit` = 52428800. A 45 MiB put to a probe path in
  `deploy-artifacts` is accepted and then removed.
- **The read on production:** a planted account (`umngkmr+assets729@…`, checked absent first) gets one `assets` row and four
  objects in its own folder. A second planted account gets one more. Through the service key, the read:
  - returns the owner's row with bytes identical to the uploaded objects;
  - never returns the second account's id;
  - with `stored_bytes` set above the budget, takes the guard and downloads nothing.
- **The canvas on production, after the Dev deploy:**
  - the plant's session gets `GET https://app.inflozo.com/canvas?image=<id>&w=800` → 302 to a Storage signed URL → 200 with the
    800 rendition's bytes;
  - the second plant's session gets 404.
- **Clean-up:** the plants' rows and objects are deleted (bucket objects first, AD-29), the accounts are removed, and T1 is
  restored. Each is read back.

### Dev results (2026-12-01)

**Real services hit at Dev (R-82)** — every write in the main session, on the owner's in-session go (2026-12-01: "1. Go" to the T1
run and to production; "1. Set it back for good" to T1's sign-up). Keys read inside each process by variable name, none printed.
- **Our store (production Supabase)** — `GET /v1/projects/{ref}/config/storage` (`SUPABASE_ACCESS_TOKEN`) → 200, `fileSizeLimit`
  52428800; bucket `deploy-artifacts` (`SUPABASE_SECRET_KEY`) → `file_size_limit` null, private. A put of exactly 47,185,920 B to
  `deploy-artifacts/probe-7-29/<uuid>/at-budget.zip` → 200, `info` size 47185920; **the control**, 52,428,801 B → 400 with
  `statusCode` 413 `EntityTooLarge`. Both removed; the prefix lists empty and `info` answers 404 `NoSuchKey`. The recorder repeated
  it (below) under `probe-theme-budget/`, read back byte for byte, removed and read back absent.
- **The read on production** — two throwaway accounts planted through the Auth Admin API (both addresses absent first; users 29 → 31):
  `umngkmr+assets729` and `umngkmr+other729`, each one `assets` row (WebP, `w` 2400, `hash` the original's sha256, `renditions`
  `400/800/1600/original`, `stored_bytes` 53000) and four objects in its own folder of the `assets` bucket. The app's own
  `readPictures` (`server/deploy/project-input.ts`, Node 24, the service key), asked for BOTH ids as the first account: **8 PASS,
  0 FAIL** — the owner's row alone; the second account's id in no picture, no `reads`, none of its objects downloaded; each of the four
  objects byte-identical (sha256) to the planted bytes; four downloads and no guard. **Control:** the second account's own read returns
  its row (so the first read's silence is the owner filter). With the owner's `stored_bytes` set to 47,185,921 the guard fired
  (`over: 'zip'`, size 47185921, limit 47185920, top "Planted owner photo" on `home.hbs`) with **0 downloads** (a proxy over the real
  client counted them); `stored_bytes` put back to 53000 and read back; **control:** the same read then downloads all four.
- **T1 `ghost6.inflozo.com` (6.58.0)** — `python3 tools/probe/record-theme-assembly.py` (`GHOST6_URL`, `GHOST6_STAFF_ACCESS_TOKEN`,
  `GHOST6_CONTENT_API_KEY`, `SUPABASE_URL`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_SECRET_KEY`).
  - **Run 1 VOID, nothing written:** §70's control "/ carries at least one data-portal" found 0, and A22 #1's note was missing on two
    pages. Cause, read on T1 (read only): `members_signup_access` was `invite`, so `@site.allow_self_signup` was false and A22 #1's
    form and A1 #1's ask hid themselves, as designed. Not this story's code. The owner ruled "set it back for good": `PUT settings/`
    `members_signup_access` = `all`, read back `all` (Content API `allow_self_signup` true). The recorder now voids up front with that
    sentence when T1 is not "Anyone can sign up" (beside `main`'s first T1 read — standing rule 3).
  - **Run 2: every row held, MEASUREMENTS §94 written.** The §70–§84 phases re-recorded, then §94: Chrome's WebP renditions (400 ×
    267, 800, 1600, 2400 × 1600 original); the picture theme with exactly the four `assets/images/cc6545e3d8175f6e[-key].webp` files,
    both pinned gscans 0/0, `themeBudget` null at 503,614 B; on T1 `src` the original and `srcset` the four ascending at Ghost's
    `/assets/images/…?v=` addresses, each answering 200 `image/webp` byte for byte; **the control** — a planted `-400` candidate for a
    file the theme lacks — 404; Chromium's `currentSrc` `-400` at 400 px and `-1600` at 1600 px (DPR 1). The limits: one entry of
    536,870,913 B refused HTTP 415 `ENTRY_TOO_LARGE` with `limitBytes` 536870912 (**control**, the 1 MiB entry, accepted); a POST
    declaring 1,073,741,825 B refused 413 by `nginx/1.24.0` before any body (**control**, a 1,016 B zip, 422 — not 413); the unpacked
    total read in source and not probed (`extract-zip` writes each entry before the running total refuses — ~4 GiB on T1 first); the
    largest theme, exactly 47,185,920 B, accepted (`themeBudget` null; one byte heavier `over: 'zip'`). No limit lower than the ruled
    table assumed: `THEME_BUDGET` stands. After: `casper` active, no §94 theme installed, `routes.yaml` 130 B as found.
- **Read only:** the npm tarballs of `ghost@6.58.0`, `gscan@6.4.2`, `@tryghost/zip` 3.5.0/3.5.1 and `extract-zip` 2.0.1
  (registry.npmjs.org) — the total limit is recorded from source (VERIFY-AT-BUILD item 3's dated note).
- **The canvas on production, after the Dev deploy** — the Dev head `7d81aab4` CI green (`check`, `rls`, `deploy`; the render matrix
  green) and live as `dpl_EgppgtRtjwCfn6mEihERQkF2Mm9x` (READY, its `githubCommitSha` the Dev head; `VERCEL_TOKEN`). Each plant signed
  in by magic link (`generate_link` → `/auth/confirm`, `SUPABASE_SECRET_KEY`): **12 PASS, 0 FAIL** — the first plant's
  `GET https://app.inflozo.com/canvas?image=<id>&w=800` → 302 (`private, max-age=300`, an empty body: no bytes through the function)
  to a `/storage/v1/object/sign/assets/…` URL → 200 with the 800 object's bytes (sha256 equal); `&w=400`, `&w=1600` the same; no `w`
  and `&w=500` the original's bytes; the second plant asking for that id → 404, nothing signed; an id with no row → 404.
  **Controls:** signed out → 303 to `/sign-in`; the second plant's own image → 302 for it; the pool's `feature-01` → 200
  `image/svg+xml`.
- **Clean-up, read back** — per plant: its four objects deleted first (AD-29), the folder lists 0; its `assets` row deleted (1), rows
  now 0; the user deleted, read back 404. Users 29 → 31 → 29. T1 was left on `casper` with `routes.yaml` 130 B by the recorder's
  own read-back, and its sign-up stays "Anyone can sign up" on the owner's ruling.

**Local gates:**
- `pnpm check` (Node 24.18.1): exit 0, 0 failures in every package; `check-snapshots` PASS; `busy.test.ts` green (no new busy label).
- `python3 tools/doc-audit.py --check`: PASS on two consecutive runs (after `tools/story-board.py` regenerated the board).
- The pilot theme byte for byte: `compilePilots` at `HEAD` and on this tree hash identically (dark on/off × credit on/off, and the
  default) — no `assets/images/`.
- `LOCAL_ONLY=1 python3 tools/probe/record-theme-assembly.py`: 22 rows held, 0 failed — Chromium's WebP renditions, the compiled
  tree's four files and `srcset`, both pinned gscans 0/0, the quality gate empty, the largest zip exactly 47,185,920 B, the per-entry
  probe's header read back, and `currentSrc` picking `-400` and `-1600` over the markup served locally.
- **Seen red:** one planted reversion per key assertion, each red and restored byte for byte — the `sizes` condition, `assetExpr`'s
  check, the promoted pair, only-referenced files, rule 4's bundled shape, the collision check, `iconBytes`, the budget's order and
  its `>`, the run's guard, the zip weighed, the export's guard, the owner scope, the read's guard, a hidden section, the owner's
  folder, the canvas's `w` and its 404.
- **Journey 7.29** (keyboard only, the deploy route answered by `plantDeploy`): `bash tools/keyboard/run-keyboard-gate.sh --grep "7\.29"
  --repeat-each 3` — 3 passed; red with `weighedOnly` planted out (the row's count 0), restored byte for byte; the no-pointer
  sentinel green. `pnpm check` green again after it.
- **The main session's own runs on the final tree:** `pnpm check` (Node 24.18.1) exit 0, `check-snapshots` PASS; `pnpm keyboard`
  whole: 433 passed (24.8 min), the 7.29 journey among them; `python3 tools/doc-audit.py --check` PASS twice.

### Review results (2026-12-01)

**The five layers** ran over `5b5203f1..b3f80b6d`: Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor and the
real-infra verifier. The Acceptance Auditor found no acceptance criterion broken outright.

**Patched** (Spec Change Log, Review):
- The pictures download only when a compile follows (`loadPictures`).
- The export weighs its zip before the checkers.
- Only an `image` prop is written as a picture.
- `BUNDLED_PICTURE_RE` is derived from its two lists.
- Rule 4's bundled list is one picture's, and its promoted pair never throws.
- `ownImages` matches how the compile reads a row.
- The moved owner test's guard sentence reads 46.0 MB.
- Propagation: VERIFY-AT-BUILD item 3 marked closed, DW-108's resolution made consistent, and a Review sub-bullet in
  `epic-7-context.md`.

**New tests**, each seen red under its planted reversion and restored byte for byte:
- `frame-guard`: the canvas's own addresses (`ownImages` → `canvasAssets`) each reach the route's signed object of their own
  width. Red under `&width=`.
- `frame-guard`: the route's failure answers. A failed read is a 502, `NoSuchKey` a 404, another signing failure a 502, each
  `no-store`. The control is the 302.
- `compile`: rule 4 refuses two pictures in one list and an original before a rendition, and the one-picture list is the
  control. Red under the old check. A malformed pair condition is a finding.
- `ad36`: a text prop holding a picture's shape never reaches `{{asset}}`. Red under the old condition.
- `deploy-run`: the download happens once before Pre-flight's and the export's compile, and never on a non-stale Ship it,
  Re-activate or the guard. A failed download is retried once, then fails as infrastructure with nothing compiled or stored.
  The export says the budget's finding beside a gscan error.
- `deploy-input`: the read downloads nothing until `download` is asked.
- `deploy`: the codec check reads every source, however deep, and every way a module is loaded, with controls for the files
  read and for its matcher. Its refs are the producers' own (`default.hbs`).

**Deferred:**
- **DW-422 to Story 9.1:** the shell's picture wiring end to end, which needs a library design with an `image` prop. Its
  criterion is pasted into 9.1's card and Epic 7's preamble list.
- **Four facts on DW-345 for Story 8.1's Create:**
  - `stored_bytes` is trusted, while the Storage policy lets an owner overwrite their objects;
  - one hash must mean one set of bytes;
  - an SVG must be sanitised before its row exists;
  - the editor reads the owner's images once.

**Asked, then ruled:** Question 3. The early size check counted all four sizes of a picture, so it could stop a theme that fits.
Three layers raised this, and it moved a frozen matrix row (standing rule 6). The owner ruled **option 1** in the session (R-311):
`readPictures` now weighs each original (`assets.bytes`) once per bundled name. New test `deploy-input` "7.29 the guard weighs
only what every placed picture sends (R-311)". It holds Question 3's example in small (four sizes over the budget with
originals under it pass), one hash on two rows weighed once, and the control (two hashes over it stop). It is red when a
duplicate is counted twice. **R-99, read only through the pooler:** production's `public.assets.bytes` is `bigint not null`, and
the control column `original_bytes` is absent.

**Dismissed**, each read at its call site:
- The words, each as ruled (Design Notes § Words, one finding for both doors):
  - `themeSize`'s one decimal can print "45.0 MB … at most 45.0 MB" within 50 KiB over;
  - "Use smaller or fewer images" when no image is named, an empty `top`, a non-image file over the per-file limit, and its
    ref, are all unreachable, because a theme without pictures is about 2 MB;
  - "Unpacked";
  - the export's "run the checks again".
- A picture gone from Storage fails the compile as ours and unnamed. That is Story 8.4's (FR-K4, a Never rule).
- A contract break is `compile_failed`. That is the frozen Contract-break row.
- An empty `display_name` cannot happen: the column is not null, and FR-K2 keeps the file's name.
- `ASSET_IMAGE` matches wider than `BUNDLED_PICTURE_RE`. A template naming a picture the compile was not handed should refuse,
  and none does.
- The canvas route's error answers are `no-store`. Its 302 is kept for 300 s, and a picture replaced under its id is Epic 8's.
- `NoSuchKey` is no guess. In storage-js 2.115.0, `StorageApiError.code` is the body's `code` (`dist/index.mjs:104-111`,
  `:327`), and Story 2.5 executed that body on the wire. A test now holds the branch.
- `pictureIdsIn` passes page-2 keys through `fileOfKey`, which maps them (`lib/editor.ts:203-205`).
- These are logged routine calls:
  - `editorData`'s UUID scan, which RLS bounds;
  - the shell's contract check, kept separate so the shell loads no compiler.
- An unsized tag ships the full-size original. That is the frozen "No `sizes`" row, and `section-authoring.md` asks for
  `sizes`.
- `check-snapshots.mjs` drops bytes before rule 4, but the pilots are never handed pictures.
- `budget.ts` names the store's limit, and the recorder names `LIVE_COPY_MAX_BYTES`. They are the same 50 MiB
  (`lib/drift.ts:247-253`).
- §94's one-file row names Ghost's 512 MiB beside 230 MiB. That is the ruled table's own row: "230 MiB, bounded by the
  unpacked total".
- `Promise.all` over the downloads is bounded by the guard.

**Real services, read only** (the real-infra verifier, keys read inside each process, none printed, no refusal; scripts in the
session's scratchpad):
- **CI and Vercel:**
  - The Dev head `7d81aab4` passed `check`, `rls` and `deploy` (run 46620239384), and both Render matrix runs passed.
  - `dpl_EgppgtRtjwCfn6mEihERQkF2Mm9x` is READY on it, and `app.inflozo.com` and `inflozo.com` are aliased to it.
  - The control: a zero sha has no runs.
- **The canvas, signed out:** `GET https://app.inflozo.com/canvas?image=<uuid>&w=800` answers 303 to `/sign-in` with 0 bytes,
  and so does the same address without `w`. The control: `/sign-in` answers 200.
- **Production schema (R-99), through the pooler in a read-only transaction:**
  - Every `assets` column the code reads exists at the type it expects, and `authenticated` may SELECT each.
  - RLS is on, with the `assets_owner` table policy and the Storage policy (folder 1 = `auth.uid()`).
  - The `assets` and `deploy-artifacts` buckets are private.
  - No migration is in the diff.
  - The controls: an absent column, no INSERT on the table, and no UPDATE on `stored_bytes`.
- **Our store:** `fileSizeLimit` is 52428800, so `THEME_BUDGET.zip` sits below it. The control: another ref answers 404.
- **No leftovers:**
  - no object under `probe-7-29/` or `probe-theme-budget/`;
  - neither planted user;
  - no `assets` rows;
  - 29 users, as the Dev read back.
- **T1:**
  - Casper is active, and no §94 theme is installed.
  - `members_signup_access` is `all`.
  - `/assets/images/cc6545e3d8175f6e.webp` and `-400.webp` answer 404.
  - The control: `/assets/built/screen.css` answers 200, and an unauthenticated themes read answers 403.
- **Ghost 6.58.0's limits, re-read in source** (npm tarballs): every number and line §94 cites held, and `THEME_BUDGET` sits
  below the lowest in each dimension. nginx's 413 was not re-probed, because that is a write; it rests on §94's run.

**Local gates (after the patches):** `pnpm check` (Node 24.18.1) exit 0, 0 failures in every package, `check-snapshots` PASS (the pilot theme, with no pictures, unchanged); `python3 tools/doc-audit.py --check` PASS twice. No surface changed, so `pnpm keyboard` was not re-run (the 7.29 journey drives `budgetFinding` and the wizard, neither touched).

**The Review head deployed:**
- `365eaa70`'s CI passed `check` (keyboard included), `rls` and `deploy` (run 46634713399), and its Render matrix passed.
- `dpl_Bw4eNUXcE6PPNWTtyQsWZ5SFU3GJ` is READY on it.
- Signed out, `GET https://app.inflozo.com/canvas?image=<uuid>&w=800` answers 303 to `/sign-in` with 0 bytes. The control:
  `/sign-in` answers 200.

**The I/O matrix, row → the check that ran and passed** (step-03's audit):
| Row | Check |
|---|---|
| Bundled picture, responsive | compile `(7.29) a bundled picture, responsive…`; agreement `Story 7.29 — an owner's picture…`; T1 §94 (files 200 byte for byte, `currentSrc`) |
| No `sizes` | compile `(7.29) only what the theme references ships…` (the mark picture); agreement (`g__mark`) |
| SVG | compile `(7.29) only what the theme references ships…` (pic-2) |
| Placed twice | compile `(7.29) placed twice…` |
| Promoted, own picture bundled | agreement `Story 7.29 (DW-354)… decided both ways`; compile `(7.29, DW-354)…`; `gate/custom-settings` gscan 0/0 |
| Promoted, no own picture | Story 7.10's agreement and compile tests, unchanged and green |
| Another account's id | deploy-input `7.29 readPictures: the owner's rows only…`; production read proof (8 PASS) |
| Pool id | deploy-input `7.29 pictureIdsIn…`; compile `only what…`; frame-guard's pool control |
| Hidden section | deploy-input `7.29 pictureIdsIn…`; compile `only what…` (pic-3) |
| Zip over / One file over / Unpacked over | budget `each limit fires one byte over it…` and `the order…`; deploy-run `7.29 the zip weighed…`; deploy `7.29 budgetFinding…`; journey `7.29 ·` (after-zip state) |
| Too big before download | deploy-input `7.29 the guard…`; deploy-run `7.29 the guard…`; journey `7.29 ·` (guard state); production read proof (0 downloads) |
| Export over | deploy-run `7.29 the export…` |
| Missing object | deploy-input `7.29 a contract break is ours…; a missing object is infrastructure…` |
| Contract break | deploy-input (same test); compile `(7.29) a contract break is ours, by name…` (incl. the collision) |
| Picture replaced | deploy-input `7.29 a picture replaced under its id makes the artefact stale…` |
| Canvas, own id / Canvas, stranger | frame-guard `the canvas route answers an owner's image with a 302…`; production after the Dev deploy (12 PASS, above) |
| Host lower than ours | deploy `uploadAnswer…` (413, `ENTRY_TOO_LARGE`) and `deployError` `theme_too_large`, unchanged |

### Deploy results (2026-12-01)

On the real infrastructure (R-82). Keys read only into each command's environment, by name (`GITHUB_TOKEN`; `VERCEL_TOKEN`,
`VERCEL_TEAM_ID`, `VERCEL_PROJECT`); no value printed; no write to any service. The story carries no migration
(`git diff 5b5203f1 HEAD --name-only -- supabase/` — none), so there is nothing to apply and no RLS-TEST.sql run beyond CI's own
`rls` job.
- `Deployment: dpl_FojZxP9tLWXyZrr5qVmmyTNnYw7A` (`inflozo-q317vus5y-umangkagathara.vercel.app`), `READY`, target production,
  built from the last Review head `7dc6c4da` — R-311's change to `readPictures` (each original weighed once per bundled name) is
  in it.
- **GitHub Actions on `7dc6c4da`** (`actions/runs?head_sha=…`): CI run `46640124685` — `check`, `rls` and `deploy` success; the
  render matrix run `46640124714` success. Control: an all-zero sha returns `total_count` 0.
- **Aliases** (`/v4/aliases/app.inflozo.com`, `/v4/aliases/inflozo.com`): both point at `dpl_FojZxP9tLWXyZrr5qVmmyTNnYw7A`.
  Live: `app.inflozo.com/sign-in` 200, `inflozo.com/` 200; this story's own route, signed out,
  `GET https://app.inflozo.com/canvas?image=<uuid>&w=800` → 303 to `/sign-in` with 0 bytes.
- `owner_test: none` (R-309) — the hand test moved word for word to Story 9.1, so the story is Done at Deploy.
