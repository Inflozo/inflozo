import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import { resolveStrings, type SectionRegistryEntry } from '@inflozo/library'
import { parseDoc, PICTURE_EXT, RENDITION_KEYS, type ProjectDoc } from '@inflozo/section-runtime'
import { listsOf, parseRoutesConfig, routedOf, routesYaml, validateRoutes, type RouteProblem, type RoutesConfig } from '@inflozo/section-runtime/routes'
import type { CompileInput, CompilePicture, CompileSetting } from '@inflozo/theme-compiler'
import { themeBudget, type BudgetVerdict } from '@inflozo/theme-compiler/budget'
import { editsHash, nextVersion, themeNameFor, versionNumber, versionOf } from '../../lib/deploy.ts'
import { creditShown, planFor, type EntitlementState } from '../../lib/plan.ts'
import { inFolder, isImageId } from '../../lib/assets.ts'
import { menuMajor } from '../../lib/connect-rule.ts'
import { canvasOfPageTwoKey, fileOf, fileOfKey, isRouteKey, routeCanvasOf, templateKeyOf } from '../../lib/editor.ts'
import { docRefusal, pilot, pilotIds, resolveDoc } from '../../lib/pilots.ts'
import { templatesOf } from '../../lib/routes.ts'
import { cardChunks, chunkUniverse, ORBIT_WEEKLY_DIR, PACKAGES } from '../../lib/style-guide.ts'
import { enginePackOf } from '../../lib/style-pack.ts'
import { presetIdIn } from '../library-updates.ts'
import { heldNamesIn } from './held-names.ts'

/**
 * STORY 7.18a — THE SHELL THE COMPILE HAS NEVER HAD (AD-1, AD-14): every value `compileTheme` takes, read here, so the
 * compile itself stays pure. `tools/pilot-theme.mjs` was the only full assembly until now; this reads a REAL project the
 * same way, from the same places on disk.
 *
 * IT READS STORED ROWS, NEVER `editorData`'s. The editor's read adds synthesised docs and designates them (`read.ts`), which
 * would change what ships: an untouched canvas is handed in as no doc, and the compile synthesises it itself. Each stored
 * doc passes the editor's own door (`parseDoc`, then — Story 7.27b — `resolveDoc`, then `docRefusal`, which the sync route asks
 * before it writes) — a doc either refuses is one nothing in the product could have written, and the throw is Inflozo's own
 * fault.
 *   - A page-2 row routes through `canvasOfPageTwoKey` into `pageTwo` under its page-1 file; `index.hbs` is never a
 *     `templates` key (Home's page 2 is `pageTwo['home.hbs']`).
 *   - Only the CURRENT Routes Manager templates' `custom:` docs ship (7.16b's reading): an orphan route doc is skipped,
 *     as `read.ts` skips it.
 *   - `lists`, `routed` and `routes` come from the same stored routing — `listsOf`, `routedOf`, `routesYaml` — and the
 *     routing is judged first (`validateRoutes` against this project's templates): an unreadable or unfit routing is
 *     handed back for the run to block on, before any compile.
 *
 * EVERY READ IS OWNED: the handed client is the service role (it reads past RLS — `deploy-io.ts`), so each query carries
 * `user_id`, and a project or a site that is not the caller's — or a disconnected site — is no row, and the answer null.
 *
 * STORY 7.26 — THE EXPORT'S READ (FR-J12): `siteId: null`, and only an export reads with it. No site, no deploys, no binding and
 * no held names are read: the name is `themeNameFor`'s base, `inflozo-{slug}` (an exported zip goes to whichever Ghost the
 * customer picks, so no site's name is held against it), the version is 1 + the highest `exports.version` (exports number on
 * their own — a site's deploy number means nothing for a zip with no site), and `site` is null. Every deploy caller is unchanged.
 * The library, the font pool, the modules and Ghost's card files come through `PACKAGES()` (`lib/style-guide.ts`'s one
 * finder, DW-269), the form Turbopack traces into the deployed function.
 *
 * STORY 7.29 — THE OWNER'S PICTURES (FR-J3, FR-K5, AD-12, AD-13): the ids the visible sections' image props hold (`pictureIdsIn`,
 * each design's content schema saying which props are images; a pool picture's name is no id), then `readPictures`: those
 * `assets` rows with `user_id` the OWNER's — STORY 8.4: an id with no row, deleted from the library or another account's, is
 * `missing`, with the file that places it, and the run blocks on it before any compile (`imageGoneFinding`) — each
 * held to Story 8.1's contract, and THE GUARD before any byte moves (`themeBudget` over each picture's original, `bytes`, once per
 * file — R-311: the one file every placed picture sends, so it never stops a theme that fits; over the budget, `tooBig` and nothing
 * downloaded); else every object of the fixed set from the `assets` bucket, kept inside this function and
 * handed to the compile as `pictureBytes`. The rows join `reads`, so a picture replaced under its id makes the artefact stale.
 * THE DOWNLOAD WAITS FOR A COMPILE (the Review): the read hands `loadPictures`, which `run.ts` calls just before `io.compile` — so
 * Ship it's staleness read, Re-activate's read and a run refused before its compile move no picture, and a picture gone from
 * Storage fails only the compile that needs it.
 */

/** What the compile was handed, and what decides whether a stored artefact is stale (`inputsHash`): every row read. */
export type ProjectRead = {
  input: CompileInput
  /** the rows, as read — `inputsHash`'s input with the release */
  reads: Record<string, unknown>
  /** STORY 7.27c — `reads`' editable subset, `editsRead`'s `edits`: `editsHash`'s input (`deploys.edits_sha256`) */
  edits: Edits
  routing: { config: RoutesConfig | null; unreadable: boolean; problems: RouteProblem[] }
  /** the site shipped to — null only on Story 7.26's export, which reads with `siteId: null` */
  site: { url: string; ghost_version: string | null; capability: string; site_settings: unknown } | null
  version: { n: number; prev: number | null }
  themeName: string
  /** the bound name already claimed in `project_site_bindings`, or null before the first accepted upload */
  bound: string | null
  projectName: string
  /** Story 7.18b — `projects.rtl_ack_at` (FR-Q6): a right-to-left language ships only once acknowledged */
  rtlAckAt: string | null
  /** the Routes Manager templates' display names by canvas, for the plain words */
  names: Record<string, string>
  /** Story 7.27a — `projects.style_pack.preset`, as FR-J14's touch rule names it (`server/library-updates.ts`) */
  preset: string | null
  /** STORY 7.29 — the guard's verdict: the pictures' stored bytes are over the theme-size budget, so nothing was downloaded and the
   *  run blocks before the compile (`budgetFinding`); null otherwise */
  tooBig: BudgetVerdict | null
  /** STORY 8.4 — the visible sections' image ids that have no row (deleted, or another account's), once for each template file that
   *  places it: the run blocks before the compile (`imageGoneFinding`); empty otherwise */
  missing: { id: string; file: string }[]
  /** STORY 7.29 (the Review) — downloads the pictures' objects into `input.pictureBytes`, called by a run just before its compile and
   *  never by a read that compiles nothing; a failed download is infrastructure, logged with the asset's id */
  loadPictures: () => Promise<void>
}

/** STORY 7.29 — the image props' asset ids in the VISIBLE sections of `docs`, each with the template files that place it (8.4's
 *  Review: every one, so a deleted image's block names every page to fix, not only the first), in the docs' order: each design's content schema says which props are images (an authored array's `items[].picture` included). Only
 *  an id an upload makes counts — a lowercase UUID — so Orbit Weekly's sample pictures (`feature-03`) are never read, and stay
 *  unset in the theme as before. A hidden section is never read */
export function pictureIdsIn(docs: readonly { key: string; doc: ProjectDoc }[], library: (id: string) => SectionRegistryEntry | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const at = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((a, k) => (a !== null && typeof a === 'object' && Object.hasOwn(a, k) ? (a as Record<string, unknown>)[k] : undefined), o)
  const values = (o: unknown, path: string): unknown[] => {
    const cut = path.indexOf('[].')
    if (cut === -1) return [at(o, path)]
    const items = at(o, path.slice(0, cut))
    return Array.isArray(items) ? items.flatMap((item) => values(item, path.slice(cut + 3))) : []
  }
  for (const { key, doc } of docs) {
    for (const instance of doc.instances) {
      if (instance.hidden) continue
      for (const [path, def] of Object.entries(library(instance.designId)?.contentSchema ?? {})) {
        if (def.type !== 'image') continue
        for (const v of values(instance.content, path)) {
          if (!isImageId(v)) continue
          const files = out.get(v) ?? []
          if (!files.includes(fileOfKey(key))) out.set(v, [...files, fileOfKey(key)])
        }
      }
    }
  }
  return out
}

/** The bucket an owner's pictures live in, `{ownerId}/…` (AD-29). It has no Storage policy since Story 8.3: the server alone reaches it (AD-32) */
export const ASSET_BUCKET = 'assets'

type AssetRow = { id: string; display_name: string; mime: string; w: number | null; hash: string; renditions: unknown; renditions_version: number; bytes: number | string }

/** STORY 7.29 — what the compile is handed of the owner's pictures, what `reads` keeps of them, the guard's verdict, and the download
 *  of every object, run only when a compile follows (the Review) */
export type PictureRead = { pictures: Record<string, CompilePicture>; reads: unknown[]; tooBig: BudgetVerdict | null; missing: { id: string; file: string }[]; download: () => Promise<ReadonlyMap<string, Uint8Array>> }

/** STORY 7.29 — THE OWNER'S PICTURES, read on the service role, so `user_id` is the project's owner: an id of another account's is
 *  no row, and since Story 8.4 an id with no row is `missing` with its file — Inflozo never edits a customer's page, so a deleted image
 *  stays named there and the run blocks until it is replaced or removed. Each row is held to Story 8.1's contract (a broken one is thrown plain — Inflozo's own fault, never retried); then the
 *  guard before any download — R-311 (owner, 2026-12-01, Story 7.29's Question 3): it weighs each picture's ORIGINAL (`bytes`, the
 *  `original` object's size), the one file every placed picture sends, once per bundled name, so their sum over the zip's budget
 *  means the zip WOULD be over and a theme that fits is never stopped (a picture on a tag without `sizes` ships its original alone,
 *  and two rows of one hash ship one file); the exact weigh after the zip judges the rest; then, through `download` and only when a compile follows, each object of the fixed set (`400`, `800`, `1600`,
 *  `original` — any other key is ignored), whose failed read is infrastructure, logged with the asset's id, and retried once (AD-20,
 *  `run.ts`' `twice`). The bytes never leave the function (AD-13) */
export async function readPictures(db: SupabaseClient, a: { userId: string; ids: ReadonlyMap<string, readonly string[]> }): Promise<PictureRead> {
  if (a.ids.size === 0) return { pictures: {}, reads: [], tooBig: null, missing: [], download: async () => new Map() }
  const rows = (must(
    await db.from('assets').select('id, display_name, mime, w, hash, renditions, renditions_version, bytes').eq('user_id', a.userId).in('id', [...a.ids.keys()]).order('id'),
    'the pictures',
  ) ?? []) as AssetRow[]
  const pictures: Record<string, CompilePicture> = {}
  for (const r of rows) {
    const broken = (why: string): Error => new Error(`deploy: picture ${r.id} breaks Story 8.1's contract (AD-12): ${why}`)
    if (typeof r.hash !== 'string' || !/^[0-9a-f]{16,}$/.test(r.hash)) throw broken('its hash is not lowercase hex of at least 16 characters')
    if (!Object.hasOwn(PICTURE_EXT, r.mime)) throw broken(`${JSON.stringify(r.mime)} is not on the allowlist`)
    const stored = typeof r.renditions === 'object' && r.renditions !== null ? r.renditions as Record<string, unknown> : {}
    const renditions: Record<string, string> = {}
    for (const key of [...RENDITION_KEYS, 'original']) {
      const object = stored[key]
      if (object === undefined) continue
      // the owner's own folder, and nothing that could climb out of it
      if (!inFolder(a.userId, object)) throw broken(`its ${key} is not an object in its owner's folder`)
      renditions[key] = object
    }
    if (renditions['original'] === undefined) throw broken('its renditions name no original')
    pictures[r.id] = { name: r.display_name, mime: r.mime, w: typeof r.w === 'number' ? r.w : null, hash: r.hash, renditions }
  }
  // Story 8.4 — what a page places and the library no longer holds, in the order the docs place them: once per file that places it
  const missing = [...a.ids].filter(([id]) => !rows.some((r) => r.id === id)).flatMap(([id, files]) => files.map((file) => ({ id, file })))
  // what a replaced picture moves: `inputsHash` reads these
  const reads = rows.map((r) => ({ id: r.id, hash: r.hash, renditions_version: r.renditions_version, renditions: r.renditions, mime: r.mime, w: r.w }))
  // R-311 — each original once per bundled name (`images/{hash16}.{ext}`): the first row by id that names it carries its bytes
  const named = new Set<string>()
  const originals = rows.map((r) => {
    const name = `${r.hash.slice(0, 16)}.${PICTURE_EXT[r.mime] as string}`
    const fresh = !named.has(name)
    named.add(name)
    return { r, bytes: fresh ? Number(r.bytes) : 0 }
  })
  const tooBig = themeBudget({}, originals.reduce((n, o) => n + o.bytes, 0), {
    pictures: Object.fromEntries(originals.map(({ r, bytes }) => [r.id, { name: r.display_name, files: [], bytes, templates: [...(a.ids.get(r.id) ?? [])] }])),
    iconBytes: 0,
  })
  // over the budget nothing is downloaded, whoever asks
  if (tooBig !== null) return { pictures, reads, tooBig, missing, download: async () => new Map() }
  const objects = [...new Set(Object.values(pictures).flatMap((p) => Object.values(p.renditions)))]
  const owner = new Map(Object.entries(pictures).flatMap(([id, p]) => Object.values(p.renditions).map((o) => [o, id] as const)))
  const download = async (): Promise<ReadonlyMap<string, Uint8Array>> => new Map(await Promise.all(objects.map(async (object) => {
    const got = await db.storage.from(ASSET_BUCKET).download(object)
    if (got.error || !got.data) {
      console.error('deploy: a picture could not be read from storage', { asset: owner.get(object), code: (got.error as { name?: string } | null)?.name })
      throw Object.assign(new Error(`deploy: picture ${owner.get(object)} could not be read`), { infra: true })
    }
    return [object, new Uint8Array(await got.data.arrayBuffer())] as const
  })))
  return { pictures, reads, tooBig: null, missing, download }
}

const MODULES = () => join(PACKAGES(), 'library', 'modules')
const FONTS = () => join(PACKAGES(), 'library', 'fonts')

/** `packages/library/modules/` by module name — `pilot-theme.mjs`'s `moduleSources`, refusing a stray `.js` the same way. */
function moduleSources(): Record<string, string> {
  const files = readdirSync(MODULES()).filter((f) => f.endsWith('.js')).sort()
  const stray = files.filter((f) => !/^[a-z][a-z0-9-]*\.js$/.test(f))
  if (stray.length > 0) throw new Error(`packages/library/modules/ holds ${stray.join(', ')}, which is no module file name`)
  return Object.fromEntries(files.map((f) => [f.slice(0, -'.js'.length), readFileSync(join(MODULES(), f), 'utf8')]))
}

/** Ghost's vendored card scripts and stylesheets by chunk name, and its licence — `pilot-theme.mjs`'s `ghostCards`. */
function ghostCards(): CompileInput['ghostCards'] {
  const scripts = Object.fromEntries(
    chunkUniverse('js').filter((c) => /^[a-z0-9_]+$/.test(c)).map((c) => [c, readFileSync(join(ORBIT_WEEKLY_DIR(), 'vendor', 'cards', 'js', `${c}.js`), 'utf8')]),
  )
  const styles = Object.fromEntries(Object.entries(cardChunks()).filter(([c]) => /^[a-z0-9_]+$/.test(c)))
  return { scripts, styles, licence: readFileSync(join(ORBIT_WEEKLY_DIR(), 'vendor', 'LICENSE-ghost.txt'), 'utf8') }
}

/** The library as the compile asks it: a design the directory holds, validated and assembled once per read; undefined for
 *  an id it does not hold (the compile then refuses the doc naming it as a stale design, `REFUSAL.staleDesign`). */
function libraryReader(): (id: string) => SectionRegistryEntry | undefined {
  const ids = new Set(pilotIds())
  const held = new Map<string, SectionRegistryEntry>()
  return (id) => {
    if (!ids.has(id)) return undefined
    const known = held.get(id)
    if (known !== undefined) return known
    const entry = pilot(id)
    held.set(id, entry)
    return entry
  }
}

/** A query's error, thrown: every read here is infrastructure, which the run retries once (AD-20). */
function must<T>(answer: { data: T; error: { code?: string } | null }, what: string): T {
  // `infra` marks it for `run.ts`'s retry rule — a doc the editor's door refuses is thrown plain, and is never retried
  if (answer.error) throw Object.assign(new Error(`deploy: ${what} could not be read (${answer.error.code ?? 'error'})`), { infra: true })
  return answer.data
}

type ProjectRow = { name: string; slug: string; dark_enabled: boolean; posts_per_page: number; style_pack: unknown; language: string; rtl_ack_at?: string | null; credit_enabled?: boolean }

/** STORY 7.27c — `reads`' EDITABLE SUBSET: every row the compile read that the customer edits — the project (its name, slug,
 *  dark mode, page size, Style Pack and language, never `rtl_ack_at`, an acknowledgement and not a design), the stored docs, the
 *  custom settings, the translation overrides, the card designs, the routing and the Routes Manager templates' files. Never the
 *  Ghost version (the very thing that moves before a compatibility fix), the theme's number (it moves with each deploy) or its
 *  name (frozen per site). STORY 7.28 — and `credit`, the one decision `creditShown` makes over the plan and the stored switch:
 *  hashed once, so `credit_enabled` stays out of `project`, and a change of either (the switch, or the plan) moves the
 *  fingerprint — a stored artefact goes stale at Ship it, and a compatibility redeploy becomes an ordinary one */
export type Edits = {
  project: Omit<ProjectRow, 'rtl_ack_at' | 'credit_enabled'>
  credit: boolean
  templates: { template_key: string; doc: unknown }[]
  settings: CompileSetting[]
  overrides: { catalog_key: string; value: string }[]
  cards: unknown
  routing: unknown
  customs: string[]
}

/* EVERY LIST READ IS ORDERED (the review, 2026-10-19): Postgres returns rows in no promised order, and the staleness hash
   is over these reads as read — two reads of unchanged rows in another order would hash apart and make Ship it re-compile.
   The settings keep the editor's own order (`read.ts`: position, then created_at), which is the order the compile is handed. */
/** STORY 7.27c — THE ROW READS `reads` IS BUILT FROM, ordered and scoped by `user_id` (the service role's stand-in for RLS,
 *  and the user's own session's no-op): the rows the compile needs, and `edits`, their editable subset — `editsHash`'s input.
 *  ONE FUNCTION, which `compileInputOf` itself reads through, so the fingerprint a deploy stores and the one every door computes
 *  now (`editsNow`) can never drift apart. Null when the project is not the caller's
 *
 *  STORY 7.28 — AND THE ACCOUNT'S PLAN, beside the project row, for FR-J15's credit (`creditShown`). Its own `entitlements` row
 *  (the user's session reads it under RLS; the service role scoped by `user_id`), turned into a plan by `planFor` (`pro_past_due`
 *  is Pro); an absent row is Free (AD-28). A FAILED READ THROWS AS INFRA through `must`, so the run retries once (AD-20) and a
 *  second failure fails the deploy or export: a compile NEVER degrades to Free, because a blip would put the credit on a paying
 *  customer's live site. AD-28's Free-on-failure stays the rule for what the app shows (`readEntitlement`). */
export async function editsRead(db: SupabaseClient, a: { projectId: string; userId: string }) {
  const { projectId, userId } = a
  const [project, templates, settings, overrides, treatments, routing, customs, entitlement] = await Promise.all([
    db.from('projects').select('id, name, slug, dark_enabled, posts_per_page, style_pack, language, rtl_ack_at, credit_enabled').eq('id', projectId).eq('user_id', userId).maybeSingle(),
    db.from('project_templates').select('template_key, doc').eq('project_id', projectId).eq('user_id', userId).order('template_key'),
    db.from('custom_settings').select('key, type, group_name, visibility_condition, bound_to, position').eq('project_id', projectId).eq('user_id', userId).order('position').order('created_at'),
    db.from('translation_overrides').select('catalog_key, value').eq('project_id', projectId).eq('user_id', userId).order('catalog_key'),
    db.from('project_treatments').select('card_designs').eq('project_id', projectId).eq('user_id', userId).maybeSingle(),
    db.from('routes_config').select('config').eq('project_id', projectId).eq('user_id', userId).maybeSingle(),
    db.from('custom_templates').select('id, filename, display_name, kind, created_at').eq('project_id', projectId).eq('user_id', userId).eq('kind', 'routes').order('created_at'),
    db.from('entitlements').select('state').eq('user_id', userId).maybeSingle(),
  ])
  const p = must(project, 'the project') as ProjectRow | null
  if (p === null) return null
  const state = (must(entitlement, 'the plan') as { state: EntitlementState } | null)?.state
  const rows = (must(templates, 'the templates') ?? []) as { template_key: string; doc: unknown }[]
  const settingRows = (must(settings, 'the custom settings') ?? []) as CompileSetting[]
  const overrideRows = (must(overrides, 'the translations') ?? []) as { catalog_key: string; value: string }[]
  const cardRow = must(treatments, 'the card designs') as { card_designs: unknown } | null
  const routingRow = must(routing, 'the routing') as { config: unknown } | null
  const routeTemplates = templatesOf(must(customs, 'the custom templates') as Parameters<typeof templatesOf>[0])
  const rawRouting = routingRow?.config ?? {}
  const { rtl_ack_at: _ack, credit_enabled: enabled, ...edited } = p
  const edits: Edits = {
    project: edited,
    // the column defaults true, so only a stored false is the switch off
    credit: creditShown(planFor(state), enabled !== false),
    templates: rows,
    settings: settingRows,
    overrides: overrideRows,
    cards: cardRow?.card_designs ?? null,
    routing: rawRouting,
    customs: routeTemplates.map((t) => t.file),
  }
  return { project: p, cardRow, routeTemplates, edits }
}

/** STORY 7.27c — the project's fingerprint NOW (`editsHash` over `editsRead`'s `edits`), on whichever client the door reads with
 *  (the route's and the editor's are the user's own session, the compile's the service role — the same rows either way); null when
 *  the project is not the caller's. A failed read throws, as every read here */
export async function editsNow(db: SupabaseClient, a: { projectId: string; userId: string }): Promise<string | null> {
  const read = await editsRead(db, a)
  return read === null ? null : editsHash(read.edits)
}

export async function compileInputOf(a: { projectId: string; siteId: string | null; userId: string }, db: SupabaseClient): Promise<ProjectRead | null> {
  const { projectId, siteId, userId } = a
  // Story 7.26 — what an export does not read answers as nothing, never as a query
  const nothing = Promise.resolve({ data: null, error: null })
  const none = Promise.resolve({ data: [], error: null })
  const [edited, site, deploys, binding, exported] = await Promise.all([
    // Story 7.27c — the rows the customer edits, through the one read the fingerprint is taken from
    editsRead(db, { projectId, userId }),
    siteId === null ? nothing : db.from('sites').select('id, url, ghost_version, capability, site_settings').eq('id', siteId).eq('user_id', userId).is('disconnected_at', null).maybeSingle(),
    siteId === null ? none : db.from('deploys').select('version, activated, activated_at').eq('project_id', projectId).eq('site_id', siteId).eq('user_id', userId).in('status', ['uploaded', 'live']),
    siteId === null ? nothing : db.from('project_site_bindings').select('theme_name').eq('project_id', projectId).eq('site_id', siteId).eq('user_id', userId).maybeSingle(),
    // Story 7.26 — the export's own numbering: every finished export of this project
    siteId === null ? db.from('exports').select('version').eq('project_id', projectId).eq('user_id', userId) : none,
  ])
  const s = must(site, 'the site') as { url: string; ghost_version: string | null; capability: string; site_settings: unknown } | null
  if (edited === null || (siteId !== null && s === null)) return null
  const { project: p, cardRow, routeTemplates, edits } = edited
  const { templates: rows, settings: settingRows, overrides: overrideRows, routing: rawRouting } = edits
  const uploads = (must(deploys, 'the deploys') ?? []) as { version: string; activated: boolean; activated_at: string | null }[]
  const bound = (must(binding, 'the binding') as { theme_name: string } | null)?.theme_name ?? null
  // Story 7.24 — before the first accepted upload, the names every other project holds on this Ghost (any account): the rule
  // suffixes past them. It rides `reads`, so a name claimed between Run checks and Ship it makes the artefact stale and Ship it
  // recompiles under the next free name. A frozen name reads nothing more: it never changes
  const held = bound === null && siteId !== null ? await heldNamesIn(db, { siteId, userId, projectId }) : []

  // the routing, judged before the compile is asked anything: the same reader and validator the routes page saves through
  const parsed = parseRoutesConfig(rawRouting)
  const files = edits.customs
  const problems = validateRoutes(rawRouting, { templates: files })
  const config = parsed.ok ? parsed.config : null

  // the stored docs, through the editor's own door — page 2 into `pageTwo`, orphans skipped
  const current = new Set(routeTemplates.flatMap((t) => {
    const canvas = routeCanvasOf(t.file)
    return canvas === null ? [] : [templateKeyOf(canvas)]
  }))
  const docs: Record<string, ProjectDoc> = {}
  const pageTwo: Record<string, ProjectDoc> = {}
  // Story 7.29 — every doc that ships, by its key, for the pictures its visible sections place
  const shipped: { key: string; doc: ProjectDoc }[] = []
  // each design read once for the whole project, as `read.ts`' `entries` (the Review)
  const designs: Parameters<typeof docRefusal>[2] = {}
  for (const row of [...rows].sort((x, y) => (x.template_key < y.template_key ? -1 : 1))) {
    const key = row.template_key
    if (isRouteKey(key) && !current.has(key)) continue
    // STORY 7.27b — the editor's own resolution (`resolveDoc`), so the theme draws what the canvas draws: each value through its
    // control map, and a section whose design this library does not hold as the nearest design. `compile.ts`' `staleDesign`
    // stays as the pure compiler's backstop
    const resolved = resolveDoc(key, parseDoc(row.doc, key), designs)
    for (const f of resolved.fallbacks) console.error('compileInputOf: a stored design is not in this library, so the nearest one ships', { code: 'design_fallback', key: f.key, instanceId: f.instanceId, from: f.from, to: f.to })
    const doc = resolved.doc
    const refused = docRefusal(key, doc, designs)
    if (refused !== null) throw new Error(refused)
    const paged = canvasOfPageTwoKey(key)
    if (paged !== null) pageTwo[fileOf(paged)] = doc
    else docs[fileOfKey(key)] = doc
    shipped.push({ key, doc })
  }
  const library = libraryReader()
  // Story 7.29 — the owner's pictures those docs place, and the guard (the export's read too: `siteId` null changes nothing here)
  const pictures = await readPictures(db, { userId, ids: pictureIdsIn(shipped, library) })
  // the objects' bytes, filled by `loadPictures` when a compile follows (the Review)
  const loaded = new Map<string, Uint8Array>()

  const { pack, pairing, name: packName } = enginePackOf(p.style_pack)
  const activated = uploads
    .filter((u) => u.activated && typeof u.activated_at === 'string')
    .sort((x, y) => (String(x.activated_at) < String(y.activated_at) ? 1 : -1))[0]
  const prev = activated === undefined ? Number.NaN : versionNumber(activated.version)
  // Story 7.22 (DW-372): the highest number plus one — pruning keeps every row, so the number goes on. Story 7.26: an export's
  // is the highest EXPORT plus one
  const n = siteId === null ? nextVersion((must(exported, 'the exports') ?? []) as { version: string }[]) : nextVersion(uploads)
  const themeName = themeNameFor({ slug: p.slug, bound, held })
  const lists = config === null ? {} : Object.fromEntries([...listsOf(config)].map(([file, ls]) => [file, ls.map((l) => l.context)]))
  const menu = menuMajor(s?.ghost_version)
  const input: CompileInput = {
    templates: docs,
    pageTwo,
    ...(config === null ? {} : { routed: routedOf(config), lists, routes: routesYaml(config) }),
    library,
    pack,
    pairing,
    packName,
    pictures: pictures.pictures,
    pictureBytes: (object) => {
      const bytes = loaded.get(object)
      if (bytes === undefined) throw new Error(`deploy: ${object} was not read before the compile — a run calls loadPictures first`)
      return bytes
    },
    strings: resolveStrings(Object.fromEntries(overrideRows.map((r) => [r.catalog_key, r.value]))),
    // Story 9.1a — the site's version decides whether the menu partial nests Ghost's `+`/`-` prefixes (`split`, 6.5 on: `menuMajor`)
    ...(menu === undefined ? {} : { ghostMajor: menu }),
    language: p.language,
    postsPerPage: p.posts_per_page,
    theme: { name: themeName, version: versionOf(n), description: p.name },
    ...(cardRow?.card_designs == null ? {} : { cardDesigns: cardRow.card_designs }),
    fonts: (path) => readFileSync(join(FONTS(), path)),
    darkEnabled: p.dark_enabled !== false,
    modules: moduleSources(),
    ghostCards: ghostCards(),
    settings: settingRows,
    credit: edits.credit,
  }
  return {
    input,
    // the edits, with what the customer does not edit beside them: the whole project row (its RTL acknowledgement too), the Ghost
    // version, the number and the name — the same keys and values as before Story 7.27c split them
    // Story 7.29 — and the pictures read, only when there are any, so a project with none hashes as it did before the story
    reads: { ...edits, project: p, major: s?.ghost_version ?? null, n, themeName, ...(pictures.reads.length === 0 ? {} : { pictures: pictures.reads }) },
    edits,
    routing: { config, unreadable: !parsed.ok, problems },
    site: s,
    version: { n, prev: Number.isFinite(prev) ? prev : null },
    themeName,
    bound,
    projectName: p.name,
    rtlAckAt: typeof p.rtl_ack_at === 'string' ? p.rtl_ack_at : null,
    preset: presetIdIn(p.style_pack),
    tooBig: pictures.tooBig,
    missing: pictures.missing,
    loadPictures: async () => {
      for (const [object, bytes] of await pictures.download()) loaded.set(object, bytes)
    },
    names: Object.fromEntries(routeTemplates.flatMap((t) => {
      const canvas = routeCanvasOf(t.file)
      return canvas === null ? [] : [[canvas, t.name]]
    })),
  }
}
