// Story 7.27a — B14a's and B14b's words, and the rows the server shapes from a changelog (`server/library-updates.ts`): singular,
// plural, mixed, the chip, the order, and the baseline read. Synthetic records throughout, so a future release never moves them.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Changelog } from '@inflozo/library'
import { presetOf } from '@inflozo/library/packs'
import { noticeSentence, UPDATE_WORDS, updatesBody, updatesOf, updatesTitle, type UpdateRow } from './lib/library-updates.ts'
import { pilot } from './lib/pilots.ts'
import { designsOf, pendingFor, presetIdIn, updatesFor } from './server/library-updates.ts'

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

test('B14a on Projects: one deploys read on the caller\'s session in drift\'s baseline order, the first row of each project on ITS linked site its baseline; a failed read draws no block; the card draws the block only with updates, its button a link to `?ship=1` above the card\'s own link, hidden on a phone (R-298)', async () => {
  const { readFileSync } = await import('node:fs')
  const page = readFileSync('app/(app)/app/(authed)/(dashboard)/page.tsx', 'utf8')
  assert.match(page, /\.select\('id, name, style_pack, updated_at, linked_site_id'\)/)
  assert.match(page, /\.from\('deploys'\)\s*\.select\('project_id, site_id, library_version, variant_manifest'\)\s*\.in\('status', \['uploaded', 'live'\]\)\s*\.order\('accepted_at', \{ ascending: false, nullsFirst: false \}\)\s*\.order\('created_at', \{ ascending: false \}\)/)
  assert.match(page, /rows\.find\(\(r\) => r\.project_id === p\.id && r\.site_id === p\.linked_site_id\)/)
  assert.match(page, /const rows = baselines\.error \? \[\] : \(baselines\.data \?\? \[\]\)/)
  assert.match(page, /updates=\{updatesOf\(project\)\}/)
  const card = readFileSync('app/(app)/app/(authed)/project-card.tsx', 'utf8')
  assert.match(card, /\{updates === null \? null : \(\s*<div data-updates /)
  assert.match(card, /href=\{reviewPath\(project\.id\)\}/)
  assert.match(card, /className=\{`relative z-10 inline-flex h-8 [^`]*phone:hidden/)
  assert.match(card, /noticeSentence\(updates\.rows\)/)
  assert.match(card, /export const reviewPath = \(id: string\): string => `\$\{canvasPath\(id\)\}\?ship=1`/)
})
