---
title: 'Story 8.2 — The library grid'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '89f99c1088014c2492773d5ce7840e6554b37e84'
owner_test: passed
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-8-context.md']
---

## In plain English

On the **Assets** page you can now find an image: search by its name, show only photos or only logos, and sort by newest, name or size. In the editor, where a section
holds a picture, **Replace** now opens your own images instead of our sample ones, and you can upload a new one right there. Whatever you choose appears on the page at once.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the library is every image in one long grid with no way to find one, and the editor's Image Picker offers only Inflozo's sample pictures, which never reach a
customer's site.

**Approach:** S10a's search, filter and sort over the images the Assets page already holds. The editor's Image Picker becomes the same library: choose one, or upload one.

## Boundaries & Constraints

**Always:**
- **Search, filter and sort run in the browser and re-read nothing.** 8.1's Review: a re-read that fails is a whole navigation, and loses the customer's uploads. The search is
  still the bar's field, on Enter, in `?q=`, as on Projects and Sites.
- **The whole library, always.** A read answers a thousand rows at most, so it goes on until there are no more. A read that fails part-way is a failed read, never part of a library.
- **The filter is All · Photos · Logos, sorted by itself** (R-327, owner, 2026-12-08). Logos is every SVG, and any image with the word "logo" in its name, in any case: `old-logo.png`,
  `Logo2.webp` and `Logos.png`, never `catalogo.jpg`. Photos is the rest, so an image is in exactly one. No database change.
- **The picker offers the customer's own images alone.** A sample picture shows on the canvas and never ships, so it is no longer offered. One a section already shows stays.
- **What a document names, the canvas draws** (DW-345): chosen, uploaded, undone, or brought back by a reload before it was saved, with no reload to see it.
- **One queue, one set of words.** The picker uploads through 8.1's queue, unchanged, and every sentence is `ASSET_WORDS`' ("image", never "picture", R-170).
- **There is no Video type** and nothing contacts a video provider (R-9, R-35).

**Ask First:**
- Any change to the database, a Storage policy, the content-security policy, or a new package.

**Never:**
- The meter (8.3); the used-in chip and delete (8.4); details, rename and replace, the card's ⋯ (8.5). Image focus (9.8).
- Remembering the filter or the sort after a reload. Filter or sort inside the picker: it is a chooser, as P0-2 says of icons.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Search | "HERO", Enter | The images whose name holds it, in any case; `?q=HERO`; no request; how many is announced | None: No images match “HERO”. **Clear search** |
| Filter | Photos or Logos pressed | That kind alone; "All · 48" stays the whole library's count | None: "No logos yet.", or with a search "No logos match “x”." |
| Sort | Newest, Name, Size | Newest first; A to Z, with `img2` before `img10`; largest first by the size its tile shows | N/A |
| All three | together | They combine | N/A |
| `?q=` opened, reloaded, gone Back to | `/assets?q=hero` | Searched, the field filled; at 390 the field is open | N/A |
| Upload while searching | the new image does not match | No tile. The toast's **View** clears the search and the filter, then goes to it | keyboard's place: to the tile if drawn, else the page's heading |
| Search with no connection | failed lines on the page | It works; the page and its lines stay | N/A |
| A big library | 1,200 images | All counted, searched and drawn | any part unread → 8.1's "couldn't load" |
| Nothing uploaded | | D8d alone: no filter, no sort | N/A |
| Open the picker | Replace, or Choose | Search focused, newest first; tiles in outline until they land | "couldn't load" in the picker; signed out: its own sentence |
| Choose | an image pressed | The picker closes, the canvas draws it, the row says its name and size. One undo takes it back | N/A |
| Remove image | a filled slot | The slot is empty on canvas and theme; the row says "No image" and **Choose** | N/A |
| Uploaded in another tab | after the editor opened | In the list the next time the picker opens | N/A |
| Upload in the picker | one file, dropped or pressed | Its line and byte count; landed, it is chosen if that picker is still open, else it is in the library | its line says why, Try again, as on Assets |
| Several at once | three files dropped | All uploaded and listed, none chosen | each on its own line |
| A missed drop | a file let go elsewhere in the editor | Nothing: the browser never opens it | N/A |
| Chosen, then reloaded unsaved | only this device holds it | Drawn | N/A |
| Reading along | another tab edits | Replace and Choose greyed (R-192) | an upload that lands is chosen by nothing |
| A sample picture | a design's default | Drawn as now; the row says "Sample image" | N/A |
| An image gone, or not yours | an unknown id | Unset, as now; "No image" | asked for once, not again |

</frozen-after-approval>

## Code Map

`{A}` is `apps/web/app/(app)/app/(authed)`, `{E}` is `{A}/projects/[id]/(editor)`.

**Change:**
- `apps/web/components/shell/shell.tsx:158` — `BARS`: `/assets` gains `what: 'assets'`, which draws S10a's field, ⌘K and the phone's button. `SearchField` (:176) and the phone's
  close (:426) navigate; for Assets they use `history.pushState`, which Next copies into `useSearchParams` with no fetch (read in 16.4.6's `app-router.js`), and `next/form`
  stands aside for a prevented submit (`form.js`). **Dev executes it first.**
- `{A}/assets/uploader.tsx` — `Library` (:225) holds the tiles in hand. The queue above it (:21-220) is module state, so it can leave for a file of its own.
- `apps/web/components/controls/image-picker.tsx` — the picker. It draws its grid while closed, once for each image field of the panel; draw it only while open.
- `components/kit/image-control.tsx` — the asset row always says Replace; `DropZone` is static. `/kit` draws both.
- `{E}/editor.tsx:3737` — `canvasAssets(pool, images)` at each paint. **The whole map is in the paint's key (:3821), so one new entry repaints the page: it holds only the images the
  docs name.** `:5903` is the panel's list.
- `{E}/read.ts:566-572` — reads the images the STORED docs name, so one this device alone holds is missed (the hydrate, `editor.tsx:4659`). `uuidsIn` (:322) finds them.
- `{A}/controls/review.tsx:114-115` — the review page's own two maps. Its canvas is `/controls/frame`, so an own image's address there is `../canvas?image=…`.
- `tools/probe/run-verify-controls.cjs:366` — step 14 chooses a sample picture, which the picker no longer offers; its account has no image of its own.

**Reuse:**
- `controls/icon-picker.tsx` — P0-2's popover: search, grid, `gridKeys`, the no-match line, Remove at the foot. `kit/select.tsx` — `openPopover`, `Menu`. `kit/input.tsx` `SearchInput`.
- `lib/projects.ts` — `CLEAR_SEARCH`, and `filterProjects`' rule for `?q=`.
- `{A}/canvas/route.ts:56` — `?image=<id>&w=400` draws an own image anywhere; `lib/canvas.ts:224` `OwnImage`, `ownImages`.
- `{A}/assets/upload/route.ts` — the shape of a JSON route: 401 and never a redirect, `no-store`, codes logged.
- `harness/editor` — its fixture section has a Picture, so the keyboard gate runs the picker in the real editor; `tools/keyboard/assets.spec.mjs` `serve` stands in for Supabase.

**Facts:**
- **No section of a real project takes an image until Story 9.1.** The picker's hand test is `/controls`; the same test in a real project is already on 9.1's card (R-309).
- `deploy/project-input.ts:89` — only an uploaded image's id is read at deploy: a sample picture ships unset.
- The canvas already refuses a dropped file (`editor.tsx:4279`); the editor's own page does not.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/lib/assets.ts`, `assets.test.ts` — `findImages(images, { q, type, sort })`, R-327's rule and the new words. Each matrix row tested at its edge.
- [x] `apps/web/server/asset-list.ts`, `{A}/assets/list/route.ts`, `apps/web/asset-list.test.ts` (new) — the caller's whole library, a thousand rows at a time on their own session. One
  reader, for the page, the route and `/controls`.
- [x] `shell.tsx`, `{A}/assets/page.tsx`, `uploader.tsx`, `loading.tsx` — the search, the filter, the sort, their empty lines and the count announced; the skeleton grows their row.
- [x] `apps/web/lib/upload-queue.ts`, `components/assets/upload-line.tsx` (new) — the queue and its line, moved out of `uploader.tsx` as they are, for both surfaces.
- [x] `image-picker.tsx`, `kit/image-control.tsx`, `sidebar.tsx` — the picker: search, the images, the upload, Remove image; read when it opens.
- [x] `{E}/read.ts`, `{E}/editor.tsx` — each image's name, size and type for the row. An id the docs name and the editor does not know is asked for once; the map and the repaint follow. A
  missed drop does nothing.
- [x] `{A}/controls/page.tsx`, `review.tsx` — the same picker over the signed-in customer's own images.
- [x] `packages/theme-compiler/src/compile.test.ts` — no file of a compiled theme is under `assets/media/`.
- [x] `tools/keyboard/assets.spec.mjs` — in CI: search, filter, sort and View; and in the editor harness the picker: choose, upload, remove, another tab's image, the unsaved reload, no request
  while closed.
- [x] `tools/probe/run-verify-assets.mjs`, `run-verify-controls.cjs` — the walks, under Verification.
- [x] Propagate, dated: R-327's `lib/assets.ts` target in the ledger; EXPERIENCE's Assets rows and state row; the comments at `shell.tsx:42`, `:156` and `assets/page.tsx:15`.

**Acceptance Criteria:**
- **Matches the frames.** Given `S10 Assets.dc.html` at 1440, when `/assets` has images, then it is **S10a**: the 320×36 "Search assets…" with ⌘K in the bar; the pills, "All · 48" filled
  ink and the rest outlined; the 32px sort at the right. Given `Editor Sidebar Kit.dc.html`, when a section's image is read in the panel, then it is the **image control**: "hero-shot.jpg", "380 KB · WebP",
  Replace, and the dashed "Drop an image — we'll optimize it ✨" inside the picker.
  Undrawn, so extrapolated (R-74): the picker, from **P0-2**'s; the pills at 390, which wrap.
- Given a keyboard alone, when the customer uses any of it, then ⌘K, the pills, the sort menu and the picker all answer: the picker opens on its search, the arrows walk its images, and Escape
  returns to Replace.
- Given 390, 834 or 1440, when `/assets` is drawn in any state, then nothing scrolls sideways and axe finds nothing.
- Given an editor whose docs name no image and whose picker is never opened, when it is used, then it reads no library.

### Review Findings

Five layers: four read the code, and the fifth ran on the real services (Verification). No decision for the owner, and Dev's five calls all stand.

- [x] [Review][Patch] Medium: an image the editor had asked for, landing while the customer typed on the canvas, ended their typing: the caret went, and the next letters were taken as shortcuts. It
  is drawn when the typing ends [`editor.tsx` `learnImages`]
- [x] [Review][Patch] Medium: in the picker, a second file refused on the spot (a PDF by mistake) took the first one's place, so the photo landed and was not chosen, with nothing said
  [`image-picker.tsx`, `upload-queue.ts`]
- [x] [Review][Patch] Medium: a file let go on the Editor cards page was still the browser's to open; that page is a document of its own [`editor.tsx` `wireCards`]
- [x] [Review][Patch] Medium: on a phone, closing the search on Projects or Sites waited for the server, so the button looked dead [`shell.tsx`]
- [x] [Review][Patch] Medium: nothing in CI opened a saved project that names an image, the ordinary case: with the server's images thrown away every check stayed green. Also unseen: whose library is
  asked for, the picker's own pictures, an ask that fails, what was read last shown meanwhile, and Sites' search. All are in the gate now [`assets.spec.mjs`, the two harness pages]
- [x] [Review][Patch] Low: an image the editor could not read stayed blank, its row "No image", even when pressed in the picker; opening the picker now draws and names it [`image-picker.tsx`]
- [x] [Review][Patch] Low: the picker: a file you have already made the canvas forget that image's smaller sizes; a library it could not read was searched all the same; an older answer replaced
  a newer one; and an upload's note waited for the next visit to Assets [`image-picker.tsx`, `uploader.tsx`]
- [x] [Review][Patch] Low: `NASALogo.png` was a photo [`lib/assets.ts`]
- [x] [Review][Patch] Low: the unit test's database answered in order and in full whatever was asked of it; the stand-in kept a file it had refused; the walk's Logos line could pass on nothing, and it never
  pressed the filter or the sort with no connection [`asset-list.test.ts`, `assets.spec.mjs`, `run-verify-assets.mjs`]
- [x] [Review][Patch] Low: three things this story leaves others were in no card: an open editor must be told of an image deleted (8.4), renamed or replaced (8.5), and `/pilots` has no image field (9.1)
  [`epics.md`]

## Design Notes

**Why one story.** It finds an image of yours, wherever you need one. The editor's half is the card's own line and DW-345's fourth point.

**What moved (R-195):** the embed card's title, description and poster as the customer's own required fields → Story 10.46's card; no section has them before A15.

**Choosing after an upload is the risky line.** The upload lands seconds later, and the panel's `onValue` was built from the section as it stood. Choose through the latest one, and only while that
picker is open, or it undoes what was edited meanwhile.

**Routine calls:** sort by the size on the tile, not the four stored sizes; the picker keeps the Kit's word Replace, though 8.5's Replace swaps the file itself (noted on its card); the list is read again at each
opening, with what is known shown meanwhile.

**The words** (`ASSET_WORDS`, beside 8.1's):

| | |
|---|---|
| the picker | Images · Search assets · Remove image |
| nothing in it | No images yet. The ones you upload collect here. |
| signed out | You're signed out. Sign in again to see your images. |
| the row | No image · Choose / Sample image · Replace |
| announced | 3 images / 1 image |

## Verification

**Dev gate:** nothing waits on the owner but the in-session go for the walks' accounts. Question 1 is ruled (option 1, R-327). No Schema phase.

**Commands** (Node 24):
- `pnpm check` and `pnpm build` -- expected: exit 0
- `pnpm keyboard` -- expected: every journey passes, the new ones seen red under a planted reversion
- `node tools/probe/run-verify-assets.mjs`, on the real Supabase: at Dev against a local production build, at Review against `app.inflozo.com` -- expected: every line PASS, its accounts, rows and files gone
  after. **It makes throwaway accounts, so it needs the owner's go in that session.** New in it:
  - the search, filter and sort on images it uploaded, and again with the connection taken away, the failed line still there; no request leaves as they change;
  - 1,200 rows planted on the second account, with no files: "All · 1200", and the last one found by name. The control: one plain read of them answers fewer;
  - `GET /assets/list`: its own account's images alone, and 401 signed out;
  - `/controls`: the picker lists those images; one chosen, and one uploaded there, is the section's picture;
  - the editor of a project whose planted doc names an uploaded image opens (its read of the new columns);
  - S10a photographed; axe at 1440, 834 and 390.
- `run-verify-controls.cjs`, on the same go, whose step 14 now reads an empty picker: "No images yet…" and the drop zone, with no sample offered -- expected: PASS
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Manual checks:**
- The photographs beside S10a and the Kit's image control.

**Dev's results (2026-12-09):**
- **"Dev executes it first": it holds.** On a production build, a `pushState` and a Back fetch nothing of the page, with the connection or without; only the side menu's own links are read ahead, as on any change of
  address.
- **The walks, on the owner's go in the session: green.** A local production build (`pnpm build`, `next start`, port 3100) against the hosted Supabase project.
  - `run-verify-assets.mjs`: 0 FAIL, 176 PASS. The first run was 173 to 2, both the walk's own: it counted the side menu's read-ahead as the search's. Supabase's plain read of the 1,200 rows answered 1,000; the page said
    "All · 1200" and found the last by name. `GET /assets/list` answered 16 images to one account and 1,200 to the other, and 401 signed out or as somebody else. On `/controls`, an image chosen and one uploaded became the
    section's picture. The editor of a project naming an image opened. Users 29 before and after, every row and file gone.
  - `run-verify-controls.cjs`: 0 FAIL, 116 PASS, step 14 among them; users 29 before and after. It takes `APP_ORIGIN` and `APP_PREFIX` now, as the other does.
- **`pnpm keyboard`:** 462 passed, 0 failed, then one test more, passed alone: the editor taken over by another tab part-way through an upload, which is chosen by nothing. 25 planted reversions, each seen red. Nobody has yet
  seen that last test red: two guards hold it, and either alone is enough.
- **The matrix:** every row ran. The big library's 1,200 is the walk's, its part-read `asset-list.test.ts`'s; the sizes, the sort's edges and R-327's are `assets.test.ts`'s; Remove image in the theme is `compile.test.ts`'s.
- **The frames:** the walk's photographs were read beside S10a and the Kit's image control. They match, less R-327's pills and what Never leaves to 8.3, 8.4 and 8.5. axe found nothing at 1440, 834 and 390, nor in the picker.
- **Locally:** `pnpm check` and `pnpm build` exit 0; `tools/check-traces.mjs` PASS; the doc gate PASS twice.

**For the Review:** both walks on `app.inflozo.com`, which Dev has not touched. And five calls the spec does not make:
- a capital starts a word, so `AcmeLogo.png` is a logo;
- a lone file that is already in the library, or lost a part, is chosen, but the picker stays open so its line can be read;
- an image uploaded in the picker is drawn from its original, not its smaller sizes, until the editor is next opened;
- Projects' and Sites' search field, which is the same one, keeps the keyboard's place after Enter, and on a phone opens when Back returns to a search;
- an image the editor could not ask for (no connection) is asked for again at each edit until it is answered.

**The Review's results (2026-12-09):**
- **The walks on `app.inflozo.com`, on the owner's go in the session**, over the Dev deployment (`c849b83f`, `dpl_3tr8VhJss5KNs4MZ1p9oCjybaMxG`, READY, CI's jobs green):
  - `run-verify-controls.cjs`: 0 FAIL, 116 PASS.
  - `run-verify-assets.mjs`: 1 FAIL, 177 PASS. The one was an image chosen on `/controls` not open within the walk's 16 seconds. Vercel's own rows have its only request arriving as that wait ended, answered
    in 0.8 s, and the next image opened: held between this computer and Vercel (DW-204's kind), as on 8.1's. Users 29 before and after.
- **And on the Review's own version** (`c5c1e9ee`, `dpl_8bBjMJPVHFPpHZTFEKv8XWN5FLc4`, READY on `app.inflozo.com` and `inflozo.com`, CI's jobs green, the new browser checks among them):
  **`run-verify-assets.mjs` 0 FAIL, 179 PASS; `run-verify-controls.cjs` 0 FAIL, 116 PASS.** Users 29 before and after each. The second needed two runs: the first never opened its sign-in page, held like
  the one above. The photographs were read again beside S10a and the Kit's image control, and match.
- **Read apart, signed out:** `GET /assets/list` is 401, `no-store` and no redirect, whatever it is asked; POST, PUT and DELETE are 405; both harness pages 404. The control, a path that is not there, redirects.
- **The schema (R-99): nothing owed.** No migration, no package, no policy changed.
- **Each fix was seen red under a planted reversion** but one: the sizes the canvas forgot, which no section of the harness draws. Dev's last test was seen red too: three guards hold it, not two.
- **Locally:** `pnpm check` and `pnpm build` exit 0; `pnpm keyboard` 468 passed, 0 failed; the doc gate PASS twice.

**A known limit, left:** after the page is reloaded on a search, going Back past that reload reads the page again, so with no connection it is lost, and its failed lines with it.

**Deploy (2026-12-09):**

**Deployment: `dpl_8bBjMJPVHFPpHZTFEKv8XWN5FLc4`** (`inflozo-dkh43w1hq-umangkagathara.vercel.app`), READY, target production, built from `c5c1e9ee` (the Review's commit), and what `app.inflozo.com` and
`inflozo.com` both serve.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, none printed. Signed out, `https://app.inflozo.com/assets` and `/controls` answer 307 to `/sign-in`, and `/assets/list` 401; `/sign-in` and
  `https://inflozo.com/` answer 200.
- **CI on `c5c1e9ee`, green** (`GITHUB_TOKEN`, read only): run 48212844633 (`check`, `rls`, `deploy`) and the Render matrix 48212844621. The Review's last commit, `9f3347d0`, changes no app code; its own CI was
  still running.
- **Schema:** none. The story has no migration.
- **The walks were not run again:** both are green on this same deployment (the Review's results, 179 and 116 PASS).
- **The owner's two new test files** are in `~/Downloads/inflozo-images/`: `harbour.jpg` (boats tied up) and `lighthouse.jpg`, stock photos from picsum.photos, 1.3 MB and 861 KB.

**Real infrastructure (R-82):** Supabase's Auth, database and Storage (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`). Vercel serves it from the Dev push. Resend, Dodo and T1 are not touched.

## Questions for the owner

### Question 1 — What should the filter buttons on the Assets page be?

Your plan says **Image / SVG / Logo**. Your design draws **Photos / Logos / Illustrations**. The two disagree, and Inflozo cannot look at an image and tell what it shows. All it knows is the file's
name and its type: a photo file (JPG, PNG or WebP), or an SVG, which is the drawing kind most logos come as.

**Example:** you have `beach.jpg`, `logo.svg` and `old-logo.png`.

1. **All · Photos · Logos, sorted by themselves. (RECOMMENDED)** Logos shows every SVG and any image with the word "logo" in its name: here `logo.svg` and `old-logo.png`. Photos shows the rest. Nobody has to do
   anything. The one catch: a drawing saved as an SVG is listed under Logos too.
2. **All · Photos · SVGs, by file type alone.** Never wrong, but `old-logo.png` is listed under Photos, and "SVG" means nothing to many people.
3. **All · Photos · Logos, and the customer says which is a logo.** Always right, but each customer has to mark their own, and it needs a change to the database first.

**Ruled: option 1 (owner, 2026-12-08).** R-327.

## Owner's manual test

**Before you start:** sign in with your own account, where the four images of your last test still are. Two new files are in the same folder on this computer, `~/Downloads/inflozo-images/`:
`harbour.jpg` (boats) and `lighthouse.jpg`. If you have uploaded other images since, the numbers below are higher.

1. **URL:** `https://app.inflozo.com/assets`. **Screen:** Assets. **See:** a search box at the top, "Search assets…"; under it "All · 4", "Photos" and "Logos"; at the right, "Newest".
2. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Logos**, then **Photos**, then **All**. **See:** the logo alone, then the three photos, then all four.
3. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Newest** and choose **Name**. **See:** logo, photo, portrait, street. **Do:** press it again and choose **Size**. **See:** move the mouse over each
   image: the sizes go down from left to right.
4. **URL:** `https://app.inflozo.com/assets`. **Do:** type `port` in the search box and press Enter. **See:** the portrait alone. **Do:** change it to `zebra` and press Enter. **See:** "No images match “zebra”." Press
   **Clear search**: all four are back.
5. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Logos**, then **Upload**, and pick `harbour.jpg`. **See:** the "Optimized" note at the bottom, and still only the logo, because the harbour is not
   one. Press **View** in the note: every image is back, and the harbour has a ring around it.
6. **URL:** `https://app.inflozo.com/controls`. **Screen:** Controls review, our test page (nothing on it is saved; no section in a real project holds a photo until Story 9.1, where you will do this again). **Do:**
   in the panel on the right, press **Content** to open it, then at **Picture** press **Replace**. **See:** your own images, newest first, with a search box. **Do:** press the harbour. **See:** it becomes the section's picture at once, and the
   row says `harbour.jpg` and its size.
7. **URL:** `https://app.inflozo.com/controls`. **Do:** press **Replace** again and drag `lighthouse.jpg` from the folder onto the box. **See:** its line counts up, then the lighthouse becomes the section's
   picture. **URL:** `https://app.inflozo.com/assets`. **See:** it is the first image there too.

## Owner's test findings

**Owner's test (owner, 2026-12-09): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com`. No findings.

**What Vercel's request rows showed before the record** (`VERCEL_TOKEN`, `VERCEL_TEAM_ID`, read only; times UTC, 2026-12-09; desktop Chrome), all on `dpl_8bBjMJPVHFPpHZTFEKv8XWN5FLc4`:
- **Step 1:** on `/assets` at 03:15:22, then the four images' own tiles.
- **Steps 2 to 4:** nothing sent, which is how the filter, the sort and the search are built, so they are recorded on the owner's word.
- **Step 5:** one upload at 03:16:31, two `POST /assets/upload`, both 200. The harbour's tile is first asked for at 03:16:41.
- **Step 6:** `/controls` at 03:17:00; the picker reads the library at 03:17:32; the harbour is drawn in the section at 03:17:42.
- **Step 7:** the picker reads it again at 03:17:56; the lighthouse's upload at 03:18:00, both `POST`s 200, drawn in the section at 03:18:04; `/assets` at 03:18:16.
- The words on screen are recorded on the owner's word.

His six images stay in his library, and deleting comes with Story 8.4. Nothing to clean up.
