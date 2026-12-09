import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { NextRequest } from 'next/server.js'
import { SHARE_LINK_DAYS } from './lib/assets.ts'

/* STORY 8.5 — S10d's three routes, called rather than read, through `frame-guard.test.ts`'s module hook: Download (`assets/download`),
   Copy URL (`assets/link`) and Rename (`assets/rename`). The session answers `assets` as RLS does — the signed-in user's rows alone — and
   the service role signs (`server/asset-io.ts`), each signing recorded with its life. That Storage really names the attachment, that a
   7-day link opens with no session, and that a tenant's update of `display_name` lands and of `hash` is refused, is the walk's and the
   RLS gate's (R-82). */

const OWNER = '00000000-0000-4000-8000-0000000000aa'
const STRANGER = '00000000-0000-4000-8000-0000000000bb'
const ID = '6f1c2b0a-0000-4000-8000-0000000c8a5e'
const THEIRS = '6f1c2b0a-0000-4000-8000-0000000c8a5f'
const HASH = 'ab'.repeat(32)
type Row = { id: string; user_id: string; display_name: string; bytes: number; mime: string; hash: string; renditions: Record<string, unknown> }
let user: { id: string } | null = null
let rows: Row[] = []
const signed: { object: string; ttl: number }[] = []
const updates: Record<string, unknown>[] = []
const fails: { read?: { code: string }; sign?: { code?: string; name?: string; message: string } } = {}

export const currentUser = async () => user
export const supabaseServer = async () => ({
  from: (table: string) => {
    assert.equal(table, 'assets')
    let found = rows.filter((r) => r.user_id === user?.id)
    let patch: Record<string, unknown> | null = null
    let columns: string[] = []
    const answer = async () => {
      if (fails.read) return { data: null, error: fails.read }
      const row = found[0]
      if (row !== undefined && patch !== null) Object.assign(row, patch)
      return { data: row === undefined ? null : Object.fromEntries(columns.map((c) => [c, row[c as keyof Row]])), error: null }
    }
    const q = {
      select: (names: string) => ((columns = names.split(',').map((c) => c.trim())), q),
      update: (values: Record<string, unknown>) => (updates.push(values), (patch = values), q),
      eq: (column: keyof Row, value: unknown) => ((found = found.filter((r) => r[column] === value)), q),
      maybeSingle: answer,
    }
    return q
  },
})
export const supabaseAdmin = () => ({
  storage: {
    from: (bucket: string) => ({
      createSignedUrl: async (object: string, ttl: number) => {
        if (fails.sign) return { data: null, error: fails.sign }
        signed.push({ object, ttl })
        return { data: { signedUrl: `https://storage.example/object/sign/${bucket}/${object}?token=t` }, error: null }
      },
    }),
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

const ROUTES = './app/(app)/app/(authed)/assets'
const fresh = () => {
  rows = [
    { id: ID, user_id: OWNER, display_name: 'harbour.jpg', bytes: 310, mime: 'image/webp', hash: HASH, renditions: { original: `${OWNER}/f1/original.webp`, 400: `${OWNER}/f1/400.webp` } },
    { id: THEIRS, user_id: STRANGER, display_name: 'theirs.jpg', bytes: 9, mime: 'image/webp', hash: HASH, renditions: { original: `${STRANGER}/t/original.webp` } },
  ]
  signed.length = 0
  updates.length = 0
  delete fails.read
  delete fails.sign
}
// imported inside a test, never at the top level: each route imports this file back
const download = async (id: string, o: { owner?: string; json?: boolean } = {}) => {
  const { GET } = await import(`${ROUTES}/download/route.ts`)
  const url = new URL(`http://localhost/app/assets/download?${new URLSearchParams({ owner: o.owner ?? OWNER, id })}`)
  return (await GET(new NextRequest(url, o.json === false ? {} : { headers: { accept: 'application/json' } }))) as Response
}
const post = async (route: 'link' | 'rename', body: object) => {
  const { POST } = await import(`${ROUTES}/${route}/route.ts`)
  return (await POST(new NextRequest(`http://localhost/app/assets/${route}`, { method: 'POST', body: JSON.stringify(body) }))) as Response
}
const as = async <T>(who: typeof user, run: () => Promise<T>) => {
  user = who
  const was = console.error
  console.error = () => {}
  try {
    return await run()
  } finally {
    user = null
    console.error = was
  }
}

test('signed out — or signed in as somebody else since the page was drawn — every route answers 401, and nothing is read, signed or written', async () => {
  fresh()
  for (const who of [null, { id: STRANGER }]) {
    await as(who, async () => {
      assert.equal((await download(ID)).status, 401)
      assert.equal((await post('link', { owner: OWNER, id: ID })).status, 401)
      assert.equal((await post('rename', { owner: OWNER, id: ID, name: 'boats.jpg' })).status, 401)
    })
  }
  // a link followed signed out goes to sign in, as 7.23b's Downloads do
  const link = await as(null, () => download(ID, { json: false }))
  assert.deepEqual([link.status, new URL(link.headers.get('location') ?? '').pathname], [303, '/sign-in'])
  assert.deepEqual([signed, updates, rows[0]?.display_name], [[], [], 'harbour.jpg'])
})

test('another account\'s id is no row: a 404 on all three, and that account\'s row is untouched', async () => {
  fresh()
  await as({ id: OWNER }, async () => {
    assert.equal((await download(THEIRS)).status, 404)
    assert.equal((await post('link', { owner: OWNER, id: THEIRS })).status, 404)
    assert.equal((await post('rename', { owner: OWNER, id: THEIRS, name: 'mine now.jpg' })).status, 404)
    // and one that is nobody's, and an original outside the caller's own folder
    assert.equal((await download('6f1c2b0a-0000-4000-8000-00000000dead')).status, 404)
    ;(rows[0] as Row).renditions = { original: `${STRANGER}/t/original.webp` }
    assert.equal((await download(ID)).status, 404)
    assert.equal((await post('link', { owner: OWNER, id: ID })).status, 404)
  })
  assert.deepEqual(signed, [], 'nothing signed')
  assert.equal(rows[1]?.display_name, 'theirs.jpg')
})

test('the database or Storage failing is a 502; a file Storage no longer holds is a 404, never a 502 that invites retries', async () => {
  fresh()
  await as({ id: OWNER }, async () => {
    fails.read = { code: 'XX000' }
    assert.equal((await download(ID)).status, 502)
    assert.equal((await post('link', { owner: OWNER, id: ID })).status, 502)
    assert.equal((await post('rename', { owner: OWNER, id: ID, name: 'boats.jpg' })).status, 502)
    delete fails.read
    fails.sign = { name: 'StorageApiError', message: 'boom' }
    assert.equal((await download(ID)).status, 502)
    assert.equal((await post('link', { owner: OWNER, id: ID })).status, 502)
    // storage-js 2.115.0's code for an object that is gone (the canvas route's rule, `frame-guard.test.ts`)
    fails.sign = { code: 'NoSuchKey', name: 'StorageApiError', message: 'Object not found' }
    assert.equal((await download(ID)).status, 404)
    assert.equal((await post('link', { owner: OWNER, id: ID })).status, 404)
  })
})

test('Download: the original, signed for 60 seconds and named as an attachment — the stem and the type it is stored as — to the follower as `{ url }`, to a link as a 303', async () => {
  fresh()
  await as({ id: OWNER }, async () => {
    const answer = await download(ID)
    assert.equal(answer.status, 200)
    assert.deepEqual(await answer.json(), { url: `https://storage.example/object/sign/assets/${OWNER}/f1/original.webp?token=t&download=harbour.webp` })
    assert.deepEqual(signed, [{ object: `${OWNER}/f1/original.webp`, ttl: 60 }])
    const link = await download(ID, { json: false })
    assert.equal(link.status, 303)
    assert.match(link.headers.get('location') ?? '', /&download=harbour\.webp$/)
    // a name a browser would mangle is encoded once
    ;(rows[0] as Row).display_name = 'café boats.jpg'
    assert.match(((await (await download(ID)).json()) as { url: string }).url, /&download=caf%C3%A9%20boats\.webp$/)
  })
})

test('Copy URL: the original, signed for SHARE_LINK_DAYS (R-329), as no attachment', async () => {
  fresh()
  await as({ id: OWNER }, async () => {
    const answer = await post('link', { owner: OWNER, id: ID })
    assert.equal(answer.status, 200)
    assert.deepEqual(await answer.json(), { url: `https://storage.example/object/sign/assets/${OWNER}/f1/original.webp?token=t` })
    assert.deepEqual(signed, [{ object: `${OWNER}/f1/original.webp`, ttl: SHARE_LINK_DAYS * 24 * 60 * 60 }])
    assert.equal(SHARE_LINK_DAYS * 24 * 60 * 60, 604_800, 'the 604800 the walk reads off the token')
    assert.equal((await post('link', { owner: OWNER, id: 'harbour' })).status, 400)
  })
})

test('Rename: `display_name` alone, trimmed, 1 to 255; the tile as it now is — and nothing sent for an empty or overlong name', async () => {
  fresh()
  await as({ id: OWNER }, async () => {
    for (const name of ['', '   ', 'x'.repeat(256)]) assert.equal((await post('rename', { owner: OWNER, id: ID, name })).status, 400, JSON.stringify(name))
    assert.deepEqual(updates, [], 'nothing written')
    const answer = await post('rename', { owner: OWNER, id: ID, name: '  boats.jpg ' })
    assert.equal(answer.status, 200)
    assert.deepEqual(await answer.json(), { asset: { id: ID, display_name: 'boats.jpg', bytes: 310, mime: 'image/webp', hash: HASH } })
    assert.deepEqual(updates, [{ display_name: 'boats.jpg' }], 'the one column its grant allows')
    assert.equal((await post('rename', { owner: OWNER, id: ID, name: 'x'.repeat(255) })).status, 200, 'exactly 255 is a name')
  })
})
