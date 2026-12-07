// Story 7.30 — FR-I6's checklist, its pure half (`lib/template-binding.ts`): every I/O row the rule decides — which files go on
// the checklist (R-312), the rows' labels and order, the sketch's options, the Live ending's card (R-313), the nudge's due test
// and its payload, and the words (R-170). The writes are `deploy-run.test.ts`' and `artifact-sweep.test.ts`'.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { andList, BINDING_WORDS as W, bindingNudgeData, bindingOf, bindingRows, checklistFiles, emittedOf, markWith, NUDGE_AFTER_MS, nudgeDue, offered, sawWith, showOnLive, type MarkIo, type NudgeCandidate, type SawIo } from './lib/template-binding.ts'
import { adminAt } from './lib/paywall.ts'

const SHIPPED = ['default.hbs', 'home.hbs', 'custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs', 'custom-member-home.hbs', 'partials/x.hbs']

test('emitted: every custom-*.hbs the theme ships, routed ones included, in the compile\'s order — and nothing else', () => {
  assert.deepEqual(emittedOf(SHIPPED), ['custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs', 'custom-member-home.hbs'])
  assert.deepEqual(emittedOf(['default.hbs', 'post.hbs']), [], 'no custom template: nothing (the starter\'s first deploy)')
})

test('R-312: the checklist lists each emitted file no route names; the only routed one leaves no row', () => {
  assert.deepEqual(checklistFiles(SHIPPED, ['custom-archive.hbs']), ['custom-long-read.hbs', 'custom-landing.hbs', 'custom-member-home.hbs'])
  assert.deepEqual(checklistFiles(['index.hbs', 'custom-archive.hbs'], ['custom-archive.hbs']), [], 'only routed: no row')
  assert.deepEqual(checklistFiles(['index.hbs'], []), [], 'no custom template: no row')
})

test('the rows: Ghost\'s own label (gscan\'s generateName — "Member Home", not the canvas\'s "Member home"), ticked by the stored stamp, in the deploy\'s emitted order', () => {
  const rows = bindingRows([
    { filename: 'custom-member-home.hbs', marked_done_at: null },
    { filename: 'custom-landing.hbs', marked_done_at: '2026-12-01T10:00:00Z' },
    { filename: 'custom-long-read.hbs', marked_done_at: null },
  ], ['custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs', 'custom-member-home.hbs'])
  assert.deepEqual(rows, [
    { file: 'custom-long-read.hbs', label: 'Long Read', done: false },
    { file: 'custom-landing.hbs', label: 'Landing', done: true },
    { file: 'custom-member-home.hbs', label: 'Member Home', done: false },
  ])
  assert.deepEqual(bindingRows([{ filename: 'custom-signup.hbs', marked_done_at: null }], []), [{ file: 'custom-signup.hbs', label: 'Signup', done: false }], 'R-129: the first membership row is "Signup"')
})

test('the sketch: Default, then every emitted label A–Z — the routed one too, as Ghost\'s own dropdown lists it', () => {
  assert.deepEqual(offered(['custom-long-read.hbs', 'custom-landing.hbs', 'custom-archive.hbs']), ['Default', 'Archive', 'Landing', 'Long Read'])
})

test('a deploy with no checklist row has no binding at all (no card, no switcher row, no disclosure); one with rows has its id, rows and options', () => {
  assert.equal(bindingOf('d1', ['custom-archive.hbs'], []), null)
  assert.equal(bindingOf('d1', null, null), null)
  assert.deepEqual(bindingOf('d1', ['custom-landing.hbs'], [{ filename: 'custom-landing.hbs', marked_done_at: null }]), { deployId: 'd1', rows: [{ file: 'custom-landing.hbs', label: 'Landing', done: false }], offered: ['Default', 'Landing'] })
})

test('R-313: the Live ending draws the card only while a row is unticked — every row ticked before ends on confetti alone; a new template brings it back', () => {
  const ticked = [{ file: 'custom-long-read.hbs', label: 'Long Read', done: true }, { file: 'custom-landing.hbs', label: 'Landing', done: true }]
  assert.equal(showOnLive(ticked), false)
  assert.equal(showOnLive([...ticked, { file: 'custom-gallery.hbs', label: 'Gallery', done: false }]), true)
  assert.equal(showOnLive([]), false)
})

test('the nudge: due only for the site\'s newest live deploy, a day after it went live, never opened, never nudged, with a row unticked — each condition its own control', () => {
  const now = Date.parse('2026-12-03T04:00:00Z')
  const due: NudgeCandidate = { activatedAt: new Date(now - NUDGE_AFTER_MS - 1000).toISOString(), openedAt: null, nudgedAt: null, newestLive: true, rows: [{ done: true }, { done: false }] }
  assert.equal(nudgeDue(due, now), true)
  assert.equal(nudgeDue({ ...due, openedAt: '2026-12-01T10:00:00Z' }, now), false, 'opened')
  assert.equal(nudgeDue({ ...due, rows: [{ done: true }, { done: true }] }, now), false, 'every row ticked')
  assert.equal(nudgeDue({ ...due, rows: [] }, now), false, 'no row')
  assert.equal(nudgeDue({ ...due, newestLive: false }, now), false, 'not the site\'s newest live deploy')
  assert.equal(nudgeDue({ ...due, activatedAt: new Date(now - NUDGE_AFTER_MS + 60_000).toISOString() }, now), false, 'live under a day')
  assert.equal(nudgeDue({ ...due, activatedAt: null }, now), false, 'never activated')
  assert.equal(nudgeDue({ ...due, nudgedAt: '2026-12-02T04:00:00Z' }, now), false, 'already nudged')
})

test('the nudge\'s payload (AD-25): the event and three ids, and nothing else passes', () => {
  const data = { event: 'template_binding', deploy_id: '00000000-0000-4000-8000-000000000001', site_id: '00000000-0000-4000-8000-000000000002', project_id: '00000000-0000-4000-8000-000000000003' }
  assert.deepEqual(bindingNudgeData.parse(data), data)
  assert.equal(bindingNudgeData.safeParse({ ...data, event: 'site_health' }).success, false)
  assert.equal(bindingNudgeData.safeParse({ ...data, deploy_id: 'x' }).success, false)
})

test('the words (R-170): the frame\'s sentences verbatim, the click path, one and many, and nothing that claims Inflozo saw a binding', () => {
  assert.equal(W.name, 'Template checklist')
  assert.equal(W.title, 'Point a Ghost page at each template')
  assert.equal(W.cantSee, "We can't see whether you did this")
  assert.equal(W.cantSeeWhy, "Ghost doesn't tell us which template a page picked, so tick it off yourself when it's done.")
  assert.equal(W.intro(['Long Read', 'Landing', 'Gallery']), 'You designed Long Read, Landing and Gallery. Ghost lets you pick each one on a page from its Template dropdown — so the last step happens in Ghost, not here.')
  assert.equal(W.intro(['Landing']), 'You designed Landing. Ghost lets you pick it on a page from its Template dropdown — so the last step happens in Ghost, not here.')
  assert.equal(W.step2('Long Read'), 'In Ghost, open a page, open its Settings, and pick Long Read from the Template dropdown.')
  assert.equal(W.progress(1, 2), '1 of 2 done')
  assert.equal(W.nudgeTitle('ghost6.inflozo.com'), 'One step left on ghost6.inflozo.com')
  assert.equal(W.nudgeBody(['Long Read', 'Landing']), "Pick Long Read and Landing from the Template dropdown in Ghost. We can't see whether you did this, so tick each one off in your Template checklist.")
  assert.ok(W.nudgeBody(['Landing']).includes(W.name), 'R-170: the notification names the checklist by its one short name')
  assert.equal(W.left(2), '2 left to tick')
  assert.equal(andList([]), '')
  const every = JSON.stringify(Object.values(W).map((v) => (typeof v === 'function' ? (v as (...a: unknown[]) => string)(['X'], 'X') : v)))
  assert.doesNotMatch(every, /\b(matched|verified|confirmed|bound|we saw|is set)\b/i, 'no word claims Inflozo saw a binding')
})

test('"Open Ghost pages" is the admin\'s Pages list, read in source on both majors (`this.route("pages")` under trailing-hash) — never the editor', () => {
  assert.equal(adminAt('https://ghost6.inflozo.com/', 'pages'), 'https://ghost6.inflozo.com/ghost/#/pages/')
  assert.equal(adminAt('https://ghost6.inflozo.com', 'members'), 'https://ghost6.inflozo.com/ghost/#/settings/members', 'the settings anchors are unchanged')
  assert.doesNotMatch(adminAt('https://x.test', 'pages'), /editor/)
})

test('the card\'s source: a native checkbox per row inside its label, B19\'s frame parts, the polite region, the opened stamp once, and never a modal of its own', () => {
  const src = readFileSync('components/binding-checklist.tsx', 'utf8')
  assert.match(src, /<label/)
  assert.match(src, /<CheckBox/)
  assert.match(src, /aria-live="polite"/)
  assert.match(src, /aria-busy=/)
  assert.match(src, /role="img"/)
  assert.match(src, /@container/, 'the sketch drops below the steps under a 640px card (a container query)')
  assert.match(src, /saw\(binding\.deployId\)/)
  assert.match(src, /adminAt\(siteUrl, 'pages'\)/)
  assert.doesNotMatch(src, /<dialog|showModal/, 'the card itself is never a modal; only the switcher\'s host puts it in a dialog')
})

test('R-171 reaching the switcher\'s "Template checklist" row: its glyph is Tabler\'s list-check, path for path from tabler.json', () => {
  const tabler = JSON.parse(readFileSync('../../packages/library/icons/tabler.json', 'utf8'))
  const want = (tabler.icons['list-check'].outline as [string, { d: string }][]).map(([, a]) => a.d)
  const icons = readFileSync('components/kit/icons.tsx', 'utf8')
  const glyph = icons.slice(icons.indexOf('export const ListCheck'), icons.indexOf(')\n', icons.indexOf('export const ListCheck')))
  assert.deepEqual([...glyph.matchAll(/<path d="([^"]+)" \/>/g)].map((m) => m[1]), want)
  const switcher = readFileSync('components/editor/template-switcher.tsx', 'utf8')
  assert.match(switcher, /binding === null \|\| onChecklist === undefined \? null/, 'absent, never greyed, while the live deploy has no row')
  assert.match(switcher, /count=\{unticked === 0 \? undefined : <CountBadge/, 'the amber count is absent at zero')
})

// ── the two writes' rules (`markWith`, `sawWith`), over a fake world: the matrix's "Tick / untick", "Rolled back" and "Another's deploy" ──

const ME = { id: '00000000-0000-4000-8000-0000000000c1' }
const V1 = '00000000-0000-4000-8000-0000000000d1'
const V2 = '00000000-0000-4000-8000-0000000000d2'
const V3 = '00000000-0000-4000-8000-0000000000d3'
const OTHERS = '00000000-0000-4000-8000-0000000000e1'
const SITE = '00000000-0000-4000-8000-0000000000f1'
const AT = new Date('2026-12-01T10:00:00.000Z')

/** a world as the caller's session reads it: the deploys it can see (RLS — another account's is absent), and every call made */
function markWorld(over: Partial<{ carried: string[] | null; changed: number | null; siteFails: boolean }> = {}) {
  const calls: string[] = []
  const marks: Parameters<MarkIo['mark']>[0][] = []
  const logs: string[] = []
  const own = new Map([[V1, SITE], [V2, SITE], [V3, SITE]])
  const io: MarkIo = {
    siteOf: async (id) => {
      calls.push(`site:${id}`)
      return over.siteFails ? null : own.get(id) ?? null
    },
    carried: async (site, file) => {
      calls.push(`carried:${site}:${file}`)
      return over.carried === undefined ? [V1, V2, V3] : over.carried
    },
    mark: async (a) => {
      calls.push('mark')
      marks.push(a)
      return over.changed === undefined ? a.deployIds.length : over.changed
    },
    now: () => AT,
    log: (m) => void logs.push(m),
  }
  return { io, calls, marks, logs }
}

test('markWith: input that is not a deploy id, a custom file and a boolean is refused before anything is read', async () => {
  for (const bad of [
    { deployId: 'x', file: 'custom-landing.hbs', done: true },
    { deployId: V1, file: 'post.hbs', done: true },
    { deployId: V1, file: '../custom-x.hbs', done: true },
    { deployId: V1, file: 'custom-landing.hbs', done: 'yes' },
    null,
  ]) {
    const w = markWorld()
    assert.deepEqual(await markWith(w.io, ME, bad as never), { ok: false }, JSON.stringify(bad))
    assert.deepEqual(w.calls, [], 'no io call')
  }
})

test('markWith (Another\'s deploy): a deploy the caller\'s session cannot read — another account\'s under RLS — is refused and nothing is written', async () => {
  const w = markWorld()
  assert.deepEqual(await markWith(w.io, ME, { deployId: OTHERS, file: 'custom-landing.hbs', done: true }), { ok: false })
  assert.deepEqual(w.calls, [`site:${OTHERS}`])
  const failed = markWorld({ siteFails: true })
  assert.deepEqual(await markWith(failed.io, ME, { deployId: V3, file: 'custom-landing.hbs', done: true }), { ok: false })
  assert.ok(!failed.calls.includes('mark'))
})

test('markWith (Tick, Rolled back): the tick is written on the user\'s row for the file on EVERY deploy to the site carrying it — an older one included — at now; untick writes null', async () => {
  const w = markWorld()
  assert.deepEqual(await markWith(w.io, ME, { deployId: V3, file: 'custom-landing.hbs', done: true }), { ok: true })
  assert.deepEqual(w.calls, [`site:${V3}`, `carried:${SITE}:custom-landing.hbs`, 'mark'])
  assert.deepEqual(w.marks, [{ userId: ME.id, file: 'custom-landing.hbs', deployIds: [V1, V2, V3], at: AT.toISOString() }], 'v1 and v2 get the tick too, so a Roll back reads it')
  const un = markWorld()
  assert.deepEqual(await markWith(un.io, ME, { deployId: V1, file: 'custom-landing.hbs', done: false }), { ok: true })
  assert.equal(un.marks[0]?.at, null)
})

test('markWith: a failed carried-rows read, an update error and an update that changed nothing are each refused and logged', async () => {
  const unread = markWorld({ carried: null })
  assert.deepEqual(await markWith(unread.io, ME, { deployId: V1, file: 'custom-landing.hbs', done: true }), { ok: false })
  assert.ok(!unread.calls.includes('mark') && unread.logs.length === 1)
  const none = markWorld({ carried: [] })
  assert.deepEqual(await markWith(none.io, ME, { deployId: V1, file: 'custom-landing.hbs', done: true }), { ok: false }, 'no row for the file: nothing to tick')
  // the review, 2026-12-01: the site's OTHER deploys carry the file but the named one does not — refused, nothing written
  const sibling = markWorld({ carried: [V1, V2] })
  assert.deepEqual(await markWith(sibling.io, ME, { deployId: V3, file: 'custom-landing.hbs', done: true }), { ok: false }, 'the named deploy holds no row')
  assert.ok(!sibling.calls.includes('mark'))
  for (const changed of [null, 0]) {
    const w = markWorld({ changed })
    assert.deepEqual(await markWith(w.io, ME, { deployId: V1, file: 'custom-landing.hbs', done: true }), { ok: false }, String(changed))
    assert.equal(w.logs.length, 1, `logged (${changed})`)
  }
})

/** a world with one stamp column per deploy, the service role's write filtered to the user */
function sawWorld(over: Partial<{ fails: boolean }> = {}) {
  const opened = new Map<string, string | null>([[V1, null]])
  const owner = new Map([[V1, ME.id], [OTHERS, 'someone-else']])
  const logs: string[] = []
  let stamps = 0
  const io: SawIo = {
    stamp: async ({ deployId, userId, at }) => {
      if (over.fails) return null
      if (owner.get(deployId) !== userId || opened.get(deployId) !== null) return 0
      opened.set(deployId, at)
      stamps += 1
      return 1
    },
    owns: async (id) => owner.get(id) === ME.id,
    now: () => AT,
    log: (m) => void logs.push(m),
  }
  return { io, opened, logs, stamps: () => stamps }
}

test('sawWith: the first call stamps; a second is true with no second stamp; another account\'s is false; an error is false and logged', async () => {
  const w = sawWorld()
  assert.deepEqual(await sawWith(w.io, ME, V1), { ok: true })
  assert.equal(w.opened.get(V1), AT.toISOString())
  assert.deepEqual(await sawWith(w.io, ME, V1), { ok: true }, 'already stamped, and the caller\'s')
  assert.equal(w.stamps(), 1, 'never stamped twice')
  assert.deepEqual(await sawWith(w.io, ME, OTHERS), { ok: false })
  assert.deepEqual(await sawWith(w.io, ME, 'x'), { ok: false })
  const broken = sawWorld({ fails: true })
  assert.deepEqual(await sawWith(broken.io, ME, V1), { ok: false })
  assert.equal(broken.logs.length, 1)
})

test('the actions hold only the reads and writes: each reads the user quietly, refuses with no user, and hands its io to the rule', () => {
  const src = readFileSync('app/(app)/app/(authed)/projects/[id]/(editor)/actions.ts', 'utf8')
  const body = (name: string) => src.slice(src.indexOf(`export async function ${name}`), src.indexOf('\nexport ', src.indexOf(`export async function ${name}`) + 1) >>> 0 || undefined)
  assert.match(body('markBinding'), /return markWith\(\{[^]*\}, user, a\)/)
  assert.match(body('sawBinding'), /return sawWith\(\{[^]*\}, user, deployId\)/)
  assert.match(body('sawBinding'), /supabaseAdmin\(\)\.from\('deploys'\)\.update\(\{ binding_opened_at: at \}\)\.eq\('id', id\)\.eq\('user_id', userId\)\.is\('binding_opened_at', null\)/)
  assert.doesNotMatch(body('markBinding'), /supabaseAdmin/, 'a tick is the caller\'s own session')
})

// The review (2026-12-01): the fakes above stand in for the queries that SCOPE a tick and a carried tick to one site and one deploy,
// and for the reads that hand the hosts their rows — so each scope is pinned in its source here, where dropping one fails a test.
test('source pins: a tick and a carried tick are scoped to the site, a re-make clears only its own rows, the read-back carries the emitted list, and only this project\'s live deploy reaches the switcher or a card with no other notice reaches Sites', () => {
  const flat = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, ' ').replace(/\s+/g, ' ')
  const io = flat('server/deploy/deploy-io.ts')
  assert.match(readFileSync('server/deploy/run.ts', 'utf8'), /const DEPLOY_COLUMNS = '[^']*\bemitted_custom_templates\b[^']*'/, 'shipHeld\'s names and the view\'s sketch read it back')
  assert.match(io, /\.select\('filename, marked_done_at, deploys!inner\(site_id\)'\)\.eq\('user_id', userId\)\.eq\('deploys\.site_id', siteId\)/, 'the carried tick is this site\'s')
  assert.match(io, /from\('template_binding_checklist'\)\.delete\(\)\.eq\('deploy_id', deployId\)\.eq\('user_id', userId\)/, 'a re-make clears only its own rows')
  const actions = flat('app/(app)/app/(authed)/projects/[id]/(editor)/actions.ts')
  assert.match(actions, /\.select\('deploy_id, deploys!inner\(site_id\)'\)\.eq\('filename', file\)\.eq\('deploys\.site_id', siteId\)/, 'a tick reaches only this site\'s deploys')
  assert.match(actions, /\.update\(\{ marked_done_at: at \}\)\.eq\('filename', file\)\.eq\('user_id', userId\)\.in\('deploy_id', \[\.\.\.deployIds\]\)/)
  assert.match(flat('app/(app)/app/(authed)/projects/[id]/(editor)/read.ts'), /row\?\.project_id === projectId && typeof row\.id === 'string' \? bindingOf\(/, 'another project\'s live deploy is no checklist here')
  assert.match(flat('app/(app)/app/(authed)/sites/site-notices.tsx'), /routes === null && checklist === null\) return null/, 'a card whose only notice is the checklist still draws it')
})
