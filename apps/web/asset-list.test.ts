import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { NextRequest } from 'next/server.js'
import { IDS_AT_ONCE } from './lib/assets.ts'

/* STORY 8.2 — the library's one reader, and its route, over a fake PostgREST: a thousand rows an answer at most, with how many there
   are. The route is called and not read, through `frame-guard.test.ts`'s module hook. That the real one answers so is the walk's
   (`run-verify-assets.mjs`, 1,200 planted rows, R-82). */

const MOST = 1000
const OWNER = '00000000-0000-4000-8000-0000000000aa'
type Row = {
  id: string; user_id: string; display_name: string; bytes: number; mime: string; hash: string; w: number | null; h: number | null; renditions: unknown; created_at: string
  replaced_at: string | null; source_mime: string | null; source_bytes: number | null; stored_bytes?: number; asset_usages?: { project_id: string }[]
}
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
/** row n of the library: ids that run AGAINST the order it is listed in, so nothing here is in order by accident */
const row = (n: number, over: Partial<Row> = {}): Row => ({
  id: uuid(9000 - n), user_id: OWNER, display_name: `img${n}.jpg`, bytes: n, mime: 'image/webp', hash: 'ab'.repeat(32), w: 900, h: 600, renditions: { 400: 'a', 800: 'b', original: 'c' },
  replaced_at: null, source_mime: 'image/jpeg', source_bytes: 4 * 1024 * 1024, stored_bytes: 2 * n,
  created_at: `2026-12-08T10:${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}+00:00`, ...over,
})

let user: { id: string } | null = null
let rows: Row[] = []
/** what the fake does after its nth answer: another tab's doing, or the connection's */
let between: (answers: number) => { code: string } | null = () => null
let reads = 0
let most = MOST

export const currentUser = async () => user
export const supabaseServer = async () => ({
  from: (table: string) => {
    assert.equal(table, 'assets')
    // RLS: the signed-in user's rows and nobody else's — in the order they were added until one is asked for, as a table's are
    let found = rows.filter((r) => r.user_id === user?.id)
    let columns: string[] = []
    const q = {
      select: (names: string, o?: { count: string }) => (assert.deepEqual(o, { count: 'exact' }), (columns = names.split(', ')), q),
      order: (column: string) => (assert.equal(column, 'id'), (found = found.sort((a, b) => (a.id < b.id ? -1 : 1))), q),
      in: (_c: string, ids: string[]) => ((found = found.filter((r) => ids.includes(r.id))), q),
      gt: (_c: string, id: string) => ((found = found.filter((r) => r.id > id)), q),
      returns: async () => {
        reads += 1
        const failed = between(reads)
        // the columns asked for and no other
        // Story 8.4 — an embed, `asset_usages(project_id)`, answers its rows as an array, empty where there are none
        const data = found.slice(0, most).map((r) => ({
          ...Object.fromEntries(Object.entries(r).filter(([name]) => columns.includes(name))),
          ...(columns.includes('asset_usages(project_id)') ? { asset_usages: r.asset_usages ?? [] } : {}),
        }))
        return failed ? { data: null, count: null, error: failed } : { data, count: found.length, error: null }
      },
    }
    return q
  },
})

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') return nextResolve('next/server.js', context)
    if (specifier === '@/lib/supabase/server') return { url: import.meta.url, shortCircuit: true }
    if (specifier.startsWith('@/')) return { url: new URL(`./${specifier.slice(2)}.ts`, import.meta.url).href, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})

/** The library, read as the page reads it; its errors kept quiet */
async function read(library: Row[], o: { ids?: string[]; between?: typeof between; most?: number } = {}) {
  const was = console.error
  ;[rows, between, reads, most, user] = [library, o.between ?? (() => null), 0, o.most ?? MOST, { id: OWNER }]
  console.error = () => {}
  try {
    const { readImages } = await import('./server/asset-list.ts')
    return await readImages((await supabaseServer()) as never, o.ids)
  } finally {
    console.error = was
    user = null
  }
}
const many = (n: number) => Array.from({ length: n }, (_, i) => row(i))

test('every image, newest first, however many there are', async () => {
  for (const n of [0, 1, MOST - 1, MOST, MOST + 1, 1200, 3000]) {
    const images = await read(many(n))
    assert.equal(images?.length, n)
    assert.deepEqual(images.map((i) => i.display_name), many(n).reverse().map((r) => r.display_name), `${n} of them, in order`)
    assert.equal(reads, Math.max(1, Math.ceil(n / MOST)), `${n} of them, in ${reads} reads`)
  }
  // a server that answers fewer at a time is asked more often, and nothing is left behind
  assert.equal((await read(many(1200), { most: 500 }))?.length, 1200)
})

test('two of one moment are told apart by their ids, and a moment with a fraction is later than one without', async () => {
  const same = { created_at: '2026-12-08T10:00:00+00:00' }
  const images = await read([row(1, { ...same, id: uuid(1) }), row(2, { ...same, id: uuid(2) }), row(3, { id: uuid(0), created_at: '2026-12-08T10:00:00.5+00:00' }), row(4, { id: uuid(4), created_at: '2026-12-08T10:00:00.45+00:00' })])
  assert.deepEqual(images?.map((i) => i.id), [uuid(0), uuid(4), uuid(2), uuid(1)])
})

test('another tab adds one, or removes one, part-way: none is read twice, and none is passed over', async () => {
  const all = many(1200)
  const sorted = [...all].sort((a, b) => (a.id < b.id ? -1 : 1))
  const removed = await read([...all], { between: (n) => (n === 2 ? null : (queueMicrotask(() => rows.splice(rows.indexOf(sorted[3] as Row), 1)), null)) })
  // the one removed was already read; every other is there once
  assert.equal(new Set(removed?.map((i) => i.id)).size, 1200)
  const added = await read([...all], { between: (n) => (n === 2 ? null : (queueMicrotask(() => rows.push(row(8999))), null)) })
  assert.equal(added?.length, new Set(added?.map((i) => i.id)).size)
  for (const r of all) assert.ok(added?.some((i) => i.id === r.id))
})

test('a read that fails, at the first or part-way, is no library at all', async () => {
  assert.equal(await read(many(3), { between: () => ({ code: 'XX000' }) }), null)
  assert.equal(await read(many(1200), { between: (n) => (n === 2 ? { code: 'XX000' } : null) }), null)
})

test('an image is what its tile and the canvas need, and no more — Story 8.4: and how many projects the index says use it; Story 8.5: its hash, and S10d\'s facts', async () => {
  assert.deepEqual(await read([row(7)]), [{
    id: uuid(8993), display_name: 'img7.jpg', bytes: 7, mime: 'image/webp', hash: 'ab'.repeat(32), w: 900, renditions: ['400', '800', 'original'], used: 0,
    h: 600, created_at: '2026-12-08T10:00:07+00:00', replaced_at: null, source_mime: 'image/jpeg', source_bytes: 4 * 1024 * 1024,
  }], 'and never `stored_bytes`, nor `user_id`')
  const replaced = await read([row(9, { replaced_at: '2026-12-09T09:00:00+00:00', source_mime: null, source_bytes: null })])
  assert.deepEqual([replaced?.[0]?.replaced_at, replaced?.[0]?.source_mime, replaced?.[0]?.source_bytes], ['2026-12-09T09:00:00+00:00', null, null], 'a row from before the migration knows no source')
  const used = await read([row(8, { asset_usages: [{ project_id: 'p1' }, { project_id: 'p2' }] })])
  assert.equal(used?.[0]?.used, 2)
})

test('the route: its own account’s images alone, the ones asked for, and 401 signed out, or signed in as somebody else', async () => {
  const { GET } = await import('./app/(app)/app/(authed)/assets/list/route.ts')
  const OTHER = '00000000-0000-4000-8000-0000000000bb'
  ;[rows, between] = [[row(1), row(2), row(3, { user_id: OTHER })], () => null]
  const ask = async (who: string | null, query = '') => {
    user = who === null ? null : { id: who }
    const answer = await GET(new NextRequest(`http://localhost/app/assets/list${query}`))
    user = null
    assert.equal(answer.headers.get('cache-control'), 'no-store')
    assert.equal(answer.headers.get('location'), null)
    return { status: answer.status, names: answer.status === 200 ? (await answer.json()).images.map((i: Row) => i.display_name) : null }
  }
  assert.deepEqual(await ask(OWNER), { status: 200, names: ['img2.jpg', 'img1.jpg'] })
  assert.deepEqual(await ask(OTHER), { status: 200, names: ['img3.jpg'] })
  assert.deepEqual(await ask(OWNER, `?owner=${OWNER}&ids=${row(1).id},${row(3).id}`), { status: 200, names: ['img1.jpg'] }, 'another account’s is not there to be asked for')
  assert.equal((await ask(null)).status, 401)
  assert.equal((await ask(OTHER, `?owner=${OWNER}`)).status, 401)
  assert.equal((await ask(OWNER, '?ids=')).status, 400)
  assert.equal((await ask(OWNER, '?ids=feature-03')).status, 400)
  assert.equal((await ask(OWNER, `?ids=${Array.from({ length: IDS_AT_ONCE + 1 }, (_, n) => uuid(n))}`)).status, 400)
  const was = console.error
  console.error = () => {}
  between = () => ({ code: 'XX000' })
  assert.equal((await ask(OWNER)).status, 502)
  console.error = was
})
