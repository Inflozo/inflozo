import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { UPLOADS_PER_HOUR } from './lib/assets.ts'
import { storageBytes, type PlanId } from './lib/plan.ts'
import { answerAsset, AssetCall, readRoom, type Added, type AssetAnswer, type AssetRow, type AssetWorld, type Replaced } from './server/asset-upload.ts'
import { readPictures } from './server/deploy/project-input.ts'

/* STORY 8.1 — the upload's two calls, over a fake Supabase: the spec's matrix from "Already there" to "Too many". The fake holds
   EVERY account's rows and objects and hides none of them, so a call that forgot whose it is would reach another's. What no fake
   can show — that Storage signs, takes and lists as this reads it to — is the walk's (`run-verify-assets.mjs`, R-82).

   STORY 8.3 — and the plan's image space, checked twice: `add` is `add_asset` as the migration writes it (the total with this row
   within the limit, or no row; a duplicate refused on the key after that), atomic as its lock makes it. That the lock is taken,
   exclusive and on the account's own key, is the RLS gate's, executed on a real Postgres (RLS-TEST.sql's 8.3 block, (3b)); that two
   sessions really wait on it was run by hand at the Schema phase (the spec's Verification). */

const OWNER = '00000000-0000-4000-8000-0000000000aa'
const OTHER = '00000000-0000-4000-8000-0000000000bb'
const HASH = 'a1'.repeat(32)
const PHOTO = { 'original.webp': 380, '1600.webp': 200, '800.webp': 80, '400.webp': 30 }
/** `bytes` is the sign call's, what its files will weigh; the last call's schema drops it */
const photo = { hash: HASH, mime: 'image/webp', w: 2400, bytes: 690 } as const
const logo = { hash: 'b2'.repeat(32), mime: 'image/svg+xml', w: 120, bytes: 12 } as const
const FREE = storageBytes('free')

type Row = AssetRow & { created_at: string; renditions_version: number; replaced_at?: string }
type Object_ = { type: string; size: number; created_at?: string }

function world({ down = null, plan = 'free' }: { down?: 'count' | 'all' | 'total' | null; plan?: PlanId | 'unread' } = {}) {
  const rows: Row[] = []
  const objects = new Map<string, Object_>()
  const signed: string[] = []
  const code = { code: 'XX000' }
  /** Story 8.5's Review — run just before `done`'s folder read is answered: a test lands another call there */
  const hooks = { beforeFolder: async () => {} }
  const table = () => {
    // read as it stands when the query is answered, as Postgres does
    const filters: ((r: Row) => boolean)[] = []
    const found = () => rows.filter((r) => filters.every((f) => f(r)))
    let folder = false
    // the columns asked for, as PostgREST answers them (a count's `id` is never read back)
    let columns: string[] | null = null
    const pick = (r: Row) => (columns === null ? r : Object.fromEntries(columns.map((c) => [c, r[c as keyof Row]])))
    const query = {
      select: (asked?: string) => ((columns = asked === undefined ? null : asked.split(',').map((c) => c.trim())), query),
      eq: (column: keyof Row, value: unknown) => (filters.push((r) => r[column] === value), query),
      in: (column: keyof Row, values: unknown[]) => (filters.push((r) => values.includes(r[column])), query),
      gte: (column: 'created_at' | 'replaced_at', value: string) => (filters.push((r) => (r[column] ?? '') >= value), query),
      // only the trailing `%` PostgREST is asked for here (`done`'s folder guard)
      like: (column: 'path', pattern: string) => ((folder = true), filters.push((r) => typeof r[column] === 'string' && r[column].startsWith(pattern.slice(0, -1))), query),
      order: () => query,
      limit: () => query,
      maybeSingle: async () => {
        if (folder) await hooks.beforeFolder()
        const [first] = found()
        return down === 'all' ? { data: null, error: code } : { data: first === undefined ? null : pick(first), error: null }
      },
      then: (answer: (a: unknown) => unknown) =>
        (folder ? hooks.beforeFolder() : Promise.resolve())
          .then(() => (down === null ? { data: found().map(pick), count: found().length, error: null } : { data: null, count: null, error: code }))
          .then(answer),
    }
    return query
  }
  const bucket = {
    createSignedUploadUrl: async (path: string) => (signed.push(path), { data: { signedUrl: `https://storage.example/${path}?token=t` }, error: null }),
    list: async (folder: string) => ({
      data: [...objects].filter(([path]) => path.startsWith(`${folder}/`)).map(([path, o]) => ({ name: path.slice(folder.length + 1), created_at: o.created_at, metadata: { mimetype: o.type, size: o.size } })),
      error: null,
    }),
    remove: async (paths: string[]) => (paths.forEach((p) => objects.delete(p)), { error: null }),
    download: async (path: string) => ({ data: objects.has(path) ? new Blob([path]) : null, error: null }),
  }
  const used = (userId: string) => rows.filter((r) => r.user_id === userId).reduce((n, r) => n + r.stored_bytes, 0)
  /** the caller's own session: `assets_used()` is the caller's total, and nobody else's */
  const session = (userId: string) => ({
    from: (name: string) => (assert.equal(name, 'assets'), table()),
    rpc: async (name: string) => (assert.equal(name, 'assets_used'), down === 'all' || down === 'total' ? { data: null, error: code } : { data: used(userId), error: null }),
    storage: { from: (name: string) => (assert.equal(name, 'assets'), bucket) },
  }) as unknown as SupabaseClient
  const db = session(OWNER)
  /** `add_asset`: within the limit or no row, then Postgres' two keys — the id, and one image once an account */
  const add = async (row: AssetRow, limit: number): Promise<Added> => {
    if (used(row.user_id) + row.stored_bytes > limit) return { added: false, used: used(row.user_id) }
    if (rows.some((r) => r.id === row.id || (r.user_id === row.user_id && r.hash === row.hash))) return { code: '23505' }
    rows.push({ ...row, created_at: new Date().toISOString(), renditions_version: 1 })
    return { added: true, used: used(row.user_id) }
  }
  /** Story 8.5 — `replace_asset`: the account's own row by id or gone; within the limit with the old row counted out, or no change; the
   *  hash another of its rows holds refused on the key; else the files' columns moved, the version back to 1, and `replaced_at` stamped */
  const replace = async (id: string, row: AssetRow, limit: number): Promise<Replaced> => {
    const old = rows.find((r) => r.id === id && r.user_id === row.user_id)
    if (old === undefined) return { gone: true }
    const before = used(row.user_id)
    // R-332 (Story 8.5's Review): a file no bigger than the old fits at any total; a bigger one only within the limit
    if (row.stored_bytes > old.stored_bytes && before - old.stored_bytes + row.stored_bytes > limit) return { replaced: false, used: before }
    if (rows.some((r) => r !== old && r.user_id === row.user_id && r.hash === row.hash)) return { code: '23505' }
    const { path, renditions, hash, mime, w, h, bytes, stored_bytes, source_mime, source_bytes } = row
    Object.assign(old, { path, renditions, hash, mime, w, h, bytes, stored_bytes, source_mime, source_bytes, renditions_version: 1, replaced_at: new Date().toISOString() })
    return { replaced: true, used: used(row.user_id) }
  }
  const planOf = async (): Promise<PlanId> => {
    if (plan === 'unread') throw Object.assign(new Error('the plan could not be read'), { code: 'plan_unread' })
    return plan
  }
  return {
    rows, objects, signed, add, replace, db, hooks,
    ask: (call: unknown, userId = OWNER, with_ = add, swap = replace) =>
      answerAsset({ db: session(userId), userId, plan: planOf, bucket: bucket as unknown as AssetWorld['bucket'], add: with_, replace: swap }, AssetCall.parse({ owner: userId, ...(call as object) })),
    /** a row of this size, with no files, as the walk plants one */
    plant: (userId: string, stored_bytes: number) => rows.push({ id: crypto.randomUUID(), user_id: userId, hash: crypto.randomUUID(), stored_bytes, created_at: '2026-01-01T00:00:00.000Z' } as Row),
    /** what the browser's PUTs leave behind */
    store: (userId: string, id: string, files: Record<string, number>, type = 'image/webp', created_at = new Date().toISOString()) => {
      for (const [name, size] of Object.entries(files)) objects.set(`${userId}/${id}/${name}`, { type, size, created_at })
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
const done = (id: string, over: object = {}) => ({ intent: 'done', id, ...photo, h: 1800, name: 'photo.jpg', from: { mime: 'image/jpeg', bytes: 1_300_000 }, ...over })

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
  assert.deepEqual(answer, { status: 200, body: { asset: { id, display_name: 'photo.jpg', bytes: 380, mime: 'image/webp', hash: HASH }, room: { plan: 'free', used: 690 } } })
  const [{ created_at: _, renditions_version: __, ...row }] = w.rows as [Row]
  assert.deepEqual(row, {
    id, user_id: OWNER, path: `${OWNER}/${id}/original.webp`, display_name: 'photo.jpg', bytes: 380, stored_bytes: 690, mime: 'image/webp', w: 2400, h: 1800, hash: HASH,
    renditions: { original: `${OWNER}/${id}/original.webp`, 1600: `${OWNER}/${id}/1600.webp`, 800: `${OWNER}/${id}/800.webp`, 400: `${OWNER}/${id}/400.webp` },
    // Story 8.5 — the customer's own file, a JPG of 1.3 MB: one line in this upload
    source_mime: 'image/jpeg', source_bytes: 1_300_000,
  })
  const read = await readPictures(w.db, { userId: OWNER, ids: new Map([[id, ['home.hbs']]]) })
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
  assert.deepEqual(Object.keys((await readPictures(w.db, { userId: OWNER, ids: new Map([[id, ['home.hbs']]]) })).pictures), [id])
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

test('files older than an upload ever takes: no row, and the folder emptied, so the nightly pass never takes a counted file', async () => {
  for (const [hours, status] of [[13, 409], [11, 200]] as const) {
    const w = world()
    const id = idOf(await w.ask({ intent: 'sign', ...photo }))
    w.store(OWNER, id, PHOTO, 'image/webp', new Date(Date.now() - hours * 3_600_000).toISOString())
    assert.equal((await w.ask(done(id))).status, status, `${hours} hours old`)
    assert.equal(w.rows.length, status === 200 ? 1 : 0, `${hours} hours old`)
    assert.equal(w.objects.size, status === 200 ? Object.keys(PHOTO).length : 0, `${hours} hours old`)
  }
  // a file whose date Storage did not give is old: the guard fails closed (Story 8.3's Review)
  const w = world()
  const id = idOf(await w.ask({ intent: 'sign', ...photo }))
  w.store(OWNER, id, PHOTO, 'image/webp', 'not a date')
  assert.deepEqual([(await w.ask(done(id))).status, w.rows.length, w.objects.size], [409, 0, 0], 'no date')
})

test('already there: the second asks, is told, and nothing is signed for', async () => {
  const w = world()
  const id = await sent(w)
  await w.ask(done(id))
  const links = w.signed.length
  assert.deepEqual((await w.ask({ intent: 'sign', ...photo })).body, { already: { id, display_name: 'photo.jpg', bytes: 380, mime: 'image/webp', hash: HASH }, room: { plan: 'free', used: 690 } })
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
  // Story 8.3's Review: with the space, as the lost first answer had it, so the meter still moves
  assert.deepEqual((again.body as { room?: unknown }).room, { plan: 'free', used: 690 })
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
    for (let i = 0; i < n; i += 1) w.rows.push({ id: crypto.randomUUID(), user_id, hash: crypto.randomUUID(), stored_bytes: 1, created_at: new Date(Date.now() - minutes * 60_000).toISOString() } as Row)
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
  for (let i = 0; i < UPLOADS_PER_HOUR - 1; i += 1) w.rows.push({ id: crypto.randomUUID(), user_id: OWNER, hash: crypto.randomUUID(), stored_bytes: 1, created_at: new Date().toISOString() } as Row)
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
    // Story 8.3 — a total, or a plan, that cannot be read is not a room to fill, and never Free's
    for (const unread of [world({ down: 'total' }), world({ plan: 'unread' })]) {
      assert.equal((await unread.ask({ intent: 'sign', ...photo })).status, 502)
      assert.equal(unread.signed.length, 0, 'nothing is signed for')
    }
    const lost = world({ plan: 'unread' })
    lost.store(OWNER, 'f0000000-0000-4000-8000-000000000000', PHOTO)
    assert.equal((await lost.ask(done('f0000000-0000-4000-8000-000000000000'))).status, 502, 'and at the last call')
    assert.deepEqual([lost.rows.length, lost.objects.size], [0, 4], 'no row, and the objects stay: Try again starts afresh')
    // a row refused for any other reason leaves the objects where they are: Try again starts afresh
    const up = world()
    const id = await sent(up)
    assert.equal((await up.ask(done(id), OWNER, async () => ({ code: '23514' }))).status, 502)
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

/* ───────── STORY 8.3 — the plan's image space, decided twice. */

const MB = 1024 * 1024

test('it just fits: exactly what is left is signed for, and lands, and the library is full', async () => {
  const w = world()
  w.plant(OWNER, FREE - 690)
  const id = await sent(w)
  assert.deepEqual(await w.ask(done(id)), { status: 200, body: { asset: { id, display_name: 'photo.jpg', bytes: 380, mime: 'image/webp', hash: HASH }, room: { plan: 'free', used: FREE } } })
})

test('it does not fit: 413 with the space as it stands, and nothing signed for — though somebody else’s full library is no matter', async () => {
  const w = world()
  w.plant(OWNER, FREE - 200 * 1024)
  w.plant(OTHER, FREE)
  assert.deepEqual(await w.ask({ intent: 'sign', ...photo, bytes: 610 * 1024 }), { status: 413, body: { room: { plan: 'free', used: FREE - 200 * 1024 } } })
  assert.equal(w.signed.length, 0)
  assert.equal((await w.ask({ intent: 'sign', ...photo, bytes: 200 * 1024 })).status, 200, 'the control: a smaller one, which just fits')
  // over, on Free; and the same total on Pro, whose plan is the one handed in
  const over = world()
  over.plant(OWNER, 312 * MB)
  assert.equal((await over.ask({ intent: 'sign', ...photo })).status, 413)
  const pro = world({ plan: 'pro' })
  pro.plant(OWNER, 312 * MB)
  const signed = await pro.ask({ intent: 'sign', ...photo })
  assert.equal(signed.status, 200, 'Pro: 312 MB of 5 GB')
  // and at the last call, where the row is written within the plan's own limit (Story 8.3's Review)
  pro.store(OWNER, idOf(signed), PHOTO)
  assert.deepEqual(await pro.ask(done(idOf(signed))), {
    status: 200,
    body: { asset: { id: idOf(signed), display_name: 'photo.jpg', bytes: 380, mime: 'image/webp', hash: HASH }, room: { plan: 'pro', used: 312 * MB + 690 } },
  })
})

test('the same image again, though it would not fit: already in the library', async () => {
  const w = world()
  const id = await sent(w)
  await w.ask(done(id))
  w.plant(OWNER, FREE)
  const again = await w.ask({ intent: 'sign', ...photo })
  assert.equal(again.status, 200)
  assert.equal((again.body as { already: Row }).already.id, id)
})

test('filled meanwhile, before the last call: no row, its folder emptied, and the space as it now is', async () => {
  const w = world()
  const id = await sent(w)
  w.plant(OWNER, FREE - 100)
  assert.deepEqual(await w.ask(done(id)), { status: 413, body: { room: { plan: 'free', used: FREE - 100 } } })
  assert.equal(w.rows.filter((r) => r.id === id).length, 0)
  assert.equal(w.objects.size, 0)
})

test('two last calls at once with room for one: one row, the other refused and only its own files removed', async () => {
  const w = world()
  w.plant(OWNER, FREE - 1000)
  const one = await sent(w)
  const two = idOf(await w.ask({ intent: 'sign', ...photo, hash: 'e5'.repeat(32) }))
  w.store(OWNER, two, PHOTO)
  const answers = await Promise.all([w.ask(done(one)), w.ask(done(two, { hash: 'e5'.repeat(32) }))])
  assert.deepEqual(answers.map((a) => a.status).sort(), [200, 413])
  assert.equal(w.rows.filter((r) => r.id === one || r.id === two).length, 1)
  const kept = answers[0].status === 200 ? one : two
  assert.deepEqual([...w.objects.keys()].sort(), Object.keys(PHOTO).map((n) => `${OWNER}/${kept}/${n}`).sort())
})

test('the same last call twice at once, which leaves no room: both answered with its row, and its files kept', async () => {
  // the second finds no room BECAUSE of the first's row: were the refusal believed first, the folder emptied would be the row's own
  const w = world()
  w.plant(OWNER, FREE - 690)
  const id = await sent(w)
  const answers = await Promise.all([w.ask(done(id)), w.ask(done(id))])
  assert.deepEqual(answers.map((a) => [a.status, (a.body as { asset: Row }).asset.id]), [[200, id], [200, id]])
  assert.equal(w.objects.size, 4)
})

test('readRoom: the plan and the total, or nothing at all', async () => {
  const w = world()
  w.plant(OWNER, 48 * MB)
  w.plant(OTHER, 5)
  assert.deepEqual(await readRoom({ db: w.db, plan: async () => 'free' }), { plan: 'free', used: 48 * MB })
  await quietly(async () => {
    assert.equal(await readRoom({ db: w.db, plan: async () => Promise.reject(new Error('unread')) }), null, 'never Free for a plan unread')
    assert.equal(await readRoom({ db: world({ down: 'total' }).db, plan: async () => 'pro' }), null, 'never a zero')
  })
})

/* ───────── STORY 8.5 — a replace: the upload's own path into a fresh folder, then one locked swap of the row's files (`replace_asset`, as
   the fake's `replace` writes it). That the swap is atomic, exclusive under `add_asset`'s lock and refused to `authenticated` is the RLS
   gate's (RLS-TEST.sql's 8.5 block); that Storage and the canvas route really follow it is the walk's (`run-verify-assets.mjs`). */

const H2 = 'c3'.repeat(32)
const LIGHTHOUSE = { 'original.webp': 240, '800.webp': 60, '400.webp': 20 }
/** the image `photo.jpg`, uploaded as the walk's harbour is, its row aged so a replace shows what moves and what stays */
async function uploaded(w: ReturnType<typeof world>) {
  const id = await sent(w)
  await w.ask(done(id))
  Object.assign(w.rows.find((r) => r.id === id) as Row, { created_at: '2026-01-01T00:00:00.000Z', renditions_version: 2 })
  return id
}
/** a replace of `replaces`, signed for and sent, up to its last call */
async function replacing(w: ReturnType<typeof world>, replaces: string, files: Record<string, number> = LIGHTHOUSE, hash = H2, userId = OWNER) {
  const signed = await w.ask({ intent: 'sign', hash, mime: 'image/webp', w: 1600, bytes: Object.values(files).reduce((n, b) => n + b, 0), replaces }, userId)
  assert.equal(signed.status, 200, JSON.stringify(signed))
  const id = idOf(signed)
  w.store(userId, id, files)
  return id
}
const last = (id: string, replaces: string, over: object = {}) => done(id, { hash: H2, w: 1600, h: 1200, replaces, name: 'lighthouse.jpg', from: { mime: 'image/png', bytes: 610_000 }, ...over })

test('8.5 replace: a fresh folder, then one swap — the image keeps its id, name, owner and age, takes the new files, hash and source, its version back to 1; the old files stay for the nightly pass', async () => {
  const w = world()
  const image = await uploaded(w)
  const id = await replacing(w, image)
  assert.notEqual(id, image, 'a fresh folder: a stored object is never written twice')
  assert.ok(w.signed.slice(-3).every((p) => p.startsWith(`${OWNER}/${id}/`)), w.signed.slice(-3).join(' '))
  const answer = await w.ask(last(id, image))
  assert.deepEqual(answer, { status: 200, body: { asset: { id: image, display_name: 'photo.jpg', bytes: 240, mime: 'image/webp', hash: H2 }, room: { plan: 'free', used: 320 } } })
  const [{ replaced_at, ...row }] = w.rows as [Row]
  assert.ok(Date.parse(replaced_at as string) > Date.now() - 60_000, 'stamped')
  assert.deepEqual(row, {
    id: image, user_id: OWNER, display_name: 'photo.jpg', created_at: '2026-01-01T00:00:00.000Z', renditions_version: 1,
    path: `${OWNER}/${id}/original.webp`, bytes: 240, stored_bytes: 320, mime: 'image/webp', w: 1600, h: 1200, hash: H2,
    renditions: { original: `${OWNER}/${id}/original.webp`, 800: `${OWNER}/${id}/800.webp`, 400: `${OWNER}/${id}/400.webp` },
    source_mime: 'image/png', source_bytes: 610_000,
  })
  assert.deepEqual([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${image}/`)).length, 4, 'the old files are still there, named by no row')
  // the compile reads the new file under the same id
  const read = await readPictures(w.db, { userId: OWNER, ids: new Map([[image, ['home.hbs']]]) })
  assert.equal(read.pictures[image]?.hash, H2)
})

test('8.5 replace: its own file again is `same` and nothing is signed for; another image\'s file is `already` (as an upload\'s); the image of another account, or one deleted, is a 404 at both calls — and that row is untouched', async () => {
  const w = world()
  const image = await uploaded(w)
  const links = w.signed.length
  assert.deepEqual((await w.ask({ intent: 'sign', ...photo, replaces: image })).body, { same: { id: image, display_name: 'photo.jpg', bytes: 380, mime: 'image/webp', hash: HASH } })
  assert.equal(w.signed.length, links, 'nothing signed for')
  // a second image, of another hash
  const D4 = 'd4'.repeat(32)
  const street = idOf(await w.ask({ intent: 'sign', ...photo, hash: D4 }))
  w.store(OWNER, street, PHOTO)
  await w.ask(done(street, { hash: D4, name: 'street.jpg' }))
  assert.equal(((await w.ask({ intent: 'sign', ...photo, hash: D4, replaces: image })).body as { already: Row }).already.display_name, 'street.jpg')
  assert.equal(w.signed.length, links + 4, 'only the second upload signed anything')
  // another account's image, at the sign and at the last call
  const id = await replacing(w, image)
  const stranger = w.rows.find((r) => r.id === street) as Row
  stranger.user_id = OTHER
  assert.deepEqual(await w.ask({ intent: 'sign', hash: H2, mime: 'image/webp', w: 1600, bytes: 320, replaces: street }), { status: 404, body: null })
  assert.deepEqual(await w.ask(last(id, street)), { status: 404, body: null })
  assert.equal(stranger.hash, D4, 'theirs untouched')
  // one deleted meanwhile, after its sign: 404 before the swap, and its folder left for the nightly pass, for no row names it
  w.rows.splice(w.rows.findIndex((r) => r.id === image), 1)
  assert.deepEqual(await w.ask(last(id, image)), { status: 404, body: null })
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${id}/`)).length, 3, 'a 404 before the swap empties nothing: no call has looked at the folder')
})

test('8.5 replace: room for what it adds — exactly what is left, the old files counted out, fits; one byte more is 413 with `more`, and nothing signed; a full library replaces with a smaller file', async () => {
  const w = world()
  const image = await uploaded(w)
  w.plant(OWNER, FREE - 690 - 100)
  // 690 stored now, 100 left: a 790-byte file adds exactly 100
  const fits = await w.ask({ intent: 'sign', hash: H2, mime: 'image/webp', w: 1600, bytes: 790, replaces: image })
  assert.equal(fits.status, 200)
  const links = w.signed.length
  assert.deepEqual(await w.ask({ intent: 'sign', hash: H2, mime: 'image/webp', w: 1600, bytes: 791, replaces: image }), { status: 413, body: { room: { plan: 'free', used: FREE - 100 }, more: 101 } })
  assert.equal(w.signed.length, links, 'nothing signed for')
  // full: a smaller file still replaces, and the space moves down
  w.plant(OWNER, 100)
  const id = await replacing(w, image)
  assert.deepEqual((await w.ask(last(id, image))).body, { asset: { id: image, display_name: 'photo.jpg', bytes: 240, mime: 'image/webp', hash: H2 }, room: { plan: 'free', used: FREE - 690 + 320 } })
})

test('8.5 replace: filled meanwhile, at the last call — 413 with the space and what it adds, its folder emptied, the image as it was', async () => {
  const w = world()
  const image = await uploaded(w)
  const id = await replacing(w, image, { 'original.webp': 900, '800.webp': 60, '400.webp': 20 })
  w.plant(OWNER, FREE - 690 - 100)
  assert.deepEqual(await w.ask(last(id, image)), { status: 413, body: { room: { plan: 'free', used: FREE - 100 }, more: 980 - 690 } })
  assert.equal(w.rows[0]?.hash, HASH, 'the row as it was')
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${id}/`)).length, 0, 'its folder emptied')
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${image}/`)).length, 4, 'the image\'s own files kept')
})

test('8.5 replace: the last call twice — sent again after a lost answer, 200 with the same tile and the space; both at once, both answered with the image and its new files kept', async () => {
  const w = world()
  const image = await uploaded(w)
  const id = await replacing(w, image)
  const first = await w.ask(last(id, image))
  const again = await w.ask(last(id, image, { w: 800, name: 'other.jpg' }))
  assert.deepEqual(again, first, 'its path is already in this upload\'s folder')
  assert.equal(w.objects.size, 4 + 3)
  // both in flight at once: the second's swap is refused BECAUSE the first's took the room (an upload landed between, say), and it must
  // not believe that refusal and empty the folder the image now names
  const race = world()
  const raced = await uploaded(race)
  const folder = await replacing(race, raced)
  let tookIt!: () => void
  const swappedFirst = new Promise<void>((done) => (tookIt = done))
  const answers = await Promise.all([
    race.ask(last(folder, raced), OWNER, race.add, async (...a) => race.replace(...a).finally(tookIt)),
    race.ask(last(folder, raced), OWNER, race.add, async () => (await swappedFirst, { replaced: false, used: FREE })),
  ])
  assert.deepEqual(answers.map((a) => [a.status, (a.body as { asset: Row }).asset.id]), [[200, raced], [200, raced]])
  assert.equal([...race.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${folder}/`)).length, 3, 'the image\'s new files kept')
})

test('8.5 replace: a hash another image took meanwhile is `already` at the last call, its folder emptied; refused for another reason, 502 with the files kept', async () => {
  const w = world()
  const image = await uploaded(w)
  const id = await replacing(w, image)
  w.rows.push({ ...(w.rows[0] as Row), id: crypto.randomUUID(), hash: H2, display_name: 'street.jpg', path: `${OWNER}/elsewhere/original.webp` })
  const answer = await w.ask(last(id, image))
  assert.equal((answer.body as { already: Row }).already.display_name, 'street.jpg')
  assert.equal(w.rows[0]?.hash, HASH)
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${id}/`)).length, 0)
  const up = world()
  const kept = await uploaded(up)
  const folder = await replacing(up, kept)
  await quietly(async () => assert.equal((await up.ask(last(folder, kept), OWNER, up.add, async () => ({ code: '23514' }))).status, 502))
  assert.equal([...up.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${folder}/`)).length, 3, 'Try again starts afresh')
})

test('8.5 a folder another row already names is no upload\'s: a last call naming it — as an upload, or as another image\'s replace — is 409, and nothing of that row\'s is emptied', async () => {
  const w = world()
  const image = await uploaded(w)
  const home = await replacing(w, image)
  await w.ask(last(home, image))
  const second = await sent(w, OWNER, PHOTO)
  w.objects.delete(`${OWNER}/${second}/original.webp`)
  w.store(OWNER, second, PHOTO)
  await w.ask(done(second, { hash: 'd4'.repeat(32) }))
  // the replaced image's files live in `home`, which is no row's id
  assert.deepEqual(await w.ask(done(home, { hash: 'e5'.repeat(32), w: 1600 })), { status: 409, body: null }, 'as an upload')
  assert.deepEqual(await w.ask(last(home, second, { hash: 'e5'.repeat(32) })), { status: 409, body: null }, 'as another image\'s replace')
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${home}/`)).length, 3, 'the image\'s files are all there')
  assert.equal(w.rows.find((r) => r.id === second)?.hash, 'd4'.repeat(32))
})

test('8.5 the same last call twice at once, the first landing whole between the second\'s two reads: the second is answered with the row, never 409 — an upload\'s and a replace\'s', async () => {
  // (Story 8.5's Review) the second asks "was this answered?" before the first has written, and reads the folder after it has: that row
  // is this call's own, so the folder guard must answer it, as a call sent twice is
  const w = world()
  const id = await sent(w)
  w.hooks.beforeFolder = async () => ((w.hooks.beforeFolder = async () => {}), void (await w.ask(done(id))))
  const answer = await w.ask(done(id))
  assert.deepEqual([answer.status, (answer.body as { asset: Row }).asset.id], [200, id])
  assert.equal(w.rows.filter((r) => r.id === id).length, 1)
  assert.equal(w.objects.size, 4, 'its files kept')
  const r = world()
  const image = await uploaded(r)
  const folder = await replacing(r, image)
  r.hooks.beforeFolder = async () => ((r.hooks.beforeFolder = async () => {}), void (await r.ask(last(folder, image))))
  const swapped = await r.ask(last(folder, image))
  assert.deepEqual([swapped.status, (swapped.body as { asset: Row }).asset.id, (swapped.body as { asset: Row }).asset.hash], [200, image, H2])
  assert.equal([...r.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${folder}/`)).length, 3, 'the image\'s new files kept')
})

test('8.5 R-332: a library over its space swaps an image\'s file for one no bigger — at the sign and at the swap, the space it frees said; one bigger is 413 at the sign with what it adds', async () => {
  const w = world()
  const image = await uploaded(w)
  w.plant(OWNER, FREE)
  const id = await replacing(w, image)
  const swapped = await w.ask(last(id, image))
  assert.equal(swapped.status, 200, JSON.stringify(swapped))
  assert.deepEqual((swapped.body as { room: unknown }).room, { plan: 'free', used: FREE + 320 }, 'still over, by less')
  assert.equal(w.rows.find((r) => r.id === image)?.hash, H2)
  const bigger = await w.ask({ intent: 'sign', hash: 'f6'.repeat(32), mime: 'image/webp', w: 1600, bytes: 321, replaces: image })
  assert.deepEqual([bigger.status, (bigger.body as { more: number }).more], [413, 1])
})

test('8.5 too many: an image replaced in the hour counts as one uploaded does — at the sign, and at the last call where the folder is emptied', async () => {
  const w = world()
  const image = await uploaded(w)
  const id = await replacing(w, image)
  for (let i = 0; i < UPLOADS_PER_HOUR; i += 1) w.rows.push({ id: crypto.randomUUID(), user_id: OWNER, hash: crypto.randomUUID(), stored_bytes: 1, created_at: '2026-01-01T00:00:00.000Z', replaced_at: new Date().toISOString() } as Row)
  assert.deepEqual(await w.ask({ intent: 'sign', hash: 'f6'.repeat(32), mime: 'image/webp', w: 1600, bytes: 10 }), { status: 429, body: null })
  assert.deepEqual(await w.ask(last(id, image)), { status: 429, body: null })
  assert.equal([...w.objects.keys()].filter((p) => p.startsWith(`${OWNER}/${id}/`)).length, 0)
  // the control: a replace an hour ago is not counted
  for (const r of w.rows) if (r.replaced_at) r.replaced_at = '2026-01-01T00:00:00.000Z'
  assert.equal((await w.ask({ intent: 'sign', hash: 'f6'.repeat(32), mime: 'image/webp', w: 1600, bytes: 10 })).status, 200)
})

test('8.5 the schema: `from` is one of the four types an upload accepts, of some size, and may be absent (a tab opened before the deploy); `replaces` is an id', () => {
  const takes = (call: object) => AssetCall.safeParse({ owner: OWNER, ...call }).success
  const id = crypto.randomUUID()
  assert.ok(takes(done(id)))
  assert.ok(takes(done(id, { from: undefined })))
  assert.ok(takes(done(id, { from: { mime: 'image/svg+xml', bytes: 1 }, replaces: id })))
  for (const [what, call] of [
    ['a GIF', done(id, { from: { mime: 'image/gif', bytes: 9 } })],
    ['nothing at all', done(id, { from: { mime: 'image/png', bytes: 0 } })],
    ['no size', done(id, { from: { mime: 'image/png' } })],
    ['a replace of no id', { intent: 'sign', ...photo, replaces: 'harbour' }],
  ] as const) assert.ok(!takes(call), what)
  // with no `from`, the row knows no source, as a row from before the migration
})
