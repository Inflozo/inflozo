---
title: 'Story 8.1 — Upload, optimise and sanitise'
type: 'feature'
created: '2026-12-08'
status: 'done'
baseline_commit: '74bf11ca33b0649bd23b222979892767211e347e'
owner_test: passed
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-8-context.md']
---

## In plain English

The **Assets** link in the side menu, which today leads to a "Page not found", opens your image library, and you can drop your own photos and
logos onto it or press **Choose files**. Inflozo shrinks every photo in your browser before it is sent, so a 4 MB photo is stored as a few hundred
KB, and it removes anything hidden inside a logo file that could run as code. You see each file's progress, then a note like
"Optimized: 4.2 MB → 380 KB", and the image appears in the library.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 7.29 draws an owner's images on the canvas and bundles them into the theme, but nothing can put one in the library: `/assets` is a
404, and no code writes an `assets` row.

**Approach:** `/assets` becomes the library page with its upload. The browser optimises each file (WebP and its smaller sizes, or a cleaned SVG) and
sends the results straight to Storage through upload links the server signs. The server then looks at what was stored and writes the row in the shape
Story 7.29 reads (AD-12, DW-345).

## Boundaries & Constraints

**Always:**
- **Only optimised bytes leave the browser.** The customer's own file is never sent and never kept. A file that cannot be optimised is refused, with a
  sentence.
- **Rasters:** WebP at quality 0.82, long edge at most 2400 px, never enlarged; the same pass makes each of 400, 800 and 1600 px that is narrower than
  the result. Accepted: JPG, PNG, WebP, SVG, up to the plan table's `uploadMb` (10 MB).
- **WebP is checked, never assumed:** a browser that cannot encode it answers a PNG without an error, so the test is the made blob's own type. Safari
  cannot at any version (MEASUREMENTS §98), so the fallback encoder is a working path. It is downloaded only by a browser that needs it.
- **SVG:** cleaned by DOMPurify with exactly `USE_PROFILES: { svg: true, svgFilters: true }` and
  `FORBID_TAGS: ['foreignObject','use','style','script','set','animate','handler']`, before anything is sent. What its `<style>` painted is kept
  (Design Notes), so a logo does not turn black.
- **The row is the server's** (AD-8): `bytes` and `stored_bytes` come from Storage's own listing. `renditions` is AD-12's contract. Object names are the
  server's, `{userId}/{assetId}/{key}.{ext}`, new for every upload, and nothing is ever overwritten.
- **Bytes go browser to Storage,** never through a function (AD-13). The app still has no browser Supabase client.
- **Nothing moves the customer off the page.** A refused or failed file says so on its own line, and the others carry on.
- R-98 on every control that starts work, and the route has its own skeleton.

**Ask First:**
- Any change to the content-security policy, such as to let the fallback encoder run.
- Any change to the database or to a Storage policy.

**Never:**
- Search, type filter, sort, the editor's Image Picker (8.2); the meter and quota (8.3); the used-in chip and delete, S10c (8.4); details, rename,
  replace, S10d and the card's ⋯ (8.5). Each is absent, not greyed.
- GIF, HEIC, AVIF or video. An animated WebP or PNG keeps its first frame.
- Retrying on its own, uploads that resume, or more than one file at a time.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| A photo | JPG, 4000×3000, 4.2 MB | 2400×1800 WebP plus 1600, 800, 400. Row: all four keys, `w` 2400, `bytes` the original's, `stored_bytes` the four's sum. Toast "Optimized: 4.2 MB → 380 KB"; its tile comes first | N/A |
| A small image | PNG, 600×300, see-through | `original` at 600 and `400`; transparency kept. At 800 wide: `original` and `400` | N/A |
| A tall photo | 3000×4500, or rotated by its camera | 1600×2400, upright; `800` and `400` only | N/A |
| Several files | 3 chosen or dropped | One after another, a line each. One toast: "Optimized 3 images: 12.6 MB → 1.1 MB" | one that fails keeps its line; the rest go on |
| No smaller | the WebP is not smaller than the file | Uploaded; toast "Uploaded {name}" | N/A |
| A logo | SVG with `<script>`, `onload`, a `javascript:` link | One object, `original.svg`, with none of them; `w` and `h` from its width and height or its viewBox, else null | N/A |
| A styled logo | SVG coloured by `<style>.cls-1{fill:…}` | Same colours, no `<style>` | N/A |
| A logo that lost a part | SVG with `use`, `foreignObject`, `set` or `animate` | Uploaded, and its line stays with "check it looks right" | dismissed by hand |
| No WebP in this browser | Safari, or `toBlob` answering PNG | The encoder loads once; the same files come out | it fails → "couldn't optimize", nothing sent |
| Wrong type | GIF, PDF, MP4, a folder | Refused by name, no request | N/A |
| Too big | over 10 MB (exactly 10 MB passes) | Refused with its size, no request | N/A |
| Damaged | empty, cut short, or an SVG with no `<svg>` | "couldn't read", no request | N/A |
| Already there | the same image again, in the same browser | "already in your library", nothing sent, no second row | two tabs at once: the second's objects are removed |
| Connection lost | mid-upload | Its line fails with **Try again**, which starts that file afresh | no row |
| Signed out | the session ended | "You're signed out", the page stays | 401 |
| Not what was promised | at the end an object is missing, extra, or of another type | No row, the folder emptied, **Try again** | 409 |
| The answer was lost | the last call sent twice | One row, the same answer | N/A |
| Somebody else's id | the last call forged with another account's asset id | The folder is read under the caller's own id, finds nothing: no row | 409 |
| Too many | over 300 images in an hour | "try again in an hour", nothing sent | 429 |
| Dragging text | not files | No drop zone | N/A |
| Leaving | closing the tab mid-upload | The browser's own "leave?" warning | N/A |

</frozen-after-approval>

## Code Map

`{A}` is `apps/web/app/(app)/app/(authed)`.

**Reuse:**
- `{A}/canvas/route.ts:54-75` — `?image=<asset id>&w=400` already answers an owner's image with a 302 to a signed URL: the tiles' `src`.
  `canvasRouteOn` (`routing.ts:20`) gives its address on both hosts.
- `packages/section-runtime/src/core.ts:272-298` — `RENDITION_KEYS`, `PICTURE_EXT`, `pictureOf`. A missing key is fine; `original` is required.
- `apps/web/server/deploy/project-input.ts:127-180` — `readPictures`: the contract, enforced. Read only.
- `components/kit/toast.tsx` · `kit/loading.tsx` `Progress` ("a bar only where a real byte count does") · `kit/button.tsx` · `kit/icons.tsx` `Upload` (:543).
- `{A}/projects/[id]/lock/route.ts:66-90` — the JSON route's shape: `force-dynamic`, `currentUser()` and 401 (never a redirect), `no-store`, codes logged.
- `{A}/sites/(list)/` — a list page and its skeleton; `{A}/(dashboard)/page.tsx:184` — the phone's full-width button.
- `tools/probe/run-verify-first-run.mjs` — a throwaway account and its session cookie, in Node.

**Change:**
- `components/shell/shell.tsx` — `BARS` (:138) pairs a search with an action. Assets has an action alone until 8.2, so `what` becomes optional, and with none
  there is no field, no ⌘K (:284) and no phone search button (:401). `/assets` joins.
- `apps/web/server-wiring.test.ts:43, :228-250` — who may hold the service role, each with its reason.
- `apps/web/lib/plan.ts:28` — `uploadMb`: the cap's one home.

**Facts:**
- `supabase/migrations/20260904120000_complete_schema.sql` — `assets` (:369), unique on owner + hash + `renditions_version`; the client may not insert (:1083);
  `assets_owner` lets the owner read, list, sign and remove in their own folder (:1559), so the service role only inserts.
- `apps/web/csp.ts` — `connect-src` takes any https; `img-src` takes no `blob:`, so decode with `createImageBitmap`. `csp.test.ts` refuses any `unsafe-eval`.
- `apps/web/proxy.ts`'s matcher skips `/_next/`, so a worker's file is served with no policy, which should let it compile wasm (Design Notes).
- `lib/zod.ts` — the one door to zod. `busy.test.ts`, `app-routes.test.ts` and `run-verify-dashboard.py:735` derive from the tree: a real `/assets` needs no edit there.
- `@supabase/storage-js` 2.115.0: `createSignedUploadUrl` needs `insert` on the object; upsert is off unless asked.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/package.json` — pin `dompurify` 3.5.1 and `@jsquash/webp` 1.5.0, exact, after reading their advisories.
- [x] `apps/web/lib/assets.ts` (new) — the pure half: the accepted types, `fit(w, h)`, `renditionWidths(w)`, `objectNames`, `bytesLabel` ("380 KB", "4.2 MB"),
  the toast's sentence, `UPLOADS_PER_HOUR`, and `ASSET_WORDS` — one list, so every place says a thing one way (R-170).
- [x] `apps/web/lib/svg-clean.ts` (new) — `cleanSvg(text, purify, dom)`: Design Notes' order. Returns the XML, `w`, `h` and whether a drawn part was lost, or
  null. The DOM is handed in, so a test runs it on jsdom.
- [x] `apps/web/lib/prepare-image.ts`, `lib/webp.worker.ts` (new) — the browser half: decode, step the canvas down, encode, hash the original (SHA-256). DOMPurify
  loads on the first SVG, the worker on the first blob that is not WebP.
- [x] `apps/web/assets.test.ts`, `apps/web/svg-clean.test.ts` (new) — the matrix's sizes, types and sentences at each edge; the cleaner over the vectors of
  ROUND-3-REPORT F7, the styled logo, a DOCTYPE with entities, and a non-breaking space. Each seen red under its planted reversion.
- [x] `{A}/assets/upload/route.ts`, `apps/web/server/asset-io.ts` (new) — `POST`, two intents, one zod schema:
  - `sign` — the hour's count, the hash already held (answers `already`), else a new id and a signed link per object, on the caller's session;
  - `done` — lists `{userId}/{id}`, and only if it holds exactly the objects that `w` and `mime` call for, each of that type, inserts the row on the service
    role. A repeat answers the row; a hash taken meanwhile empties the folder and answers `already`.
- [x] `apps/web/asset-upload.test.ts`, `server-wiring.test.ts` — both intents over a fake client: the matrix's last-call rows, the forged id, the limit; and
  `asset-io.ts` on the list, its one call an insert.
- [x] `{A}/assets/page.tsx`, `uploader.tsx`, `loading.tsx` (new), `shell.tsx` — the page, below.
- [x] `tools/probe/run-verify-assets.mjs` (new, with its `doc-audit.py` row) — the walk, under Verification.
- [x] Propagate, dated: AD-12 (the fallback), AD-32 (the signed link is how the browser writes), EXPERIENCE's Assets rows, MEASUREMENTS (the walk), the comments at
  `image-picker.tsx:12` and `[...unbuilt]/page.tsx:8`; DW-345 closed.

**Acceptance Criteria:**
- **Matches the frames.** Given `S10 Assets.dc.html` and `D8 Editor Below 1440.dc.html`, when `/assets` is compared at 1440, then:
  - with images, it is **S10a**: the coral Upload in the 64px bar, the five-across 4:3 tiles, the hovered tile's dark foot with name and size, the toast with View;
  - with none, it is **D8d**: the dashed zone, "Drop images — we'll optimize them ✨", **Choose files**, the types and "up to 10 MB each";
  - with files dragged over it, it is **S10b** over everything but the side menu.
  Undrawn, so extrapolated (R-74): the progress lines (the Kit's `Progress` in a Kit card above the tiles), and 390 (two tiles across, S3's full-width button).
- Given any state of the page, when it is read, then "Images are optimized (WebP, max 2400 px); originals aren't stored" is on it.
- Given a keyboard alone, when the customer presses Upload or Choose files, then the file window opens; and each file's progress and outcome is announced.
- Given an upload running, when its line is read, then it says "Optimizing…" and then a real byte count ("240 KB of 610 KB").
- Given the toast's **View**, when pressed, then the new tile is scrolled to and focused (8.5 makes it open the details).
- Given a project document that names the new image's id, when its theme is compiled, then Story 7.29's `readPictures` accepts the row as it is.

### Review Findings

Five layers: four read the code, and the fifth ran on the real services (Verification). No decision for the owner.

- [x] [Review][Patch] High: a connection lost part-way took the customer off the page, and every failed file with its **Try again** with it. The page re-read itself after each upload,
  and Next turns a re-read that fails into a whole navigation; a session that ended did the same. The re-read is gone: the page already draws what it uploaded [`uploader.tsx`]
- [x] [Review][Patch] Medium: nothing in CI ran the upload in a browser, so a change could break it, or break it for Safari alone, and publish. The keyboard gate now makes and sends real
  images on every push, on both encoders [`harness/assets`, `tools/keyboard/assets.spec.mjs`]
- [x] [Review][Patch] Medium: one file that stalled held up every file behind it until a reload; it is now given up on after two silent minutes, with Try again [`uploader.tsx`, `prepare-image.ts`]
- [x] [Review][Patch] Medium: signing in to a second account in another tab sent the first page's images to the second account's library. The call now says whose it is; 401 [`asset-upload.ts`]
- [x] [Review][Patch] Medium: the 300 an hour were counted as a link was signed and not as the row was written, so any number signed for at once all passed [`asset-upload.ts`]
- [x] [Review][Patch] Medium: a logo could change its colours without a word: of two rules at odds the later won where a browser takes the heavier; a sheet for print was painted on; a
  gradient whose name DOMPurify will not have lost it; and a file not in UTF-8 lost its accents. The first two are right now, the third says "check it looks right", the fourth is read [`svg-clean.ts`]
- [x] [Review][Patch] Medium: the first upload took **Choose files** off the page and the keyboard's place with it; it goes to the new image [`uploader.tsx`]
- [x] [Review][Patch] Low: an image the browser had no room to draw said "didn't upload" with a Try again that could never work; one canvas that failed sent every later image to the fallback
  encoder [`prepare-image.ts`]
- [x] [Review][Patch] Low: every tile was drawn again as each byte count moved; "1 KB of 610 KB" before any was sent; a sentence outside the one list; Storage's messages logged where only
  codes may be; a test that the shell never loads both emitters again; the encoder's reason beside `proxy.ts`'s matcher
- [x] [Review][Patch] Low: the walk never met Postgres's own refusal of a second copy, never compared Safari's quality, pressed no ⌘K, dropped no image it would take, and never left the page
  part-way; one of its checks could not fail, its 300 was a copy, and its clean-up was judged by a count a customer could change [`run-verify-assets.mjs`]
- [x] [Review][Patch] Low: documents: EXPERIENCE and DESIGN said Assets has no phone shape; SCHEMA said the app reaches Storage by the service role alone; §99 said "cut short" of every browser
- [x] [Review][Defer] The Storage policy leaves three more ways round the upload route, none of them from the page: added to DW-437, which Story 8.3's card carries — deferred, a Storage change

## Design Notes

**What moved, and where (R-195).** Each is written on the receiving card:
- cleaning `suggestion-images` again on the server → Story 13.3, which builds the approval it guards; nothing uploads there before Epic 13;
- an image chosen in the editor reaching the canvas without a reload (DW-345's fourth point) → 8.2, which builds that choosing;
- bytes in Storage with no row, such as an upload abandoned part-way → 8.3 (DW-437);
- S10d's "optimized from JPG" and "~~4.2 MB~~", which no column keeps → 8.5.

**Safari.** FR-K2 said Safari encodes WebP since 16.4. It does not at any version, so on a Mac or an iPad the fallback is how every upload is made. libwebp as wasm, in the
browser, over a server transcode: no image work on Inflozo's servers (P5). Its files hold no `eval` (read, 1.5.0). It runs in a worker: the page's policy refuses wasm, and a
worker's file is served with none (Code Map). **That is read, not executed: Dev tries it first, on a production build.**

**The SVG's order**, executed on jsdom with DOMPurify 3.5.1 (§98). DOMPurify's text output is wrong for a file: a DOCTYPE with entities leaves a stray `]>`, and a
non-breaking space comes out as `&nbsp;`, which breaks an XML file. So:
1. drop the DOCTYPE, parse as XML, refuse what does not parse;
2. write each `<style>` rule into the `style` attribute of what it matches, before what is already there;
3. DOMPurify with `RETURN_DOM_FRAGMENT`, the named configuration otherwise untouched;
4. take its `<svg>` and write it with `XMLSerializer`.

**Why the browser's cleaning is enough here.** Only the owner can write their folder, and the file reaches only a site whose Admin key they hold, who could upload any theme. The
spine says the same (Conventions, Validation).

**Routine calls:** the hash and the width are the browser's word, checked for shape alone, since a false one breaks only its sender's own theme; 300 an hour is NFR-3's
upload limit, which no story had; the same photo uploaded from two kinds of browser is two images, since each makes its own WebP; the tiles are newest first, all of them, until 8.2.

**The words** (`ASSET_WORDS`; "image", never "picture"):

| | |
|---|---|
| wrong type | {name} isn't a JPG, PNG, SVG or WebP. |
| too big | {name} is 14 MB. Images can be up to 10 MB each. |
| damaged | We couldn't read {name}. The file may be damaged. |
| couldn't optimize | We couldn't optimize {name} in this browser, so it wasn't uploaded. |
| connection, or not as promised | {name} didn't upload. **Try again** (busy: Trying again…) |
| already there | {name} is already in your library. |
| part removed | {name} is uploaded. We removed parts that could run as code, so check it looks right. |
| signed out | You're signed out. Sign in again to upload. |
| too many | That's a lot of images at once. Try again in an hour. |

## Verification

**Commands** (Node 24):
- `pnpm check` and `pnpm build` -- expected: exit 0
- `node tools/probe/run-verify-assets.mjs` with the Supabase keys, on the real Supabase -- at Dev against a local production build, at Review and Deploy against
  `app.inflozo.com` -- expected: every line PASS, its account and files gone after. **It makes a throwaway account, so it needs the owner's go in that session.** It:
  - uploads through the page a photo, a small see-through PNG and a hostile, styled SVG; then reads the row, the bucket's own listing and the decoded files against
    the matrix, and opens each tile;
  - repeats the photo with `toBlob` made to answer PNG, so Safari's path runs under the real content-security policy;
  - cuts the connection, presses Try again; uploads the same image twice; posts the forged `done`, its control being the true one;
  - photographs S10a, S10b and D8d, and runs axe at 1440, 834 and 390.
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Manual checks:**
- The photographs beside the frames. Nobody here has a Safari: the walk proves the path Safari takes, and step 7 below is the only look at Safari itself.

**Dev's results (2026-12-08):**
- **The encoder, tried first (Design Notes, Safari): it runs.** On a production build the worker compiled the wasm and answered a WebP with the content-security policy unchanged, while the
  page itself, the control, was refused the same compile. Nothing under Ask First was needed.
- **The walk, on the owner's go in the session: green.** A local production build (`pnpm build`, `next start`, port 3100) against the hosted Supabase project: 0 FAIL, 135 PASS, at the first
  run there. It read back from Storage and decoded every file it sent; a signed link took its file (200) and refused a second write (400) and another account's folder (400); the forged `done`
  was 409 and the owner's own, sent again, 200; the signed-out call 401. Its two accounts, their rows and files are gone, users 29 before and after. MEASUREMENTS §99.
- **The matrix:** every row ran. In the walk, all but these, which are the unit tests': "No smaller" and the three-image toast (`assets.test.ts`), two tabs at once (`asset-upload.test.ts`). A
  folder reaches the page as a file with no type, which `assets.test.ts` refuses.
- **The frames:** the walk's pictures were read beside S10a, S10b and D8d. They match, less what Never leaves to 8.2, 8.3, 8.4 and 8.5 (and S10a's bell, which the shell does
  not draw). axe found nothing at 1440, 834 and 390.
- **7.29's contract:** `asset-upload.test.ts` hands the row `done` writes to the real `readPictures`, which accepts it, for a photo and for a logo of no known size.
- **Locally:** `pnpm check` and `pnpm build` exit 0; `tools/check-traces.mjs` all PASS; the doc gate PASS twice.
- **Planted reversions:** each seen red but one. `svg-clean.ts`'s `parsererror` guard cannot fail on jsdom, whose parse error is the whole file; the walk's `cut.svg` is its check.

**Added beyond the list:** `server/asset-upload.ts` (both intents, so `node --test` can load them without the route); `@inflozo/section-runtime/picture` (AD-12's two lists, since reaching them
through the index put 86 KB on every page); the Kit's `Progress` truncates a long name; and the keyboard's place is kept when a line goes (Try again's passes to the new tile, the last Dismiss's
to the page).

**The Review's results (2026-12-08):**
- **The walk on `app.inflozo.com`, on the owner's go in the session: green on the Dev deployment** (`46132af6`, `dpl_BZB2PRE92DSjVu89kLogdud6dHmA`, CI's jobs green, the full `pnpm keyboard`
  among them): 0 FAIL, 135 PASS, users 29 before and after. So the encoder Safari needs runs as Vercel serves it.
- **And on the Review's own version** (`71385b8a`, `dpl_CwsBKEJJYhmBHEiuYrXuHzsphfF4`, CI's jobs green, the new browser checks among them), with the review's checks in the walk: **0 FAIL, 143 PASS**,
  users 29 before and after. The connection really taken away part-way leaves the page where it is; Postgres itself refuses the second of two copies; Safari's encoder weighs 223,522 bytes beside the
  browser's own 223,406.
- **Seven runs, on the owner's two goes; why five were not whole.** Two on the review's own new check: the walk's slow-line setting overrode its "go offline", so it never was. Two on the second
  upload of a photo, stuck on "Optimizing…" for over a minute. That was then caught with a trace in the page (the seventh run): the image was made in 0.8 s and the call sent at once, but it reached Vercel 69 s
  later and was answered in 1.7 s. So it was held between this computer and Vercel (DW-204's kind), and nothing of the page's. The walk now waits it out, and the page gives up at two minutes with Try again.
- **Read apart, signed out:** `POST /assets/upload` is 401, `no-store` and no redirect, over six bodies (control: a path beside it redirects). The worker's file and both `.wasm` files carry no
  content-security policy, and the deployed worker made a see-through WebP from the sign-in page, which was itself refused the same compile.
- **The schema (R-99): nothing owed.** Every column, key, grant and policy the code uses was read off production, read only. The `assets` bucket is private, with no size or type limit (DW-437).
- **The two packages:** at their pins, npm's own hashes, and no advisory for either (control: `dompurify` 2.0.0 has 27).
- **Each defect was seen red first, or its fix seen red under a planted reversion:** the lost connection and the lost focus against Dev's own code, the rest by reversion.

**Dev left for the Review, and it is read above:** the walk on `app.inflozo.com`, which is also the first time the worker's file is served by Vercel; and the full `pnpm keyboard`, of which Dev ran only the skip link
(CI runs it all).

**Deploy (2026-12-08):**

**Deployment: `dpl_CwsBKEJJYhmBHEiuYrXuHzsphfF4`** (`inflozo-2a2lcdqcf-umangkagathara.vercel.app`), READY, target production, built from `71385b8a` (the Review's commit), and what `app.inflozo.com` and
`inflozo.com` both serve.
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, none printed. Signed out, `https://app.inflozo.com/assets` answers 307 to `/sign-in`; `/sign-in` and `https://inflozo.com/` answer 200.
- **CI on `71385b8a`, green** (`GITHUB_TOKEN`, read only): run 48095693805 and the Render matrix 48095693757. The Review's last commit, `3adeb2f8`, changes no app code; its own CI was still running.
- **Schema:** none. The story has no migration; `SCHEMA.sql`'s change is a comment.
- **The walk was not run again:** it is green on this same deployment (the Review's results, 143 PASS).
- **The owner's six test files** are in `~/Downloads/inflozo-images/`: three stock photos from picsum.photos, `portrait.jpg` saved on its side with the camera's "turn me" mark, so step 3 tests it; a
  `logo.svg` coloured by `<style>`, with a script and an `onclick`, which `cleanSvg` turned into two coloured shapes with neither and nothing lost; `too-big.jpg` at 11.1 MB; and a one-page `notes.pdf`.

**Real infrastructure (R-82):** Supabase's Auth, database and Storage (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`). Vercel has served it since the Dev push. Resend,
Dodo and the Ghost test server T1 are not touched by this story.

## Owner's manual test

**Before you start:** six test files are in a folder on this computer, `~/Downloads/inflozo-images/`: `photo.jpg`, `street.jpg`, `portrait.jpg`, `logo.svg`, `too-big.jpg` and `notes.pdf`. Sign in
with your own account. The images you upload stay in your library; deleting comes with Story 8.4.

1. **URL:** `https://app.inflozo.com/assets`. **Screen:** Assets, from the side menu. **See:** a large dashed coral box, "Drop images — we'll optimize them ✨", a **Choose files** button, "JPG, PNG, SVG
   or WebP · up to 10 MB each", and "Images are optimized (WebP, max 2400 px); originals aren't stored".
2. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Choose files** and pick `photo.jpg`. **See:** a line for it that says "Optimizing…", then counts up, such as "240 KB of 610 KB". Then a note
   at the bottom, "Optimized: 4.2 MB → …" with a much smaller second number, and the photo as the first image on the page.
3. **URL:** `https://app.inflozo.com/assets`. **Do:** drag `street.jpg` and `portrait.jpg` together from the folder onto the page, and hold before you let go. **See:** the dashed coral box covers the
   page. Let go: a line each, then "Optimized 2 images: … → …", and both appear, the dog in `portrait.jpg` upright.
4. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Upload** (top right) and pick `logo.svg`. **See:** the logo, a red circle and a blue square. Move the mouse over it: its name and size.
5. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Upload** and pick `photo.jpg` again. **See:** "photo.jpg is already in your library." and no second copy.
6. **URL:** `https://app.inflozo.com/assets`. **Do:** drag `too-big.jpg` and `notes.pdf` onto the page. **See:** two lines, "too-big.jpg is 11.1 MB. Images can be up to 10 MB each." and "notes.pdf isn't
   a JPG, PNG, SVG or WebP." Neither is added. Reload the page: your four images are still there.
7. **Only if you have a Mac or an iPad. URL:** `https://app.inflozo.com/assets`, in **Safari**. **Do:** upload any photo. **See:** the same as step 2.

## Owner's test findings

**Owner's test (owner, 2026-12-08): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com`. No findings.

**What Vercel's request rows showed before the record** (`VERCEL_TOKEN`, `VERCEL_TEAM_ID`, read only; times UTC, 2026-12-08; desktop Chrome). The site moved from `dpl_CwsBKEJJYhmBHEiuYrXuHzsphfF4` to
`dpl_CHxTnFeZBSvFffjyaB4fr4WSC3pC` (`3adeb2f8`, the same app code) at about 17:28, part-way through.
- **Step 1:** signed in and on `/assets` at 17:27:09.
- **Steps 2 to 4:** four uploads, at 17:27:43, 17:28:46, 17:28:53 and 17:29:26: each two `POST /assets/upload`, both 200, then the new tile's own image.
- **Step 5:** at 17:29:43, one `POST` and no second, which is "already in your library".
- **Step 6:** nothing sent, as it should be, then the reload at 17:30:30.
- **Step 7, the optional one:** no Safari in the rows, so nobody has seen this in a real Safari yet (DW-438).
- The words on screen are recorded on the owner's word.

His four images stay in his library, as the test says. Nothing to clean up.
