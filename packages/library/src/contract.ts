// Story 7.27b — FR-J14's backward-compatibility contract, as code: the schema rules every library release is held to against each
// earlier one (`schemaFailures`, `mapFailures`, `mapEntryFailures` — `tools/check-library-release.mjs` reads each release's state
// from git and calls them), and the control map applied at every door a stored doc enters through (`migrateDoc`).
//
// THE RULES, each failure naming the design or category, the field, and the release that held it:
//   - `compileTarget` and `bindingContext` never lose a member, and `surface` never changes;
//   - every (control, value) pair a release offered still lands, through the design's own `migrations`, on a pair it offers now —
//     or the map drops it. A control or a value therefore leaves only through the map: renamed, re-valued or dropped;
//   - a declared `universals` narrowing only grows, and a universal undeclared at a release is never newly narrowed;
//   - (the Review) a control that took a dark value still does, wherever its map carries it — or the map drops it — and a
//     `dataBindings` query key a release declared is still declared: a stored dark value and a stored Source, Count or Order
//     (`withData`, by that key) are settings a customer saved too;
//   - every content prop path is still declared with the same `type`, a richtext's `marks` and any prop's `tokens` only grow
//     (R-27: a token no longer accepted prints as literal text). There is no content map: a prop no design reads any more
//     stays in the category's union, unused;
//   - each map is held TOTAL and NOT LIVE: its sources are offered no more, its targets are offered now — so applying it twice
//     changes nothing, it never rewrites a live value, and a value Inflozo could have stored always has somewhere to go;
//   - a release whose design's map changed carries a `schema migration` entry naming that design.
//
// Pure, and its imports are types only, so the browser runs `migrateDoc` too (the editor's `designated`, over a kept local copy).

import type { Release } from './changelog.ts'
import type { CategoryContent, DesignJson } from './registry.ts'

/** One step of a design's control map, applied in array order: `to` omitted keeps the name, `to: null` drops the control, and
 *  `values` carries an old value to a new one. */
export type ControlMigration = { control: string; to?: string | null; values?: Readonly<Record<string, string>> }

/** What the rules compare: the designs and categories a release recorded, as their `design.json` and `content.json` stood then
 *  — and the library now. */
export type LibraryState = {
  designs: Readonly<Record<string, DesignJson>>
  categories: Readonly<Record<string, CategoryContent>>
}

/** Where one stored (control, value) pair lands through a map — or null where the map drops it. */
export function migratePair(map: readonly ControlMigration[], control: string, value: string): { control: string; value: string } | null {
  let c = control
  let v = value
  for (const m of map) {
    if (m.control !== c) continue
    if (m.to === null) return null
    if (m.values !== undefined && Object.hasOwn(m.values, v)) v = m.values[v] as string
    if (m.to !== undefined) c = m.to
  }
  return { control: c, value: v }
}

const offeredBy = (design: DesignJson): Map<string, readonly string[]> => new Map((design.controlSchema ?? []).map((c) => [c.name, c.values]))

/** THE SCHEMA RULES: the library `now` against the state a release held. Empty when the release's every schema still holds. A
 *  design or category gone is not here: the release guard refuses a unit that disappears (a design is never deleted). */
export function schemaFailures(then: LibraryState, now: LibraryState, release: number): string[] {
  const out: string[] = []
  const at = `release ${release}`
  for (const [id, was] of Object.entries(then.designs)) {
    const is = now.designs[id]
    if (is === undefined) continue
    for (const field of ['compileTarget', 'bindingContext'] as const) {
      const kept = new Set<string>(is[field] ?? [])
      for (const v of was[field] ?? []) if (!kept.has(v)) out.push(`${id} · ${field}: ${v} — held at ${at} and gone; a ${field} only grows`)
    }
    if (was.surface !== is.surface) out.push(`${id} · surface: ${String(was.surface)} at ${at}, ${String(is.surface)} now — a surface never changes`)
    const offered = offeredBy(is)
    for (const k of Object.keys(was.dataBindings ?? {})) {
      if (!Object.hasOwn(is.dataBindings ?? {}, k)) out.push(`${id} · dataBindings.${k} — a query at ${at} and gone; a stored Source, Count or Order is kept under its key, so a query key only grows`)
    }
    for (const c of was.controlSchema ?? []) {
      if (c.darkOverride === true) {
        const to = migratePair(is.migrations ?? [], c.name, c.values[0] ?? '')
        if (to !== null && offered.has(to.control) && (is.controlSchema ?? []).find((d) => d.name === to.control)?.darkOverride !== true) {
          out.push(`${id} · ${c.name}: took a dark value at ${at}, and ${to.control} takes none now — keep darkOverride, or drop the control through the map`)
        }
      }
      for (const v of c.values) {
        const landed = migratePair(is.migrations ?? [], c.name, v)
        if (landed === null || offered.get(landed.control)?.includes(landed.value)) continue
        out.push(landed.control === c.name && landed.value === v
          ? `${id} · ${c.name}: ${v} — offered at ${at} and gone; keep it or map it`
          : `${id} · ${c.name}: ${v} — offered at ${at}, and its map carries it to ${landed.control}: ${landed.value}, which ${id} does not offer now`)
      }
    }
    for (const [u, narrowing] of Object.entries(is.universals ?? {})) {
      const held = was.universals?.[u]
      if (held === undefined) {
        out.push(`${id} · universals.${u}: undeclared at ${at} and narrowed now — a universal is never newly narrowed`)
        continue
      }
      for (const v of held.values ?? []) if (!(narrowing.values ?? []).includes(v)) out.push(`${id} · universals.${u}: ${v} — offered at ${at} and gone; a narrowing only grows`)
    }
  }
  for (const [category, was] of Object.entries(then.categories)) {
    const is = now.categories[category]
    if (is === undefined) continue
    for (const [path, def] of Object.entries(was.props ?? {})) {
      const prop = is.props?.[path]
      if (prop === undefined) out.push(`${category} · ${path} — a content prop at ${at} and gone; content props only grow, and there is no content map`)
      else if (prop.type !== def.type) out.push(`${category} · ${path}: a ${def.type} at ${at} and a ${prop.type} now — a content prop keeps its type`)
      else {
        if (def.type === 'richtext') for (const mark of def.marks ?? []) if (!(prop.marks ?? []).includes(mark)) out.push(`${category} · ${path}: the ${mark} mark — allowed at ${at} and gone; a richtext's marks only grow`)
        for (const token of def.tokens ?? []) if (!(prop.tokens ?? []).includes(token)) out.push(`${category} · ${path}: the ${token} token — accepted at ${at} and gone; a prop's tokens only grow`)
      }
    }
  }
  return out
}

/** EACH MAP TOTAL AND NOT LIVE, over the library now: a re-value's old values are offered no more and its new ones are; a rename's
 *  or a drop's old control is declared no more, and a rename's new control is declared, offering every value it is carried to. */
export function mapFailures(now: LibraryState): string[] {
  const out: string[] = []
  for (const [id, design] of Object.entries(now.designs)) {
    const offered = offeredBy(design)
    for (const [j, m] of (design.migrations ?? []).entries()) {
      const where = `${id} · migrations[${j}] (${m.control})`
      if (m.to === undefined) {
        for (const [from, to] of Object.entries(m.values ?? {})) {
          if (offered.get(m.control)?.includes(from)) out.push(`${where}: ${from} is still offered — a map's source is never live`)
          if (!offered.get(m.control)?.includes(to)) out.push(`${where}: carries ${from} to ${to}, which ${id} does not offer`)
        }
        continue
      }
      if (offered.has(m.control)) out.push(`${where}: ${m.control} is still a control of ${id} — a map's source is never live`)
      if (m.to === null) continue
      if (!offered.has(m.to)) out.push(`${where}: renames ${m.control} to ${m.to}, which ${id} does not declare`)
      else for (const [from, to] of Object.entries(m.values ?? {})) if (!offered.get(m.to)?.includes(to)) out.push(`${where}: carries ${from} to ${m.to}: ${to}, which ${id} does not offer`)
    }
  }
  return out
}

/** A RELEASE WHOSE DESIGN'S MAP CHANGED NAMES IT in a `schema migration` entry. `before` is the state the design last stood at
 *  (null for none), `after` the release's own. */
export function mapEntryFailures(before: LibraryState | null, after: LibraryState, release: Pick<Release, 'version' | 'entries'>): string[] {
  const out: string[] = []
  for (const [id, design] of Object.entries(after.designs)) {
    if (JSON.stringify(design.migrations ?? []) === JSON.stringify(before?.designs[id]?.migrations ?? [])) continue
    if (release.entries.some((e) => e.kind === 'schema migration' && e.ids.includes(id))) continue
    out.push(`${id} · migrations — its map changed at release ${release.version} and no "schema migration" entry names it`)
  }
  return out
}

type Values = Readonly<Record<string, unknown>>
type Record_ = { controls: Values; darkOverrides: Values }
type Migratable = Record_ & { designId: string; parkedControls?: Readonly<Record<string, Record_>> }

/** One stored map of values through a control map, in order — the same object back when nothing moves. A value already stored
 *  under a map's target is the live one and stays (a map never rewrites a live value). */
function applyMap(map: readonly ControlMigration[], values: Values): Values {
  let out: Record<string, unknown> | null = null
  for (const m of map) {
    const from: Values = out ?? values
    if (!Object.hasOwn(from, m.control)) continue
    const v = from[m.control]
    const next = m.values !== undefined && typeof v === 'string' && Object.hasOwn(m.values, v) ? m.values[v] : v
    const target = m.to === undefined ? m.control : m.to
    if (target === m.control && next === v) continue
    out ??= { ...values }
    delete out[m.control]
    if (target !== null && !Object.hasOwn(out, target)) out[target] = next
  }
  return out ?? values
}

/** MIGRATE A STORED DOC: each instance's live values and dark overrides by its design's map, and each parked record by the map of
 *  the design it was parked under. Pure and idempotent; the same doc back when nothing moves, so a door that asks costs nothing.
 *  A design the library does not hold (`entryOf` answers undefined) migrates nothing — the fallback is the server's
 *  (`resolveDoc`). */
export function migrateDoc<D extends { instances: readonly Migratable[] }>(
  doc: D,
  entryOf: (designId: string) => { migrations?: readonly ControlMigration[] } | undefined,
): D {
  let moved = false
  const instances = doc.instances.map((i) => {
    const own = entryOf(i.designId)?.migrations ?? []
    const controls = applyMap(own, i.controls)
    const darkOverrides = applyMap(own, i.darkOverrides)
    let parked = i.parkedControls
    for (const [id, record] of Object.entries(i.parkedControls ?? {})) {
      const map = entryOf(id)?.migrations ?? []
      const c = applyMap(map, record.controls)
      const d = applyMap(map, record.darkOverrides)
      if (c !== record.controls || d !== record.darkOverrides) parked = { ...parked, [id]: { ...record, controls: c, darkOverrides: d } }
    }
    if (controls === i.controls && darkOverrides === i.darkOverrides && parked === i.parkedControls) return i
    moved = true
    return { ...i, controls, darkOverrides, ...(parked === undefined ? {} : { parkedControls: parked }) }
  })
  return moved ? ({ ...doc, instances } as unknown as D) : doc
}
