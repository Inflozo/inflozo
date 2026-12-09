import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { NextRequest } from 'next/server.js'
import { IDS_AT_ONCE } from './lib/assets.ts'

/* STORY 8.4 — THE USAGE INDEX AND THE DELETE, over a fake Supabase that holds EVERY account's rows and files and hides none of them from
   the service role, while a session sees its own alone (RLS) — so a call that forgot whose it is would reach another's. The real code
   runs: `server/asset-usage.ts`, `server/asset-io.ts`'s writes, and both routes, through `asset-list.test.ts`' module hook. What no fake
   can show — the embed under RLS on PostgREST, Storage's own answers — is the walk's (`run-verify-assets.mjs`, R-82). */

const A = '00000000-0000-4000-8000-0000000000aa'
const B = '00000000-0000-4000-8000-0000000000bb'
const PIC = '6f1c2b0a-0000-4000-8000-00000000a729'
const STREET = '6f1c2b0a-0000-4000-8000-00000000a730'
const THEIRS = '6f1c2b0a-0000-4000-8000-00000000beef'
const P1 = '7a000000-0000-4000-8000-000000000001'
const P2 = '7a000000-0000-4000-8000-000000000002'
const PB = '7a000000-0000-4000-8000-0000000000b1'

type Row = Record<string, unknown>
type Table = 'assets' | 'asset_usages' | 'projects' | 'project_templates' | 'entitlements'
let db: Record<Table, Row[]>
let files: Map<string, number>
/** every write, in order, as `table:verb` or `storage:remove` */
let log: string[]
/** a step that fails, by its `table:verb` */
let failing = new Set<string>()
let user: { id: string } | null = null

const instance = (layerName: string, content: unknown, hidden = false) => ({ instanceId: `i-${layerName.replace(/\W/g, '')}`, layerName, designId: 'controls/1', content, controls: {}, data: {}, darkOverrides: {}, hidden })
const doc = (...instances: ReturnType<typeof instance>[]) => ({ schemaVersion: 1, instances })
function reset() {
  db = {
    assets: [
      { id: PIC, user_id: A, path: `${A}/${PIC}/original.webp`, renditions: { original: `${A}/${PIC}/original.webp`, 800: `${A}/${PIC}/800.webp`, 400: `${A}/${PIC}/400.webp` }, stored_bytes: 900 },
      { id: STREET, user_id: A, path: `${A}/${STREET}/original.webp`, renditions: { original: `${A}/${STREET}/original.webp` }, stored_bytes: 100 },
      { id: THEIRS, user_id: B, path: `${B}/${THEIRS}/original.webp`, renditions: { original: `${B}/${THEIRS}/original.webp` }, stored_bytes: 50 },
    ],
    asset_usages: [],
    projects: [
      { id: P1, user_id: A, name: 'Orbit Weekly', style_pack: { preset: 'paper' } },
      { id: P2, user_id: A, name: 'Field Notes', style_pack: { preset: 'editorial' } },
      { id: PB, user_id: B, name: 'Theirs', style_pack: null },
    ],
    project_templates: [],
    entitlements: [{ user_id: A, state: 'free' }],
  }
  files = new Map([...db.assets.flatMap((a) => Object.values(a.renditions as object) as string[])].map((f) => [f, 1]))
  log = []
  failing = new Set()
}
reset()
const code = { code: 'XX000' }

/** One PostgREST query over `table`, as `who` sees it (null is the service role) */
function query(table: Table, who: string | null) {
  let rows = db[table].filter((r) => who === null || r.user_id === who)
  let verb: 'select' | 'delete' | 'upsert' = 'select'
  let columns = '*'
  let payload: Row[] = []
  const q = {
    select: (c = '*') => ((columns = c), q),
    eq: (c: string, v: unknown) => ((rows = rows.filter((r) => r[c] === v)), q),
    in: (c: string, vs: unknown[]) => ((rows = rows.filter((r) => vs.includes(r[c]))), q),
    order: () => q,
    delete: () => ((verb = 'delete'), q),
    upsert: (p: Row[]) => ((verb = 'upsert'), (payload = p), q),
    maybeSingle: async () => {
      const { data, error } = run()
      return { data: error ? null : ((data as Row[])[0] ?? null), error }
    },
    then: (resolve: (v: unknown) => unknown) => Promise.resolve(run()).then(resolve),
  }
  const shape = (r: Row): Row => {
    if (columns === '*') return { ...r }
    const out: Row = {}
    for (const c of columns.split(',').map((x) => x.trim())) {
      const embed = /^(\w+)\((\w+)\)$/.exec(c)
      if (embed) out[embed[1] as string] = db[embed[1] as Table].filter((e) => e.project_id === r.id && (who === null || e.user_id === who)).map((e) => ({ [embed[2] as string]: e[embed[2] as string] }))
      else out[c] = r[c]
    }
    return out
  }
  const run = () => {
    if (failing.has(`${table}:${verb}`)) return { data: null, error: code }
    if (verb === 'select') return { data: rows.map(shape), error: null }
    log.push(`${table}:${verb}`)
    if (verb === 'delete') {
      db[table] = db[table].filter((r) => !rows.includes(r))
      return { data: null, error: null }
    }
    for (const p of payload) if (!db[table].some((r) => r.asset_id === p.asset_id && r.project_id === p.project_id)) db[table].push({ ...p })
    return { data: null, error: null }
  }
  return q
}

const client = (who: string | null) => ({
  from: (table: Table) => query(table, who),
  rpc: async (name: string) => {
    assert.equal(name, 'assets_used')
    return failing.has('rpc:assets_used') ? { data: null, error: code } : { data: db.assets.filter((r) => r.user_id === who).reduce((n, r) => n + (r.stored_bytes as number), 0), error: null }
  },
  storage: {
    from: (bucket: string) => {
      assert.equal(who, null, 'the bucket is the service role’s alone')
      assert.equal(bucket, 'assets')
      return {
        remove: async (paths: string[]) => {
          log.push(`storage:remove ${[...paths].sort().join(' ')}`)
          if (failing.has('storage:remove')) return { data: null, error: { name: 'StorageUnknownError', message: 'boom' } }
          // names Storage does not hold, answered as the hosted project answered them at 8.4's Dev: no error, nothing removed
          if (failing.has('storage:missing')) return { data: [], error: null }
          // any error is a failure, a "not found" one too (8.4's Review): "Bucket not found" is no delete
          if (failing.has('storage:nobucket')) return { data: null, error: { name: 'StorageApiError', message: 'Bucket not found', statusCode: '404' } }
          for (const p of paths) files.delete(p)
          return { data: paths.map((name) => ({ name })), error: null }
        },
      }
    },
  },
})

export const currentUser = async () => user
export const supabaseServer = async () => client(user?.id ?? null)
export const supabaseAdmin = () => client(null)

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') return nextResolve('next/server.js', context)
    if (specifier === '@/lib/supabase/server') return { url: import.meta.url, shortCircuit: true }
    if (specifier.startsWith('@/')) return { url: new URL(`./${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})

// imported once this module has finished, which the hook hands back to them as the Supabase they reach (`asset-list.test.ts`' way)
const usageOf = () => import('./server/asset-usage.ts')
const rewriteUsages = async (...a: Parameters<Awaited<ReturnType<typeof usageOf>>['rewriteUsages']>) => (await usageOf()).rewriteUsages(...a)
const answerUsage = async (...a: Parameters<Awaited<ReturnType<typeof usageOf>>['answerUsage']>) => (await usageOf()).answerUsage(...a)
const answerDelete = async (...a: Parameters<Awaited<ReturnType<typeof usageOf>>['answerDelete']>) => (await usageOf()).answerDelete(...a)
const removeFiles = async (paths: readonly string[]) => (await import('./server/asset-io.ts')).removeFiles(paths)
const quietly = async <T>(work: () => Promise<T>): Promise<T> => {
  const was = console.error
  console.error = () => {}
  try {
    return await work()
  } finally {
    console.error = was
  }
}
const save = (projectId: string, owner: string, docs: Record<string, unknown>) => {
  db.project_templates = [...db.project_templates.filter((r) => r.project_id !== projectId), ...Object.entries(docs).map(([template_key, d]) => ({ project_id: projectId, user_id: owner, template_key, doc: d }))]
}
const index = () => db.asset_usages.map((r) => `${r.asset_id === PIC ? 'harbour' : r.asset_id === STREET ? 'street' : 'theirs'}@${r.project_id === P1 ? 'orbit' : r.project_id === P2 ? 'field' : 'theirs'}:${r.user_id === A ? 'A' : 'B'}`).sort()
const session = (who: string) => client(who) as never

test('the index follows saves: a save that names an image writes its row, and one that drops it removes it; hidden sections count', async () => {
  reset()
  save(P1, A, { home: doc(instance('Hero', { picture: PIC })), site: doc(instance('Header — Rail', { logo: STREET }, true)) })
  assert.equal(await rewriteUsages(session(A), P1), true)
  assert.deepEqual(index(), ['harbour@orbit:A', 'street@orbit:A'])
  assert.deepEqual(log, ['asset_usages:upsert'], 'upserted, and nothing to remove')
  save(P1, A, { home: doc(instance('Hero', {})), site: doc(instance('Header — Rail', { logo: STREET }, true)) })
  log = []
  assert.equal(await rewriteUsages(session(A), P1), true)
  assert.deepEqual(index(), ['street@orbit:A'])
  assert.deepEqual(log, ['asset_usages:upsert', 'asset_usages:delete'], 'the rows kept are written BEFORE the others go')
  // a project whose docs name nothing: its rows go, and nothing is written
  save(P1, A, {})
  log = []
  await rewriteUsages(session(A), P1)
  assert.deepEqual(index(), [])
  assert.deepEqual(log, ['asset_usages:delete'])
})

test('a doc naming another account’s image writes no row — the control, its own image, does; another account’s project is never touched', async () => {
  reset()
  save(P2, A, { home: doc(instance('Hero', { picture: THEIRS }), instance('Grid', { picture: PIC })) })
  await rewriteUsages(session(A), P2)
  assert.deepEqual(index(), ['harbour@field:A'])
  // B's project, rewritten on A's session: it is no row to A, so its index stays as it is
  db.asset_usages.push({ asset_id: THEIRS, project_id: PB, user_id: B })
  save(PB, B, {})
  log = []
  assert.equal(await rewriteUsages(session(A), PB), false)
  assert.deepEqual(log, [])
  assert.deepEqual(index(), ['harbour@field:A', 'theirs@theirs:B'])
})

test('a rewrite that fails is logged and never throws; the index is left as it was, or fuller — never emptier', async () => {
  reset()
  save(P1, A, { home: doc(instance('Hero', { picture: PIC })) })
  await rewriteUsages(session(A), P1)
  save(P1, A, { home: doc(instance('Hero', { picture: STREET })) })
  for (const step of ['assets:select', 'asset_usages:upsert', 'projects:select']) {
    failing = new Set([step])
    assert.equal(await quietly(() => rewriteUsages(session(A), P1)), false, step)
    assert.ok(index().includes('harbour@orbit:A'), `${step}: the old row stays`)
  }
  failing = new Set(['asset_usages:delete'])
  assert.equal(await quietly(() => rewriteUsages(session(A), P1)), false)
  assert.deepEqual(index(), ['harbour@orbit:A', 'street@orbit:A'], 'the new row is there before the old one could go')
  // a stored doc nothing could have written: the index is left exactly as it was
  failing = new Set()
  save(P1, A, { home: { schemaVersion: 1, instances: [{ junk: true }] } })
  log = []
  assert.equal(await quietly(() => rewriteUsages(session(A), P1)), false)
  assert.deepEqual(log, [])
  // the next good save corrects it
  save(P1, A, { home: doc(instance('Hero', { picture: STREET })) })
  assert.equal(await rewriteUsages(session(A), P1), true)
  assert.deepEqual(index(), ['street@orbit:A'])
})

test('the window’s check: the index’s projects, and those this browser names, owned only — each with its sections and its square’s colours', async () => {
  reset()
  save(P1, A, { home: doc(instance('Hero', { picture: PIC }), instance('Post Header', { x: [PIC] })) })
  save(P2, A, { home: doc(instance('Newsletter', {})) })
  await rewriteUsages(session(A), P1)
  const told = await answerUsage(session(A), PIC, [P2, PB])
  assert.equal(told.status, 200)
  const projects = (told.body as { projects: { id: string; name: string; sections: string[]; pack: { accent: string; surface: string } }[] }).projects
  assert.deepEqual(projects.map((p) => [p.name, p.sections]), [['Field Notes', []], ['Orbit Weekly', ['Hero', 'Post Header']]], 'by name; another account’s project is no row')
  for (const p of projects) assert.match(`${p.pack.accent} ${p.pack.surface}`, /^\S+ \S+$/)
  assert.deepEqual((await answerUsage(session(A), STREET, [])).body, { projects: [] })
  failing = new Set(['asset_usages:select'])
  assert.equal((await quietly(() => answerUsage(session(A), PIC, []))).status, 502)
  failing = new Set(['projects:select'])
  assert.equal((await quietly(() => answerUsage(session(A), PIC, []))).status, 502)
})

const world = (who: string, remove = removeFiles) => ({ db: session(who), userId: who, plan: async () => 'free' as const, remove })

test('the delete: every file its row names, then the row and its index rows, then the space as it stands', async () => {
  reset()
  save(P1, A, { home: doc(instance('Hero', { picture: PIC }), instance('Post Header', { picture: STREET })) })
  await rewriteUsages(session(A), P1)
  log = []
  const done = await answerDelete(world(A), PIC)
  assert.deepEqual(done, { status: 200, body: { room: { plan: 'free', used: 100 } } })
  assert.deepEqual(log, [`storage:remove ${[`${A}/${PIC}/400.webp`, `${A}/${PIC}/800.webp`, `${A}/${PIC}/original.webp`].join(' ')}`, 'assets:delete'], 'the files before the row (AD-32)')
  assert.ok(!db.assets.some((r) => r.id === PIC))
  assert.ok(![...files.keys()].some((f) => f.includes(PIC)))
  // the cascade to its index rows is Postgres' (the walk reads them gone on the hosted project); the log above is every write, so here
  // nothing else of the index was touched — and another image's row is still there
  assert.ok(db.asset_usages.some((r) => r.asset_id === STREET && r.project_id === P1), 'another image\'s row in the same project is untouched')
})

test('the folder guard: a file its row names outside the caller’s own folder is never removed', async () => {
  reset()
  const row = db.assets.find((r) => r.id === PIC) as Row
  row.renditions = { original: `${A}/${PIC}/original.webp`, 800: `${B}/${THEIRS}/original.webp`, 400: `${A}/../${B}/x.webp` }
  log = []
  await answerDelete(world(A), PIC)
  assert.deepEqual(log, [`storage:remove ${A}/${PIC}/original.webp`, 'assets:delete'])
  assert.ok(files.has(`${B}/${THEIRS}/original.webp`), 'another account’s file is untouched')
})

test('already gone, or another account’s id: 200 with the space, and nothing touched — the control, the same call on its own session, deletes', async () => {
  reset()
  log = []
  assert.deepEqual(await answerDelete(world(A), THEIRS), { status: 200, body: { room: { plan: 'free', used: 1000 } } })
  assert.deepEqual(await answerDelete(world(A), '6f1c2b0a-0000-4000-8000-000000000000'), { status: 200, body: { room: { plan: 'free', used: 1000 } } })
  assert.deepEqual(log, [], 'no file, no row')
  assert.ok(db.assets.some((r) => r.id === THEIRS) && files.has(`${B}/${THEIRS}/original.webp`))
  assert.equal((await answerDelete(world(B), THEIRS)).status, 200)
  assert.ok(!db.assets.some((r) => r.id === THEIRS) && !files.has(`${B}/${THEIRS}/original.webp`))
})

test('a delete that fails: the files refused keep the row; files removed and the row not is the same answer, and a second press finishes', async () => {
  reset()
  failing = new Set(['storage:remove'])
  assert.equal((await quietly(() => answerDelete(world(A), PIC))).status, 502)
  assert.ok(db.assets.some((r) => r.id === PIC), 'the row stays')
  failing = new Set(['assets:delete'])
  assert.equal((await quietly(() => answerDelete(world(A), PIC))).status, 502)
  assert.ok(db.assets.some((r) => r.id === PIC) && ![...files.keys()].some((f) => f.includes(PIC)), 'the files went, the row did not')
  // the second press: Storage no longer holds them, and says so with no error — which is done, not a failure
  failing = new Set(['storage:nobucket'])
  assert.equal((await quietly(() => answerDelete(world(A), PIC))).status, 502, 'the control: an error that says "not found" is still a failure')
  assert.ok(db.assets.some((r) => r.id === PIC), 'and the row stays')
  failing = new Set(['storage:missing'])
  assert.equal((await answerDelete(world(A), PIC)).status, 200)
  assert.ok(!db.assets.some((r) => r.id === PIC))
  // the space that could not be read: deleted all the same, the answer carrying none
  reset()
  failing = new Set(['rpc:assets_used'])
  assert.deepEqual(await quietly(() => answerDelete(world(A), STREET)), { status: 200, body: {} })
  failing = new Set(['assets:select'])
  assert.equal((await quietly(() => answerDelete(world(A), PIC))).status, 502)
})

test('the routes: 401 signed out or as somebody else, 400 for what is no image, 502 where the read failed — and no redirect', async () => {
  reset()
  const usage = (await import('./app/(app)/app/(authed)/assets/usage/route.ts')).GET
  const remove = (await import('./app/(app)/app/(authed)/assets/delete/route.ts')).POST
  const ask = async (who: string | null, q: string) => {
    user = who === null ? null : { id: who }
    const r = await usage(new NextRequest(`http://localhost/app/assets/usage?${q}`))
    user = null
    assert.equal(r.headers.get('cache-control'), 'no-store')
    assert.equal(r.headers.get('location'), null)
    return r.status
  }
  const del = async (who: string | null, body: unknown) => {
    user = who === null ? null : { id: who }
    const r = await remove(new NextRequest('http://localhost/app/assets/delete', { method: 'POST', body: JSON.stringify(body) }))
    user = null
    assert.equal(r.headers.get('location'), null)
    return { status: r.status, body: r.status === 200 ? await r.json() : null }
  }
  assert.equal(await ask(A, `owner=${A}&id=${PIC}&also=${P1}`), 200)
  assert.equal(await ask(null, `owner=${A}&id=${PIC}`), 401)
  assert.equal(await ask(B, `owner=${A}&id=${PIC}`), 401)
  assert.equal(await ask(A, `owner=${A}&id=feature-03`), 400)
  assert.equal(await ask(A, `owner=${A}&id=${PIC}&also=x`), 400)
  assert.equal(await ask(A, `owner=${A}&id=${PIC}&also=${Array.from({ length: IDS_AT_ONCE + 1 }, () => P1).join(',')}`), 400)
  failing = new Set(['asset_usages:select'])
  assert.equal(await quietly(() => ask(A, `owner=${A}&id=${PIC}`)), 502)
  failing = new Set()
  assert.equal((await del(null, { owner: A, id: PIC })).status, 401)
  assert.equal((await del(B, { owner: A, id: PIC })).status, 401)
  assert.equal((await del(A, { owner: A, id: 'x' })).status, 400)
  failing = new Set(['storage:remove'])
  assert.equal((await quietly(() => del(A, { owner: A, id: PIC }))).status, 502)
  failing = new Set()
  assert.deepEqual(await del(A, { owner: A, id: PIC }), { status: 200, body: { room: { plan: 'free', used: 100 } } })
})
