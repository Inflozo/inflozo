---
title: 'Story 8.3 — The quota meter'
type: 'feature'
created: '2026-12-09'
status: 'done'
owner_test: passed
review_loop_iteration: 0
baseline_commit: '3ea7fcd738a729d2d59e04a7fad531ffb04ae996'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-8-context.md']
---

## In plain English

A thin bar under **Assets** in the side menu now shows how much of your image space you have used, such as "48 MB of 100 MB". An image that does not fit is not uploaded: its line says how much
room it needs and how much is left, and a card offers Pro. When the space is full, uploading is switched off and every image you have stays exactly where it is.

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** every plan has a limit on image space, and nothing shows it or holds anyone to it. Bytes can also sit in Storage that no image in the library accounts for (DW-437).

**Approach:** the frames' meter under Assets in the side menu, on every page of the app. The server refuses an upload that would pass the plan's limit, with D4b's upgrade card. The `assets`
bucket becomes the server's alone, and a nightly pass clears what no image accounts for.

## Boundaries & Constraints

**Always:**
- **What counts is `assets.stored_bytes`**, every size kept of every image (AD-32), and nothing else: never a deploy's zip, an export or a saved original theme.
- **The server decides, twice:** before anything is sent, and where the row is written, in one step no second call can slip past. The browser only shows.
- **The meter's number is always one the server gave:** the page's as it loads, then the upload's last answer. The browser adds nothing up, and no page is read again for it (8.1's Review).
- **The limits have one home,** `lib/plan.ts`. A plan that could not be read is never treated as Free here: "didn't upload", never "Go Pro".
- **Inflozo never deletes an image for the customer.** A full library is read-only for uploads alone: its images are found, chosen and shipped as before.
- **One prompt, one look:** D4b's card, once on a surface however many files were refused. Pro has no Go Pro to press.

**Ask First:**
- Any database or Storage change beyond the two migrations below; any new package; the content-security policy.

**Never:**
- Delete (8.4) and replace (8.5); the Upgrade Sheet, the Over-Limit Sheet and Billing's meters (Epic 12). Go Pro goes to `/billing`, as every one does until then.
- A notification or an email about space. A limit per project.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| The meter | Free, 48 MB stored | "48 MB of 100 MB" under Assets on every page with the side menu, the bar 48% full | the number unread: no meter, never a zero; uploading still works |
| Pro, or past due | 312 MB | "312 MB of 5 GB" | N/A |
| None yet | | "0 MB of 100 MB" | N/A |
| Nearly full | 90% or more | The bar turns gold. Never "100 MB of 100 MB" while there is room: what is used rounds down | N/A |
| A phone | `/assets` at 390 | The meter is in ☰, as S3 draws it, and at the top of this page | N/A |
| A file lands | on Assets, or in the editor's picker | The meter moves at once | one sent from another tab: at the next page load |
| It just fits | 1 MB left, 1 MB needed | Uploaded; the library is now full | N/A |
| It does not fit | 200 KB left, 610 KB once optimized | Nothing sent. Its line says both; the card is under the lines while one such line is there | the files behind it go on, for a smaller one may fit |
| The same image again | it would not fit, and is there already | "already in your library" | N/A |
| Full, or over | 312 MB of 100 MB | The card. Upload greyed, still reached by Tab, its reason read out. No drop zone while files are dragged over | a file dropped: a line says why; nothing optimized or sent |
| It fills part-way | five files, the second takes the last of it | The three behind are refused at once | N/A |
| The picker, full | | Its images as ever; the card where the drop box was | as above |
| Filled meanwhile | from another tab, before the last call | No row, its files removed, its line says both figures, the meter as it now is | N/A |
| Two last calls at once | room for one | One row; the other as above | N/A |
| The plan, or the total, unread | at an upload | "didn't upload", **Try again** | 502 |
| Pro, full | | "Pro includes 5 GB of images.", no button | N/A |
| Abandoned | the tab closed part-way | Its files are gone from Storage the night after they are a day old | a file younger than that, or one a row names, is never touched |
| Straight to Storage | a signed-in customer's own token, in their own folder | Write, overwrite, list, read and delete: all refused | the control: the app's own upload and tiles work |
| An ended session | its token, not yet expired | Refused at Storage and at the app's routes | N/A |

</frozen-after-approval>

## Code Map

`{A}` is `apps/web/app/(app)/app/(authed)`.

**Change:**
- `apps/web/server/asset-upload.ts` — `sign` (:82) and `done` (:102). `sign` checks `already` before room. Storage (:93, :110) is on the caller's session: hand it in through `AssetWorld`.
- `apps/web/server/asset-io.ts` — the upload's one service-role file, held to one insert by `server-wiring.test.ts:932`. It gains the bucket.
- `{A}/assets/upload/route.ts` — hands in the plan, read strictly. `{A}/canvas/route.ts:69` — signs a tile on the session; the bucket comes from `asset-io.ts`, the row still by RLS.
- `apps/web/components/shell/shell.tsx` — `nav` (:416) draws ☰ too; `UploadButton` (:135), in the bar and at 390. **`server-wiring.test.ts:868` counts the exact string `<ShellUserContext value={user}>{children}</ShellUserContext>`,
  so a second context goes outside it.** The editor's branch (:370) needs that context as well, for the picker. `{A}/layout.tsx` reads it: the layout is not run again as pages change.
- `apps/web/lib/upload-queue.ts` — `add` (:65) and `upload`'s catch (:166): a 401 or a 429 already ends every file behind it. `components/assets/upload-line.tsx` is both surfaces' lines.
- `{A}/assets/uploader.tsx`, `components/controls/image-picker.tsx` — the card, the greyed state, the drag.
- `{A}/new-project-sheet.tsx:126`, `:235` — D4b's `GoPro` and card, private there: move both to the Kit.
- `apps/web/lib/artifact-sweep.ts`, `app/api/cron/prune-artifacts/route.ts` — the nightly passes; one more, last. No cron is added (AD-33), and `DEAD_AFTER_MS` is already a day.

**Reuse:**
- `supabase/migrations/20261125120000_pin_version.sql` — the pattern: one advisory lock, the plan's number handed in (AD-28), the service role alone, comments outside the body.
- `server/retention.ts:42` `strictPlan` — the plan read, or an error, never a guess. `lib/plan.ts:128` `siteCapSentence` — the sentence's shape.
- `kit/greyed.ts` `greyedProps`; D4b's own greyed button, `grey-field` and `ink-faint`.
- `harness/assets`, `harness/editor`, and `serve` in `tools/keyboard/assets.spec.mjs`, which answers for the server.

**Facts:**
- PostgREST answers no sum and a thousand rows at most, so the total needs a function; its pre-request guard (R-223) covers that and not Storage.
- `SCHEMA.sql` warns against a SECURITY INVOKER function in `public` that touches `storage`. The RLS gate's diff reads `public` and `private` alone, so a Storage policy is seen only by `RLS-TEST.sql:277-291`, which
  today asserts the write this story refuses.
- `deploy/project-input.ts:172` downloads on the service role already. No other code reaches the bucket on a session.
- `currentUser()` asks Supabase whether the session is live, so the app's own routes refuse an ended one today.

## Tasks & Acceptance

**Execution — the Schema phase, pushed first and alone (R-99):**
- [x] `supabase/migrations/20261209120000_asset_quota.sql` — three functions. `assets_used()`: the caller's own total, for `authenticated`. `add_asset(p_row jsonb, p_cap bigint)`: locks the account, inserts only if its
  total with this row is within `p_cap`, answers whether it did; the service role's. `uncounted_asset_objects(p_before, p_limit)`: names in the `assets` bucket made before then that no row's `renditions` holds,
  oldest first; a definer, the service role's.
- [x] `supabase/migrations/20261209120100_assets_server_only.sql` — drops `assets_owner`. **Pushed with the first and applied later** (Design Notes); its header says so.
- [x] `SCHEMA.sql`, `RLS-TEST.sql` and their copies — at the cap and one byte over it; another account's total; `authenticated` refused both service-role functions; an old unnamed object found, and a new one, a
  named one and another bucket's not; A refused in A's own folder, its control A's own write to `suggestion-images`.

**Execution — Dev:**
- [x] `apps/web/lib/plan.ts`, `lib/assets.ts` and their tests — the plan's sentence, the sizes' labels (GB; used rounds down, needed rounds up), the new words.
- [x] `server/asset-upload.ts`, `asset-io.ts`, the two routes, `asset-upload.test.ts`, `server-wiring.test.ts` — the two checks, `413`, the total in the answer, the bucket from the server.
- [x] `components/kit/upgrade-card.tsx` (new), `new-project-sheet.tsx` — D4b's card, one copy.
- [x] `components/assets/room.tsx` (new), `shell.tsx`, `{A}/layout.tsx` — the meter (`role="meter"`, inside the nav's landmark) and who else is told of it.
- [x] `upload-queue.ts`, `upload-line.tsx`, `uploader.tsx`, `{A}/assets/loading.tsx`, `image-picker.tsx` — the refusals and the full library; at 390 the skeleton gains the meter's outline.
- [x] `lib/artifact-sweep.ts`, its route and `artifact-sweep.test.ts` — the pass, its failure, and what it must never touch.
- [x] `tools/keyboard/assets.spec.mjs`, the two harness pages — in CI: each matrix row a browser can show. `tools/probe/run-verify-assets.mjs` — the walk, under Verification.
- [x] Propagate, dated: AD-29, AD-32 and AD-33; `SCHEMA.sql`'s note on Storage and an ended session; `RESTORE-RUNBOOK.md` (a restored database makes newer images uncounted, so the pass is stopped first); EXPERIENCE's Assets and
  Dashboard rows; the comments at `shell.tsx:29`, `assets/page.tsx:16` and in `canvas/route.ts`; DW-437, each of its five ways closed or accepted by name.

**Acceptance Criteria:**
- **Matches the frames.** Given `S10 Assets.dc.html` at 1440, when any page with the side menu is drawn, then under Assets it has **S10a's meter**: a 4px bar, 8/12/4 in, and 6 below it an 11px line, "312 MB" in mono and
  " of 5 GB"; in ☰, **S3's** at 12px. Given `D4 Dashboard Sheets and Blocks.dc.html`, when there is no room, then the card is **D4b's**: two sentences and the gold Go Pro.
  Undrawn, so extrapolated (R-74): the gold bar, the page's own meter at 390, the card on Assets and in the picker. One departure: S3b and S3c draw "48 MB used" on Free, and the story says against what.
- Given a keyboard or a screen reader, when the library is full, then Upload says it is unavailable and why, the meter is read as "Asset storage, 312 MB of 100 MB", and a refused file is announced.
- Given 390, 834 or 1440, when `/assets` is drawn in any of these states, then nothing scrolls sideways and axe finds nothing.
- Given the New project sheet at the Free cap, when it is opened, then it looks as it did.

### Review Findings

Five layers: four read the code, and the fifth ran on the real services (Verification). No decision for the owner. Dev's one call beyond the spec — `done`
refusing files older than half a day (`STALE_UPLOAD_MS`), so no row can come to name a file the nightly pass is taking — stands, accepted here.

- [x] [Review][Patch] High: the Dev push never went live. CI's keyboard gate failed on Story 8.2's 390 search journey (`:260`), the line Dev's own first run failed
  on and recorded as a cold start, so `deploy` was skipped and production kept 8.2's code (with 8.3's functions). The journey pressed before Next had taken over
  the address bar, an effect that runs after the page wakes: the address cleared and the list did not. It waits for the page to settle now [`assets.spec.mjs`]
- [x] [Review][Patch] Medium: a file whose date Storage did not give was taken as new, so the guard against the nightly pass let it through. A date that cannot be
  read is old now: the guard is against a loss, so it fails closed [`asset-upload.ts` `done`]
- [x] [Review][Patch] Medium: nothing anywhere checked an upload's last call on Pro, so a Pro customer over 100 MB could have been refused at the end with every
  check green. A test does now, and goes red with Free's limit planted [`asset-upload.test.ts`]
- [x] [Review][Patch] Medium: that the meter and the upload read the plan strictly — one unread is never Free — was tested in the function and not where the
  page and the route call it. A wiring test holds both, red with the layout's lenient plan planted [`server-wiring.test.ts`]
- [x] [Review][Patch] Medium: the database's lock on an account was checked by reading the function's text, which a lock on the wrong key passes. The RLS gate
  now executes it: the call holds an exclusive lock on the account's own key until it ends, red with the lock on the row's id. And the bucket's having no
  policy was a text match too; A's own token now reads and renames nothing in its own folder, red under a negatively worded policy [`RLS-TEST.sql`]
- [x] [Review][Patch] Medium: while `/assets` was still loading, a full library's greyed Upload had no reason to read out: it pointed at the page's card, which
  was not there yet. It carries its own now. And its grey was not D4b's: sunk paper and faint ink, as Create project is greyed [`shell.tsx`]
- [x] [Review][Patch] Low: a keyboard user filling the library from the picker's drop box was dropped to the page as the drop box went. The code kept the place;
  nothing tested it. A journey does, red with that line taken out [`assets.spec.mjs`]
- [x] [Review][Patch] Low: a last call sent twice (its first answer lost) answered without the space, so the meter did not move for that image
  [`asset-upload.ts` `done`]
- [x] [Review][Patch] Low: the nightly pass logs what it asked, and whether its one batch was full, so a backlog shows [`artifact-sweep.ts`]
- [x] [Review][Patch] Low: the restore runbook's two ways to stop the job stop more than the image pass — every pass of it, or every scheduled job — and now say so
  [`RESTORE-RUNBOOK.md`]
- [x] [Review][Patch] Low: two places still described the dropped policy (the spine's Story 7.29 note, `project-input.ts`); "a signed link lives 2 hours" was asserted,
  and is executed now: `exp − iat` is 7200 s on production [`ARCHITECTURE-SPINE.md`, `project-input.ts`, `lib/assets.ts`]
- [x] [Review][Defer] The nightly pass keeps a file while a row's `renditions` names it and never reads `path` — DW-439, Story 8.5's card. Every row on production
  has `original` = `path` (read through the pooler).
- [x] [Review][Defer] Starting an upload is not counted until it ends, so an account can leave files outside its limit until the nightly pass, 200 a night — DW-440,
  Story 15.8's card. Nobody but the owner has an account before launch, and the fixes are a Storage change or a migration (Ask First).

Dismissed, each read in the code: a `..` in a rendition (the column is not a customer's to write: `grant update (display_name)` alone); a null answer, cap or
size from `add_asset` (its one caller cannot send one); a full library refusing an image already in it as "full" (the Full row says nothing is optimized, and the
hash is made by optimizing; "would not fit" is the row with room); Upload staying greyed after room is made in another tab (the matrix: at the next page load);
the layout reading the plan twice (by design, its comment says why); and test-only niceties in the walk and the journeys.

## Design Notes

**DW-437's five ways, and what becomes of each:**

| | |
|---|---|
| An upload abandoned part-way | **Closed:** the nightly pass |
| Written straight to Storage by its owner | **Closed:** with no policy, only a link the server signs can write. It also ends overwriting a counted file with a larger one |
| A file's size and type, by a hand-made call | **Accepted:** what is stored is what is counted, the type is checked before the row, and it reaches only its sender's own theme |
| The 300 an hour, counted by rows their owner may delete | **Accepted:** the space is now the limit that matters |
| A token whose session was ended | **Closed:** it reaches nothing in Storage, and the routes ask Supabase |

**Two migrations, two moments.** The functions are applied at Schema. Dropping the policy then would stop every upload until Dev is live, which is what R-99 exists to prevent; so it is applied at the **Review**, once Dev's deployment
is READY, and the code works either way. That a link signed by the service role takes the browser's file was read (`storage-js`), not executed: **Dev executes it first.**

**The nightly pass deletes files nobody can bring back** (AD-29), so it goes by the names the rows hold and never by a folder (8.5's replace will keep a row and change its files), takes one batch a night, and logs each batch.

**Routine calls:** gold at 90%; a refused file has no Try again, since nothing has changed until there is room; a full library refuses a file before optimizing it.

**The words** (`ASSET_WORDS`, and `lib/plan.ts` for the plan's own):

| | |
|---|---|
| the meter's name | Asset storage |
| does not fit | {name} needs 610 KB, and you have 200 KB left. |
| full, on a line | {name} wasn't uploaded. Your library is full. |
| the card | Free includes 100 MB of images. Pro gives you 5 GB. / Pro includes 5 GB of images. |
| under it | Your images stay exactly as they are. |
| under it, full | Your library is full, so uploads are off. Your images stay exactly as they are. |

## Verification

**Dev gate:** no question waits on the owner. The Schema phase comes first, and needs his go in that session, as the walk does.

**Commands** (Node 24):
- `bash supabase/tests/run-rls-gate.sh` -- expected: exit 0, and red with either migration withheld
- `pnpm check` and `pnpm build` -- expected: exit 0
- `pnpm keyboard` -- expected: every journey passes, the new ones seen red under a planted reversion
- `node tools/probe/run-verify-assets.mjs`, on the real Supabase: at Dev against a local production build, at Review against `app.inflozo.com` -- expected: every line PASS, its accounts, rows and files gone after.
  **It makes throwaway accounts, so it needs the owner's go in that session.** New in it, with one row's `stored_bytes` planted large:
  - the meter against the database's own total, before an upload and after; Free, then Pro by the `entitlements` row;
  - a file that does not fit: no file sent and no row; a smaller one after it lands. Over: Upload greyed, a drop refused, the picker's card;
  - the last call made by hand over the limit: 413, the folder emptied; two at once with room for one: one row;
  - `uncounted_asset_objects`, asked as of now: an abandoned file of its own is named, a counted one is not, and Storage takes the one away;
  - **at the Review, after the policy is dropped:** with the account's own live token, a write, an overwrite, a list, a read and a delete in its own folder, all refused; then uploads and tiles again, the control; then the
    account signed out everywhere, its old token refused at `/assets/upload` and `/canvas`;
  - the meter, the card and 390 photographed; axe at 1440, 834 and 390.
- `python3 tools/doc-audit.py --check`, twice -- expected: PASS

**Manual checks:**
- The photographs beside S10a, S3's drawer and D4b. The morning after Deploy, Vercel's line for `prune-artifacts`: 200.

**Real infrastructure (R-82):** Supabase's Auth, database and Storage (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`; `SUPABASE_DB_POOLER_URL` for the migrations). Vercel serves it from the Dev push and runs the
nightly job. Resend, Dodo and T1 are not touched.

### Schema — what ran (2026-12-09)

- `bash supabase/tests/run-rls-gate.sh`: exit 0. Red with either migration withheld: exit 1 (schema drift) without `20261209120000`, exit 3 ("A wrote into its own asset folder") without `20261209120100`.
- **Two last calls at once, on a database built from every migration:** two sessions of `add_asset`, 60 bytes each against a cap of 100: one row. With the lock taken out: two rows, 120 bytes.
- **Supabase, production, through `SUPABASE_DB_POOLER_URL`, on the owner's go in the session:** `20261209120000_asset_quota.sql` applied. Read back, the three bodies are the file's, `add_asset` and `uncounted_asset_objects` are
  the service role's alone, and `assets_used` is `authenticated`'s. `add_asset` answers `{"added", "used"}`, so the upload's last answer carries the total with no second read.
- `20261209120100_assets_server_only.sql` ran there inside a transaction that was **rolled back**: the policy can be dropped, and was not. It is applied at the Review.
- Production then held 6 images, 21 files, and one file a day old that no image names: the nightly pass's first.

### Dev — what ran (2026-12-09)

- **The link, executed first, on the hosted Storage:** a link the service role signed (`SUPABASE_SECRET_KEY`) took a file from a caller with no token at all, 200; the same link again, 400 (no overwrite); the service role listed
  it and signed a read, 200; the control, `SUPABASE_PUBLISHABLE_KEY` with no session, was refused a link. A file that is not there signs as `NoSuchKey`, as before. The one test file was removed.
- **The code, on this computer (Node 24), no hosted service called:** `pnpm check` exit 0; `pnpm build` exit 0. `pnpm keyboard`'s `assets.spec.mjs` alone: 32 passed on the second
  run; the first run failed once on Story 8.2's 390 search journey (`:260`, a reload's first press) and passed alone three times running and in the whole run after it, so it is
  recorded as a cold start, not a defect. **The new journeys seen red:** with the full library's check in the queue, its drop zone and the side menu's meter each planted back out,
  the meter, fills-part-way, full-or-over and the picker-full journeys failed, four of four; the files restored, the run above is green.
- **One call the spec did not make, closed here:** the nightly pass and a late last call could meet — a row written in the second between the pass's read and its removal would
  name files Storage no longer holds. `done` now refuses files older than half a day (`STALE_UPLOAD_MS`, 409, the folder emptied), so no row can come to name one the pass takes;
  `asset-upload.test.ts` holds 13 hours refused and 11 accepted (red with the guard taken out), and `artifact-sweep.test.ts` holds it under the pass's day.
- **After that, on this computer:** `pnpm check` exit 0 and `pnpm build` exit 0 (Node 24); `bash supabase/tests/run-rls-gate.sh` exit 0, the twelve 8.3 lines among it.
- **The walk, on the owner's go in the session:** `run-verify-assets.mjs` against a local production build (`next start`, port 3100) on the hosted Supabase project — Auth, the
  database and Storage, through `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. **0 FAIL, 209 PASS**; users 29 before and after, every row and file of
  its two accounts gone. The first run was 208 to 1, the walk's own: it counted the picker's images before the library's read had drawn them (the card is drawn at once,
  from the page's number); it now waits for them. What the new steps returned:
  - the meter against `assets_used()`, before an upload and after it, on `/assets`, `/sites` and `/`: "1.3 MB of 100 MB" on Free, then "1.3 MB of 5 GB" with the
    `entitlements` row set to `pro_active` and put back;
  - 20 KB left: "wide.jpg needs 80 KB, and you have 20 KB left.", no file sent and no row, the card under it with Go Pro to `/billing`, the bar gold; then `tiny.png` landed and
    the meter read "99.9 MB of 100 MB";
  - the planted row grown to 312 MB: "312 MB of 100 MB", Upload `aria-disabled` with the card's sentence as its reason, no drop zone under a drag, a dropped file's line
    "late.png wasn't uploaded. Your library is full.", nothing sent; at 390 the meter at the top of the page and in ☰; on `/controls` the picker's two images and the card where the
    drop box was;
  - the last call by hand over the limit: `413 {"room":{"plan":"free","used":104704000}}`, no row, its folder empty; two last calls at once with room for one: 200 and 413, one row;
  - `uncounted_asset_objects` as of now named the walk's own abandoned file and none of a row's, and Storage removed it;
  - axe at 1440, 834 and 390, with a file that did not fit and with a full library: nothing, and nothing hangs off the side.
  - Held for the Review, by the spec's own order (`AFTER_DROP=1`, after `20261209120100` is applied): a customer's own token in its own folder, and the ended session.
- **The photographs** (`no-room-card-1440.png`, `drawer-390.png`, `full-1440.png`, `picker-full.png`) beside S10a, S3's drawer and D4b: the meter is S10a's 4px bar with "312 MB" in
  mono and " of 100 MB" at 11px, ☰'s at 12px, and the card is D4b's, two sentences and the gold Go Pro. The broken tile in them is the walk's planted row, which has no file.
- **`pnpm keyboard`, the whole gate:** 478 passed, 0 failed (39.6 min), the ten new Assets journeys among them.
- **The matrix, row by row:** the meter, Pro, none yet and nearly full — `assets.test.ts`, `plan.test.ts`, the meter journey and the walk; a phone — the 390 journey and the walk;
  a file lands — its journey and the walk; it just fits — `asset-upload.test.ts` and the fills-part-way journey; it does not fit, full or over, Pro full, the picker full, filled
  meanwhile — a journey each and, but for Pro full and filled meanwhile, the walk; the same image again, the plan or the total unread — `asset-upload.test.ts`; two last calls at once —
  `asset-upload.test.ts`, the walk, and the two-session race at Schema; abandoned — `artifact-sweep.test.ts`, the RLS gate and the walk; straight to Storage — the RLS gate here, the walk at
  the Review; an ended session — the walk at the Review.
- `doc-audit.py --check`, twice: PASS.

### Review — what ran (2026-12-09)

- **CI on the Dev head (`267391bd`), read with `GITHUB_TOKEN`:** run 48233458837, `rls` green, `check` red at `pnpm keyboard` (477 passed, 1 failed: `assets.spec.mjs:260`),
  `deploy` skipped. Vercel's production list (`VERCEL_TOKEN`) has no deployment of `267391bd`; the newest READY is the Schema push's, `44936a86`. So nothing was
  applied to production that the Dev code needs, and `20261209120100` was **not** applied: dropping the policy under 8.2's code would stop every upload.
- **That failure, here:** the journey alone, ten times, passed ten times (warm). Forced with Chromium's CPU throttled 30×, one in six failed the same way, and the
  page's address had already lost `?q=` when the list had not: the press landed before Next's router took over `history.pushState`. With the journey waiting for
  the page to settle, twelve of twelve passed; the control without it passed twelve of twelve that time too, so the force is weak evidence and CI is the proof.
- **Supabase, production, read-only through `SUPABASE_DB_POOLER_URL` on the owner's go in the session:** the three functions are there with Schema's grants
  (`add_asset` and `uncounted_asset_objects` the service role's, `assets_used` `authenticated`'s; only `uncounted_asset_objects` a definer); `assets_owner` is still
  there before the Review's apply (all, `authenticated`), with `suggestion-images`' two; the bucket is private; 6 rows, 21 files, 1 file a day old no row names. All 6 rows have
  `renditions ->> 'original' = path` (DW-439).
- **Supabase Storage, production:** a link the service role signed for an upload carries a token whose `exp − iat` is 7200 s, two hours, as `STALE_UPLOAD_MS`'s
  comment says; signing wrote nothing (the folder lists empty, the control).
- **On this computer (Node 24):** `bash supabase/tests/run-rls-gate.sh` exit 0, the two new executed checks among it, and each red under a plant: the lock on the
  row's id (`FAIL (8.3): add_asset holds no exclusive lock on the account`), and a select policy worded `bucket_id <> 'suggestion-images'` (`FAIL (8.3): A's own
  token reads its own asset folder`). `asset-upload.test.ts`'s two new lines red against the Dev code, and the Pro line red with Free's limit planted; the
  wiring test red with the layout's lenient plan planted; the new picker journey red with its refocus taken out. `pnpm check` exit 0, `pnpm build` exit 0,
  `assets.spec.mjs` whole 33 passed; `doc-audit.py --check` twice, PASS.
- **The Review's own deployment** (`cb929a6f`, `dpl_367rJaga7TV7DRhVoXfRp1oQsPVQ`): CI run 48239787281 green (`check`, `rls`, `deploy`), READY 06:27:03Z on
  `app.inflozo.com`, `inflozo.com` and `www.inflozo.com` (Vercel's own record, `VERCEL_TOKEN`). The Dev head `267391bd` was never deployed.
- **`20261209120100_assets_server_only.sql`, applied to production after that, at about 06:28Z, through `SUPABASE_DB_POOLER_URL` on the owner's go in the session.**
  Read back: `storage.objects` holds `suggestion_images_owner_manage` and `suggestion_images_owner_write` alone; `assets_owner` is gone; the bucket is private.
- **`run-verify-assets.mjs` with `AFTER_DROP=1`, on `app.inflozo.com` and the hosted Supabase (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
  read inside the launcher's process): 215 PASS, 0 FAIL, first run.** Users 29 before and after, its two accounts' rows and files gone. New at the Review:
  - its own live token, in its own folder: write and overwrite "new row violates row-level security policy", list 0, read and signed read "Object not found",
    delete 0 — and the counted file still there, unchanged (the service role's listing, the control);
  - the control: the app's own upload landed and its tile opened;
  - signed out everywhere: its old token 401 at `/assets/upload`, 303 to `/sign-in` at `/canvas`, and nothing listed in Storage.
  - and on this version, again: the meter against `assets_used()` on `/assets`, `/sites` and `/`; "wide.jpg needs 80 KB, and you have 20 KB left.", nothing
    sent; "99.9 MB of 100 MB" after the smaller one; "312 MB of 100 MB" over; axe at 1440, 834 and 390 with nothing found and nothing off the side. The
    photographs (`full-1440.png`): the greyed Upload in sunk paper and faint ink beside D4b's card.
- **The real-infra layer, read-only, alongside it:** the three functions' bodies match the migration and their grants hold (as `anon` each is `42501`, against
  `404 PGRST202` for a name that does not exist); the `assets` bucket lists nothing and serves nothing to no session; `POST /assets/upload` signed out 401,
  `/canvas` signed out 303 to sign-in, `/api/cron/prune-artifacts` with no secret or a wrong one 401 (a path that is not a job, 404). 14 rows then, all with
  `original` = `path`. The one file a day old that no row names is a 0-byte `.emptyFolderPlaceholder` of 2026-09-05: the nightly pass's first, at 06:50Z.

### Deploy — what ran (2026-12-09)

**Deployment: `dpl_367rJaga7TV7DRhVoXfRp1oQsPVQ`** (`inflozo-i1fo0n160-umangkagathara.vercel.app`), READY, target production, built from `cb929a6f` (the Review's code), and what `app.inflozo.com` and
`inflozo.com` both serve (Vercel's alias lookup).
- Read with `VERCEL_TOKEN`, `VERCEL_TEAM_ID` and `VERCEL_PROJECT`, none printed. Signed out, `https://app.inflozo.com/assets` and `/controls` answer 307 to `/sign-in`, `POST /assets/upload` 401; `/sign-in` and
  `https://inflozo.com/` 200.
- **CI** (`GITHUB_TOKEN`, read only): on `cb929a6f` green, run 48239787281 (`check`, `rls`, `deploy`; the Review's record). The Review's last commit, `ce1af27a`, changes no app code (the spec, `deferred-work.md`,
  the board): its `rls` and Render matrix green, its `check` still running.
- **Schema:** both migrations are on production — `20261209120000_asset_quota.sql` at Schema, `20261209120100_assets_server_only.sql` at the Review, each read back there through `SUPABASE_DB_POOLER_URL`.
  `bash supabase/tests/run-rls-gate.sh` here: exit 0, the 8.3 lines among it.
- **The walk was not run again:** 215 PASS, 0 FAIL on this same deployment at the Review.

**The owner's test plant, on his in-session go ("1. Go (RECOMMENDED)"), at about 12:12 PM his time:**
- **How:** `node --env-file=tools/probe/.env tools/probe/plant-assets-83.mjs umngkmr+room83@gmail.com umngkmr+full83@gmail.com` (Node 24; `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `SUPABASE_PUBLISHABLE_KEY`, none printed). Before the ask, the same with `--check`, read only: production held 29 users and neither address.
- **Run 1: planted, 0 FAIL.** `umngkmr+room83@gmail.com` (`b69f1de5-991e-4024-b6e9-e18a438ee1ab`): `harbour.jpg` through the app's Upload, its row raised so the total is 20 KB short of Free's limit; the meter
  "99.9 MB of 100 MB", gold; `lighthouse.jpg` refused, "lighthouse.jpg needs 494 KB, and you have 20 KB left.", nothing sent and no row (step 4's control). `umngkmr+full83@gmail.com`
  (`6e3f383b-3545-4c11-900c-d8bd795d4c1a`): `harbour.jpg`, `street.jpg` and `portrait.jpg` the same way, the total 312 MB; the meter "312 MB of 100 MB", Upload greyed, the three images drawn.
  The counted bytes are not the stored bytes, which only a plant does; the nightly pass keeps any file a row names.
- **`garden.jpg`** (purple flowers, a stock photo from picsum.photos, 207 KB) is in `~/Downloads/inflozo-images/` for step 2.
- **Owed after the owner's test, on his go:** both accounts deleted through the Auth Admin API, their folders emptied first (a cascade removes no bytes, AD-32).

## Owner's manual test

**Before you start:** steps 1 to 3 use your own account. Steps 4 to 7 use two test accounts Deploy made on your go (2026-12-09, about 12:12 PM your time): `umngkmr+room83@gmail.com`, nearly full,
and `umngkmr+full83@gmail.com`, over its limit. Their sign-in emails come to your own inbox. The files are in `~/Downloads/inflozo-images/` on this computer, with a new photo, `garden.jpg` (purple
flowers). The story is live on `app.inflozo.com` (`dpl_367rJaga7TV7DRhVoXfRp1oQsPVQ`). **Go Pro** leads to a "Page not found" until billing is built in Epic 12.

1. **URL:** `https://app.inflozo.com/assets`. **Screen:** Assets, your own account. **See:** in the side menu, under Assets, a thin bar and a line like "3.2 MB of 100 MB".
2. **URL:** `https://app.inflozo.com/assets`. **Do:** press **Upload** and pick `garden.jpg`. **See:** when it lands, the number under the bar goes up by itself.
3. **URL:** `https://app.inflozo.com/sites`, then `https://app.inflozo.com/`. **Screen:** Sites, then Projects. **See:** the same bar and number on both.
4. **URL:** `https://app.inflozo.com/sign-in`. **Do:** first sign out of your own account (your name at the bottom of the side menu → **Sign out**), then sign in and open the link that arrives. **Type:**
   `umngkmr+room83@gmail.com`. Then go to `https://app.inflozo.com/assets`. **See:** "99.9 MB of 100 MB", the bar is gold, and one photo (boats). **Do:** press **Upload** and pick `lighthouse.jpg`. **See:** it is not added. A line says
   how much it needs and how much you have left, and under it a card: "Free includes 100 MB of images. Pro gives you 5 GB." with a gold **Go Pro — $15/mo**.
5. **URL:** `https://app.inflozo.com/assets`, still `umngkmr+room83@gmail.com`. **Do:** press **Upload** and pick `logo.svg`. **See:** it is tiny, so it fits: the logo appears.
6. **URL:** `https://app.inflozo.com/sign-in`. **Do:** sign out as in step 4, then sign in and open the link that arrives. **Type:** `umngkmr+full83@gmail.com`. Then go to `https://app.inflozo.com/assets`.
   **See:** "312 MB of 100 MB", a card that says the library is full, **Upload** greyed out, and its three photos still there. **Do:** drag
   `lighthouse.jpg` onto the page. **See:** a line that says it wasn't uploaded because the library is full.
7. **URL:** `https://app.inflozo.com/controls`, still `umngkmr+full83@gmail.com`. **Do:** in the panel on the right press **Content**, then at **Picture** press **Replace**. **See:** the account's images, and the same card where the upload box was.
   **Do:** press an image. **See:** it becomes the section's picture, because a full library still works.

## Owner's test findings

**Owner's test (owner, 2026-12-09): passed.** The owner replied *"passed"* on the deployed site, `https://app.inflozo.com` (`dpl_367rJaga7TV7DRhVoXfRp1oQsPVQ`). No findings.

**What production showed before the record** (`SUPABASE_URL`, `SUPABASE_SECRET_KEY` through `--env-file`, read only; times UTC, 2026-12-09):
- **Step 2:** `garden.jpg` in his own library at 06:51:11 (seven images now).
- **Steps 4 and 5:** `umngkmr+room83@gmail.com` signed in at 06:52:00, and `logo.svg` landed at 06:53:10; no `lighthouse.jpg` row, as a refusal leaves none.
- **Steps 6 and 7:** `umngkmr+full83@gmail.com` signed in at 06:55:06, its three images unchanged and nothing added.
- Steps 1 and 3, the refusals' words and the picker leave no row, so they are recorded on the owner's word.

**Clean-up, on his in-session go ("1. Delete both (RECOMMENDED)"):** each account's folder emptied first (5 files and 11 files, 0 left), then both accounts deleted through the Auth Admin API, no
row left; users 31 → 29, his own account untouched.
