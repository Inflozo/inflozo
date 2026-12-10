// Story 7.27a — FR-J14's machine-readable library changelog as code reads it: the releases, the newest one's number, and the
// rules over them — which entries a project's live site has not had, and a design's version at a release.
//
// One copy of each thing. `../CHANGELOG.json` is the record (the spine's path, AD-2): numbered releases, each its entries
// (kind, ids, one line of prose) and the digest of every library unit it changed. Release 1 is the baseline — no entries,
// every unit's digest. `node tools/check-library-release.mjs` computes the units' digests from disk and holds them equal to
// `foldDigests`, holds every change named by an entry, and reads every committed CHANGELOG.json from git so a release once
// committed is never edited. No count is written down, and no version is stored anywhere but here: a design's is derived.
//
// THE LIBRARY IS AD-2'S DATA PLUS THE PINS, and each unit is named exactly as an entry names it: a design `a17/1`, a
// category's content model `a17`, a preset by its id `paper`, and the parts every theme carries (`SHARED_UNITS`). Product code
// (`src/`, the compiler, the app) is not the library — a product fix rides every redeploy, as it always has.
//
// Pure under AD-1: this file imports only its JSON.

import changelogJson from '../CHANGELOG.json' with { type: 'json' }

/** FR-J14's kinds — the PRD's five, plus FR-C5's own "design update" and Story 7.7's gscan-pin "theme checker". STORY 7.27c — and
 *  FR-C5's "compatibility fix": a change that restores a design's behaviour under a Ghost release, filed as a release of its own
 *  (`docs/section-authoring.md` §6). It is held exactly as a `design update` is — it names units its release changed and covers
 *  their digests, `touches` treats it as every touching kind, and `designVersion` counts it, since it changes what a site draws.
 *  Only `fixOnly` reads the kind: a redeploy whose every pending entry is one may skip FR-J14's confirm (`compatOn`). */
export const ENTRY_KINDS = ['new design', 'superseded design', 'schema migration', 'catalog key', 'Style Pack', 'design update', 'theme checker', 'compatibility fix'] as const
export type EntryKind = (typeof ENTRY_KINDS)[number]

/** The parts every theme carries — each a unit of its own, and an entry naming one touches every project (R-301). In the
 *  order the Updates step lists them. */
export const SHARED_UNITS = ['strings', 'packs', 'modules', 'icons', 'fonts', 'gscan'] as const
export type SharedUnit = (typeof SHARED_UNITS)[number]

export type Entry = { readonly kind: EntryKind; readonly ids: readonly string[]; readonly prose: string }
export type Release = { readonly version: number; readonly date: string; readonly entries: readonly Entry[]; readonly digests: Readonly<Record<string, string>> }
export type Changelog = { readonly releases: readonly Release[] }

/** The record, as committed. */
// the JSON is read as data: its kinds are strings to TypeScript, and `check-library-release.mjs` holds each to ENTRY_KINDS
export const CHANGELOG: Changelog = changelogJson as unknown as Changelog

/** The newest release's number — what every compile is built from (one live library, no per-project pinning). */
export const libraryVersion = (c: Changelog = CHANGELOG): number => c.releases.at(-1)?.version ?? 0
export const LIBRARY_VERSION: number = libraryVersion()

/** A design's id (`a17/1`) and a category's (`a17`) — `placement.ts`' `byCategory` reads the same `a{n}` shape. */
export const DESIGN_ID = /^a\d+\/\d+$/
export const CATEGORY_ID = /^a\d+$/

/** `deploys.library_version` as stored (text) → the release it names. Null — a deploy made before Story 7.27a — is release 1,
 *  which is true by git: no library unit changed before this story's release 2. Anything else unreadable counts as release 1
 *  too, the side that asks. */
export const releaseOf = (stored: unknown): number => {
  const n = typeof stored === 'string' && /^\d+$/.test(stored) ? Number(stored) : typeof stored === 'number' && Number.isInteger(stored) ? stored : 1
  return n >= 1 ? n : 1
}

const HASH = /^[0-9a-f]{64}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** THE SHAPE, and every change covered — a sentence naming the release for each failure, none when it holds:
 *  - releases numbered 1, 2, 3 … by one, each dated `YYYY-MM-DD`;
 *  - release 1 has no entries; every later release has at least one, and records at least one digest (a release of supersede
 *    entries alone records none — Story 7.27b);
 *  - every entry's kind is `ENTRY_KINDS`', its `ids` non-empty strings, its prose one non-empty line;
 *  - every digest a SHA-256 in hex;
 *  - every unit a later release changed is named by one of its entries' ids — or, for `strings`, by any `catalog key` entry;
 *  - and the reverse (the review, 2026-11-30): a later release records only units it CHANGED (a digest equal to the one the
 *    releases before it left is no change), every id an entry names is a unit that release changed (a `catalog key` entry's
 *    release changes `strings`), and a `new design` entry names only a unit no earlier release holds — so no kind that asks
 *    nobody (`touches`) can carry a change to a design a site already has, and no entry asks for a change that never happened.
 *    STORY 7.27b — SUPERSEDING CHANGES NOTHING A SITE DRAWS: a `superseded design` entry names only design ids (`DESIGN_ID`) a
 *    release before it, or this one, holds; it covers no digest (a change to the design is a `design update`'s to name); and a
 *    release of supersede entries alone records no digest at all. */
export function changelogFailures(c: unknown): string[] {
  const out: string[] = []
  const releases = (c as { releases?: unknown } | null)?.releases
  if (!Array.isArray(releases) || releases.length === 0) return ['CHANGELOG.json holds no releases']
  /** every unit's digest as the releases before the one being read left it */
  const folded: Record<string, string> = {}
  releases.forEach((raw, i) => {
    const r = raw as Partial<Release> | null
    const at = `release ${typeof r?.version === 'number' ? r.version : `#${i + 1}`}`
    if (r?.version !== i + 1) out.push(`${at} — releases are numbered 1, 2, 3 … by one, and this one is at position ${i + 1}`)
    if (typeof r?.date !== 'string' || !DATE.test(r.date)) out.push(`${at} — its date is not YYYY-MM-DD`)
    const entries = Array.isArray(r?.entries) ? r.entries : null
    const digests = r?.digests !== null && typeof r?.digests === 'object' && !Array.isArray(r?.digests) ? r.digests : null
    if (entries === null) out.push(`${at} — it has no entries list`)
    if (digests === null) out.push(`${at} — it has no digests`)
    if (entries === null || digests === null) return
    if (i === 0 && entries.length > 0) out.push(`${at} — release 1 is the baseline and has no entries`)
    if (i > 0 && entries.length === 0) out.push(`${at} — a release after the first names what it changed in at least one entry`)
    // Story 7.27b: a release that only supersedes changes no file, so it records no digest — and records none
    const supersedeOnly = entries.length > 0 && entries.every((e) => (e as Entry | null)?.kind === 'superseded design')
    if (i > 0 && !supersedeOnly && Object.keys(digests).length === 0) out.push(`${at} — a release after the first records the digest of every unit it changed`)
    if (i > 0 && supersedeOnly && Object.keys(digests).length > 0) out.push(`${at} — a release of superseded designs alone changes nothing a site draws, so it records no digest`)
    for (const [unit, hash] of Object.entries(digests)) if (typeof hash !== 'string' || !HASH.test(hash)) out.push(`${at} — ${unit}'s digest is not a SHA-256`)
    entries.forEach((e, j) => {
      const entry = e as Partial<Entry> | null
      const where = `${at}, entry ${j + 1}`
      if (!(ENTRY_KINDS as readonly unknown[]).includes(entry?.kind)) out.push(`${where} — "${String(entry?.kind)}" is not a kind (${ENTRY_KINDS.join(', ')})`)
      if (!Array.isArray(entry?.ids) || entry.ids.length === 0 || entry.ids.some((id) => typeof id !== 'string' || id.trim() === '')) out.push(`${where} — its ids are empty`)
      if (typeof entry?.prose !== 'string' || entry.prose.trim() === '' || /[\r\n]/.test(entry.prose)) out.push(`${where} — its prose is not one line`)
    })
    if (i > 0) {
      // a `superseded design` entry covers no change: superseding moves no file (Story 7.27b)
      const named = new Set(entries.flatMap((e) => (Array.isArray((e as Entry | null)?.ids) && (e as Entry).kind !== 'superseded design' ? (e as Entry).ids : [])))
      const catalogKey = entries.some((e) => (e as Entry | null)?.kind === 'catalog key')
      for (const unit of Object.keys(digests)) {
        if (folded[unit] === digests[unit]) out.push(`${at} — ${unit}'s digest is the one it already had: a release records only the units it changed`)
        if (named.has(unit) || (unit === 'strings' && catalogKey)) continue
        out.push(`${at} — ${unit} changed and no entry names it`)
      }
      entries.forEach((e, j) => {
        const entry = e as Partial<Entry> | null
        if (!Array.isArray(entry?.ids)) return
        const where = `${at}, entry ${j + 1}`
        if (entry.kind === 'catalog key') {
          if (!Object.hasOwn(digests, 'strings')) out.push(`${where} — a catalog key entry, and this release did not change strings`)
          return
        }
        for (const id of entry.ids) {
          if (typeof id !== 'string') continue
          if (entry.kind === 'new design' && Object.hasOwn(folded, id)) out.push(`${where} — ${id} is not new: a "new design" entry names only a unit this release adds`)
          if (entry.kind === 'superseded design') {
            if (!DESIGN_ID.test(id) || !(Object.hasOwn(folded, id) || Object.hasOwn(digests, id))) out.push(`${where} — "${id}" is no design the library holds: a "superseded design" entry names designs, in a17/1's shape`)
            continue
          }
          if (!Object.hasOwn(digests, id)) out.push(`${where} — names ${id}, which this release did not change`)
        }
      })
    }
    for (const [unit, hash] of Object.entries(digests)) if (typeof hash === 'string') folded[unit] = hash
  })
  return out
}

/** THE FOLD: every unit's digest as the releases leave it — release 1's, each later release's over it. The guard holds this
 *  equal to the digests it computes from disk. */
export function foldDigests(releases: readonly Release[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const r of releases) Object.assign(out, r.digests)
  return out
}

/** Every entry of every release after `since`, in release order, each with its release's number. */
export const entriesSince = (since: number, c: Changelog = CHANGELOG): { release: number; entry: Entry }[] =>
  c.releases.filter((r) => r.version > since).flatMap((r) => r.entries.map((entry) => ({ release: r.version, entry })))

/** THE TOUCH RULE (R-301, Question 2 option 1): an entry touches a project when it names one of the designs the project's
 *  site carries (`designs`, the baseline's manifest — null, a deploy before Story 7.27a, is every design) or a category holding
 *  one, the project's preset, or a part every theme carries (a `catalog key` entry is the `strings` unit's). A new design or a
 *  superseded one never touches a project: its site does not change. */
export function touches(entry: Entry, project: { designs: ReadonlySet<string> | null; preset: string | null }): boolean {
  if (entry.kind === 'new design' || entry.kind === 'superseded design') return false
  if (entry.kind === 'catalog key') return true
  return entry.ids.some((id) =>
    (SHARED_UNITS as readonly string[]).includes(id)
    || (project.preset !== null && id === project.preset)
    || (DESIGN_ID.test(id) && (project.designs === null || project.designs.has(id)))
    || (CATEGORY_ID.test(id) && (project.designs === null || [...project.designs].some((d) => d.startsWith(`${id}/`)))))
}

/** STORY 7.27c — FR-C5'S NARROW EXEMPTION, as the entries say it: at least one, and every one a `compatibility fix`. A pending
 *  design update, Style Pack entry, theme checker or any other kind beside the fix makes the redeploy an ordinary one, which asks
 *  (`server/library-updates.ts`' `compatOn`, which also holds the project unchanged since its baseline). */
export const fixOnly = (entries: readonly Entry[]): boolean => entries.length > 0 && entries.every((e) => e.kind === 'compatibility fix')

/** A DESIGN'S VERSION at release `at`: 1, plus the number of releases up to `at` whose entries name it — a `new design` entry
 *  and (Story 7.27b) a `superseded design` one aside, since neither changes what a site draws. Derived, stored nowhere — the
 *  Updates step's chip is the version at the baseline's release → the version now. */
export const designVersion = (id: string, at: number, c: Changelog = CHANGELOG): number =>
  1 + c.releases.filter((r) => r.version <= at && r.entries.some((e) => e.kind !== 'new design' && e.kind !== 'superseded design' && e.ids.includes(id))).length

/** STORY 7.27b — THE SUPERSEDED DESIGNS: every id a `superseded design` entry names. Derived from the record and stored nowhere.
 *  The Section Picker (`offeredOn`) and the ring (`ringFor`, but for the instance's own design) leave them out; nothing else
 *  reads the set — a placed instance, synthesis, the compile and B14b draw a superseded design exactly as before, because a
 *  design is never deleted (FR-J14). */
export const supersededIn = (c: Changelog = CHANGELOG): ReadonlySet<string> =>
  new Set(c.releases.flatMap((r) => r.entries.filter((e) => e.kind === 'superseded design').flatMap((e) => e.ids)))
export const SUPERSEDED: ReadonlySet<string> = supersededIn()
