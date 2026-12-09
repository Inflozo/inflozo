---
title: 'Story 8.4 — Usage tracking and safe deletion'
type: 'feature'
created: '2026-12-09'
status: 'done'
owner_test: passed
review_loop_iteration: 0
baseline_commit: '5ad68f37cbd29a3dd0fe66fdc626b541e12d6f41'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-8-context.md']
---

## In plain English

Each image on the Assets page now says how many of your projects use it, for example "Used in 2 projects". You can delete an image from its **⋯** menu: first a window lists every project that uses it, and
once it is gone its space is given back straight away, so a full library takes uploads again. Where a deleted image was used, the spot shows as empty, and Inflozo will not publish that site until you choose another image or remove it.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** an image cannot be deleted, so a library only grows and a full one stays full (Story 8.3). Nothing says which projects use an image, so a delete could blank a section without warning.

**Approach:** a server-written index of which projects use each image, rewritten after every save of a project's pages, gives S10a's "Used in N projects" chip. The tile's ⋯ opens S10c's
delete, which also checks this browser's own unsaved pages first. The server removes the files and then the row, and answers with the new space. An open editor drops a deleted image the next time
its tab is looked at. Pre-flight and the export refuse a theme whose pages still use a deleted image.

## Boundaries & Constraints

**Always:**
- **The index is `asset_usages`:** one row per image and project. Only the server writes it, on the service role (AD-8), from the project's **stored** docs parsed through the doc schema (AD-27). It is
  rewritten after every write that changes a project's docs, and never by reading docs when a page is drawn (FR-K4).
- **It counts on the safe side:** any of the owner's image ids, anywhere in any section's content, hidden sections included (`imagesNamed`). Counting too many only warns too much; counting too few loses an image.
- **Delete never trusts the index alone.** Before the window offers **Delete image**, it adds every project whose copy in this browser names the image (`lib/local-store.ts`). If the check cannot run, Delete is not offered.
- **Files first, then the row (AD-32).** The row is read on the caller's own session, so only the caller's own image is touched. Only the files its row names, inside the caller's own folder, are removed, through `server/asset-io.ts`.
- **The answer carries the new total** (8.3). The browser never adds anything up.
- **Inflozo never edits a customer's page.** A page keeps naming a deleted image. The canvas draws that spot as unset, and Pre-flight and the export block on it until the customer chooses another image or removes it.
- **Every delete confirms and opens on Cancel** (UX-DR14). The words are plain and serious: no jokes on this surface (Appendix H).

**Ask First:**
- Any migration; any change to `asset_usages`' grants or policies; any new package.

**Never:**
- Details, rename, Replace, Copy URL and Download: these are Story 8.5's. Never undo a delete. Never delete several images at once.
- Telling an editor on another device at the moment of the delete: it finds out the next time its tab is looked at, or when it reloads.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| The chip | `harbour.jpg` named in Orbit Weekly and Field Notes | "Used in 2 projects" in its foot beside its size; one → "Used in 1 project"; none → no chip | the library unread: as today, no part-library |
| The index follows saves | a save that names an image; then one that drops it | its row there after the first; gone after the second | the rewrite fails: the save still succeeds, the failure is logged, the next save rewrites it |
| A doc names another account's id | | no row | N/A |
| Checking | the window opens | "Checking where this image is used…"; Delete image greyed with that as its reason | N/A |
| Delete, unused | ⋯ → Delete | "Delete street.jpg?", "This image isn't used in any project. This can't be undone.", no list | N/A |
| Delete, in use | | "This image is used in 2 projects. Those spots will show an empty placeholder until you replace it. This can't be undone.", then each project with its sections | N/A |
| Only this browser knows | its unsaved copy names it; the server says none | that project is listed | no IndexedDB: nothing local, since the editor then sends every change at once (FR-D10's fallback) |
| The check failed | usage route 5xx, offline | "We couldn't check where this image is used, so it can't be deleted just now. Try again in a moment." Delete image stays greyed | 401: "You're signed out. Sign in again to delete images." |
| Cancel, Escape, backdrop | | closed, nothing sent, focus back on ⋯ | N/A |
| Deleted | Delete image | "Deleting…", then: closed; the tile gone from the grid, the picker and the queue's `added`; "{name} is deleted." announced; focus on the next tile, else the one before, else the heading; the meter moves | N/A |
| Full, then room | 312 MB of 100 MB, deleted below it | Upload no longer greyed, the drop zone back, the card gone | N/A |
| Delete failed | 5xx or offline | the window stays: "We couldn't delete {name} just now. Try again in a moment." | files removed and the row not: the same sentence; a second press finishes |
| Already gone | deleted in another tab, or another account's id | 200 with the room; the tile goes | another account's row and files untouched |
| An open editor | the image on its page, deleted elsewhere | at the tab's next focus or return to view: the spot drawn unset; the slot row "No image", and the picker offers **Remove image** | the read fails: nothing changes |
| Pre-flight and the export | a visible section names a deleted image | blocked before any compile, red row: "An image your site uses was deleted from your library." **Fix in editor** opens that page; Ship it greyed | a hidden section's: no block |
| Resolved | Remove image, or another chosen | the next Run checks passes that row | N/A |

</frozen-after-approval>

## Code Map

`{A}` is `apps/web/app/(app)/app/(authed)`.

**Change:**
- `{A}/projects/[id]/sync/route.ts` — the editor's save. Once `answer.applied` with docs written (`:173` on), rewrite the index in Next's `after()`, as `{A}/projects/[id]/deploy/route.ts:127` runs its work:
  read the project's docs on the session, `imagesNamed`, then `asset-io.ts`. A failure is logged and never fails the save.
- `{A}/projects/[id]/routes/actions.ts` — `syncDocs` (`:203`), the doc deletes (`:142`, `:364`) and the put-back (`:372`); `{A}/projects/[id]/settings/actions.ts:127`. Each calls the same rewrite after it writes.
  `{A}/sites/actions.ts:856` always sends `p_docs: {}` and needs none. `duplicateProject` copies no docs.
- `apps/web/server/asset-io.ts` — gains two writes. (1) The index: the owner's own images among the ids are kept, those rows upserted, and only then the project's other rows deleted. In that order no row
  that should be there is ever missing, and a foreign key never refuses a gone id. (2) A delete's files. `server-wiring.test.ts:932-948` holds this file to exactly its calls: widen it, and write the reason.
- `apps/web/lib/canvas.ts:238-242` — `imagesIn` and `imagesNamed` move to `lib/assets.ts`, and `canvas.ts` re-exports them. The Assets page and the sync route both need them, and `canvas.ts` brings both
  emitters with it (`packages/section-runtime/src/picture.ts`'s note).
- `apps/web/server/asset-list.ts` — `COLUMNS` (`:17`) gains `asset_usages(project_id)`, an embed read on the session, which gives `used` (a count). `Tile` (`server/asset-upload.ts`) gains `used`.
- `{A}/assets/uploader.tsx` — `ImageTile` (`:258`): the ⋯ beside the name opens S3c's menu, holding **Delete** (8.5 adds the rest). The chip sits beside the size. The foot also shows on `group-focus-within`.
  `Library` (`:33`): the window, a `gone` set over `images` and `added`, and focus after a delete. Its comment (`assets/page.tsx:16`) still calls the chip and delete absent.
- `{A}/assets/usage/route.ts` (new) — `GET ?owner&id&also=` returns the index's projects plus `also` (owned only, at most `IDS_AT_ONCE`). Each comes back as `{ id, name, pack, sections }`: `sections` are the layer names of the
  instances whose content names the id, read from those projects' stored docs. It answers 401, 400 and 502 as `assets/list` does.
- `{A}/assets/delete/route.ts` (new) — `POST { owner, id }`. Reads the row on the session. Removes its objects (`renditions` values and `path`), each one inside `${user.id}/`, using the folder guard at
  `server/deploy/project-input.ts:146`, through `asset-io.ts`. Then deletes the row on the session: RLS lets the owner delete it, and `asset_usages` cascades. Then reads `assets_used()` and answers `{ room }`.
  With no row it answers 200 with the room and touches nothing.
- `apps/web/lib/local-store.ts` — beside `owedRecords` (`:257`): one read of every record this browser holds for the owner. It names each project, and its sections, whose docs name the id, then closes
  its connection so a sign-out's erase is never held. It fails soft to none.
- `apps/web/lib/upload-queue.ts` — `forget(id)` takes the image out of `added`. In `components/controls/image-picker.tsx`, `held` (`:45`) lets it go too, and `filled` (`:105`) becomes "the slot holds a value", so a deleted
  image's slot offers **Remove image**.
- `{A}/projects/[id]/(editor)/editor.tsx` — `knownImages` (`:1692`), `learnImages` (`:1696`), and the docs' one ask (`:4730`). On the window's `focus`, and on `visibilitychange` to visible, the known ids that
  the docs name are asked again (`listImages`). Any not answered are let go, and the page repaints if it names one.
- `apps/web/server/deploy/project-input.ts` — in `readPictures` (`:130`), an id `pictureIdsIn` found that has no row goes into `missing`, with the file that places it, and `ProjectRead` carries it. The header's
  "another account's id is no row, so its image is unset" changes with it.
- `apps/web/server/deploy/run.ts` — beside each `read.tooBig` (`:674` in `compileAndCheck`, `:1394` in `exportTheme`): blocked the same way, with the new finding.
- `apps/web/lib/deploy.ts` — beside `budgetFinding` (`:710`): `imageGoneFinding`, code `image-deleted`, an error, with `refs[0]` the first file. Its words are in `DEPLOY_WORDS`.
- `apps/web/lib/assets.ts` — the words go in `ASSET_WORDS` (Design Notes). `apps/web/components/kit/dialog.ts` — S10c's box, named once.

**Reuse:**
- `{A}/project-menu.tsx` — the ⋯ and its popover menu, the double-press guard, the "result seen" pattern, `openOnCancel`, `closeOnBackdrop` and `title`.
- `components/kit/submit.tsx` (`Submit`, `useSubmitting`) and the `danger` and `secondary` Button variants. `lib/menu.ts` (`openMenu`, `arrowKeys`, `item`); `Trash` from `kit/icons`.
- `placeholderFor` (`lib/style-pack.ts`) colours each project's square: the accent behind, the surface colour for the letter. `initialOf` (`lib/data-group.ts:104`) gives the letter.
- `tellRoom` (`lib/room.ts`); `listImages` (`lib/upload-queue.ts:198`); `useSaid` (`lib/renders.ts`).
- `tools/keyboard/assets.spec.mjs`'s `serve` (`:28`), `harness/assets` and `harness/editor`. Also `tools/probe/run-verify-assets.mjs`, and `tools/probe/plant-assets-83.mjs` for the plant's shape.

**Facts:**
- `asset_usages` exists (`SCHEMA.sql:455`, in `20260904120000_complete_schema.sql`). Its owner may only read it; the service role holds all four verbs; its keys to `assets` and `projects` cascade. **No migration, so no Schema phase.**
- **No library design declares an image prop yet:** only `packages/library/fixtures` do, until A1's logo in Story 9.1. So no real project's docs can name an image, and the index starts empty and correct with no backfill.
  Dev confirms this read-only on production, on the owner's go in that session.
- `pictureIdsIn` (`project-input.ts:92`) reads only the declared image props of **visible** sections, so the block follows what ships. The index reads every section's content.
- The canvas draws an id that `canvasAssets` lacks as unset (`packages/section-runtime/src/core.ts:1442`). The editor asks about an unknown id once (`imagesAsked`) and keeps every image it knows until it closes.
- The Assets page is never read again (8.1's Review): what a delete removes, the page removes itself.
- Hypotheses, each executed at Dev before anything relies on it: the embed `asset_usages(project_id)` under RLS on production's PostgREST; and Storage `remove` of a name that is not there succeeding.

## Tasks & Acceptance

**Execution — Dev (no Schema phase):**
- [x] `lib/assets.ts`, `lib/canvas.ts`, `assets.test.ts` — the move, the words, the chip's count.
- [x] `lib/local-store.ts` and its test — the local read: a record that names the id, one that does not, one that names it in a hidden section, and no IndexedDB at all.
- [x] `server/asset-io.ts`, `server/asset-usage.ts` (new: read the docs, name the ids, write) and the writers above. In `server-wiring.test.ts`, every file that writes `project_templates`, or sends
  `sync_project_doc` any docs, calls the rewrite (red with the sync route's call taken out), and `asset-io.ts`'s calls are widened.
- [x] `{A}/assets/usage/route.ts`, `{A}/assets/delete/route.ts`, `asset-usage.test.ts` (new) — the files before the row, the folder guard, gone or not yours, the room, 401 and 502. Add both routes to `app-routes.test.ts` if it lists routes.
- [x] `server/asset-list.ts`, `server/asset-upload.ts` — `used`.
- [x] `kit/dialog.ts`, `{A}/assets/uploader.tsx`, `components/assets/delete-image.tsx` (new) — the ⋯, the chip, the window in each of its states, the `gone` set, focus, the announcement and `forget`.
- [x] `lib/upload-queue.ts`, `controls/image-picker.tsx`, `editor.tsx` — `forget`, `held`, `filled`, and the look again.
- [x] `server/deploy/project-input.ts`, `server/deploy/run.ts`, `lib/deploy.ts`, `deploy-input.test.ts`, `deploy-run.test.ts` — with the fixture library. A visible section's deleted image blocks Pre-flight, Ship it's
  re-make and the export, before any download. A hidden section's does not, and an image that still exists does not.
- [x] `tools/keyboard/assets.spec.mjs` and the two harness pages — every matrix row a browser can show, each new journey seen red under a planted reversion. `tools/probe/run-verify-assets.mjs` — the walk
  (Verification). `tools/probe/plant-assets-84.mjs` (new, with its catalogue row) — the owner's plant.
- [x] Propagate, dated:
  - AD-8: who writes `asset_usages`, and when. AD-27: E8's scan is `imagesNamed`, after parsing. AD-32: a delete's order.
  - EXPERIENCE: the Assets rows (chip, ⋯ and S10c built) and the editor's deleted image.
  - The comments at `assets/page.tsx:16` and in `project-input.ts`'s header; the epic context.
  - Done at this story's Create (R-328): the moved hand test is in Story 9.1's card and on Epic 9's list, word for word (R-195).

**Acceptance Criteria:**
- **Matches the frame.** Given `S10 Assets.dc.html` at 1440:
  - **The tile (S10a):** when a tile is hovered or focused, its foot is S10a's. The name and ⋯ sit on the first line. The size in mono and the chip sit on the second: 10px, white on 18% white, a 30% white hairline, a pill, 1px by 7px inside.
  - **The window (S10c):** when Delete is pressed, the window is S10c's. 440px of content inside 26px of padding, content-box as `routeSheet` is (R-247), with a 16px corner and 18px between parts. Then:
    - the 38px danger-tint disc with the 17px trash, and "Delete {name}?" in the 20px display face;
    - the 13px sentence;
    - a hairline list of 10px by 13px rows: the 18px square, the 13px name, and the 11px sections at the right;
    - Cancel and the danger **Delete image**, both 38px high, at the right.
  - **Undrawn, so extrapolated (R-74):** the ⋯'s menu (S3c's), the window with no list, while it checks, when the check fails, and at 390.
- Given any delete window, when it opens, then focus is on Cancel, and Escape, Cancel and the backdrop each close it, with focus back on ⋯ (UX-DR14).
- Given Delete image pressed, then it says "Deleting…" and is `aria-disabled` and `aria-busy`, never `disabled`, until the answer (R-98). `busy.test.ts` passes.
- Given a keyboard, then the ⋯ is reached by Tab from its tile, the menu is walked with the arrows, and every outcome of a delete is announced.
- Given 390, 834 or 1440, with the window open in use and unused, then nothing scrolls sideways and axe finds nothing.

### Review Findings

Five layers: four read the code, and the fifth ran on the real services (Verification). No decision for the owner. One routine call, made here and said in
one line: this browser's own check still counts nothing when its storage cannot be opened or read (as the sign-out's `owedRecords` does, R-214), because a
browser whose storage fails puts its editor on the send-at-once fallback, so the server's index already knows.

- [x] [Review][Patch] Medium: pressing Cancel, or the backdrop, while "Deleting…" showed closed the window, so a delete that then failed was never said, and one
  that succeeded removed the tile after Cancel. Only Escape waited. All three wait now, and Cancel reads as unavailable until the answer. A journey presses all
  three during a held failing delete and sees the window stay and the failure said, red with the guard taken out [`delete-image.tsx`, `assets.spec.mjs`]
- [x] [Review][Patch] Medium: Pre-flight's red row named only the first page a deleted image sits on. An image on Home and Post said "on Home"; fixed there, the
  next run would block again on Post. The read now keeps every page that places it, and the sentence still counts images, not pages. A test with one image on
  two pages, red with the first-page-only read planted [`project-input.ts` `pictureIdsIn`/`readPictures`, `lib/deploy.ts` `imageGoneFinding`, `deploy-input.test.ts`]
- [x] [Review][Patch] Medium: a delete took any Storage error that said "not found", or 404, as done. Nobody had seen Storage answer that way (Dev executed
  `error: null, data: []` for names it does not hold), and it would also have taken "Bucket not found" for a delete. Only no error is done now; a test with
  "Bucket not found" as the control keeps the row, red with the old match planted [`asset-io.ts` `removeFiles`, `asset-usage.test.ts`]
- [x] [Review][Patch] Low: that the editor's save rewrites the index only after a save that wrote docs was held by "the call exists in the file". A flipped
  guard, or the call moved past the answer, stayed green. The wiring test pins the guard and its place, with a flipped guard as its control [`server-wiring.test.ts`]
- [x] [Review][Patch] Low: `forget` taking a deleted image out of the queue and its toast was never exercised: every journey deleted a planted image. A journey
  uploads one in the tab, deletes it and sees the toast go [`assets.spec.mjs`]
- [x] [Review][Patch] Low: a test asserted `FREE > 100` under "nothing else of the index is touched". It now plants a second image's row in the same project and
  sees it survive the delete [`asset-usage.test.ts`]
- [x] [Review][Patch] Low: deleting a template whose doc was then put back scheduled two rewrites of the index; one runs after the answer and reads the put-back,
  so the second is gone [`routes/actions.ts` `deleteTemplate`]
- [x] [Review][Patch] Low: `writeUsages`' comment said a foreign key never refuses a deleted image. One deleted in the milliseconds between its read and its
  upsert does, and that save's new rows wait for the next save. The comment says so, with the upgrade (retry once on `23503`) [`asset-io.ts`]
- [x] [Review][Defer] An open editor asks about its images again when focus comes back from the canvas to the panel, and twice on a return to the tab — DW-441,
  Story 9.1's card. No real project names an image before 9.1, so nothing is asked today.

Dismissed, each read in the code or on production: this browser's check failing soft (the call above); a delete's answer with no space when the plan could not be
read (8.3's own pattern, the row is gone and a plan is never guessed); a row delete that RLS silently refuses (`assets_owner` is `ALL` for its owner on production,
and the walk deletes through it); the index lagging after a failed rewrite or a doc that does not parse (the spec's "the next save rewrites it"); the wiring test
judging files, not write sites, and its `>= 3` floor (the spec says "every file"; the floor is the control that the scan sees writers); an image id held outside
the docs (Ghost's image settings and a site's brand are Ghost's own uploads, never a library id; `sync_project_doc` is the only SQL writer of docs); a row left
whose files are gone (the spec's Design Notes: a second press finishes); the editor's effect closing over its first render (everything it reads is a ref); the two
routes validating differently (harmless: Postgres compares a uuid in any case); no Origin check on `POST /assets/delete` (the session cookie is `SameSite=Lax`,
read in `@supabase/ssr`'s source, as for every JSON route of the app); the list's literal `aria-label` (the page's own grid is named the same way); S10c's buttons
drawn at the Kit's measures (the AC asks 38px high, and the Kit's Button is the house button); and test-only niceties in the walk and the journeys.

## Spec Change Log

## Design Notes

**Why the index counts every section and the block only the visible ones.** The warning protects the customer's image, so it errs towards warning: a hidden section's image comes back with
the section. The block protects what ships, and a hidden section ships nothing. The two readers differ on purpose, and each says so in its own comment.

**Why every doc writer rewrites the index, and after its answer.** Only the editor's save can add an image today. But a writer that drops a doc, and does not rewrite, leaves the chip counting a project that no
longer uses the image. So every writer calls the rewrite, and a wiring test makes a missed one red. It runs in `after()`, so a save is never slower and never fails because of it.
`ponytail:` two rewrites of one project can finish in the wrong order, and the later save's rewrite then corrects it. If that is ever seen, add a lock per project.

**Why the editor looks again on focus.** A message between tabs would reach only this browser. A look when the tab is next used covers another tab, another window and another device the same way, and
costs one small read of the ids its pages name.

**Order, and what is left if it stops part-way.** The files go first, then the row (AD-32), because Storage has no undo. If it stops between the two, the row names files that are gone: the sentence says
it did not delete, and a second press finishes. A file left with no row is cleared by 8.3's nightly pass.

**Routine calls:** every delete confirms, including an unused image's, because it cannot be undone. The ⋯ menu holds only Delete until 8.5 adds the rest. A project's square takes its Style Pack's
accent, as its card does. The window checks first and offers Delete only after the check, rather than warning afterwards.

**The words** (`ASSET_WORDS`, and `DEPLOY_WORDS` for the block):

| | |
|---|---|
| the ⋯'s name | Options for {name} |
| the menu | Delete |
| the chip | Used in 1 project · Used in {n} projects |
| the title | Delete {name}? |
| checking | Checking where this image is used… |
| in use | This image is used in {n} projects. Those spots will show an empty placeholder until you replace it. This can't be undone. |
| unused | This image isn't used in any project. This can't be undone. |
| unchecked | We couldn't check where this image is used, so it can't be deleted just now. Try again in a moment. |
| the buttons | Cancel · Delete image · Deleting… |
| done, announced | {name} is deleted. |
| failed | We couldn't delete {name} just now. Try again in a moment. |
| signed out | You're signed out. Sign in again to delete images. |
| the block | An image your site uses was deleted from your library. / {n} images your site uses were deleted from your library. |
| under it | Choose another image, or remove it, on {Home and About}. Then run the checks again. |

## Verification

**Dev gate:** none — Question 1 is ruled (R-328), and nothing in it changes Dev's work. No migration, so no Schema phase.

**Commands** (Node 24):
- `pnpm check` and `pnpm build` -- expected: exit 0
- `pnpm keyboard` -- expected: every journey passes, the new ones seen red under a planted reversion
- `bash supabase/tests/run-rls-gate.sh` -- expected: exit 0, unchanged
- `node tools/probe/run-verify-assets.mjs`, on the real Supabase: at Dev against a local production build, at Review against `app.inflozo.com` -- expected: every line PASS; its accounts, rows and files
  gone afterwards. **It makes throwaway accounts, so it needs the owner's go in that session.** New in it:
  - two projects whose docs name an image, saved through the app's own `/projects/<id>/sync`: `asset_usages` has both rows, and `/assets` says "Used in 2 projects". A save that drops it removes its row. A doc
    naming the other account's image writes no row; the control is its own image, which does;
  - the window lists both projects with their sections, with Cancel focused. **Delete image:** every file of the row gone from Storage (the service role's listing), the row gone, its `asset_usages`
    gone with it, and the meter down by its `stored_bytes`, matching `assets_used()`;
  - full, then a delete below the limit: Upload is pressable and an upload lands;
  - `POST /assets/delete` signed out: 401. The other account's id: 200, and its row and files untouched (the control: the same call on its own session deletes);
  - `readPictures` on production with the fixture library handed in, as 7.29's walk did: a deleted id is in `missing` with its file, while an existing id is not;
  - axe at 1440, 834 and 390 with the window open; the photographs beside S10a and S10c.
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Manual checks:** the photographs beside S10a's tile and S10c.

**Real infrastructure (R-82):** Supabase Auth, the database and Storage (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`; `SUPABASE_DB_POOLER_URL` for the read-only confirmation). Vercel
serves it. Resend, Dodo and T1 are not touched: the block is proven by `readPictures` on the real database and by the run's tests, because no real project can place an image before Story 9.1.

### Dev, 2026-12-09: what ran and what it returned

**The production read, on the owner's go in the session** (read-only, through `SUPABASE_DB_POOLER_URL`, read inside the process and printed nowhere, in a `read only` transaction):
- 7 `assets` rows, 57 `project_templates` rows, 0 `asset_usages` rows.
- 0 docs that name any image id: a `strpos` join of every doc's text against every `assets.id`. The control: the same join finds a known `instanceId` in 2 docs.
- So the index starts empty and correct, with no backfill.

**The two hypotheses, executed before the code relied on them:**
- **Storage `remove` of names that are not there** (service role, `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, two paths in a fresh random folder) answered `error: null, data: []`. It fails nothing and removes nothing. The walk's delete of a planted row whose file Storage never held then succeeded through the route (below).
- **The embed `asset_usages(project_id)` under RLS on production's PostgREST** is executed by the walk. `/assets`, read on the walk account's own session, says "Used in 2 projects" from the index's two rows.

**On this computer (Node 24):**
- `pnpm check`: exit 0, run again on the final tree. `apps/web` 1488 pass, 0 fail, including one test the main session added: `imageGoneFinding` through `checkRows` gives the red row "An image your site uses was deleted from your library.", with Fix in editor on the canvas that places the image and Ship it greyed.
- `pnpm build`: exit 0, with `/app/assets/usage` and `/app/assets/delete` among the routes.
- `bash supabase/tests/run-rls-gate.sh`: exit 0, unchanged.
- `pnpm keyboard`, the whole gate, run by the main session: **487 passed, 0 failed** (34.5 min), the eight new Assets journeys among them. Before this run, the implementation run had 479 to 8. The 8 were one cluster in `journey.spec.mjs` that touches no image, and all 30 of those journeys passed when run on their own. Red under planted reversions, as the implementation run reported for all eight. One was re-proven here: with `filled` put back to "an image is drawn", the open-editor journey fails at Remove image (exit 1). With it restored, the whole gate is the run above.

**The walk, on the owner's go in the session.** `run-verify-assets.mjs` ran against a local production build (`next start`, port 3100) on the hosted Supabase project: Auth, the database and Storage, through `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`.
- **Run 2: 239 PASS, 0 FAIL.** Users 29 before and after; every row and file of its accounts gone.
- **Run 1: 238 to 1, and the failure was the walk's own.** Its "both rows" check compared the index's rows, which it sorts, with an unsorted list. The rows were right, as the evidence printed. The check now sorts both sides.

What the new steps returned (run 2):
- **The index follows saves.** Two projects saved through the app's own `/projects/<id>/sync`, each naming one image: `asset_usages` has both rows, written in `after()`. A save that drops it leaves only the other project's row. A doc naming the other account's image writes no row, and that account has no rows, while the walk account's own image beside it did.
- **The chip.** `/assets` says "Used in 2 projects" on it, read with the library through the embed.
- **S10c.** "This image is used in 2 projects. …", listing "Assets walk" and "Assets walk two", each with "Hero — Latest Post", and Cancel focused. Axe found nothing at 1440, 834 and 390, and nothing hangs off the side, both in use and unused.
- **The delete.**
  - Delete image: every file of its row gone from Storage (the service role's listing: 0 left), the row gone, and its `asset_usages` with it.
  - The meter went down by its `stored_bytes` (1442610 → 1151486), matching `assets_used()` and the tiles.
  - An unused image says "This image isn't used in any project. This can't be undone." with no list. Escape closed it with nothing deleted and focus on its ⋯.
- **Full, then room.** A planted row at three times Free's limit greys Upload. Its delete (the hypothesis above) gave the room back: Upload was pressable again, and an upload landed.
- **By hand.**
  - `POST /assets/delete` signed out: 401.
  - The other account's id on the walk account's session: 200 with the walk account's own space, and the other account's row and files untouched.
  - The control: the same call on that account's own session deleted it, files first.
- **`readPictures` on production with the fixture library handed in:** the deleted id is `missing` with `home.hbs`, and the existing one is read as ever.
- **The photographs, beside S10a and S10c.**
  - `S10a-tile-hovered.png`: the name and ⋯ on one line; the mono size and the pill "Used in 2 projects" on the next, at its right, as the frame's `margin-left:auto`.
  - `S10c-in-use.png`: the frame's disc, title, sentence, hairline list with the pack-coloured squares, and Cancel beside the danger Delete image.

**Resend, Dodo, Vercel and T1 were not touched at Dev:**
- Vercel serves the Review's walk on `app.inflozo.com`.
- No real project can place an image before Story 9.1, so the block is proven by `readPictures` on the real database and by `deploy-run.test.ts`.
- Held for the Review: the walk against `app.inflozo.com`. Held for Deploy, on the owner's go: `plant-assets-84.mjs`, which has not run. It writes a production account and deletes nothing, so it was not run here.

**The matrix, row by row:**

| Row | Covered by |
|---|---|
| The chip | the chip journey; `asset-list.test.ts`; `assets.test.ts` (one, in the singular); the walk |
| The index follows saves | `asset-usage.test.ts`; the walk. A failed rewrite never fails the save: `rewriteUsages` never throws (`asset-usage.test.ts`), and it runs in `after()` |
| Another account's id | `asset-usage.test.ts`; the walk |
| Checking | the unused journey (held answer) |
| Delete, unused | the unused journey; the walk |
| Delete, in use | the in-use journey, with S10c's measures at 1440; the walk |
| Only this browser knows | the in-use journey (IndexedDB planted, one project the server does not list, and a section added to one it does) |
| No IndexedDB | `local-store.test.ts` |
| The check failed | the check journey: 502, no connection and 401 |
| Cancel, Escape, backdrop | the unused journey; the walk (Escape) |
| Deleted | the deleted journey: busy and `aria-disabled`, never `disabled`; the second press; focus next, before, then the heading; said; the meter. Also the walk |
| Full, then room | its journey; the walk |
| Delete failed | the failed-delete journey (502, no connection, 401); `asset-usage.test.ts` (files removed and the row not, then a second press) |
| Already gone | `asset-usage.test.ts`; the walk |
| An open editor | the editor journey, including a failed read changing nothing |
| Pre-flight and the export | `deploy-run.test.ts` (Pre-flight, Ship it's re-make, the export); `deploy-input.test.ts` (hidden not read); `deploy.test.ts` (the row's Fix in editor, Ship it greyed); the walk's `readPictures` |
| Resolved | `deploy-input.test.ts`: an image that exists is not missing, and a removed one is no id |

**Notes from Dev, none of which changes the spec's intent:**
- `rewriteUsages(db, projectId)` takes no user id. The owner is read from the project row on the caller's own session, so another account's project is no row.
- In `routes/actions.ts`' `syncDocs`, the rewrite is scheduled before the RPC loop, because `routes.test.ts` pins that branch's source. It runs in `after()`, so it reads what the write left.
- The sentence for one project reads "This image is used in 1 project." (singular).
- `Tile.used` is optional: an upload's answer carries none.

### Review — what ran (2026-12-09)

- **CI on the Dev head (`c11945cb`), read with `GITHUB_TOKEN`:** run 48271775155, `rls` green, `check` still running its keyboard gate when the Review was pushed;
  the Render matrix green. Vercel's production list (`VERCEL_TOKEN`) had no deployment of it yet, so the walk waits for the Review's own deployment (below).
- **Supabase, production, read-only through `SUPABASE_DB_POOLER_URL` (R-99), on the owner's go in the session, in a `read only` transaction:** `asset_usages` has
  `asset_id`, `project_id`, `user_id` and `updated_at`, its primary key is `(asset_id, project_id)` (the upsert's `onConflict`), and its three foreign keys cascade
  (to `assets`, `projects` and `auth.users`); `authenticated` holds `SELECT` alone and `service_role` all four; RLS is on, with `asset_usages_owner_read` (select,
  own rows) and `assets_owner` (all, own rows) — the delete's route. `add_asset`, `assets_used` and `sync_project_doc` are there. 0 index rows, 7 images. The
  control: a column the code never names reads absent by the same query. No migration, and nothing the code writes is missing.
- **On this computer (Node 24):** `pnpm check` exit 0 (`apps/web` and every package; the patched tests among them). `tools/keyboard/assets.spec.mjs` whole:
  42 passed, the two new journeys among them. Each new check red under its planted reversion: the failed-delete journey with the Cancel and backdrop guard taken
  out; the toast journey with `forget`'s `set` taken out; `asset-usage.test.ts` with the old "not found" match put back; `deploy-input.test.ts` with the
  first-page-only read put back (2 red); the wiring pin by its own flipped-guard control. `doc-audit.py --check` twice, PASS.
- **The Review's own deployment** (`1872d169`, `dpl_Bt9hQTukEpKLUWFGGgthc7mgWqeB`): CI run 48275631232 green (`rls`, `check` with the whole keyboard gate, `deploy`),
  READY on production (Vercel's own record, `VERCEL_TOKEN`). The Dev head's run 48271775155 had gone green too (`dpl_6VebFEkaMuZ16SMb7gVjner3rG5E`).
- **The new routes on `app.inflozo.com`, signed out, by `curl`:** `GET /assets/usage` 401, `POST /assets/delete` 401, `GET /assets/delete` 405; the control, a path
  that is no route, 307 to sign-in.
- **`run-verify-assets.mjs` on `app.inflozo.com` and the hosted Supabase** (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, read inside the
  launcher's process), from a detached worktree at `1872d169`, on the owner's go in the session for at most three runs:
  - **Run 1: 101 PASS, 1 FAIL, before any 8.4 step.** 8.1's dropped image's toast did not come in 90 s. **Run 2: 152 PASS, 1 FAIL**, past run 1's line, stopped
    by an `/assets` load that took over 30 s in 8.2's big-library step, again before 8.4's. Two lines, each once: holds of the kind DW-204 records, not a defect.
    Both cleaned up after themselves: users 29 → 29.
  - **Run 3, the cut: 32 PASS, 0 FAIL.** To spend the last run on this story, it ran the walk's setup, two images uploaded through the app, the project 8.2's step
    seeds, 8.3's helpers, and then the whole 8.4 block unchanged (a scratch copy in the worktree, never committed). What it returned:
    - two projects saved through the app's own `/projects/<id>/sync`, each naming the image: `asset_usages` has both rows; a doc naming the other account's image
      writes none (the control: its own image beside it did); a save that drops it removes its row;
    - `/assets` says "Used in 2 projects" on it, through the embed under RLS;
    - S10c lists "Assets walk" and "Assets walk two", each with "Hero — Latest Post", Cancel focused; axe nothing and nothing off the side at 1440, 834 and 390,
      in use and unused;
    - Delete image: 0 files of the row left in Storage (the service role's listing), the row and its `asset_usages` gone, the meter down by its `stored_bytes`
      (161076 → 80578), matching `assets_used()`;
    - the unused image's sentence with no list; Escape closes it, nothing deleted, focus on its ⋯;
    - full (a planted row at three times Free), then that row deleted: **its file was never stored, and Storage answered no error, so the delete finished** —
      the one answer `removeFiles` now takes as done, executed on production; Upload pressable again, and an upload landed;
    - `POST /assets/delete` signed out 401; the other account's id 200 with A's own space, and B's row and files untouched; the control, B's own session, deleted it;
    - `readPictures` on production with the fixture library: the deleted id is `missing` with `home.hbs`, the existing one read as ever;
    - users 29 → 29, every row and file of its accounts gone.
  - The walk's own steps after 8.2's big library (8.2's picker and editor, 8.3's meter, the closing signed-out and S10a checks) were not reached by this Review's
    runs; they are Stories 8.1 to 8.3's, Dev's run 2 passed them on this story's Dev code, and the Review's patches touch none of their paths.
- **The photographs** (run 3): `S10c-in-use.png` is the frame's window — the danger disc and trash, "Delete two.jpg?", the sentence, the hairline list with the
  pack-coloured squares and their sections at the right, Cancel beside the danger Delete image; `S10a-tile-hovered.png` the chip in the tile's foot.

### Deploy — what ran (2026-12-09)

**Deployment: `dpl_8NHRxrMiMmgdaKuHxFHUAEzfdgFo`** (`df61773f`, the Review's last commit), READY, target production, and what `app.inflozo.com` and `inflozo.com` both serve (Vercel's alias
lookup, `GET v2/deployments/<id>/aliases`).
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, none printed. `df61773f` changes no app code since `1872d169` (`dpl_Bt9hQTukEpKLUWFGGgthc7mgWqeB`, the Review's walk): only
  this spec and the board. Signed out, `https://app.inflozo.com/assets/usage` answers 401; `https://app.inflozo.com/sign-in` and `https://inflozo.com/` 200.
- **CI** (`GITHUB_TOKEN`, read only): run 48284275512 on `df61773f` green — `rls`, `check` with the whole keyboard gate, and `deploy`. The Render matrix on it green too.
- **Schema:** none. No migration, so no Schema phase and no apply; the RLS gate ran unchanged at Dev and in CI's `rls`.
- **The walk was not run again:** its 8.4 block was 32 PASS, 0 FAIL on the Review's deployment, and this one serves the same code.

**The owner's test plant, on his in-session go ("Yes, plant it now (RECOMMENDED)"), at about 5:07 PM his time:**
- **How:** `node --env-file=tools/probe/.env tools/probe/plant-assets-84.mjs umngkmr+used84@gmail.com` (Node 24; `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, none
  printed). Before the ask, the same with `--check`, read only: production held 29 users and not that address.
- **Run 1: planted, 0 FAIL.** `umngkmr+used84@gmail.com` (`e5797786-9a3f-4a21-a48b-eb31bff85a44`):
  - `harbour.jpg`, `street.jpg` and `portrait.jpg` uploaded through the app's own Upload;
  - **Orbit Weekly** and **Field Notes** seeded, their Home saved through the app's own `/projects/<id>/sync`: Orbit Weekly names `harbour.jpg` in "Hero — Latest Post"; Field Notes names
    `harbour.jpg` in "Hero — Latest Post" and `street.jpg` in "Post Grid — Three Up";
  - the control: `asset_usages` read back with the three rows the app's save wrote (harbour in both projects, street in Field Notes);
  - the harbour's counted size raised: the meter reads "312 MB of 100 MB", Upload greyed, and on the page the chips "Used in 2 projects" (harbour), "Used in 1 project" (street) and none on the portrait.
- **`garden.jpg`** (207 KB) is already in `~/Downloads/inflozo-images/` from Story 8.3, for step 6.
- **Owed after the owner's test, on his go:** the account deleted through the Auth Admin API, its folder emptied first (a cascade removes no bytes, AD-32).

## Questions for the owner

### Question 1 — Where do you test what a deleted image leaves behind inside a project?

When you delete an image a project uses, three things happen in that project. The spot shows an empty placeholder, the editor lets you choose another image or remove it there, and Deploy refuses to ship
until you do. Today, though, no section you can add to a real project takes one of your own images. The first one is the header logo, in Story 9.1. So none of these three can be seen on the live site
yet. This story proves them with automatic tests, on test sections that do take an image.

**Example:** in Story 9.1 you choose your uploaded logo for a header. You delete that image on the Assets page and go back to the editor: the logo spot is empty. You press **Run checks**, and Pre-flight
stops on "An image your site uses was deleted from your library." You choose another logo, run the checks again, and it ships.

1. **Move that hand test to Story 9.1, word for word, next to the logo tests already moved there (R-309). (RECOMMENDED)** This story's own test covers the "Used in" label, the warning window and the delete
   itself, on test projects we plant for you.
2. **Keep it here, and build a test-only section that takes an image, for planted projects only.** You test it all now, but it is extra work on a section no customer ever sees.
3. **Don't hand-test it at all.** The automatic tests are enough.

**Ruled: option 1 (owner, 2026-12-09).** R-328: the hand test below is in Story 9.1's card word for word, and on Epic 9's list.

## The hand test that moved to Story 9.1 (Question 1, R-328)

It runs on a header from Story 9.1 that shows its own logo, on the real site after that story's Deploy, on a laptop at full width:

| # | URL | Screen | What to do | Dummy data | What you should see |
|---|-----|--------|------------|------------|---------------------|
| 1 | `https://app.inflozo.com/projects/<your project's id>` | Editor | Click a header from Story 9.1 that shows its own logo, and choose an image you uploaded as its **Logo**. | any image you uploaded | The canvas shows your image. |
| 2 | `https://app.inflozo.com/assets` | Assets | In a second tab, move the mouse over that image. Press its **⋯**, then **Delete**, then **Delete image**. | — | The window lists this project before you delete. The image then leaves the page. |
| 3 | the editor's tab | Editor | Click back into the first tab. | — | The logo spot is empty. In the right-hand panel, **Logo** says "No image". |
| 4 | the same page | Deploy | Press **Deploy**, choose `ghost6.inflozo.com`, and press **Run checks**. | — | Pre-flight stops on a red row: "An image your site uses was deleted from your library." **Fix in editor** sits on the row, and **Ship it** is greyed. |
| 5 | the same page | Editor | Press **Fix in editor**. At **Logo** press **Choose** and pick another image, then press **Run checks** again. | another image you uploaded | The red row is gone. |

## Owner's manual test

**Before you start:** these steps use a test account Deploy made on your go (2026-12-09, about 5:07 PM your time): `umngkmr+used84@gmail.com`. Its sign-in email comes to your own inbox. It holds three photos, `harbour.jpg`, `street.jpg` and
`portrait.jpg`, and two projects, **Orbit Weekly** and **Field Notes**. Their pages use `harbour.jpg` (both projects) and `street.jpg` (Field Notes only). The harbour's counted size is raised, so the library is over its
limit. `garden.jpg` is in `~/Downloads/inflozo-images/` on this computer. The story is live on `app.inflozo.com` (`dpl_8NHRxrMiMmgdaKuHxFHUAEzfdgFo`).

1. **URL:** `https://app.inflozo.com/sign-in`. **Do:** sign out of your own account first (your name at the bottom of the side menu → **Sign out**). Then sign in and open the link that arrives. **Type:**
   `umngkmr+used84@gmail.com`. Then go to `https://app.inflozo.com/assets`. **See:** under Assets in the side menu, a number above 100 MB "of 100 MB"; **Upload** greyed out; three photos.
2. **URL:** `https://app.inflozo.com/assets`. **Do:** move the mouse over each photo. **See:** at the bottom of the harbour (boats), "Used in 2 projects"; on the street, "Used in 1 project"; on the portrait,
   no such label.
3. **URL:** `https://app.inflozo.com/assets`. **Do:** on the harbour, press **⋯**, then **Delete**. **See:** a window titled "Delete harbour.jpg?". It says the image is used in 2 projects, lists **Orbit Weekly** and **Field
   Notes** with the names of their sections, and has a ring around **Cancel**. **Do:** press Escape. **See:** the window closes and the harbour is still there.
4. **URL:** `https://app.inflozo.com/assets`. **Do:** on the portrait, press **⋯**, then **Delete**. **See:** "This image isn't used in any project. This can't be undone." **Do:** press **Delete image**. **See:**
   "Deleting…", then the portrait is gone, and the number under Assets goes down a little.
5. **URL:** `https://app.inflozo.com/assets`. **Do:** delete the harbour the same way, with **Delete image** this time. **See:** the harbour is gone. The number under Assets drops to a few MB "of 100 MB" and the bar is
   no longer gold. **Upload** can be pressed again.
6. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Upload** and pick `garden.jpg`. **See:** it uploads, because there is room again. The street still says "Used in 1 project".

## Owner's test findings

**Owner's test (owner, 2026-12-09): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com` (`dpl_8NHRxrMiMmgdaKuHxFHUAEzfdgFo`). No findings.

**What production showed before the record, on his in-session go ("Yes, read it (RECOMMENDED)")** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY` through `--env-file`, read only; times UTC, 2026-12-09; the plant at 11:36):
- **Step 1:** `umngkmr+used84@gmail.com` signed in at 11:39:33.
- **Steps 4 and 5:** neither the portrait's row nor the planted harbour's row (raised to 312 MB) is left, and the usage index holds one row: `street.jpg` in Field Notes. The library now counts about 2 MB.
- **Step 6:** `garden.jpg` landed at 11:42:39, so Upload worked again. A `harbour.jpg` uploaded at 11:43:10 is a new image (its own id, its real 1.2 MB) that no project uses; the walk did not ask for it.
- Steps 2 and 3 (the chips, the window and its Escape) leave no row, so they are recorded on the owner's word.

**Clean-up, on his in-session go ("Delete it (RECOMMENDED)"):** the account's folder emptied first (12 files, 0 left), then the account deleted through the Auth Admin API; no `assets`,
`asset_usages` or `projects` row left; users 30 → 29, his own account untouched.
