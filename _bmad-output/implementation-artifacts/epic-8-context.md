# Epic 8 Context: Asset Library

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A user uploads their own images once, into one account-wide library, and uses them in every project. They always see how much room is left, they know where an image is used before they delete it, and they can replace the file behind an image everywhere at once. Deploy-time bundling and drawing an owner's image on the canvas already shipped (Story 7.29), so this epic writes what that code reads. It is finished when quota enforcement and usage tracking are proven end to end, including one replace that reaches several projects.

## Stories

- Story 8.1: Upload, optimise and sanitise
- Story 8.2: The library grid
- Story 8.3: The quota meter
- Story 8.4: Usage tracking and safe deletion
- Story 8.5: Replace, copy URL, download

## Requirements & Constraints

- **Optimise in the browser, before any byte leaves it.** Rasters become WebP (quality about 82, long edge at most 2400 px) through native `canvas.toBlob`. An encoder exists only as a runtime fallback for a browser that cannot encode WebP; it is never shipped unconditionally. **Safari cannot, at any version** (MEASUREMENTS §98), so that fallback is a working path. No browser may silently upload an unoptimised file.
- **Two meanings of "original".** The customer's own file is never kept, and the upload surface says so: "Images are optimized (WebP, max 2400 px); originals aren't stored". The `original` *rendition* is the optimised full-size file.
- **Accepted:** JPG, PNG, SVG, WebP; 10 MB per input file on both plans. The customer's filename is kept as the display name.
- **SVG:** DOMPurify with `USE_PROFILES: { svg: true, svgFilters: true }` and `FORBID_TAGS: ['foreignObject','use','style','script','set','animate','handler']`. It must be clean before its row exists: the compile copies the bytes unread into the theme, which is served from the customer's Ghost address, the same one as Ghost Admin (DW-345).
- **Suggestion images** (Epic 13) use this same pipeline and are sanitised again on the server before approval, because one approved file reaches every visitor. That server pass is Story 13.3's (moved at 8.1's Create). Build the pipeline so it can be reused.
- **No Video type, and nothing is fetched from a video provider**, by server or browser. An embed's title, description and poster are fields the customer fills in. No theme gets an `assets/media` directory.
- **Quota:** Free 100 MB, Pro 5 GB; past-due counts as Pro during grace. An upload that would pass it is refused with an upgrade prompt. Over quota, the library is read-only for uploads, existing files stay, and Inflozo never deletes for the user. Deploy artifacts and theme snapshots do not count.
- **Deleting a used image** warns and lists the projects, leaves a placeholder on the canvas, and blocks the compile until resolved. Never wrong in the direction that loses an image.
  - From 8.3's Create (2026-12-09): the meter's number is always one the server gave (the page's, then the upload's last answer), so 8.4 and 8.5 answer with the new total too; a plan that could not be read is never treated as Free at an upload.
  - From 8.4's Create (2026-12-09): the index counts on the safe side — any of the owner's ids anywhere in any section's content, hidden ones included (`imagesNamed`) — while the compile blocks only on a visible section's declared image prop (`pictureIdsIn`); the delete window offers Delete only after it has read both the index and this browser's own copies (`lib/local-store.ts`), and never when it could not.
- Upload rate limits are a security requirement: Story 8.1 holds an account to 300 images an hour.

## Technical Decisions

- **The row contract the compile and deploy already enforce (DW-345).** A row that breaks it fails the customer's deploy as Inflozo's own fault.
  - `renditions`: `400`, `800`, `1600` (px wide) and `original`, made in the same browser pass. Each value is an object name in the `assets` bucket starting with the owner's id, with no bucket prefix. Leave out any width the image does not exceed; an SVG holds `original` alone. `original` is always required.
  - `hash`: lowercase hex, at least 16 characters, of the stored original's bytes. Bundled file names come from it, so one hash must mean one set of bytes in every bundled file; otherwise a project placing both rows is refused.
  - `mime`: `image/webp`, `image/svg+xml`, `image/png`, `image/jpeg` or `image/gif`. `w`: the original's width.
  - `bytes`: the `original` object's size, trusted by the deploy's size guard before any download (R-311). `stored_bytes`: the sum of every object, and the only number the quota meter counts.
  - Take both sizes from the objects actually stored. A stored object is never overwritten in place, although the Storage policy would let its owner do it.
- **The compile never decodes an image.** Three size systems stay separate: Ghost's `image_sizes`, this rendition set, and the 2400 px upload cap.
- **Bytes go browser to bucket, never through a function** (bodies are capped at 4.5 MB). A small server route then checks the uploaded objects and writes the row. Tenants may read and delete their rows and rename `display_name`; they cannot insert, or change any other column.
- **What 8.1's Review left the later stories:** the Assets page never re-reads itself (`router.refresh`), because Next makes a failed re-read a whole navigation and that drops the upload queue, so a story that removes or replaces an image must also take it out of the queue's `added` (`lib/upload-queue.ts` since 8.2). The upload's calls name their `owner`. The page runs in CI over `/app/harness/assets` (`tools/keyboard/assets.spec.mjs`).
- **The app has no browser Supabase client, and its session cookie is `httpOnly`**, so the direct write needs a short-lived credential minted by the server. Execute that on the real project before relying on it.
- **No bucket is public.** Every browser read is a short-lived signed URL. The canvas's own-image route answers one by redirect, which the browser keeps for a few minutes under the asset's id, so a replaced file can look stale there.
  - From 8.3's Create (2026-12-09): the bucket loses its one policy (DW-437), so every read, write and delete in it is the server's, through `server/asset-io.ts`; a nightly pass removes any file a day old that no row's `renditions` names.
- **Delete objects before rows.** A database cascade never removes bytes, and Storage has no undo. Account purge already drains this bucket.
- **Content-security policy:** the app's `img-src` admits `'self'`, `data:` and `https:`, not `blob:`.
- **`assets` is unique on owner + hash + `renditions_version`**, so uploading the same file again, or replacing with one already held, needs defined behaviour. Bump the version when the encoder, quality or cap changes.
- **`asset_usages` is server-written, one row per asset and project**, recomputed when a project doc is saved, never by scanning docs at render. Docs are saved through `sync_project_doc` and, for some template operations, written to the table directly. Anything inside that function is a migration.
- **The index lags by up to one sync interval**, so deletion re-checks the client's live document first.
- **Plan caps have one home**, the app's plan table, which already carries storage and per-upload limits; plan state comes from its one resolver.

## UX & Interaction Patterns

- Frames: `S10 Assets` (a library, b drag-over, c delete in use, d details), `D8 Editor Below 1440` D8d, and the `Editor Sidebar Kit` image control. Desktop and tablet shapes; no phone frame exists.
- The drop zone is also a file input with a visible secondary **Choose files** button, under "Drop images — we'll optimize them ✨" and above "JPG, PNG, SVG or WebP · up to 10 MB each".
- Empty library: the drop zone with the accepted types. Uploading: per-file progress with a real byte count. Done: the "Optimized: 4.2 MB → 380 KB" toast.
- Grid: search; filter All · Photos · Logos (R-327: Logos is every SVG and any image with the word "logo" in its name); sort Newest / Name / Size; a "Used in N projects" chip.
- The meter sits under Assets in the app's side nav, always visible. The dashboard's own meter is Epic 13's.
- Delete-in-use is serious in tone, says it can't be undone, and opens with focus on Cancel.
- Details: Copy URL, Download, Replace, Delete. Replace runs the whole upload path again.

## Cross-Story Dependencies

- **8.1 comes first**: its rows feed every other story. 8.5 reuses its pipeline, and 8.4's index backs the details view in 8.5.
- **Editor picker (8.2):** today it offers only the bundled sample pictures. The editor loads an owner's images once, on open, and only those its docs already name, so one chosen or uploaded mid-session must also be added to the canvas's map or it stays blank until reload (DW-345).
  - From 8.2's Create (2026-12-08): the server reads the STORED docs, so an image only this device's unsaved copy names is missed at a reload too; the map sits in the paint's key, so it must hold only what the docs name; a sample picture never ships, so the picker stops offering them; and the picker's hand test is `/controls`.
  - 8.2 gives the library one reader (`server/asset-list.ts`, every row, a thousand at a time) and moves 8.1's upload queue to `lib/upload-queue.ts`, so later stories read and upload through those. Its search, filter and sort run in the browser and re-read nothing. The editor holds the images its docs name for as long as it is open (`knownImages`, `editor.tsx`) and asks for an unknown one once, so 8.4 and 8.5 must tell an open editor of an image that is gone or renamed.
- **Deleted images (8.4):** the compile treats an unknown asset id as simply unset, so "compile blocks until resolved" is new behaviour there. A replaced image already makes a checked theme stale.
  - From 8.4's Create (2026-12-09): no migration — `asset_usages` exists, rewritten on the service role after every doc write (the editor's save in `after()`, the routes and settings writers too); the files then the row go through `server/asset-io.ts`; an open editor asks again on focus about the images its pages name; Pre-flight, Ship it's re-make and the export block before any download (`image-deleted`). The hand test of the placeholder and the block moved to Story 9.1, word for word (R-328).
  - From 8.4's Dev (2026-12-09): the rewrite is `rewriteUsages(db, projectId)` (`server/asset-usage.ts`) — it reads the owner from the project row on the caller's session, so another account's project is no row and nothing of its index is touched; a stored doc that does not parse leaves the index as it was. `imagesIn`/`imagesNamed`, `sectionsNaming`, `isImageId` and the folder guard `inFolder` live in `lib/assets.ts`. `Tile.used` is optional (an upload's answer carries none). `upload-queue.ts`' `forget(id)` drops an image from `added` and from the picker's last read (`isForgotten`); `usageOf` and `deleteImage` are the window's two calls. 8.5's details view reads the same `assets/usage` route.
  - From 8.4's Review (2026-12-09): `removeFiles` counts a delete done only on no error — Storage answers `error: null` for a name it does not hold (executed), and any error, "Bucket not found" included, is a failure; `pictureIdsIn` carries every template file that places an id, so `missing` names every page; the delete window holds Escape, Cancel and the backdrop while it deletes. DW-441 (the editor's look on ordinary clicks) is Story 9.1's.
- **Replace, details, rename, Copy URL and Download (8.5).**
  - From 8.5's Create (2026-12-09): Replace is the upload's own path into a fresh `{userId}/{newId}/` folder, then one locked swap of the row's files (`replace_asset`, under `add_asset`'s lock, counting the old row out and the new in). The image keeps its id and name, so `asset_usages` and every page are untouched, and the old files are left to the nightly pass.
  - Every canvas address carries `&hash=<16>` (`canvasAssets`, the tile, the picker), so a replaced file is a new address. An open editor's look learns a changed hash or name, as it learns a delete.
  - The migration adds `source_mime`, `source_bytes` (S10d's "optimized from JPG" and the struck size), `replaced_at`, and `check (renditions ->> 'original' = path)`, which closes DW-439.
  - Ruled by the owner, 2026-12-09:
    - **R-329:** Copy URL copies a link anyone can open for 7 days, the one signed URL that is not short-lived (AD-32's note).
    - **R-330:** S10d's button says **Replace file**, and the editor's image row keeps **Replace**.
    - **R-331:** the hand test of a replace reaching two projects' canvases and the live site is Story 9.1's, word for word.
  - From 8.5's Dev (2026-12-09): S10d is `components/assets/image-details.tsx`, opened from the tile's picture (a button, `#asset-<id>`, the ⋯ beside it and never inside it), the ⋯'s **Details** and the toast's View; it reads the image again on open (`listImages(owner, [id])`) and its usage with 8.4's check, and closes on any 404 as a delete does ("harbour.jpg was deleted."). The page draws what it renames or replaces over its one read through the queue's `revised` (`revise`, `revisedOver`), which the picker's last read and its row read too. `Tile` carries `hash`; `LibraryImage` carries S10d's facts (`h`, `created_at`, `replaced_at`, `source_mime`, `source_bytes`). Every image address is `pictureAt`/`hashParam`'s. A replace is `replaceImage` (`lib/upload-queue.ts`) over the upload route's `replaces`; a folder another row names is refused at `done` (409, nothing emptied). Rename, Download and Copy URL are `assets/rename`, `assets/download` and `assets/link`. An open editor's look hands its rows to `learnImages`, which keeps only an image whose hash, name, width or size moved. A window's `close` arrives a task after it closes, so S10d and the delete window over it are keyed by their opening, and a late close never takes a new one.
  - From 8.5's Review (2026-12-09):
    - A page may refuse only one Escape per real press (the close watcher), so a window doing work reopens itself on a forced close: S10d during a
      replace, 8.4's delete window during a delete.
    - A read that starts after this tab's last rename or replace is newer than it, so it wins in `revised` (`listImages`), and `forget` clears `revised`.
    - `done`'s folder guard answers a folder that the call's own image already uses, rather than refusing it.
    - Copy URL as run on production: a delete ends a link within a minute (the files go at once; Storage's CDN served its copy for 31 s), and an SVG's
      link downloads under `default-src 'none'; sandbox`.
    - **R-332** (the owner, Question 4, option 1): a library over its space still swaps an image's file for one no bigger. `replace_asset` fits when the new
      files weigh no more than the old, or the total stays within the plan (migration `20261209120300`, applied first, R-99).
- **No library design takes a customer's image until Story 9.1** (A1's logo), so placement, usage and replace need a planted document here. Story 9.1 carries the owner's hand tests of bundling and the too-big message (R-309).
- **Later epics:** image focus (DW-107) is Story 9.8's; downgrade sheets and billing are Epic 12's.
