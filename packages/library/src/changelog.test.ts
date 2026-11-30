// Story 7.27a — the changelog's own rules over a synthetic record, and the real one holding all of them. The units' digests
// are computed from disk and held to the fold by `tools/check-library-release.mjs`, which can read files and git.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CHANGELOG, changelogFailures, designVersion, entriesSince, ENTRY_KINDS, fixOnly, foldDigests, LIBRARY_VERSION, libraryVersion, releaseOf, SHARED_UNITS, SUPERSEDED, supersededIn, touches,
  type Changelog, type Entry,
} from './changelog.ts'

const h = (c: string) => c.repeat(64)
const entry = (kind: Entry['kind'], ids: string[], prose = 'A fix.'): Entry => ({ kind, ids, prose })
/** release 1 the baseline; 2 updates a17/1; 3 adds a17/2 (a new design) and fixes Paper; 4 moves the gscan pin and a17/1 again */
const LOG: Changelog = {
  releases: [
    { version: 1, date: '2026-11-30', entries: [], digests: { 'a17/1': h('1'), a17: h('2'), paper: h('3'), gscan: h('4') } },
    { version: 2, date: '2026-12-01', entries: [entry('design update', ['a17/1'], 'Photos wait.')], digests: { 'a17/1': h('5') } },
    { version: 3, date: '2026-12-02', entries: [entry('new design', ['a17/2']), entry('Style Pack', ['paper'], 'Paper fixed.')], digests: { 'a17/2': h('6'), paper: h('7') } },
    { version: 4, date: '2026-12-03', entries: [entry('theme checker', ['gscan'], 'A newer check.'), entry('design update', ['a17/1'], 'Cards even.')], digests: { gscan: h('8'), 'a17/1': h('9') } },
  ],
}
const fails = (c: unknown, pattern: RegExp) => {
  const f = changelogFailures(c)
  assert.ok(f.some((x) => pattern.test(x)), `expected ${pattern} in ${JSON.stringify(f)}`)
}
const copy = (): { releases: Record<string, unknown>[] } => structuredClone(LOG) as never

test('the committed record holds every rule, and its newest release is LIBRARY_VERSION', () => {
  assert.deepEqual(changelogFailures(CHANGELOG), [])
  assert.equal(LIBRARY_VERSION, CHANGELOG.releases.at(-1)?.version)
  assert.equal(libraryVersion(LOG), 4)
  // the control: the same rules are not vacuous on it
  assert.ok(changelogFailures({ releases: [{ ...CHANGELOG.releases[0], entries: [entry('design update', ['a17/1'])] }] }).length > 0)
})

test('the synthetic record is clean, so each failure below is its mutation\'s', () => {
  assert.deepEqual(changelogFailures(LOG), [])
})

test('the fold: release 1\'s digests, each later release\'s over them', () => {
  assert.deepEqual(foldDigests(LOG.releases), { 'a17/1': h('9'), a17: h('2'), paper: h('7'), gscan: h('8'), 'a17/2': h('6') })
  assert.deepEqual(foldDigests(LOG.releases.slice(0, 2)), { 'a17/1': h('5'), a17: h('2'), paper: h('3'), gscan: h('4') })
})

test('a stored library_version: null (a deploy before 7.27a) and anything unreadable are release 1; a number is itself', () => {
  assert.equal(releaseOf(null), 1)
  assert.equal(releaseOf(undefined), 1)
  assert.equal(releaseOf('junk'), 1)
  assert.equal(releaseOf('0'), 1)
  assert.equal(releaseOf('3'), 3)
  assert.equal(releaseOf(3), 3)
})

test('entriesSince: every entry after the release, in release order, with its release', () => {
  assert.deepEqual(entriesSince(2, LOG).map((e) => [e.release, e.entry.kind]), [[3, 'new design'], [3, 'Style Pack'], [4, 'theme checker'], [4, 'design update']])
  assert.deepEqual(entriesSince(4, LOG), [])
  assert.equal(entriesSince(1, LOG).length, 5)
})

test('the touch rule (R-301): a design the site carries, a category holding one, its preset, a shared part — and never a new or superseded design', () => {
  const site = { designs: new Set(['a17/1']), preset: 'paper' }
  assert.equal(touches(entry('design update', ['a17/1']), site), true)
  assert.equal(touches(entry('design update', ['a4/13']), site), false, 'a design the site does not carry')
  assert.equal(touches(entry('schema migration', ['a17']), site), true, 'the category holding it')
  assert.equal(touches(entry('schema migration', ['a4']), site), false, 'a category holding none of its designs')
  assert.equal(touches(entry('schema migration', ['a1']), { designs: new Set(['a17/1']), preset: null }), false, 'a1 is no prefix of a17/1')
  assert.equal(touches(entry('Style Pack', ['paper']), site), true, 'its preset')
  assert.equal(touches(entry('Style Pack', ['ink']), site), false, 'another preset')
  assert.equal(touches(entry('Style Pack', ['paper']), { ...site, preset: null }), false, 'a project with no library preset')
  for (const unit of SHARED_UNITS) assert.equal(touches(entry('design update', [unit]), { designs: new Set(), preset: null }), true, `${unit} touches every project`)
  assert.equal(touches(entry('catalog key', ['nav.menu']), { designs: new Set(), preset: null }), true, 'a catalog key entry is the strings unit')
  assert.equal(touches(entry('theme checker', ['gscan']), { designs: new Set(), preset: null }), true)
  assert.equal(touches(entry('new design', ['a17/1']), site), false, 'a new design never touches')
  assert.equal(touches(entry('superseded design', ['a17/1']), site), false, 'a superseded design never touches')
  assert.equal(touches(entry('new design', ['strings']), site), false, 'not even naming a shared part')
})

test('a null manifest (a deploy before 7.27a) counts as holding every design and every category', () => {
  const unknown = { designs: null, preset: null }
  assert.equal(touches(entry('design update', ['a4/13']), unknown), true)
  assert.equal(touches(entry('schema migration', ['a24']), unknown), true)
  assert.equal(touches(entry('Style Pack', ['paper']), unknown), false, 'a preset is still the project\'s own')
  assert.equal(touches(entry('new design', ['a4/14']), unknown), false)
})

test('designVersion: 1, plus each release up to `at` whose non-new-design entries name it — never stored', () => {
  assert.equal(designVersion('a17/1', 1, LOG), 1)
  assert.equal(designVersion('a17/1', 2, LOG), 2)
  assert.equal(designVersion('a17/1', 3, LOG), 2)
  assert.equal(designVersion('a17/1', 4, LOG), 3)
  assert.equal(designVersion('a17/2', 4, LOG), 1, 'a new design starts at 1')
  assert.equal(designVersion('a4/13', 4, LOG), 1, 'a design no release names')
  // the real record: DW-348 is release 2's one entry (R-302)
  assert.equal(designVersion('a17/1', 1), 1)
  assert.equal(designVersion('a17/1', LIBRARY_VERSION), 1 + CHANGELOG.releases.filter((r) => r.entries.some((e) => e.kind !== 'new design' && e.ids.includes('a17/1'))).length)
})

test('every shape rule fires, naming its release', () => {
  fails({ releases: [] }, /holds no releases/)
  fails(null, /holds no releases/)
  let c = copy()
  c.releases[3]!['version'] = 5
  fails(c, /^release 5 — releases are numbered 1, 2, 3 … by one/)
  c = copy()
  c.releases[0]!['entries'] = [entry('design update', ['a17/1'])]
  fails(c, /^release 1 — release 1 is the baseline and has no entries/)
  c = copy()
  c.releases[1]!['entries'] = []
  fails(c, /^release 2 — a release after the first names what it changed/)
  c = copy()
  c.releases[1]!['digests'] = {}
  fails(c, /^release 2 — a release after the first records the digest/)
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['kind'] = 'tweak'
  fails(c, /^release 2, entry 1 — "tweak" is not a kind/)
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['prose'] = ''
  fails(c, /^release 2, entry 1 — its prose is not one line/)
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['prose'] = 'one\ntwo'
  fails(c, /^release 2, entry 1 — its prose is not one line/)
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['ids'] = []
  fails(c, /^release 2, entry 1 — its ids are empty/)
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['ids'] = ['']
  fails(c, /^release 2, entry 1 — its ids are empty/)
  c = copy()
  c.releases[1]!['date'] = 'yesterday'
  fails(c, /^release 2 — its date is not YYYY-MM-DD/)
  c = copy()
  c.releases[1]!['digests'] = { 'a17/1': 'abc' }
  fails(c, /^release 2 — a17\/1's digest is not a SHA-256/)
})

test('coverage: a unit a release changed is named by one of its entries — strings by any catalog key entry', () => {
  let c = copy()
  c.releases[1]!['digests'] = { 'a17/1': h('5'), icons: h('a') }
  fails(c, /^release 2 — icons changed and no entry names it/)
  c = copy()
  c.releases[1]!['digests'] = { strings: h('b') }
  fails(c, /^release 2 — strings changed and no entry names it/)
  c.releases[1]!['entries'] = [entry('catalog key', ['nav.menu'])]
  assert.deepEqual(changelogFailures(c), [], 'a catalog key entry covers strings')
})

test('the reverse (the review): a release records only real changes, its entries name only what it changed, and a new design is new', () => {
  // a digest equal to the one the earlier releases left is no change — it would raise a design's version for nothing
  let c = copy()
  c.releases[3]!['digests'] = { gscan: h('8'), 'a17/1': h('5') }
  fails(c, /^release 4 — a17\/1's digest is the one it already had/)
  // an entry naming a unit its release did not change asks every site carrying it for a change that never happened
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[]).push(entry('design update', ['a4/13'], 'Nothing.'))
  fails(c, /^release 2, entry 2 — names a4\/13, which this release did not change/)
  // a catalog key entry whose release did not change strings
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[]).push(entry('catalog key', ['nav.menu']))
  fails(c, /^release 2, entry 2 — a catalog key entry, and this release did not change strings/)
  // a change to a design a site already carries, filed as a new design, would ask nobody (`touches`) — refused
  c = copy()
  ;(c.releases[1]!['entries'] as Record<string, unknown>[])[0]!['kind'] = 'new design'
  fails(c, /^release 2, entry 1 — a17\/1 is not new/)
  // a superseded design names a design the record holds, whatever its release's digests (Story 7.27b)
  c = copy()
  ;(c.releases[3]!['entries'] as Record<string, unknown>[]).push(entry('superseded design', ['a17/2']))
  assert.deepEqual(changelogFailures(c), [])
  // a malformed entry is a sentence naming its release, never a throw
  c = copy()
  ;(c.releases[1]!['entries'] as unknown[]).push(null)
  fails(c, /^release 2, entry 2 — "undefined" is not a kind/)
})

/* ───────── STORY 7.27b — superseding is a release fact, and nothing more ───────── */

/** release 5 supersedes a17/2 and nothing else: no file moves, so no digest */
const SUPERSEDING: Changelog = { releases: [...LOG.releases, { version: 5, date: '2026-12-04', entries: [entry('superseded design', ['a17/2'], 'Three Up does it better.')], digests: {} }] }

test('7.27b: a release of supersede entries alone records no digest — and the shape passes', () => {
  assert.deepEqual(changelogFailures(SUPERSEDING), [])
  const c = structuredClone(SUPERSEDING) as never as { releases: Record<string, unknown>[] }
  c.releases[4]!['digests'] = { 'a17/2': h('c') }
  fails(c, /^release 5 — a release of superseded designs alone changes nothing a site draws, so it records no digest/)
})

test('7.27b: a superseded design entry names a design the library holds — never a category, a preset, or an id no release holds', () => {
  for (const ids of [['a17'], ['paper'], ['a17/9']]) {
    const c = structuredClone(SUPERSEDING) as never as { releases: Record<string, unknown>[] }
    ;(c.releases[4]!['entries'] as Record<string, unknown>[])[0]!['ids'] = ids
    fails(c, new RegExp(`^release 5, entry 1 — "${ids[0]!.replace('/', '\\/')}" is no design the library holds`))
  }
})

test('7.27b: a superseded design entry covers no change — a design whose file moved still needs its own entry', () => {
  const c = structuredClone(LOG) as never as { releases: Record<string, unknown>[] }
  c.releases.push({ version: 5, date: '2026-12-04', entries: [entry('superseded design', ['a17/2']), entry('design update', ['a17/1'])], digests: { 'a17/1': h('d'), 'a17/2': h('e') } })
  fails(c, /^release 5 — a17\/2 changed and no entry names it/)
})

test('7.27b: the superseded set is derived from the record — every id a superseded design entry names, and nothing else', () => {
  assert.deepEqual([...supersededIn(SUPERSEDING)], ['a17/2'])
  assert.deepEqual([...supersededIn(LOG)], [])
  assert.deepEqual([...SUPERSEDED], [...supersededIn(CHANGELOG)], 'SUPERSEDED is the committed record\'s')
})

test('7.27b: designVersion counts no superseded design entry — superseding changes nothing a site draws — and touches is false', () => {
  assert.equal(designVersion('a17/2', 5, SUPERSEDING), 1)
  assert.equal(touches(entry('superseded design', ['a17/2']), { designs: new Set(['a17/2']), preset: null }), false)
})

/* ───────── STORY 7.27c — the compatibility fix: held exactly as a design update is ───────── */

/** release 5 fixes a17/1 for a Ghost release, as a release of its own */
const FIXING: Changelog = { releases: [...LOG.releases, { version: 5, date: '2026-12-04', entries: [entry('compatibility fix', ['a17/1'], 'Photos line up again under Ghost 7.')], digests: { 'a17/1': h('f') } }] }

test('7.27c: "compatibility fix" is the eighth kind, and a fix release passes every rule a design update does', () => {
  assert.equal(ENTRY_KINDS.at(-1), 'compatibility fix')
  assert.ok(ENTRY_KINDS.includes('design update'), 'beside the kind it is held like')
  assert.deepEqual(changelogFailures(FIXING), [])
  // …and is held to them: a fix naming a unit its release did not change, and a fix changing a unit it does not name
  let c = structuredClone(FIXING) as never as { releases: Record<string, unknown>[] }
  ;(c.releases[4]!['entries'] as Record<string, unknown>[])[0]!['ids'] = ['a4/13']
  fails(c, /^release 5, entry 1 — names a4\/13, which this release did not change/)
  fails(c, /^release 5 — a17\/1 changed and no entry names it/)
  c = structuredClone(FIXING) as never as { releases: Record<string, unknown>[] }
  c.releases[4]!['digests'] = {}
  fails(c, /^release 5 — a release after the first records the digest/)
})

test('7.27c: a compatibility fix touches a site carrying its design (or its category), never one that does not — and counts in designVersion', () => {
  assert.equal(touches(entry('compatibility fix', ['a17/1']), { designs: new Set(['a17/1']), preset: null }), true)
  assert.equal(touches(entry('compatibility fix', ['a17/1']), { designs: new Set(['a4/13']), preset: null }), false, 'a fix elsewhere')
  assert.equal(touches(entry('compatibility fix', ['a17/1']), { designs: null, preset: null }), true, 'a null manifest is every design')
  assert.equal(designVersion('a17/1', 4, FIXING), 3)
  assert.equal(designVersion('a17/1', 5, FIXING), 4, 'a fix changes what a site draws, so the design moves on a version')
})

test('7.27c: fixOnly — at least one entry, and every one a compatibility fix', () => {
  const fix = entry('compatibility fix', ['a17/1'])
  assert.equal(fixOnly([fix]), true)
  assert.equal(fixOnly([fix, fix]), true)
  assert.equal(fixOnly([]), false, 'nothing pending is no fix')
  for (const other of ENTRY_KINDS.filter((k) => k !== 'compatibility fix')) assert.equal(fixOnly([fix, entry(other, ['a17/1'])]), false, `a ${other} beside the fix`)
  assert.equal(fixOnly(entriesSince(4, FIXING).map((e) => e.entry)), true)
  assert.equal(fixOnly(entriesSince(3, FIXING).map((e) => e.entry)), false, 'a theme checker and a design update pending too')
})
