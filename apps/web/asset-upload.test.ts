import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { UPLOADS_PER_HOUR } from './lib/assets.ts'
import { answerAsset, AssetCall, type AssetAnswer, type AssetRow } from './server/asset-upload.ts'
import { readPictures } from './server/deploy/project-input.ts'

/* STORY 8.1 — the upload's two calls, over a fake Supabase: the spec's matrix from "Already there" to "Too many". The fake holds
   EVERY account's rows and objects and hides none of them, so a call that forgot whose it is would reach another's. What no fake
   can show — that Storage signs, takes and lists as this reads it to — is the walk's (`run-verify-assets.mjs`, R-82). */

const OWNER = '00000000-0000-4000-8000-0000000000aa'
const OTHER = '00000000-0000-4000-8000-0000000000bb'
const HASH = 'a1'.repeat(32)
const photo = { hash: HASH, mime: 'image/webp', w: 2400 } as const
const PHOTO = { 'original.webp': 380, '1600.webp': 200, '800.webp': 80, '400.webp': 30 }
const logo = { hash: 'b2'.repeat(32), mime: 'image/svg+xml', w: 120 } as const

type Row = AssetRow & { created_at: string; renditions_version: number }
type Object_ = { type: string; size: number }

function world({ down = null }: { down?: 'count' | 'all' | null } = {}) {
  const rows: Row[] = []
  const objects = new Map<string, Object_>()
  const signed: string[] = []
  const code = { code: 'XX000' }
  const table = () => {
    let found: Row[] = rows
    const query = {
      select: () => query,
      eq: (column: keyof Row, value: unknown) => ((found = found.filter((r) => r[column] === value)), query),
      in: (column: keyof Row, values: unknown[]) => ((found = found.filter((r) => values.includes(r[column]))), query),
      gte: (column: 'created_at', value: string) => ((found = found.filter((r) => r[column] >= value)), query),
      order: () => query,
      limit: () => query,
      maybeSingle: async () => (down === 'all' ? { data: null, error: code } : { data: found[0] ?? null, error: null }),
      then: (answer: (a: unknown) => unknown) => Promise.resolve(down === null ? { data: found, count: found.length, error: null } : { data: null, count: null, error: code }).then(answer),
    }
    return query
  }
  const bucket = {
    createSignedUploadUrl: async (path: string) => (signed.push(path), { data: { signedUrl: `https://storage.example/${path}?token=t` }, error: null }),
    list: async (folder: string) => ({
      data: [...objects].filter(([path]) => path.startsWith(`${folder}/`)).map(([path, o]) => ({ name: path.slice(folder.length + 1), metadata: { mimetype: o.type, size: o.size } })),
      error: null,
    }),
    remove: async (paths: string[]) => (paths.forEach((p) => objects.delete(p)), { error: null }),
    download: async (path: string) => ({ data: objects.has(path) ? new Blob([path]) : null, error: null }),
  }
  const db = {
    from: (name: string) => (assert.equal(name, 'assets'), table()),
    storage: { from: (name: string) => (assert.equal(name, 'assets'), bucket) },
  } as unknown as SupabaseClient
  /** Postgres' two keys: the id, and one image once an account */
  const insert = async (row: AssetRow): Promise<string | null> => {
    if (rows.some((r) => r.id === row.id || (r.user_id === row.user_id && r.hash === row.hash))) return '23505'
    rows.push({ ...row, created_at: new Date().toISOString(), renditions_version: 1 })
    return null
  }
  return {
    rows, objects, signed, insert, db,
    ask: (call: unknown, userId = OWNER, with_ = insert) => answerAsset({ db, userId, insert: with_ }, AssetCall.parse({ owner: userId, ...(call as object) })),
    /** what the browser's PUTs leave behind */
    store: (userId: string, id: string, files: Record<string, number>, type = 'image/webp') => {
      for (const [name, size] of Object.entries(files)) objects.set(`${userId}/${id}/${name}`, { type, size })
    },
  }
}

const quietly = async <T>(work: () => Promise<T>): Promise<T> => {
  const was = console.error
  console.error = () => {}
  try {
    return await work()
  } finally {
    console.error = was
  }
}
const idOf = (a: AssetAnswer): string => (a.body as { id: string }).id
const done = (id: string, over: object = {}) => ({ intent: 'done', id, ...photo, h: 1800, name: 'photo.jpg', ...over })

/** A photo, signed for and sent, up to its last call */
async function sent(w: ReturnType<typeof world>, userId = OWNER, files: Record<string, number> = PHOTO) {
  const id = idOf(await w.ask({ intent: 'sign', ...photo }, userId))
  w.store(userId, id, files)
  return id
}

test('sign: a new id, and a link for each object the width calls for, in the caller’s own folder', async () => {
  const w = world()
  const first = await w.ask({ intent: 'sign', ...photo })
  const { id, uploads } = first.body as { id: string; uploads: { key: string; url: string }[] }
  assert.equal(first.status, 200)
  assert.deepEqual(uploads.map((u) => u.key).sort(), ['1600', '400', '800', 'original'])
  assert.deepEqual(w.signed.sort(), ['1600', '400', '800', 'original'].map((k) => `${OWNER}/${id}/${k}.webp`))
  for (const { key, url } of uploads) assert.equal(url, `https://storage.example/${OWNER}/${id}/${key}.webp?token=t`)
  assert.notEqual(idOf(await w.ask({ intent: 'sign', ...photo })), id, 'a second upload is a second folder: nothing is written over')
  const svg = await w.ask({ intent: 'sign', ...logo })
  assert.deepEqual((svg.body as { uploads: { key: string }[] }).uploads.map((u) => u.key), ['original'])
  assert.equal(w.signed.at(-1), `${OWNER}/${idOf(svg)}/original.svg`)
})

test('done: the row says what Storage holds, in the shape Story 7.29’s compile reads', async () => {
  const w = world()
  const id = await sent(w)
  const answer = await w.ask(done(id))
  assert.deepEqual(answer, { status: 200, body: { asset: { id, display_name: 'photo.jpg', bytes: 380, mime: 'image/webp' } } })
  const [{ created_at: _, renditions_version: __, ...row }] = w.rows as [Row]
  assert.deepEqual(row, {
    id, user_id: OWNER, path: `${OWNER}/${id}/original.webp`, display_name: 'photo.jpg', bytes: 380, stored_bytes: 690, mime: 'image/webp', w: 2400, h: 1800, hash: HASH,
    renditions: { original: `${OWNER}/${id}/original.webp`, 1600: `${OWNER}/${id}/1600.webp`, 800: `${OWNER}/${id}/800.webp`, 400: `${OWNER}/${id}/400.webp` },
  })
  const read = await readPictures(w.db, { userId: OWNER, ids: new Map([[id, 'home.hbs']]) })
  assert.deepEqual(read.pictures[id], { name: 'photo.jpg', mime: 'image/webp', w: 2400, hash: HASH, renditions: row.renditions })
  assert.equal((await read.download()).size, 4)
})

test('done: a logo is one object, of a size nobody knows', async () => {
  const w = world()
  const id = idOf(await w.ask({ intent: 'sign', ...logo, w: null }))
  w.store(OWNER, id, { 'original.svg': 12 }, 'image/svg+xml')
  assert.equal((await w.ask(done(id, { ...logo, w: null, h: null, name: 'logo.svg' }))).status, 200)
  const [row] = w.rows as [Row]
  assert.deepEqual([row.w, row.h, row.bytes, row.stored_bytes, row.renditions], [null, null, 12, 12, { original: `${OWNER}/${id}/original.svg` }])
  assert.deepEqual(Object.keys((await readPictures(w.db, { userId: OWNER, ids: new Map([[id, 'home.hbs']]) })).pictures), [id])
})

test('not what was promised: no row, and the folder emptied', async () => {
  const { '400.webp': _, ...short } = PHOTO
  for (const [what, files, type] of [
    ['one is missing', short, 'image/webp'],
    ['one too many', { ...PHOTO, 'extra.webp': 9 }, 'image/webp'],
    ['one under another name', { ...short, '401.webp': 30 }, 'image/webp'],
    ['one is empty', { ...PHOTO, '400.webp': 0 }, 'image/webp'],
    ['of another type', PHOTO, 'image/png'],
  ] as const) {
    const w = world()
    const id = idOf(await w.ask({ intent: 'sign', ...photo }))
    w.store(OWNER, id, files, type)
    assert.deepEqual(await w.ask(done(id)), { status: 409, body: null }, what)
    assert.equal(w.rows.length, 0, what)
    assert.equal(w.objects.size, 0, what)
  }
  // and a width that is not the one the objects were made for
  const w = world()
  const id = await sent(w)
  assert.equal((await w.ask(done(id, { w: 800 }))).status, 409)
  assert.equal(w.objects.size, 0)
})

test('already there: the second asks, is told, and nothing is signed for', async () => {
  const w = world()
  const id = await sent(w)
  await w.ask(done(id))
  const links = w.signed.length
  assert.deepEqual((await w.ask({ intent: 'sign', ...photo })).body, { already: w.rows[0] })
  assert.equal(w.signed.length, links)
  // the control: another account's copy is not this one's
  assert.equal(idOf(await w.ask({ intent: 'sign', ...photo }, OTHER)).length, 36)
})

test('two tabs at once: one row, and the second’s objects removed', async () => {
  const w = world()
  const [one, two] = [await sent(w), await sent(w)]
  assert.equal((await w.ask(done(one))).status, 200)
  const late = await w.ask(done(two))
  assert.equal(late.status, 200)
  assert.equal((late.body as { already: Row }).already.id, one)
  assert.deepEqual(w.rows.map((r) => r.id), [one])
  assert.deepEqual([...w.objects.keys()].sort(), Object.keys(PHOTO).map((n) => `${OWNER}/${one}/${n}`).sort(), 'the first’s are all there, and only they')
})

test('the answer was lost: the last call sent twice is one row and the same answer, whatever it says the second time', async () => {
  const w = world()
  const id = await sent(w)
  const first = await w.ask(done(id))
  const again = await w.ask(done(id))
  assert.equal(again.status, first.status)
  assert.equal((again.body as { asset: Row }).asset.id, id)
  assert.equal((await w.ask(done(id, { w: 800, name: 'other.jpg' }))).status, 200, 'a call that would have emptied the folder finds its row first')
  assert.equal(w.rows.length, 1)
  assert.equal(w.objects.size, 4, 'and the row keeps its objects')

  // both in flight at once: the loser's insert is refused on the id, and it answers the winner's row
  const race = world()
  const racing = await sent(race)
  const answers = await Promise.all([race.ask(done(racing)), race.ask(done(racing))])
  assert.deepEqual(answers.map((a) => [a.status, (a.body as { asset: Row }).asset.id]), [[200, racing], [200, racing]])
  assert.equal(race.rows.length, 1)
  assert.equal(race.objects.size, 4)
})

test('somebody else’s id: read under the caller’s own, the folder is empty, and nothing of theirs is touched', async () => {
  const w = world()
  // before their last call, and after it
  const id = await sent(w, OTHER)
  assert.deepEqual(await w.ask(done(id), OWNER), { status: 409, body: null })
  assert.deepEqual([w.rows.length, w.objects.size], [0, 4])
  assert.equal((await w.ask(done(id), OTHER)).status, 200, 'the control: their own call is taken')
  assert.deepEqual(await w.ask(done(id), OWNER), { status: 409, body: null })
  // with a folder of the caller's own under their id, the id is still theirs: refused on the key, and the copy emptied
  w.store(OWNER, id, PHOTO)
  assert.deepEqual(await w.ask(done(id, { hash: 'c3'.repeat(32) }), OWNER), { status: 409, body: null })
  assert.deepEqual(w.rows.map((r) => r.user_id), [OTHER])
  assert.deepEqual([...w.objects.keys()].sort(), Object.keys(PHOTO).map((n) => `${OTHER}/${id}/${n}`).sort())
})

test('too many: the limit is an hour’s, and the caller’s own', async () => {
  const w = world()
  const at = (user_id: string, minutes: number, n: number) => {
    for (let i = 0; i < n; i += 1) w.rows.push({ id: crypto.randomUUID(), user_id, hash: crypto.randomUUID(), created_at: new Date(Date.now() - minutes * 60_000).toISOString() } as Row)
  }
  at(OTHER, 1, UPLOADS_PER_HOUR)
  at(OWNER, 61, UPLOADS_PER_HOUR)
  at(OWNER, 59, UPLOADS_PER_HOUR - 1)
  assert.equal((await w.ask({ intent: 'sign', ...photo })).status, 200, 'one short of it')
  at(OWNER, 1, 1)
  const links = w.signed.length
  assert.deepEqual(await w.ask({ intent: 'sign', ...photo }), { status: 429, body: null })
  assert.equal(w.signed.length, links, 'nothing is signed for')
})

test('too many, though every one was signed for before the first was counted: the row is refused too, and its folder emptied', async () => {
  const w = world()
  const id = await sent(w)
  for (let i = 0; i < UPLOADS_PER_HOUR - 1; i += 1) w.rows.push({ id: crypto.randomUUID(), user_id: OWNER, hash: crypto.randomUUID(), created_at: new Date().toISOString() } as Row)
  const last = idOf(await w.ask({ intent: 'sign', ...photo, hash: 'd4'.repeat(32) }))
  w.store(OWNER, last, PHOTO)
  assert.equal((await w.ask(done(id))).status, 200, 'the hour’s last')
  assert.deepEqual(await w.ask(done(last, { hash: 'd4'.repeat(32) })), { status: 429, body: null })
  assert.equal(w.rows.length, UPLOADS_PER_HOUR)
  assert.deepEqual([...w.objects.keys()].filter((path) => path.includes(last)), [])
  assert.equal((await w.ask(done(id))).status, 200, 'and one that has its row is still answered with it')
})

test('another account signed in meanwhile: a page’s images go in its own account’s library and in no other', async () => {
  const w = world()
  const id = await sent(w)
  const links = w.signed.length
  for (const call of [{ intent: 'sign', ...photo }, done(id)]) assert.deepEqual(await w.ask({ ...call, owner: OWNER }, OTHER), { status: 401, body: null })
  assert.deepEqual([w.signed.length, w.rows.length, w.objects.size], [links, 0, 4])
  assert.equal((await w.ask({ ...done(id), owner: OWNER })).status, 200, 'the control: its own')
})

test('a database that cannot answer is a 502, and never "you have none"', async () => {
  const w = world({ down: 'all' })
  await quietly(async () => {
    assert.equal((await w.ask({ intent: 'sign', ...photo })).status, 502)
    assert.equal((await w.ask(done(crypto.randomUUID()))).status, 502)
    assert.equal((await world({ down: 'count' }).ask({ intent: 'sign', ...photo })).status, 502, 'an hour that cannot be counted is not an empty one')
    // a row refused for any other reason leaves the objects where they are: Try again starts afresh
    const up = world()
    const id = await sent(up)
    assert.equal((await up.ask(done(id), OWNER, async () => '23514')).status, 502)
    assert.equal(up.objects.size, 4)
  })
})

test('the one schema: what the browser says is held to its shape', () => {
  const takes = (call: object) => AssetCall.safeParse({ owner: OWNER, ...call }).success
  const id = crypto.randomUUID()
  assert.ok(takes({ intent: 'sign', ...photo }))
  assert.ok(takes(done(id)))
  assert.ok(takes({ intent: 'sign', ...logo, w: null }))
  for (const [what, call] of [
    ['no intent', photo],
    ['nobody’s', { intent: 'sign', ...photo, owner: undefined }],
    ['another intent', { intent: 'drop', ...photo }],
    ['a hash that is not one', { intent: 'sign', ...photo, hash: '../x' }],
    ['a hash in capitals', { intent: 'sign', ...photo, hash: 'A1'.repeat(32) }],
    ['a type that is not stored', { intent: 'sign', ...photo, mime: 'image/png' }],
    ['a WebP of no width', { intent: 'sign', ...photo, w: null }],
    ['a WebP wider than the cap', { intent: 'sign', ...photo, w: 2401 }],
    ['half a pixel', { intent: 'sign', ...photo, w: 12.5 }],
    ['an id that could climb', done('../../x')],
    ['no name', done(id, { name: '  ' })],
    ['a name too long', done(id, { name: 'x'.repeat(256) })],
  ] as const) assert.ok(!takes(call), what)
})
