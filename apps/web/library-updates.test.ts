// Story 7.27a — B14a's and B14b's words, and the rows the server shapes from a changelog (`server/library-updates.ts`): singular,
// plural, mixed, the chip, the order, and the baseline read. Synthetic records throughout, so a future release never moves them.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Changelog } from '@inflozo/library'
import { presetOf } from '@inflozo/library/packs'
import { COMPAT_WORDS, compatLine, compatSentence, noticeSentence, UPDATE_WORDS, updatesBody, updatesOf, updatesTitle, type UpdateRow } from './lib/library-updates.ts'
import { pilot } from './lib/pilots.ts'
import { baselineRead, compatOn, designsOf, pendingFor, presetIdIn, updatesFor, updatesOnBaseline } from './server/library-updates.ts'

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
  // RE-EXPECTED by Story 7.27c: the route hands the site's connection and the project's fingerprint (`compatOn`'s)
  const P = { projectId: 'p', siteId: 's', userId: 'u', preset: null, connected: true, edits: async () => null }
  assert.equal(await pendingFor(P, io(null), LOG), null)
  const fromNull = await pendingFor(P, io({ library_version: null, variant_manifest: grid }), LOG)
  assert.deepEqual(fromNull?.rows[0], { kind: 'design', title: pilot('a17/1').name, lines: ['Photos wait.', 'Cards even.'], from: 1, to: 3 })
  assert.equal(await pendingFor(P, io({ library_version: '4', variant_manifest: grid }), LOG), null, 'the control: up to date')
  await assert.rejects(pendingFor(P, { deploys: { baseline: async () => { throw new Error('db') } } }, LOG))
  // the route reads before any row of its own, so it asks with no `except`
  let asked: unknown
  await pendingFor(P, { deploys: { baseline: async (a) => { asked = a; return null } } }, LOG)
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

test('THE ONE READING (the review): none on a disconnected site, with no read, a failed read or no baseline row; a pre-7.27a row is release 1 with every design; and the baseline\'s one query, in drift\'s order', async () => {
  const row = { data: [{ library_version: null, variant_manifest: null }], error: null }
  // releases 1 and 2 alone: Three Up improved, nothing else
  const two: Changelog = { releases: LOG.releases.slice(0, 2) }
  // RE-EXPECTED by Story 7.27c: the reading is `compatOn`'s, so it is awaited and handed the project's fingerprint
  const at = (over: Partial<Parameters<typeof updatesOnBaseline>[0]>) => updatesOnBaseline({ read: row, stylePack: { preset: 'paper' }, connected: true, where: 'test', edits: async () => null, ...over }, two)
  assert.deepEqual((await at({}))?.rows.map((r) => r.title), [pilot('a17/1').name], 'a pre-7.27a baseline: release 1, every design — Three Up has an update')
  assert.equal(await at({ connected: false }), null, 'a disconnected site: nothing ships there, so nothing is offered')
  assert.equal(await at({ read: null }), null, 'no site, no read')
  assert.equal(await at({ read: { data: [], error: null } }), null, 'no baseline: a first deploy to the site')
  const said: unknown[] = []
  const was = console.error
  console.error = (...a: unknown[]) => void said.push(a)
  try {
    assert.equal(await at({ read: { data: null, error: { code: '57014' } } }), null, 'a failed read is none — the route asks again')
  } finally {
    console.error = was
  }
  assert.deepEqual(said, [['test: the library baseline could not be read', { code: '57014' }]], 'and it is logged by code')
  assert.equal(await at({ read: { data: [{ library_version: '2', variant_manifest: [] }], error: null } }), null, 'at the newest release: nothing pending')
  // the query: recorded call by call on a fake client
  const calls: unknown[][] = []
  const chain: Record<string, (...a: unknown[]) => unknown> = {}
  for (const m of ['from', 'select', 'eq', 'in', 'order', 'limit']) chain[m] = (...a: unknown[]) => (calls.push([m, ...a]), chain)
  baselineRead(chain as never, 'p1', 's1')
  assert.deepEqual(calls, [
    ['from', 'deploys'], ['select', 'library_version, variant_manifest, edits_sha256'], ['eq', 'project_id', 'p1'], ['eq', 'site_id', 's1'], ['in', 'status', ['uploaded', 'live']],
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
  // RE-EXPECTED by Story 7.27c: awaited (`compatOn`), with the card's project's fingerprint on the user's own session
  assert.match(page, /await updatesOnBaseline\(\{ read, stylePack: p\.style_pack, connected: on, where: 'dashboard', edits: \(\) => editsNow\(supabase, \{ projectId: p\.id, userId: user\.id \}\) \}\)/)
  assert.match(page, /updates=\{updates\.get\(project\.id\) \?\? null\}/)
  assert.doesNotMatch(page, /from\('deploys'\)/, 'no account-wide deploys read: one baseline row per card')
  const card = readFileSync('app/(app)/app/(authed)/project-card.tsx', 'utf8')
  assert.match(card, /\{updates === null \? null : \(\s*<div data-updates=/)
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


/* ───────── STORY 7.27c — FR-C5's compatibility redeploy: one rule (`compatOn`) and its words ───────── */

/** release 1 the baseline; release 2 one compatibility fix on Three Up; release 3 the same fix beside a design update on Three Up,
 *  a Style Pack entry and Ghost's theme check (any of which makes the redeploy ordinary); release 4 a fix on a design the site
 *  does not carry */
const FIX = (ids: string[], prose = 'Photos line up again.') => ({ kind: 'compatibility fix' as const, ids, prose })
const FIX_LOG: Changelog = { releases: [LOG.releases[0]!, { version: 2, date: '2026-12-01', digests: {}, entries: [FIX(['a17/1'])] }] }
const plus = (entry: Changelog['releases'][number]['entries'][number]): Changelog => ({ releases: [...FIX_LOG.releases, { version: 3, date: '2026-12-02', digests: {}, entries: [entry] }] })
const ELSEWHERE: Changelog = { releases: [LOG.releases[0]!, { version: 2, date: '2026-12-01', digests: {}, entries: [FIX(['a4/13'])] }] }

/** a baseline at release 1 carrying Three Up, its fingerprint `stored`; `now` the project's fingerprint, read only when asked */
async function judged(o: { stored?: string | null; now?: string | null; connected?: boolean; baseline?: null; preset?: string | null } = {}, c: Changelog = FIX_LOG) {
  let reads = 0
  const baseline = o.baseline === null ? null : { library_version: '1', variant_manifest: grid, edits_sha256: o.stored === undefined ? 'f1' : o.stored }
  const answer = await compatOn({ connected: o.connected ?? true, baseline, preset: o.preset ?? 'paper', edits: async () => (reads++, o.now === undefined ? 'f1' : o.now) }, c)
  return { answer, reads }
}

test('7.27c compatOn — fix only, nothing edited since the baseline: `updatesFor`\'s rows with compat; the fingerprint read once', async () => {
  const { answer, reads } = await judged()
  assert.deepEqual(answer, { ...updatesFor({ since: 1, manifest: grid, preset: 'paper' }, FIX_LOG), compat: true })
  assert.deepEqual(answer?.rows, [{ kind: 'design', title: pilot('a17/1').name, lines: ['Photos line up again.'], from: 1, to: 2 }])
  assert.equal(reads, 1)
})

test('7.27c compatOn — two fix releases since the ship (the review): still only the fix, one row from the baseline\'s version to now with both changes', async () => {
  const two = plus(FIX(['a17/1'], 'Captions sit right again.'))
  const { answer, reads } = await judged({}, two)
  assert.equal(answer?.compat, true)
  assert.deepEqual(answer?.rows, [{ kind: 'design', title: pilot('a17/1').name, lines: ['Photos line up again.', 'Captions sit right again.'], from: 1, to: 3 }])
  assert.equal(reads, 1)
})

test('7.27c compatOn — narrow: an edit since the ship (the customer\'s own Style Pack included — it moves the fingerprint) is the ordinary deploy, its rows plain', async () => {
  const { answer, reads } = await judged({ now: 'f2' })
  assert.deepEqual(answer, updatesFor({ since: 1, manifest: grid, preset: 'paper' }, FIX_LOG), 'the same rows, no compat: the Updates step asks')
  assert.equal(answer?.compat, undefined)
  assert.equal(reads, 1)
  assert.equal((await judged({ now: null })).answer?.compat, undefined, 'a fingerprint that could not be read is never equal')
})

test('7.27c compatOn — narrow: a fix beside any other kind pending, in any release since, is the ordinary deploy — and the fingerprint is never read', async () => {
  for (const other of [
    { kind: 'design update' as const, ids: ['a17/1'], prose: 'Cards even.' },
    { kind: 'Style Pack' as const, ids: ['paper'], prose: 'Paper is calmer.' },
    { kind: 'theme checker' as const, ids: ['gscan'], prose: 'A newer check.' },
    { kind: 'schema migration' as const, ids: ['a17'], prose: 'Grids keep their picks.' },
    { kind: 'catalog key' as const, ids: ['nav.menu'], prose: 'Menu reads better.' },
  ]) {
    const { answer, reads } = await judged({}, plus(other))
    assert.ok(answer !== null && answer.compat === undefined, `a ${other.kind} beside the fix asks`)
    assert.ok(answer.rows.length >= 1)
    assert.equal(reads, 0, 'not fix-only: no fingerprint is read')
  }
  // the control: a new design beside the fix touches nothing, so it stays the fix
  assert.equal((await judged({}, plus({ kind: 'new design', ids: ['a17/2'], prose: 'A new grid.' }))).answer?.compat, true)
})

test('7.27c compatOn — a fix elsewhere (a design the site does not carry) is nothing pending; an old baseline (null fingerprint) never compat; no baseline is nothing, and a disconnected site the plain rows', async () => {
  const elsewhere = await judged({}, ELSEWHERE)
  assert.equal(elsewhere.answer, null, 'the ordinary deploy, `normal`: nothing touches the site')
  assert.equal(elsewhere.reads, 0)
  const old = await judged({ stored: null })
  assert.deepEqual(old.answer, updatesFor({ since: 1, manifest: grid, preset: 'paper' }, FIX_LOG), 'a baseline from before 7.27c: asked')
  assert.equal(old.reads, 0, 'null is never equal, so nothing is read')
  assert.equal((await judged({ baseline: null })).answer, null, 'a first deploy to the site: nothing pending (7.27a)')
  // the review: not connected (or a sites read that failed) is never compat, and never "nothing pending" — the rows stand, so the
  // route's consent still asks (null started the job as `normal` with the updates unconsented)
  const off = await judged({ connected: false })
  assert.deepEqual(off.answer, updatesFor({ since: 1, manifest: grid, preset: 'paper' }, FIX_LOG), 'not compat, the rows plain: asked')
  assert.equal(off.answer?.compat, undefined)
  assert.equal(off.reads, 0)
})

test('7.27c — pendingFor and the one reading carry compat: the route\'s door and the card\'s, each over the stored fingerprint; a fingerprint that fails to read is logged and counted as not equal', async () => {
  const io = { deploys: { baseline: async () => ({ library_version: '1', variant_manifest: grid, edits_sha256: 'f1' }) } }
  const P = { projectId: 'p', siteId: 's', userId: 'u', preset: 'paper', connected: true }
  assert.equal((await pendingFor({ ...P, edits: async () => 'f1' }, io, FIX_LOG))?.compat, true)
  assert.equal((await pendingFor({ ...P, edits: async () => 'f2' }, io, FIX_LOG))?.compat, undefined)
  const off = await pendingFor({ ...P, connected: false, edits: async () => 'f1' }, io, FIX_LOG)
  assert.ok(off !== null && off.compat === undefined && off.rows.length > 0, 'the route\'s door: a site not connected still asks (409), never starts unasked')
  const read = { data: [{ library_version: '1', variant_manifest: grid, edits_sha256: 'f1' }], error: null }
  const on = (edits: () => Promise<string | null>) => updatesOnBaseline({ read, stylePack: { preset: 'paper' }, connected: true, where: 'test', edits }, FIX_LOG)
  assert.equal((await on(async () => 'f1'))?.compat, true)
  const said: unknown[] = []
  const was = console.error
  console.error = (...a: unknown[]) => void said.push(a)
  try {
    const failed = await on(async () => { throw Object.assign(new Error('db'), { code: '57014' }) })
    assert.ok(failed !== null && failed.compat === undefined, 'the ordinary rows: the route asks again')
  } finally {
    console.error = was
  }
  assert.deepEqual(said, [['test: the project\'s fingerprint could not be read, so no compatibility redeploy is offered', { code: '57014' }]])
  // a pre-7.27c baseline row has no fingerprint: never compat
  assert.equal((await updatesOnBaseline({ read: { data: [{ library_version: '1', variant_manifest: grid }], error: null }, stylePack: { preset: 'paper' }, connected: true, where: 'test', edits: async () => 'f1' }, FIX_LOG))?.compat, undefined)
})

test('7.27c — the words (R-170): B14a\'s compat form, the wizard\'s line and Ship it\'s refusal, one name — "compatibility fix" — and no library total', () => {
  assert.equal(COMPAT_WORDS.notice, 'Compatibility fix ready')
  assert.equal(compatSentence([design('Three Up')]), 'One design in this site was fixed for a change in Ghost. Redeploying ships only the fix.')
  assert.equal(compatSentence([design('A'), design('B')]), 'Two designs in this site were fixed for a change in Ghost. Redeploying ships only the fix.')
  assert.equal(compatSentence([design('A'), other('Theme scripts')]), "Inflozo's library was fixed for a change in Ghost. Redeploying ships only the fix.")
  assert.equal(COMPAT_WORDS.redeploy, 'Redeploy the fix')
  assert.equal(COMPAT_WORDS.line, 'Only the compatibility fix ships')
  assert.deepEqual(compatLine([{ kind: 'design', title: 'Three Up', lines: ['Photos line up again.', 'Cards even.'], from: 1, to: 2 }, other('Theme scripts')]), ['Three Up: Photos line up again.', 'Three Up: Cards even.', 'Theme scripts: x'])
  assert.equal(COMPAT_WORDS.changed, 'Your project changed after the checks, so this is no longer only the fix. Run the checks again.')
  const words = JSON.stringify([...Object.values(COMPAT_WORDS).map((w) => (typeof w === 'function' ? (w as (n: number) => string)(3) : w)), compatSentence([design('A')])])
  assert.doesNotMatch(words, /\b(hundreds|library of|\d+ (designs|sections|categories|presets) in (the|Inflozo))/i)
  assert.doesNotMatch(words, /compat(?!ibility)|update fix|ghost fix/i, 'one name: "compatibility fix"')
  // the 409's rows are never a compatibility redeploy's
  assert.equal(updatesOf({ code: 'library_update', detail: { version: '2', rows: [design('A')], compat: true } })?.compat, undefined)
})

test('7.27c — B14a\'s compat form on the card: the same block and button, in the compatibility words, while `compat`', async () => {
  const { readFileSync } = await import('node:fs')
  const card = readFileSync('app/(app)/app/(authed)/project-card.tsx', 'utf8')
  assert.match(card, /data-updates=\{updates\.compat \? 'compat' : ''\}/)
  assert.match(card, /\{updates\.compat \? COMPAT_WORDS\.notice : UPDATE_WORDS\.notice\}/)
  assert.match(card, /\{updates\.compat \? compatSentence\(updates\.rows\) : noticeSentence\(updates\.rows\)\}/)
  assert.match(card, /\{updates\.compat \? COMPAT_WORDS\.redeploy : UPDATE_WORDS\.review\}/)
})
