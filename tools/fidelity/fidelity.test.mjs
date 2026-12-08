// Story 7.34 — the fidelity lane's rows, offline (part of `pnpm test`): the pages and cases, tonight's batch over any thirty nights,
// an approval's standing, and T1's door against a fake Ghost — every guard and every way back. No request leaves this process.

import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { REPO } from '../matrix/cases.mjs'
import { asked, casesOf, COLLECTION, fingerprint, gates, pagesOf, perPageFor, risky, standing, tonight, WIDTHS } from './cases.mjs'
import { door, InUse, Refused, THEME } from './t1.mjs'

// ── the cases ────────────────────────────────────────────────────────────────────────────────────────────────

const FOUND = { posts: 33, tag: { slug: 't', path: '/tag/t/', posts: 9 }, author: { slug: 'a', path: '/author/a/', posts: 12 }, post: { slug: 'p', path: '/p/' }, page: { slug: 'q', path: '/q/' } }
const design = (id, compileTarget, over = {}) => ({ id, compileTarget, html: '<section></section>', css: '', categoryTitle: 'Post Grids', bindingContext: ['none'], descriptor: { archetype: 'stack' }, ...over })
const { library } = await import(join(REPO, 'tools/pilot-theme.mjs'))
const find = library()

test('the pilots: every page the targets have on T1, page 2 of Home and of an archive among them', () => {
  const names = (id, o) => pagesOf(find(id), FOUND, o).map((p) => `${p.name} ${p.path}`)
  assert.deepEqual(names('a17/1'), ['home /', 'home-page-2 /page/2/', 'tag /tag/t/', 'tag-page-2 /tag/t/page/2/', 'author /author/a/', 'author-page-2 /author/a/page/2/'])
  assert.deepEqual(names('a1/1'), ['home /'])
  assert.deepEqual(names('a22/1'), ['home /', 'page /q/', 'post /p/'])
  assert.deepEqual(names('a17/1', { routes: true }), [`collection ${COLLECTION}`, 'home-routed /'])
  assert.deepEqual(names('a24/1', { routes: true }), [])
})

test('a page T1 does not have is no case, and a design with none has none at all', () => {
  assert.deepEqual(pagesOf(design('a1/9', ['post.hbs', 'home.hbs']), { ...FOUND, post: undefined }).map((p) => p.name), ['home'])
  assert.deepEqual(casesOf(design('a1/9', ['custom-{name}.hbs']), FOUND), [])
})

test('the first page at every width in both modes; the others, and each member, at 1440 light', () => {
  const ids = casesOf(design('a9/2', ['home.hbs', 'post.hbs'], { html: '<section data-members="free"></section>' }), FOUND).map((c) => c.id)
  assert.deepEqual(WIDTHS.map((w) => w.width), [1440, 834, 390])
  assert.deepEqual(ids, [...['1440', '834', '390'].flatMap((w) => ['light', 'dark'].map((m) => `a9/2/home/${w}/${m}`)), 'a9/2/post/1440/light', 'a9/2/home/1440/light/free', 'a9/2/home/1440/light/paid'])
  assert.equal(gates(design('a9/3', ['home.hbs'])), false)
})

test('posts per page leaves every list a page 2', () => {
  assert.equal(perPageFor(FOUND), 4)
  assert.equal(perPageFor({ ...FOUND, tag: { ...FOUND.tag, posts: 3 } }), 2)
  assert.equal(perPageFor({ ...FOUND, tag: { ...FOUND.tag, posts: 0 } }), 1)
})

test('risky is read off the design’s own files', () => {
  assert.equal(risky(design('a9/1', [])), false)
  for (const over of [{ css: '.x { position: sticky; }' }, { css: '.x{position:fixed}' }, { html: '<p data-members="paid"></p>' }, { categoryTitle: 'Announcement Bars' }, { categoryTitle: 'Koenig Card Treatments' }, { descriptor: { archetype: 'edge rail' } }]) assert.equal(risky(design('a9/1', [], over)), true, JSON.stringify(over))
})

test('over ANY thirty nights every design is tonight’s at least twice, whatever the library holds', () => {
  for (const size of [1, 5, 11, 140, 433]) {
    const entries = Array.from({ length: size }, (_, i) => design(`a1/${i}`, ['home.hbs'], i % 3 === 0 ? { css: 'a{position:fixed}' } : {}))
    for (const from of [0, 1, 20_000, 20_013]) {
      const seen = new Map()
      for (let d = 0; d < 30; d++) for (const id of tonight(entries, new Date((from + d) * 86_400_000))) seen.set(id, (seen.get(id) ?? 0) + 1)
      assert.ok(entries.every((e) => (seen.get(e.id) ?? 0) >= 2), `${size} designs from day ${from}: ${entries.find((e) => (seen.get(e.id) ?? 0) < 2)?.id}`)
    }
  }
})

const DAY = 86_400_000
test('…and however it GROWS between them: a design added never moves another’s night', () => {
  const all = Array.from({ length: 400 }, (_, i) => design(`a${1 + (i % 30)}/${i}`, ['home.hbs']))
  for (const perNight of [1, 3, 4, 10]) {
    const seen = new Map()
    for (let d = 0; d < 30; d++) for (const id of tonight(all.slice(0, 100 + d * perNight), new Date((20_000 + d) * DAY))) seen.set(id, (seen.get(id) ?? 0) + 1)
    assert.deepEqual(all.slice(0, 100).filter((e) => (seen.get(e.id) ?? 0) < 2).map((e) => e.id), [], `${perNight} a night`)
  }
})

test('a night is a batch, not the library; a risky design’s comes twice as often; and it is noon to noon, UTC', () => {
  const many = Array.from({ length: 433 }, (_, i) => design(`a1/${i}`, ['home.hbs'], i < 40 ? { css: 'a{position:sticky}' } : {}))
  const nights = Array.from({ length: 28 }, (_, d) => tonight(many, new Date((20_000 + d) * DAY)))
  for (const ids of nights) assert.ok(ids.length >= 10 && ids.length <= 60, `${ids.length} designs`)
  for (const [i, e] of many.entries()) assert.equal(nights.filter((ids) => ids.includes(e.id)).length, i < 40 ? 4 : 2, e.id)
  assert.equal(tonight(many.slice(40, 80), new Date(0)).length, 10)
  assert.equal(tonight(many.slice(40, 43), new Date(0)).length, 3)
  // due 16:23, and begun the next morning: the same night's
  assert.deepEqual(tonight(many, new Date('2026-12-09T06:55:00Z')), tonight(many, new Date('2026-12-08T16:23:00Z')))
  assert.notDeepEqual(tonight(many, new Date('2026-12-09T16:23:00Z')), tonight(many, new Date('2026-12-08T16:23:00Z')))
})

test('the command line: designs, categories, the routes, a fixture named whole — and a name that is none of them', () => {
  const ids = ['a4/13', 'a17/1', 'a17/2']
  assert.deepEqual(asked(['A17', 'a4/13'], ids).ids, ids)
  assert.deepEqual(asked([], ids).ids, ids)
  assert.deepEqual(asked(['routes'], ids), { routes: true, tonight: false, fixtures: [], ids })
  assert.deepEqual(asked(['inline/1'], ids, ['inline/1']), { routes: false, tonight: false, fixtures: ['inline/1'], ids: [] })
  assert.deepEqual(asked(['a99', 'inline', 'a17'], ids, ['inline/1']), { unknown: ['a99', 'inline'] })
})

test('an approval stands until the design’s own files change', () => {
  const files = { 'index.html': Buffer.from('<p>'), 'style.css': Buffer.from('p{}') }
  const was = fingerprint(files)
  const approved = { 'a1/1/home/1440/light': { why: 'Ghost draws it', date: '2026-12-08', design: was } }
  assert.equal(standing(approved, 'a1/1/home/1440/light', was).why, 'Ghost draws it')
  assert.equal(standing(approved, 'a1/1/home/1440/light', fingerprint({ ...files, 'style.css': Buffer.from('p{ }') })), null)
  assert.equal(standing(approved, 'a1/1/home/1440/light', fingerprint({ 'index.html': files['index.html'], 'style2.css': files['style.css'] })), null)
  assert.equal(standing(approved, 'a1/1/home/1440/dark', was), null)
  assert.equal(standing(approved, 'constructor', was), null)
})

// ── T1's door, against a fake Ghost ──────────────────────────────────────────────────────────────────────────────

const KEY = { url: 'https://t1.example', admin: `${'a'.repeat(24)}:${'b'.repeat(64)}`, content: 'c'.repeat(26), staff: `${'d'.repeat(24)}:${'e'.repeat(64)}` }
const ROUTES = 'routes:\n\ncollections:\n  /:\n    permalink: /{slug}/\n'

/** A Ghost with what the door asks of one. `before(method, path)` runs first: it can change the site, or answer itself. */
function fake(over = {}, before = () => undefined) {
  const site = { active: 'casper', head: null, foot: '', heading: '', body: '', signup: 'all', routes: ROUTES, members: [], tiers: [{ id: 'tier' }], calls: [], ...over }
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status })
  const answer = async (url, init) => {
    const { pathname, searchParams } = new URL(url)
    const path = pathname.replace('/ghost/api/admin/', '')
    const method = init.method ?? 'GET'
    site.calls.push(`${method} ${path}`)
    const own = before(method, path, site)
    if (own !== undefined) return own
    if (path === 'settings/') {
      return json({ settings: [['active_theme', site.active], ['codeinjection_head', site.head], ['codeinjection_foot', site.foot], ['heading_font', site.heading], ['body_font', site.body], ['members_signup_access', site.signup]].filter(([, v]) => v !== undefined).map(([key, value]) => ({ key, value })) })
    }
    if (path === 'themes/upload/') return json({ themes: [{ name: THEME, active: site.active === THEME }] })
    if (/^themes\/[^/]+\/activate\/$/.test(path)) { site.active = path.split('/')[1]; return json({ themes: [{ name: site.active, active: true }] }) }
    if (path === 'settings/routes/yaml/') {
      if (method === 'POST') { site.routes = await init.body.get('routes').text(); return json({}) }
      return new Response(site.routes)
    }
    if (path === 'tiers/') return json({ tiers: site.tiers })
    if (path === 'members/' && method === 'POST') { const m = JSON.parse(init.body).members[0]; const made = { ...m, id: `m${site.members.length}`, status: m.tiers ? 'comped' : 'free' }; site.members.push(made); return json({ members: [made] }, 201) }
    if (path === 'members/') return json({ members: site.members.filter((m) => searchParams.get('filter') === `email:'${m.email}'`) })
    if (/^members\/m\d\/signin_urls\/$/.test(path)) return json({ member_signin_urls: [{ url: `${KEY.url}/members/?token=once` }] })
    return json({ errors: [{ message: 'no such thing' }] }, 404)
  }
  const state = join(mkdtempSync(join(tmpdir(), 'inflozo-fidelity-test-')), 'state.json')
  return { site, state, answer, open: () => door(KEY, { fetch: answer, state }), writes: () => site.calls.filter((c) => !c.startsWith('GET')) }
}
const ZIP = new Uint8Array([1])

test('T1 wearing a theme that is not Ghost’s own: refused in the ruled words, nothing written', async () => {
  for (const name of ['my-theme', 'inflozo-probe-x']) {
    const g = fake({ active: name })
    await assert.rejects(g.open().begin(), (e) => e instanceof Refused && e.message === `T1 is wearing ${name}, so nothing was compared`)
    assert.deepEqual(g.writes(), [])
    assert.equal(existsSync(g.state), false)
  }
  await assert.rejects(fake({ active: THEME }).open().begin(), /another run is going on, or one died.*pnpm fidelity --restore/)
  assert.equal(await fake({ active: 'source' }).open().begin(), 'source')
})

test('code injection or a Ghost Admin font refuses the run, and so does not being told', async () => {
  for (const over of [{ head: '<style></style>' }, { foot: '<p>' }]) await assert.rejects(fake(over).open().begin(), (e) => e instanceof Refused && /code injection/.test(e.message))
  for (const over of [{ heading: 'Inter' }, { body: 'Lora' }]) await assert.rejects(fake(over).open().begin(), (e) => e instanceof Refused && /font/.test(e.message))
  for (const k of ['head', 'foot', 'heading', 'body']) await assert.rejects(fake({ [k]: undefined }).open().begin(), /did not say/)
})

test('a sign-up not open to anyone refuses the run: every form would be hidden on both sides', async () => {
  for (const signup of ['invite', 'none', 'paid', undefined]) await assert.rejects(fake({ signup }).open().begin(), (e) => e instanceof Refused && /sign-up/.test(e.message))
})

test('nothing is uploaded before the premises are read', async () => {
  const g = fake()
  await assert.rejects(g.open().upload(ZIP), /premises/)
  assert.deepEqual(g.writes(), [])
})

test('the first upload is activated and every later one is live by its name; the theme is put back and read back', async () => {
  const g = fake()
  const t1 = g.open()
  await t1.begin()
  await t1.upload(ZIP)
  await t1.upload(ZIP)
  assert.deepEqual(g.writes(), ['POST themes/upload/', `PUT themes/${THEME}/activate/`, 'POST themes/upload/'])
  assert.equal(g.site.active, THEME)
  assert.equal(await t1.restore(), 'T1 wears casper, read back')
  assert.equal(g.site.active, 'casper')
  assert.equal(g.site.calls.at(-1), 'GET settings/')
  assert.equal(existsSync(g.state), false)
  // the second step, with nothing left to do, asks T1 for nothing
  const before = g.site.calls.length
  assert.equal(await g.open().restore(), null)
  assert.equal(g.site.calls.length, before)
})

test('the theme to put back is saved BEFORE the first write, so a run killed at it is put back by the second step', async () => {
  let held = null
  const g = fake({}, (method) => { if (method === 'POST' && held === null) held = existsSync(g.state) && JSON.parse(readFileSync(g.state, 'utf8')); return undefined })
  const t1 = g.open()
  await t1.begin()
  await t1.upload(ZIP)
  assert.deepEqual(held, { theme: 'casper' })
  // the run is gone; a new process knows only the file
  assert.equal(await g.open().restore(), 'T1 wears casper, read back')
  assert.equal(g.site.active, 'casper')
})

test('someone ships mid-run: the run stops before its upload, and theirs stays on', async () => {
  for (const uploads of [0, 1]) {
    const g = fake()
    const t1 = g.open()
    await t1.begin()
    for (let i = 0; i < uploads; i++) await t1.upload(ZIP)
    g.site.active = 'the-owners'
    const before = g.writes().length
    await assert.rejects(t1.upload(ZIP), (e) => e instanceof InUse && /the-owners/.test(e.message))
    const said = await t1.restore()
    if (uploads > 0) assert.match(said, /the-owners, which is not this run's, and it was left on/)
    assert.equal(g.site.active, 'the-owners')
    assert.equal(g.writes().length, before)
  }
})

test('someone ships DURING the first upload: theirs is not switched off', async () => {
  const g = fake({}, (method, path, site) => { if (path === 'themes/upload/') site.active = 'the-owners'; return undefined })
  const t1 = g.open()
  await t1.begin()
  await assert.rejects(t1.upload(ZIP), (e) => e instanceof InUse && /the-owners/.test(e.message))
  assert.match(await t1.restore(), /the-owners, which is not this run's, and it was left on/)
  assert.equal(g.site.active, 'the-owners')
})

test('an activation Ghost carried out and did not answer is this run’s, and the next upload goes on', async () => {
  let lost = true
  const g = fake({}, (method, path, site) => { if (lost && path === `themes/${THEME}/activate/`) { lost = false; site.active = THEME; throw new Error('timed out') } return undefined })
  const t1 = g.open()
  await t1.begin()
  await assert.rejects(t1.upload(ZIP), /timed out/)
  await t1.upload(ZIP)
  assert.equal(await t1.restore(), 'T1 wears casper, read back')
})

test('an upload that did not go live on the active name is someone else’s theme, switched to between the check and the upload', async () => {
  const g = fake({}, (method, path, site) => { if (path === 'themes/upload/' && site.active === THEME && site.switch) site.active = 'the-owners'; return undefined })
  const t1 = g.open()
  await t1.begin()
  await t1.upload(ZIP)
  g.site.switch = true
  await assert.rejects(t1.upload(ZIP), InUse)
  await t1.restore()
  assert.equal(g.site.active, 'the-owners')
})

test('a refused upload, or an activation T1 refused, fails; T1 still wears its own', async () => {
  for (const at of ['themes/upload/', `themes/${THEME}/activate/`]) {
    const g = fake({}, (method, path) => (path === at ? new Response('{"errors":[{"message":"no"}]}', { status: 422 }) : undefined))
    const t1 = g.open()
    await t1.begin()
    await assert.rejects(t1.upload(ZIP), /HTTP 422: no/)
    assert.equal(await t1.restore(), 'T1 wears casper, read back')
  }
})

test('a theme put back that does not read back is said, and the file is kept for another try', async () => {
  const g = fake({}, (method, path) => (path === 'themes/casper/activate/' ? new Response('{"themes":[{"name":"casper"}]}') : undefined))
  const t1 = g.open()
  await t1.begin()
  await t1.upload(ZIP)
  await assert.rejects(t1.restore(), new RegExp(`still says it wears ${THEME}`))
  assert.equal(existsSync(g.state), true)
})

test('routes.yaml: T1’s own saved first and put back byte for byte, and never touched before this run’s theme is on', async () => {
  let held = null
  const g = fake({}, (method, path) => { if (method === 'POST' && path === 'settings/routes/yaml/') held ??= JSON.parse(readFileSync(g.state, 'utf8')).routes ?? 'nothing'; return undefined })
  const t1 = g.open()
  await t1.begin()
  await assert.rejects(t1.routes('ours'), /no theme of this run/)
  await t1.upload(ZIP)
  await t1.routes('ours')
  assert.equal(g.site.routes, 'ours')
  assert.equal(held, ROUTES, 'saved before the upload, not after it')
  assert.equal(await g.open().restore(), "T1's routes.yaml is back, byte for byte · T1 wears casper, read back")
  assert.equal(g.site.routes, ROUTES)
})

test('routes.yaml: one that reads back otherwise is said and kept; one changed by someone else is left', async () => {
  const bent = fake({}, (method, path, site) => { if (method === 'GET' && path === 'settings/routes/yaml/' && site.bent) return new Response(site.routes === 'ours' ? 'ours' : `${site.routes} `); return undefined })
  const a = bent.open()
  await a.begin(); await a.upload(ZIP); await a.routes('ours')
  bent.site.bent = true
  // and kept by the run's second step too, which always follows; the theme is back either way
  for (const t1 of [a, bent.open()]) await assert.rejects(t1.restore(), /does not read back.*T1 wears casper, read back/)
  assert.equal(JSON.parse(readFileSync(bent.state, 'utf8')).routes, ROUTES)
  assert.equal(bent.site.active, 'casper')
  bent.site.bent = false
  bent.site.routes = 'ours, as Ghost wrote it'
  assert.match(await bent.open().restore(), /byte for byte/)
  assert.deepEqual([bent.site.routes, existsSync(bent.state)], [ROUTES, false])

  const theirs = fake()
  const b = theirs.open()
  await b.begin(); await b.upload(ZIP); await b.routes('ours')
  theirs.site.routes = 'theirs'
  assert.match(await b.restore(), /changed by someone else/)
  assert.equal(theirs.site.routes, 'theirs')
  assert.equal(theirs.site.active, 'casper')
})

test('routes.yaml asked for AGAIN, after an upload T1 took and did not answer: T1’s own is still the one saved', async () => {
  let lost = true
  const g = fake({}, (method, path, site) => { if (lost && method === 'POST' && path === 'settings/routes/yaml/') { lost = false; site.routes = 'ours'; throw new Error('timed out') } return undefined })
  const t1 = g.open()
  await t1.begin(); await t1.upload(ZIP)
  await assert.rejects(t1.routes('ours'), /timed out/)
  await t1.routes('ours')
  assert.match(await t1.restore(), /byte for byte/)
  assert.equal(g.site.routes, ROUTES)
})

test('the theme is put back whatever becomes of the routes, and the file is kept for them', async () => {
  for (const break_ of [(g) => { g.site.refuse = true; return g.open() }, (g) => door({ ...KEY, staff: undefined }, { fetch: g.answer, state: g.state })]) {
    const g = fake({}, (method, path, site) => (site.refuse && path === 'settings/routes/yaml/' ? new Response('{}', { status: 403 }) : undefined))
    const t1 = g.open()
    await t1.begin(); await t1.upload(ZIP); await t1.routes('ours')
    await assert.rejects(break_(g).restore(), /routes.*T1 wears casper, read back/)
    assert.equal(g.site.active, 'casper')
    assert.equal(JSON.parse(readFileSync(g.state, 'utf8')).routes, ROUTES)
  }
})

test('what a run left saved is the only copy: no run starts over it', async () => {
  const g = fake()
  const t1 = g.open()
  await t1.begin(); await t1.upload(ZIP); await t1.routes('ours')
  g.site.active = 'casper' // put back by hand, the routes forgotten
  await assert.rejects(g.open().begin(), (e) => e instanceof Refused && /did not put T1 back/.test(e.message))
  await g.open().restore()
  assert.equal(g.site.routes, ROUTES)
  assert.equal(await g.open().begin(), 'casper')
})

test('--restore where nothing is saved says what T1 wears, and fails while it is this lane’s: the machine that knew is gone', async () => {
  assert.equal(await fake().open().resting(), 'nothing to put back: T1 wears casper')
  const g = fake({ active: THEME })
  assert.equal(await g.open().restore(), null)
  await assert.rejects(g.open().resting(), /saved nothing to put back.*activate Casper at https:\/\/t1\.example\/ghost\/#\/settings\/design\/change-theme/)
  assert.deepEqual(g.writes(), [])
})

test('an empty routes.yaml is never uploaded over', async () => {
  const g = fake({ routes: '' })
  const t1 = g.open()
  await t1.begin(); await t1.upload(ZIP)
  await assert.rejects(t1.routes('ours'), /read back empty/)
  assert.equal(g.site.routes, '')
})

test('the probe members: made once, found after, and refused when they are not who the canvas draws', async () => {
  const g = fake()
  const t1 = g.open()
  for (let i = 0; i < 2; i++) for (const m of ['free', 'paid']) assert.equal(await t1.signIn(m), `${KEY.url}/members/?token=once`)
  assert.deepEqual(g.writes(), ['POST members/', 'POST members/'])
  assert.deepEqual(g.site.members.map((m) => [m.status, m.newsletters]), [['free', []], ['comped', []]])
  // Ghost's own word on who is signed in, held to the member the canvas draws
  const [free, paid] = g.site.members
  assert.deepEqual([t1.isProbe('free', free), t1.isProbe('paid', paid), t1.isProbe('paid', free), t1.isProbe('free', {}), t1.isProbe('free', null)], [true, true, false, false, false])
  g.site.members[1].status = 'free'
  await assert.rejects(t1.signIn('paid'), /paid probe member is free/)
  await assert.rejects(fake({ tiers: [] }).open().signIn('paid'), /no paid tier/)
  const elsewhere = fake({}, (method, path) => (path.endsWith('signin_urls/') ? new Response(JSON.stringify({ member_signin_urls: [{ url: 'https://elsewhere.example/' }] })) : undefined))
  await assert.rejects(elsewhere.open().signIn('free'), /no sign-in address/)
})

test('no key is in a sentence the sheet could print', async () => {
  for (const bad of [() => new Response(JSON.stringify({ errors: [{ message: `bad key ${KEY.admin}` }] }), { status: 401 }), () => { throw new Error(`fetch failed for ${KEY.admin}`) }]) {
    const g = fake({}, bad)
    await assert.rejects(g.open().begin(), (e) => !Object.values(KEY).slice(1).some((k) => `${e.message}${e.stack}`.includes(k) || e.message.includes(k.split(':').at(-1))))
  }
})
