import { byCategory, CATEGORY_ID, CHANGELOG, DESIGN_ID, designVersion, entriesSince, fixOnly, libraryVersion, releaseOf, SHARED_UNITS, touches, type Changelog, type SharedUnit } from '@inflozo/library'
import { presetOf } from '@inflozo/library/packs'
import type { SupabaseClient } from '@supabase/supabase-js'
import { UPDATE_WORDS, type LibraryUpdates, type UpdateRow } from '../lib/library-updates.ts'
import { pilot, pilotIds } from '../lib/pilots.ts'

/**
 * STORY 7.27a — WHAT IS PENDING FOR A PROJECT'S SITE (FR-J14, R-301), read on the server. Server only: it reads the library's
 * designs for their names (`lib/pilots.ts`).
 *
 * THE BASELINE IS DRIFT'S (R-287): the newest upload of this project that Ghost accepted on the linked site, with the release it
 * was built from (`deploys.library_version`) and the designs it carried (`deploys.variant_manifest`). No such row — a first deploy
 * to the site — is nothing to consent to. A null release is release 1 (true by git); a null manifest is every design (the safe side).
 *
 * THE RULE is the library's (`entriesSince` and `touches`, `packages/library/src/changelog.ts`): every entry after the baseline's
 * release that names a design the site carries or its category, the project's preset, or a part every theme carries. A new design
 * elsewhere never asks — the site does not change. The comparison is release numbers, never a time or a hash.
 *
 * THE ROWS are B14b's, in its order: each touched design (its name, its entries' lines in release order, `v{then} → v{now}`), in
 * category order; then each touched category, then the Style Pack, then the parts every theme carries. The changelog is a parameter
 * so a test hands in its own.
 */

/** the designs a manifest carries; null — no manifest, a deploy made before 7.27a — is every design */
export const designsOf = (manifest: unknown): Set<string> | null =>
  Array.isArray(manifest) ? new Set(manifest.flatMap((m) => (typeof (m as { designId?: unknown } | null)?.designId === 'string' ? [(m as { designId: string }).designId] : []))) : null

/** Every entry after `since` that touches the site — the one rule the route, the editor, Projects and Ship it's re-make ask */
export function pendingEntries(a: { since: number; manifest: unknown; preset: string | null }, c: Changelog = CHANGELOG) {
  const project = { designs: designsOf(a.manifest), preset: a.preset }
  return entriesSince(a.since, c).filter(({ entry }) => touches(entry, project))
}

/** a design's name and a category's title, read once per process: the library is bundled with the release, so neither changes
 *  under one. An id the library does not hold (the guard refuses one in an entry) is said as itself */
const names = new Map<string, string>()
const nameOf = (key: string, read: () => string): string => {
  const known = names.get(key)
  if (known !== undefined) return known
  const name = read()
  names.set(key, name)
  return name
}
const designName = (id: string) => nameOf(id, () => (pilotIds().includes(id) ? pilot(id).name : id))
const categoryName = (id: string) => nameOf(`category:${id}`, () => {
  const any = pilotIds().find((d) => d.startsWith(`${id}/`))
  return any === undefined ? id : pilot(any).categoryTitle
})

type Group = 0 | 1 | 2 | 3
/** a row's place: designs, categories, the Style Pack, the parts every theme carries */
const groupOf = (id: string): Group => (DESIGN_ID.test(id) ? 0 : CATEGORY_ID.test(id) ? 1 : (SHARED_UNITS as readonly string[]).includes(id) ? 3 : 2)
const orderOf = (a: string, b: string): number => {
  const ga = groupOf(a)
  const gb = groupOf(b)
  if (ga !== gb) return ga - gb
  if (ga === 3) return SHARED_UNITS.indexOf(a as SharedUnit) - SHARED_UNITS.indexOf(b as SharedUnit)
  const [ca = '', na = '0'] = a.split('/')
  const [cb = '', nb = '0'] = b.split('/')
  return byCategory(ca, cb) || Number(na) - Number(nb) || (a < b ? -1 : a > b ? 1 : 0)
}

/** B14B'S ROWS for a site whose baseline is release `since` with this manifest and preset, or null when nothing touches it */
export function updatesFor(a: { since: number; manifest: unknown; preset: string | null }, c: Changelog = CHANGELOG): LibraryUpdates | null {
  const project = { designs: designsOf(a.manifest), preset: a.preset }
  const lines = new Map<string, string[]>()
  for (const { entry } of pendingEntries(a, c)) {
    // a catalog key entry is the `strings` unit's; otherwise each id it names that touches the site is a row of its own
    const ids = entry.kind === 'catalog key' ? ['strings'] : entry.ids.filter((id) => touches({ ...entry, ids: [id] }, project))
    for (const id of ids) lines.set(id, [...(lines.get(id) ?? []), entry.prose])
  }
  if (lines.size === 0) return null
  const now = libraryVersion(c)
  const rows = [...lines.keys()].sort(orderOf).map((id): UpdateRow => {
    const said = lines.get(id) as string[]
    switch (groupOf(id)) {
      case 0:
        return { kind: 'design', title: designName(id), lines: said, from: designVersion(id, a.since, c), to: designVersion(id, now, c) }
      case 1:
        return { kind: 'other', title: categoryName(id), lines: said }
      case 3:
        return { kind: 'other', title: UPDATE_WORDS.shared[id as SharedUnit], lines: said }
      default:
        return { kind: 'other', title: presetOf(id)?.name ?? id, lines: said }
    }
  })
  return { version: String(now), rows }
}

/** A baseline as `deploys.baseline` reads it (`server/deploy/deploy-io.ts`). STORY 7.27c — with its fingerprint of what the
 *  customer edits (`edits_sha256`, `editsHash`), null on a deploy made before the story */
export type Baseline = { library_version: string | null; variant_manifest: unknown; edits_sha256?: string | null } | null

/**
 * STORY 7.27c — FR-C5'S COMPATIBILITY REDEPLOY, ONE RULE, asked at every door: the route (Run checks without the lock or a
 * consent), every Ship it of such a job (`run.ts`, the baseline read `except` its own deploy, over the fingerprint of what would
 * ship), the editor's read (`read.ts`) and
 * Projects (B14a's compat form). A redeploy is one when all four hold:
 *   1. the project's linked site is connected (`connected` — nothing ships to a disconnected one);
 *   2. it has a baseline (drift's: the newest upload Ghost accepted, R-287);
 *   3. the entries pending for it (`pendingEntries`, R-301) are at least one, and every one a `compatibility fix` (`fixOnly`);
 *   4. the project's fingerprint NOW (`edits`, `editsHash` over `editsRead`) equals the baseline's `edits_sha256`.
 * Then the rows are `updatesFor`'s with `compat: true`; otherwise they are the plain rows (or null), and the redeploy is the
 * ordinary one, which asks — a site not connected included (1 breaks compat, never the rows: the route's consent still stands). NULL IS NEVER EQUAL: a baseline from before this story, or a fingerprint that could not be read, is
 * the safe side. `edits` is read only when 1–3 hold — no fix pending, no read: today no reader pays for it.
 *
 * NARROW BY CONSTRUCTION: a pending design update, Style Pack entry, theme checker or any other kind beside the fix breaks 3, and
 * any edit since the ship — the customer's own Style Pack included, which `projects.style_pack` carries — breaks 4. The page's
 * `compat` is a hint: every door asks again on the rows as they stand, so a stale hint costs one more question, never a change
 * shipped unasked.
 */
export async function compatOn(
  a: { connected: boolean; baseline: Baseline; preset: string | null; edits: () => Promise<string | null> },
  c: Changelog = CHANGELOG,
): Promise<LibraryUpdates | null> {
  if (a.baseline === null) return null
  const at = { since: releaseOf(a.baseline.library_version), manifest: a.baseline.variant_manifest ?? null, preset: a.preset }
  const updates = updatesFor(at, c)
  const stored = a.baseline.edits_sha256 ?? null
  // the review: a site not connected (or a sites read that failed) is never compat — but its pending rows still stand, so the
  // route's FR-J14 consent still asks (7.27a); answering null here started the job as `normal`, consent skipped
  if (!a.connected || updates === null || stored === null || !fixOnly(pendingEntries(at, c).map((p) => p.entry))) return updates
  return (await a.edits()) === stored ? { ...updates, compat: true } : updates
}

/** THE READ AND THE RULE: the project's baseline on the site, then `compatOn` (Story 7.27c; `updatesFor`'s rows, `compat` when they
 *  are a compatibility redeploy) — null when there is no baseline (a first deploy to the site) or nothing touches it. A read that
 *  fails throws: the route answers 502 and starts nothing (fail closed) */
export async function pendingFor(
  a: { projectId: string; siteId: string; userId: string; preset: string | null; except?: string; connected: boolean; edits: () => Promise<string | null> },
  io: { deploys: { baseline: (b: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<Baseline> } },
  c: Changelog = CHANGELOG,
): Promise<LibraryUpdates | null> {
  const base = await io.deploys.baseline({ projectId: a.projectId, siteId: a.siteId, userId: a.userId, ...(a.except === undefined ? {} : { except: a.except }) })
  return compatOn({ connected: a.connected, baseline: base, preset: a.preset, edits: a.edits }, c)
}

/** THE BASELINE'S READ through the user's own session (RLS decides the rows are theirs): this project's newest upload Ghost accepted
 *  on the site, drift's order (R-287) — `accepted_at`, then `created_at` — with the release it was built from, the designs it
 *  carried and (Story 7.27c) its fingerprint of what the customer edits. One copy for Projects (B14a) and the editor (B14b at mount) */
export const baselineRead = (sb: SupabaseClient, projectId: string, siteId: string) =>
  sb.from('deploys').select('library_version, variant_manifest, edits_sha256').eq('project_id', projectId).eq('site_id', siteId).in('status', ['uploaded', 'live'])
    .order('accepted_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(1)

/** THE ONE READING of that answer (the review, 2026-11-30), so the card and the step can never disagree: none while the linked
 *  site is not connected (nothing ships there, and Ship it says so), none with no baseline (a first deploy to the site), else
 *  `compatOn` (Story 7.27c) over the baseline's release, its manifest, its fingerprint and the project's preset — `edits` the
 *  project's fingerprint now, read only when the pending set is fix-only. A read that failed is logged by code and counted as none
 *  (a fingerprint that failed, as not equal) — the deploy route reads again and judges Run checks on what IT finds, so a failed
 *  read here never ships an update unasked */
export async function updatesOnBaseline(
  a: { read: { data: unknown[] | null; error: { code?: string } | null } | null; stylePack: unknown; connected: boolean; where: string; edits: () => Promise<string | null> },
  c: Changelog = CHANGELOG,
): Promise<LibraryUpdates | null> {
  if (!a.connected || a.read === null) return null
  if (a.read.error) {
    console.error(`${a.where}: the library baseline could not be read`, { code: a.read.error.code })
    return null
  }
  const base = a.read.data?.[0] as { library_version?: unknown; variant_manifest?: unknown; edits_sha256?: unknown } | undefined
  if (base === undefined) return null
  const edits = () => a.edits().catch((e: unknown) => {
    console.error(`${a.where}: the project's fingerprint could not be read, so no compatibility redeploy is offered`, { code: (e as { code?: string } | null)?.code })
    return null
  })
  return compatOn({
    connected: true,
    baseline: { library_version: (base.library_version ?? null) as string | null, variant_manifest: base.variant_manifest ?? null, edits_sha256: typeof base.edits_sha256 === 'string' ? base.edits_sha256 : null },
    preset: presetIdIn(a.stylePack),
    edits,
  }, c)
}

/** a stored `style_pack`'s preset, as the touch rule names it (`projects.style_pack.preset`), or null */
export const presetIdIn = (stylePack: unknown): string | null => {
  const preset = (stylePack as { preset?: unknown } | null | undefined)?.preset
  return typeof preset === 'string' && preset !== '' ? preset : null
}
