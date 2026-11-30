/**
 * STORY 7.27a — FR-J14'S CONSENT, AS THE CUSTOMER READS IT (R-170: one object holds every word). Client-safe: the rows arrive as
 * data (`server/library-updates.ts`' `updatesFor`), shaped on the server from `packages/library/CHANGELOG.json`; this module
 * only says them.
 *
 *   - B14a (`B Missing Surfaces.dc.html:1126-1135`) — the marigold block inside the project card: ✦, Updates available, the
 *     sentence (`noticeSentence`), Review and redeploy.
 *   - B14b (`:1142-1184`, EXPERIENCE A9 item 12) — the wizard's Updates step before Check: the title (`updatesTitle`), the caveat
 *     (`updatesBody`), one row per change, the history line, Update and ship, Not now and the footnote.
 *
 * COUNT-AGNOSTIC: every number here is the customer's own site's (its designs that changed), said in words — never the library's
 * size. The "designs" wording holds while every row is a design's; any other row (a category, a Style Pack, a part every theme
 * carries) switches the whole step to the "library" wording.
 */

import { inWords } from './live-content.ts'
import { canvasOfPageTwoKey, canvasOfTemplateKey, labelOf, SITE } from './editor.ts'
import type { Fallback } from './pilots.ts'

/** One row of B14b: a design the site carries (its name, what changed, `v{from} → v{to}`), or anything else the release
 *  touches (a category, the project's Style Pack, a part every theme carries) — its name and what changed, no chip */
export type UpdateRow = { kind: 'design' | 'other'; title: string; lines: string[]; from?: number; to?: number }
/** What is pending for a project's site: the release the customer consents to (text, as `deploys.library_version` stores it)
 *  and the rows, in B14b's order. Null where nothing touches the site. STORY 7.27c — `compat: true` when they are a compatibility
 *  redeploy (`server/library-updates.ts`' `compatOn`): no consent is asked, and the rows are the fix's */
export type LibraryUpdates = { version: string; rows: UpdateRow[]; compat?: true }

/** "one" → "One" */
const capital = (s: string): string => `${s.slice(0, 1).toUpperCase()}${s.slice(1)}`
const designs = (rows: readonly UpdateRow[]): number | null => (rows.every((r) => r.kind === 'design') ? rows.length : null)

export const UPDATE_WORDS = {
  // B14a
  notice: 'Updates available',
  noticeDesigns: (n: number) => (n === 1 ? 'One design in this site was improved since you shipped.' : `${capital(inWords(n))} designs in this site were improved since you shipped.`),
  noticeLibrary: "Inflozo's library was improved since you shipped.",
  review: 'Review and redeploy',
  // B14b
  step: 'Updates',
  titleDesigns: (n: number) => (n === 1 ? 'One design has an update' : `${capital(inWords(n))} designs have updates`),
  /** FR-J14's own words */
  titleLibrary: 'This deploy includes library updates',
  bodyDesigns: 'Your settings are kept. These are fixes to the designs themselves, so the shapes may shift slightly.',
  bodyLibrary: "Your settings are kept. These are fixes to Inflozo's library, so your site may shift slightly.",
  history: "The version you're on now stays in history and rolls back in one click.",
  update: 'Update and ship',
  starting: 'Starting…',
  notNow: 'Not now',
  foot: 'Nothing changes until you ship.',
  /** the row's mono chip, and how it is spoken */
  chip: (from: number, to: number) => `v${from} → v${to}`,
  chipSaid: (from: number, to: number) => `version ${from} to version ${to}`,
  /** a part every theme carries, as its row is titled (`SHARED_UNITS`' names) */
  shared: { strings: 'Theme wording', packs: 'Style Packs', modules: 'Theme scripts', icons: 'Icons', fonts: 'Fonts', gscan: "Ghost's theme check" },
} as const

/** B14b's title */
export const updatesTitle = (rows: readonly UpdateRow[]): string => {
  const n = designs(rows)
  return n === null ? UPDATE_WORDS.titleLibrary : UPDATE_WORDS.titleDesigns(n)
}
/** B14b's caveat, before the list */
export const updatesBody = (rows: readonly UpdateRow[]): string => (designs(rows) === null ? UPDATE_WORDS.bodyLibrary : UPDATE_WORDS.bodyDesigns)
/** B14a's sentence */
export const noticeSentence = (rows: readonly UpdateRow[]): string => {
  const n = designs(rows)
  return n === null ? UPDATE_WORDS.noticeLibrary : UPDATE_WORDS.noticeDesigns(n)
}

/* ─── STORY 7.27c — FR-C5'S COMPATIBILITY REDEPLOY, AS THE CUSTOMER READS IT (R-170: one object, one name — "compatibility fix") ──
 *
 * Two surfaces, both extrapolated from B14a (`B Missing Surfaces.dc.html:1104-1140`), the notice for the same subject:
 *   - THE PRESS — B14a's marigold block in the project card, in these words: ✦, "Compatibility fix ready", `compatSentence`, and
 *     Redeploy the fix at 32px (`phone:hidden`, R-298), which opens Ship it as Review and redeploy does;
 *   - THE LINE — the same block without its button, on the wizard's Destination under the site row: `line` then one `compatLine`
 *     per change ("{Design}: {what changed}"), in place of the Updates step a compatibility redeploy never shows.
 * COUNT-AGNOSTIC: the number is the customer's own site's designs, in words — never the library's size. */

export const COMPAT_WORDS = {
  // B14a's compat form
  notice: 'Compatibility fix ready',
  noticeDesigns: (n: number) =>
    `${n === 1 ? 'One design in this site was' : `${capital(inWords(n))} designs in this site were`} fixed for a change in Ghost. Redeploying ships only the fix.`,
  noticeLibrary: "Inflozo's library was fixed for a change in Ghost. Redeploying ships only the fix.",
  redeploy: 'Redeploy the fix',
  // the wizard's line on Destination
  line: 'Only the compatibility fix ships',
  /** Ship it's stale re-make found the project changed after a compatibility redeploy's checks (`compat_changed`) */
  changed: 'Your project changed after the checks, so this is no longer only the fix. Run the checks again.',
} as const

/** B14a's compat sentence: the "designs" wording while every row is a design's, else the library's */
export const compatSentence = (rows: readonly UpdateRow[]): string => {
  const n = designs(rows)
  return n === null ? COMPAT_WORDS.noticeLibrary : COMPAT_WORDS.noticeDesigns(n)
}
/** The wizard's line under its title: "{Design}: {what changed}", one per change, in B14b's row order */
export const compatLine = (rows: readonly UpdateRow[]): string[] => rows.flatMap((r) => r.lines.map((line) => `${r.title}: ${line}`))

/** The 409 the deploy route answers a Run checks without the customer's consent with — the rows, if its body carries them.
 *  Never a compatibility redeploy's: the route asks no consent for one, so no rows it answers carry `compat` */
export const updatesOf = (body: unknown): LibraryUpdates | null => {
  const b = body as { code?: unknown; detail?: { version?: unknown; rows?: unknown } } | null
  if (b?.code !== 'library_update' || typeof b.detail?.version !== 'string' || !Array.isArray(b.detail.rows) || b.detail.rows.length === 0) return null
  return { version: b.detail.version, rows: b.detail.rows as UpdateRow[] }
}

/* ─── STORY 7.27b — THE FALLBACK'S NOTE (FR-J14: "with a visible notice — never a silent re-render, never a failed load") ──────
 *
 * One section whose design Inflozo could not load (`lib/pilots.ts`' `resolveDoc`) is drawn as the nearest design, and D5a's Layers
 * row — `FallbackNote`, `FeedlessNote`'s shape — says so at the head of Layers on every canvas, naming the layer, its page and the
 * design it now shows. Every word is here (R-170). None counts the library. */

export const FALLBACK_WORDS = {
  sentence: ({ layer, page, design }: { layer: string; page: string; design: string }) =>
    `${layer} on ${page} uses a design Inflozo could not load, so it shows ${design}, the closest one, until you change it. Your text is kept.`,
  /** the site doc's sections are on every page */
  everyPage: 'every page',
  /** a canvas's page 2, as Layers' heading and the pill name it */
  pageTwo: (label: string) => `${label} page 2`,
} as const

/** The note's sentence. An empty layer name arrives as the category's title (`resolveDoc`). */
export const fallbackSentence = (p: { layer: string; page: string; design: string }): string => FALLBACK_WORDS.sentence(p)

/** The page a stored doc's key names, in the editor's own canvas labels (`labelOf`; `names` are the Routes Manager templates') */
export const fallbackPage = (key: string, names: Readonly<Record<string, string>> = {}): string => {
  if (key === SITE.key) return FALLBACK_WORDS.everyPage
  const paged = canvasOfPageTwoKey(key)
  if (paged !== null) return FALLBACK_WORDS.pageTwo(labelOf(paged, names))
  const canvas = canvasOfTemplateKey(key)
  return canvas === null ? key : labelOf(canvas, names)
}

/** One row of the note: its key (the doc's and the instance's, so two alike sentences are two rows) and its words */
export type FallbackNoteRow = { id: string; words: string }
const NO_NOTES: readonly FallbackNoteRow[] = []

/** THE NOTE'S ROWS, from the server's `fallbacks` and the docs the editor holds now: a row while its section still shows the
 *  design it fell back to (switched or deleted, it goes at once; saved, it goes with the reload, whose read has none), named by
 *  the layer's name as it stands now. The same empty list when there is nothing to say, so Layers is handed no new prop. */
export const fallbackNotes = (
  fallbacks: readonly Fallback[],
  docs: Readonly<Record<string, { instances: readonly { instanceId: string; designId: string; layerName?: string }[] } | undefined>>,
  names: Readonly<Record<string, string>> = {},
): readonly FallbackNoteRow[] => {
  const rows = fallbacks.flatMap((f) => {
    const now = docs[f.key]?.instances.find((i) => i.instanceId === f.instanceId && i.designId === f.to)
    return now === undefined ? [] : [{ id: `${f.key}:${f.instanceId}`, words: fallbackSentence({ layer: now.layerName || f.layer, page: fallbackPage(f.key, names), design: f.design }) }]
  })
  return rows.length === 0 ? NO_NOTES : rows
}
