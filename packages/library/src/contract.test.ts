// Story 7.27b — FR-J14's backward-compatibility contract: every schema rule and map rule of the spec's matrix against a release
// state built from the real A17 #1 and A17's content model, each red, then green; and `migrateDoc` — rename, re-value, drop,
// dark overrides, parked records, idempotence. The guard runs the same functions over each release's commit read from git.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapEntryFailures, mapFailures, migrateDoc, migratePair, schemaFailures, type ControlMigration, type LibraryState } from './contract.ts'
import type { CategoryContent, DesignJson } from './registry.ts'
import grid from '../designs/a17/1/design.json' with { type: 'json' }
import posts from '../designs/a17/content.json' with { type: 'json' }

const THEN: LibraryState = { designs: { 'a17/1': grid as unknown as DesignJson }, categories: { a17: posts as unknown as CategoryContent } }
/** the library now, as a copy of release 1's state to mutate */
const now = (): { designs: Record<string, DesignJson>; categories: Record<string, CategoryContent> } => structuredClone(THEN) as never
const design = (s: ReturnType<typeof now>) => s.designs['a17/1']!
const control = (s: ReturnType<typeof now>, name: string) => design(s).controlSchema.find((c) => c.name === name)!
const fails = (f: string[], pattern: RegExp) => assert.ok(f.some((x) => pattern.test(x)), `expected ${pattern} in ${JSON.stringify(f)}`)

test('today\'s library against itself: every rule holds, and the maps are empty', () => {
  assert.deepEqual(schemaFailures(THEN, THEN, 1), [])
  assert.deepEqual(mapFailures(THEN), [])
  assert.deepEqual(mapEntryFailures(THEN, THEN, { version: 2, entries: [] }), [])
})

test('a value removed with no map fails naming the design, the control, the value and the release; a map carries it', () => {
  const s = now()
  control(s, 'per-row').values = ['two', 'three']
  fails(schemaFailures(THEN, s, 3), /^a17\/1 · per-row: four — offered at release 3 and gone; keep it or map it$/)
  design(s).migrations = [{ control: 'per-row', values: { four: 'three' } }]
  assert.deepEqual(schemaFailures(THEN, s, 3), [], 'mapped to a value offered now')
  assert.deepEqual(mapFailures(s), [])
  // a map carrying it somewhere not offered is named too
  design(s).migrations = [{ control: 'per-row', values: { four: 'five' } }]
  fails(schemaFailures(THEN, s, 3), /^a17\/1 · per-row: four — offered at release 3, and its map carries it to per-row: five/)
})

test('a control renamed or dropped: only through the map', () => {
  const s = now()
  control(s, 'per-row').name = 'columns'
  fails(schemaFailures(THEN, s, 1), /^a17\/1 · per-row: two — offered at release 1 and gone/)
  design(s).migrations = [{ control: 'per-row', to: 'columns' }]
  assert.deepEqual(schemaFailures(THEN, s, 1), [])
  const d = now()
  design(d).controlSchema = design(d).controlSchema.filter((c) => c.name !== 'first-cell')
  fails(schemaFailures(THEN, d, 1), /^a17\/1 · first-cell: off — offered at release 1 and gone/)
  design(d).migrations = [{ control: 'first-cell', to: null }]
  assert.deepEqual(schemaFailures(THEN, d, 1), [])
  assert.deepEqual(mapFailures(d), [])
})

test('a map not total or live: a source still offered, a target not offered, a rename to nothing declared', () => {
  const s = now()
  design(s).migrations = [{ control: 'per-row', values: { four: 'three' } }]
  fails(mapFailures(s), /^a17\/1 · migrations\[0\] \(per-row\): four is still offered — a map's source is never live/)
  design(s).migrations = [{ control: 'ratio', to: 'shape' }]
  fails(mapFailures(s), /ratio is still a control of a17\/1/)
  fails(mapFailures(s), /renames ratio to shape, which a17\/1 does not declare/)
  control(s, 'per-row').values = ['two', 'three']
  design(s).migrations = [{ control: 'per-row', values: { four: 'nine' } }]
  fails(mapFailures(s), /carries four to nine, which a17\/1 does not offer/)
  // a chain is refused: a target offered now cannot be a source no longer offered
  design(s).migrations = [{ control: 'per-row', values: { four: 'three', three: 'two' } }]
  fails(mapFailures(s), /three is still offered/)
})

test('a map that changed needs a schema migration entry naming its design', () => {
  const s = now()
  control(s, 'per-row').values = ['two', 'three']
  design(s).migrations = [{ control: 'per-row', values: { four: 'three' } }]
  fails(mapEntryFailures(THEN, s, { version: 3, entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'x' }] }), /^a17\/1 · migrations — its map changed at release 3 and no "schema migration" entry names it/)
  assert.deepEqual(mapEntryFailures(THEN, s, { version: 3, entries: [{ kind: 'schema migration', ids: ['a17/1'], prose: 'x' }] }), [])
  // a design new at the release, map and all, needs one too; a design with no map, none
  fails(mapEntryFailures(null, s, { version: 3, entries: [] }), /its map changed at release 3/)
  assert.deepEqual(mapEntryFailures(null, THEN, { version: 3, entries: [] }), [])
})

test('a compile target or binding context lost, or a surface changed, fails', () => {
  const s = now()
  design(s).compileTarget = design(s).compileTarget.filter((t) => t !== 'tag.hbs')
  fails(schemaFailures(THEN, s, 1), /^a17\/1 · compileTarget: tag\.hbs — held at release 1 and gone; a compileTarget only grows/)
  const b = now()
  design(b).bindingContext = ['none']
  fails(schemaFailures(THEN, b, 1), /^a17\/1 · bindingContext: posts — held at release 1 and gone/)
  const v = now()
  design(v).surface = 'signup'
  fails(schemaFailures(THEN, v, 1), /^a17\/1 · surface: undefined at release 1, signup now/)
  // the control: growing is allowed
  const g = now()
  design(g).compileTarget = [...design(g).compileTarget, 'post.hbs']
  design(g).bindingContext = [...design(g).bindingContext, 'tags']
  assert.deepEqual(schemaFailures(THEN, g, 1), [])
})

test('a content prop removed, retyped, or a richtext mark dropped, fails — there is no content map', () => {
  const s = now()
  delete s.categories['a17']!.props['linkUrl']
  fails(schemaFailures(THEN, s, 1), /^a17 · linkUrl — a content prop at release 1 and gone/)
  const t = now()
  t.categories['a17']!.props['eyebrow']!.type = 'richtext'
  fails(schemaFailures(THEN, t, 1), /^a17 · eyebrow: a text at release 1 and a richtext now — a content prop keeps its type/)
  const m = now()
  m.categories['a17']!.props['title']!.marks = ['strong', 'em', 'u']
  fails(schemaFailures(THEN, m, 1), /^a17 · title: the a mark — allowed at release 1 and gone/)
  // the control: a prop added and a mark added are growth
  const g = now()
  g.categories['a17']!.props['kicker'] = { type: 'text', label: 'Kicker' }
  g.categories['a17']!.props['title']!.marks = ['strong', 'em', 'u', 'a', 's']
  assert.deepEqual(schemaFailures(THEN, g, 1), [])
})

test('a universal newly narrowed, or a narrowing that drops a value, fails; a narrowing that grows passes', () => {
  const s = now()
  design(s).universals = { ...design(s).universals, align: { values: ['start'], reason: 'x' } }
  fails(schemaFailures(THEN, s, 1), /^a17\/1 · universals\.align: undeclared at release 1 and narrowed now/)
  const d = now()
  design(d).universals!['bg']!.values = ['base', 'surface']
  fails(schemaFailures(THEN, d, 1), /^a17\/1 · universals\.bg: contrast — offered at release 1 and gone; a narrowing only grows/)
  const g = now()
  design(g).universals!['bg']!.values = ['base', 'surface', 'contrast', 'accent']
  assert.deepEqual(schemaFailures(THEN, g, 1), [])
})

test('the Review: a control that took a dark value loses it, a query key goes, or a prop\'s token goes — each fails; growth passes', () => {
  const s = now()
  control(s, 'per-row').darkOverride = true
  const was: LibraryState = { designs: { 'a17/1': structuredClone(design(s)) }, categories: THEN.categories }
  delete control(s, 'per-row').darkOverride
  fails(schemaFailures(was, s, 1), /^a17\/1 · per-row: took a dark value at release 1, and per-row takes none now/)
  // renamed through the map onto a control that takes none: the same; the map dropping it: no dark value is left to keep
  control(s, 'per-row').name = 'columns'
  design(s).migrations = [{ control: 'per-row', to: 'columns' }]
  fails(schemaFailures(was, s, 1), /per-row: took a dark value at release 1, and columns takes none now/)
  control(s, 'columns').darkOverride = true
  assert.deepEqual(schemaFailures(was, s, 1), [], 'carried to a control that takes one')
  const q = now()
  design(q).dataBindings = { posts: { source: 'posts' } }
  const held: LibraryState = { designs: { 'a17/1': structuredClone(design(q)) }, categories: THEN.categories }
  design(q).dataBindings = { feed: { source: 'posts' } }
  fails(schemaFailures(held, q, 1), /^a17\/1 · dataBindings\.posts — a query at release 1 and gone/)
  design(q).dataBindings = { posts: { source: 'posts' }, feed: { source: 'posts' } }
  assert.deepEqual(schemaFailures(held, q, 1), [], 'a query added is growth')
  const t = now()
  t.categories['a17']!.props['eyebrow']!.tokens = ['site.title', 'post.title']
  const tokened: LibraryState = { designs: THEN.designs, categories: structuredClone(t.categories) }
  t.categories['a17']!.props['eyebrow']!.tokens = ['site.title']
  fails(schemaFailures(tokened, t, 1), /^a17 · eyebrow: the post\.title token — accepted at release 1 and gone/)
  t.categories['a17']!.props['eyebrow']!.tokens = ['site.title', 'post.title', 'author.name']
  assert.deepEqual(schemaFailures(tokened, t, 1), [], 'a token added is growth')
})

/* ───────── migrateDoc ───────── */

const MAP: ControlMigration[] = [
  { control: 'per-row', values: { four: 'three' } },
  { control: 'ratio', to: 'shape' },
  { control: 'first-cell', to: null },
]
const entries: Record<string, { migrations?: ControlMigration[] }> = { 'a17/1': { migrations: MAP }, 'a17/2': {} }
const entryOf = (id: string) => entries[id]
const inst = (over: Record<string, unknown> = {}) => ({
  instanceId: 'i1', designId: 'a17/1', layerName: 'Grid',
  controls: { 'per-row': 'four', ratio: 'wide', 'first-cell': 'span', tag: 'hide' },
  darkOverrides: { 'per-row': 'four' },
  parkedControls: {} as Record<string, { controls: Record<string, unknown>; darkOverrides: Record<string, unknown> }>,
  ...over,
})

test('migrateDoc: re-value, rename and drop, on the live values and the dark overrides', () => {
  const doc = { schemaVersion: 1, instances: [inst()] }
  const out = migrateDoc(doc, entryOf)
  assert.deepEqual(out.instances[0]!.controls, { 'per-row': 'three', shape: 'wide', tag: 'hide' })
  assert.deepEqual(out.instances[0]!.darkOverrides, { 'per-row': 'three' })
  assert.deepEqual(doc.instances[0]!.controls, inst().controls, 'pure: the doc handed in is untouched')
})

test('migrateDoc: a parked record migrates by the map of the design it was parked under, never the instance\'s', () => {
  const doc = { schemaVersion: 1, instances: [inst({ designId: 'a17/2', controls: { 'per-row': 'four' }, darkOverrides: {}, parkedControls: { 'a17/1': { controls: { 'per-row': 'four', 'first-cell': 'span' }, darkOverrides: { ratio: 'square' } } } })] }
  const out = migrateDoc(doc, entryOf)
  assert.deepEqual(out.instances[0]!.controls, { 'per-row': 'four' }, 'a17/2 has no map: its own value stays')
  assert.deepEqual(out.instances[0]!.parkedControls, { 'a17/1': { controls: { 'per-row': 'three' }, darkOverrides: { shape: 'square' } } })
})

test('migrateDoc: idempotent, the same object when nothing moves, and an unknown design migrates nothing', () => {
  const doc = { schemaVersion: 1, instances: [inst()] }
  const once = migrateDoc(doc, entryOf)
  assert.deepEqual(migrateDoc(once, entryOf), once, 'applying twice is the same doc')
  assert.equal(migrateDoc(once, entryOf), once, 'and the very same object')
  const clean = { schemaVersion: 1, instances: [inst({ controls: { 'per-row': 'two' }, darkOverrides: {} })] }
  assert.equal(migrateDoc(clean, entryOf), clean)
  const stranger = { schemaVersion: 1, instances: [inst({ designId: 'a17/99' })] }
  assert.equal(migrateDoc(stranger, entryOf), stranger)
})

test('migrateDoc: a live value under a rename\'s target is never rewritten', () => {
  const doc = { schemaVersion: 1, instances: [inst({ controls: { ratio: 'wide', shape: 'square' }, darkOverrides: {} })] }
  assert.deepEqual(migrateDoc(doc, entryOf).instances[0]!.controls, { shape: 'square' })
})

test('migratePair is migrateDoc\'s rule for one pair — the guard\'s question', () => {
  assert.deepEqual(migratePair(MAP, 'per-row', 'four'), { control: 'per-row', value: 'three' })
  assert.deepEqual(migratePair(MAP, 'per-row', 'two'), { control: 'per-row', value: 'two' })
  assert.deepEqual(migratePair(MAP, 'ratio', 'wide'), { control: 'shape', value: 'wide' })
  assert.equal(migratePair(MAP, 'first-cell', 'span'), null)
  assert.deepEqual(migratePair([{ control: 'a', to: 'b', values: { x: 'y' } }], 'a', 'x'), { control: 'b', value: 'y' })
})
