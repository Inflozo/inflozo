import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { NextRequest } from 'next/server.js'

// DW-117, DW-162 — THE THREE FRAME ROUTES, CALLED RATHER THAN READ. Each is a route handler beside its page and outside
// the `(authed)` layout, so its own first line is its only guard; until Story 5.24d the tests read that line back as text.
// Here each `GET` is called with a real `NextRequest`, signed out and signed in.
//
// A TEST THAT REGISTERS A MODULE HOOK (as `history-requests.test.ts` does, for `@/` alone), and why: a route is written for Next's bundler. `next` ships no `exports`
// map, so a bare `next/server` does not resolve under Node (its `server.js` does), and `@/` is tsconfig's alias, not
// Node's. The hook maps exactly those names, and `@/lib/supabase/server` to THIS file, whose `currentUser` the tests set
// — `mock.module` resolves the name first and fails the same way.
let user: { id: string } | null = null
export const currentUser = async () => user
/** STORY 7.29 — the user's own session as the canvas route reads an owner's image through it: `assets` rows answered as RLS does
 *  (the signed-in user's alone), and Storage signing an object (each sign recorded with its life). STORY 8.3 — the signing is the
 *  service role's (`server/asset-io.ts`, DW-437): the session here has no Storage at all, so a route that signed on it would throw */
const ASSETS: Record<string, { user_id: string; renditions: Record<string, string> }> = {}
const signed: { object: string; ttl: number }[] = []
/** (the Review) the failures the route answers: the row's read failing, and the signing failing with Storage's code (`NoSuchKey` is
 *  storage-js 2.115.0's `StorageApiError.code`, the body's `code`, as executed on the wire at Story 2.5) */
const fails: { read?: { code: string }; sign?: { code?: string; message: string } } = {}
export const supabaseServer = async () => ({
  from: (table: string) => {
    assert.equal(table, 'assets')
    const q = {
      select: () => q,
      eq: (_col: string, id: string) => ({
        maybeSingle: async () => {
          if (fails.read) return { data: null, error: fails.read }
          const row = ASSETS[id]
          return { data: row !== undefined && row.user_id === user?.id ? { renditions: row.renditions } : null, error: null }
        },
      }),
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
        return { data: { signedUrl: `https://storage.example/${bucket}/${object}?token=t` }, error: null }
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

const FILES: Record<string, string> = {
  '/app/controls/frame': './app/(app)/app/(authed)/controls/frame/route.ts',
  '/app/style-guide/frame': './app/(app)/app/(authed)/style-guide/frame/route.ts',
  '/app/canvas': './app/(app)/app/(authed)/canvas/route.ts',
}

// imported inside a test, never at the top level: each route imports this file back, and a top-level await on it would
// wait for itself
async function get(address: string, o: { nonce?: boolean } = {}): Promise<Response> {
  const url = new URL(address, 'http://localhost')
  const file = FILES[url.pathname]
  assert.ok(file, `no route file for ${url.pathname}`)
  const { GET } = await import(file)
  return GET(new NextRequest(url, { headers: o.nonce === false ? {} : { 'x-nonce': 'n' } }))
}

const as = async <T>(who: typeof user, run: () => Promise<T>) => {
  user = who
  try {
    return await run()
  } finally {
    user = null
  }
}

test('signed out, every frame route answers 303 to /sign-in', async () => {
  // each route's other branches too — a picture, one design, the variation sheet: the guard stands before all of them
  const asked = [...Object.keys(FILES), '/app/canvas?image=x', '/app/canvas?design=a1%2F1', '/app/controls/frame?image=x', '/app/style-guide/frame?view=variations']
  for (const path of asked) {
    const answer = await get(path)
    assert.equal(answer.status, 303, `${path} answered ${answer.status} to a stranger`)
    assert.ok(answer.headers.get('location')?.endsWith('/sign-in'), `${path} sent a stranger to ${answer.headers.get('location')}`)
  }
})

test('signed in, every frame route answers its document', async () => {
  await as({ id: 'someone' }, async () => {
    for (const path of Object.keys(FILES)) {
      const answer = await get(path)
      assert.equal(answer.status, 200, `${path} answered ${answer.status}`)
      assert.match(answer.headers.get('content-type') ?? '', /^text\/html/, path)
    }
  })
})

test('style-guide/frame serves both views, and refuses a request proxy.ts never stamped with a nonce', async () => {
  await as({ id: 'someone' }, async () => {
    const variations = await get('/app/style-guide/frame?view=variations')
    assert.equal(variations.status, 200)
    assert.match(await variations.text(), /data-variant=/, 'the variations view is not the variation sheet')
    const bare = await get('/app/style-guide/frame', { nonce: false })
    assert.equal(bare.status, 500, 'a document without a nonce would block every card script with no error anywhere')
  })
})

// DW-208 — the canvas route asked about its own caching: a unit row hands `canvasCaching` its `live` explicitly, so only
// a request through the route reaches the default the two routes rely on
test('the canvas route keeps a built document a year in production, and nothing outside it', async () => {
  const env = process.env as Record<string, string | undefined>
  const was = env.NODE_ENV
  // an `undefined` written into process.env is stored as the string "undefined", so an unset value is deleted
  const put = (mode: string | undefined) => (mode === undefined ? delete env.NODE_ENV : (env.NODE_ENV = mode))
  const caching = async (mode: string) => {
    put(mode)
    try {
      return (await as({ id: 'someone' }, () => get('/app/canvas?v=abc123'))).headers.get('cache-control')
    } finally {
      put(was)
    }
  }
  assert.equal(await caching('production'), 'private, max-age=31536000, immutable')
  assert.equal(await caching('development'), 'no-store')
})

// Story 6.2's review — THE ROUTE'S OWN ANSWERS for a pool face and a preset, which no check executed: lose the `?font=`
// branch and every canvas falls back to `serif` behind `font-display: swap` with every other test green
test('the canvas route serves a pool face as woff2, kept a year only under its own hash, and refuses a path, an unknown file and an unknown pack', async () => {
  const { POOL } = await import('@inflozo/library/packs')
  const { fontHref } = await import('./lib/style-pack.ts')
  const file = Object.values(POOL.faces)[0]?.files[0]
  assert.ok(file, 'the pool records no file, so this test proves nothing')
  const env = process.env as Record<string, string | undefined>
  const was = env.NODE_ENV
  env.NODE_ENV = 'production'
  try {
    await as({ id: 'someone' }, async () => {
      const face = await get(fontHref('/app/canvas')(file))
      assert.equal(face.status, 200)
      assert.equal(face.headers.get('content-type'), 'font/woff2')
      assert.equal(face.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(face.headers.get('cache-control'), 'private, max-age=31536000, immutable')
      assert.equal(Buffer.from(await face.arrayBuffer()).subarray(0, 4).toString('latin1'), 'wOF2')
      // no hash, or another file's: served, never kept
      for (const h of ['', '&h=000000000000']) assert.equal((await get(`/app/canvas?font=${file.file}${h}`)).headers.get('cache-control'), 'no-store', h)
      for (const name of ['../x', '..%2F..%2Fpackage.json', 'nope.woff2', '']) assert.equal((await get(`/app/canvas?font=${name}`)).status, 404, name)
      const mono = await get('/app/canvas?pack=mono')
      assert.equal(mono.status, 200)
      assert.notEqual(await mono.text(), await (await get('/app/canvas')).text(), 'Mono was served as Paper')
      assert.equal((await get('/app/canvas?pack=harbor')).status, 404)
    })
  } finally {
    if (was === undefined) delete env.NODE_ENV
    else env.NODE_ENV = was
  }
})

// STORY 7.29 — AN OWNER'S OWN IMAGE ON THE CANVAS (AD-13): its row read on the user's own session, then a 302 to a short-lived signed URL
// of the rendition asked for — the original where none is asked or held — kept by the browser for less than the URL lives; another
// account's id, or none, is the 404 an unknown picture is
test('the canvas route answers an owner\'s image with a 302 to a signed URL of its rendition, the original when w is absent or unknown, and a 404 to anyone else', async () => {
  const ID = '6f1c2b0a-0000-4000-8000-00000000a729'
  ASSETS[ID] = { user_id: 'owner', renditions: { 400: 'owner/h-400.webp', 800: 'owner/h-800.webp', original: 'owner/h.webp' } }
  signed.length = 0
  await as({ id: 'owner' }, async () => {
    const eight = await get(`/app/canvas?image=${ID}&w=800`)
    assert.equal(eight.status, 302)
    assert.equal(eight.headers.get('location'), 'https://storage.example/assets/owner/h-800.webp?token=t')
    const keep = Number(/max-age=(\d+)/.exec(eight.headers.get('cache-control') ?? '')?.[1])
    assert.match(eight.headers.get('cache-control') ?? '', /^private, max-age=\d+$/)
    assert.ok(keep > 0 && keep < (signed[0]?.ttl ?? 0), `the redirect is kept ${keep}s, under the URL's ${signed[0]?.ttl}s`)
    assert.equal(eight.body, null, 'no bytes through the function')
    for (const w of ['', '&w=500', '&w=1600', '&w=original']) {
      const answer = await get(`/app/canvas?image=${ID}${w}`)
      assert.equal(answer.headers.get('location'), 'https://storage.example/assets/owner/h.webp?token=t', w)
    }
  })
  // another account's id, and an id with no row: the unknown picture's 404, and nothing signed
  const before = signed.length
  await as({ id: 'stranger' }, async () => assert.equal((await get(`/app/canvas?image=${ID}&w=800`)).status, 404))
  await as({ id: 'owner' }, async () => assert.equal((await get('/app/canvas?image=6f1c2b0a-0000-4000-8000-00000000dead')).status, 404))
  assert.equal(signed.length, before)
  // STORY 8.3 — a row of the reader's own that names a file outside their folder is signed for nobody: the service role signs, and the
  // folder is what the bucket's policy held before it was dropped
  const ELSEWHERE = '6f1c2b0a-0000-4000-8000-00000000e15e'
  ASSETS[ELSEWHERE] = { user_id: 'owner', renditions: { original: 'stranger/h.webp' } }
  await as({ id: 'owner' }, async () => assert.equal((await get(`/app/canvas?image=${ELSEWHERE}`)).status, 404))
  assert.equal(signed.length, before)
  // signed out, the guard first, as every branch
  assert.equal((await get(`/app/canvas?image=${ID}&w=800`)).status, 303)
  // the control: a pool picture's name is still Orbit Weekly's, served whole, never read as an asset
  await as({ id: 'owner' }, async () => {
    const pool = await get('/app/canvas?image=feature-01')
    assert.equal(pool.status, 200)
    assert.equal(pool.headers.get('content-type'), 'image/svg+xml')
  })
})

// STORY 7.29 (the Review) — THE EDITOR'S OWN ADDRESSES THROUGH THE ROUTE: `ownImages` over the rows `editorData` reads, `canvasAssets`'
// `Picture` built from them, and each address it writes answered by the route with the object of that very width — so the canvas's
// `srcset` never asks for a width the route cannot tell apart (a misspelt `w` would be the original at every width)
test('the canvas\'s own-image addresses (`ownImages` → `canvasAssets`) each reach the route\'s signed object of their own width; a key naming no object, or a row with no original, draws nothing', async () => {
  const { canvasAssets, ownImages } = await import('./lib/canvas.ts')
  const ID = '6f1c2b0a-0000-4000-8000-0000000c4a7a'
  const renditions = { 400: 'owner/c-400.webp', 800: 'owner/c-800.webp', 1600: 'owner/c-1600.webp', original: 'owner/c.webp' }
  ASSETS[ID] = { user_id: 'owner', renditions }
  const HASH = '0123456789abcdef'.repeat(4)
  const images = ownImages([
    { id: ID, renditions: { ...renditions, 2400: null }, w: 2400, hash: HASH },
    { id: '6f1c2b0a-0000-4000-8000-0000000c4a7b', renditions: { 400: 'owner/x-400.webp' }, w: 800, hash: HASH },
    { id: 7, renditions, w: 1, hash: HASH },
    // Story 8.5 — a row with no hash is no image: every address of one carries it
    { id: '6f1c2b0a-0000-4000-8000-0000000c4a7c', renditions, w: 2400, hash: null },
  ])
  assert.deepEqual(images, [{ id: ID, renditions: ['400', '800', '1600', 'original'], w: 2400, hash: HASH }], 'a key naming no object is no candidate; no original, no image')
  const picture = canvasAssets([{ id: 'feature-01' }], images)[ID]
  assert.ok(typeof picture === 'object' && picture !== null)
  assert.deepEqual(picture.set.map((c) => c.w), [400, 800, 1600, 2400], 'the theme\'s widths, ascending, the original at its own')
  // Story 8.5 — every address carries the image's hash, so a replaced file is a new address and no kept redirect shows the old one
  assert.equal(picture.src, `canvas?image=${ID}&hash=0123456789abcdef`)
  assert.ok(picture.set.every((c) => c.url.endsWith('&hash=0123456789abcdef')), picture.set.map((c) => c.url).join(' '))
  const replaced = canvasAssets([], ownImages([{ id: ID, renditions, w: 2400, hash: 'fedcba9876543210'.repeat(4) }]))[ID]
  assert.ok(typeof replaced === 'object' && replaced !== null && replaced.src !== picture.src, 'a new hash, a new address')
  const want: Record<number, string> = { 400: renditions[400], 800: renditions[800], 1600: renditions[1600], 2400: renditions.original }
  signed.length = 0
  await as({ id: 'owner' }, async () => {
    assert.equal((await get(`/app/${picture.src}`)).headers.get('location'), `https://storage.example/assets/${renditions.original}?token=t`, 'src is the original')
    for (const c of picture.set) {
      const answer = await get(`/app/${c.url}`)
      assert.equal(answer.status, 302, c.url)
      assert.equal(answer.headers.get('location'), `https://storage.example/assets/${want[c.w]}?token=t`, `${c.w}w`)
    }
  })
  // the control: the pool's picture keeps its own address
  assert.equal(canvasAssets([{ id: 'feature-01' }], images)['feature-01'], 'canvas?image=feature-01')
})

test('the canvas route\'s own-image failures: the row\'s read failing is a 502, a rendition gone from Storage a 404 (never a 502 that invites retries), any other signing failure a 502 — each kept by nobody', async () => {
  const ID = '6f1c2b0a-0000-4000-8000-0000000fa11e'
  ASSETS[ID] = { user_id: 'owner', renditions: { original: 'owner/f.webp' } }
  try {
    await as({ id: 'owner' }, async () => {
      fails.read = { code: 'XX000' }
      const read = await get(`/app/canvas?image=${ID}`)
      assert.equal(read.status, 502)
      assert.equal(read.headers.get('cache-control'), 'no-store')
      delete fails.read
      fails.sign = { code: 'NoSuchKey', message: 'Object not found' }
      const gone = await get(`/app/canvas?image=${ID}`)
      assert.equal(gone.status, 404)
      assert.equal(gone.headers.get('cache-control'), 'no-store')
      fails.sign = { message: 'fetch failed' }
      const down = await get(`/app/canvas?image=${ID}`)
      assert.equal(down.status, 502)
      assert.equal(down.headers.get('location'), null)
      delete fails.sign
      // the control: the same image, signed, is the 302
      assert.equal((await get(`/app/canvas?image=${ID}`)).status, 302)
    })
  } finally {
    delete fails.read
    delete fails.sign
  }
})
