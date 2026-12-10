// ONE PER-SECTION RENDER, for every page that draws sections into the canvas document (Story 5.1): `/pilots` and the
// editor call `renderSection` and nothing else, so the two emit the same markup for the same design and state. Client-safe —
// no `node:` import — because both call it in the browser, writing into a same-origin iframe that carries no script.
//
// Extracted from `pilots/review.tsx`'s `paint()` and `shown()` (Story 4.10) without a change in behaviour.

import { DEFAULT_LIMIT, orbitWeekly, postAccess, safeCssColor } from '@inflozo/library'
import type { DataBinding, IconLookup, Listed, SectionRegistryEntry, Visitor } from '@inflozo/library'
import { contentCta, pictureOf, renderCanvas, withData } from '@inflozo/section-runtime'
import { isCustom } from './pack-edit.ts'
import { DEFAULT_PRESET } from './pack-switch.ts'
import { PAYWALL_WORDS } from './paywall.ts'
import { hashParam } from './assets.ts'
import type { ControlState, MemberState, Picture, RuntimeDocument } from '@inflozo/section-runtime'
import { reader, SETTINGS, siteRows, siteSource, sitePieces, zoneOf, type LiveQuery, type Look, type Row } from './live-content.ts'

/** A section's queries' rows, each in both orders at the Count's ceiling (`sampleRows`, `siteRows`). */
export type DesignRows = Readonly<Record<string, { newest: readonly unknown[]; oldest: readonly unknown[] }>>

/** One set of queries — a design's declared ones, or since Story 5.19 an instance's FOLDED ones and its secondary feed's. */
export type Queries = Readonly<Record<string, DataBinding>>

/** ponytail: one entry per distinct query a session asks of the bundled publication, which never changes — a handful
 *  per page. Bound it the day a session can ask thousands. */
const sampled = new Map<string, { newest: readonly unknown[]; oldest: readonly unknown[] }>()

/**
 * STORY 5.19 — THE SAMPLE'S ROWS FOR THESE QUERIES, in `DesignRows`' shape: each at the Count's ceiling in both date
 * orders, and a fixed query or a hand-picked list its own resolution (the picks in their dragged order, a pick the
 * sample does not hold skipped — as Ghost's per-id get renders nothing for it). Resolved in the browser with the
 * library's own `orbitWeekly.resolveSource`, because since the Data group a query is the INSTANCE's: a Source, a tag,
 * a writer or a list of picks the server cannot know per design. ONE function for the canvas, the Section Picker's
 * cards, the ring's tiles, the controls review and `pilotRows`, so a design's declared queries resolve exactly as they
 * did (`pilots.test.ts` holds the two to one answer).
 */
export function sampleRows(queries: Queries | undefined): DesignRows {
  return Object.fromEntries(
    Object.entries(queries ?? {}).map(([key, b]) => {
      // one entry per QUERY: the value holds the ceiling in both orders, so the Count and the Order decide nothing here
      // and a stepper pressed nine times is one entry, not nine (review, 2026-09-25)
      const id = JSON.stringify(b.fixed === true || b.ids !== undefined ? b : { ...b, limit: undefined, order: undefined })
      let both = sampled.get(id)
      if (both === undefined) {
        if (b.fixed === true || b.ids !== undefined) {
          const own = orbitWeekly.resolveSource(b)
          both = { newest: own, oldest: own }
        } else {
          both = {
            newest: orbitWeekly.resolveSource({ ...b, limit: 100, order: 'published_at desc' }),
            oldest: orbitWeekly.resolveSource({ ...b, limit: 100, order: 'published_at asc' }),
          }
        }
        sampled.set(id, both)
      }
      return [key, both]
    }),
  )
}

/** One query's rows as the canvas shows them: the stored Order picks the list and the Count slices it; a hand-picked
 *  list shows every pick it found (never Ghost's default fifteen — past 25 is allowed, P0·5); a query with neither
 *  shows Ghost's default. */
export function rowsFor(binding: DataBinding, both: { newest: readonly unknown[]; oldest: readonly unknown[] } | undefined): unknown[] {
  const list = binding.order === 'published_at asc' ? both?.oldest : both?.newest
  const fallback: unknown = DEFAULT_LIMIT[binding.source as keyof typeof DEFAULT_LIMIT]
  const cap = binding.ids !== undefined ? binding.ids.length : binding.limit ?? (typeof fallback === 'number' ? fallback : 100)
  return (list ?? []).slice(0, cap)
}

/** What a template hands a section — `orbitWeekly.templateContext`'s answer, or the same assembly over the site's rows. */
export type RenderContext = ReturnType<typeof orbitWeekly.assemble>

/** STORY 5.18 — ONE PAGE OF THE CONNECTED SITE, from the rows in hand. */
export type SitePage = {
  /** the subject this page renders, resolved by the library's own `resolveSubject` against the site */
  subject: orbitWeekly.Subject | null
  /** the stored subject's own source answered, and does not hold it (FR-D22's "no longer there") */
  fellBack: boolean
  /** the site as a `ContentSource` — what `feedPages` and `lib/page-two.ts` ask of the source in force */
  source: orbitWeekly.ContentSource
  /** how many pages the list this page renders runs to — page 1's own count */
  pages: number
  /** `@site`, whitelisted */
  site: Row
  /** the site's time zone, which the panel names under a date */
  zone: string
  /** the render context for a section at each target */
  contexts: Readonly<Record<string, RenderContext>>
  /** each set of queries' rows, in `DesignRows`' shape, by the key `sitePage` was handed it under */
  rows: Readonly<Record<string, DesignRows>>
}

/**
 * STORY 5.18 — THE SITE'S CONTENT FOR ONE PAGE, OR WHAT IT STILL NEEDS. ONE walk over the cache (`lib/live-content.ts`'s
 * reader) says both, so a paint never starts a read and a read never paints half a page: `need` lists every read not
 * in hand, and only a walk that misses nothing is `ready` — A RENDER IS ONE SOURCE THROUGHOUT. `nothing` is a Tag or
 * Author page on a site with no tags or writers of its own, which previews the sample's and says why.
 *
 * The subject is the LIBRARY's `resolveSubject` asked of the site (`siteSource`), and each target's context is the
 * library's `assemble` over the site's pieces — the very functions the bundled path runs — so the two cannot drift.
 */
export function sitePage(
  look: Look,
  o: {
    /** the canvas's own file, which decides the subject's kind */
    file: string
    /** the subject stored for this canvas, whichever source it was chosen from */
    stored: orbitWeekly.Subject | null | undefined
    /** the page shown, and the file its own sections render at (`index.hbs` on Home's page 2) */
    page: 1 | 2
    pageFile: string
    /** every target a section on this page renders at */
    targets: readonly string[]
    /** every set of queries the page asks, by a key of the caller's own — each section's FOLDED queries and its
     *  secondary feed's (Story 5.19), or a card's design's declared ones — for their rows */
    queries: Readonly<Record<string, Queries>>
    /** Story 5.19 — the project's `posts_per_page`: the size of every page of a list, on the site as on the sample */
    perPage: number
    /** Story 5.20 — the visitor each post's `access` is re-read for; omitted, every row is the row Ghost answered */
    visitor?: Visitor
    /** Story 7.16c — the routes' lists (Home's and each listed template's), read with their own filter and page size */
    lists?: orbitWeekly.RouteLists
  },
): { need: readonly LiveQuery[] } | { nothing: 'tag' | 'author' } | { ready: SitePage } {
  const r = reader(look)
  const kind = orbitWeekly.subjectKindOf(o.file)
  const w = { kind, styleGuide: { post: orbitWeekly.subject('post'), page: orbitWeekly.subject('page') }, perPage: o.perPage, ...(o.lists === undefined ? {} : { lists: o.lists }) }
  const source = siteSource(w, r)
  const { subject, fellBack } = orbitWeekly.resolveSubject(o.file, o.stored, source)
  // the subject waits on a read (R-193's list, or the stored one's own `filter=slug:`): everything that does not depend
  // on it — `@site`, every `{{#get}}` — is asked for in the same round
  const unresolved = r.need.length > 0
  const site = r.got(SETTINGS)?.rows[0]
  const zone = zoneOf(site)
  const rows = Object.fromEntries(Object.entries(o.queries).map(([key, queries]) => [key, siteRows(queries, r, zone)]))
  // `nothing` is judged only once the subject is resolved — never on the guess below
  if (!unresolved && (kind === 'tag' || kind === 'author') && subject === null) return { nothing: kind }
  // DW-250 (Story 5.24e): and so does what depends on it, on the LIKELY answer — a subject stored from the site is what
  // the site will almost always still hold, so its row and its archive's page 1 go out in that same round too, and a
  // stored Tag or Author paints after one round trip, not three. A guess the site no longer holds costs its `200 []` —
  // a browse, which never 404s (`posts-public.js`: only `read` throws NotFoundError, both majors; §51 executed a gone
  // slug's) — and the page then waits one more round, for the starting subject's page.
  const likely = unresolved ? (o.stored?.source === 'site' ? o.stored : null) : subject
  // page 1's own count is always read: whether a page 2 exists is decided by it alone (§51 — past the last page Ghost
  // answers `200 []`), and a subject whose archive fits one page takes page 2 away (R-176)
  const pages = source.pages(o.pageFile, likely)
  const contexts = Object.fromEntries(o.targets.map((t) => [t, orbitWeekly.assemble(t, sitePieces(w, likely, t, o.page, r), o.visitor)]))
  if (unresolved || r.need.length > 0 || site === undefined) return { need: r.need }
  return { ready: { subject, fellBack, source, pages, site, zone, contexts, rows } }
}

/** The build this page was published from, in the canvas document's address (the owner's ruling of 2026-09-20,
 *  Question 5). It is what lets the document be cached `immutable`: a publish changes the address, so a new
 *  stylesheet is picked up at once and a stale one can never be served. `next.config.ts` inlines it. */
const V = process.env.INFLOZO_CANVAS_V || 'dev'

/** THE BROWSER MAY KEEP THE CANVAS DOCUMENT (the owner's ruling of 2026-09-20, Question 5) — ONE rule, which `/canvas`
 *  and the keyboard harness's copy both call (DW-208: it had been written into each route). The document carries no
 *  script, no nonce and no user content — the reference tokens, the stylesheets and an empty mount, identical for every
 *  user until the next publish — so `private` keeps it out of shared caches. It is served `immutable` ONLY when the
 *  address carries a build (`v`, from `V` above): an empty one or the local fallback `dev` is never kept for a year
 *  (review, 2026-09-20), and a bare address is never cached, so a stale document cannot reach anything that asks without a
 *  version. Outside production nothing is cached at all: an edited stylesheet must never be held. The pictures cannot
 *  carry the build — a relative `canvas?image=x` drops the document's query when it resolves — so they take a short life
 *  instead, which is all a picker session needs. */
export function canvasCaching(v: string | null, live = process.env.NODE_ENV === 'production') {
  const keep = (rule: string) => (live ? rule : 'no-store')
  return {
    document: v && v !== 'dev' ? keep('private, max-age=31536000, immutable') : 'no-store',
    image: keep('private, max-age=600'),
    // Story 6.2: a pool face's address carries its own hash (`style-pack.ts`'s `fontHref`), so a rebuilt file is a new address
    font: keep('private, max-age=31536000, immutable'),
  }
}

/** The canvas document's own address, beside the page: `/canvas` on the app host, `/app/canvas` on localhost. */
export const canvasSrc = (appPrefixed: boolean) => `${appPrefixed ? '/app' : ''}/canvas?v=${V}`

/** The keyboard harness's own copy of it (R-146), which differs from the app's in its guard and nothing else. */
export const harnessCanvasSrc = () => `/app/harness/canvas?v=${V}`

/** DW-275 (Story 5.24e): the Paywall's post-body sheet, beside the canvas document it styles — the same route, its build
 *  token carried so the browser keeps it as long as the document (`canvasCaching`), asked for on the first Paywall paint. */
export const surfaceSheetSrc = (src: string) => `${src}${src.includes('?') ? '&' : '?'}sheet=surface`

/** STORY 6.3 — THE SAME DOCUMENT IN A PACK: `&pack=` for any preset but Paper, whose address is unchanged, so every Paper
 *  document the browser already keeps stays valid. The editor's canvas is asked for ONCE per mount in the pack in force,
 *  and a later switch restyles it in place; a preview is asked for in the pack in force and asked again when it changes. */
export const packed = (src: string, pack: string = DEFAULT_PRESET) =>
  pack === DEFAULT_PRESET ? src : `${src}${src.includes('?') ? '&' : '?'}pack=${encodeURIComponent(pack)}`

/** STORY 6.4 — THE ADDRESS A PACK'S DOCUMENT IS ASKED FOR AT: its preset's, and Paper's for a pack the project made — so
 *  every cached document stays valid, and the route serves only the library's twelve. What the pack itself looks like is
 *  worn in place, before the first paint (`wearPack`): an edited preset and a custom pack differ from their address's. */
export const addressOf = (pack: string) => (isCustom(pack) ? DEFAULT_PRESET : pack)

/** STORY 6.4 — A CANVAS DOCUMENT WEARS A PACK: its `1-tokens` block and its `1b-faces` rules replaced in place from the
 *  pack's own strings (`PackChoice`). A style that already holds them is left alone, so a document served in this pack is
 *  untouched. The editor's canvas (`wear`) and every preview and ring tile (`SectionPreview`) wear through here — one rule.
 *  False where the document carries neither style yet. */
export function wearPack(doc: Document, pack: { readonly tokens: string; readonly faces: string }): boolean {
  const tokens = doc.querySelector('style[data-order="1-tokens"]')
  const faces = doc.querySelector('style[data-order="1b-faces"]')
  if (!tokens || !faces) return false
  if (tokens.textContent !== pack.tokens) tokens.textContent = pack.tokens
  if (faces.textContent !== pack.faces) faces.textContent = pack.faces
  return true
}

/** THE SAME DOCUMENT, NARROWED TO ONE DESIGN — a Section Picker preview's address (the owner's ruling of
 *  2026-09-20). A preview draws exactly one section, so it carries exactly one stylesheet; the editor's canvas,
 *  which may draw any of them, keeps `canvasSrc`. A picture inside it still resolves against the document's own
 *  address, and relative resolution drops a query, so `canvas?image=x` lands on the unnarrowed route as before.
 *  Story 6.3: and in the pack in force — a card or a ring tile wears the project's pack, as the canvas behind it does. */
export const previewSrc = (src: string, designId: string, pack: string = DEFAULT_PRESET) =>
  packed(`${src}${src.includes('?') ? '&' : '?'}design=${encodeURIComponent(designId)}`, pack)


/** Orbit Weekly's pictures, pointed at the canvas route — relative, so the canvas document resolves it against its
 *  own address. The one place the reserved origin is mapped for a canvas. */
export const withImages = (html: string) =>
  html.replace(new RegExp(`${orbitWeekly.ORBIT_WEEKLY_ORIGIN.replace(/[.]/g, '\\.')}/images/([a-z0-9-]+)\\.svg`, 'g'), 'canvas?image=$1')

/** STORY 7.29 — one of the owner's own images as the editor reads it: its id, the rendition keys its row holds, the original's width.
 *  STORY 8.5 — and its hash, which every address of it carries, so a replaced file is a new address */
export type OwnImage = { id: string; renditions: readonly string[]; w: number | null; hash: string }
/** `assets` rows (`id, renditions, w, hash`) as `OwnImage`s — a row of another shape is left out. As the compile reads a row (`pictureNames`):
 *  only the keys that name an object count, and a row naming no original is no image (the Review: the canvas never draws a
 *  candidate, or a picture, the theme would not ship) */
export const ownImages = (rows: readonly { id: unknown; renditions: unknown; w: unknown; hash: unknown }[]): OwnImage[] =>
  rows.flatMap((r) => {
    const named = typeof r.renditions === 'object' && r.renditions !== null
      ? Object.entries(r.renditions).filter(([, object]) => typeof object === 'string').map(([key]) => key)
      : []
    return typeof r.id !== 'string' || typeof r.hash !== 'string' || !named.includes('original') ? [] : [{ id: r.id, renditions: named, w: typeof r.w === 'number' ? r.w : null, hash: r.hash }]
  })

/** STORY 7.29's two, which live in `lib/assets.ts` since Story 8.4 (the Assets page and the editor's save read them without the emitters) */
export { imagesIn, imagesNamed } from './assets.ts'

/** An asset id resolves only through this map (AD-27(b)), relative to the canvas document: a pool picture by its name, and since
 *  Story 7.29 an owner's image as a `Picture` — `canvas?image=<id>` for the original and `&w=<key>` for each rendition, by the
 *  runtime's one rule (`pictureOf`), so the canvas's `srcset` is the theme's widths, each a short-lived signed URL (AD-13).
 *  STORY 8.5 — each with `&hash=<16>` (`hashParam`): the route lets a browser keep its redirect for minutes (`OWN_IMAGE_KEEP_S`), so a
 *  replaced file must be a new address. Not `v` (the document's version) and not `h` (a font's hash), which the route reads. */
export const canvasAssets = (pool: readonly { id: string }[], own: readonly OwnImage[] = []): Record<string, string | Picture> => ({
  ...Object.fromEntries(pool.map((a) => [a.id, `canvas?image=${a.id}`])),
  ...Object.fromEntries(own.map((r) => [r.id, pictureOf(r.renditions, r.w, (key) => `canvas?image=${r.id}${key === null ? '' : `&w=${key}`}${hashParam(r.hash)}`)])),
})

/** DW-209 (Story 5.11): a wheel that lands on a pill drawn OVER the canvas is forwarded to the canvas document, the
 *  one the pointer looks like it is over — the editor's page does not scroll, so the canvas simply stalled while the
 *  pointer rested on a pill. A wheel may report LINES or PAGES rather than pixels; the line step is the browser's own
 *  rough 16px. ONE implementation for the editor and `/controls` (review, 2026-09-20: it had been written twice). */
export function wheelToFrame(win: Window | null | undefined, deltaX: number, deltaY: number, deltaMode: number) {
  if (!win) return
  const k = deltaMode === 1 ? 16 : deltaMode === 2 ? win.innerHeight : 1
  win.scrollBy(deltaX * k, deltaY * k)
}

/** Each query's rows as the canvas shows them, through the ONE fold (`withData`) — `rowsFor` per query. */
export const shownRows = (entry: SectionRegistryEntry, state: ControlState, rows: DesignRows | undefined) =>
  Object.fromEntries(Object.entries(withData(entry.dataBindings, state.data)).map(([key, binding]) => [key, rowsFor(binding, rows?.[key])]))

/** One section's canvas markup, pictures mapped. Throws when the design cannot be drawn — the caller says so loudly. */
export function renderSection(
  doc: Document,
  entry: SectionRegistryEntry,
  state: ControlState,
  o: {
    target: string
    rows: DesignRows | undefined
    feed: orbitWeekly.FeedState
    member: Exclude<MemberState, 'everyone'>
    visibility: MemberState
    assets: Readonly<Record<string, string | Picture>>
    icons: IconLookup
    /** Story 5.3 — the editor asks for the editing stamps (`takeStamps` lifts them off as it mounts); `/pilots` does not */
    editing?: boolean
    /** Story 5.13 — WHICH post, page, tag or author this canvas renders (FR-D22), already resolved against the
     *  source by `orbitWeekly.resolveSubject`. Omitting it keeps the render exactly as it was, which is why
     *  `/pilots`, `tools/check-snapshots.mjs` and the render matrix are untouched — and is the story's control. */
    subject?: orbitWeekly.Subject | null
    /** Story 5.16 — THE PAGE'S OWN ADDRESS (`/`, `/page/2/`, `/tag/<slug>/`…), handed to the render as
     *  `site.currentUrl` so `{{navigation}}` marks what Ghost marks there (`utils.js:61`, an exact match only). The
     *  editor hands the SAME address to every section of a page — the header renders at `default.hbs`, which on its own
     *  would always answer `/`. Omitting it is exactly today's render: `/pilots`, the picker's cards and the ring's
     *  tiles pass none. */
    url?: string
    /** Story 9.1a — false on a Light-only project (`projects.dark_enabled`): a control offered only where both modes ship
     *  resolves to its default. Omitting it is exactly today's render */
    bothModes?: boolean
    /** Story 9.1a — the linked site's Ghost major: on 6 a header's menu nests Ghost's + and - as the compiled partial does
     *  (R-111); unknown or 5, Ghost's list as it stands. Omitting it is the sample's flat menu, today's render */
    major?: '5' | '6'
    /** Story 5.16a — THE PAGE'S OWN NUMBER, for `{page_number}` (R-182). Handed in for the same reason `url`
     *  is: the header renders at `default.hbs`, which answers no pagination of its own, so the editor tells
     *  every section of a page the one number the visitor sees. Omitting it is exactly today's render —
     *  `/pilots`, the picker's cards and the ring's tiles pass none, and the token then resolves to NOTHING
     *  rather than to a page-1 number (R-186: never a number on page 1, on a post, a standalone page or the
     *  404). Only page 2 is ever given one. */
    page?: number
    /** Story 5.18 — THE CONNECTED SITE'S CONTENT for this section: the assembled context at its target and its design's
     *  `{{#get}}` rows (`sitePage`). Omitting it is exactly today's call — the bundled publication through
     *  `templateContext` and `o.rows` — which is why `/pilots`, `tools/check-snapshots.mjs`, the render matrix and the
     *  keyboard harness are untouched and are the story's control. */
    live?: { context: RenderContext; rows: DesignRows | undefined }
    /** Story 5.19 — the project's `posts_per_page`, which sizes the page's own list on the sample as on the site. Omitting
     *  it is the dataset's, today's render — `/pilots`, the snapshots, the matrix, the picker's cards and the tiles. */
    perPage?: number
    /** Story 5.19 — this section is a SECONDARY feed: its own query and the rows it returned, which the runtime renders
     *  in place of the page's native posts, with no pager (`RenderInput.feed`). Omitted: the main feed, or no feed. */
    secondary?: { query: DataBinding; rows: readonly unknown[] }
    /** Story 5.20 — the visitor whose `access` each post in the sample's context is re-read for (`postAccess`, Ghost's own
     *  rule), so `{{#if access}}`, the cut and the reading time answer for the visitor View as previews. Omitting it is
     *  exactly today's render — `/pilots`, the snapshots, the matrix, the picker's cards and the ring's tiles pass none. */
    visitor?: Visitor
    /** Story 6.5 — the section's hook (`darkHook`), given while a dark override of it is in force, so the canvas draws the
     *  markup the theme ships (`data-instance` on the root). The canvas never carries the per-section rules — it previews
     *  dark by re-stamping (Story 5.6) — so nothing it draws changes. Omitting it is exactly today's render. */
    instance?: string
    /** Story 7.12 — the project's strings (FR-H5): every catalog key's English or the customer's override, as `resolveStrings`
     *  returns them over the overrides `overrideRefusal` passed (`editorData`), so a label reads on the canvas as the site's
     *  locale file prints it. Omitting it is the catalog's English, today's render — `/pilots`, the snapshots, the matrix,
     *  the picker's cards and the ring's tiles pass none. */
    strings?: Readonly<Record<string, string>>
    /** Story 7.16c — the routes' lists, by target (`routeList`, `homeList`): the sample's list on Home and on a listed template
     *  is the route's window, its drop and its page size. And `listed`, the Routes Manager files a collection or channel names:
     *  there the render's target paginates and reads the list row (`isPaginated`). Omitting both is exactly today's render —
     *  `/pilots`, the snapshots, the matrix, the picker's cards and the ring's tiles pass none. */
    lists?: orbitWeekly.RouteLists
    listed?: Listed
  },
): string {
  const ctx = o.live?.context ?? orbitWeekly.templateContext(o.target, o.feed, o.subject, o.perPage, o.visitor, o.lists)
  const site = { ...ctx.site, ...(o.url === undefined ? {} : { currentUrl: o.url }), ...(o.major === undefined ? {} : { major: o.major }) }
  return withImages(renderCanvas(doc as unknown as RuntimeDocument, entry.html, {
    target: o.target,
    ...(o.listed === undefined ? {} : { listed: o.listed }),
    content: state.content,
    schema: entry.contentSchema,
    controlSchema: entry.controlSchema,
    universals: entry.universals,
    controls: state.controls,
    data: state.data,
    dataBindings: entry.dataBindings,
    // Story 9.1a — the design's menu, drawn as Inflozo's own partial prints it; and, on a Light-only project, a control
    // offered only where both modes ship resolves to its default (`bothModes`, handed by the editor)
    ...(entry.navigation === undefined ? {} : { navigation: entry.navigation }),
    ...(o.bothModes === undefined ? {} : { bothModes: o.bothModes }),
    getRows: shownRows(entry, state, o.live === undefined ? o.rows : o.live.rows),
    ghost: ctx.ghost,
    site,
    member: o.member,
    visibility: o.visibility,
    assets: o.assets,
    icons: o.icons,
    editing: o.editing,
    ...(o.page === undefined ? {} : { tokens: { page_number: String(o.page) } }),
    ...(o.secondary === undefined ? {} : { feed: o.secondary }),
    ...(o.instance === undefined ? {} : { instance: o.instance }),
    ...(o.strings === undefined ? {} : { strings: o.strings }),
  }))
}

/** STORY 5.20 — THE MAJOR the Paywall canvas's ARTICLE is drawn at: the style-guide's own (`style-guide.ts`'
 *  `PREVIEW_MAJOR`, T1's, the one the card chunks were vendored from). Ghost's box differs between the majors by one
 *  line's indent (§54), and since DW-273 (Story 5.24e) the box is the linked site's own major's — this is its fallback
 *  where no site or no version is known. */
export const SURFACE_MAJOR: orbitWeekly.Major = '6'

const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** DW-102 (Story 5.24e) — THE ONE TREATMENT OF A MEDIA URL: Orbit Weekly's `https://orbit-weekly.example/media/<name>`
 *  becomes the app's own `/orbit-weekly/media/<name>` (`public/`, served at the root on both hosts because `proxy.ts`'s
 *  matcher leaves `orbit-weekly/` alone), a same-origin file the canvas document's `default-src 'self'` admits. It
 *  replaced `withoutMedia`, which drew the players with no source while the reserved origin was a refused fetch (the
 *  editor walk's step 5, Story 5.20). The Paywall page calls it here and `style-guide.ts`' `withImages` imports it: it
 *  lives in THIS file because this one is client-safe (the editor bundles it; `style-guide.ts` reads the disk), and
 *  nothing this file imports reaches `style-guide.ts`, so there is no cycle.
 *
 *  The clips are made in-house, licence-clean, with GStreamer 1.24's x264 and LAME, run in `public/orbit-weekly/media/`:
 *    gst-launch-1.0 -e videotestsrc pattern=ball num-buffers=270 ! video/x-raw,width=640,height=360,framerate=30/1 \
 *      ! x264enc pass=qual quantizer=26 ! video/x-h264,profile=constrained-baseline \
 *      ! mp4mux faststart=true ! filesink location=scrolling-one-of-them.mp4
 *    gst-launch-1.0 -e audiotestsrc wave=sine freq=440 volume=0.25 samplesperbuffer=44100 num-buffers=6 \
 *      ! audio/x-raw,rate=44100,channels=1 ! lamemp3enc target=bitrate bitrate=64 cbr=true ! xingmux \
 *      ! filesink location=episode-12.mp3
 *  The video is the corpus's own 9 s at its 16:9, so the card's `0:09` holds once `video.js` reads the clip. The audio
 *  card prints the clip's time too (`audio.js`'s `loadedmetadata`): `0:06`, since the corpus's 1268 s episode does not
 *  fit a small committed file. A new corpus media name needs its file made the same way; `style-guide.test.ts` fails
 *  until it exists. */
export const withMedia = (html: string): string => html.replaceAll(`${orbitWeekly.ORBIT_WEEKLY_ORIGIN}/media/`, '/orbit-weekly/media/')

/**
 * STORY 5.20 — THE PAYWALL CANVAS'S PAGE (C3a as corrected, `C Post Body.dc.html:1423-1472`): the style-guide article
 * previewed as a Paid-members-only post — never a real body (FR-D16, FR-H4) — in the wrapper a theme gives `{{content}}`,
 * `.gh-content`, which the canvas document's surface stylesheet styles (`style-guide.ts`' `surfaceCss`).
 *
 * WHO MAY READ IT IS GHOST'S OWN RULE (`postAccess`, one port of `checkPostAccess`). A visitor who may not meets the
 * article's preview — up to the SIMULATED Public preview marker after `PREVIEW_CUT` — then C3a's cut marker, then `box`:
 * the paywall instance's own markup, or Ghost's own box where none is chosen. A visitor who may read it meets the whole
 * article, S4d's gated rule where the locked part begins (R-199), and NO box — Ghost renders the partial only where
 * access is false (`content.js:50-52`). The article is context either way, so it is dimmed in both.
 *
 * `box` IS WRITTEN WHOLE, and both of its sources are trusted: the runtime's own render, and `contentCta`'s constants
 * with the accent through the colour parser. Every other word here is `PAYWALL_WORDS`' constant.
 */
export function paywallPage(o: { visitor: Visitor; accent: unknown; box: string | null; major?: orbitWeekly.Major }): string {
  const blocks = orbitWeekly.blocks(SURFACE_MAJOR, 'article')
  const whole = postAccess({ visibility: 'paid' }, o.visitor)
  const at = orbitWeekly.PREVIEW_CUT + 1
  const run = (from: number, to?: number) => withMedia(blocks.slice(from, to).map((b) => b.html).join(''))
  // DW-273 (Story 5.24e): Ghost's own box is the LINKED SITE's major's — 5's on a Ghost 5 site — and 6's where no site or no
  // version is known. The article stays 6's either way: its cards' stylesheet is Ghost 6's, vendored (`style-guide.ts`)
  const box = o.box ?? contentCta({ visibility: 'paid', member: o.visitor !== 'anonymous', accent: o.accent, major: o.major ?? SURFACE_MAJOR })
  const tail = whole
    ? `<div data-inflozo-gated><span>${escText(PAYWALL_WORDS.gated)}</span></div>${run(at)}`
    : `<div data-inflozo-cut><span data-inflozo-cut-label>${escText(PAYWALL_WORDS.cut)}</span><span data-inflozo-cut-note>${escText(PAYWALL_WORDS.below)}</span></div><div data-inflozo-box>${box}</div>`
  // the accent Ghost's `{{ghost_head}}` hands the card stylesheet, as the style guide sets it — through the colour parser
  const accent = safeCssColor(o.accent, '--accent').replace(/"/g, '&quot;')
  return withImages(`<main style="padding:40px 0 56px;--ghost-accent-color:${accent}"><article class="gh-content" data-inflozo-dim>${run(0, at)}${tail}</article></main>`)
}

/** Writes sections into the mount and puts every module mount in its JavaScript branch, with no script running:
 *  the `js-enabled` class `core` sets on a live page (Story 4.7). It is `/pilots`' and the Section Picker's cards'
 *  look of a page with JavaScript on. The editor's canvas is NOT drawn through this since Story 5.15: there `core`
 *  itself runs, holding every module that is not edit-safe at rest while designing (`lib/behaviours.ts`). */
export function mountSections(mount: Element, html: string) {
  mount.innerHTML = html
  for (const el of mount.querySelectorAll('[data-module]')) el.classList.add('js-enabled')
}
