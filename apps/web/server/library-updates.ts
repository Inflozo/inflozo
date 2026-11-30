import { byCategory, CATEGORY_ID, CHANGELOG, DESIGN_ID, designVersion, entriesSince, libraryVersion, releaseOf, SHARED_UNITS, touches, type Changelog, type SharedUnit } from '@inflozo/library'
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

/** A baseline as `deploys.baseline` reads it (`server/deploy/deploy-io.ts`) */
export type Baseline = { library_version: string | null; variant_manifest: unknown } | null
/** THE READ AND THE RULE: the project's baseline on the site, then `updatesFor` — null when there is no baseline (a first deploy
 *  to the site) or nothing touches it. A read that fails throws: the route answers 502 and starts nothing (fail closed) */
export async function pendingFor(
  a: { projectId: string; siteId: string; userId: string; preset: string | null; except?: string },
  io: { deploys: { baseline: (b: { projectId: string; siteId: string; userId: string; except?: string }) => Promise<Baseline> } },
  c: Changelog = CHANGELOG,
): Promise<LibraryUpdates | null> {
  const base = await io.deploys.baseline({ projectId: a.projectId, siteId: a.siteId, userId: a.userId, ...(a.except === undefined ? {} : { except: a.except }) })
  return base === null ? null : updatesFor({ since: releaseOf(base.library_version), manifest: base.variant_manifest, preset: a.preset }, c)
}

/** THE BASELINE'S READ through the user's own session (RLS decides the rows are theirs): this project's newest upload Ghost accepted
 *  on the site, drift's order (R-287) — `accepted_at`, then `created_at` — with the release it was built from and the designs it
 *  carried. One copy for Projects (B14a) and the editor (B14b at mount) */
export const baselineRead = (sb: SupabaseClient, projectId: string, siteId: string) =>
  sb.from('deploys').select('library_version, variant_manifest').eq('project_id', projectId).eq('site_id', siteId).in('status', ['uploaded', 'live'])
    .order('accepted_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(1)

/** THE ONE READING of that answer (the review, 2026-11-30), so the card and the step can never disagree: none while the linked
 *  site is not connected (nothing ships there, and Ship it says so), none with no baseline (a first deploy to the site), else
 *  `updatesFor` over the baseline's release, its manifest and the project's preset. A read that failed is logged by code and
 *  counted as none — the deploy route reads again and refuses Run checks on what IT finds, so a failed read here never ships an
 *  update unasked */
export function updatesOnBaseline(
  a: { read: { data: unknown[] | null; error: { code?: string } | null } | null; stylePack: unknown; connected: boolean; where: string },
  c: Changelog = CHANGELOG,
): LibraryUpdates | null {
  if (!a.connected || a.read === null) return null
  if (a.read.error) {
    console.error(`${a.where}: the library baseline could not be read`, { code: a.read.error.code })
    return null
  }
  const base = a.read.data?.[0] as { library_version?: unknown; variant_manifest?: unknown } | undefined
  return base === undefined ? null : updatesFor({ since: releaseOf(base.library_version), manifest: base.variant_manifest ?? null, preset: presetIdIn(a.stylePack) }, c)
}

/** a stored `style_pack`'s preset, as the touch rule names it (`projects.style_pack.preset`), or null */
export const presetIdIn = (stylePack: unknown): string | null => {
  const preset = (stylePack as { preset?: unknown } | null | undefined)?.preset
  return typeof preset === 'string' && preset !== '' ? preset : null
}
