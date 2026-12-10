import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { isPlaceable, orbitWeekly, type SectionRegistryEntry } from '@inflozo/library'
import { defaultContent, parseDoc, type ProjectDoc } from '@inflozo/section-runtime'
import { ghostName, USER_SETTING_CAP } from '@inflozo/section-runtime/custom-settings'
import { DEFAULT_TAXONOMIES, listsOf, pathsUsing, type RoutesConfig } from '@inflozo/section-runtime/routes'
import { requiredTemplates } from '@inflozo/theme-compiler'
import { Editor } from '@/app/(app)/app/(authed)/projects/[id]/(editor)/editor'
import { designateAll, type EditorData } from '@/app/(app)/app/(authed)/projects/[id]/(editor)/read'
import { RoomProvider } from '@/components/assets/room'
import { ShellUserContext } from '@/components/shell/shell'
import { harnessCanvasSrc } from '@/lib/canvas'
import { hexOf, type PackRecord } from '@/lib/pack-edit'
import { ownPacksOf, packChoices, packFacesCss, packIdOf, pairingChoices, pairingGlyphFacesCss } from '@/lib/style-pack'
import { imagePool, linkResources, paywallSamples, samples } from '@/lib/controls-review'
import { storedCards } from '@/lib/cards'
import { CANVASES, canvasesOf, routeCanvasOf, SITE, templateKeyOf, type RouteCanvas } from '@/lib/editor'
import { themeNameOf, type ShipState } from '@/lib/deploy'
import { HARNESS, HARNESS_FIX_LOG, harnessRoom } from '@/lib/harness'
import { carriesMemberVisibility, pilot, pilotIds, resolveDoc } from '@/lib/pilots'
import { compatOn, updatesFor } from '@/server/library-updates'
import { harnessAct, harnessAddToken, harnessCheck, harnessConfirm, harnessDecline, harnessHistory, harnessMark, harnessPin, harnessReread, harnessRestore, harnessRoutes, harnessSaw, harnessSwitch, harnessTheme } from './actions'
import { standIns } from '../stand-ins'
import { GHOST_5_SITE, GHOST_6_EARLY_SITE, GHOST_6_SITE, HARNESS_BINDING_DEPLOY, HARNESS_PROJECT, HARNESS_SITES, MEMBERS_OFF_SITE, SURFACES_LATER_SITE, SURFACES_SITE } from './sites'
import { bindingOf, type Binding } from '@/lib/template-binding'

/* ────────────────────────────────────────────── Story 5.9 — the keyboard harness (R-146, closing DW-167).
 *
 * THE REAL `Editor`, MOUNTED WITH FIXTURE PROPS, so a browser can open the editor with NO DATABASE — which is what
 * lets NFR-6(d)'s keyboard journey run as `pnpm keyboard`, its own step inside the `check` job `deploy` needs
 * (R-116). It is the trade `/pilots` has made since Story 4.5, and it is typed against `EditorData`: a prop the
 * editor gains and this page does not is a COMPILE ERROR rather than silent drift.
 *
 * IT DOES NOT EXIST UNLESS `INFLOZO_HARNESS=1`. The gate sets it on the `next dev` it boots and nothing in
 * production does, so `/harness/editor` answers "not found" there — asserted on the deployed site at Review.
 *
 * WHAT IT CANNOT PROVE is the deployed walk's, which R-82 requires of every story anyway: the read, the session, the
 * sync route and the CSP. A harness proves the wiring and never the stack.
 *
 * THE FIXTURE IS DERIVED FROM THE LIBRARY, never written down: every placeable pilot that compiles to the site file
 * becomes a site-wide section and every one that compiles to Home becomes a page section, each at its design's own
 * default content — the same shape `seed-editor-project.mjs` writes for the real "Pilot sections" project. So the
 * journey meets both kinds of singleton (FR-D5's shared header and an ordinary page section) the day the library
 * holds them, and gains whatever Epics 9 and 10 add without this file being edited (standing rule 4).
 *
 * WITH ONE ADDITION, AND IT IS STORY 5.11'S (R-158): THE LIBRARY HOLDS NO RING. Every category in
 * `packages/library/designs/` holds exactly one design, so `[` and `]` on a pilot can only ever give the same
 * design back and the journey would prove the keys are bound and nothing else. The three fixture designs of
 * `packages/library/fixtures/controls/` are one real ring — one category, one `bindingContext`, one
 * `compileTarget` — so they join the entries here and one section of that category joins the Home doc, and
 * `pnpm keyboard` walks a real swap on every commit. They are NOT the shipped library, so AD-35 is untouched;
 * the day Epic 9 fills a category the pilots carry their own rings and these two lines can go.
 *
 * It sits OUTSIDE `(authed)`, which is the whole reason it renders with no Supabase environment at all: `proxy.ts`
 * returns early when `SUPABASE_URL` is unset and `lib/supabase/server.ts` throws only when a client is really built,
 * so every route outside that group answers (executed 2026-09-19 — `next dev` ready in 307 ms, the marketing page
 * 200, every `(authed)` page 500).
 *
 * STORY 5.20 — A LAYOUT, SO THE WALK CAN CHANGE CANVAS. The editor lives here and its two pages render nothing —
 * `/app/harness/editor` is Home and `/app/harness/editor/<key>` every other canvas, the app's own `(editor)` shape — so
 * the Template switcher's push is a soft navigation the editor stays mounted across, exactly as on `/projects/<id>`
 * (`canvasBase` tells the editor where its canvases live). The harness also hands in the TWO STAND-IN PAYWALLS
 * (`packages/library/fixtures/paywall/`, R-158's shape), so the Paywall canvas has a ring to choose from, and ONE
 * REQUEST HEADER picks a linked site whose record says members are switched off (`x-inflozo-harness-site:
 * members-off`), so C3b's card and its Re-check are walked with no database: the Re-check is refused there, which is
 * 5.14's precedent for a write the harness cannot make. Its address answers nothing, so the canvas falls back to the
 * sample as a site that is not answering does (5.18); the card reads the record, never the Content API. A SECOND
 * header (`x-inflozo-harness-lock: reader`) opens the editor READING ALONG — another tab holds the lock, fresh — so R-192
 * is walked on the Paywall canvas too: the harness's own `acquire` reaches no database, and the state it opened with
 * stands (`lib/lock-client.ts`).
 *
 * STORY 5.22 — `x-inflozo-harness-dark: off` opens the fixture as a LIGHT-ONLY project (`dark_enabled` false), so the
 * compact editor's ⋯ menu is walked without its dark row, as the bar is without its sun.
 *
 * STORY 5.21 — A THIRD VALUE OF THE SITE HEADER (`x-inflozo-harness-site: surfaces`) picks a linked site whose snapshot
 * carries Ghost's two surfaces, so `pnpm keyboard` walks the strip and the button with no database and no Ghost: the
 * shims follow the CONNECTION, not the content pill, so a site that never answers still draws both while the canvas paints
 * the sample. The editor's re-read on open is refused here (no database), which leaves the stored snapshot drawn — except
 * under a FOURTH value, `surfaces-later` (DW-279): the same site with an EMPTY stored snapshot, whose re-read the harness's
 * own action (`actions.ts`, handed in as the editor's `reread`) answers with the full one, so a landed answer is seen to
 * redraw both. The fixtures are `sites.ts`. A FIFTH, `surfaces-gone` (R-215, the review of 5.24e), is the other way round: the
 * stored snapshot shows both and the re-read answers neither, so a row the answer no longer shows is seen let go. A SIXTH,
 * `ghost-5` (DW-273), is a site whose stored version is Ghost 5's, for the Paywall's box.
 *
 * STORY 5.23a — `x-inflozo-harness-home: <n>` builds Home as n sections CYCLING the designs Home is built from below (the
 * pilots that compile there and the fixture ring's first design), the main feed flagged on the first alone: the long
 * page FR-D14 and NFR-1 measure on, with no database. The keyboard journey asks for it to prove the keyed paint node for
 * node and to walk DW-215's Remix over several sections; `tools/perf/fps-trace.mjs` traces NFR-1 on it. Each names its
 * own n and where it comes from. Without the header the default fixture is untouched — every other stop counts on it,
 * which is DW-215's own reason for waiting.
 *
 * STORY 6.3 — `x-inflozo-harness-pack: <id>` is the project's STORED pack (DW-325): the editor opens in it — the canvas
 * document asked for in it, the card, the list, the previews and the swatches its — so a journey can open on a pack that is
 * not Paper. Read through `presetIdOf`, as `read.ts` reads the column, so an unknown id is Paper. Without it, Paper.
 * STORY 6.4 — `x-inflozo-harness-pack: custom-1` opens on a pack the project MADE: a fixture own record (Paper's renamed,
 * wearing Ocean's accent and on-accent, so the canvas visibly is not Paper and nothing in it is hard to read) stored under
 * `custom-1` and in force — the column as
 * `read.ts` reads it, through `packIdOf` and `ownPacksOf`. Every site header also supplies S7d's "From your site": the
 * sample's own accent, as a linked site's stored brand would.
 *
 * STORY 5.24e — `x-inflozo-harness-stand-ins: on` adds designs the shipped library does not hold yet (`../stand-ins.ts`):
 * a FOOTER, which the rule below places in the site doc after the header — so the band clamp (DW-187) has a band to hold —
 * and a POST CONTENT LAYOUT, so R-37's refusal can be met in the Section Picker (DW-207). Story 7.3 adds a MEMBERS PAGE,
 * placed by nothing here, so D5f's warning can be met on Signup. Never in `packages/library`.
 *
 * STORY 7.10 — `x-inflozo-harness-promoted: on` hands the editor custom settings as Theme settings would store them: the
 * fixture ring section's Show icons (a switch), its Heading (a rich text) and its Picture, the Style Pack's accent, and
 * (Story 7.10's review) the site header's Sign in, so a site-wide ask and a replacing placement meet one too;
 * so `pnpm keyboard` walks the "In Ghost" tags, P0-1's lock pill, the delete ask, the park note and the pack-switch ask
 * with no database. Without it, none: every promote action is drawn, linking to the harness project's Theme settings.
 * `x-inflozo-harness-promoted: full` stores as many rows as the user's cap allows, each bound to a section no doc holds, so
 * every promote action meets the cap greyed (nothing here is "In Ghost").
 *
 * STORY 7.13 — `x-inflozo-harness-cards: malformed` opens on a stored card record `read.ts`' door refuses (a divider glyph
 * the icon set does not draw), so the Editor cards journey meets the malformed line once and every card on Ghost's defaults.
 *
 * STORY 7.16c (DW-363) — `x-inflozo-harness-routes: on` gives the project two Routes Manager templates and the routing that
 * shows them, as `read.ts` hands them: a COLLECTION `/harness-list/` (Primary tag `tools`, its own `limit: 3`) naming
 * `custom-harness-list.hbs`, which holds A17 #1 — LISTED, so the rule below designates it the main feed and Home lists only the
 * posts no collection owns — and a STATIC ROUTE `/harness-landing/` naming `custom-harness-landing.hbs`, which holds A22 #1
 * alone, so 7.16b's gone-template move and its routed D5f have a template to meet in CI. Without it, no template and no route.
 *
 * STORY 7.18a — `x-inflozo-harness-ship: <shape>` hands Ship it a site to ship to (`ShipState`, as `read.ts`' `shipStateOf`
 * builds it): `full` a connected Ghost 6 site never shipped to (v1, "your current theme"), `shipped` the same site at v3 with
 * v2 live (the bar reads "Ship update"), `live` the same with THIS project's theme the one live on the site (`liveHere`, so
 * R-264 greys Deploy only), `preview` a Preview-only one (B15's words, no Run checks). Without it, NO SITE — the harness
 * links none — so Destination says so and links to Sites. The deploy route itself is never reached here: every wizard
 * journey answers it with canned job states through `page.route`. And `x-inflozo-harness-routes: negated` is the routing
 * above with its collection's condition turned round (Primary tag NOT `tools`), the one shape whose collection OWNS a post
 * with no primary tag but does not LIST it — so R-260's Pre-flight row has posts to name (`unlistedPosts`).
 *
 * STORY 7.18b — the same header's two more shapes: `refused`, a site a refused upload marked Preview-only (R-270's line and Run
 * checks), and `unlinked`, no site linked with three to choose from (Choose a site); every shape but none carries the picker's
 * rows (`HARNESS_SITES`: one another project holds, one set to German). The switch itself is `actions.ts`' `harnessSwitch`
 * (`x-inflozo-harness-switch: gone` refuses it, `confirm-held` asks the move's confirm again, `busy` answers Story 7.25's
 * running sentence — the chosen site's lock held past its wait). `x-inflozo-harness-preflight:
 * all` makes the project Arabic, acknowledged, on Ghost 5.40, and `x-inflozo-harness-picks: <n>` plants a second post grid
 * hand-picked n deep — so a canned Pre-flight meets every warning row.
 *
 * STORY 7.18c — two more: `sites-failed`, `full` with its sites unread (`sites: null`, DW-381 — the picker's R-276 sentence),
 * and `sites-failed-unlinked`, the same on a project with no site (Choose a site still offered, so the sentence is reachable).
 *
 * STORY 7.19 — and `first`: `full` as a FIRST deploy to the site (`firstDeploy: true`, no token, no decline), so the wizard
 * offers the Safety net (D1b/D1c). Every other shape is not a first deploy, so `full` stays the four-step control. Add token
 * is `actions.ts`' `harnessAddToken`: `x-inflozo-harness-token: ok` keeps the token, `role` answers an Editor's, `unknown`
 * Ghost's 401 and `integration` the integration key's 404 — each as `addStaffToken`'s code through `tokenRefusal`, so the
 * journeys read the sentences the app says. Not now is `harnessDecline` (recorded, nothing written; under
 * `x-inflozo-harness-decline: fail` the write that did not land, so a journey holds that the deploy goes on).
 * Its review adds `x-inflozo-harness-autosave: on`: autosave on, so the timer's tick is a journey's to see (R-275's no-tick).
 *
 * STORY 7.20a — the Backup step. Every shape's site has its Backup CONFIRMED (and is self-hosted), so no journey before 7.20a's
 * meets it; `x-inflozo-harness-backup: self | pro | unknown` makes it OWED on a site of that host (one card on every host since R-283 — the sub line names it), and
 * `x-inflozo-harness-token: held` gives a `first` site a stored Staff Access Token (no Safety net, the Theme row's Download).
 * The gate's three actions are `actions.ts`' `harnessConfirm` (recorded, nothing written), `harnessRoutes` (a fixture file) and
 * `harnessTheme`, which answers by `x-inflozo-harness-snapshot`: `ok` a snapshot row's id (the browser then follows Story 2.5's
 * route, which a journey answers), `marked` the "Inflozo's own" sentence, `refused` and `failed` the row's failure sentence for
 * a 403 and a 502. The SHIP's capture is the deploy route's, which the harness never reaches: each wizard journey answers its
 * `snapshotting` and its B12b views through `page.route`, as every other stage.
 *
 * STORY 7.21 — `x-inflozo-harness-drift: found | clean | reading | unverified-<cause> | declined` names the drift check a journey
 * meets (D3a, D3c, the running row, D3b for each of `lib/drift.ts`' causes). The check is the deploy route's, which the harness never
 * reaches: the journey's fake route reads the same value and answers the job with that `stage_timings.drift` record — refusing a
 * `ship` without `overwrite` with a 409 while it is `found`, as the real route does — and answers D3a's live copy with the signed
 * URL's own answer, a tiny zip as an attachment (a 303 `route.fulfill` answers is followed past `page.route`). Here, `declined` alone changes the page: the site's Not now is recorded (`withDrift`), so a missing token reads as the
 * decline's words, with no Add token. Use it on a `shipped` site (a deploy after the first); the real Ghost, the real bucket and the
 * real column are walk step 119's and §90's.
 *
 * STORY 7.22 — `x-inflozo-harness-history: empty | free | free-full | pro-full | two-sites | fail | gone | pin-fails` names the History drawer's canned
 * read, answered by `actions.ts`' `harnessHistory` and `harnessPin` through the editor's two seams (the route is never reached here):
 * `free-full` and `pro-full` refuse a pin at N−1 as `pin_version` does. And `x-inflozo-harness-drift: found-unkept` is one more of
 * 7.21's journey-side values: the fake deploy route answers D3a's record with `kept: false` (DW-396), so D3a draws no Download. The
 * real list, the real cap and the real prune are walk step 120's and the RLS gate's.
 *
 * STORY 7.23a — the same header gains `rollback | uploaded | refused | elsewhere | busy | disconnected | rollback-gone`: `rollback` five versions with their
 * Changed lines and Roll backs (v5 live, v4 the undo, v2 pinned, v1 dropping a setting), `uploaded` D2d's v3 with Re-activate,
 * `refused`, `busy` and `disconnected` the `rollback` list whose put-back Ghost's check refuses (422), a ship holds or a
 * disconnected site refuses (409), `rollback-gone` the `rollback` list with v4 pruned since it was read (404), and `elsewhere`
 * another site's live row with no Roll back. `actions.ts`' `harnessAct` answers each put-back through the editor's `historyAct`
 * seam; 7.22's values carry no action, so 7.22's journeys walk the drawer as 7.22 drew it.
 *
 * R-291 — `x-inflozo-harness-check: clean | found | found-unkept | unverified | none | fail | busy | gone` names the answer of the
 * check a Roll back's confirm sends first (`actions.ts`' `harnessCheck`, the editor's `historyCheck` seam): with no header, D3c's
 * pass since the list's newest accepted version, so every journey's Roll back works as before. The real check is
 * `put-back.test.ts`' and walk step 121's.
 *
 * STORY 7.23b — the history header gains `original | original-restored | original-unversioned | original-empty`: D2a's
 * original-theme row (the linked site's saved `casper 5.9.4`, or the name alone) over v2 live and v1, over the same list after a
 * restore (v2 D2d's row, nothing live), or over nothing shipped. `x-inflozo-harness-restore: live | uploaded | refused | gone |
 * disconnected | busy` names Restore original's answer (`actions.ts`' `harnessRestore`, the editor's `historyRestore` seam); no
 * header is `live`. The real restore is `put-back.test.ts`' and walk step 122's.
 *
 * STORY 7.23c — the phone's Deploy history card reads the same header through the gate (`Editor` hands the notice the same seams):
 * `rollback` (Live v5, the undo v4), `free` and `two-sites` (Live v3 and no undo — 7.22's rows carry no action), `elsewhere` (Live v3, the undo
 * v1 past another site's v2), `uploaded` and `original-restored` (nothing live), `empty` or none (nothing shipped), `fail` (the read
 * that failed), and four values of its own: `first` (v1 live alone — the header, no row), `unlinked` (two versions, no linked
 * site), `rolled-back` (`rollback` after its Roll back to v4: Live v4, the undo v5 — the way forward) and `long` (v11 live, the undo
 * v10 — the widest row). Its Roll back's check
 * and put-back answer by `x-inflozo-harness-check` and this header as the drawer's do.
 *
 * STORY 7.24 — every ship shape carries `newTheme` (true on every shape but `shipped` and `live`, which have uploaded: D1a's
 * "Theme to be created" box and "new theme · v1" chip; those two keep 7.18a's "Theme" row) and `suffixedFrom: null`; `first`
 * adds D1a's "first deploy" pill (its `firstDeploy`). And one more shape, `taken`: `full` named `inflozo-pilot-sections-2`
 * because another Inflozo project holds `inflozo-pilot-sections` on the site (`suffixedFrom`), so Destination says why. Its review
 * made `unlinked` and `preview` first deploys as production counts them, so the pill's guard (only beside a theme row) is tested.
 *
 * STORY 7.27a — every ship shape carries `updates: null` but one more, `updates`: `shipped` (v2 live) whose baseline was built from
 * release 1 with Three Up on it, so the real changelog's later releases are pending (`updatesFor`, the server's own rows) — the
 * wizard's Updates step (B14b) shows between Destination and Check. A Run checks the route refuses for consent (409) is the
 * journey's to answer through `page.route`, as every other answer of the deploy route.
 *
 * STORY 7.27c — and `compat`: `shipped` whose baseline was built from the newest release with Three Up on it and a fingerprint equal
 * to the project's now, under a HANDED changelog with one release more whose only entry is a compatibility fix on Three Up
 * (`HARNESS_FIX_LOG`, `lib/harness.ts` — no real fix exists, R-304): the rows are `compatOn`'s own, `compat: true`, so the wizard
 * shows no Updates step and names the fix on Destination, and a session reading along (`x-inflozo-harness-lock: reader`) opens
 * the wizard rather than D8g. The route that judges it again is never reached here; the real one is walk step 129's.
 *
 * STORY 7.27b — `x-inflozo-harness-fallback: on` plants on Home a section "Grid" stored with a design id the library does not hold
 * (`a17/99`, Per row Two — an older app's rollback could leave one), and hands Home through the server's own door, `resolveDoc`:
 * the editor opens on the nearest design (Three Up) with the old values parked under the old id, and `fallbacks` gives Layers its
 * note on every canvas, as `read.ts` hands them.
 *
 * STORY 7.30 — `x-inflozo-harness-binding: open | one | done` plants FR-I6's checklist of the project's live deploy
 * (`HARNESS_BINDING_DEPLOY`), as `read.ts` hands it: Long Read and Landing, both unticked, Long Read alone ticked, or both — so the
 * switcher's "Template checklist" row, its count and its dialog are walked with no database. It needs a ship shape with a site
 * (`x-inflozo-harness-ship`), whose address the card's "Open Ghost pages" names. Without it, none: no row. B19's two writes are
 * `actions.ts`' `harnessMark` and `harnessSaw`, through the editor's seams.
 *
 * STORY 8.2 — `x-inflozo-harness-image: read | unread` saves an uploaded image into the fixture section's picture: the project as it is
 * reopened, with the image's row read by the server (`images`, as `read.ts` hands it), or with that read failed (no `images` at all).
 *
 * STORY 8.3 — `x-inflozo-harness-room: <free|pro> <bytes used>` is the image space the signed-in layout would hand the editor's
 * picker (`lib/harness.ts`); none, a space unread.
 *
 * STORY 5.24d — THE MAIN FEED IS THE RULE'S, NOT THE HARNESS'S (DW-257): every doc leaves through `read.ts`'s
 * `designateAll`, the server door the editor's real read uses, and no instance is flagged here — so the post grid becomes
 * Home's main feed because the rule picks it, and a no-op door turns the main-feed journeys red. And THE SIGNED-IN USER
 * (DW-285): the harness sits outside the shell, so it hands a fixture user through the shell's own provider, and the
 * phone notice draws the avatar the deployed walk reads.
 */

export const metadata: Metadata = { title: 'Editor harness — Inflozo', robots: { index: false, follow: false } }

/** the most sections `x-inflozo-harness-home` may ask for — a ceiling on a request, not a count anything is measured on */
const LONG_HOME_MAX = 400

const instanceOf = (entry: SectionRegistryEntry) => ({
  instanceId: randomUUID(),
  layerName: `${entry.category.toUpperCase()} — ${entry.name}`,
  designId: entry.id,
  content: defaultContent(entry.contentSchema),
  controls: {},
  data: {},
  darkOverrides: {},
})

/** Through AD-27's ONE schema, exactly as `read.ts` and the seed do — so every field a later story defaults is
 *  defaulted here too (`isMainFeed` among them: `designateAll` below is what flags the main feed), and a fixture the real
 *  editor could not have stored throws at the harness rather than in the browser. */
const docOf = (key: string, entries: SectionRegistryEntry[], override = false, remember?: SectionRegistryEntry, idle = false): ProjectDoc =>
  // Story 7.4 (review, 2026-10-08) — `x-inflozo-harness-override: on`: the FIRST section opens with a Background set to
  // Contrast in Dark already STORED, so the keyboard gate reads the hook off the paint itself, before any control is
  // touched — and, under `x-inflozo-harness-dark: off` as well, reads that a Light-only project paints none (AD-30).
  // Story 9.1a (R-344) — `x-inflozo-harness-override: remembered`: the FIRST section keeps, for `remember` (another design of
  // its category), a Background in Dark it is not wearing — an override only REMEMBERED, as `[` or `]` leaves one (R-205)
  // The review of 9.1a — `x-inflozo-harness-override: idle`: the FIRST section holds a LIVE Background in Dark its design does
  // not offer (Contrast, on Rail), so nothing is in force and nothing is remembered, and Clear still has a key to remove
  parseDoc({ schemaVersion: 1, instances: entries.map((e, n) => ({
    ...instanceOf(e),
    ...((override || idle) && n === 0 ? { darkOverrides: { bg: 'contrast' } } : {}),
    ...(remember !== undefined && n === 0 ? { parkedControls: { [remember.id]: { controls: {}, darkOverrides: { bg: remember.universals.bg?.values?.at(-1) ?? 'surface' } } } } : {}),
  })) }, key)

/** Story 8.2 — what `server/asset-list.ts` answers for it */
const HARNESS_IMAGE = { id: '00000000-0000-4000-8000-00000000e009', display_name: 'saved.jpg', bytes: 1000, mime: 'image/webp', hash: '09'.repeat(32), w: 900, renditions: ['400', '800', 'original'] }

/** Story 5.20 — another tab's lock, just beaten: the reader's side of B5a, for R-192's walk */
const READER_LOCK: EditorData['lock'] = {
  holderSessionId: 'harness-another-tab',
  generation: 1,
  unsyncedEdits: 0,
  ageMs: 0,
  nudgeRequestedBy: null,
  nudgeAgeMs: null,
  request: null,
}

export default async function EditorHarness({ children }: { children: ReactNode }) {
  if (!HARNESS) notFound()
  const asked = await headers()
  const siteAsked = asked.get('x-inflozo-harness-site')
  const readingAlong = asked.get('x-inflozo-harness-lock') === 'reader'
  const standing = asked.get('x-inflozo-harness-stand-ins') === 'on'
  const overriding = asked.get('x-inflozo-harness-override') === 'on'
  const remembering = asked.get('x-inflozo-harness-override') === 'remembered'
  const idling = asked.get('x-inflozo-harness-override') === 'idle'

  const ring = samples()
  const entries = Object.fromEntries([
    ...pilotIds().filter(isPlaceable).map((id) => [id, pilot(id)] as const),
    ...ring.map((e) => [e.id, e] as const),
    // Story 5.20 — the stand-in paywalls: never placed (they are treatments), so `compiling` below never picks one up
    ...paywallSamples().map((e) => [e.id, e] as const),
    // Story 5.24e — the stand-ins, when asked for: after the pilots, so the footer is placed last
    ...(standing ? standIns().map((e) => [e.id, e] as const) : []),
  ])
  const placed = Object.values(entries).filter((e) => isPlaceable(e.id))
  const compiling = (file: string) => placed.filter((e) => e.compileTarget.includes(file))
  // the fixture ring rides with them: its designs compile to `home.hbs`, so `compiling` picks up the first of
  // the three and the journey has a section whose `[` and `]` really move
  const home = compiling(CANVASES.home.file).filter((e) => !ring.slice(1).some((r) => r.id === e.id))
  // Story 5.23a — the long Home, when asked for: n sections cycling the same designs in the same order
  // bounded (review, 2026-09-28): a header is a request, and one asking for millions of sections would have this process
  // build them — ten long Homes is more than any gate asks for, and a bigger figure is a mistake, refused
  const cycled = Number(asked.get('x-inflozo-harness-home'))
  if (Number.isFinite(cycled) && cycled > LONG_HOME_MAX) throw new Error(`x-inflozo-harness-home asks for ${cycled} sections; the harness builds at most ${LONG_HOME_MAX}`)
  const homeShown = Number.isInteger(cycled) && cycled > 0 && home.length > 0 ? Array.from({ length: cycled }, (_, n) => home[n % home.length]!) : home
  // Story 7.18b — `x-inflozo-harness-picks: <n>`: a SECOND post grid on Home, hand-picked n posts deep (a secondary feed's
  // stored picks, ids in Ghost's shape), so Pre-flight's picks row has a page past P0·5's 25 to name; bounded like the long Home
  const picksAsked = Number(asked.get('x-inflozo-harness-picks'))
  if (Number.isFinite(picksAsked) && picksAsked > LONG_HOME_MAX) throw new Error(`x-inflozo-harness-picks asks for ${picksAsked} picks; the harness plants at most ${LONG_HOME_MAX}`)
  const grid = entries['a17/1']
  const picked = Number.isInteger(picksAsked) && picksAsked > 0 && grid !== undefined
    ? { ...instanceOf(grid), layerName: 'Hand-picked grid', data: { posts: { source: 'picked', picks: Array.from({ length: picksAsked }, (_, i) => ({ id: (i + 1).toString(16).padStart(24, 'a'), title: `Pick ${i + 1}` })) } } }
    : null

  const homeDoc = docOf(templateKeyOf('home'), homeShown, overriding)
  const homeStored = picked === null ? homeDoc : parseDoc({ ...homeDoc, instances: [...homeDoc.instances, picked] }, templateKeyOf('home'))
  // Story 7.27b — the planted Grid, and Home resolved as `read.ts` resolves a stored doc
  const fallen = asked.get('x-inflozo-harness-fallback') === 'on' && grid !== undefined
    ? resolveDoc(templateKeyOf('home'), parseDoc({ ...homeStored, instances: [...homeStored.instances, { ...instanceOf(grid), layerName: 'Grid', designId: 'a17/99', controls: { 'per-row': 'two' } }] }, templateKeyOf('home')), entries, () => Object.keys(entries))
    : null

  // Story 7.16c — the two Routes Manager templates and their routing, when asked for (DW-363)
  const routesAsked = asked.get('x-inflozo-harness-routes')
  const routing = routesAsked === 'on' ? HARNESS_ROUTES : routesAsked === 'negated' ? NEGATED_ROUTES : null
  const routeTemplates = routing === null ? [] : HARNESS_TEMPLATES.map((t) => ({ ...t, canvas: routeCanvasOf(t.file) as RouteCanvas }))
  const docs = designateAll(
    {
      // Story 9.1a — a site has one header: since A1 holds a ring (Rail · Centre Nav), the site doc places each category's FIRST
      // design alone, and the others are reached by `[` and `]` on it — the swap the journey walks on a shipped category
      [SITE.key]: (() => {
        const site = compiling(SITE.file).filter((e, i, all) => all.findIndex((x) => x.category === e.category) === i)
        // R-344's fixture: the header's ring partner, the design `]` reaches
        const partner = remembering ? compiling(SITE.file).find((e) => e.category === site[0]?.category && e.id !== site[0]?.id) : undefined
        return docOf(SITE.key, site, false, partner, idling)
      })(),
      [templateKeyOf('home')]: fallen?.doc ?? homeStored,
      // …and, under the same header, a Tag canvas of its own (the designs that compile to `tag.hbs`), so the gate can walk a
      // Tag page 2 that FOLLOWS page 1 — the DW-331 defect's own page. Without the header the Tag canvas stays as it was.
      ...(overriding ? { [templateKeyOf('tag')]: docOf(templateKeyOf('tag'), compiling(CANVASES.tag.file)) } : {}),
      // Story 7.16c — each template's one design, unflagged: the main-feed rule designates the listed one's feed itself
      ...Object.fromEntries(routeTemplates.map((t) => [templateKeyOf(t.canvas), docOf(templateKeyOf(t.canvas), [entries[t.design] as SectionRegistryEntry])])),
    },
    (id) => entries[id],
    listsOf(routing),
  )

  // Story 6.4 — the project's stored `style_pack`, as the column would hold it for the pack header
  const packAsked = asked.get('x-inflozo-harness-pack')
  const choices = packChoices()
  // Story 7.10 — the fixture ring's section on Home, and the settings promoted from it under the header (the accent at
  // Paper's own light accent, read from the pack — the harness writes no colour)
  const ringOnHome = docs[templateKeyOf('home')]?.instances.find((i) => i.designId === ring[0]?.id)
  // Story 8.2 — the uploaded image, by header (above)
  const imageAsked = asked.get('x-inflozo-harness-image')
  if (imageAsked !== null && ringOnHome !== undefined) ringOnHome.content.picture = HARNESS_IMAGE.id
  // Story 7.10's review — and the site header's Sign in, so the site-wide confirm and a placement that replaces the header
  // meet a promoted setting too
  const header = docs[SITE.key]?.instances.find((i) => i.designId === 'a1/1')
  // Story 9.1a's review — `x-inflozo-harness-dark-toggle: on`: Rail with the visitor's Dark mode switch STORED on, so a Light-only
  // project (`x-inflozo-harness-dark: off`) is seen to stamp it off on every path, a restamp in place included. And
  // `x-inflozo-harness-nav: orphan`: two stored drop-down links, one under About (in the sample's navigation) and one under an
  // item that has left it, so the panel's orphan sentence is drawn from a real stored child
  if (header !== undefined && asked.get('x-inflozo-harness-dark-toggle') === 'on') header.controls['dark-toggle'] = 'on'
  if (header !== undefined && asked.get('x-inflozo-harness-nav') === 'orphan') {
    const child = (parent: string, parentLabel: string, label: string) => ({ parent, parentLabel, label, url: { href: '/' }, description: '', children: [] })
    header.content.children = [child('/about/', 'About', 'Team'), child('/gone/', 'Field Notes', 'Kept')]
  }
  const promotedAsked = asked.get('x-inflozo-harness-promoted')
  const settings = promotedAsked === 'full' ? atCap()
    : promotedAsked === 'on' && ringOnHome !== undefined ? promotedFrom(ringOnHome.instanceId, (choices.find((c) => c.id === 'paper') ?? choices[0]!).record.light.accent, header?.instanceId) : []
  const stylePack = packAsked === 'custom-1' ? { preset: 'custom-1', packs: { 'custom-1': harnessPack(choices) } } : { preset: packAsked }

  const data: EditorData = {
    docs,
    entries,
    // Story 5.19 — the project's posts per page, as `read.ts` hands it: derived from the sample, which is also `read.ts`'s
    // own fallback, never written down (review, 2026-09-25)
    postsPerPage: orbitWeekly.postsPerPage(),
    memberVisibility: Object.fromEntries(placed.map((e) => [e.id, carriesMemberVisibility(e.id)])),
    pool: imagePool(),
    ...(imageAsked === 'read' ? { images: [HARNESS_IMAGE] } : {}),
    // both halves of the map are walked: the sun is drawn, so `.` has something to press (R-135's other arm is the
    // deployed walk's, on a real Light-only project). Story 5.22: a FOURTH header (`x-inflozo-harness-dark: off`) opens a
    // Light-only project, so the journey proves ⋯ carries no dark row where the bar carries no sun (UX-DR3)
    darkEnabled: asked.get('x-inflozo-harness-dark') !== 'off',
    revision: 0,
    // IndexedDB is per ORIGIN, so the harness names its own database and never collides with a real session's
    userId: 'harness',
    // the review of 7.18c: `x-inflozo-harness-autosave: on` turns the 3-minute timer on, so a journey can prove what it sends
    autosave: asked.get('x-inflozo-harness-autosave') === 'on',
    links: linkResources(),
    timezone: orbitWeekly.site().timezone,
    plan: 'free',
    canvases: [...canvasesOf(), ...routeTemplates.map((t) => t.canvas)],
    // Story 7.16c — the templates as `read.ts` hands them, each with the paths that show it, and the routing itself
    templates: routeTemplates.map(({ canvas, name, file }) => ({ canvas, name, paths: routing === null ? [] : pathsUsing(routing, file) })),
    routes: routing,
    synthesized: [],
    defaults: {},
    dropped: {},
    // Story 5.13 — no stored preview subject, so every canvas resolves to its fixture. The harness proves the
    // keyboard wiring (R-146) and the subject binds no key, so there is nothing here for it to press.
    subjects: {},
    // Story 5.14 — no canvas has been looked at yet, so View as's menu dots every other visitor (R-169). The record's write fails here
    // (there is no database), which is the matrix's "Save refused" row: logged, never said, and the canvas unaffected.
    viewed: {},
    // Story 5.17 — NOBODY HOLDS THE LOCK, so the harness opens as the holder and every journey keeps its keys. Its
    // own `acquire` on mount reaches no database and answers nothing, which the client reads as "the server was not
    // reached": the state it opened with stands, and nothing about the lock is on screen (`lib/lock-client.ts`).
    lock: readingAlong ? READER_LOCK : null,
    // Story 5.18 — NO LINKED SITE, so the harness is the unlinked path — the story's control: the pill says "Sample
    // content" with no SOURCE group, and not one Content API request is made (`pnpm keyboard` walks exactly today's editor)
    // Story 5.20 — unless the members-off walk asks for its site by header (above), or Story 5.21's the surfaces one, or
    // DW-279's the surfaces-later one (`sites.ts`)
    // the review of 5.24e — `surfaces-gone` is the surfaces site whose re-read answers NEITHER surface (`actions.ts`), and
    // `ghost-5` a site on Ghost 5 (DW-273)
    site:
      siteAsked === 'members-off' ? MEMBERS_OFF_SITE
      : siteAsked === 'surfaces' || siteAsked === 'surfaces-gone' ? SURFACES_SITE
      : siteAsked === 'surfaces-later' ? SURFACES_LATER_SITE
      : siteAsked === 'ghost-5' ? GHOST_5_SITE
      // Story 9.1a — a site on Ghost 6, whose menu nests Ghost's + and - (R-111); every other harness site names no version
      : siteAsked === 'ghost-6' ? GHOST_6_SITE
      : siteAsked === 'ghost-6.4' ? GHOST_6_EARLY_SITE
      : null,
    // Story 6.2 — a fresh project's pack, Paper, as `defaultStylePack` writes it; Story 6.3 — or the one the header names;
    // Story 6.4 — or the fixture pack the project made, read as `read.ts` reads the column
    preset: packIdOf(stylePack),
    ownPacks: ownPacksOf(stylePack),
    packs: choices,
    pairings: pairingChoices(),
    pairingFaces: pairingGlyphFacesCss('/app/harness/canvas'),
    siteAccent: siteAsked === null ? null : hexOf(orbitWeekly.site().accent_color),
    settings,
    // Story 7.13 — `x-inflozo-harness-cards: malformed` plants a stored record the icon set refuses (a divider glyph Tabler
    // does not draw, grammatical so only the set can refuse it), read by `read.ts`' own door, so `pnpm keyboard` meets
    // the malformed line; without it, no card is designed
    ...(await storedCards(asked.get('x-inflozo-harness-cards') === 'malformed' ? { divider: { glyph: 'on', icon: 'zz-no-such-icon' } } : null)),
    // Story 7.18a — the site Ship it ships to, by header (above), and the templates Checking's pass line names, from the
    // harness's own library as `read.ts` derives them
    ship: withDrift(withBackup(withPreflight(await shipOf(asked.get('x-inflozo-harness-ship'), requiredTemplates((id) => entries[id])), asked.get('x-inflozo-harness-preflight')), asked.get('x-inflozo-harness-backup'), asked.get('x-inflozo-harness-token')), asked.get('x-inflozo-harness-drift')),
    // Story 7.27b — the planted Grid's fallback, as `read.ts` hands it
    ...(fallen === null ? {} : { fallbacks: fallen.fallbacks }),
    // Story 7.30 — the live deploy's checklist, by header (above)
    binding: bindingPlanted(asked.get('x-inflozo-harness-binding')),
  }

  // `canvasSrc` is the harness's own path: the app's `/canvas` keeps its session guard rather than having it
  // bypassed. It carries the build the same way the app's does (the owner's ruling of 2026-09-20) so the two differ
  // in the guard alone — `lib/canvas.ts` owns the token, and the route decides what may be kept.
  return (
    <>
      {/* Story 6.2 — the pack cells' faces, as the signed-in layout declares them, from the harness's own canvas route */}
      <style data-pack-faces>{packFacesCss('/app/harness/canvas')}</style>
      <RoomProvider owner={HARNESS_USER.id} room={harnessRoom(asked.get('x-inflozo-harness-room'))}>
      <ShellUserContext value={HARNESS_USER}>
        <Editor project={HARNESS_PROJECT} canvasSrc={harnessCanvasSrc()} canvasBase={HARNESS_BASE} reread={harnessReread} switchTo={harnessSwitch} addToken={harnessAddToken} decline={harnessDecline} backupConfirm={harnessConfirm} themeDownload={harnessTheme} routesDownload={harnessRoutes} historyRead={harnessHistory} historyPin={harnessPin} historyAct={harnessAct} historyCheck={harnessCheck} historyRestore={harnessRestore} bindingMark={harnessMark} bindingSaw={harnessSaw} {...data} />
      </ShellUserContext>
      </RoomProvider>
      {children}
    </>
  )
}

/** Story 7.30 — `x-inflozo-harness-binding`'s checklist, through `read.ts`' own `bindingOf`: two unrouted templates in compile order,
 *  none, the first, or both ticked */
function bindingPlanted(shape: string | null): Binding | null {
  const files = ['custom-long-read.hbs', 'custom-landing.hbs']
  const ticked = shape === 'done' ? files : shape === 'one' ? files.slice(0, 1) : shape === 'open' ? [] : null
  if (ticked === null) return null
  return bindingOf(HARNESS_BINDING_DEPLOY, files, files.map((filename) => ({ filename, marked_done_at: ticked.includes(filename) ? '2026-12-01T10:00:00.000Z' : null })))
}

/** Story 6.4 — the fixture pack the project made: Paper's record, renamed, wearing Ocean's light accent with Ocean's own
 *  words on it, so the pair holds 4.5:1 as Ocean's does — colours of the library's, so this file names none
 *  (`tokens.test.ts`) */
function harnessPack(choices: readonly { id: string; record: PackRecord }[]): PackRecord {
  const of = (id: string) => (choices.find((c) => c.id === id) ?? choices[0]!).record
  const paper = of('paper')
  const ocean = of('ocean').light
  return { ...paper, name: 'Harness Pack', light: { ...paper.light, accent: ocean.accent, onAccent: ocean.onAccent } }
}

/** Story 7.10 — the rows Theme settings would have stored after promoting the fixture ring section's Show icons, Heading and
 *  Picture and the accent (keys as the Promote form makes them; nothing deployed, so no key is frozen) */
function promotedFrom(instanceId: string, accent: string, header: string | undefined): EditorData['settings'] {
  const row = (n: number, key: string, type: 'boolean' | 'text' | 'image' | 'color', bound_to: Record<string, unknown>, default_value: string | null) => ({
    id: `00000000-0000-4000-8000-00000000071${n}`, key, label: ghostName(key), type, options: null,
    default_value, group_name: 'homepage' as const, visibility_condition: null, bound_to, position: n, frozen_at: null,
  })
  return [
    row(1, 'show_icons', 'boolean', { kind: 'control', instanceId, controlKey: 'icons' }, 'true'),
    row(2, 'heading', 'text', { kind: 'prop', instanceId, path: 'heading' }, 'Seven links, checked by hand'),
    row(3, 'picture', 'image', { kind: 'prop', instanceId, path: 'picture' }, null),
    row(4, 'accent_colour', 'color', { kind: 'token', token: 'accent' }, accent),
    ...(header === undefined ? [] : [{ ...row(5, 'sign_in', 'boolean', { kind: 'control', instanceId: header, controlKey: 'sign-in' }, 'true'), group_name: 'site_wide' as const }]),
  ]
}

/** Story 7.10 — a project at its cap: as many switches as the user may promote, each bound to a section no doc holds */
function atCap(): EditorData['settings'] {
  return Array.from({ length: USER_SETTING_CAP }, (_, n) => ({
    id: `00000000-0000-4000-8000-0000000072${String(n).padStart(2, '0')}`, key: `filler_${n + 1}`, label: `Filler ${n + 1}`, type: 'boolean' as const,
    options: null, default_value: 'true', group_name: 'homepage' as const, visibility_condition: null,
    bound_to: { kind: 'control', instanceId: 'gone0000', controlKey: 'icons' }, position: n + 1, frozen_at: null,
  }))
}

/** Story 7.16c (DW-363) — the harness project's two Routes Manager templates, each with the one design it holds */
const HARNESS_TEMPLATES = [
  { file: 'custom-harness-list.hbs', name: 'Harness List', design: 'a17/1' },
  { file: 'custom-harness-landing.hbs', name: 'Harness Landing', design: 'a22/1' },
] as const
/** …and the routing that shows them: a collection of the posts whose Primary tag is `tools`, three to a page, and a static
 *  route — the stored config's own shape, as `parseRoutesConfig` reads it */
const HARNESS_ROUTES: RoutesConfig = {
  collections: [{ path: '/harness-list/', filter: { match: 'all', conditions: [{ field: 'primary_tag', op: 'any', values: ['tools'] }] }, template: 'custom-harness-list.hbs', limit: 3 }],
  routes: [{ path: '/harness-landing/', template: 'custom-harness-landing.hbs' }],
  taxonomies: { ...DEFAULT_TAXONOMIES },
}

/** Story 7.18a — Ship it's state for `x-inflozo-harness-ship` (none, `full`, `shipped`, `live`, `preview`): the site at the
 *  harness's own unanswering address (`sites.ts`), so View site names it and nothing is reached. `shipped` has uploaded
 *  before and the site shows another theme (Deploy only free); `live` is R-264 (a)'s case — this project's theme is the one
 *  live on the site, so Deploy only is greyed */
async function shipOf(shape: string | null, required: readonly string[]): Promise<ShipState> {
  // Story 7.20a — confirmed and self-hosted on every shape: the Backup step is `withBackup`'s, by its own header
  const site = { id: HARNESS_SITES.linked, host: 'harness.example', url: 'https://127.0.0.1:9', version: '6.58.0', source: null, locale: 'en', staff: false, declined: false, backupConfirmed: true, hosting: 'self' as const }
  // Story 7.18b — the picker's rows: the linked site, one another project holds (Question 1's confirm) and one set to German
  // (FR-Q6's) — none at all with no header, so Destination offers Go to Sites alone
  const sites: ShipState['sites'] = [
    { id: site.id, title: 'Harness', host: site.host, url: site.url, capability: shape === 'preview' || shape === 'refused' ? 'preview_only' : 'full', source: shape === 'refused' ? 'deploy_error' : null, locale: 'en', heldBy: null },
    { id: HARNESS_SITES.held, title: 'Field Notes site', host: 'held.harness.example', url: 'https://127.0.0.1:9', capability: 'full', source: null, locale: 'en', heldBy: { id: HARNESS_SITES.holder, name: 'Field Notes' } },
    { id: HARNESS_SITES.german, title: 'Feldnotizen', host: 'de.harness.example', url: 'https://127.0.0.1:9', capability: 'full', source: null, locale: 'de', heldBy: null },
  ]
  // Story 7.19 — every shape but `first` is NOT a first deploy (`firstDeploy: false`), so no journey before 7.19's meets the
  // Safety net; `first` is `full` on a site no project has uploaded to, with no token and no recorded decline — offered
  // Story 7.24 — a first ship to the site on every shape but the two that have uploaded (`newTheme`), never suffixed but `taken`.
  // Its review (2026-11-27): `unlinked` and `preview` are first deploys too, as production counts them (no binding to the site), so
  // the pill's guard — only where the theme row shows — is met; neither draws Run checks, so neither meets the Safety net
  const named = themeNameOf('pilot-sections')
  const base = { themeName: named, required: [...required], language: 'en', rtlAckAt: null, overridden: false, sites, firstDeploy: false, newTheme: true, suffixedFrom: null, updates: null }
  if (shape === 'taken') return { ...base, themeName: `${named}-2`, suffixedFrom: named, linkedSiteId: site.id, site: { ...site, capability: 'full' }, n: 1, prev: null, shipped: false, liveHere: false }
  if (shape === 'first') return { ...base, linkedSiteId: site.id, site: { ...site, capability: 'full' }, n: 1, prev: null, shipped: false, liveHere: false, firstDeploy: true }
  if (shape === 'shipped' || shape === 'live') return { ...base, linkedSiteId: site.id, site: { ...site, capability: 'full' }, n: 3, prev: 2, shipped: true, liveHere: shape === 'live', newTheme: false }
  // Story 7.27a — `shipped`, its baseline built from release 1 with Three Up on Home: the changelog since is pending
  if (shape === 'updates') return { ...base, linkedSiteId: site.id, site: { ...site, capability: 'full' }, n: 3, prev: 2, shipped: true, liveHere: false, newTheme: false, updates: updatesFor({ since: 1, manifest: [{ sectionId: 'harness', designId: 'a17/1', template: 'index.hbs' }], preset: 'paper' }) }
  // Story 7.27c — `shipped`, its baseline at the newest release with Three Up on it and the project's fingerprint unchanged, under a
  // handed changelog whose one release more is a compatibility fix on Three Up: `compatOn`'s own rows, `compat: true`
  if (shape === 'compat') {
    const baseline = { library_version: String(HARNESS_FIX_LOG.releases.length - 1), variant_manifest: [{ sectionId: 'harness', designId: 'a17/1', template: 'index.hbs' }], edits_sha256: 'harness' }
    return { ...base, linkedSiteId: site.id, site: { ...site, capability: 'full' }, n: 3, prev: 2, shipped: true, liveHere: false, newTheme: false, updates: await compatOn({ connected: true, baseline, preset: 'paper', edits: async () => 'harness' }, HARNESS_FIX_LOG) }
  }
  // Story 7.18c — DW-381: the sites read failed (`sites: null`), linked as `full` or with no site
  if (shape === 'sites-failed') return { ...base, linkedSiteId: site.id, sites: null, site: { ...site, capability: 'full' }, n: 1, prev: null, shipped: false, liveHere: false }
  if (shape === 'sites-failed-unlinked') return { ...base, linkedSiteId: null, sites: null, site: null, n: 1, prev: null, shipped: false, liveHere: false }
  if (shape === 'full' || shape === 'preview') return { ...base, linkedSiteId: site.id, site: { ...site, capability: shape === 'full' ? 'full' : 'preview_only' }, n: 1, prev: null, shipped: false, liveHere: false, firstDeploy: shape === 'preview' }
  // Story 7.18b — R-270: Preview-only because a refused upload marked it (`deploy_error`), so Run checks stays
  if (shape === 'refused') return { ...base, linkedSiteId: site.id, site: { ...site, capability: 'preview_only', source: 'deploy_error' }, n: 1, prev: null, shipped: false, liveHere: false }
  // Story 7.18b — `unlinked`: no site linked, three to choose from (Choose a site)
  if (shape === 'unlinked') return { ...base, linkedSiteId: null, site: null, n: 1, prev: null, shipped: false, liveHere: false, firstDeploy: true }
  return { ...base, linkedSiteId: null, sites: [], site: null, n: 1, prev: null, shipped: false, liveHere: false }
}

/** Story 7.18b — `x-inflozo-harness-preflight: all`: the project whose Pre-flight meets every warning row the editor's own state
 *  can raise — an Arabic project, acknowledged (the RTL repeat, the locale line against the site's English, the untouched
 *  words), on a site running Ghost 5.40 (the free-ask row; the compile's facts come with the canned job) */
function withPreflight(ship: ShipState, asked: string | null): ShipState {
  if (asked !== 'all' || ship.site === null) return ship
  return { ...ship, language: 'ar', rtlAckAt: '2026-10-19T08:00:00.000Z', site: { ...ship.site, version: '5.40.0' } }
}

/** Story 7.20a — `x-inflozo-harness-backup: self | pro | unknown`: the Backup step owed on a site of that host (the sub line's three forms, R-283);
 *  and `x-inflozo-harness-token: held`: a Staff Access Token already stored, so a `first` deploy skips the Safety net and the
 *  Theme row offers its Download */
function withBackup(ship: ShipState, asked: string | null, token: string | null): ShipState {
  if (ship.site === null) return ship
  const hosting = asked === 'pro' ? 'ghost_pro' as const : asked === 'unknown' ? null : 'self' as const
  const owed = asked === 'self' || asked === 'pro' || asked === 'unknown'
  return { ...ship, site: { ...ship.site, staff: token === 'held' || ship.site.staff, ...(owed ? { backupConfirmed: false, hosting } : {}) } }
}

/** Story 7.21 — `x-inflozo-harness-drift: declined`: the site's Not now recorded (R-278), so a drift check with no token reads as
 *  the decline's own D3b words, with no Add token. Every other value of the header names the canned drift record the journey's
 *  fake deploy route answers with (it is the journey's — the route is never reached here), and leaves the site as it is */
function withDrift(ship: ShipState, asked: string | null): ShipState {
  if (asked !== 'declined' || ship.site === null) return ship
  return { ...ship, site: { ...ship.site, staff: false, declined: true } }
}

/** Story 7.18a — R-260's fixture: the same routing, its collection's Primary tag condition negated */
const NEGATED_ROUTES: RoutesConfig = {
  ...HARNESS_ROUTES,
  collections: HARNESS_ROUTES.collections.map((c) => ({ ...c, filter: { match: 'all', conditions: [{ field: 'primary_tag', op: 'none', values: ['tools'] }] } })),
}

/** Story 5.20 — where the harness's canvases live: its own two pages, never the app's `/projects/<id>` */
const HARNESS_BASE = '/app/harness/editor'

/** DW-285 — the signed-in user the shell would hand down, with no display name, as a fresh account has none */
const HARNESS_USER = { id: 'harness', email: 'harness@example.com', displayName: null }
