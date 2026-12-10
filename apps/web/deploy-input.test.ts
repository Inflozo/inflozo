// Story 7.18a — the compile's shell (`server/deploy/project-input.ts`) over a fake database holding a real project's stored
// rows, then the REAL compile and both REAL gates: the shell assembles what `tools/pilot-theme.mjs` assembles (the
// library, the pool's files and licences, the modules, Ghost's cards) from the same disk, reads stored rows only (an
// untouched canvas is no doc; a page-2 row is `pageTwo`; an orphan route doc is skipped), and owns every read by `user_id`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { JSDOM } from 'jsdom'
import { compileTheme } from '@inflozo/theme-compiler'
import { GSCAN, gscanGate, preloadChecks, qualityGate } from '@inflozo/theme-compiler/gate'
import { createRequire } from 'node:module'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defaultContent } from '@inflozo/section-runtime'
import { compileInputOf, editsNow, editsRead, pictureIdsIn, readPictures } from './server/deploy/project-input.ts'
import { DEPLOY_WORDS, editsHash, imageGoneFinding, inputsHash } from './lib/deploy.ts'
import { samples } from './lib/controls-review.ts'
import { THEME_BUDGET } from '@inflozo/theme-compiler/budget'
import type { SectionRegistryEntry } from '@inflozo/library'
import { preflightFacts } from './server/deploy/run.ts'
import { pilot } from './lib/pilots.ts'

const P = '00000000-0000-4000-8000-0000000000aa'
const S = '00000000-0000-4000-8000-0000000000bb'
const U = '00000000-0000-4000-8000-0000000000cc'

let n = 0
const at = (designId: string, over: Record<string, unknown> = {}) => ({
  instanceId: `deploy-${String(++n).padStart(2, '0')}-x9q`, layerName: `Layer ${n}`, designId, content: defaultContent(pilot(designId).contentSchema),
  controls: {}, data: {}, darkOverrides: {}, ...over,
})
const doc = (...instances: unknown[]) => ({ schemaVersion: 1, instances })

/** A query builder over fixed rows: every `.eq`/`.neq`/`.is`/`.in`/`.order` is recorded, and the filters a row must carry
 *  (`user_id`) are asserted — so a read that forgot its owner clause fails here. A table may be a function of the recorded
 *  filters (Story 7.24: one table read two ways), and a list read of a single row answers it as a list of one. */
type Table = unknown | ((seen: readonly string[], single: boolean) => unknown)
/** Story 7.28 — a table whose read FAILS: its answer is PostgREST's error shape, as a dropped connection or a 500 hands it back */
const FAILS = Symbol('the read fails')
function fakeDb(tables: Record<string, Table>, filters: string[]): SupabaseClient {
  const builder = (table: string) => {
    const seen: string[] = []
    const q = {
      select: () => q,
      eq: (col: string, v: unknown) => (seen.push(`${col}=${String(v)}`), q),
      neq: (col: string, v: unknown) => (seen.push(`${col}!=${String(v)}`), q),
      is: (col: string) => (seen.push(`${col} is`), q),
      in: (col: string) => (seen.push(`${col} in`), q),
      order: (col: string) => (seen.push(`order ${col}`), q),
      maybeSingle: async () => done(true),
      then: (resolve: (v: unknown) => void) => resolve(done(false)),
    }
    const done = (single: boolean) => {
      filters.push(`${table}: ${seen.join(' ')}`)
      const t = tables[table]
      if (t === FAILS) return { data: null, error: { code: 'XX000' } }
      const data = (typeof t === 'function' ? t(seen, single) : t) ?? null
      return { data: !single && data !== null && !Array.isArray(data) ? [data] : data, error: null }
    }
    return q
  }
  return { from: builder } as unknown as SupabaseClient
}

test('a stored project compiles through the shell into a theme both pinned gscans and the quality gate pass — every read owned', async () => {
  const filters: string[] = []
  const home = doc(at('a4/13'), at('a17/1', { isMainFeed: true }))
  const db = fakeDb({
    projects: { id: P, name: 'Field Notes', slug: 'field-notes', dark_enabled: true, posts_per_page: 9, style_pack: { preset: 'paper' }, language: 'en', rtl_ack_at: null },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: { members: true } },
    project_templates: [
      { template_key: 'home', doc: home },
      { template_key: 'index', doc: doc(at('a17/1', { isMainFeed: true })) },
      { template_key: 'site', doc: doc(at('a1/1')) },
      // an orphan Routes Manager doc — its template row is gone, so it never ships
      { template_key: 'custom:custom-gone.hbs', doc: doc() },
    ],
    custom_settings: [],
    translation_overrides: [],
    project_treatments: null,
    routes_config: null,
    custom_templates: [],
    // Story 7.22 (DW-372): v2–v4's rows were pruned away from this read's view — the number is the highest plus one, never a count
    deploys: [{ version: '1.0.0', activated: true, activated_at: '2026-10-01T00:00:00Z' }, { version: '5.0.0', activated: false, activated_at: null }],
    project_site_bindings: { theme_name: 'inflozo-field-notes' },
  }, filters)
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, db)
  assert.ok(read !== null)
  // Story 7.27a's review — the stored Style Pack's preset, which Ship it's stale re-make asks FR-J14's touch rule about
  assert.equal(read.preset, 'paper')
  // every read carries the owner
  for (const f of filters) assert.match(f, new RegExp(`user_id=${U}`), f)
  // …and its own project or site (the review, 2026-10-19): a read that lost that clause would compile another project's rows
  // (Story 7.28: the plan's row is the account's own, so its one clause is the owner's)
  for (const f of filters) assert.match(f, f.startsWith('projects:') ? new RegExp(` id=${P}`) : f.startsWith('sites:') ? new RegExp(` id=${S}`) : f.startsWith('entitlements:') ? new RegExp(`^entitlements: user_id=${U}$`) : new RegExp(`project_id=${P}`), f)
  // every list the staleness hash reads is ORDERED, so unchanged rows read in another order never hash apart
  for (const [table, col] of [['project_templates', 'template_key'], ['custom_settings', 'position'], ['translation_overrides', 'catalog_key']]) {
    assert.ok(filters.some((f) => f.startsWith(`${table}:`) && f.includes(`order ${col}`)), `${table} ordered by ${col}`)
  }
  assert.ok(filters.some((f) => f.startsWith('sites:') && f.includes('disconnected_at is')), 'a disconnected site is no site')
  // stored rows only: Home and the site doc as files, Home's page 2 under its page-1 file, the orphan skipped
  assert.deepEqual(Object.keys(read.input.templates).sort(), ['default.hbs', 'home.hbs'])
  assert.deepEqual(Object.keys(read.input.pageTwo ?? {}), ['home.hbs'])
  assert.equal(read.input.theme.name, 'inflozo-field-notes', 'the binding\'s frozen name')
  assert.equal(read.input.theme.version, '6.0.0', 'n = the highest upload + 1 (two rows would count 3)')
  assert.deepEqual(read.version, { n: 6, prev: 1 })
  assert.equal(read.input.postsPerPage, 9)
  assert.equal(read.routing.unreadable, false)
  assert.equal(read.input.routes, null, 'Ghost\'s default routing hands no routes file')

  const theme = compileTheme(new JSDOM('<body></body>').window.document, read.input)
  for (const file of ['package.json', 'home.hbs', 'index.hbs', 'default.hbs', 'assets/js/main.js', 'assets/css/cards.css', 'README.md']) assert.ok(Object.hasOwn(theme.files, file), file)
  assert.ok(Object.keys(theme.files).some((f) => f.startsWith('assets/fonts/')), 'the pool\'s files ship')
  assert.ok(Object.keys(theme.files).some((f) => /^LICENSE-.*\.txt$/.test(f) && f !== 'LICENSE-ghost.txt' && f !== 'LICENSE-tabler.txt'), 'a family\'s licence ships')
  assert.equal(JSON.parse(theme.files['package.json'] as string).version, '6.0.0')
  for (const major of [5, 6] as const) {
    const v = await gscanGate(theme.files, major)
    assert.equal(v.errors.length, 0, `gscan at v${major}: ${JSON.stringify(v.errors.map((e) => e.rule))}`)
  }
  const q = qualityGate(theme.files, { pack: read.input.pack, library: read.input.library })
  assert.equal(q.blocked, false, JSON.stringify(q.errors.map((e) => e.code)))

  // Story 7.18b — the facts Pre-flight's warning rows read, off the REAL compile
  const facts = preflightFacts(theme)
  assert.deepEqual(facts.templates, Object.keys(theme.files).filter((f) => f.endsWith('.hbs')), 'every .hbs, in the files\' order')
  for (const file of ['default.hbs', 'home.hbs', 'index.hbs', 'post.hbs']) assert.ok(facts.templates.includes(file), file)
  assert.deepEqual(Object.keys(facts.custom ?? {}), ['color_scheme', 'dark_accent_color', 'dark_logo'], 'config.custom as emitted: the three built-ins')
  assert.deepEqual(facts.custom, JSON.parse(theme.files['package.json'] as string).config.custom)
  assert.deepEqual(facts.noindex, theme.noindex)
  // A1 #1's Subscribe and A4 #13's default Sign up both ship behind the free flag; a file without it is never listed
  assert.ok(facts.freeAsks.length > 0)
  for (const file of facts.templates) assert.equal(facts.freeAsks.includes(file), (theme.files[file] as string).includes('@site.allow_self_signup'), file)
})

test('the routing is read and judged with the rows: an unreadable one is flagged, a stored doc nothing could write throws (ours), a project not the caller\'s is null', async () => {
  const base = {
    projects: { id: P, name: 'N', slug: 'n', dark_enabled: false, posts_per_page: 12, style_pack: null, language: 'en' },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: { config: { nonsense: true } },
  }
  const unread = await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb(base, []))
  assert.equal(unread?.routing.unreadable, true)
  assert.equal(unread?.input.theme.name, 'inflozo-n', 'no binding yet: inflozo-{slug}')
  await assert.rejects(compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({ ...base, project_templates: [{ template_key: 'home', doc: doc(at('a24/1')) }] }, [])), /compiles to/)
  assert.equal(await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({ ...base, projects: null }, [])), null)
  assert.equal(await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({ ...base, sites: null }, [])), null)
})

test('a project with routing hands the compile `routes`, `routed` and `lists` from the one stored routing, and README carries Story 7.17\'s routes step', async () => {
  const config = {
    collections: [{ path: '/notes/', filter: { match: 'any', conditions: [{ field: 'primary_tag', op: 'any', values: ['notes'] }] }, template: 'custom-notes.hbs' }],
    routes: [],
    taxonomies: { tag: 'tag', author: 'author' },
  }
  const db = fakeDb({
    projects: { id: P, name: 'N', slug: 'n', dark_enabled: true, posts_per_page: 12, style_pack: { preset: 'paper' }, language: 'en' },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
    project_templates: [{ template_key: 'custom:custom-notes.hbs', doc: doc(at('a17/1', { isMainFeed: true })) }],
    custom_settings: [], translation_overrides: [], deploys: [],
    custom_templates: [{ id: 't1', filename: 'custom-notes.hbs', display_name: 'Notes', kind: 'routes', created_at: '2026-10-18T00:00:00Z' }],
    routes_config: { config },
  }, [])
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, db)
  assert.ok(read !== null)
  assert.deepEqual(read.routing.problems, [])
  assert.deepEqual(read.input.routed, ['custom-notes.hbs'])
  assert.deepEqual(read.input.lists, { 'custom-notes.hbs': ['notes'] })
  assert.match(read.input.routes ?? '', /^collections:\n  \/notes\/:/)
  // R-260: the index's filter in the file lists a post with no primary tag (`routes.ts`' NO_PRIMARY)
  assert.match(read.input.routes ?? '', /posts_tags\.sort_order:0/)
  assert.deepEqual(Object.keys(read.input.templates), ['custom-notes.hbs'])
  assert.deepEqual(read.names, { 'custom-notes': 'Notes' })
  const theme = compileTheme(new JSDOM('<body></body>').window.document, read.input)
  assert.match(theme.files['README.md'] as string, /## Routes/)
  for (const major of [5, 6] as const) assert.equal((await gscanGate(theme.files, major)).errors.length, 0, `v${major}`)
})

test('7.24: unbound, with the base held on the same Ghost by another account\'s project — package.json and the zip\'s name carry -2, and the name rides the staleness reads', async () => {
  const filters: string[] = []
  const OTHER_SITE = '00000000-0000-4000-8000-0000000000dd'
  const db = fakeDb({
    projects: { id: P, name: 'Name test', slug: 'name-test', dark_enabled: false, posts_per_page: 12, style_pack: null, language: 'en' },
    // Pre-flight's own site read and the held read's ownership read answer this account's row; the read by address both records
    sites: (seen: readonly string[]) => (seen.some((f) => f.startsWith('url=')) ? [{ id: S }, { id: OTHER_SITE }] : { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null }),
    // this project × site: no binding yet; every other project's on that Ghost: another account's `inflozo-name-test`
    project_site_bindings: (_seen: readonly string[], single: boolean) => (single ? null : [{ theme_name: 'inflozo-name-test' }]),
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: null,
  }, filters)
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, db)
  assert.ok(read !== null)
  assert.equal(read.themeName, 'inflozo-name-test-2', 'the deploy row\'s theme_name — the zip is uploaded as `${theme_name}.zip` (VERIFY 30)')
  assert.equal(read.input.theme.name, 'inflozo-name-test-2')
  assert.equal(read.reads.themeName, 'inflozo-name-test-2', 'a name that moves makes the stored artefact stale')
  assert.equal(read.bound, null)
  // the held read: the caller's own site first, then every record at its address, then the other projects' bindings there
  // Pre-flight's own site read and the held read's ownership read are both the caller's CONNECTED record (the review, 2026-11-27)
  assert.equal(filters.filter((f) => f === `sites: id=${S} user_id=${U} disconnected_at is`).length, 2, filters.join('\n'))
  assert.ok(filters.includes('sites: url=https://ghost6.inflozo.com'))
  assert.ok(filters.includes(`project_site_bindings: site_id in project_id!=${P}`))
  const theme = compileTheme(new JSDOM('<body></body>').window.document, read.input)
  assert.equal(JSON.parse(theme.files['package.json'] as string).name, 'inflozo-name-test-2')
})

test('7.24: bound with no deploy row left and the base held elsewhere — the frozen name, and no held read at all', async () => {
  const filters: string[] = []
  const db = fakeDb({
    projects: { id: P, name: 'Renamed test', slug: 'name-test', dark_enabled: false, posts_per_page: 12, style_pack: null, language: 'en' },
    sites: (seen: readonly string[]) => (seen.some((f) => f.startsWith('url=')) ? [{ id: S }] : { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null }),
    project_site_bindings: (_seen: readonly string[], single: boolean) => (single ? { theme_name: 'inflozo-name-test' } : [{ theme_name: 'inflozo-name-test' }]),
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: null,
  }, filters)
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, db)
  assert.equal(read?.themeName, 'inflozo-name-test', 'the binding is the authority, whatever is pruned or held')
  assert.equal(read?.input.theme.name, 'inflozo-name-test', 'no deploy row read, and the name still comes from the binding alone')
  assert.ok(!filters.some((f) => f.includes('url=') || f.includes('!=')), `no held read: ${filters.join(' | ')}`)
})

test('7.24: frozen on one site, a first ship to ANOTHER site resolves afresh there — the binding is per project × site', async () => {
  // the project froze `inflozo-name-test-2` on S (suffixed there); S2 is another Ghost where nothing is held
  const S2 = '00000000-0000-4000-8000-0000000000dd'
  const filters: string[] = []
  const db = fakeDb({
    projects: { id: P, name: 'Name test', slug: 'name-test', dark_enabled: false, posts_per_page: 12, style_pack: null, language: 'en' },
    sites: (seen: readonly string[]) => (seen.some((f) => f.startsWith('url=')) ? [{ id: S2 }] : { id: S2, url: 'https://other.example.com', ghost_version: '6.58.0', capability: 'full', site_settings: null }),
    // the row lives at S, as a table would answer: a read filtered to another site misses it, an unfiltered one finds it
    project_site_bindings: (seen: readonly string[], single: boolean) => (single ? (seen.some((f) => f.startsWith('site_id=') && f !== `site_id=${S}`) ? null : { theme_name: 'inflozo-name-test-2' }) : []),
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: null,
  }, filters)
  const read = await compileInputOf({ projectId: P, siteId: S2, userId: U }, db)
  assert.equal(read?.bound, null, 'no binding on S2')
  assert.equal(read?.themeName, 'inflozo-name-test', 'resolved afresh for S2\'s address, never carried over from S')
  assert.ok(filters.includes('sites: url=https://other.example.com'), 'the held read is S2\'s address')
})

test('7.26: the export reads with siteId null — no site, deploys, binding or held names; the name is inflozo-{slug}; the version is 1 + the highest exports row (none → 1, 3.0.0 → 4); site null; the pack\'s name handed in', async () => {
  const exportsRows: { version: string }[][] = [[], [{ version: '1.0.0' }, { version: '3.0.0' }, { version: 'junk' }]]
  for (const [rows, want] of [[exportsRows[0], '1.0.0'], [exportsRows[1], '4.0.0']] as const) {
    const filters: string[] = []
    const db = fakeDb({
      projects: { id: P, name: 'Export test', slug: 'export-test', dark_enabled: false, posts_per_page: 12, style_pack: { preset: 'paper' }, language: 'en' },
      // were these read, the answer would carry a bound, frozen and held name and a site's deploy number
      sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
      deploys: [{ version: '9.0.0', activated: true, activated_at: '2026-10-01T00:00:00Z' }],
      project_site_bindings: { theme_name: 'inflozo-export-test-7' },
      exports: rows,
      project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], routes_config: null,
    }, filters)
    const read = await compileInputOf({ projectId: P, siteId: null, userId: U }, db)
    assert.ok(read !== null)
    assert.equal(read.site, null)
    assert.equal(read.bound, null)
    assert.equal(read.themeName, 'inflozo-export-test')
    assert.equal(read.input.theme.name, 'inflozo-export-test')
    assert.equal(read.input.theme.version, want)
    assert.equal(read.input.packName, 'Paper')
    for (const table of ['sites', 'deploys', 'project_site_bindings']) assert.ok(!filters.some((f) => f.startsWith(`${table}:`)), `${table} is not read: ${filters.join(' | ')}`)
    assert.ok(!filters.some((f) => f.includes('url=')), 'no held names read')
    const exp = filters.find((f) => f.startsWith('exports:'))
    assert.ok(exp !== undefined && exp.includes(`project_id=${P}`) && exp.includes(`user_id=${U}`), 'the exports read is owned')
  }
  // the control: a deploy's read still reads the site and never the exports
  const filters: string[] = []
  await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({
    projects: { id: P, name: 'Export test', slug: 'export-test', dark_enabled: false, posts_per_page: 12, style_pack: null, language: 'en' },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
    project_site_bindings: { theme_name: 'inflozo-export-test' },
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: null,
  }, filters))
  assert.ok(filters.some((f) => f.startsWith('sites:')) && !filters.some((f) => f.startsWith('exports:')))
})

const GSCAN_SOURCE = readFileSync(new URL('../../packages/theme-compiler/gate/gscan.ts', import.meta.url), 'utf8')

test('the owner\'s test (2026-10-19): preloadChecks loads EVERY check file of each pinned checker by its literal name — the list and each pin\'s lib/checks/ never part, so the deploy route\'s trace follows every import a check makes', () => {
  const req = createRequire(import.meta.url)
  for (const major of [5, 6] as const) {
    const dir = join(dirname(realpathSync(req.resolve(`${GSCAN[major].pkg}/package.json`))), 'lib', 'checks')
    const files = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => join(dir, f))
    // the control: a pin with no check files would pass on nothing
    assert.ok(files.length > 10, `${GSCAN[major].pkg} has ${files.length} check files`)
    const loaded = preloadChecks(major)
    assert.equal(loaded.length, files.length, `${GSCAN[major].pkg}: ${loaded.length} preloaded, ${files.length} in lib/checks/`)
    // the NAMES, read from the source the build traces (the review, 2026-10-19): the module cache cannot tell — every gscan
    // run above already required each check itself — but a list that names one file twice and drops another parts here
    const alias = major === 5 ? 'gscan4' : 'gscan6'
    const named = [...GSCAN_SOURCE.matchAll(new RegExp(`require\\('${alias}/lib/checks/([^']+)'\\)`, 'g'))].map((m) => m[1]).sort()
    assert.deepEqual(named, files.map((f) => f.slice(dir.length + 1)).sort(), `${alias}: preloadChecks' literal names are lib/checks/'s`)
  }
})

test('7.27b: a stored design id this library does not hold ships as the nearest design — the shell resolves it as the editor does, and the compile\'s staleDesign stays its backstop', async () => {
  const grid = { ...at('a17/1'), layerName: 'Grid', designId: 'a17/99', controls: { 'per-row': 'two' } }
  const db = fakeDb({
    projects: { id: P, name: 'Fallback test', slug: 'fallback-test', dark_enabled: true, posts_per_page: 9, style_pack: { preset: 'paper' }, language: 'en' },
    exports: [],
    project_templates: [{ template_key: 'home', doc: doc(at('a17/1', { isMainFeed: true }), grid) }],
    custom_settings: [], translation_overrides: [], custom_templates: [], routes_config: null,
  }, [])
  const read = await compileInputOf({ projectId: P, siteId: null, userId: U }, db)
  assert.ok(read !== null)
  const home = read.input.templates['home.hbs']!
  assert.deepEqual(home.instances.map((i) => i.designId), ['a17/1', 'a17/1'], 'Grid is Three Up')
  assert.deepEqual(home.instances[1]!.parkedControls, { 'a17/99': { controls: { 'per-row': 'two' }, darkOverrides: {} } })
  const theme = compileTheme(new JSDOM('<body></body>').window.document, read.input)
  assert.match(theme.files['home.hbs'] as string, /\{\{!-- Grid · Post Grids · Three Up --\}\}/, 'home.hbs marks Grid as Three Up')
  const partial = theme.files['partials/sections/shared/grid.hbs']
  assert.equal(typeof partial, 'string', `Grid's partial: ${Object.keys(theme.files).filter((f) => f.startsWith('partials/sections/')).join(', ')}`)
  assert.match(partial as string, /class="a17-1"/, 'drawn with Three Up\'s markup')
  assert.match(partial as string, /data-per-row="two"/, 'with its stored Per row')
  // the control: the raw stored doc, handed to the pure compiler, is still refused by its backstop
  assert.throws(() => compileTheme(new JSDOM('<body></body>').window.document, { ...read.input, templates: { 'home.hbs': { schemaVersion: 1, instances: [{ ...home.instances[1]!, designId: 'a17/99' }] } } }), /the library holds no design "a17\/99"/)
})

// ── Story 7.27c — the fingerprint of what the customer edits: one read for the compile and for every door (FR-C5) ──────────────

test('7.27c: fingerprint parity — `editsRead` is the read `compileInputOf` itself reads through, so `editsNow` (any door) equals `editsHash` over the compile\'s `edits`; jsonb\'s key order is ignored; every read owned and ordered', async () => {
  const rows = (over: Record<string, unknown> = {}) => ({
    projects: { id: P, name: 'Field Notes', slug: 'field-notes', dark_enabled: true, posts_per_page: 9, style_pack: { preset: 'paper', fonts: 'serif' }, language: 'en', rtl_ack_at: null },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
    project_templates: [{ template_key: 'home', doc: doc(at('a17/1', { instanceId: 'fp-grid-00001', layerName: 'Grid', isMainFeed: true })) }],
    custom_settings: [], translation_overrides: [{ catalog_key: 'nav.menu', value: 'Menu' }], project_treatments: null, routes_config: null, custom_templates: [],
    deploys: [{ version: '1.0.0', activated: true, activated_at: '2026-10-01T00:00:00Z' }], project_site_bindings: { theme_name: 'inflozo-field-notes' },
    ...over,
  })
  const filters: string[] = []
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb(rows(), filters))
  assert.ok(read !== null)
  const stored = await editsHash(read.edits)
  assert.equal(await editsNow(fakeDb(rows(), []), { projectId: P, userId: U }), stored, 'the door\'s fingerprint is the one the deploy stores')
  assert.deepEqual((await editsRead(fakeDb(rows(), []), { projectId: P, userId: U }))?.edits, read.edits)
  // `reads` is what it always was: the edits beside what the customer does not edit
  // (Story 7.28: and the credit, the one decision over the plan and the switch — in both, hashed once)
  assert.deepEqual(Object.keys(read.reads).sort(), ['cards', 'credit', 'customs', 'major', 'n', 'overrides', 'project', 'routing', 'settings', 'templates', 'themeName'])
  assert.deepEqual(Object.keys(read.edits).sort(), ['cards', 'credit', 'customs', 'overrides', 'project', 'routing', 'settings', 'templates'])
  // jsonb reorders keys: a Style Pack read back in another order is the same fingerprint
  const reordered = rows({ projects: { rtl_ack_at: null, language: 'en', style_pack: { fonts: 'serif', preset: 'paper' }, posts_per_page: 9, dark_enabled: true, slug: 'field-notes', name: 'Field Notes', id: P } })
  assert.equal(await editsNow(fakeDb(reordered, []), { projectId: P, userId: U }), stored)
  // every read is owned and ordered as the compile's always were — exactly the tables the editable rows come from
  const reads: string[] = []
  await editsRead(fakeDb(rows(), reads), { projectId: P, userId: U })
  assert.deepEqual(reads.map((f) => f.split(':')[0]).sort(), ['custom_settings', 'custom_templates', 'entitlements', 'project_templates', 'project_treatments', 'projects', 'routes_config', 'translation_overrides'])
  for (const f of reads) assert.match(f, new RegExp(`user_id=${U}`), f)
  for (const [table, col] of [['project_templates', 'template_key'], ['custom_settings', 'position'], ['translation_overrides', 'catalog_key'], ['custom_templates', 'created_at']]) {
    assert.ok(reads.some((f) => f.startsWith(`${table}:`) && f.includes(`order ${col}`)), `${table} ordered by ${col}`)
  }
  assert.equal(await editsNow(fakeDb(rows({ projects: null }), []), { projectId: P, userId: U }), null, 'not the caller\'s project: no fingerprint')
})

test('7.27c: the fingerprint\'s exclusions — the Ghost version, the theme\'s number, its name and the RTL acknowledgement each move `reads` and never `edits`; an edit, the Style Pack included, moves both', async () => {
  const base = {
    projects: { id: P, name: 'N', slug: 'n', dark_enabled: false, posts_per_page: 12, style_pack: { preset: 'paper' }, language: 'en', rtl_ack_at: null },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: null },
    project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], deploys: [], routes_config: null, project_site_bindings: null,
  }
  const of = async (over: Record<string, unknown>) => {
    const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({ ...base, ...over }, []))
    assert.ok(read !== null)
    return { reads: JSON.stringify(read.reads), edits: await editsHash(read.edits) }
  }
  const was = await of({})
  for (const [what, over] of [
    ['the Ghost version (it moves before a compatibility fix)', { sites: { ...base.sites, ghost_version: '7.0.0' } }],
    ['the theme\'s number (it moves with each deploy)', { deploys: [{ version: '4.0.0', activated: false, activated_at: null }] }],
    ['the theme\'s name (frozen per site)', { project_site_bindings: { theme_name: 'inflozo-n-2' } }],
    ['the RTL acknowledgement (not a design)', { projects: { ...base.projects, rtl_ack_at: '2026-11-30T00:00:00Z' } }],
  ] as const) {
    const now = await of(over)
    assert.notEqual(now.reads, was.reads, `${what} is in the staleness reads`)
    assert.equal(now.edits, was.edits, `${what} is not an edit`)
  }
  for (const [what, over] of [
    ['a stored doc', { project_templates: [{ template_key: 'home', doc: doc(at('a17/1', { isMainFeed: true })) }] }],
    ['the customer\'s own Style Pack', { projects: { ...base.projects, style_pack: { preset: 'ink' } } }],
    ['a translation', { translation_overrides: [{ catalog_key: 'nav.menu', value: 'Menu' }] }],
    ['the project\'s name', { projects: { ...base.projects, name: 'N2' } }],
  ] as const) assert.notEqual((await of(over)).edits, was.edits, `${what} is an edit`)
})

// ── Story 7.28 — the credit: one decision over the plan and the switch, read where the compile reads (FR-J15) ──────────────

const CREDIT_ROWS = (over: Record<string, unknown> = {}) => ({
  projects: { id: P, name: 'Credits test', slug: 'credits-test', dark_enabled: false, posts_per_page: 12, style_pack: { preset: 'paper' }, language: 'en', rtl_ack_at: null, credit_enabled: true },
  exports: [], project_templates: [], custom_settings: [], translation_overrides: [], custom_templates: [], routes_config: null, entitlements: null,
  ...over,
})

test('7.28: edits.credit is creditShown over the account\'s own plan and the stored switch — Free always true (a stored false too), Pro and past due their switch, no row Free — and the compile is handed exactly it', async () => {
  const project = CREDIT_ROWS().projects
  for (const [state, enabled, want] of [
    [null, true, true], [null, false, true],
    ['free', true, true], ['free', false, true],
    ['pro_active', true, true], ['pro_active', false, false],
    ['pro_past_due', true, true], ['pro_past_due', false, false],
  ] as const) {
    const filters: string[] = []
    const read = await compileInputOf({ projectId: P, siteId: null, userId: U }, fakeDb(CREDIT_ROWS({ projects: { ...project, credit_enabled: enabled }, entitlements: state === null ? null : { state } }), filters))
    assert.ok(read !== null)
    assert.equal(read.edits.credit, want, `${state ?? 'no row'} × ${enabled}`)
    assert.equal(read.input.credit, want, `${state ?? 'no row'} × ${enabled}: the compile is handed the same decision`)
    // hashed once: the switch is not also in the project's row
    assert.ok(!Object.hasOwn(read.edits.project, 'credit_enabled'), 'credit_enabled is out of edits.project')
    assert.ok(filters.includes(`entitlements: user_id=${U}`), 'the plan is the account\'s own row')
  }
  // the column defaults true: a row read without it (a pre-7.28 shape) is the switch on
  const { credit_enabled: _c, ...older } = project
  assert.equal((await editsRead(fakeDb(CREDIT_ROWS({ projects: older, entitlements: { state: 'pro_active' } }), []), { projectId: P, userId: U }))?.edits.credit, true)
})

test('7.28: a failed plan read THROWS as infra — the run retries it (AD-20) and the compile never degrades to Free; the control, the same rows read, does not', async () => {
  await assert.rejects(compileInputOf({ projectId: P, siteId: null, userId: U }, fakeDb(CREDIT_ROWS({ entitlements: FAILS }), [])), (e: Error & { infra?: boolean }) => e.infra === true && /the plan could not be read/.test(e.message))
  await assert.rejects(editsNow(fakeDb(CREDIT_ROWS({ entitlements: FAILS }), []), { projectId: P, userId: U }), (e: Error & { infra?: boolean }) => e.infra === true)
  assert.equal(typeof await editsNow(fakeDb(CREDIT_ROWS({ entitlements: { state: 'pro_active' } }), []), { projectId: P, userId: U }), 'string')
})

test('7.28: the fingerprint moves with the switch and with the plan — so a stored artefact goes stale and a compatibility redeploy becomes the ordinary one — and stays when neither moves the credit', async () => {
  const of = async (enabled: boolean, state: string | null) =>
    editsNow(fakeDb(CREDIT_ROWS({ projects: { ...CREDIT_ROWS().projects, credit_enabled: enabled }, entitlements: state === null ? null : { state } }), []), { projectId: P, userId: U })
  const pro = await of(true, 'pro_active')
  assert.notEqual(await of(false, 'pro_active'), pro, 'the switch turned off on Pro')
  assert.notEqual(await of(false, 'pro_active'), await of(false, 'free'), 'the plan lapsed with the switch off')
  // the control: what does not move the decision does not move the fingerprint — the plan with the switch on, the switch on Free
  assert.equal(await of(true, 'free'), pro)
  assert.equal(await of(false, 'free'), await of(true, 'free'))
  assert.equal(await of(true, 'pro_past_due'), pro)
})

// ── Story 7.29 — the owner's pictures: which ids the visible sections hold, then the owner's rows, the guard and the downloads ─

const OWNER = U
const STRANGER = '00000000-0000-4000-8000-0000000000dd'
const PIC = '6f1c2b0a-0000-4000-8000-00000000a729'
const THEIRS = '6f1c2b0a-0000-4000-8000-00000000beef'
const OTHER = '6f1c2b0a-0000-4000-8000-00000000c0de'
/** a stand-in design with a picture prop and an authored array of pictures — no library design declares one before Story 9.1a */
const PICTURED = { id: 'a4/77', contentSchema: { hero: { type: 'image', label: 'Hero' }, 'logos[].src': { type: 'image', label: 'Logo' }, title: { type: 'text', label: 'Title' } } } as unknown as SectionRegistryEntry
const pictureDoc = (content: Record<string, unknown>, over: Record<string, unknown> = {}) => ({ schemaVersion: 1, instances: [{ instanceId: `pic-${++n}-x9q`, layerName: 'P', designId: 'a4/77', content, controls: {}, data: {}, darkOverrides: {}, hidden: false, ...over }] }) as never

test('7.29 pictureIdsIn: the image props\' ids of the VISIBLE sections, each with every file that places it (8.4\'s Review) — an array item\'s too; a hidden section, a pool picture, a text that looks like an id, an uppercase id and an unknown design are never read', () => {
  const ids = pictureIdsIn([
    { key: 'site', doc: pictureDoc({ hero: PIC }) },
    { key: 'home', doc: pictureDoc({ hero: PIC, logos: [{ src: OTHER }, { src: 'feature-03' }] }) },
    { key: 'index', doc: pictureDoc({ hero: THEIRS }, { hidden: true }) },
    { key: 'tag-paged', doc: pictureDoc({ title: THEIRS, hero: PIC.toUpperCase() }) },
    { key: 'home', doc: pictureDoc({ hero: THEIRS }, { designId: 'a4/99' }) },
  ], (id) => (id === 'a4/77' ? PICTURED : undefined))
  assert.deepEqual([...ids], [[PIC, ['default.hbs', 'home.hbs']], [OTHER, ['home.hbs']]])
})

/** the `assets` table as Postgres answers the service role scoped by `user_id`: only that owner's rows, of the ids asked */
type AssetRow = { id: string; user_id: string; display_name: string; mime: string; w: number | null; hash: string; renditions: Record<string, unknown>; renditions_version: number; bytes: number; stored_bytes: number }
function assetsDb(rows: AssetRow[], objects: Record<string, Uint8Array | null>, log: string[]): SupabaseClient {
  return {
    from: (table: string) => {
      assert.equal(table, 'assets')
      const seen: Record<string, unknown> = {}
      const q = {
        select: () => q,
        eq: (col: string, v: unknown) => ((seen[col] = v), q),
        in: (col: string, v: unknown[]) => ((seen[col] = v), q),
        order: () => q,
        then: (resolve: (v: unknown) => void) => {
          log.push(`assets: user_id=${String(seen['user_id'])} ids=${(seen['id'] as string[]).join(',')}`)
          resolve({ data: rows.filter((r) => r.user_id === seen['user_id'] && (seen['id'] as string[]).includes(r.id)).map(({ user_id: _u, ...r }) => r), error: null })
        },
      }
      return q
    },
    storage: {
      from: (bucket: string) => ({
        download: async (name: string) => {
          log.push(`download: ${bucket}/${name}`)
          const b = objects[name]
          return b == null ? { data: null, error: { name: 'StorageUnknownError' } } : { data: new Blob([b as BlobPart]), error: null }
        },
      }),
    },
  } as unknown as SupabaseClient
}
const row = (over: Partial<AssetRow> = {}): AssetRow => ({
  id: PIC, user_id: OWNER, display_name: 'Harbour', mime: 'image/webp', w: 2400, hash: '0123456789abcdef0123', bytes: 500_000, stored_bytes: 900_000, renditions_version: 1,
  renditions: { 400: `${OWNER}/h-400.webp`, 800: `${OWNER}/h-800.webp`, 1600: `${OWNER}/h-1600.webp`, original: `${OWNER}/h.webp`, 2400: `${OWNER}/extra.webp` },
  ...over,
})
const bytesOf = (name: string) => new TextEncoder().encode(`bytes of ${name}`)
const ALL_OBJECTS: Record<string, Uint8Array | null> = Object.fromEntries(['h-400.webp', 'h-800.webp', 'h-1600.webp', 'h.webp', 'h2.webp', 'extra.webp', 't.webp'].map((f) => [`${OWNER}/${f}`, bytesOf(`${OWNER}/${f}`)]))

test('7.29 readPictures: the owner\'s rows only — a stranger\'s id is never read nor downloaded; the fixed set\'s objects come down byte for byte, an extra key ignored, and only when `download` is asked (the Review); no id, no query', async () => {
  const log: string[] = []
  const theirs = row({ id: THEIRS, user_id: STRANGER, renditions: { original: `${STRANGER}/t.webp` } })
  const read = await readPictures(assetsDb([row(), theirs], ALL_OBJECTS, log), { userId: OWNER, ids: new Map([[PIC, ['home.hbs']], [THEIRS, ['home.hbs']]]) })
  assert.deepEqual(log.filter((l) => l.startsWith('assets:')), [`assets: user_id=${OWNER} ids=${PIC},${THEIRS}`], 'one read, scoped to the owner')
  assert.deepEqual(Object.keys(read.pictures), [PIC], 'the stranger\'s id is no row, so it is unset')
  // Story 8.4 — and it is missing, with its file: the run blocks on it rather than ship the spot empty
  assert.deepEqual(read.missing, [{ id: THEIRS, file: 'home.hbs' }])
  assert.deepEqual(read.pictures[PIC], { name: 'Harbour', mime: 'image/webp', w: 2400, hash: '0123456789abcdef0123', renditions: { 400: `${OWNER}/h-400.webp`, 800: `${OWNER}/h-800.webp`, 1600: `${OWNER}/h-1600.webp`, original: `${OWNER}/h.webp` } })
  assert.equal(read.tooBig, null)
  assert.ok(!log.some((l) => l.startsWith('download:')), 'the read alone downloads nothing — a read that compiles nothing moves no picture')
  const bytes = await read.download()
  assert.deepEqual(log.filter((l) => l.startsWith('download:')).sort(), ['h-1600.webp', 'h-400.webp', 'h-800.webp', 'h.webp'].map((f) => `download: assets/${OWNER}/${f}`).sort())
  assert.equal(bytes.size, 4)
  for (const [name, b] of bytes) assert.deepEqual(b, bytesOf(name), name)
  const none: string[] = []
  const empty = await readPictures(assetsDb([], {}, none), { userId: OWNER, ids: new Map() })
  assert.deepEqual({ ...empty, download: undefined }, { pictures: {}, reads: [], tooBig: null, missing: [], download: undefined })
  assert.equal((await empty.download()).size, 0)
  assert.deepEqual(none, [], 'no id, no query')
})

test('7.29 the guard (R-311): the originals over the zip\'s budget → tooBig, naming the image and the file that places it, and NOTHING downloaded; the control one byte under downloads', async () => {
  const log: string[] = []
  const big = row({ display_name: 'Huge logo', bytes: THEME_BUDGET.zip + 1, stored_bytes: THEME_BUDGET.zip * 2 })
  const read = await readPictures(assetsDb([big], ALL_OBJECTS, log), { userId: OWNER, ids: new Map([[PIC, ['default.hbs']]]) })
  assert.deepEqual(read.tooBig, { over: 'zip', size: THEME_BUDGET.zip + 1, limit: THEME_BUDGET.zip, top: [{ kind: 'image', bytes: THEME_BUDGET.zip + 1, name: 'Huge logo', file: 'default.hbs' }] })
  assert.equal((await read.download()).size, 0, 'over the budget, even an asked download moves nothing')
  assert.ok(!log.some((l) => l.startsWith('download:')), 'nothing downloaded')
  assert.deepEqual(Object.keys(read.pictures), [PIC], 'the rows are still read, for reads')
  const at = await readPictures(assetsDb([row({ bytes: THEME_BUDGET.zip })], ALL_OBJECTS, log), { userId: OWNER, ids: new Map([[PIC, ['default.hbs']]]) })
  assert.equal(at.tooBig, null)
  await at.download()
  assert.ok(log.some((l) => l.startsWith('download:')))
})

test('7.29 a contract break is ours (thrown plain, never retried); a missing object is infrastructure (retried by the run\'s `twice`), logged with the asset id', async () => {
  const read = (r: AssetRow, objects = ALL_OBJECTS) => readPictures(assetsDb([r], objects, []), { userId: OWNER, ids: new Map([[PIC, ['home.hbs']]]) })
  for (const [what, r] of [
    ['an uppercase hash', row({ hash: '0123456789ABCDEF' })],
    ['a short hash', row({ hash: '0123456789abcde' })],
    ['a mime off the allowlist', row({ mime: 'image/avif' })],
    ['an object in another folder', row({ renditions: { original: `${STRANGER}/h.webp` } })],
    ['an object climbing out', row({ renditions: { original: `${OWNER}/../${STRANGER}/h.webp` } })],
    ['no original', row({ renditions: { 400: `${OWNER}/h-400.webp` } })],
  ] as const) {
    await assert.rejects(read(r), (e: Error & { infra?: boolean }) => /breaks Story 8\.1's contract/.test(e.message) && e.infra !== true, what)
  }
  const errors: unknown[][] = []
  const was = console.error
  console.error = (...a: unknown[]) => void errors.push(a)
  try {
    const missing = await read(row(), { ...ALL_OBJECTS, [`${OWNER}/h-800.webp`]: null })
    await assert.rejects(missing.download(), (e: Error & { infra?: boolean }) => e.infra === true)
  } finally {
    console.error = was
  }
  assert.deepEqual(errors.map((a) => (a[1] as { asset?: string }).asset), [PIC], 'logged with the asset id')
  // the control: the same row, sound and present, reads
  assert.equal((await read(row())).tooBig, null)
})

test('7.29 a picture replaced under its id makes the artefact stale: the rows read move inputsHash — its hash, or its renditions — and an unchanged read does not', async () => {
  const reads = async (r: AssetRow) => (await readPictures(assetsDb([r], ALL_OBJECTS, []), { userId: OWNER, ids: new Map([[PIC, ['home.hbs']]]) })).reads
  const base = { project: { id: P } }
  const hash = async (r: AssetRow) => inputsHash({ ...base, pictures: await reads(r) }, 'r1')
  const first = await hash(row())
  assert.equal(await hash(row()), first, 'the control: unchanged, the same hash')
  assert.notEqual(await hash(row({ hash: 'fedcba98765432100123' })), first)
  assert.notEqual(await hash(row({ renditions: { ...row().renditions, original: `${OWNER}/h2.webp` } })), first)
  assert.notEqual(await hash(row({ renditions_version: 2 })), first)
})

test('8.5 a replace, as `replace_asset` leaves the row — the same id and name, a new hash and new files in a fresh folder, its version back to 1 — moves `reads`, and so the inputs hash: Pre-flight\'s checked theme is stale and Ship it compiles again', async () => {
  const read = async (r: AssetRow) => readPictures(assetsDb([r], { ...ALL_OBJECTS, [`${OWNER}/n5/original.webp`]: bytesOf('lighthouse'), [`${OWNER}/n5/400.webp`]: bytesOf('lighthouse 400') }, []), { userId: OWNER, ids: new Map([[PIC, ['home.hbs']]]) })
  const base = { project: { id: P } }
  const before = row({ renditions_version: 2 })
  const after = row({ hash: '5e1a5e1a5e1a5e1a5e1a', w: 800, bytes: 240_000, stored_bytes: 260_000, renditions_version: 1, renditions: { 400: `${OWNER}/n5/400.webp`, original: `${OWNER}/n5/original.webp` } })
  const [was, now] = [await read(before), await read(after)]
  assert.notDeepEqual(now.reads, was.reads)
  assert.notEqual(await inputsHash({ ...base, pictures: now.reads }, 'r1'), await inputsHash({ ...base, pictures: was.reads }, 'r1'))
  // the compile names its bundled file by the new hash, and downloads the new folder's objects
  assert.equal(now.pictures[PIC]?.hash, '5e1a5e1a5e1a5e1a5e1a')
  assert.deepEqual([...(await now.download()).keys()].sort(), [`${OWNER}/n5/400.webp`, `${OWNER}/n5/original.webp`])
  // the control: the same row read twice is the same hash
  assert.equal(await inputsHash({ ...base, pictures: (await read(after)).reads }, 'r1'), await inputsHash({ ...base, pictures: now.reads }, 'r1'))
})

test('7.29 the guard weighs only what every placed picture sends (R-311, owner, 2026-12-01): four sizes stored over the budget with their originals under it pass on; two rows of one hash weigh their one file once; two pictures\' originals over it stop', async () => {
  const ids = (...pairs: string[]) => new Map(pairs.map((id) => [id, ['home.hbs']]))
  // Question 3's example in small: the four sizes together are over the budget, the originals are not — the exact weigh decides
  const half = Math.floor(THEME_BUDGET.zip / 2)
  const fits = await readPictures(assetsDb([row({ bytes: half, stored_bytes: THEME_BUDGET.zip })], ALL_OBJECTS, []), { userId: OWNER, ids: ids(PIC) })
  assert.equal(fits.tooBig, null, 'stored_bytes is never the measure')
  // one hash on two rows (a re-upload at a new renditions_version): one file ships, so its original is weighed once
  const twin = row({ id: OTHER, bytes: half + 1, renditions_version: 2, renditions: { original: `${OWNER}/h2.webp` } })
  const once = await readPictures(assetsDb([row({ bytes: half + 1 }), twin], ALL_OBJECTS, []), { userId: OWNER, ids: ids(PIC, OTHER) })
  assert.equal(once.tooBig, null, 'one name, weighed once')
  // the control: the same two originals under two hashes are two files, over the budget together
  const two = await readPictures(assetsDb([row({ bytes: half + 1 }), { ...twin, hash: 'fedcba98765432100123' }], ALL_OBJECTS, []), { userId: OWNER, ids: ids(PIC, OTHER) })
  assert.equal(two.tooBig?.over, 'zip')
  assert.equal(two.tooBig?.size, 2 * (half + 1))
  assert.deepEqual(two.tooBig?.top.map((p) => p.bytes), [half + 1, half + 1])
})

test('8.4 with the fixture library: a visible section\'s deleted image is missing, with the file that places it; a hidden section\'s is never read; an image that still exists is not missing', async () => {
  const library = new Map(samples().map((e) => [e.id, e]))
  // the control: the fixture designs really declare an image prop
  assert.ok([...library.values()].every((e) => e.contentSchema['picture']?.type === 'image'))
  const GONE = '6f1c2b0a-0000-4000-8000-00000000d001'
  const HIDDEN = '6f1c2b0a-0000-4000-8000-00000000d002'
  const LATER = '6f1c2b0a-0000-4000-8000-00000000d003'
  const at = (designId: string, picture: string, hidden = false) => ({ instanceId: `f-${++n}-x9q`, layerName: 'F', designId, content: { picture }, controls: {}, data: {}, darkOverrides: {}, hidden })
  const docs = [
    { key: 'home', doc: { schemaVersion: 1, instances: [at('controls/1', GONE), at('controls/2', PIC), at('controls/3', HIDDEN, true)] } as never },
    { key: 'post', doc: { schemaVersion: 1, instances: [at('controls/2', LATER), at('controls/1', GONE)] } as never },
  ]
  const ids = pictureIdsIn(docs, (id) => library.get(id))
  assert.deepEqual([...ids], [[GONE, ['home.hbs', 'post.hbs']], [PIC, ['home.hbs']], [LATER, ['post.hbs']]], 'a hidden section is never read')
  const log: string[] = []
  const read = await readPictures(assetsDb([row()], ALL_OBJECTS, log), { userId: OWNER, ids })
  assert.deepEqual(read.missing, [{ id: GONE, file: 'home.hbs' }, { id: GONE, file: 'post.hbs' }, { id: LATER, file: 'post.hbs' }])
  assert.deepEqual(Object.keys(read.pictures), [PIC], 'the image that still exists is read as ever')
  assert.ok(!log.some((l) => l.startsWith('download:')), 'nothing downloaded by the read')
  // the finding: one image or several, counted once each; the pages by their labels, Fix in editor on the first file
  const finding = imageGoneFinding(read.missing)
  assert.deepEqual(finding, { code: 'image-deleted', message: DEPLOY_WORDS.imageGone(2), detail: 'Choose another image, or remove it, on Home and Post. Then run the checks again.', level: 'error', fatal: false, refs: ['home.hbs'] })
  // 8.4's Review: ONE deleted image on two pages names both, so fixing Home is not followed by a second block on Post
  const one = await readPictures(assetsDb([row(), row({ id: LATER })], ALL_OBJECTS, []), { userId: OWNER, ids })
  assert.deepEqual(imageGoneFinding(one.missing), { code: 'image-deleted', message: 'An image your site uses was deleted from your library.', detail: 'Choose another image, or remove it, on Home and Post. Then run the checks again.', level: 'error', fatal: false, refs: ['home.hbs'] })
  assert.equal(DEPLOY_WORDS.imageGone(2), '2 images your site uses were deleted from your library.')
  // resolved: the customer removed it (Remove image leaves no value) or chose another that exists — the next run reads nothing missing
  const fixed = [
    { key: 'home', doc: { schemaVersion: 1, instances: [{ ...at('controls/1', GONE), content: {} }, at('controls/2', PIC)] } as never },
    { key: 'post', doc: { schemaVersion: 1, instances: [at('controls/1', PIC)] } as never },
  ]
  assert.deepEqual((await readPictures(assetsDb([row()], ALL_OBJECTS, []), { userId: OWNER, ids: pictureIdsIn(fixed, (id) => library.get(id)) })).missing, [])
  // the control: none missing when every id has its row
  assert.deepEqual((await readPictures(assetsDb([row()], ALL_OBJECTS, []), { userId: OWNER, ids: new Map([[PIC, ['home.hbs']]]) })).missing, [])
})

/* STORY 9.1a (DW-422) — THE DEPLOY'S READING OF A PROJECT'S PICTURES, AS ONE RUN, over the first library design that holds a picture
   of the customer's own: A1 #1 Rail's `logo`. The project tables and the owner's `assets` rows and bucket are faked together, and
   `compileInputOf` runs whole: its docs reach `pictureIdsIn` (the logo is found), the row joins `reads.pictures` and moves
   `inputsHash` (a replaced picture forces a fresh theme), the guard's `tooBig` is the verdict over the budget (and nothing comes
   down past it), and after `loadPictures` the compile ships the picture under `assets/images/`. Each assertion fails with the wire
   it reads taken out of `compileInputOf`. */
test('9.1a (DW-422): compileInputOf over Rail with the owner\'s logo — the row read, the hash moved by a replacement, the guard\'s verdict, the files shipped', async () => {
  const project = (logoRow: AssetRow, log: string[]) => {
    const tables = fakeDb({
      projects: { id: P, name: 'Harbour Notes', slug: 'harbour-notes', dark_enabled: true, posts_per_page: 9, style_pack: { preset: 'paper' }, language: 'en', rtl_ack_at: null },
      sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: '6.58.0', capability: 'full', site_settings: { members: true } },
      project_templates: [{ template_key: 'site', doc: doc(at('a1/1', { content: { ...defaultContent(pilot('a1/1').contentSchema), logo: PIC } })) }],
      custom_settings: [], translation_overrides: [], project_treatments: null, routes_config: null, custom_templates: [], deploys: [], project_site_bindings: null,
    }, [])
    const assets = assetsDb([logoRow], ALL_OBJECTS, log)
    return { from: (t: string) => (t === 'assets' ? assets.from(t) : tables.from(t)), storage: assets.storage } as unknown as SupabaseClient
  }
  const log: string[] = []
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, project(row(), log))
  assert.ok(read !== null)
  // the docs reached pictureIdsIn, and the row joined the reads the staleness hash is made from
  assert.deepEqual((read.reads as { pictures?: { id: string }[] }).pictures?.map((p) => p.id), [PIC], 'reads.pictures carries the logo\'s row')
  const replaced = await compileInputOf({ projectId: P, siteId: S, userId: U }, project(row({ hash: 'fedcba98765432100123', renditions_version: 2 }), []))
  assert.ok(replaced !== null)
  assert.notEqual(inputsHash(read.reads, 'v'), inputsHash(replaced.reads, 'v'), 'a picture replaced under its id moves inputsHash')
  // the guard: within the budget no verdict; past it, the verdict names the picture and nothing is downloaded
  assert.equal(read.tooBig, null)
  const bigLog: string[] = []
  const big = await compileInputOf({ projectId: P, siteId: S, userId: U }, project(row({ display_name: 'Huge logo', bytes: THEME_BUDGET.zip + 1 }), bigLog))
  assert.ok(big !== null && big.tooBig !== null, 'over the budget, tooBig is the guard\'s verdict')
  await big.loadPictures()
  assert.ok(!bigLog.some((l) => l.startsWith('download:')), 'and nothing came down past it')
  // nothing comes down until a compile follows; then the theme carries the picture's files under assets/images/
  assert.ok(!log.some((l) => l.startsWith('download:')), 'no download before loadPictures')
  await read.loadPictures()
  const theme = compileTheme(new JSDOM('<body></body>').window.document, read.input)
  const shipped = Object.keys(theme.files).filter((f) => f.startsWith('assets/images/'))
  assert.ok(shipped.includes('assets/images/0123456789abcdef.webp'), `the original ships: ${shipped.join(', ')}`)
  assert.match(theme.files['partials/sections/site/header.hbs'] as string ?? Object.entries(theme.files).find(([f]) => f.startsWith('partials/sections/'))?.[1] as string, /\{\{asset "images\/0123456789abcdef/, 'the header reads it through {{asset}}')
})

/** Story 9.1a's review — Rail's site doc on a project and site of these facts, compiled the way a ship compiles it */
async function railTheme(version: string, over: { data?: Record<string, unknown>; controls?: Record<string, unknown>; dark?: boolean } = {}) {
  const read = await compileInputOf({ projectId: P, siteId: S, userId: U }, fakeDb({
    projects: { id: P, name: 'Harbour Notes', slug: 'harbour-notes', dark_enabled: over.dark ?? true, posts_per_page: 9, style_pack: { preset: 'paper' }, language: 'en', rtl_ack_at: null },
    sites: { id: S, url: 'https://ghost6.inflozo.com', ghost_version: version, capability: 'full', site_settings: { members: true } },
    project_templates: [{ template_key: 'site', doc: doc(at('a1/1', { data: over.data ?? {}, controls: over.controls ?? {} })) }],
    custom_settings: [], translation_overrides: [], project_treatments: null, routes_config: null, custom_templates: [], deploys: [], project_site_bindings: null,
  }, []))
  assert.ok(read !== null)
  return compileTheme(new JSDOM('<body></body>').window.document, read.input)
}

test('9.1a (the review): the menu partial nests Ghost\'s + and - with `split` only where Ghost has it — 6.5 on (`menuMajor`); 6.0–6.4 and Ghost 5 ship the flat list', async () => {
  const ghost = { data: { navigation: { children: 'ghost' } } }
  for (const [version, nests] of [['6.58.0', true], ['6.5.0', true], ['6.4.0', false], ['6.0.0', false], ['5.130.6', false]] as const) {
    const partial = (await railTheme(version, ghost)).files['partials/navigation.hbs']
    assert.equal(typeof partial, 'string', `${version}: the control — Rail ships Inflozo's own menu partial`)
    assert.equal(/\bsplit\b/.test(partial as string), nests, `${version}: ${nests ? 'nests with split' : 'no split — Ghost has none here'}`)
  }
})

test('9.1a (the review): a Light-only project ships the visitor\'s Dark mode switch off even with it stored on; Light + Dark ships it on (the control)', async () => {
  const toggle = async (dark: boolean) => {
    const theme = await railTheme('6.58.0', { controls: { 'dark-toggle': 'on' }, dark })
    const header = Object.entries(theme.files).find(([f, body]) => f.startsWith('partials/sections/') && typeof body === 'string' && body.includes('a1-1'))?.[1] as string
    assert.ok(header !== undefined, 'the control: the header ships')
    return /data-dark-toggle="(\w+)"/.exec(header)?.[1]
  }
  assert.equal(await toggle(true), 'on', 'the control: Light + Dark, the stored switch')
  assert.equal(await toggle(false), 'off', 'Light only: the switch resolves to its default, as the canvas stamps it')
})
