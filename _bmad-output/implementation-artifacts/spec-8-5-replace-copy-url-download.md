---
title: 'Story 8.5 — Replace, copy URL, download'
type: 'feature'
created: '2026-12-09'
status: 'done'
owner_test: passed
review_loop_iteration: 1
baseline_commit: 'd3f03fa20c5f8b2711362b4773cf7b856b486488'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-8-context.md']
---

## In plain English

Clicking an image on the Assets page now opens its details. You see a large preview, its type and how much smaller Inflozo made it ("WebP, optimized from JPG", 380 KB with 4.2 MB crossed out), its size in pixels, when it was uploaded, and every project that uses it.
From there you can rename it, download it, copy a link to it, or replace its file, and after a replace every project that uses the image shows the new one, with your live sites following at their next ship.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** an image can be uploaded, found and deleted, but nobody can look at it closely, rename it, take a copy out, or swap its file. A customer who updates their logo has to upload it again and choose it again in every section, in every project.

**Approach:** S10d, the image's details window, opens from its tile, from the ⋯ menu and from the upload toast's View. It shows what the row and the usage index know, and holds Rename, Copy URL, Download, Replace and Delete. Replace runs the upload's own path into a fresh folder, then swaps the row's files in one locked step that checks the space. The image keeps its id, so every page that names it gets the new file. A canvas address carries the image's hash, so no browser keeps the old picture. An open editor learns of a replace or a rename the next time its tab is looked at, as it learns of a delete. A migration keeps the customer's file type and size for S10d, adds the swap, and makes `path` always the original's name (DW-439).

## Boundaries & Constraints

**Always:**
- **Replace is an upload into a new folder.** The same optimisation, the same SVG cleaning and the same hash (`prepareImage`) run, and so does the same check of what arrived. The new files go into `{userId}/{newId}/`, because a stored object is never written twice. The row keeps its `id`, `display_name`, `user_id` and `created_at`. It takes the new `path`, `renditions`, `hash`, `mime`, `w`, `h`, `bytes`, `stored_bytes`, `source_mime` and `source_bytes`, puts `renditions_version` back to its default, and stamps `replaced_at`. `asset_usages` is untouched, because the image is the same image.
- **A replace needs room for what it adds, and no more.** It fits when the total minus the old `stored_bytes` plus the new is within the plan. This is decided by `replace_asset` under the same per-account lock `add_asset` takes, so a replace and an upload at the same moment cannot both take the last of the room. The answer carries the new total (8.3).
- **The old files are left to the nightly pass.** Once the row no longer names them, they count against nothing, and `uncounted_asset_objects` takes them a day after they were made, as the epic says. A ship that read the row a moment before can still download them.
- **Every read is on the caller's own session, and every file is the caller's own.** Rename is an update of `display_name` alone (the column grant and RLS). Download and Copy URL read the row on the session, keep its `original` to the caller's folder (`inFolder`), and sign it through `server/asset-io.ts` (AD-32). Another account's id is no row, so it gets a 404.
- **Nothing large crosses a function** (AD-13). Download is a 60-second signed URL named as a download. Copy URL is a signed URL with the life Question 1 rules.
- **One list of words** (R-170): `ASSET_WORDS`. The Format chip, the Size row and the toast read the same numbers.
- **Every control that starts work says so** (R-98): Rename's save, Copy URL, Download ("Preparing…", 7.23b's) and Replace are each `aria-busy` and `aria-disabled`, never `disabled`.

**Ask First:**
- Any change to the migration beyond the one below; any new package; anything that makes a bucket or an image public beyond what Question 1 rules.

**Never:**
- Overwriting an object in place, or reusing an upload's folder.
- Inflozo editing a customer's page: a replace changes the image, never a doc.
- Undoing a replace, or keeping the old file for one.
- Changing several images at once.
- Telling another device at the moment of a replace: it learns the next time its tab is looked at, or when it reloads.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Open | a tile pressed, or Enter on it; ⋯ → **Details**; the toast's **View** | S10d for that image, read again (`listImages(owner, [id])`), drawn from the tile in hand meanwhile | read fails: drawn from the tile, with "We couldn't load this image's details just now." Its actions still work |
| Facts | `harbour.jpg` uploaded as a 1.3 MB JPG | Format "WebP" with "optimized from JPG"; Size "310 KB" with "1.3 MB" struck; Dimensions "2400 × 1600"; Uploaded "Dec 9, 2026" | a row from before the migration has no source: no chip, nothing struck. SVG: "SVG", and Dimensions only where `w` and `h` exist |
| Used in | the index plus this browser's own copies (8.4's `usageOf` and `localUses`) | "Used in 2 projects", then each project with its square and its sections; a row opens that project's editor | none: "Not used in any project yet." Check failed: "We couldn't check where this image is used just now." |
| Rename | the name pressed, `boats.jpg` typed, Enter or leaving the field | "Saving…", then the title, the tile, the picker and the queue's `added` all say `boats.jpg`; "Renamed to boats.jpg." announced | empty or unchanged: nothing sent. Escape: back as it was. 5xx or offline: the field keeps the typed name with "We couldn't rename this image just now. Try again in a moment." 401: "You're signed out. Sign in again to rename images." |
| Download | **Download** | "Preparing…", then `harbour.webp` (the name's stem plus the stored type) as an attachment, and the page stays | 7.23b's `SIGNED_WORDS`: gone, signed out, failed |
| Copy URL | **Copy URL** (Question 1, option 1) | "Copying…", then the URL is on the clipboard: "Copied. Anyone with this URL can see the image for 7 days." | clipboard refused: the URL is shown selected in a read-only field, "Copy the URL from here." 5xx: "We couldn't make a URL for this image just now. Try again in a moment." 401: the rename's sentence, for copying |
| Replace | **Replace file** (Question 2) → `lighthouse.jpg` | "Replacing…", with "Optimizing…" and then "240 KB of 610 KB" under the buttons. Then the new picture, facts and "· replaced Dec 9, 2026", and "harbour.jpg is replaced. Your projects show the new image now, and your live sites after their next ship." The tile, the picker and the meter move | refusals as 8.1's lines (`wrongType`, `tooBig`, `damaged`, `unoptimized`); an SVG whose code parts were taken out still replaces, with 8.1's `lost` sentence |
| The same file | its own hash | "lighthouse.jpg is the file this image already has, so nothing changed." Nothing is sent | N/A |
| Held by another image | another row's hash | "lighthouse.jpg is already in your library, as street.jpg." Nothing is sent | N/A |
| No room | the growth is more than is left | "lighthouse.jpg needs 120 KB more, and you have 50 KB left." Nothing is sent | a full library can still replace with a smaller file |
| Lost part-way | offline, 5xx, a stalled PUT | "We couldn't replace harbour.jpg just now. Try again in a moment."; the row is as it was | its files stay for the nightly pass. 401: "You're signed out. Sign in again to replace images." 429: 8.1's `tooMany` |
| Gone meanwhile | deleted in another tab | any action answers 404: the window closes, the tile goes (`forget`), and "harbour.jpg was deleted." is announced | N/A |
| Done twice | `done` sent again after a lost answer | 200 with the same tile (its `path` is already in this upload's folder) | N/A |
| An open editor | the image on its page, replaced or renamed elsewhere | at the tab's next focus or return to view, the canvas draws the new file (the address's `hash` moved) and the slot row the new name | the read fails: nothing changes |
| Pre-flight | a project placing a replaced image | the checked theme is stale (`inputsHash` reads `hash`), so Ship it compiles again with the new files | a ship that read the row just before: its download still finds the old files (nightly pass, a day) |
| Escape, ×, backdrop | | closed, focus back where it was opened from (the tile, its ⋯, or the tile View went to) | Escape inside the rename field cancels the rename only |

</frozen-after-approval>

## Code Map

`{A}` is `apps/web/app/(app)/app/(authed)`.

**The Schema phase (R-99), pushed first and alone:**
- `supabase/migrations/20261209120200_asset_replace.sql` (new; it must sort after `20261209120100`). It does four things:
  - `assets` gains `source_mime text` (the four accepted types, checked) and `source_bytes bigint` (`> 0`), both nullable for the rows already there, and `replaced_at timestamptz`.
  - It adds `assets_path_is_original check (renditions ->> 'original' = path)`. That is DW-439's second form: `path` can then never name a file the nightly pass may take. The pass itself is unchanged.
  - `add_asset` also inserts `source_mime` and `source_bytes`.
  - `replace_asset(p_id uuid, p_row jsonb, p_cap bigint) returns jsonb` (new): `add_asset`'s lock key, then the row `for update` where `id = p_id and user_id = p_row.user_id`. With none it answers `{"gone": true}`. Over the plan it answers `{"replaced": false, "used"}`, counting the old row out and the new in. Otherwise it updates the columns listed under Boundaries and answers `{"replaced": true, "used"}`. A duplicate hash still raises 23505. SECURITY INVOKER and the service role's alone, as `add_asset` is. Header and comments outside the body, as 8.3's.
- `SCHEMA.sql`, `RLS-TEST.sql` (architecture) and their `supabase/tests/` copies are mirrored as `20261209120000_asset_quota.sql` was.
- The read Dev needs on production first, read-only and on the owner's go in that session (`SUPABASE_DB_POOLER_URL`): every row has `renditions ->> 'original' = path`, or the check cannot be added. 8.3's Review read 6 of 6; 8.4's Dev counted 7 rows.

**Change:**
- `apps/web/lib/assets.ts`:
  - The words (Design Notes), and `SHARE_LINK_DAYS` (Question 1).
  - `SOURCE_MIMES` and `sourceMime(file)`, from `ACCEPTED`/`BY_NAME` (`:39-40`).
  - `sourceLabel` ("JPG"), and `downloadName(display_name, mime)` (`harbour.jpg` + WebP → `harbour.webp`).
- `apps/web/server/asset-upload.ts`:
  - `TILE` (`:25`) and `Tile` (`:28`) gain `hash`.
  - `AssetCall` (`:35`): `done` gains `from: { mime, bytes }`, the customer's file. Both intents gain an optional `replaces: uuid`.
  - `sign` (`:105`) with `replaces` reads that row on the session:
    - none: 404;
    - its own hash: `{ same }`;
    - another row's hash: `{ already }` (as today);
    - room: `bytes − row.stored_bytes > roomLeft` gives 413.
    It signs into a fresh `{userId}/{newId}/`.
  - `done` (`:129`) with `replaces`:
    - is idempotent when the row's `path` is already in `{userId}/{id}/`;
    - runs the same list, stale and exactness checks;
    - calls `replace`, where `gone` gives 404, `replaced: false` gives 413 after emptying the folder, and 23505 gives `{ already }` after emptying it.
  - `tooMany` (`:93`) also counts rows whose `replaced_at` is within the hour.
  - The upload's row carries `source_mime` and `source_bytes`: this is "one line in 8.1's upload".
- `apps/web/server/asset-io.ts` — `replaceAsset(id, row, limit)` (`rpc('replace_asset')`), and the signing Download and Copy URL ask for. `server-wiring.test.ts:934-955` is widened, with its reason written.
- `{A}/assets/download/route.ts` (new) — `GET ?owner&id`: the row on the session, then `inFolder`, then a 60 s sign with `download: downloadName(…)`, answered with `signedAnswer` / `signInAnswer` (`lib/signed-download.ts`). A missing row or object is a 404, never a 502.
- `{A}/assets/link/route.ts` (new) — `POST { owner, id }`. It answers `{ url }`, signed for `SHARE_LINK_DAYS` (Question 1), or 401, 404 or 502.
- `{A}/assets/rename/route.ts` (new) — `POST { owner, id, name }` (trimmed, 1 to 255). It runs `update({ display_name })` on the session, `.select(TILE)`, and answers `{ asset }`, or 401, 404 or 502.
- `apps/web/server/asset-list.ts` — `COLUMNS` (`:19`) gains `hash, h, source_mime, source_bytes, replaced_at`, and `LibraryImage` carries them.
- `apps/web/lib/canvas.ts` — `OwnImage` (`:224`) and `ownImages` gain `hash`. `canvasAssets` (`:244`) appends `&hash=<first 16>`. Not `v` (the document's version) and not `h` (a font's hash): the canvas route already reads both. A replaced image therefore has a new address, and the 300 s the route lets a browser keep its redirect (`canvas/route.ts`, `OWN_IMAGE_KEEP_S`) never shows the old file.
- `apps/web/lib/upload-queue.ts`:
  - `replaceImage`: the `upload` path (`:174`) with `replaces`, its own status sentences, and no line in the queue.
  - `renameImage`, `linkOf`.
  - `revise(tile)`: like `forget` (`:74`). The newest tile per id goes into `added` and into a `revised` map that the picker's `heldBy` and the page read.
  - The upload's `done` call (`:213`) carries `from`.
- `{A}/assets/uploader.tsx`:
  - `ImageTile` (`:290`): the picture becomes a button that opens S10d. Keep the ⋯ beside it, never inside it (`nested-interactive`). Its `src` (`:301`) carries the hash.
  - The menu (`:325`) is **Details**, then **Delete**.
  - `Library` (`:39`): the open window, the `revised` overlay on `tiles`, and View (`:130`) opening the details.
  - The comment at `assets/page.tsx:16` changes with it.
- `components/assets/image-details.tsx` (new) is S10d. Its Delete opens 8.4's `DeleteImage` over it. Its usage list is 8.4's check. `components/kit/dialog.ts` gains `detailsSheet`, named once.
- `components/controls/image-picker.tsx` — `pictureOf` (`:49`) carries the hash, and `mine` (`:71`) prefers a revised tile.
- `{A}/projects/[id]/(editor)/editor.tsx` — the 8.4 look (`:4759-4773`) also hands the rows it got back to `learnImages` (`:1696`). That function keeps only an image whose `hash`, `display_name`, `w` or `bytes` changed, and repaints when the page names one. One known unchanged repaints nothing.

**Reuse:**
- `prepareImage` (`lib/prepare-image.ts`), `put` and `post` (`upload-queue.ts`).
- 8.4's `usageOf`, `localUses`, `DeleteImage` and the project square (`placeholderFor`, `initialOf`).
- `SignedDownload` (`components/signed-download.tsx`); `tellRoom`; `useSaid`.
- `openOnCancel` and `closeOnBackdrop`; `Submit`/`BusyLabel`.
- The clipboard's honest failure (`components/controls/placeholder-menu.tsx:76-92`).
- `tools/keyboard/assets.spec.mjs`'s `serve` (`:33`) and the harness at `/app/harness/assets`.
- `tools/probe/run-verify-assets.mjs`, and `plant-assets-84.mjs`'s `account`, `rows` and `saveNaming`.

**Facts:**
- `path` always equals `renditions.original`, because one map writes both (`asset-upload.ts:173-176`). `uncounted_asset_objects` reads `renditions` alone (`asset_quota.sql:51-60`).
- `authenticated` holds `select, delete` on `assets` and `update (display_name)` (`complete_schema.sql:1083`, `:1243`). `add_asset` inserts only (`asset_quota.sql:31-49`).
- `inputsHash` reads each picture's `hash` (`project-input.ts:165`), so a replace already makes a checked theme stale. Bundled names come from the hash (`compile.ts:217-228`).
- The editor holds no hash today, and its look discards the rows it reads (`editor.tsx:4764`). So a replace would go unseen until a reload.
- Hypotheses, each executed at Dev before anything relies on it:
  - Storage signs a 7-day URL whose token's `exp − iat` is 604800, and the URL serves the file to a client with no session.
  - `download` names the attachment: `curl -I` reads `Content-Disposition`.
  - A session's update of `display_name` succeeds on production, and an update of `hash` is refused (42501).

## Tasks & Acceptance

**Execution — the Schema phase, pushed first and alone (R-99):**
- [x] `supabase/migrations/20261209120200_asset_replace.sql`, `SCHEMA.sql`, `RLS-TEST.sql` and their copies. The RLS-TEST rows:
  - `replace_asset` at the cap and one byte over, counting the old row out;
  - another account's id `gone`; `authenticated` refused the function;
  - the check refusing a row whose `path` is not its original;
  - `add_asset` keeping the source;
  - a session updating `display_name` on its own row but not `hash`, and not another account's row.
  The production read above comes first. The apply goes through the pooler, on the owner's go.

**Execution — Dev:**
- [x] `lib/assets.ts`, `assets.test.ts` — the words, `sourceMime`, `sourceLabel` and `downloadName`.
- [x] `server/asset-upload.ts`, `server/asset-io.ts`, `asset-upload.test.ts`, `server-wiring.test.ts` — every Replace row of the matrix over the fake, and the source on an upload.
- [x] The three new routes; `asset-details.test.ts` (new) — 401, another account's id (404), 502, the download's name, the link's life, the rename's bounds. Add them to `app-routes.test.ts` if it lists routes.
- [x] `server/asset-list.ts`, `lib/canvas.ts` and their tests — the hash in every canvas address.
- [x] `lib/upload-queue.ts`, `kit/dialog.ts`, `components/assets/image-details.tsx`, `{A}/assets/uploader.tsx`, `controls/image-picker.tsx` — S10d in each of its states.
- [x] `editor.tsx` — the look learns a replace and a rename.
- [x] `deploy-input.test.ts` — a replaced row moves `reads.pictures`, and so the inputs hash.
- [x] `tools/keyboard/assets.spec.mjs` and the harness pages: every matrix row a browser can show, each new journey seen red under a planted reversion.
- [x] `tools/probe/run-verify-assets.mjs` — the walk (Verification).
- [x] `tools/probe/plant-assets-85.mjs` (new, with its catalogue row) — the owner's plant.
- [x] Propagate, dated:
  - AD-32: a replace's order, and its old files left to the nightly pass. AD-13: Download and Copy URL.
  - EXPERIENCE: the Assets rows, built.
  - The epic context. `assets/page.tsx:16`'s comment.
  - DW-439, closed by the check. DW-440: a replace counts once per image in the hour, so one image replaced again and again is its to bound.

**Acceptance Criteria:**
- **Matches the frame.** Given `S10 Assets.dc.html` S10d at 1440, the window is an 820px box with a 16px corner, the scrim behind, and two columns:
  - **The picture:** 1.15 of the width, the sunk paper, 22px padding, the image at 4:3 with a 10px corner and its shadow.
  - **The details:** 22px by 24px of padding, 14px between parts.
  - **The name:** 15px semibold with a dashed underline and the 12px pencil, and the 16px × at the right.
  - **The four facts:** rows 7px high above and below, with hairlines, each a 12px label in an 86px column and a mono 11.5px value. "optimized from JPG" is the 11px success pill, and the size before is struck.
  - **The list:** the 11.5px uppercase "Used in N projects", then rows of 8px by 11px, each with its 17px square, the 12.5px name, the 11px sections at the right and a chevron.
  - **The buttons:** Copy URL, Download, Replace and Delete, 34px high, 12.5px, a 10px corner and 13px icons. Delete is the danger outline.
  - **Undrawn, so extrapolated (R-74):** the menu's Details; the rename field; Replace's busy state and its line; Copy URL's line and field; the window while it reads; an image used nowhere; and 834 and 390, where the picture sits above the details at full width and the window scrolls inside.
  - "· by Maya" is left out: an account is one person.
- Given S10d opened, then focus is on its first control. Tab reaches rename, ×, each project and the four buttons. Escape, × and the backdrop close it, and focus returns to what opened it.
- Given any control that starts work, when pressed, then it says so and is `aria-busy` and `aria-disabled`, never `disabled`, until the answer (R-98). `busy.test.ts` passes.
- Given every outcome in the matrix, then it is announced.
- Given 390, 834 or 1440 with S10d open, then nothing scrolls sideways, and axe finds nothing.
- Given the walk on the real services, then a replace reaches both projects that use the image. Each project's canvas address for it carries the new hash and redirects to a file in the new folder. `readPictures` reads the new hash for both. `asset_usages` still holds both rows (the Epic's exit).

### Review Findings

Five layers: four read the code and the spec, and the fifth ran on the real services (Verification, "Review — what ran"). One decision for the owner
(Question 4). Every patch below has a check that went red with the fix taken out, except the "leave?" warning, which a headless browser cannot show.

- [x] [Review][Decision] Medium: a library already OVER its space (after a downgrade) can upload a smaller replacement, and is then refused with "needs
  -50 KB more". `sign` lets a file no bigger than the old one through, while `replace_asset` still refuses any total over the plan. The spec's own two rules
  disagree here ("room for what it adds, and no more" against "the total … within the plan") → Question 4. A library at exactly its space is unaffected.
  **Ruled option 1 (R-332):** `replace_asset` now fits a file no bigger than the old one at any total (migration `20261209120300`, applied to production
  first, R-99). The RLS gate's block (10) covers it: smaller, then the same weight, over the cap, then one byte bigger refused. It aborted with the
  migration withheld. The upload test's stand-in takes the same rule, with a test that went red on the old one, and the walk proved it on production
  (Verification).
- [x] [Review][Patch] Medium: pressing Escape twice closed S10d in the middle of a replace, and 8.4's delete window in the middle of a delete. A page may
  refuse only one Escape per real press (Chromium's close watcher), so the second closed the window, and how it ended was never said. A window doing work
  now reopens itself. Two journeys press Escape twice while the work is held [`image-details.tsx`, `delete-image.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Medium: during a replace, the name could still be renamed and a project's link still followed. A late rename answer would bring the
  old file back, and the link left the page before the replace said how it ended. Both are held now, like Escape, × and the backdrop. The journey checks
  that no rename field opens and the editor is never requested [`image-details.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Medium: this tab's own rename or replace (`revised`) was drawn over every later read for the life of the tab. A later rename made in
  another tab never showed in the picker or the slot's row. A read that starts after this tab's last change is newer, so it now wins
  (`listImages`, `revisions`). The journey renames the image "elsewhere" and sees the picker and the row follow [`upload-queue.ts`, `assets.spec.mjs`]
- [x] [Review][Patch] Medium: an image renamed in this tab, chosen in a slot and then deleted came back in that slot under its old name. `forget` cleared it
  from the queue but not from `revised`. It now clears it there too, and the slot says "No image" [`upload-queue.ts`, `assets.spec.mjs`]
- [x] [Review][Patch] Low: two identical last calls sent at the same moment, with the first one landing between the second's two reads, got 409 for the
  second (a regression from 8.5's folder guard). A folder that this call's own image already uses now gets the normal answer: 200 with the image. The test
  fake now answers each read as it stands when asked, with a hook at the folder read. Red on the Dev commit's server code, green on the fix
  [`asset-upload.ts`, `asset-upload.test.ts`]
- [x] [Review][Patch] Low: S10d's read on open picked up a rename or replace made in another tab, but the tile and the picker behind it kept the old name
  and picture. That read now updates them too (R-170) [`image-details.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Low: when the read after a replace failed, S10d showed the old file's dimensions and its struck size next to the new file. Those facts
  now disappear, with "We couldn't load this image's details just now." [`image-details.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Low: if a rename or replace took the tile out of the current search or filter, closing S10d sent the keyboard nowhere, and a delete
  landed on the first image. Both now go to the heading [`image-details.tsx`, `uploader.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Low: closing the tab during a replace gave no "leave?" warning, unlike an upload. The replace now registers its own warning, so an
  upload that finishes first cannot remove it [`upload-queue.ts`]
- [x] [Review][Patch] Low: nothing checked that a normal upload sends the customer's own file type and size (`from`), and no test pressed × during a replace.
  Both are now checked; the first goes red with `from` removed [`assets.spec.mjs`]
- [x] [Review][Patch] Low: the server calls `replace_asset` by its parameter names, but the RLS gate only called it by position, so renaming either side
  stayed green. Its exactly-at-the-cap case now calls it by name. The gate also refuses a session changing `replaced_at`, which the hourly count reads.
  The SQL list of source types is now tied to `SOURCE_MIMES` in `assets.test.ts` [`RLS-TEST.sql` and its copy, `assets.test.ts`]
- [x] [Review][Patch] Low: two documents claimed more than is true.
  - DW-439: the check passes a row whose `renditions` has no `original` at all. No such row is ever written. Tightening the check is a migration, so it
    waits for the next one that changes `assets`.
  - Copy URL's lifetime: a delete ends the link within a minute (the files go at once; Storage's CDN served its copy for another 31 s, as run); a
    replace ends it when the nightly pass removes the old file (R-329's own words).
  Now worded exactly in SCHEMA.sql, AD-32, FR-K6, deferred-work and `assets/link`'s comment, from the walk's runs on production (Verification). Run 2
  had found "a delete ends it at once" (this Review's own first wording) false
- [x] [Review][Patch] Low:
  - the plant's catalogue row still said street.jpg (it uploads garden.jpg);
  - DW-440's note stated the hourly count as a number instead of naming `UPLOADS_PER_HOUR`;
  - a test comment contradicted its own assertion;
  - the plant could fail with a TypeError after creating the account;
  - S10d's × sat 3px lower than in the frame.

  All five fixed [`doc-audit.py`, `deferred-work.md`, `asset-upload.test.ts`, `plant-assets-85.mjs`, `image-details.tsx`]
- [x] [Review][Patch] Low: the walk built "each project's canvas address" by hand and read `readPictures` twice on one made-up document. It now also opens
  each project's editor as production serves it and checks that the image it reads carries the new hash and never the old one. It also tests a name that
  is not plain ASCII through the real Storage, and records the headers an SVG's 7-day link is served with [`run-verify-assets.mjs`]
- [x] [Review][Defer] On Safari, Copy URL may always fall back to the field with the URL selected, because it writes to the clipboard only after the link's
  request has answered. This is untested: no WebKit browser is available here. Added to DW-438 (a real Safari, Story 15.1).

Dismissed, each checked in the code or on production:
- A replace's last call replayed after a later replace swaps the older file back. Only a forged call from the account's own session can do this, it affects
  only that account's own image, and the 12-hour staleness guard means the files it names can never be the ones the nightly pass removes.
- A row whose file has gone is announced as "was deleted". The spec's routes say "a missing row or object is a 404", and that state is a delete that
  stopped half-way; 8.4's Delete finishes it.
- `ownImages` dropping a row with no hash: every caller reads through `readImages`, which selects it.
- S10d's open read racing a rename: nobody can type a new name in the ~200 ms the read takes, and a rename can no longer start during a replace.
- Download's success and an open editor learning a change are not announced: 7.23b's and 8.4's own precedent, with nothing to say.
- The Controls review page has no hash: disclosed in the Spec Change Log, and it is a review page.
- `app-routes.test.ts`: it lists pages, not routes.
- The Dev evidence was not green on the pushed tree: CI's `check`, which runs the whole keyboard gate, was green on `ecc8b715`, and the walk ran
  278 PASS 0 FAIL against it on production (below).
- The 300 ms settle waits before a negative check: each waits for something that arrives within one task.
- Two "Uploaded" fact styles: the frame draws it at 12.5px, not in mono, as built.

## Spec Change Log

Dev (2026-12-09) — routine calls beyond the Code Map, each made and said here:
- **`done` refuses a folder another row already names** (409, nothing emptied). Since a replace, a row's files need not sit in its own id's folder, so a forged last call naming that folder would put a second row on the first's files. Covered in `asset-upload.test.ts` ("a folder another row already names is no upload's").
- **`from` is optional** on `done`, so a tab opened before this deploy still uploads; its row knows no source, as every row before the migration.
- **`tooMany` counts twice:** rows made in the hour plus rows replaced in it. One image made and replaced in the hour counts twice (the safe side); one replaced again and again counts once (DW-440 carries it).
- **Download and Copy URL sign through `signFile`** (`server/asset-io.ts`), which puts `&download=` on the URL itself: storage-js 2.115.0 encodes a non-ASCII name twice (read in its source). The walk read the header the real Storage sends.
- **The Kit's `Button` gains size 34 and a `danger-soft` variant** for S10d's four buttons; `kit/dialog.ts` gains `detailsSheet`. S10d's columns stack below 860px (no breakpoint token fits 820 + margins).
- **A window's `close` event arrives a task after it closes.** S10d and the delete window over it are keyed by their opening, so one opened again at once is never shut by the last one's late close. A late close never takes the keyboard from where it has moved since: S10d's handler, and since this Dev's own full keyboard run **8.4's `DeleteImage` too** (`components/assets/delete-image.tsx`; it took the ⋯ back from a tile focused meanwhile, red 3 of 4 alone, 4 of 4 after). The page's own delete window (`asking`) is not keyed by its opening: reopening it inside one task takes three keys, which no hand presses; a `ponytail:` comment beside it says so.
- **The Controls review page names an image by its id alone** (`controls/review.tsx`' `assetsFor`): it holds no row, so its address carries no hash. Every canvas address the editor and S10a draw carries it (`canvasAssets`, `pictureAt`).
- **The plant uploads `harbour.jpg` and `garden.jpg`:** `street.jpg` is no longer in `~/Downloads/inflozo-images/`, and the plant refuses before writing anything when a file is missing. The owner's manual test says "garden" to match.

## Design Notes

**Why a fresh folder and the same id.** Pages name an image by id, so keeping the id is what makes "every usage updates" true with no page touched. Objects are never written twice (`put`'s year-long cache says so), and `done`'s exact-folder check is the guard that already works. So the new files get a folder of their own, and only the row moves.

**Why the old files are left to the nightly pass.** No row names them once the swap commits, so they count against nothing. `uncounted_asset_objects` takes them a day after they were made, which is what the epic asked for. Removing them in the route would add a failure path, and it would open a race with a ship that read the row a moment before. `ponytail:` the pass takes 200 a night (DW-440 owns more).

**Why the hash is in the address.** The canvas route lets a browser keep its redirect for 300 s, and an `<img>` whose `src` does not change is not fetched again. With the hash in the address, the tile, the picker's thumbnail and the canvas all change address with the file, and nothing else needs to be told.

**Routine calls, each in one line:**
- The name stays the image's own on a replace, and Rename is beside it.
- Replace asks no confirm: the file window is the deliberate act, and S10d lists the projects right above the button.
- The menu holds Details and Delete; every other action lives in S10d.
- The details are read again on open, so a change from another tab shows.
- A WebP that stays WebP shows no chip.

**The words** (`ASSET_WORDS`; `SIGNED_WORDS` for Download):

| | |
|---|---|
| the tile, for a keyboard | Details of {name} |
| the menu | Details · Delete |
| the facts | Format · Size · Dimensions · Uploaded · optimized from {JPG} · {date} · replaced {date} |
| reading failed | We couldn't load this image's details just now. |
| the list | Used in 1 project · Used in {n} projects · Not used in any project yet. · We couldn't check where this image is used just now. |
| rename | Rename {name} · Saving… · Renamed to {name}. · We couldn't rename this image just now. Try again in a moment. · You're signed out. Sign in again to rename images. |
| the buttons | Copy URL · Download · Replace file (Question 2) · Delete · Close |
| copy | Copying… · Copied. Anyone with this URL can see the image for {7} days. · Copy the URL from here. · We couldn't make a URL for this image just now. Try again in a moment. |
| replace | Replacing… · {name} is replaced. Your projects show the new image now, and your live sites after their next ship. · {file} is the file this image already has, so nothing changed. · {file} is already in your library, as {other}. · {file} needs {n} more, and you have {m} left. · We couldn't replace {name} just now. Try again in a moment. · You're signed out. Sign in again to replace images. |
| gone | {name} was deleted. |

## Verification

**Dev gate:** none. All three questions are ruled (R-329, R-330, R-331), and Dev builds the ruled options as written. The Schema phase comes first, and it needs the owner's go in that session for the production read and the apply, as the walk does.

**Schema phase (done 2026-12-09, on the owner's in-session go):**
- The production read, read-only through `SUPABASE_DB_POOLER_URL`: `assets` held 7 rows, 7 with `renditions ->> 'original' = path` and none without an `original`; no `replace_asset`; `assets_owner` already dropped (8.3).
- `bash supabase/tests/run-rls-gate.sh`: exit 0, every `PASS (8.5)` line printed (the source kept, a GIF source and a 0-byte source 23514, DW-439's check 23514, one byte over moves nothing, the account's exclusive lock held, another account's id and a missing id `gone`, a held hash 23505, exactly the cap moves the files and keeps id, name, owner, `created_at` and the usage row, `renditions_version` back to 1, authenticated 42501 on the function and on `hash`, its own rename lands, another account's is no row). **The control:** with the migration withheld (and HEAD's `SCHEMA.sql` as the architecture, so the schema diff passes), the gate exits 3 at the block's first read: `column "source_mime" does not exist`.
- The apply, through the pooler in one transaction: the three columns (nullable), `assets_path_is_original` and both column checks read back from `pg_constraint`; `add_asset`'s and `replace_asset`'s `prosrc` equal the file's bodies; neither is a definer; `replace_asset`'s EXECUTE is the service role's alone; still 7 of 7 rows match. PostgREST: anon's `POST /rest/v1/rpc/replace_asset` (`SUPABASE_PUBLISHABLE_KEY`) answers 401 `42501`, so the schema cache knows the function.

**Commands** (Node 24):
- `bash supabase/tests/run-rls-gate.sh` -- expected: exit 0, and red with the migration withheld
- `pnpm check` and `pnpm build` -- expected: exit 0, with `/app/assets/download`, `/app/assets/link` and `/app/assets/rename` among the routes
- `pnpm keyboard` -- expected: every journey passes, the new ones seen red under a planted reversion
- `node tools/probe/run-verify-assets.mjs`, on the real Supabase: at Dev against a local production build, at Review against `app.inflozo.com` -- expected: every line PASS, and its accounts, rows and files gone afterwards. **It makes throwaway accounts, so it needs the owner's go in that session.** New in it:
  - **Upload and the facts:** an upload keeps `source_mime` and `source_bytes`, and S10d draws them.
  - **Replace:**
    - Two projects saved through `/sync` name an image, and it is replaced through the app.
    - Afterwards the row has the new folder's files and hash, `replaced_at`, and the same id and name.
    - Both `asset_usages` rows stay.
    - The meter moves by the difference, matching `assets_used()`.
    - The old files are still in Storage, named by no row.
    - `canvas?image=<id>&hash=<new>` redirects into the new folder.
    - `readPictures` with the fixture library reads the new hash for both projects.
    - The same file gives "nothing changed"; another image's file gives "already"; a growth past the limit gives 413 and the row as it was.
  - **Rename:** done through the app, and the page and `/assets/list` both say the new name.
  - **Download:** its `Content-Disposition` names `{stem}.webp`, and the bytes are the original's.
  - **Copy URL:** fetched with no session it is 200 with the original's bytes, and its token lives `SHARE_LINK_DAYS`.
  - **Other accounts and signed out:** another account's id is a 404 on all three routes and on a replace, and that account's row is untouched. Each route signed out answers 401.
  - **Looks:** axe at 1440, 834 and 390 with S10d open, and the photograph beside S10d.
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Dev results (2026-12-09), on the tree the Dev commit pushes** (Node 24):
- `pnpm check`: exit 0, every `apps/web` test passing as it prints.
- `pnpm build`: exit 0, with `/app/assets/download`, `/app/assets/link` and `/app/assets/rename` among the routes.
- `pnpm keyboard`, the whole gate, run by the main session: 499 passed and 2 failed (38.1 min).
  - `journey.spec.mjs`'s 7.20a (c) is a cold start: its canvas was not drawn within 5 s. It touches no image, and it passed 4 of 4 when run alone.
  - `assets.spec.mjs`'s "the check that could not run" was a real race (Spec Change Log). It went red 3 of 4 alone. After the fix in `delete-image.tsx` it passed 4 of 4, and the whole of `assets.spec.mjs` then passed 55 of 55.
  - The implementation run saw every new 8.5 journey go red under its own planted reversion. That includes the three the matrix audit added: the picker after a rename, the picker after a replace, and "Optimizing…" with "Replacing…" in flight.
- `python3 tools/doc-audit.py --check`, twice: PASS.

**The matrix, row by row** (journeys in `tools/keyboard/assets.spec.mjs`, every one run in the passes above):

| Row | Covered by |
|---|---|
| Open | "8.5 S10d opens from the picture, from ⋯ → Details and (above) from the toast's View…". The toast's View also has its own journey, "an upload a search or a filter hides…". A failed read is covered by "8.5 while it reads…". |
| Facts | "8.5 the facts, as S10d draws them at 1440…", plus `assets.test.ts`' `sourceLabel`, `shrunkFrom` and `dayLabel`. |
| Used in | "8.5 S10d opens…" (both rows and their links) and "8.5 the facts…" (none). "8.5 while it reads…" covers a failed check. |
| Rename | "8.5 rename: …" and "8.5 a rename reaches the picker in the same tab…". `asset-details.test.ts` covers its bounds. |
| Download | "8.5 Download: …". `asset-details.test.ts` covers the name and the 60 s. |
| Copy URL | "8.5 Copy URL (R-329): …". `asset-details.test.ts` covers the link's life. |
| Replace | "8.5 Replace file: Replacing… with Optimizing……" and "8.5 a replace reaches the picker in the same tab…". `asset-upload.test.ts` covers "8.5 replace: a fresh folder, then one swap…". |
| The same file, Held by another image, No room, Lost part-way | "8.5 Replace file refused: …". `asset-upload.test.ts` covers the room, a meter filled meanwhile, and a hash taken meanwhile. |
| Gone meanwhile | "8.5 gone meanwhile: …". |
| Done twice | `asset-upload.test.ts` "8.5 replace: the last call twice…". |
| An open editor | "8.5 an open editor: …". |
| Pre-flight | `deploy-input.test.ts` "8.5 a replace, as `replace_asset` leaves the row…". |
| Escape, ×, backdrop | "8.5 S10d opens…", including the backdrop and a reopening at once. "8.5 rename: …" covers Escape in the field. |

**The walk, on the owner's in-session go (up to three runs).** `run-verify-assets.mjs` ran against a local production build (`next start`, port 3100) on the hosted Supabase project. It used Auth, the database and Storage, through `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. Every run left the user count at 29 before and after, and every row and file of its accounts gone.
- **Run 1: 32 PASS, 3 FAIL.** It stopped at the 8.1 steps, which still expected the old tile: the id on the `li`, and View focusing the tile. Those steps now open S10d, close it with Escape, and expect the picture to have the keyboard.
- **Run 2: 273 PASS, 3 FAIL, all three the walk's own:**
  - two Controls review page checks that the implementation run had changed to expect `&hash=` (Spec Change Log; back to 8.4's form);
  - S10d's "Used in 2 projects" read through `innerText`, which returns it upper-cased by CSS.
- **Run 3, the last the go allowed: 275 PASS, 1 FAIL, the walk's own.** Its new View check read the focus before the window's late `close` gave it back. The evidence on the same line, read a moment later, shows the photo's own `asset-<id>`, and the check now polls. **Every 8.5 line passed in runs 2 and 3.** The Review runs the corrected walk whole against `app.inflozo.com`.

What run 3's 8.5 lines returned:
- **The upload keeps the source:** `image/jpeg`, 582068 bytes of 582068. Two projects saved through `/projects/<id>/sync` have both `asset_usages` rows.
- **S10d:**
  - "WebP" with "optimized from JPG";
  - "190 KB" with "568 KB" struck;
  - 2400 × 1600, and "Dec 9, 2026";
  - both projects listed, and its first control focused;
  - axe found nothing, and nothing hangs off the side, at 1440, 834 and 390.
- **Download.** The file arrives as `harbour.webp` and the page stays. **Hypothesis executed:** the route's URL answers `Content-Disposition: attachment; filename=harbour.webp; filename*=UTF-8''harbour.webp`, and its bytes are the original's.
- **Copy URL.** It said "Copied. Anyone with this URL can see the image for 7 days." Fetched with no session, it answered 200 with the original's bytes. **Hypothesis executed:** the token's `exp − iat` is 604800 s.
- **Replace:**
  - The sentence was said.
  - The row keeps its id, name and `created_at`. Its new folder holds exactly its renditions, and the new hash is the new original's SHA-256.
  - `replaced_at` is set, `renditions_version` is 1, and the source is the new file's.
  - Both usage rows stay.
  - The meter moved by the difference (1473014 → 1288338), matching `assets_used()`.
  - The old files are 4 of 4 still in Storage, and `uncounted_asset_objects` names all 4.
  - `canvas?image=<id>&w=400&hash=<new>` answers 302 into the new folder.
  - S10d draws the new file and "replaced".
  - `readPictures` with the fixture library reads the new hash for both projects.
- **Refusals:**
  - the same file: "nothing changed", with nothing sent;
  - another image's file: "street-again.jpg is already in your library, as street.jpg.";
  - a growth past the limit: 413 at the sign with `more` 61440, then 413 at the last call, its folder emptied and the row as it was.
- **Rename.** The window, the tile and `/assets/list` say `boats.jpg`. **Hypothesis executed:** a session's update of `hash` is 42501, and of `display_name` succeeds.
- **Other accounts and signed out:**
  - another account's id is 404 on Copy URL, Rename, Download and a replace, and the row is untouched;
  - signed out, the three routes answer 401.
- **The photograph beside S10d at 1440** (`S10d-1440.png`, in the run's output folder) matches the frame:
  - the 820px box, the sunk picture column, the dashed name with its pencil and ×;
  - the four facts with the pill and the struck size;
  - the uppercase list with each project's square, sections and chevron;
  - the four 34px buttons, with Delete in the danger outline.

  The buttons wrap to two rows, as the frame's own column width would make them.

**Manual checks:** the photograph beside S10d at 1440.

**Real infrastructure (R-82):**
- Supabase Auth, the database and Storage (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`; `SUPABASE_DB_POOLER_URL` for the read and the apply). Vercel serves it.
- Resend, Dodo and T1 are not touched: no real project can place an image before Story 9.1 (Question 3), so the theme's half is proven by `readPictures` on the real database and by `deploy-input.test.ts`.
- **At Dev, what was hit:** production Supabase through `SUPABASE_DB_POOLER_URL` (the Schema read and apply), PostgREST with `SUPABASE_PUBLISHABLE_KEY` (anon's `replace_asset` call refused 42501), and Auth, the database and Storage through the walk. GitHub's API with `GITHUB_TOKEN` read the Schema commit's CI: `check`, `rls` and `deploy` succeeded, and so did the render matrix. Vercel served that deploy; it was not read further at Dev. Resend, Dodo and T1 were not touched.

### Review — what ran (2026-12-09)

- **CI on the Dev head (`ecc8b715`), read with `GITHUB_TOKEN`:** `check` (which runs the whole keyboard gate), `rls` and `deploy` all passed; so did the
  render matrix. Vercel's production list (`VERCEL_TOKEN`) shows `ecc8b715` READY. The Dev code was live before the walk started.
- **R-99, production's schema, read-only through `SUPABASE_DB_POOLER_URL`** (on the owner's go in the session, in a `read only` transaction, with the key read
  inside the process):
  - `assets` has `source_mime` (text), `source_bytes` (bigint) and `replaced_at` (timestamptz), all nullable, plus `hash`, `h` and `renditions_version`;
  - the checks `assets_path_is_original`, `assets_source_mime_check` (the four types) and `assets_source_bytes_check` (`> 0`) are in place;
  - `add_asset` and `replace_asset`: each body equals the migration file's, neither runs as definer, and EXECUTE belongs to `postgres` and `service_role`
    alone;
  - `authenticated` may UPDATE only `display_name`;
  - 7 rows, all 7 with `renditions ->> 'original' = path`.

  Nothing the code writes is missing.
- **`run-verify-assets.mjs` on `app.inflozo.com` and the hosted Supabase, run 1** (Auth, the database and Storage through `SUPABASE_URL`,
  `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`, read inside the launcher's process). It ran from a detached worktree at `ecc8b715`, on the owner's go
  in the session for at most three runs. Result: **278 PASS, 0 FAIL**, users 29 → 29, and the accounts' rows and files gone. The 8.5 lines:
  - **The upload keeps the source:** `image/jpeg`, 582068 of 582068. Two projects saved through `/sync` gave both index rows.
  - **S10d:**
    - "WebP" with "optimized from JPG", "190 KB" with "was 568 KB" struck, 2400 × 1600 and "Dec 9, 2026";
    - both projects listed, and its first control focused;
    - axe found nothing, and nothing hangs off the side, at 1440, 834 and 390.
  - **Download:** `harbour.webp`, and the page stays. `Content-Disposition: attachment; filename=harbour.webp; filename*=UTF-8''harbour.webp`, and the
    bytes are the original's.
  - **Copy URL:** "Copied…7 days", then 200 with no session and the original's bytes. The token's `exp − iat` is 604800 s.
  - **Replace:**
    - said; the row keeps its id, name and `created_at`;
    - a new folder holding exactly its renditions, the new hash, `replaced_at` set, `renditions_version` 1, and the new source;
    - both index rows stay, and the meter moved by the difference to match `assets_used()` (1737686 → 1553010);
    - the old files are 4 of 4 still in Storage and named by no row;
    - `canvas?…&hash=<new>` answers 302 into the new folder, and S10d draws the new file with "replaced";
    - `readPictures` reads the new hash.
  - **Refusals:**
    - the same file: "nothing changed", and nothing sent;
    - another image's file: "street-again.jpg is already in your library, as street.jpg.";
    - a growth past the limit: 413 at the sign with `more` 61440, then 413 at the last call, with its folder emptied and the row as it was.
  - **Rename:** `boats.jpg` in the window, on the tile and in `/assets/list`. A session's update of `hash` gets 42501; its update of `display_name` succeeds.
  - **Other accounts:** another account's id gets 404 on Copy URL, Rename, Download and a replace, and its row is untouched. Signed out, the three routes
    answer 401.
- **On this computer (Node 24), on the Review's tree:**
  - `bash supabase/tests/run-rls-gate.sh`: exit 0, every `PASS (8.5` line. That includes the call by name and "a customer's own session gets 42501 on its
    image's `replaced_at`".
  - `pnpm check`: exit 0.
  - `tools/keyboard/assets.spec.mjs` whole: 57 passed, twice. Between those two runs, the first draft of the new deleted-slot step failed on its own race: it
    pressed Delete image before the window had finished its usage check, and focused a tile while the picker's cells, which carry the same ids, were still
    open. It now waits for both, passed 6 of 6 repeated, and still went red with its fix taken out.
  - Each new check went red with its fix taken out (three planted runs, grouped so that no reversion hid another in the same journey):
    - the dropped file's `from`;
    - Escape twice during a delete and during a replace;
    - the rename held during a replace;
    - the project link held. Its first form read the URL before the navigation began and stayed green when planted, so it now watches for the request
      for the editor's route, and went red;
    - the open read updating the tile;
    - the facts after a failed read;
    - a newer read winning;
    - a deleted image leaving the slot;
    - the heading after a search hid the tile.

    `asset-upload.test.ts`' new race went red on the Dev commit's `asset-upload.ts`. Its first form passed there, because the fake never paused that
    read, so the fake's folder read now waits on the hook down both of its paths.
- **The Review's own deployment (`16662e4e`, `dpl_7PwhXwjvpcH1tjYiRo3AXg9fcE1A`):** CI passed (`rls`, `check` with the whole keyboard gate, and `deploy`),
  and Vercel shows it READY on production (`GITHUB_TOKEN`, `VERCEL_TOKEN`).
- **`run-verify-assets.mjs` on it, runs 2 and 3** (the same keys, from the worktree moved to `16662e4e`):
  - **Run 2: 281 PASS, 1 FAIL.** The FAIL was a real finding. Straight after a delete, the copied link still answered 200, so "a delete ends it at once"
    (this Review's own wording in AD-32 and FR-K6) was false. The check now confirms the files are gone, then asks the link every 15 s until it ends.
  - **Run 3: 282 PASS, 0 FAIL**, users 29 → 29 in both runs, and the accounts' rows and files gone. Its Review lines:
    - **Each project's editor**, as production serves it, reads the image with the new hash and never the old one (both projects).
    - **The link copied before the replace** still opens the old file (200, the original's bytes). The old files stay until the nightly pass, as R-329 says
      ("within a day").
    - **A name that is not plain ASCII:** `café; boats 2.jpg` downloads with
      `Content-Disposition: attachment; filename="caf_; boats 2.webp"; filename*=UTF-8''caf%C3%A9%3B%20boats%202.webp`. It is encoded once, through the real
      Storage, which is `signFile`'s reason for building `download` itself.
    - **Copy URL after a delete:** the link opened 200; the delete answered 200 and left 0 files; straight after, the link answered 200 from Storage's CDN
      (`cf-cache-status: HIT`, `age: 7`); 31 s later it answered 400 (`BYPASS`). A delete therefore ends a link within a minute, not at once. AD-32, FR-K6
      and `assets/link`'s comment now say so.
    - **An SVG's 7-day link** (a note, recorded): 200, `content-type: image/svg+xml`, `content-disposition: attachment`,
      `content-security-policy: default-src 'none'; sandbox`, `x-content-type-options: nosniff`. Storage itself serves it as a download, under a policy
      that runs nothing. The blind reviewer's concern, that code inside an SVG could run from a shared link, is closed by that header. It also means a
      shared logo downloads rather than displays (AD-32 says so).
- **R-332's Schema** (Question 4, option 1, ruled in the session), pushed alone, before anything that relies on it (R-99):
  - `bash supabase/tests/run-rls-gate.sh` with `20261209120300_asset_replace_shrinks.sql`: exit 0, and block (10) prints `PASS (8.5, R-332)`. That block
    replaces with a smaller file and then one of the same weight at 201 against a cap of 100 (both `{"replaced": true, "used": 170}`), and refuses one byte
    bigger, moving nothing.
  - **The control:** with the migration withheld, and the committed SCHEMA.sql as the architecture so the schema comparison still matches, the gate exits 3
    at that block: `a smaller file over the cap answered {"used": 201, "replaced": false}`.
  - **The apply, on the owner's go in the session,** through `SUPABASE_DB_POOLER_URL` in one transaction (the key read inside the process). Before it,
    production's `replace_asset` lacked the new test. Afterwards:
    - its `prosrc` equals the file's body; it is not a definer; EXECUTE belongs to `postgres` and `service_role` alone;
    - still 7 of 7 rows hold `renditions ->> 'original' = path`;
    - an anonymous PostgREST call by name, with `SUPABASE_PUBLISHABLE_KEY`, gets 401 `42501`, so the schema cache knows the function.
- **R-332 on production, after the apply** (the owner's same go, which covered at most two runs of the walk): `asset-upload.test.ts`' stand-in for
  `replace_asset` takes the new rule, and its new test went red with the old one put back. `run-verify-assets.mjs` gained the step. It ran from the main
  tree against `16662e4e`, whose app code is HEAD's but for one comment, on the migrated database: **284 PASS, 0 FAIL**, users 29 → 29.
  - With a planted row putting the account over its space (105804808 of 104857600 bytes), S10d replaced `boats.jpg` with a smaller file. It said "boats.jpg
    is replaced…"; the row moved (119502 → 18134 stored bytes); the library is still over, by less.
  - One byte bigger, while over: 413 at the sign with `more` 1, and nothing sent.
  - Copy URL after a delete, a second time: 200 from Storage's CDN (`HIT`, `age: 6`) straight after; 400 at 16 s.
- **Not touched:** Resend, Dodo and T1. No real project can place an image before Story 9.1 (Question 3, R-331).

### Deploy — what ran (2026-12-10)

**Deployment: `dpl_3Lv6CLGdr6quJ5rtAs9VWpHvcbRF`** (`5d6c6d69`, the head of `main`), READY, target production, and what `app.inflozo.com` and `inflozo.com` both serve
(Vercel's alias lookup, `GET v2/deployments/<id>/aliases`).
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, none printed. `5d6c6d69` changes no file under `apps/`, `packages/` or `supabase/` since the Review's
  last commit `79ea68c9` (`dpl_6L5UXpt2XZgsnhZmCPxKKo5inAa6`): only the audit's planning files. Signed out, `POST https://app.inflozo.com/assets/link` and
  `/assets/rename` answer 401, `GET /assets/download` 303 to `/sign-in`; `https://app.inflozo.com/sign-in` and `https://inflozo.com/` 200.
- **CI** (`GITHUB_TOKEN`, read only): run 48450372060 on `5d6c6d69` green — `rls`, `check` with the whole keyboard gate, and `deploy`. The Render matrix on it green too.
- **Schema:** both of the story's migrations were applied to production at their Schema phases and read back there (`9d723792`, and R-332's `29cea79c`). The RLS gate
  ran again at Deploy, `bash supabase/tests/run-rls-gate.sh`: exit 0, 16 `PASS (8.5` lines, R-332's block among them, no FAIL; and green in CI's `rls` on `5d6c6d69`.
- **The walk was not run again:** it was 284 PASS, 0 FAIL on the Review's database and code, and this deployment serves the same code.

**The owner's test plant, on his in-session go ("Yes, set it up now (RECOMMENDED)"), at about 7:28 AM his time:**
- **How:** `node --env-file=tools/probe/.env tools/probe/plant-assets-85.mjs umngkmr+replace85@gmail.com` (Node 24; `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `SUPABASE_PUBLISHABLE_KEY`, none printed). Before the ask, the same with `--check`, read only: production held 29 users and not that address, and every file his
  steps pick was in `~/Downloads/inflozo-images/` (harbour.jpg 1.3 MB, garden.jpg 207 KB, lighthouse.jpg 860 KB, photo.jpg 4.2 MB).
- **Run 1: planted, 4 PASS and 1 FAIL, and the FAIL was the check's own.** `umngkmr+replace85@gmail.com` (`54b50fe9-6e43-44cc-86b2-82b0f328162b`):
  - `harbour.jpg` and `garden.jpg` uploaded through the app's own Upload; each row keeps a JPG source of the size on disk (1330779 and 211757 bytes);
  - **Orbit Weekly** and **Field Notes** seeded, each Home saved through the app's own `/projects/<id>/sync` naming `harbour.jpg` in "Hero — Latest Post";
    `asset_usages` read back with harbour in both projects and garden in none; the harbour's tile says "Used in 2 projects";
  - S10d on the harbour printed "Format WebP optimized from JPG · Size 653 KB was 1.3 MB · Dimensions 2400 × 1600 · Uploaded Dec 10, 2026 · USED IN 2 PROJECTS ·
    Field Notes · Orbit Weekly · Copy URL · Download · Replace file · Delete". The FAIL compared that with "Used in 2 projects" case by case, and the list's
    heading is CSS `uppercase`, which `innerText` applies. The plant now compares that line ignoring case (a comment beside it says why); the fixed
    predicate, run on run 1's printed text, is true, and the old one false. Not run a second time: the account exists, and the script refuses one that does.
  - **S10d's large preview** was still loading when the plant's picture was taken. A read-only check signed in as the account (a magic-link token from
    `generate_link`, no email sent) and opened the harbour: the preview's `<img>` loaded at 800 × 533 after about 2 s, from `/canvas?image=<harbour>&w=800&hash=…`.
- **Owed after the owner's test, on his go:** the account deleted through the Auth Admin API, its folder emptied first (a cascade removes no bytes, AD-32).

## Questions for the owner

### Question 1 — What should Copy URL copy?

Your images are private. Today only you, signed in, can see one, and every address Inflozo makes for an image stops working within minutes. So there is no lasting address to copy, and Copy URL needs your choice.

**Example:** you press Copy URL on `harbour.jpg` and paste it into a message to your designer. With option 1 they open it for the next 7 days. With option 2 they see a sign-in page.

1. **A link anyone can open for 7 days, after which it stops working. (RECOMMENDED)** The message after copying says so. Your images stay private unless you share one, and the link points at that exact file, so a replace makes it stop within a day.
2. **A link to the image inside Inflozo.** Only you, signed in, can open it, and it always shows the current file.
3. **A permanent public link.** Anyone with it can see the image for good, and it always shows the current file. Inflozo then serves your images to whoever holds the link, which we avoid for live sites: those carry their images inside the theme.
4. **Leave Copy URL out**, and keep Download.

**Ruled: option 1 (owner, 2026-12-09).** R-329: a link anyone can open for `SHARE_LINK_DAYS` (7) days, signed for the `original`.

### Question 2 — Two buttons named "Replace" do different things

In the editor, an image row's **Replace** picks a different image for that one spot. In an image's details on the Assets page, the design also says **Replace**, but that one swaps the file inside the image, so every project using it changes. You asked for one name per thing (R-170). This is the same word for two things.

**Example:** on the Assets page you press Replace on your logo, expecting to change it on one site, and it changes on all three.

1. **The details button says "Replace file"; the editor keeps "Replace". (RECOMMENDED)**
2. **Keep "Replace" in both places**, as the designs draw them.
3. **The editor's becomes "Change"**, and the details keep "Replace".

**Ruled: option 1 (owner, 2026-12-09).** R-330: S10d's button and its words say **Replace file**; the editor's image row keeps **Replace**.

### Question 3 — Where do you test that a replaced image shows up in every project?

No section you can add to a real project takes one of your own images until the header logo in Story 9.1. That is the same reason the delete test moved there (R-328). This story proves the replace by automatic tests. In your own test you will see the image keep its projects and change its file.

**Example:** in Story 9.1 you put your logo in the header of two projects. You replace the logo's file on the Assets page, and both editors show the new logo. After Ship it, so does the live site.

1. **Move that hand test to Story 9.1, word for word, next to the two already there (R-309, R-328). (RECOMMENDED)** The table below would go into its card and Epic 9's list.
2. **Keep it here**, and build a test-only section that takes an image, for planted projects only.
3. **Don't hand-test it.** The automatic tests are enough.

**Ruled: option 1 (owner, 2026-12-09).** R-331: the hand test below is in Story 9.1's card word for word, and on Epic 9's list.

### Question 4 — When a library is over its space, can an image's file be swapped for a smaller one?

A library can end up holding more than its plan allows, for example when a Pro account goes back to Free: Inflozo never deletes your images for you, so it
stays over. In that state, **Replace file** with a smaller file today sends the file and is then refused with a broken sentence ("needs -50 KB more").
The story's own two rules disagree here, so it is your call. One says a replace needs room only for what it adds, and a smaller file adds nothing. The
other says the library must be within its plan after the swap. A library that is exactly full is not affected: a smaller file goes through.

**Example:** after a downgrade your Free library holds 130 MB (the plan allows 100 MB). You replace your 2 MB logo with a 1 MB version. With option 1 the
logo changes and the library goes down to 129 MB. With option 2 nothing is sent, and the window says "Your library is over its space. Delete images to
replace one."

1. **A file no bigger than the one it replaces always goes through, even over the space. (RECOMMENDED)** It can only free space, never take it. It needs a
   small database change, pushed and applied first (R-99), and then the code. A bigger file is still refused while over.
2. **Over its space, nothing is replaced until images are deleted.** The refusal comes before anything is sent, with the sentence above. Code only.

**Ruled: option 1 (owner, 2026-12-09).** R-332: a file no bigger than the one it replaces always goes through, even over the space; a bigger one is
refused while over. `replace_asset`'s test changes (migration `20261209120300`, applied first, R-99); `sign` already lets such a file through.

## The hand test that moved to Story 9.1 (Question 3, R-331)

It runs on a header from Story 9.1 that shows its own logo, on the real site after that story's Deploy, on a laptop at full width:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<project A's id>`, then project B's | Editor | In two projects, click a header from Story 9.1 that shows its own logo, and choose the same uploaded image as its **Logo**. | `harbour.jpg` | Both canvases show the harbour. |
| 2 | `https://app.inflozo.com/assets` | Assets | In another tab, click the harbour. Press **Replace file** and pick another image. | `lighthouse.jpg` | The details list both projects. The picture becomes the lighthouse. |
| 3 | each editor's tab | Editor | Click back into each tab. | — | Both logos are the lighthouse. |
| 4 | project A | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, then **Run checks** and **Ship it**. Open the live site. | — | The live site's logo is the lighthouse. |

## Owner's manual test

**Before you start:** these steps use a test account Deploy made on your go (2026-12-10, about 7:28 AM your time): `umngkmr+replace85@gmail.com`. Its sign-in email comes to your own inbox. It holds `harbour.jpg` and `garden.jpg`, both uploaded through the app, and two projects, **Orbit Weekly** and **Field Notes**, whose pages use `harbour.jpg`. The files to pick are in `~/Downloads/inflozo-images/` on this computer. The story is live at `https://app.inflozo.com` (`dpl_3Lv6CLGdr6quJ5rtAs9VWpHvcbRF`). The words in steps 4 and 6 are your rulings (R-329, R-330).

1. **URL:** `https://app.inflozo.com/sign-in`. **Do:** sign out of your own account first (your name at the bottom of the side menu → **Sign out**). Then sign in and open the link that arrives. **Type:** `umngkmr+replace85@gmail.com`. Then go to
   `https://app.inflozo.com/assets`. **See:** two photos. Moving the mouse over the harbour (boats) shows "Used in 2 projects".
2. **URL:** `https://app.inflozo.com/assets`. **Do:** click the harbour. **See:** a window with the photo on the left. On the right:
   - "harbour.jpg" with a pencil;
   - Format "WebP" with a green "optimized from JPG";
   - a size in KB, with "1.3 MB" crossed out;
   - Dimensions, and Uploaded with today's date;
   - "USED IN 2 PROJECTS", listing **Orbit Weekly** and **Field Notes**;
   - the buttons **Copy URL**, **Download**, **Replace file** and **Delete**.
3. **URL:** `https://app.inflozo.com/assets`. **Screen:** the harbour's window, still open. **Do:** press **Download**. **See:** "Preparing…" for a moment, then `harbour.webp` in your Downloads folder. It opens as the boats.
4. **URL:** `https://app.inflozo.com/assets`. **Screen:** the same window. **Do:** press **Copy URL**. **See:** "Copied. Anyone with this URL can see the image for 7 days." **Do:** open a private window, paste the URL into the address bar and press Enter. **See:** the boats, with no sign-in.
5. **URL:** `https://app.inflozo.com/assets`. **Screen:** the same window. **Do:** click the name, select it all, type the new name, and press Enter. **Type:** `boats.jpg`. **See:** the window's title says `boats.jpg`. Press **×**: the tile says `boats.jpg` too.
6. **URL:** `https://app.inflozo.com/assets`. **Screen:** Assets. **Do:** click the boats again and press **Replace file**. **Pick:** `lighthouse.jpg`. **See:**
   - "Replacing…", then the picture is the lighthouse;
   - the size and dimensions change, and Uploaded adds "· replaced" with today's date;
   - the name is still `boats.jpg`, and the list still shows both projects;
   - the sentence "boats.jpg is replaced. Your projects show the new image now, and your live sites after their next ship."
   Close the window: the tile is the lighthouse and still says "Used in 2 projects", and the number under Assets in the side menu has moved a little.
7. **URL:** `https://app.inflozo.com/assets`. **Screen:** Assets. **Do:** click the garden photo and press **Replace file**. **Pick:** `lighthouse.jpg` again. **See:** "lighthouse.jpg is already in your library, as boats.jpg." The garden photo stays as it was.
8. **URL:** `https://app.inflozo.com/assets`. **Screen:** the boats' window. **Do:** click **Orbit Weekly** in its list. **See:** Orbit Weekly's editor opens.
9. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Upload** and pick `photo.jpg`. When "Optimized: 4.2 MB → …" appears at the bottom, press **View**. **See:** photo.jpg's window, with "optimized from JPG" and "4.2 MB" crossed out, as in the design.

## Owner's test findings

**Owner's test (owner, 2026-12-10): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com` (`dpl_3Lv6CLGdr6quJ5rtAs9VWpHvcbRF`). No findings.

**What production showed before the record** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY` through `--env-file`, and Vercel's request-logs endpoint with `VERCEL_TOKEN` and
`VERCEL_TEAM_ID`, all read only; times UTC, 2026-12-10; the plant at 01:58):
- **Step 1:** `umngkmr+replace85@gmail.com` signed in at 02:36:43 (`GET /auth/confirm` 303 at 02:36:42).
- **Steps 3 and 4:** `GET /assets/download` 200 at 02:37:35; `POST /assets/link` 200 at 02:37:47 and 02:38:02. The private window's open goes to Storage, not
  Vercel, so it is recorded on his word.
- **Step 5:** `POST /assets/rename` 200 at 02:38:28; the row is `boats.jpg`.
- **Step 6:** the row `boats.jpg` was replaced at 02:38:52, its source now 881145 bytes (`lighthouse.jpg`'s size), 324412 stored, in a new folder; the usage index
  still names it in both projects.
- **Step 7:** `garden.jpg`'s row unchanged (`replaced_at` empty, its own source of 211757 bytes).
- **Step 8:** Field Notes' editor opened at 02:39:55. The step named Orbit Weekly; either proves the link.
- **Step 9:** `photo.jpg` landed at 02:39:57 (source 4450616 bytes, 687566 stored). A `street.jpg` uploaded at 02:39:43 is an extra image the steps did not ask for.

**Clean-up, on his in-session go ("Delete it (RECOMMENDED)"):** the account's folder emptied first (20 files, 0 left, the replaced harbour's old files among
them), then the account deleted through the Auth Admin API; no `assets`, `asset_usages` or `projects` row left; users 30 → 29, his own account untouched.
