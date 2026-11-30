// Story 7.27a — B14a's and B14b's words, and the rows the server shapes from a changelog (`server/library-updates.ts`): singular,
// plural, mixed, the chip, the order, and the baseline read. Synthetic records throughout, so a future release never moves them.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Changelog } from '@inflozo/library'
import { presetOf } from '@inflozo/library/packs'
import { noticeSentence, UPDATE_WORDS, updatesBody, updatesOf, updatesTitle, type UpdateRow } from './lib/library-updates.ts'
import { pilot } from './lib/pilots.ts'
import { baselineRead, designsOf, pendingFor, presetIdIn, updatesFor, updatesOnBaseline } from './server/library-updates.ts'

const design = (title: string): UpdateRow => ({ kind: 'design', title, lines: ['x'], from: 1, to: 2 })
const other = (title: string): UpdateRow => ({ kind: 'other', title, lines: ['x'] })

test('the words: one design, designs in words (capitalised), and the library\'s own words once any row is not a design — B14a and B14b alike', () => {
  assert.equal(updatesTitle([design('Three Up')]), 'One design has an update')
  assert.equal(noticeSentence([design('Three Up')]), 'One design in this site was improved since you shipped.')
  assert.equal(updatesBody([design('Three Up')]), UPDATE_WORDS.bodyDesigns)
  const three = [design('A'), design('B'), design('C')]
  assert.equal(updatesTitle(three), 'Three designs have updates', 'the frame\'s own words, the number the site\'s')
  assert.equal(noticeSentence(three), 'Three designs in this site were improved since you shipped.')
  const mixed = [design('A'), other('Paper')]
  assert.equal(updatesTitle(mixed), 'This deploy includes library updates')
  assert.equal(noticeSentence(mixed), "Inflozo's library was improved since you shipped.")
  assert.equal(updatesBody(mixed), UPDATE_WORDS.bodyLibrary)
  assert.equal(UPDATE_WORDS.chip(1, 2), 'v1 → v2')
  assert.equal(UPDATE_WORDS.chipSaid(1, 2), 'version 1 to version 2')
  // past ten the number is a numeral (`inWords`' table), never "Undefined"
  assert.equal(updatesTitle(Array.from({ length: 12 }, (_, i) => design(String(i)))), '12 designs have updates')
})

test('count-agnostic: no word this story adds states a library total', () => {
  const words = JSON.stringify(Object.values(UPDATE_WORDS).map((w) => (typeof w === 'function' ? (w as (a: number, b: number) => string)(2, 3) : w)))
  assert.doesNotMatch(words, /\b(hundreds|library of|\d+ (designs|sections|categories|presets) in (the|Inflozo))/i)
})

/** release 2: Three Up; release 3: a new design, Paper, the gscan pin and the A17 category; release 4: Three Up again and a catalog key */
const LOG: Changelog = {
  releases: [
    { version: 1, date: '2026-11-30', entries: [], digests: {} },
    { version: 2, date: '2026-12-01', entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'Photos wait.' }], digests: {} },
    {
      version: 3, date: '2026-12-02', digests: {},
      entries: [
        { kind: 'new design', ids: ['a17/2'], prose: 'A new grid.' },
        { kind: 'Style Pack', ids: ['paper', 'ink'], prose: 'Paper is calmer.' },
        { kind: 'theme checker', ids: ['gscan'], prose: 'A newer check.' },
        { kind: 'schema migration', ids: ['a17'], prose: 'Grids keep their picks.' },
        { kind: 'design update', ids: ['a4/13'], prose: 'The hero wraps.' },
      ],
    },
    { version: 4, date: '2026-12-03', digests: {}, entries: [{ kind: 'design update', ids: ['a17/1'], prose: 'Cards even.' }, { kind: 'catalog key', ids: ['nav.menu'], prose: 'Menu reads better.' }] },
  ],
}
const grid = [{ sectionId: 'g', designId: 'a17/1', template: 'index.hbs' }]

test('the rows: one per touched design with its lines in release order and its chip; then the category, the Style Pack, the shared parts — never a new design, never another preset', () => {
  const u = updatesFor({ since: 1, manifest: grid, preset: 'paper' }, LOG)
  assert.equal(u?.version, '4')
  assert.deepEqual(u?.rows, [
    { kind: 'design', title: pilot('a17/1').name, lines: ['Photos wait.', 'Cards even.'], from: 1, to: 3 },
    { kind: 'other', title: pilot('a17/1').categoryTitle, lines: ['Grids keep their picks.'] },
    { kind: 'other', title: presetOf('paper')?.name, lines: ['Paper is calmer.'] },
    { kind: 'other', title: UPDATE_WORDS.shared.strings, lines: ['Menu reads better.'] },
    { kind: 'other', title: UPDATE_WORDS.shared.gscan, lines: ['A newer check.'] },
  ])
  // since release 3: only release 4's, the chip from Three Up's version then
  assert.deepEqual(updatesFor({ since: 3, manifest: grid, preset: 'paper' }, LOG)?.rows.map((r) => [r.title, r.from, r.to]), [[pilot('a17/1').name, 2, 3], [UPDATE_WORDS.shared.strings, undefined, undefined]])
  assert.equal(updatesFor({ since: 4, manifest: grid, preset: 'paper' }, LOG), null, 'up to date: nothing')
})

test('the rows are in category order — a4 before a17, which a string sort gets wrong — and a null manifest carries every design', () => {
  const u = updatesFor({ since: 1, manifest: null, preset: null }, LOG)
  const designs = u?.rows.filter((r) => r.kind === 'design').map((r) => r.title)
  assert.deepEqual(designs, [pilot('a4/13').name, pilot('a17/1').name])
  assert.ok(!u?.rows.some((r) => r.title === presetOf('paper')?.name), 'no preset: a project with none of the library\'s')
})

test('only a new design released: nothing pending — no B14a, no step (R-301)', () => {
  const onlyNew: Changelog = { releases: [LOG.releases[0]!, { version: 2, date: '2026-12-01', digests: {}, entries: [{ kind: 'new design', ids: ['a17/2'], prose: 'A new grid.' }] }] }
  assert.equal(updatesFor({ since: 1, manifest: grid, preset: 'paper' }, onlyNew), null)
  assert.equal(updatesFor({ since: 1, manifest: null, preset: 'paper' }, onlyNew), null)
})

test('a part every theme carries touches every project: a site carrying no design at all still gets Ghost\'s theme check, in the library\'s words', () => {
  const u = updatesFor({ since: 2, manifest: [], preset: null }, LOG)
  assert.deepEqual(u?.rows.map((r) => r.title), [UPDATE_WORDS.shared.strings, UPDATE_WORDS.shared.gscan])
  assert.equal(updatesTitle(u?.rows ?? []), UPDATE_WORDS.titleLibrary)
})

test('pendingFor: no baseline (a first deploy to the site) is nothing; a null release is release 1; a read that fails throws (the route\'s 502)', async () => {
  const io = (base: unknown) => ({ deploys: { baseline: async () => base as never } })
  assert.equal(await pendingFor({ projectId: 'p', siteId: 's', userId: 'u', preset: null }, io(null), LOG), null)
  const fromNull = await pendingFor({ projectId: 'p', siteId: 's', userId: 'u', preset: null }, io({ library_version: null, variant_manifest: grid }), LOG)
  assert.deepEqual(fromNull?.rows[0], { kind: 'design', title: pilot('a17/1').name, lines: ['Photos wait.', 'Cards even.'], from: 1, to: 3 })
  assert.equal(await pendingFor({ projectId: 'p', siteId: 's', userId: 'u', preset: null }, io({ library_version: '4', variant_manifest: grid }), LOG), null, 'the control: up to date')
  await assert.rejects(pendingFor({ projectId: 'p', siteId: 's', userId: 'u', preset: null }, { deploys: { baseline: async () => { throw new Error('db') } } }, LOG))
  // the route reads before any row of its own, so it asks with no `except`
  let asked: unknown
  await pendingFor({ projectId: 'p', siteId: 's', userId: 'u', preset: null }, { deploys: { baseline: async (a) => { asked = a; return null } } }, LOG)
  assert.deepEqual(asked, { projectId: 'p', siteId: 's', userId: 'u' })
})

test('the readers: a manifest\'s designs (null is every design), a stored preset, and the 409\'s rows', () => {
  assert.deepEqual([...(designsOf(grid) ?? [])], ['a17/1'])
  assert.equal(designsOf(null), null)
  assert.equal(designsOf({ not: 'a list' }), null)
  assert.equal(presetIdIn({ preset: 'ink' }), 'ink')
  assert.equal(presetIdIn(null), null)
  assert.equal(presetIdIn({ preset: 3 }), null)
  const rows = [design('Three Up')]
  assert.deepEqual(updatesOf({ code: 'library_update', message: 'm', detail: { version: '2', rows } }), { version: '2', rows })
  assert.equal(updatesOf({ code: 'drift', detail: { version: '2', rows } }), null)
  assert.equal(updatesOf({ code: 'library_update', detail: { version: '2', rows: [] } }), null)
  assert.equal(updatesOf('No site to ship to'), null)
})

test('THE ONE READING (the review): none on a disconnected site, with no read, a failed read or no baseline row; a pre-7.27a row is release 1 with every design; and the baseline\'s one query, in drift\'s order', () => {
  const row = { data: [{ library_version: null, variant_manifest: null }], error: null }
  // releases 1 and 2 alone: Three Up improved, nothing else
  const two: Changelog = { releases: LOG.releases.slice(0, 2) }
  const at = (over: Partial<Parameters<typeof updatesOnBaseline>[0]>) => updatesOnBaseline({ read: row, stylePack: { preset: 'paper' }, connected: true, where: 'test', ...over }, two)
  assert.deepEqual(at({})?.rows.map((r) => r.title), [pilot('a17/1').name], 'a pre-7.27a baseline: release 1, every design — Three Up has an update')
  assert.equal(at({ connected: false }), null, 'a disconnected site: nothing ships there, so nothing is offered')
  assert.equal(at({ read: null }), null, 'no site, no read')
  assert.equal(at({ read: { data: [], error: null } }), null, 'no baseline: a first deploy to the site')
  const said: unknown[] = []
  const was = console.error
  console.error = (...a: unknown[]) => void said.push(a)
  try {
    assert.equal(at({ read: { data: null, error: { code: '57014' } } }), null, 'a failed read is none — the route asks again')
  } finally {
    console.error = was
  }
  assert.deepEqual(said, [['test: the library baseline could not be read', { code: '57014' }]], 'and it is logged by code')
  assert.equal(at({ read: { data: [{ library_version: '2', variant_manifest: [] }], error: null } }), null, 'at the newest release: nothing pending')
  // the query: recorded call by call on a fake client
  const calls: unknown[][] = []
  const chain: Record<string, (...a: unknown[]) => unknown> = {}
  for (const m of ['from', 'select', 'eq', 'in', 'order', 'limit']) chain[m] = (...a: unknown[]) => (calls.push([m, ...a]), chain)
  baselineRead(chain as never, 'p1', 's1')
  assert.deepEqual(calls, [
    ['from', 'deploys'], ['select', 'library_version, variant_manifest'], ['eq', 'project_id', 'p1'], ['eq', 'site_id', 's1'], ['in', 'status', ['uploaded', 'live']],
    ['order', 'accepted_at', { ascending: false, nullsFirst: false }], ['order', 'created_at', { ascending: false }], ['limit', 1],
  ])
})

test('B14a on Projects: the connected sites beside the projects, then each shown card on a connected linked site read and read once, exactly as the editor reads it; the card draws the block only with updates, its button a link to `?ship=1` above the card\'s own link, described by the project\'s name, hidden on a phone (R-298)', async () => {
  const { readFileSync } = await import('node:fs')
  const page = readFileSync('app/(app)/app/(authed)/(dashboard)/page.tsx', 'utf8')
  assert.match(page, /\.select\('id, name, style_pack, updated_at, linked_site_id'\)/)
  assert.match(page, /supabase\.from\('sites'\)\.select\('id'\)\.is\('disconnected_at', null\)/)
  assert.match(page, /const on = p\.linked_site_id !== null && connected\.has\(p\.linked_site_id\)/)
  assert.match(page, /const read = on \? await baselineRead\(supabase, p\.id, p\.linked_site_id as string\) : null/)
  assert.match(page, /updatesOnBaseline\(\{ read, stylePack: p\.style_pack, connected: on, where: 'dashboard' \}\)/)
  assert.match(page, /updates=\{updates\.get\(project\.id\) \?\? null\}/)
  assert.doesNotMatch(page, /from\('deploys'\)/, 'no account-wide deploys read: one baseline row per card')
  const card = readFileSync('app/(app)/app/(authed)/project-card.tsx', 'utf8')
  assert.match(card, /\{updates === null \? null : \(\s*<div data-updates /)
  assert.match(card, /href=\{reviewPath\(project\.id\)\}/)
  assert.match(card, /<h2 id=\{`project-name-\$\{project\.id\}`\}/)
  assert.match(card, /aria-describedby=\{`project-name-\$\{project\.id\}`\}/)
  assert.match(card, /className=\{`relative z-10 inline-flex h-8 [^`]*phone:hidden/)
  assert.match(card, /noticeSentence\(updates\.rows\)/)
  assert.match(card, /export const reviewPath = \(id: string\): string => `\$\{canvasPath\(id\)\}\?ship=1`/)
})

/* ───────── STORY 7.27b — the fallback's note ───────── */

test('7.27b: the fallback sentence names the layer, its page and the design it shows — and the page in the editor\'s own labels', async () => {
  const { FALLBACK_WORDS, fallbackPage, fallbackSentence } = await import('./lib/library-updates.ts')
  assert.equal(fallbackSentence({ layer: 'Grid', page: 'Home', design: 'Three Up' }), 'Grid on Home uses a design Inflozo could not load, so it shows Three Up, the closest one, until you change it. Your text is kept.')
  assert.equal(fallbackPage('home'), 'Home')
  assert.equal(fallbackPage('post'), 'Post')
  assert.equal(fallbackPage('site'), FALLBACK_WORDS.everyPage)
  assert.equal(fallbackPage('index'), 'Home page 2', 'Home\'s page 2 is stored under index')
  assert.equal(fallbackPage('tag-paged'), 'Tag page 2')
  assert.equal(fallbackPage('custom:custom-signup.hbs'), 'Signup')
  assert.equal(fallbackPage('custom:custom-harness-list.hbs', { 'custom-harness-list': 'Harness List' }), 'Harness List', 'a Routes Manager template by its own name')
  // count-agnostic: no word states a library total
  const words = JSON.stringify([fallbackSentence({ layer: 'L', page: 'P', design: 'D' }), FALLBACK_WORDS.everyPage, FALLBACK_WORDS.pageTwo('X')])
  assert.doesNotMatch(words, /\b(hundreds|library of|\d+ (designs|sections|categories|presets))/i)
})

test('7.27b\'s Review: the note\'s rows — one per section still showing the design it fell back to, keyed by doc and instance, named as the layer is now', async () => {
  const { fallbackNotes, fallbackSentence } = await import('./lib/library-updates.ts')
  const f = (instanceId: string, layer = 'Grid') => ({ key: 'home', instanceId, layer, from: 'a17/99', to: 'a17/1', design: 'Three Up' })
  const doc = (...instances: { instanceId: string; designId: string; layerName?: string }[]) => ({ home: { instances } })
  const two = [f('i1'), f('i2')]
  const rows = fallbackNotes(two, doc({ instanceId: 'i1', designId: 'a17/1', layerName: 'Grid' }, { instanceId: 'i2', designId: 'a17/1', layerName: 'Grid' }))
  assert.deepEqual(rows.map((r) => r.id), ['home:i1', 'home:i2'], 'two alike sentences are two rows, each with its own key')
  assert.equal(rows[0]!.words, fallbackSentence({ layer: 'Grid', page: 'Home', design: 'Three Up' }))
  // switched to another design, or deleted: its row goes at once
  assert.deepEqual(fallbackNotes(two, doc({ instanceId: 'i1', designId: 'a17/2', layerName: 'Grid' })), [])
  // renamed: the row says the name it has now; emptied: the name it was handed (the category's title where it had none)
  assert.match(fallbackNotes([f('i1')], doc({ instanceId: 'i1', designId: 'a17/1', layerName: 'Latest' }))[0]!.words, /^Latest on Home /)
  assert.match(fallbackNotes([f('i1', 'Post Grids')], doc({ instanceId: 'i1', designId: 'a17/1', layerName: '' }))[0]!.words, /^Post Grids on Home /)
  // nothing to say: the very same empty list every time, so Layers is handed no new prop on an edit
  assert.equal(fallbackNotes([], doc()), fallbackNotes([f('i1')], doc()))
})

