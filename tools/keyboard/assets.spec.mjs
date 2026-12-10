// Story 8.1's Review — THE IMAGE LIBRARY IN A BROWSER, ON EVERY PUSH, in the keyboard gate's own run (`pnpm keyboard`).
//
// `assets.test.ts`, `svg-clean.test.ts` and `asset-upload.test.ts` hold the rules and have no canvas; `run-verify-assets.mjs` has
// everything and is run by hand. CI publishes on every push, so what is here is what must not break unseen between two walks: the
// files the browser really makes, with its own encoder and with Safari's stand-in, and the queue when the connection goes.
//
// Supabase is stood in for: `serve` answers the upload route and the signed links, and keeps what it was sent. WHAT IT CANNOT PROVE
// is the walk's — Storage, the row, and the content-security policy, which `next dev` relaxes.
//
// Story 8.2 adds the library's search, filter and sort, and the editor's Image Picker, in the real editor (`harness/editor`, whose
// fixture section holds a picture). No section of a real project does before Story 9.1a, so this is the only place the two meet.
//
// Story 8.4 adds where an image is used and its delete: S10a's chip and ⋯, S10c's window in each of its states, this browser's own
// unsaved copy read from IndexedDB, and an open editor letting go of an image deleted elsewhere. `serve` answers `assets/usage` from
// `using` (and `known`, for the projects this browser names) and `assets/delete` with the space; the real ones are
// `asset-usage.test.ts`' and the walk's.
//
// Story 8.3 adds the image space: the meter, the refusals and the full library, every row of its matrix a browser can show. `serve`
// keeps the space as the server would (`room`), and each file that lands weighs `weighs`; the two checks it makes are the server's,
// stood in for, so what is held here is what the page does with their answers. The real checks are `asset-upload.test.ts`' and the walk's.
//
// Story 8.5 adds S10d, an image's details, in each of its states: its facts, where it is used, rename, Download, Copy URL and Replace file
// with every answer they can get, and an open editor learning a replace and a rename. `serve` answers `assets/rename`, `assets/link` and
// `assets/download` (each signed URL at `/signed/…`, an attachment), and a replace through the upload's own route, as the server would:
// `same` for the image's own hash, `already` for another's, 413 with what it adds, and the library's row moved on `done`. The real ones
// are `asset-upload.test.ts`', `asset-details.test.ts`' and the walk's.

import { expect, test } from '@playwright/test'

const { ASSET_WORDS: W, bytesLabel, dayLabel, noneFound, objectNames, SHARE_LINK_DAYS, spaceLabel } = await import(new URL('../../apps/web/lib/assets.ts', import.meta.url).href)
const { SIGNED_WORDS } = await import(new URL('../../apps/web/lib/signed-download.ts', import.meta.url).href)
const AXE = (await import('node:module')).createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const { roomLeft, storageBytes, storageSentence } = await import(new URL('../../apps/web/lib/plan.ts', import.meta.url).href)
const { CLEAR_SEARCH } = await import(new URL('../../apps/web/lib/projects.ts', import.meta.url).href)
const HARNESS = '/app/harness/assets'
const EDITOR = '/app/harness/editor'

/** What stands in for the server: `sent` is every file that reached "Storage", `calls` every call of the route, and `answer` what each
 *  is told — null for yes, a status, or 0 for no connection at all — after `held`, where there is one. `library` is what the list route
 *  answers, newest first, `lists` what it was asked for and `owners` by whom, and `already` the image every file turns out to be */
async function serve(page) {
  const world = { sent: [], calls: [], library: [], lists: [], owners: new Set(), answer: () => null, room: null, weighs: MB, using: {}, known: {}, usages: [], deletes: [], renames: [], links: [], downloads: [] }
  const told = (at, route) => {
    const status = world.answer(at)
    if (status === null) return null
    if (status === 413) return route.fulfill({ status, json: { room: world.room } })
    return status === 0 ? route.abort('internetdisconnected') : route.fulfill({ status, body: '' })
  }
  await page.route(/\/canvas\?image=[0-9a-f]{8}-/, (route) => route.fulfill({ status: 404, body: '' }))
  await page.route((url) => url.pathname === HARNESS, async (route) => {
    await world.held?.('page')
    return told('page', route) ?? route.fallback()
  })
  await page.route('**/app/assets/upload', async (route) => {
    const call = route.request().postDataJSON()
    world.calls.push(call)
    const id = call.id ?? `00000000-0000-4000-8000-${String(world.calls.length).padStart(12, '0')}`
    await world.held?.(call.intent)
    // Story 8.5 — a replace names its image: gone is a 404, its own file `same`, and it needs room only for what it adds
    const replaced = call.replaces === undefined ? null : world.library.find((i) => i.id === call.replaces)
    if (replaced === undefined) return route.fulfill({ status: 404, body: '' })
    if (replaced && call.intent === 'sign' && replaced.hash === call.hash) return route.fulfill({ json: { same: replaced } })
    if (world.already && call.intent === 'sign') return route.fulfill({ json: { already: world.already } })
    const refused = told(call.intent, route)
    if (refused) return refused
    if (replaced) {
      const more = (call.intent === 'sign' ? call.bytes : world.weighs) - (replaced.stored ?? 0)
      if (world.room !== null && more > roomLeft(world.room)) return route.fulfill({ status: 413, json: { room: world.room, more } })
      if (call.intent === 'done') {
        Object.assign(replaced, { hash: call.hash, mime: call.mime, w: call.w, h: call.h, bytes: 240 * 1024, stored: world.weighs, replaced_at: new Date().toISOString(), source_mime: call.from?.mime ?? null, source_bytes: call.from?.bytes ?? null })
        if (world.room !== null) world.room = { ...world.room, used: world.room.used + more }
        return route.fulfill({ json: { asset: { id: replaced.id, display_name: replaced.display_name, bytes: replaced.bytes, mime: replaced.mime, hash: replaced.hash }, ...(world.room && { room: world.room }) } })
      }
      return route.fulfill({ json: { id, uploads: Object.keys(objectNames(call.mime, call.w)).map((key) => ({ key, url: `${new URL(page.url()).origin}/stand-in/${key}` })) } })
    }
    // the server's first check, and its second, which a file passes by what it weighs here
    if (world.room !== null && (call.intent === 'sign' ? call.bytes : world.weighs) > roomLeft(world.room)) return route.fulfill({ status: 413, json: { room: world.room } })
    if (call.intent === 'done') world.library.unshift({ ...image(id, call.name, call.hash), mime: call.mime, w: call.w })
    if (call.intent === 'done' && world.room !== null) world.room = { ...world.room, used: world.room.used + world.weighs }
    return route.fulfill({
      json: call.intent === 'done'
        ? { asset: { id, display_name: call.name, bytes: 1000, mime: call.mime, hash: call.hash }, ...(world.room && { room: world.room }) }
        : { id, uploads: Object.keys(objectNames(call.mime, call.w)).map((key) => ({ key, url: `${new URL(page.url()).origin}/stand-in/${key}` })) },
    })
  })
  await page.route('**/app/assets/list**', async (route) => {
    const asked = new URL(route.request().url()).searchParams
    world.lists.push(asked.get('ids') ?? 'all')
    world.owners.add(asked.get('owner'))
    await world.held?.('list')
    const ids = asked.get('ids')?.split(',')
    return told('list', route) ?? route.fulfill({ json: { images: world.library.filter((i) => ids?.includes(i.id) ?? true) } })
  })
  // Story 8.4 — where an image is used, and its delete
  await page.route('**/app/assets/usage**', async (route) => {
    const asked = new URL(route.request().url()).searchParams
    world.usages.push({ id: asked.get('id'), also: asked.get('also')?.split(',') ?? [], owner: asked.get('owner') })
    await world.held?.('usage')
    const listed = [...(world.using[asked.get('id')] ?? [])]
    for (const also of asked.get('also')?.split(',') ?? []) if (world.known[also] && !listed.some((p) => p.id === also)) listed.push({ ...world.known[also], sections: [] })
    listed.sort((a, b) => a.name.localeCompare(b.name))
    return told('usage', route) ?? route.fulfill({ json: { projects: listed } })
  })
  await page.route('**/app/assets/delete', async (route) => {
    world.deletes.push(route.request().postDataJSON())
    await world.held?.('delete')
    return told('delete', route) ?? route.fulfill({ json: world.room === null ? {} : { room: world.room } })
  })
  // Story 8.5 — S10d's three: a rename moves the library's row, and Copy URL's and Download's signed URLs are an attachment at `/signed/`
  await page.route('**/app/assets/rename', async (route) => {
    const call = route.request().postDataJSON()
    world.renames.push(call)
    await world.held?.('rename')
    const refused = told('rename', route)
    if (refused) return refused
    const row = world.library.find((i) => i.id === call.id)
    if (row === undefined) return route.fulfill({ status: 404, body: '' })
    row.display_name = call.name.trim()
    return route.fulfill({ json: { asset: { id: row.id, display_name: row.display_name, bytes: row.bytes, mime: row.mime, hash: row.hash } } })
  })
  await page.route('**/app/assets/link', async (route) => {
    const call = route.request().postDataJSON()
    world.links.push(call)
    await world.held?.('link')
    return told('link', route) ?? route.fulfill({ json: { url: `${new URL(page.url()).origin}/signed/${call.id}?token=seven-days` } })
  })
  await page.route('**/app/assets/download?**', async (route) => {
    const asked = new URL(route.request().url()).searchParams
    world.downloads.push({ owner: asked.get('owner'), id: asked.get('id'), accept: route.request().headers().accept })
    await world.held?.('download')
    return told('download', route) ?? route.fulfill({ json: { url: `${new URL(page.url()).origin}/signed/${asked.get('id')}?token=t&download=harbour.webp` } })
  })
  await page.route('**/signed/**', (route) => route.fulfill({ body: 'the original', headers: { 'content-type': 'image/webp', 'content-disposition': 'attachment; filename="harbour.webp"' } }))
  await page.route('**/stand-in/**', (route) => {
    world.sent.push({ key: route.request().url().split('/').at(-1), type: route.request().headers()['content-type'], body: route.request().postDataBuffer() })
    return told('put', route) ?? route.fulfill({ status: 200, body: '' })
  })
  return world
}

const MB = 1024 * 1024

/** an image of the library, as the list route answers one */
const image = (id, display_name, hash = id.slice(-2).repeat(32)) => ({ id, display_name, bytes: 1000, mime: display_name.endsWith('.svg') ? 'image/svg+xml' : 'image/webp', hash, w: 900, renditions: ['original'] })

const open = async (page, query = '') => {
  await page.goto(`${HARNESS}${query}`)
  await page.waitForFunction(() => Object.keys(document.querySelector('#asset-files') ?? {}).some((k) => k.startsWith('__react')))
}

/** A picture the browser makes: photographic enough that the encoder's quality shows in its weight, or see-through */
const picture = (page, { w = 1200, h = 900, type = 'image/jpeg', see = false, seed = 1 } = {}) =>
  page.evaluate(async ({ w, h, type, see, seed }) => {
    const c = new OffscreenCanvas(w, h)
    const x = c.getContext('2d')
    let n = seed
    const next = () => (n = (n * 16807) % 2147483647) / 2147483647
    if (!see) for (let i = 0; i < (w * h) / 40; i += 1) { x.fillStyle = `hsl(${next() * 360},60%,50%)`; x.fillRect(next() * w, next() * h, 5, 5) }
    x.fillStyle = '#f00'
    x.fillRect(0, 0, w / 4, h / 4)
    return [...new Uint8Array(await (await c.convertToBlob({ type, quality: 0.9 })).arrayBuffer())]
  }, { w, h, type, see, seed }).then((bytes) => Buffer.from(bytes))

const choose = (page, ...files) => page.locator('#asset-files').setInputFiles(files.map(([name, buffer, mimeType = 'image/jpeg']) => ({ name, buffer, mimeType })))
const lines = (page) => page.locator('ul[aria-label="Uploads"] li')
const tiles = (page) => page.locator('ul[aria-label="Images"] li')
const toast = (page) => page.locator('[role="status"]', { has: page.getByRole('button', { name: W.view }) })

/** A stored file, decoded: its size, and how see-through its far corner is */
const read = (page, body) =>
  page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/webp' }))
    const x = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')
    x.drawImage(bitmap, 0, 0)
    return { w: bitmap.width, h: bitmap.height, far: x.getImageData(bitmap.width - 2, bitmap.height - 2, 1, 1).data[3] }
  }, [...body])

/** toBlob as Safari has it: asked for a WebP, it answers a PNG and no error */
const SAFARI = () => {
  const was = HTMLCanvasElement.prototype.toBlob
  HTMLCanvasElement.prototype.toBlob = function (made) { was.call(this, made, 'image/png') }
}


/** Story 9.1a (DW-441) — the tab LEFT and looked at again: hidden, then visible, as the browser says it when a tab is switched
 *  away from and back. The editor looks at its images once per such return, and never on a bare focus (a move between the canvas
 *  frame and the panel), which `returnToTab`'s callers hold as the control. */
const returnToTab = (page) => page.evaluate(() => {
  const say = (state) => {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }
  say('hidden')
  say('visible')
})

test('every file sent is a WebP of its size — by the browser’s own encoder, and by Safari’s — and the two weigh alike', async ({ browser }) => {
  // the fallback's first load compiles the worker under `next dev`
  test.setTimeout(120_000)
  const weight = {}
  for (const safari of [false, true]) {
    const context = await browser.newContext()
    if (safari) await context.addInitScript(SAFARI)
    const page = await context.newPage()
    const world = await serve(page)
    await open(page)
    const [photo, see] = [await picture(page), await picture(page, { w: 600, h: 300, type: 'image/png', see: true })]
    await choose(page, ['photo.jpg', photo], ['see.png', see, 'image/png'])
    await expect(toast(page)).toBeVisible({ timeout: 60_000 })
    for (const { type, body } of world.sent) {
      expect(type).toBe('image/webp')
      expect([body.toString('latin1', 0, 4), body.toString('latin1', 8, 12)]).toEqual(['RIFF', 'WEBP'])
    }
    const made = []
    for (const { key, body } of world.sent) made.push([key, ...Object.values(await read(page, body))].join(' '))
    // a photo of 1200 and its two widths, then a see-through 600 and its one
    expect(made.slice(0, 3).sort()).toEqual(['400 400 300 255', '800 800 600 255', 'original 1200 900 255'])
    expect(made.slice(3).sort()).toEqual(['400 400 200 0', 'original 600 300 0'])
    expect(await tiles(page).count()).toBe(2)
    weight[safari ? 'safari' : 'own'] = world.sent.find((s) => s.key === 'original').body.length
    await context.close()
  }
  // libwebp takes its quality from 0 to 100 and the canvas from 0 to 1: the one read as the other is a smear, of the right size
  expect(weight.safari / weight.own, JSON.stringify(weight)).toBeGreaterThan(0.5)
  expect(weight.safari / weight.own, JSON.stringify(weight)).toBeLessThan(2)
})

test('the connection goes part-way: the page stays, with every failed file and its Try again — which may fail, and may be pressed, again', async ({ page }) => {
  const world = await serve(page)
  await open(page)
  const files = [await picture(page, { w: 300, h: 200 }), await picture(page, { w: 300, h: 200, seed: 2 })]
  await page.evaluate(() => (window.here = true))
  // the first lands, and from then on nothing answers, the page's own address included
  let gone = false
  world.answer = (at) => {
    if (gone) return 0
    gone = at === 'done'
    return null
  }
  await choose(page, ['one.jpg', files[0]], ['two.jpg', files[1]])
  await expect(lines(page)).toHaveText([new RegExp(W.failed('two.jpg'))])
  await expect(toast(page)).toBeVisible()
  // long enough for a page that was going to leave to have left
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => window.here === true), 'the same page, never loaded again').toBe(true)
  const again = lines(page).getByRole('button', { name: W.tryAgain, exact: true })
  const press = async () => {
    const calls = world.calls.length
    await again.press('Enter')
    await expect.poll(() => world.calls.length).toBeGreaterThan(calls)
  }
  await press()
  await expect(again, 'failed again, its button is there again').toBeVisible()
  // an upload the server will not take is the same line, and the same button
  world.answer = (at) => (at === 'done' ? 409 : null)
  await press()
  await expect.poll(() => world.calls.at(-1).intent).toBe('done')
  await expect(again).toBeVisible()
  world.answer = () => null
  await press()
  await expect(lines(page)).toHaveCount(0)
  await expect(tiles(page)).toHaveCount(2)
})

test('the first image takes Choose files off the page, and the keyboard’s place goes to the image', async ({ page }) => {
  await serve(page)
  await open(page)
  await page.getByRole('button', { name: W.choose }).focus()
  await choose(page, ['one.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(tiles(page)).toHaveCount(1)
  await expect(tiles(page).first().locator(':scope > button')).toBeFocused()
})

test('a library that could not be read is never drawn as an empty one', async ({ page }) => {
  await serve(page)
  await open(page)
  await expect(page.getByText(W.drop), 'the control: an empty one is the drop zone').toBeVisible()
  await open(page, '?read=failed')
  await expect(page.getByText('load your images')).toBeVisible()
  await expect(page.getByText(W.drop)).toHaveCount(0)
})

/* ───────── STORY 8.2 — finding one: the page, with the harness's six images. */

const ALL = ['img10.jpg', 'old-logo.png', 'Hero-shot.jpg', 'mark.svg', 'img2.jpg', 'a hero.webp']
const withImages = (page) => page.setExtraHTTPHeaders({ 'x-inflozo-harness-images': 'on' })
const shown = (page) => tiles(page).evaluateAll((all) => all.map((li) => li.querySelector('span').textContent))
const field = (page) => page.locator('#q')
const pill = (page, name) => page.locator('[role="group"] button', { hasText: name })
async function search(page, words) {
  await page.keyboard.press('ControlOrMeta+k')
  await expect(field(page)).toBeFocused()
  await field(page).fill(words)
  await page.keyboard.press('Enter')
}
/** Everything the page asks for from now on but its pictures, which a tile drawn again may ask for again */
function asking(page) {
  const asked = []
  page.on('request', (r) => r.resourceType() !== 'image' && asked.push(`${r.method()} ${r.url()}`))
  return asked
}

test('the search: on Enter, in the address, in any case, gone Back to and reloaded — and it asks the server for nothing', async ({ page }) => {
  await serve(page)
  await withImages(page)
  await open(page)
  await expect.poll(() => shown(page)).toEqual(ALL)
  await page.waitForLoadState('networkidle')
  const asked = asking(page)
  await search(page, 'HERO')
  await expect.poll(() => shown(page)).toEqual(['Hero-shot.jpg', 'a hero.webp'])
  await expect(page).toHaveURL(/\?q=HERO$/)
  await expect(page.locator('#assets-count')).toHaveText(W.found(2))
  await expect(field(page), 'the keyboard’s place is kept').toBeFocused()
  await search(page, 'zebra')
  await expect(page.locator('main')).toContainText(noneFound('zebra', 'all'))
  await expect(tiles(page)).toHaveCount(0)
  await page.goBack()
  await expect.poll(() => shown(page)).toEqual(['Hero-shot.jpg', 'a hero.webp'])
  await expect(field(page)).toHaveValue('HERO')
  await page.goForward()
  await page.getByRole('button', { name: CLEAR_SEARCH }).press('Enter')
  await expect.poll(() => shown(page)).toEqual(ALL)
  await expect(page).toHaveURL(new RegExp(`${HARNESS}$`))
  await expect(field(page)).toHaveValue('')
  expect(asked).toEqual([])
  await page.goBack()
  await page.goBack()
  await expect(field(page)).toHaveValue('HERO')
  await page.reload()
  await expect.poll(() => shown(page)).toEqual(['Hero-shot.jpg', 'a hero.webp'])
  // a phone has the field only while it is open
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  const phone = page.locator('#q-mobile')
  await expect(phone).toHaveValue('HERO')
  await page.waitForFunction(() => Object.keys(document.querySelector('#asset-files') ?? {}).some((k) => k.startsWith('__react')))
  // and the page settled: Next takes over `history.pushState` in an effect AFTER hydration, and a press before it moves the address
  // and not the list. Red on CI's cold start at 8.3's Dev and once on this computer (the field closed, the list unchanged; forced under a
  // throttled CPU, the address had cleared): a script on a cold `next dev` presses inside that gap (Story 8.3's Review)
  await page.evaluate(() => new Promise((settled) => requestIdleCallback(() => settled(), { timeout: 20_000 })))
  await page.getByRole('button', { name: W.search }).press('Enter')
  await expect(phone).toHaveCount(0)
  await expect.poll(() => shown(page)).toEqual(ALL)
  await page.goBack()
  await expect(phone).toHaveValue('HERO')
})

test('the search with the connection gone, and a file that failed on the page: it works, and the page and the line stay', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  const file = await picture(page, { w: 300, h: 200 })
  await page.evaluate(() => (window.here = true))
  world.answer = () => 0
  await page.context().setOffline(true)
  await choose(page, ['one.jpg', file])
  await expect(lines(page)).toHaveText([new RegExp(W.failed('one.jpg'))])
  await search(page, 'img')
  await expect.poll(() => shown(page)).toEqual(['img10.jpg', 'img2.jpg'])
  await search(page, '')
  await page.goBack()
  await expect.poll(() => shown(page)).toEqual(['img10.jpg', 'img2.jpg'])
  // long enough for a page that was going to leave to have left
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => window.here === true), 'the same page, never loaded again').toBe(true)
  await expect(lines(page)).toHaveCount(1)
})

test('the filter and the sort, with the search: they combine, and All counts the whole library', async ({ page }) => {
  await serve(page)
  await withImages(page)
  await open(page)
  await pill(page, 'Logos').press('Enter')
  await expect.poll(() => shown(page)).toEqual(['old-logo.png', 'mark.svg'])
  await expect(page.locator('#assets-count')).toHaveText(W.found(2))
  await expect(pill(page, 'Logos')).toHaveAttribute('aria-pressed', 'true')
  await expect(pill(page, 'All')).toHaveText(W.type('all', ALL.length))
  await pill(page, 'Photos').press('Enter')
  await expect.poll(() => shown(page)).toEqual(['img10.jpg', 'Hero-shot.jpg', 'img2.jpg', 'a hero.webp'])
  const sort = async (name) => {
    await page.locator('#assets-sort').press('Enter')
    const rows = page.locator('#assets-sort-menu button')
    await expect(page.locator('#assets-sort-menu button[aria-current="true"]')).toBeFocused()
    await page.keyboard.press('Home')
    for (let n = 0; n < 3 && !(await rows.filter({ hasText: name }).evaluate((el) => el === document.activeElement)); n += 1) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('#assets-sort')).toBeFocused()
    await expect(page.locator('#assets-sort')).toHaveAttribute('aria-label', `${W.sort}: ${name}`)
  }
  await sort('Name')
  await expect.poll(() => shown(page)).toEqual(['a hero.webp', 'Hero-shot.jpg', 'img2.jpg', 'img10.jpg'])
  await sort('Size')
  await expect.poll(() => shown(page)).toEqual(['Hero-shot.jpg', 'img2.jpg', 'img10.jpg', 'a hero.webp'])
  await search(page, 'img')
  await expect.poll(() => shown(page)).toEqual(['img2.jpg', 'img10.jpg'])
  await pill(page, 'Logos').press('Enter')
  await expect(page.locator('main')).toContainText(noneFound('img', 'logos'))
  await expect(pill(page, 'All')).toHaveText(W.type('all', ALL.length))
})

test('an upload a search or a filter hides has no tile, and View takes them off and goes to it; the keyboard’s place goes to the heading', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await search(page, 'o')
  await pill(page, 'Logos').press('Enter')
  await choose(page, ['harbour.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(toast(page)).toBeVisible()
  expect(await shown(page)).toEqual(['old-logo.png'])
  await toast(page).getByRole('button', { name: W.view }).press('Enter')
  await expect.poll(() => shown(page)).toEqual(['harbour.jpg', ...ALL])
  await expect(page).toHaveURL(new RegExp(`${HARNESS}$`))
  await expect(pill(page, 'All')).toHaveAttribute('aria-pressed', 'true')
  // Story 8.5 — and its details open over it; closed, the keyboard's place is the image
  await expect(details(page)).toHaveAccessibleName(W.details('harbour.jpg'))
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(0)
  await expect(tiles(page).first().locator(':scope > button')).toBeFocused()
  // …and one tried again while it is hidden, whose button goes as it lands
  await pill(page, 'Logos').press('Enter')
  world.answer = (at) => (at === 'done' ? 409 : null)
  await choose(page, ['quay.jpg', await picture(page, { w: 300, h: 200, seed: 2 })])
  const again = lines(page).getByRole('button', { name: W.tryAgain, exact: true })
  await expect(again).toBeVisible()
  world.answer = () => null
  await again.press('Enter')
  await expect(lines(page)).toHaveCount(0)
  await expect(page.locator('#assets-heading')).toBeFocused()
})

test('nothing uploaded, or nothing read: no filter and no sort', async ({ page }) => {
  await serve(page)
  await withImages(page)
  await open(page)
  await expect(pill(page, 'Logos'), 'the control').toBeVisible()
  await open(page, '?read=failed')
  await expect(page.getByText('load your images')).toBeVisible()
  await expect(page.locator('#assets-sort, main [role="group"]')).toHaveCount(0)
  await page.setExtraHTTPHeaders({})
  await open(page, '?q=hero')
  await expect(page.getByText(W.drop)).toBeVisible()
  await expect(page.locator('#assets-sort, main [role="group"]')).toHaveCount(0)
  // …and a filter that finds nothing, with no search to clear
  await open(page)
  await choose(page, ['one.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(tiles(page)).toHaveCount(1)
  await pill(page, 'Logos').press('Enter')
  await expect(page.locator('main')).toContainText(noneFound('', 'logos'))
  await expect(page.getByRole('button', { name: CLEAR_SEARCH })).toHaveCount(0)
})

test('Sites’ search, on a phone, which is a navigation: its button closes it at once, before the server has answered, and the search gone back to opens it', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-images': 'on', 'x-inflozo-harness-path': '/sites' })
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '?q=hero')
  const phone = page.locator('#q-mobile')
  const button = page.getByRole('button', { name: 'Search sites' })
  await expect(phone).toHaveValue('hero')
  let let_go = null
  world.held = (at) => (at === 'page' ? new Promise((go) => (let_go = go)) : null)
  await button.press('Enter')
  await expect(phone).toHaveCount(0)
  await expect.poll(() => let_go, 'the control: the server is being asked').not.toBeNull()
  await expect(page, 'and has not answered').toHaveURL(/q=hero/)
  world.held = null
  let_go()
  await expect(page).toHaveURL(new RegExp(`${HARNESS}$`))
  await expect(phone).toHaveCount(0)
  await button.press('Enter')
  await expect(phone).toBeFocused()
  await page.keyboard.type('img')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/q=img$/)
  await page.goBack()
  await expect(phone).toHaveValue('')
  await button.press('Enter')
  await expect(phone).toHaveCount(0)
  await page.goForward()
  await expect(phone).toHaveValue('img')
})

/* ───────── STORY 8.2 — the editor's Image Picker. */

const ID = (n) => `00000000-0000-4000-8000-00000000e00${n}`
const library = () => [image(ID(1), 'harbour.jpg'), image(ID(2), 'hero.jpg'), image(ID(3), 'mark.svg')]
const canvas = (page) => page.frameLocator('iframe[title$="canvas"]')
/** the picture the canvas draws, by the id in its address; null for none */
const drawn = (page) => canvas(page).locator('#canvas').evaluate((c) => c.querySelector('.cx__picture')?.getAttribute('src')?.split('image=')[1]?.split('&')[0] ?? null)
/** …and the hash its address carries (Story 8.5) */
const drawnHash = (page) => canvas(page).locator('#canvas').evaluate((c) => new URLSearchParams(c.querySelector('.cx__picture')?.getAttribute('src')?.split('?')[1] ?? '').get('hash'))
const trigger = (page) => page.locator('#editor-controls button[id$="-prop-picture"]')
const rowSays = async (page) => (await trigger(page).locator('..').innerText()).split('\n').map((t) => t.trim()).filter(Boolean)
const dialog = (page) => page.locator(`[role="dialog"][aria-label="${W.images}"]:popover-open`)
const cells = (page) => dialog(page).locator('[data-cell]')
/** the canvas route's own address, as a tile and the row ask it for a picture */
const thumb = (id) => `/app/harness/canvas?image=${id}&w=400&hash=${id.slice(-2).repeat(8)}`
const names = (page) => cells(page).evaluateAll((all) => all.map((b) => b.title))

/** The editor, on the fixture section that holds a picture, its Content open */
async function openEditor(page) {
  await page.goto(EDITOR)
  await onPicture(page)
}
const painted = (page) => expect(canvas(page).locator('.cx').first()).toBeVisible({ timeout: 30_000 })
async function onPicture(page) {
  await painted(page)
  await page.locator('[data-layer-row]').last().focus()
  await page.keyboard.press('Enter')
  const group = page.locator('#editor-controls button[id$="-group-content"]')
  await group.press('Enter')
  await expect(trigger(page)).toBeVisible()
}
async function openPicker(page) {
  await trigger(page).press('Enter')
  await expect(dialog(page).getByRole('searchbox')).toBeFocused()
}

test('the picker: the customer’s own images, searched and walked by the keyboard; one chosen is drawn at once, and one undo takes it back', async ({ page }) => {
  const world = await serve(page)
  world.library = library()
  await openEditor(page)
  expect(await drawn(page)).toBe('feature-03')
  expect(await rowSays(page)).toEqual([W.sample, '1 KB · SVG', W.replace])
  // typing into the section, and picking another, reads nothing: no doc names an image and no picker has opened
  await page.locator('#editor-controls').getByRole('textbox', { name: 'Eyebrow' }).fill('Seen')
  await expect(canvas(page).locator('.cx__eyebrow')).toHaveText('Seen')
  expect(world.lists).toEqual([])

  await openPicker(page)
  await expect.poll(() => names(page)).toEqual(['harbour.jpg', 'hero.jpg', 'mark.svg'])
  expect([...world.owners], 'the page says whose library it wants').toEqual(['harness'])
  expect(await cells(page).first().locator('img').getAttribute('src')).toBe(thumb(ID(1)))
  await page.keyboard.type('H')
  await expect.poll(() => names(page)).toEqual(['harbour.jpg', 'hero.jpg'])
  await page.keyboard.type('zz')
  await expect(dialog(page)).toContainText(noneFound('Hzz', 'all'))
  await dialog(page).getByRole('button', { name: CLEAR_SEARCH }).press('Enter')
  await expect(dialog(page).getByRole('searchbox')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(cells(page).nth(0)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(trigger(page)).toBeFocused()
  await expect(page.locator(`[role="dialog"][aria-label="${W.images}"] *`), 'closed, it is not drawn').toHaveCount(0)

  await openPicker(page)
  await expect(cells(page)).toHaveCount(3)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toHaveCount(0)
  await expect.poll(() => drawn(page)).toBe(ID(2))
  expect(await rowSays(page)).toEqual(['hero.jpg', '1 KB · WebP', W.replace])
  expect(await trigger(page).locator('..').locator('img').getAttribute('src')).toBe(thumb(ID(2)))
  await expect(trigger(page)).toBeFocused()
  expect(world.lists.every((l) => l === 'all'), 'one the picker told of is not asked for').toBe(true)
  await page.keyboard.press('ControlOrMeta+z')
  await expect.poll(() => drawn(page)).toBe('feature-03')
  await page.keyboard.press('ControlOrMeta+Shift+z')
  await expect.poll(() => drawn(page)).toBe(ID(2))

  // uploaded in another tab meanwhile
  world.library.unshift(image(ID(4), 'late.jpg'))
  await openPicker(page)
  await expect.poll(() => names(page)).toEqual(['late.jpg', 'harbour.jpg', 'hero.jpg', 'mark.svg'])
  await dialog(page).getByRole('button', { name: W.remove }).press('Enter')
  await expect.poll(() => drawn(page)).toBe(null)
  expect(await rowSays(page)).toEqual([W.noImage, '—', W.chooseOne])
  await expect(trigger(page)).toHaveAttribute('aria-label', `${W.chooseOne} Picture`)
  await openPicker(page)
  await expect(dialog(page).getByRole('button', { name: W.remove }), 'nothing to remove').toHaveCount(0)
})

test('the picker while its images are read, and where they cannot be', async ({ page }) => {
  const world = await serve(page)
  let let_go
  world.held = (at) => (at === 'list' ? new Promise((go) => (let_go = go)) : null)
  await openEditor(page)
  await openPicker(page)
  await expect(dialog(page).locator('[data-outline] > *').first()).toBeVisible()
  world.held = null
  let_go()
  await expect(dialog(page)).toContainText(W.none)
  await expect(dialog(page)).toContainText(W.dropOne)
  for (const [status, words] of [[502, W.unread], [401, W.unseen], [0, W.unread]]) {
    world.answer = (at) => (at === 'list' ? status : null)
    await page.keyboard.press('Escape')
    await openPicker(page)
    await expect(dialog(page).getByRole('alert')).toHaveText(words)
  }
  // what it read last is shown meanwhile, and where it cannot be read again
  world.answer = () => null
  world.library = library()
  const reopen = async () => {
    await page.keyboard.press('Escape')
    await openPicker(page)
  }
  await reopen()
  await expect(cells(page)).toHaveCount(3)
  world.held = (at) => (at === 'list' ? new Promise((go) => (let_go = go)) : null)
  world.answer = (at) => (at === 'list' ? 502 : null)
  await reopen()
  await expect(cells(page)).toHaveCount(3)
  await expect(dialog(page).locator('[data-outline]')).toHaveCount(0)
  await expect(dialog(page).getByRole('alert'), 'the control: it is still being read').toHaveCount(0)
  world.held = null
  let_go()
  await expect(dialog(page).getByRole('alert')).toHaveText(W.unread)
  await expect(cells(page)).toHaveCount(3)
})

test('a library that could not be read is never searched: what this tab uploaded is there, and no more is said of the rest', async ({ page }) => {
  const world = await serve(page)
  world.answer = (at) => (at === 'list' ? 502 : null)
  await openEditor(page)
  await openPicker(page)
  await given(page, ['one.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(dialog(page), 'the control: it landed, and was chosen').toHaveCount(0)
  await openPicker(page)
  await expect(dialog(page).getByRole('alert')).toHaveText(W.unread)
  await page.keyboard.type('one')
  await expect.poll(() => names(page), 'the control: it is searched').toEqual(['one.jpg'])
  await page.keyboard.type('zz')
  await expect(cells(page)).toHaveCount(0)
  await expect(dialog(page)).not.toContainText(noneFound('onezz', 'all'))
})

const given = (page, ...files) => dialog(page).locator('input[type="file"]').setInputFiles(files.map(([name, buffer, mimeType = 'image/jpeg']) => ({ name, buffer, mimeType })))

test('one file given to the picker is uploaded and chosen, and what was edited meanwhile is kept; closed first, it is in the library alone; several, and none is chosen', async ({ page }) => {
  const world = await serve(page)
  await openEditor(page)
  const files = await Promise.all([1, 2, 3, 4].map((seed) => picture(page, { w: 300, h: 200, seed })))
  let let_go = null
  world.held = (at) => (at === 'done' ? new Promise((go) => (let_go = go)) : null)
  const eyebrow = canvas(page).locator('.cx__eyebrow')
  const before = await eyebrow.innerText()
  await page.locator('#editor-controls').getByRole('textbox', { name: 'Eyebrow' }).fill('Undone meanwhile')
  await expect(eyebrow).toHaveText('Undone meanwhile')

  await openPicker(page)
  await given(page, ['lighthouse.jpg', files[0]])
  await expect(dialog(page).locator('ul[aria-label="Uploads"] li')).toContainText('lighthouse.jpg')
  await expect.poll(() => let_go).not.toBeNull()
  // the section changed while the picker stands open over it: the upload was given to the section as it was before this
  await dialog(page).getByRole('button', { name: W.dropOne }).focus()
  await page.keyboard.press('ControlOrMeta+z')
  await expect(eyebrow).not.toHaveText('Undone meanwhile')
  let_go()
  const first = () => world.calls.find((c) => c.intent === 'done').id
  await expect.poll(() => drawn(page)).toBe(first())
  await expect(dialog(page)).toHaveCount(0)
  expect(await eyebrow.innerText()).toBe(before)
  expect((await rowSays(page))[0]).toBe('lighthouse.jpg')
  expect(world.lists.every((l) => l === 'all'), 'one the picker told of is not asked for').toBe(true)

  let_go = null
  await openPicker(page)
  await given(page, ['closed.jpg', files[1]])
  await expect.poll(() => let_go).not.toBeNull()
  await page.keyboard.press('Escape')
  let_go()
  await openPicker(page)
  await expect.poll(() => names(page)).toEqual(['closed.jpg', 'lighthouse.jpg'])
  expect(await drawn(page)).toBe(first())

  world.held = null
  await given(page, ['two.jpg', files[2]], ['three.jpg', files[3]])
  await expect.poll(() => names(page)).toEqual(['three.jpg', 'two.jpg', 'closed.jpg', 'lighthouse.jpg'])
  await expect(dialog(page), 'the picker stays').toBeVisible()
  expect(await drawn(page)).toBe(first())
})

test('a file the picker refuses says why on its line; one that fails may be tried again, and is chosen when it lands, as one already there is', async ({ page }) => {
  const world = await serve(page)
  await openEditor(page)
  await openPicker(page)
  await dialog(page).locator('input[type="file"]').setInputFiles([{ name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') }])
  await expect(dialog(page).locator('ul[aria-label="Uploads"] li')).toContainText(W.wrongType('notes.pdf'))
  await dialog(page).getByRole('button', { name: W.dismiss('notes.pdf') }).press('Enter')
  world.answer = (at) => (at === 'done' ? 409 : null)
  await given(page, ['pier.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(dialog(page)).toContainText(W.failed('pier.jpg'))
  expect(await drawn(page)).toBe('feature-03')
  world.answer = () => null
  // …and one refused meanwhile takes nothing from it
  let let_go = null
  world.held = (at) => (at === 'done' ? new Promise((go) => (let_go = go)) : null)
  await dialog(page).getByRole('button', { name: W.tryAgain }).press('Enter')
  await expect.poll(() => let_go).not.toBeNull()
  await given(page, ['notes.pdf', Buffer.from('%PDF'), 'application/pdf'])
  await expect(dialog(page)).toContainText(W.wrongType('notes.pdf'))
  world.held = null
  let_go()
  await expect(dialog(page)).toHaveCount(0)
  await expect.poll(() => drawn(page)).toBe(world.calls.at(-1).id)
  // one the library has already is chosen all the same, and the picker stays for its line to be read
  world.already = image(ID(7), 'quay.jpg')
  world.library.unshift(world.already)
  await openPicker(page)
  await given(page, ['quay.jpg', await picture(page, { w: 300, h: 200, seed: 2 })])
  await expect.poll(() => drawn(page)).toBe(ID(7))
  await expect(dialog(page)).toContainText(W.already('quay.jpg'))
})

/** A file, or words, let go on `target`: what the browser is told is whether the page took it */
const letGo = (page, target, { file = null } = {}) => page.locator(target).first().evaluate(dropOn, file && [...file])
function dropOn(el, bytes) {
  const data = new DataTransfer()
  if (bytes) data.items.add(new File([new Uint8Array(bytes)], 'dropped.jpg', { type: 'image/jpeg' }))
  else data.setData('text/plain', 'words')
  return ['dragover', 'drop'].map((kind) => {
    const event = new DragEvent(kind, { dataTransfer: data, bubbles: true, cancelable: true })
    el.dispatchEvent(event)
    return event.defaultPrevented
  })
}

test('a file dropped on the picker is taken; one let go elsewhere in the editor is nothing, and the browser never opens it', async ({ page }) => {
  const world = await serve(page)
  await openEditor(page)
  const file = await picture(page, { w: 300, h: 200 })
  for (const target of ['[data-layer-row]', '#editor-controls', 'section[aria-label="Canvas"]']) {
    expect(await letGo(page, target, { file }), target).toEqual([true, true])
    expect(await letGo(page, target), `${target}: words are not a file`).toEqual([false, false])
  }
  expect(world.calls).toEqual([])
  await openPicker(page)
  expect(await letGo(page, `[role="dialog"][aria-label="${W.images}"]:popover-open *`, { file })).toEqual([true, true])
  await expect.poll(() => drawn(page)).toBe('00000000-0000-4000-8000-000000000001')
  expect(world.calls.map((c) => c.intent)).toEqual(['sign', 'done'])
  // (Story 8.5's Review) and the last call says what the customer's own file was, which S10d's "optimized from JPG" and the struck size read
  expect(world.calls[1].from, 'the dropped file, as the customer chose it').toEqual({ mime: 'image/jpeg', bytes: file.length })
  // Editor cards is a document of its own, which the editor's window hears nothing from
  await page.goto(`${EDITOR}/cards`)
  const card = page.frameLocator('iframe[data-cards-frame]').locator('.kg-card').first()
  await expect(card).toBeVisible({ timeout: 30_000 })
  await expect.poll(() => card.evaluate(dropOn, [...file])).toEqual([true, true])
  expect(await card.evaluate(dropOn, null), 'words are not a file').toEqual([false, false])
})

test('chosen and reloaded unsaved, this device’s copy alone names it: it is asked for once and drawn; one nobody has is asked for once and stays unset', async ({ page }) => {
  const world = await serve(page)
  world.library = library()
  await openEditor(page)
  await openPicker(page)
  await expect(cells(page)).toHaveCount(3)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect.poll(() => drawn(page)).toBe(ID(1))
  // the device's copy is written behind the edit
  await page.waitForTimeout(500)
  world.lists = []
  let let_go = null
  world.held = (at) => (at === 'list' ? new Promise((go) => (let_go = go)) : null)
  await page.reload()
  await painted(page)
  await expect.poll(() => let_go).not.toBeNull()
  expect(await drawn(page), 'the page is drawn before it is answered').toBe(null)
  world.held = null
  let_go()
  await expect.poll(() => drawn(page)).toBe(ID(1))
  expect(world.lists).toEqual([ID(1)])
  await onPicture(page)
  expect(await rowSays(page)).toEqual(['harbour.jpg', '1 KB · WebP', W.replace])

  world.library = []
  world.lists = []
  await page.reload()
  await onPicture(page)
  await expect.poll(() => world.lists).toEqual([ID(1)])
  expect(await drawn(page)).toBe(null)
  expect(await rowSays(page)).toEqual([W.noImage, '—', W.chooseOne])
  await page.locator('#editor-controls').getByRole('textbox', { name: 'Eyebrow' }).fill('Edited')
  await expect(canvas(page).locator('.cx__eyebrow')).toHaveText('Edited')
  expect(world.lists, 'and never again').toEqual([ID(1)])
})

const SAVED = image(ID(9), 'saved.jpg')

test('a saved project that names an image: it is drawn as the editor opens, and asked for by nothing', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'read' })
  await openEditor(page)
  expect(await drawn(page)).toBe(SAVED.id)
  expect(await rowSays(page)).toEqual(['saved.jpg', '1 KB · WebP', W.replace])
  expect(world.lists).toEqual([])
})

test('a saved project whose image the server could not read: the editor asks, and again at the next edit where it is not answered; opening the picker tells it too', async ({ page }) => {
  const world = await serve(page)
  world.library = [SAVED]
  world.answer = (at) => (at === 'list' ? 502 : null)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'unread' })
  await openEditor(page)
  await expect.poll(() => world.lists).toEqual([SAVED.id])
  expect(await drawn(page)).toBe(null)
  expect(await rowSays(page)).toEqual([W.noImage, '—', W.chooseOne])
  world.answer = () => null
  await page.locator('#editor-controls').getByRole('textbox', { name: 'Eyebrow' }).fill('Edited')
  await expect.poll(() => drawn(page)).toBe(SAVED.id)
  expect(world.lists).toEqual([SAVED.id, SAVED.id])
  expect(await rowSays(page)).toEqual(['saved.jpg', '1 KB · WebP', W.replace])

  // …and by the picker's own read, with nothing pressed in it
  world.answer = (at) => (at === 'list' ? 502 : null)
  await openEditor(page)
  expect(await drawn(page)).toBe(null)
  world.answer = () => null
  await openPicker(page)
  await expect.poll(() => drawn(page)).toBe(SAVED.id)
  await expect(dialog(page).getByRole('button', { name: W.remove })).toBeVisible()
  expect((await rowSays(page))[0]).toBe('saved.jpg')
})

test('an image that arrives while a heading is typed on the canvas is drawn when the typing ends, and the caret is kept', async ({ page }) => {
  const world = await serve(page)
  world.library = [SAVED]
  let let_go = null
  world.held = (at) => (at === 'list' ? new Promise((go) => (let_go = go)) : null)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'unread' })
  await openEditor(page)
  await expect.poll(() => let_go).not.toBeNull()
  // the press the canvas starts a session on, which no key does (FR-D1): `journey.spec.mjs`'s `startHeading`
  const typing = canvas(page).locator('[data-inflozo-editing]')
  await canvas(page).locator('.cx__title').evaluate((el) => {
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))
    for (const kind of ['mousedown', 'mouseup']) el.dispatchEvent(new MouseEvent(kind, { bubbles: true, button: 0 }))
    el.focus()
  })
  await page.keyboard.type('Q')
  await expect(typing).toContainText('Q')
  world.held = null
  const answered = page.waitForResponse((r) => r.url().includes('/assets/list'))
  let_go()
  await answered
  await page.waitForTimeout(500)
  await page.keyboard.type('Z')
  await expect(typing, 'still typed in').toContainText('QZ')
  await typing.evaluate((el) => el.blur())
  await expect(typing).toHaveCount(0)
  await expect.poll(() => drawn(page)).toBe(SAVED.id)
})

test('reading along, Replace is greyed', async ({ page }) => {
  await serve(page)
  await openEditor(page)
  await expect(trigger(page), 'the control').toBeEnabled()
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-lock': 'reader' })
  await openEditor(page)
  await expect(trigger(page)).toBeDisabled()
})

test('another tab takes the editor over part-way through an upload: the picker closes, Replace is greyed, and what lands is chosen by nothing', async ({ page }) => {
  const world = await serve(page)
  // the lock's route, as `journey.spec.mjs` answers it: this tab's own, then another session's at the next generation
  let taken = false
  const row = (holderSessionId, generation) => ({ holderSessionId, generation, unsyncedEdits: 0, ageMs: 0, nudgeRequestedBy: null, nudgeAgeMs: null, request: null })
  await page.route('**/lock', (route) => {
    const { session } = JSON.parse(route.request().postData() ?? '{}')
    return route.fulfill({ json: taken ? { row: row('another-session', 2), held: false, won: false } : { row: row(session, 1), held: true, won: true } })
  })
  await openEditor(page)
  let let_go = null
  world.held = (at) => (at === 'done' ? new Promise((go) => (let_go = go)) : null)
  await openPicker(page)
  await given(page, ['late.jpg', await picture(page, { w: 300, h: 200 })])
  await expect.poll(() => let_go).not.toBeNull()
  taken = true
  await page.evaluate(() => new BroadcastChannel('inflozo-lock-00000000-0000-4000-8000-000000000009').postMessage('took-over'))
  await expect(page.locator('#editor-lock-bar')).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  await expect(trigger(page)).toBeDisabled()
  const landed = page.waitForResponse((r) => r.url().endsWith('/assets/upload'))
  let_go()
  await landed
  await page.waitForTimeout(800)
  expect(world.library.map((i) => i.display_name), 'the control: it landed').toEqual(['late.jpg'])
  expect(await drawn(page)).toBe('feature-03')
  expect((await rowSays(page))[0]).toBe(W.sample)
})

/* ───────── STORY 8.3 — the image space. */

/** `x-inflozo-harness-room`, as `lib/harness.ts` reads it */
const room = (plan, used) => ({ plan, used })
const withRoom = (page, { plan, used }, more = {}) => page.setExtraHTTPHeaders({ 'x-inflozo-harness-room': `${plan} ${used}`, ...more })
const meter = (page) => page.locator('[role="meter"]:visible')
const card = (page) => page.locator('main').getByText(storageSentence('free'))
const upload = (page) => page.locator('button:visible', { hasText: W.upload })
/** files dragged over the page and not let go: whether the page took them from the browser */
const dragOver = (page, bytes) => page.locator('main').evaluate((el, bytes) => {
  const data = new DataTransfer()
  data.items.add(new File([new Uint8Array(bytes)], 'dragged.jpg', { type: 'image/jpeg' }))
  const event = new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event.defaultPrevented
}, bytes)

test('the meter: under Assets in the side menu, in its landmark, with the server’s number — gold from 90%, and none where it was not read', async ({ page }) => {
  await serve(page)
  for (const [plan, used, words, gold] of [['free', 48 * MB, '48 MB of 100 MB', false], ['pro', 312 * MB, '312 MB of 5 GB', false], ['free', 0, '0 MB of 100 MB', false], ['free', storageBytes('free') - 1, '99.9 MB of 100 MB', true]]) {
    await withRoom(page, room(plan, used))
    await open(page)
    await expect(meter(page)).toHaveCount(1)
    await expect(page.locator('nav[aria-label="Sections"] [role="meter"]:visible'), 'inside the nav’s landmark').toHaveCount(1)
    await expect(meter(page)).toHaveAccessibleName(W.meter)
    await expect(meter(page)).toHaveAttribute('aria-valuetext', words)
    await expect(meter(page)).toHaveText(words)
    const [width, colour] = await meter(page).locator('[style]').evaluate((el) => [parseFloat(el.style.width), getComputedStyle(el).backgroundColor])
    expect(Math.abs(width - (used / storageBytes(plan)) * 100), words).toBeLessThan(0.01)
    expect(colour, words).toBe(gold ? 'rgb(184, 122, 0)' : 'rgb(28, 27, 26)')
  }
  // after Assets, in its own list
  expect(await page.locator('nav[aria-label="Sections"] > *:visible').evaluateAll((all) => all.map((el) => el.getAttribute('role') ?? el.textContent))).toEqual(['Projects', 'Sites', 'Assets', 'meter'])
  await page.setExtraHTTPHeaders({})
  await open(page)
  await expect(page.locator('[role="meter"]'), 'the number unread: no meter, never a zero').toHaveCount(0)
})

test('390: the meter in ☰, as S3 draws it, and at the top of the page', async ({ page }) => {
  await serve(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await withRoom(page, room('free', 48 * MB))
  await open(page)
  await expect(meter(page)).toHaveCount(1)
  expect(await meter(page).evaluate((el) => el.closest('main') !== null && el.getBoundingClientRect().top < 120)).toBe(true)
  await page.getByRole('button', { name: 'Menu' }).press('Enter')
  const drawer = page.locator('dialog[open]')
  await expect(drawer.locator('nav [role="meter"]')).toHaveAttribute('aria-valuetext', '48 MB of 100 MB')
  expect(await drawer.locator('[role="meter"] span').first().evaluate((el) => getComputedStyle(el).fontSize)).toBe('12px')
})

test('a file lands: the meter moves at once, with the number its answer gave', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 48 * MB)
  await withRoom(page, world.room)
  await open(page)
  await choose(page, ['one.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(tiles(page)).toHaveCount(1)
  await expect(meter(page)).toHaveAttribute('aria-valuetext', '49 MB of 100 MB')
  await expect(page.locator('[role="meter"]:visible')).toHaveCount(1)
})

test('it does not fit: nothing sent, its line says both, the card under the lines — once — and the files behind go on', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', storageBytes('free') - 100)
  await withRoom(page, world.room)
  await open(page)
  await choose(page, ['one.jpg', await picture(page, { w: 300, h: 200 })], ['two.jpg', await picture(page, { w: 300, h: 200, seed: 2 })])
  await expect(lines(page)).toHaveCount(2)
  await expect(lines(page).nth(1)).toContainText(/^two\.jpg needs \d+ KB, and you have 0 KB left\.$/)
  await expect(lines(page).first()).toContainText(/^one\.jpg needs \d+ KB, and you have 0 KB left\.$/)
  expect(world.calls.map((c) => c.intent), 'each asked, and neither sent').toEqual(['sign', 'sign'])
  expect(world.sent).toEqual([])
  await expect(card(page)).toHaveCount(1)
  await expect(page.locator('main').getByText(W.kept)).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: /Go Pro/ })).toHaveAttribute('href', '/billing')
  expect(await page.evaluate(() => {
    const [ul, card] = [document.querySelector('ul[aria-label="Uploads"]'), document.querySelector('#assets-no-room')]
    return Boolean(ul.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)
  }), 'under the lines').toBe(true)
  await expect(page.locator('[role="log"]')).toContainText('one.jpg needs')
  await expect(page.locator('[role="log"]')).toContainText('two.jpg needs')
  await expect(lines(page).getByRole('button', { name: W.tryAgain }), 'nothing has changed until there is room').toHaveCount(0)
  // the control for the full library's: with room, files dragged over draw S10b
  expect(await dragOver(page, [1, 2, 3])).toBe(true)
  await expect(page.locator('[data-drop]')).toHaveCount(1)
  expect(await page.locator('main').evaluate(dropOn, null), 'words let go are no file').toEqual([false, false])
  await expect(page.locator('[data-drop]')).toHaveCount(0)
  // the card goes with the last such line
  for (const name of ['one.jpg', 'two.jpg']) await lines(page).getByRole('button', { name: W.dismiss(name) }).press('Enter')
  await expect(card(page)).toHaveCount(0)
  await expect(upload(page)).not.toHaveAttribute('aria-disabled', 'true')
})

test('it fills part-way: the file that takes the last of it lands, and every one behind is refused at once, unsent', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', storageBytes('free') - MB)
  await withRoom(page, world.room)
  await open(page)
  const files = await Promise.all([1, 2, 3, 4].map((seed) => picture(page, { w: 300, h: 200, seed })))
  await choose(page, ...files.map((b, i) => [`f${i + 1}.jpg`, b]))
  await expect(tiles(page)).toHaveCount(1)
  await expect(lines(page)).toHaveText(['f2.jpg', 'f3.jpg', 'f4.jpg'].map((n) => new RegExp(`^${W.full(n).replace('.', '\\.')}`)))
  expect(world.calls.map((c) => c.intent), 'the first alone was asked about').toEqual(['sign', 'done'])
  await expect(meter(page)).toHaveAttribute('aria-valuetext', '100 MB of 100 MB')
  await expect(page.locator('main').getByText(W.uploadsOff).filter({ visible: true })).toBeVisible()
})

test('full, or over: the card, Upload greyed and still reached by Tab with its reason, no drop zone, and a file let go says why — nothing optimized or sent', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 312 * MB)
  await withRoom(page, world.room, { 'x-inflozo-harness-images': 'on' })
  await open(page)
  await expect(meter(page)).toHaveAttribute('aria-valuetext', '312 MB of 100 MB')
  await expect(card(page)).toHaveCount(1)
  await expect(page.locator('main').getByText(W.uploadsOff).filter({ visible: true })).toBeVisible()
  await expect(tiles(page), 'every image stays').toHaveCount(6)
  const button = upload(page)
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await expect(button).toHaveAccessibleDescription(W.uploadsOff)
  await page.locator('#q').focus()
  await page.keyboard.press('Tab')
  await expect(button, 'still in the Tab order').toBeFocused()
  let windows = 0
  page.on('filechooser', () => (windows += 1))
  await page.keyboard.press('Enter')
  await page.waitForTimeout(500)
  expect(windows, 'Enter opens nothing').toBe(0)
  // dragged over: nothing drawn, and the browser is still kept from opening the file; let go: its line says why
  const file = [...(await picture(page, { w: 300, h: 200 }))]
  expect(await dragOver(page, file), 'taken from the browser').toBe(true)
  await page.waitForTimeout(300)
  await expect(page.locator('[data-drop]')).toHaveCount(0)
  expect(await page.locator('main').evaluate(dropOn, file)).toEqual([true, true])
  await expect(lines(page)).toHaveText([new RegExp(`^${W.full('dropped.jpg').replace('.', '\\.')}`)])
  await expect(page.locator('[role="log"]')).toContainText(W.full('dropped.jpg'))
  expect(world.calls).toEqual([])
  expect(await page.locator('main').evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})

test('Pro, full: Pro’s own sentence and no Go Pro to press', async ({ page }) => {
  await serve(page)
  await withRoom(page, room('pro', storageBytes('pro') + 1))
  await open(page)
  await expect(page.locator('main').getByText(storageSentence('pro'))).toBeVisible()
  await expect(page.getByRole('link', { name: /Go Pro/ })).toHaveCount(0)
})

test('filled meanwhile, at the last call: its line says both figures, and the meter is as the answer left it', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 10 * MB)
  await withRoom(page, world.room)
  await open(page)
  world.answer = (at) => {
    if (at !== 'done') return null
    world.room = room('free', storageBytes('free') - 300 * 1024)
    return 413
  }
  await choose(page, ['late.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(lines(page)).toHaveText([/^late\.jpg needs \d+ KB, and you have 300 KB left\.$/])
  await expect(meter(page)).toHaveAttribute('aria-valuetext', spaceLabel(world.room))
  await expect(card(page)).toHaveCount(1)
  await expect(tiles(page)).toHaveCount(0)
})

test('the picker, full: its images as ever, the card where the drop box was — and a file let go on it says why', async ({ page }) => {
  const world = await serve(page)
  world.library = library()
  world.room = room('free', 312 * MB)
  await withRoom(page, world.room)
  await openEditor(page)
  await openPicker(page)
  await expect.poll(() => names(page)).toEqual(['harbour.jpg', 'hero.jpg', 'mark.svg'])
  await expect(dialog(page).getByText(storageSentence('free'))).toBeVisible()
  await expect(dialog(page).getByText(W.uploadsOff)).toBeVisible()
  await expect(dialog(page).getByRole('button', { name: W.dropOne })).toHaveCount(0)
  expect(await letGo(page, `[role="dialog"][aria-label="${W.images}"]:popover-open *`, { file: await picture(page, { w: 300, h: 200 }) })).toEqual([true, true])
  await expect(dialog(page).locator('ul[aria-label="Uploads"] li')).toContainText(W.full('dropped.jpg'))
  expect(world.calls).toEqual([])
  // and an image is still chosen
  await page.keyboard.press('Escape')
  await openPicker(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect.poll(() => drawn(page)).toBe(ID(1))
})

test('the picker, with room: one that does not fit keeps the picker open, its line and the card in it, the drop box still there', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', storageBytes('free') - 100)
  await withRoom(page, world.room)
  await openEditor(page)
  await openPicker(page)
  await given(page, ['big.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(dialog(page).locator('ul[aria-label="Uploads"] li')).toContainText(/big\.jpg needs \d+ KB, and you have 0 KB left\./)
  await expect(dialog(page).getByText(storageSentence('free'))).toHaveCount(1)
  await expect(dialog(page).getByRole('button', { name: W.dropOne })).toBeVisible()
  expect(await drawn(page)).toBe('feature-03')
})

test('the picker fills as it takes them: the drop box goes, the card stands where it was, the one behind is refused unsent — and the keyboard’s place is kept on the picker', async ({ page }) => {
  // Story 8.3's Review: the drop box a keyboard user started from unmounts as the library fills, and focus must not fall to the page
  const world = await serve(page)
  world.room = room('free', storageBytes('free') - MB)
  await withRoom(page, world.room)
  await openEditor(page)
  await openPicker(page)
  const drop = dialog(page).getByRole('button', { name: W.dropOne })
  await drop.focus()
  await given(page, ['first.jpg', await picture(page, { w: 300, h: 200 })], ['second.jpg', await picture(page, { w: 300, h: 200, seed: 2 })])
  await expect(dialog(page).locator('ul[aria-label="Uploads"] li', { hasText: 'second.jpg' })).toContainText(W.full('second.jpg'))
  expect(world.library.map((i) => i.display_name), 'the first landed').toEqual(['first.jpg'])
  await expect(drop, 'the drop box is gone').toHaveCount(0)
  await expect(dialog(page).getByText(W.uploadsOff)).toBeVisible()
  await expect(dialog(page).getByText(storageSentence('free')), 'the card once').toHaveCount(1)
  await expect(page.locator('#assets-heading'), 'focus on the picker’s heading, never the page').toBeFocused()
  await expect(dialog(page)).toHaveCount(1)
  expect(world.calls.filter((c) => c.intent === 'sign').map((c) => c.bytes > 0), 'one sent, the one behind it never').toEqual([true])
})

/* ───────── STORY 8.4 — where an image is used, and its delete. */

const F = (n) => `00000000-0000-4000-8000-00000000f00${n}`
/** Story 8.5 — the tile, and its picture: the button that opens S10d, where the keyboard's place lands */
const tile = (page, n) => page.locator(`li:has(> #asset-${F(n)})`)
const pic = (page, n) => page.locator(`#asset-${F(n)}`)
const more = (page, n) => page.locator(`#asset-more-${F(n)}`)
const window_ = (page) => page.locator('dialog[open][aria-labelledby^="delete-"]')
const details = (page) => page.locator('dialog[open][aria-label^="Details of"]')
const deleteButton = (page) => window_(page).getByRole('button', { name: W.deleteImage })
const said = (page) => page.locator('#assets-count')
const ORBIT = { id: '7a000000-0000-4000-8000-000000000001', name: 'Orbit Weekly', pack: { accent: '#2F4A3E', surface: '#F4EFE6' } }
const FIELD = { id: '7a000000-0000-4000-8000-000000000002', name: 'Field Notes', pack: { accent: '#2B5BD7', surface: '#FFFFFF' } }
const LAUNCH = { id: '7a000000-0000-4000-8000-000000000003', name: 'Launch page', pack: { accent: '#2F4A3E', surface: '#F4EFE6' } }
/** a held answer, let go by the test */
const holding = (world, at) => {
  const held = { go: null }
  world.held = (where) => (where === at ? new Promise((go) => (held.go = go)) : null)
  return held
}
/** the window for tile n, opened from the keyboard alone: its picture, Tab to the ⋯, Enter, Details focused, ArrowDown, and Enter on Delete */
async function askToDelete(page, n) {
  await pic(page, n).focus()
  await page.keyboard.press('Tab')
  await expect(more(page, n)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator(`#asset-menu-${F(n)}`).getByRole('button', { name: W.detailsItem })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator(`#asset-menu-${F(n)}`).getByRole('button', { name: W.delete })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(window_(page)).toHaveCount(1)
}
/** this browser's own unsent copy of a project, as the editor's local store writes it (`lib/local-store.ts`) */
const plantLocal = (page, projectId, layerName, content) =>
  page.evaluate(({ projectId, layerName, content }) => new Promise((done, failed) => {
    const open = indexedDB.open('inflozo-doc-00000000-0000-4000-8000-0000000000aa', 1)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('meta', { keyPath: 'projectId' })
      open.result.createObjectStore('journal', { keyPath: 'key' }).createIndex('byProject', 'projectId')
    }
    open.onerror = () => failed(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('meta', 'readwrite')
      const instance = { instanceId: `l-${layerName.length}`, layerName, designId: 'controls/1', content, controls: {}, data: {}, darkOverrides: {}, hidden: false }
      tx.objectStore('meta').put({ projectId, baseRevision: 3, docs: { home: { schemaVersion: 1, instances: [instance] } }, auto: [], undone: 0, synced: 0, pending: { home: 1 }, stamp: 1, nextSeq: 2 })
      tx.oncomplete = () => (open.result.close(), done())
    }
  }), { projectId, layerName, content })
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('the chip: on a hovered or focused tile, how many projects use it — one in the singular, none none — drawn as S10a draws it; the ⋯ beside the name, reached by Tab, its menu walked by the arrows', async ({ page }) => {
  await serve(page)
  await withImages(page)
  await open(page)
  const foot = (n) => tile(page, n).locator('div').first()
  await pic(page, 2).focus()
  await expect(foot(2)).toHaveCSS('opacity', '1')
  const chip = tile(page, 2).getByText(W.used(2), { exact: true })
  await expect(chip).toBeVisible()
  expect(await chip.evaluate((el) => {
    const s = getComputedStyle(el)
    // Tailwind's opacity modifier is written in oklab: white, at the frame's alpha
    const white = (c) => (/^rgba\(255, 255, 255, ([\d.]+)\)$/.exec(c) ?? /^oklab\(0\.99\d* [-\de.]+ [-\de.]+ \/ ([\d.]+)\)$/.exec(c))?.[1] ?? c
    return [s.fontSize, s.color, white(s.backgroundColor), s.borderTopWidth, white(s.borderTopColor), s.paddingTop, s.paddingLeft, s.borderTopLeftRadius]
  })).toEqual(['10px', 'rgb(255, 255, 255)', '0.18', '1px', '0.3', '1px', '7px', '24px'])
  // the size in mono on the same line, the chip at its right
  const size = tile(page, 2).locator('.font-mono')
  expect(await size.evaluate((el) => getComputedStyle(el).fontSize)).toBe('10px')
  expect(Math.abs((await size.boundingBox()).y + (await size.boundingBox()).height / 2 - ((await chip.boundingBox()).y + (await chip.boundingBox()).height / 2))).toBeLessThan(2)
  await expect(tile(page, 4).getByText(W.used(1), { exact: true })).toHaveCount(1)
  await expect(tile(page, 0).getByText(/^Used in/)).toHaveCount(0)
  // the ⋯: by Tab from its tile, named for its image, and the foot stays while it is focused
  await page.keyboard.press('Tab')
  await expect(more(page, 2)).toBeFocused()
  await expect(more(page, 2)).toHaveAccessibleName(W.options('Hero-shot.jpg'))
  await expect(foot(2)).toHaveCSS('opacity', '1')
  const name = tile(page, 2).getByText('Hero-shot.jpg', { exact: true })
  expect(Math.abs((await name.boundingBox()).y - (await more(page, 2).boundingBox()).y)).toBeLessThan(6)
  await page.keyboard.press('Enter')
  const menu = page.locator(`#asset-menu-${F(2)}`)
  // Story 8.5 — Details, then Delete
  await expect(menu.getByRole('button', { name: W.detailsItem })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('button', { name: W.delete })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('button', { name: W.detailsItem }), 'two rows: the arrows wrap, as every menu does').toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(more(page, 2)).toBeFocused()
})

test('unused: it checks first — Delete image greyed with that as its reason — then says so, with no list; Cancel focused; Escape, Cancel and the backdrop each close it, nothing sent, focus back on ⋯', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  const held = holding(world, 'usage')
  await askToDelete(page, 0)
  await expect(window_(page).getByRole('heading')).toHaveText(W.deleteTitle('img10.jpg'))
  await expect(window_(page).getByRole('button', { name: W.cancel })).toBeFocused()
  await expect(window_(page)).toContainText(W.checking)
  await expect(deleteButton(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(deleteButton(page)).toHaveAccessibleDescription(W.checking)
  // pressed while it checks, it sends nothing
  await deleteButton(page).press('Enter')
  world.held = null
  held.go()
  await expect(window_(page)).toContainText(W.unused)
  await expect(window_(page).locator('ul')).toHaveCount(0)
  await expect(deleteButton(page)).not.toHaveAttribute('aria-disabled', 'true')
  // `next dev`'s StrictMode mounts the window twice, and the first one's answer is dropped: every ask is this one
  expect([...new Set(world.usages.map((u) => JSON.stringify(u)))], 'asked by whose library, with nothing of this browser’s').toEqual([JSON.stringify({ id: F(0), also: [], owner: '00000000-0000-4000-8000-0000000000aa' })])
  for (const width of [1440, 834, 390]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await sideways(page), `${width}: nothing sideways`).toBe(0)
    const box = await window_(page).boundingBox()
    expect(box.x >= 0 && box.x + box.width <= width, `${width}: the window inside it`).toBe(true)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.keyboard.press('Escape')
  await expect(window_(page)).toHaveCount(0)
  await expect(more(page, 0)).toBeFocused()
  // from the ⋯ again: its menu focuses its row a frame after it opens, which is waited for
  const again = async () => {
    await page.keyboard.press('Enter')
    await expect(page.locator(`#asset-menu-${F(0)}`).getByRole('button', { name: W.detailsItem })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(window_(page)).toHaveCount(1)
  }
  await again()
  await expect(window_(page).getByRole('button', { name: W.cancel })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(more(page, 0)).toBeFocused()
  await again()
  await page.mouse.click(4, 4)
  await expect(window_(page)).toHaveCount(0)
  await expect(more(page, 0)).toBeFocused()
  expect(world.deletes, 'nothing sent').toEqual([])
  await expect(tiles(page)).toHaveCount(6)
})

test('in use: the sentence counts the projects and the list names each with its sections — this browser’s own unsent copy adding one the server does not know, and a section to one it does — drawn as S10c draws it', async ({ page }) => {
  const world = await serve(page)
  world.using[F(2)] = [{ ...ORBIT, sections: ['Hero', 'Post Header'] }, { ...FIELD, sections: ['Newsletter'] }]
  world.known[LAUNCH.id] = LAUNCH
  await withImages(page)
  await open(page)
  await plantLocal(page, LAUNCH.id, 'Local hero', { picture: F(2) })
  await plantLocal(page, ORBIT.id, 'Unsaved banner', { items: [{ src: F(2) }] })
  await plantLocal(page, '7a000000-0000-4000-8000-000000000004', 'Elsewhere', { picture: F(0) })
  await askToDelete(page, 2)
  await expect(window_(page)).toContainText(W.inUse(3))
  const rows = window_(page).locator('ul[aria-label="Projects"] li')
  await expect(rows).toHaveCount(3)
  expect(await rows.evaluateAll((all) => all.map((li) => [...li.children].map((c) => c.textContent)))).toEqual([
    ['F', 'Field Notes', 'Newsletter'],
    ['L', 'Launch page', 'Local hero'],
    ['O', 'Orbit Weekly', 'Hero · Post Header · Unsaved banner'],
  ])
  expect(world.usages.at(-1).also.sort(), 'the projects this browser names it in, and no other').toEqual([LAUNCH.id, ORBIT.id].sort())
  // S10c, at 1440: the box, the disc, the title, the sentence, the rows and the buttons
  await page.setViewportSize({ width: 1440, height: 900 })
  const s10c = await window_(page).evaluate((d) => {
    const css = (el) => getComputedStyle(el)
    const box = css(d)
    const disc = d.querySelector('span[aria-hidden]')
    const li = d.querySelector('li')
    const [square, name, sections] = li.children
    const buttons = [...d.querySelectorAll('button')]
    return {
      box: [box.width, box.paddingTop, box.borderTopLeftRadius, box.rowGap, box.boxSizing],
      disc: [disc.getBoundingClientRect().width, css(disc).backgroundColor, disc.querySelector('svg').getAttribute('width')],
      title: css(d.querySelector('h2')).fontSize,
      sentence: css(d.querySelector('p')).fontSize,
      list: [css(d.querySelector('ul')).borderTopWidth, css(li).paddingTop, css(li).paddingLeft],
      row: [square.getBoundingClientRect().width, css(name).fontSize, css(sections).fontSize],
      buttons: buttons.map((b) => [b.textContent.trim(), b.getBoundingClientRect().height]),
    }
  })
  expect(s10c).toEqual({
    box: ['440px', '26px', '16px', '18px', 'content-box'],
    disc: [38, s10c.disc[1], '17'],
    title: '20px',
    sentence: '13px',
    list: ['1px', '10px', '13px'],
    row: [18, '13px', '11px'],
    buttons: [[W.cancel, 38], [`${W.deleteImage}${W.deleting}`, 38]],
  })
  expect(await sideways(page)).toBe(0)
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await sideways(page), '390, in use').toBe(0)
})

test('the check that could not run: 502 and no connection say so and keep Delete image greyed with that reason; signed out says so', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  for (const [status, words] of [[502, W.unchecked], [0, W.unchecked], [401, W.signedOutDelete]]) {
    world.answer = (at) => (at === 'usage' ? status : null)
    await askToDelete(page, 0)
    await expect(window_(page)).toContainText(words)
    await expect(deleteButton(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(deleteButton(page)).toHaveAccessibleDescription(words)
    await deleteButton(page).press('Enter')
    await page.keyboard.press('Escape')
    await expect(window_(page)).toHaveCount(0)
    // the window's `close` arrives a task later, and puts the keyboard back on the ⋯
    await expect(more(page, 0)).toBeFocused()
  }
  expect(world.deletes, 'nothing sent').toEqual([])
})

test('deleted: Deleting… — busy, never disabled — then closed, the tile gone, said, the meter moved, and the keyboard’s place on the next image, else the one before, else the heading', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 48 * MB)
  await withRoom(page, world.room, { 'x-inflozo-harness-images': 'on' })
  await open(page)
  await askToDelete(page, 0)
  await expect(window_(page)).toContainText(W.unused)
  const held = holding(world, 'delete')
  world.room = room('free', 40 * MB)
  await deleteButton(page).press('Enter')
  await expect(window_(page).getByRole('button', { name: W.deleting })).toHaveAttribute('aria-busy', 'true')
  await expect(window_(page).getByRole('button', { name: W.deleting })).toHaveAttribute('aria-disabled', 'true')
  expect(await window_(page).getByRole('button', { name: W.deleting }).evaluate((b) => b.disabled), 'never `disabled`').toBe(false)
  await expect(window_(page).getByRole('button', { name: W.deleting })).toBeFocused()
  await page.keyboard.press('Enter')
  // (Story 8.5's Review) Escape twice: a page cannot refuse the second without a press between (a close watcher), so the window opens again
  // and still says how the delete ended
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(window_(page)).toHaveCount(1)
  world.held = null
  held.go()
  await expect(window_(page)).toHaveCount(0)
  expect(world.deletes, 'once, by whose library').toEqual([{ owner: '00000000-0000-4000-8000-0000000000aa', id: F(0) }])
  await expect(tiles(page)).toHaveCount(5)
  await expect(tile(page, 0)).toHaveCount(0)
  await expect(said(page)).toHaveText(W.deleted('img10.jpg'))
  await expect(pic(page, 1), 'the next image').toBeFocused()
  await expect(meter(page)).toHaveAttribute('aria-valuetext', '40 MB of 100 MB')
  // the last: the one before it
  await askToDelete(page, 5)
  await expect(window_(page)).toContainText(W.unused)
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(pic(page, 4)).toBeFocused()
  await expect(said(page)).toHaveText(W.deleted('a hero.webp'))
  // the only one a search shows: the heading
  await open(page, '?q=mark')
  await expect(tiles(page)).toHaveCount(1)
  await askToDelete(page, 3)
  await expect(window_(page)).toContainText(W.unused)
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(page.locator('#assets-heading')).toBeFocused()
})

test('full, then room: a delete below the limit — Upload pressable again, the drop zone back, the card gone', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 312 * MB)
  await withRoom(page, world.room, { 'x-inflozo-harness-images': 'on' })
  await open(page)
  await expect(upload(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(card(page)).toHaveCount(1)
  world.room = room('free', 3 * MB)
  await askToDelete(page, 2)
  await expect(deleteButton(page)).not.toHaveAttribute('aria-disabled', 'true')
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(meter(page)).toHaveAttribute('aria-valuetext', '3 MB of 100 MB')
  await expect(upload(page)).not.toHaveAttribute('aria-disabled', 'true')
  await expect(card(page)).toHaveCount(0)
  expect(await dragOver(page, [...(await picture(page, { w: 300, h: 200 }))])).toBe(true)
  await expect(page.locator('[data-drop]')).toHaveCount(1)
})

test('a delete that fails stays open and says so — the server, no connection, signed out — and a second press finishes', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await askToDelete(page, 4)
  await expect(window_(page)).toContainText(W.unused)
  // 8.4's Review: while it deletes, Cancel, Escape and the backdrop all wait for it — the window stays and says how it ended
  const held = holding(world, 'delete')
  world.answer = (at) => (at === 'delete' ? 502 : null)
  await deleteButton(page).press('Enter')
  await expect(window_(page).getByRole('button', { name: W.deleting })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(window_(page).getByRole('button', { name: W.cancel })).toBeFocused()
  await expect(window_(page).getByRole('button', { name: W.cancel })).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await page.mouse.click(4, 4)
  await expect(window_(page)).toHaveCount(1)
  world.held = null
  held.go()
  await expect(window_(page).getByRole('alert')).toHaveText(W.notDeleted('img2.jpg'))
  await expect(window_(page).getByRole('button', { name: W.cancel })).not.toHaveAttribute('aria-disabled', 'true')
  for (const [status, words] of [[502, W.notDeleted('img2.jpg')], [0, W.notDeleted('img2.jpg')], [401, W.signedOutDelete]]) {
    world.answer = (at) => (at === 'delete' ? status : null)
    await deleteButton(page).press('Enter')
    await expect(window_(page).getByRole('alert')).toHaveText(words)
    await expect(window_(page)).toHaveCount(1)
    await expect(deleteButton(page), 'pressable again').not.toHaveAttribute('aria-disabled', 'true')
  }
  await expect(tile(page, 4)).toHaveCount(1)
  world.answer = () => null
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(tile(page, 4)).toHaveCount(0)
  expect(world.deletes.length).toBe(5)
})

test('an image this tab uploaded, then deleted: its toast goes with it, for its View has nowhere left to go (`forget`)', async ({ page }) => {
  const world = await serve(page)
  await open(page)
  await choose(page, ['fresh.jpg', await picture(page, { w: 300, h: 200 })])
  await expect(toast(page)).toBeVisible()
  const id = world.calls.find((c) => c.intent === 'done').id
  await page.locator(`#asset-${id}`).focus()
  await page.keyboard.press('Tab')
  await expect(page.locator(`#asset-more-${id}`)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator(`#asset-menu-${id}`).getByRole('button', { name: W.detailsItem })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(window_(page)).toContainText(W.unused)
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(said(page)).toHaveText(W.deleted('fresh.jpg'))
  await expect(toast(page)).toHaveCount(0)
})

test('an open editor: an image deleted elsewhere is let go when the tab is next looked at — the spot unset, its row “No image”, the picker offering Remove image; a read that fails changes nothing', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'read' })
  await openEditor(page)
  expect(await drawn(page)).toBe(SAVED.id)
  // the picker opened once, so what it last read holds the image too
  world.library = [SAVED]
  await openPicker(page)
  await expect(cells(page)).toHaveCount(1)
  await page.keyboard.press('Escape')
  world.lists = []
  // deleted in another tab; this one is looked at again while the library cannot be read
  world.library = []
  world.answer = (at) => (at === 'list' ? 502 : null)
  // DW-441's control: a bare focus — the canvas and the panel trading it — looks at nothing
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.waitForTimeout(300)
  expect(world.lists, 'a focus with the page never left asks for nothing (DW-441)').toEqual([])
  await returnToTab(page)
  await expect.poll(() => world.lists).toEqual([SAVED.id])
  await page.waitForTimeout(300)
  expect(await drawn(page), 'a read that fails changes nothing').toBe(SAVED.id)
  expect(await rowSays(page)).toEqual(['saved.jpg', '1 KB · WebP', W.replace])
  world.answer = () => null
  await returnToTab(page)
  await expect.poll(() => drawn(page)).toBe(null)
  expect(world.lists).toEqual([SAVED.id, SAVED.id])
  expect(await rowSays(page)).toEqual([W.noImage, '—', W.chooseOne])
  await openPicker(page)
  await dialog(page).getByRole('button', { name: W.remove }).press('Enter')
  await expect(dialog(page)).toHaveCount(0)
  await openPicker(page)
  await expect(dialog(page).getByRole('button', { name: W.remove }), 'removed, nothing left to remove').toHaveCount(0)
})

/* Story 9.1a's review (DW-441) — THE RETURN SAID BY BLUR AND FOCUS, as a window says it when another app is switched to and back
   with the tab left in front: `hasFocus()` false between the two, which no headless browser does by itself, so it is said for it.
   From the panel's document, and from inside the canvas's, whose window blurs and focuses in this one's place; and the control,
   focus traded between the two documents with the page never left. */
const awayAndBack = (page, from) => page.evaluate(async (inFrame) => {
  const win = inFrame ? document.querySelector('iframe[title$="canvas"]').contentWindow : window
  document.hasFocus = () => false
  win.dispatchEvent(new Event('blur'))
  await new Promise((done) => setTimeout(done, 50))
  delete document.hasFocus
  win.dispatchEvent(new Event('focus'))
}, from === 'canvas')
const tradeFocus = (page) => page.evaluate(async () => {
  const inner = document.querySelector('iframe[title$="canvas"]').contentWindow
  window.dispatchEvent(new Event('blur'))
  inner.dispatchEvent(new Event('focus'))
  await new Promise((done) => setTimeout(done, 50))
  inner.dispatchEvent(new Event('blur'))
  window.dispatchEvent(new Event('focus'))
  await new Promise((done) => setTimeout(done, 50))
})

test('9.1a (DW-441, the review): one look per return — a window blur then focus, from the panel or from inside the canvas, each asks once; focus traded between the canvas and the panel asks nothing', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'read' })
  await openEditor(page)
  world.library = [SAVED]
  expect(await page.evaluate(() => document.hasFocus()), 'the control: the page has the focus, as a tab in front does').toBe(true)
  await tradeFocus(page)
  await page.waitForTimeout(300)
  expect(world.lists, 'focus moving between the canvas and the panel asks for nothing').toEqual([])
  await awayAndBack(page, 'panel')
  await expect.poll(() => world.lists, { message: 'left from the panel: one look on the return' }).toEqual([SAVED.id])
  await awayAndBack(page, 'canvas')
  await expect.poll(() => world.lists, { message: 'left from inside the canvas: one look on the return' }).toEqual([SAVED.id, SAVED.id])
  await page.waitForTimeout(300)
  expect(world.lists, 'and exactly one each').toEqual([SAVED.id, SAVED.id])
})

test('9.1a (DW-441, the review): an editor first opened in a tab not in front looks once when it is first shown; one opened in front does not (the control)', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'read' })
  world.library = [SAVED]
  await openEditor(page)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(300)
  expect(world.lists, 'the control: opened in front, shown again with no hiding before it, asks nothing').toEqual([])
  // opened behind: the page reads hidden from its first script on, and is shown later
  await page.addInitScript(() => {
    if (window === window.top) Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  })
  await openEditor(page)
  await page.waitForTimeout(300)
  expect(world.lists, 'nothing is asked while it is behind').toEqual([])
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => world.lists, { message: 'first shown: one look' }).toEqual([SAVED.id])
})

/* ───────── STORY 8.5 — S10d, an image's details, in each of its states; and an open editor learning a replace and a rename. */

const KB = 1024
const UPLOADED = '2026-12-09T12:00:00.000Z'
/** the harness's six as the library's read gives them, with S10d's facts: Hero-shot.jpg a 4.2 MB JPG made smaller, the rest from before
 *  the migration (no source), and the logo an SVG of no size */
const LIBRARY = () => [['img10.jpg', 300], ['old-logo.png', 20], ['Hero-shot.jpg', 2150], ['mark.svg', 4], ['img2.jpg', 310], ['a hero.webp', 90]].map(([name, kb], n) => ({
  ...image(F(n), name), bytes: kb * KB, stored: kb * KB * 2,
  w: name.endsWith('.svg') ? null : 2400, h: name.endsWith('.svg') ? null : 1600, created_at: UPLOADED, replaced_at: null,
  source_mime: n === 2 ? 'image/jpeg' : null, source_bytes: n === 2 ? 4.2 * MB : null,
}))
const inDetails = (page) => details(page).locator('[id$="-said"]')
const button = (page, name) => details(page).getByRole('button', { name, exact: true })
/** S10d's four, by their place: a busy one's name is its busy word */
const action = (page, which) => details(page).locator(`[id$="-${which}"]`)
const downloadLink = (page) => action(page, 'download')
/** S10d for tile n, opened from the keyboard alone: its picture, and Enter */
async function lookAt(page, world, n) {
  if (world.library.length === 0) world.library = LIBRARY()
  await pic(page, n).focus()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveCount(1)
  await expect(details(page).getByRole('button', { name: W.rename(LIBRARY()[n].display_name) })).toBeFocused()
}
/** the fact under its label */
const factOf = (page, label) => details(page).locator('dt', { hasText: label }).locator('xpath=following-sibling::dd')
/** a file given to S10d's Replace file */
const replaceWith = async (page, name, buffer, mimeType = 'image/jpeg') => {
  await button(page, W.replaceFile).press('Enter')
  await details(page).locator('input[type="file"]').setInputFiles({ name, buffer, mimeType })
}

test('8.5 S10d opens from the picture, from ⋯ → Details and (above) from the toast\'s View: focus on its first control; Tab reaches rename, ×, each project and the four buttons; Escape, × and the backdrop close it, and focus goes back where it came from', async ({ page }) => {
  const world = await serve(page)
  world.using[F(2)] = [{ ...ORBIT, sections: ['Hero', 'Post Header'] }, { ...FIELD, sections: ['Newsletter'] }]
  await withImages(page)
  await open(page)
  await expect(pic(page, 2)).toHaveAccessibleName(W.details('Hero-shot.jpg'))
  await lookAt(page, world, 2)
  await expect(details(page)).toHaveAccessibleName(W.details('Hero-shot.jpg'))
  await expect(details(page).getByRole('link')).toHaveCount(3)
  const stops = []
  for (let i = 0; i < 8; i += 1) {
    stops.push(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim()))
    await page.keyboard.press('Tab')
  }
  expect(stops).toEqual([W.rename('Hero-shot.jpg'), W.close, 'FField NotesNewsletter', 'OOrbit WeeklyHero · Post Header', `${W.copyUrl}${W.copying}`, `${W.download}${SIGNED_WORDS.preparing}`, `${W.replaceFile}${W.replacing}`, W.delete])
  // each project opens its editor
  expect((await details(page).getByRole('link').evaluateAll((all) => all.map((a) => a.getAttribute('href')))).slice(0, 2)).toEqual([`/projects/${FIELD.id}`, `/projects/${ORBIT.id}`])
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(0)
  await expect(pic(page, 2)).toBeFocused()
  // from the ⋯'s Details: × closes it, and the ⋯ has the keyboard's place again
  await page.keyboard.press('Tab')
  await expect(more(page, 2)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator(`#asset-menu-${F(2)}`).getByRole('button', { name: W.detailsItem })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveCount(1)
  await button(page, W.close).press('Enter')
  await expect(details(page)).toHaveCount(0)
  await expect(more(page, 2)).toBeFocused()
  // the backdrop
  await lookAt(page, world, 2)
  await page.mouse.click(4, 4)
  await expect(details(page)).toHaveCount(0)
  await expect(pic(page, 2)).toBeFocused()
  // opened again at once, before the closed window's `close` has arrived (a task later): a new window, which that late close never takes
  await lookAt(page, world, 2)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  await expect(details(page), 'the second opening stays open').toHaveCount(1)
})

test('8.5 the facts, as S10d draws them at 1440 — "optimized from JPG", the size before struck, the dimensions, the day — an image from before the migration with neither, an SVG with no dimensions; nothing sideways and nothing for axe at 1440, 834 and 390', async ({ page }) => {
  const world = await serve(page)
  world.using[F(2)] = [{ ...ORBIT, sections: ['Hero', 'Post Header'] }, { ...FIELD, sections: ['Newsletter'] }]
  await withImages(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await lookAt(page, world, 2)
  await expect(factOf(page, W.dimensions)).toHaveText('2400 × 1600')
  await expect(factOf(page, W.format)).toHaveText(`WebP${W.optimizedFrom('JPG')}`)
  await expect(factOf(page, W.size)).toHaveText(`2.1 MB${W.was} 4.2 MB`)
  await expect(factOf(page, W.uploaded)).toHaveText(dayLabel(UPLOADED))
  await expect(details(page).locator('h3')).toHaveText(W.used(2))
  const s10d = await details(page).evaluate((d) => {
    const css = (el) => getComputedStyle(el)
    const [picture, side] = d.children
    const img = picture.querySelector('img')
    const name = side.querySelector('button span')
    const pencil = side.querySelector('button svg')
    const close = side.querySelector(`button[aria-label="${'Close'}"] svg`)
    const row = side.querySelector('dl > div')
    const chip = row.querySelector('dd span + span')
    const struck = side.querySelector('s')
    const used = side.querySelector('h3')
    const link = side.querySelector('li a')
    const [square, project, sections] = link.children
    const buttons = [...side.querySelectorAll('div.flex-wrap > button, div.flex-wrap > a')]
    return {
      box: [d.getBoundingClientRect().width, css(d).borderTopLeftRadius, css(d).flexDirection],
      picture: [Math.round((picture.getBoundingClientRect().width / side.getBoundingClientRect().width) * 100) / 100, css(picture).backgroundColor, css(picture).paddingTop],
      img: [Math.round((img.getBoundingClientRect().width / img.getBoundingClientRect().height) * 100) / 100, css(img).borderTopLeftRadius, css(img).boxShadow !== 'none'],
      side: [css(side).paddingTop, css(side).paddingLeft, css(side).rowGap],
      name: [css(name).fontSize, css(name).fontWeight, css(name).borderBottomStyle, pencil.getAttribute('width'), close.getAttribute('width')],
      fact: [css(row).paddingTop, css(row).borderBottomWidth, css(row.querySelector('dt')).fontSize, row.querySelector('dt').getBoundingClientRect().width, css(row.querySelector('dd span')).fontSize, css(row.querySelector('dd span')).fontFamily.includes('Mono')],
      chip: [css(chip).fontSize, css(chip).color, css(chip).backgroundColor],
      struck: [css(struck).fontSize, css(struck).textDecorationLine],
      used: [css(used).fontSize, css(used).textTransform, css(used).fontWeight],
      row: [css(link).paddingTop, css(link).paddingLeft, square.getBoundingClientRect().width, css(project).fontSize, css(sections).fontSize],
      buttons: buttons.map((b) => [b.getBoundingClientRect().height, css(b).fontSize, css(b).borderTopLeftRadius, b.querySelector('svg').getAttribute('width')]),
      danger: css(buttons.at(-1)).borderTopColor,
    }
  })
  expect(s10d).toEqual({
    box: [820, '16px', 'row'],
    picture: [s10d.picture[0], 'rgb(237, 234, 230)', '22px'],
    img: [1.33, '10px', true],
    side: ['22px', '24px', '14px'],
    name: ['15px', '600', 'dashed', '12', '16'],
    fact: ['7px', '1px', '12px', 86, '11.5px', true],
    chip: ['11px', 'rgb(21, 122, 88)', 'rgb(228, 245, 238)'],
    struck: ['11px', 'line-through'],
    used: ['11.5px', 'uppercase', '600'],
    row: ['8px', '11px', 17, '12.5px', '11px'],
    buttons: [0, 1, 2, 3].map(() => [34, '12.5px', '10px', '13']),
    danger: 'rgb(245, 198, 201)',
  })
  expect(s10d.picture[0], 'the picture is 1.15 of the details').toBeGreaterThan(1.1)
  expect(s10d.picture[0]).toBeLessThan(1.2)
  await page.addScriptTag({ path: AXE })
  for (const width of [1440, 834, 390]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await sideways(page), `${width}: nothing sideways`).toBe(0)
    const box = await details(page).boundingBox()
    expect(box.x >= 0 && box.x + box.width <= width, `${width}: the window inside it`).toBe(true)
    if (width < 860) expect(await details(page).evaluate((d) => getComputedStyle(d).flexDirection), `${width}: the picture above`).toBe('column')
    const found = await page.evaluate(async () => (await window.axe.run(document.querySelector('dialog[open]'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`))
    expect(found, `${width}: axe`).toEqual([])
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.keyboard.press('Escape')
  // an image from before the migration: no chip, nothing struck; and nowhere used
  await lookAt(page, world, 0)
  await expect(factOf(page, W.format)).toHaveText('WebP')
  await expect(factOf(page, W.size)).toHaveText('300 KB')
  await expect(details(page).locator('h3')).toHaveText(W.notUsed)
  await expect(details(page).getByRole('link')).toHaveCount(1)
  await page.keyboard.press('Escape')
  // an SVG: no dimensions where it has none
  await lookAt(page, world, 3)
  await expect(factOf(page, W.format)).toHaveText('SVG')
  await expect(details(page).locator('dt', { hasText: W.dimensions })).toHaveCount(0)
})

test('8.5 while it reads, the window is drawn from the tile with the shapes that are coming; a read that fails says so and every action still works; a check that fails says so', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  world.library = LIBRARY()
  const held = holding(world, 'list')
  await pic(page, 2).focus()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveCount(1)
  await expect(factOf(page, W.size)).toHaveText('2.1 MB')
  await expect(factOf(page, W.dimensions).locator('[aria-hidden]')).toHaveCount(1)
  world.held = null
  held.go()
  await expect(factOf(page, W.dimensions)).toHaveText('2400 × 1600')
  await page.keyboard.press('Escape')
  world.answer = (at) => (at === 'list' || at === 'usage' ? 502 : null)
  await pic(page, 2).focus()
  await page.keyboard.press('Enter')
  await expect(details(page).locator('[id$="-read"]')).toHaveText(W.unreadDetails)
  await expect(details(page).locator('h3')).toHaveText(W.usageUnread)
  await expect(factOf(page, W.format)).toHaveText('WebP')
  await expect(details(page).locator('dt', { hasText: W.dimensions })).toHaveCount(0)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await button(page, W.copyUrl).press('Enter')
  await expect(inDetails(page)).toHaveText(W.copied(SHARE_LINK_DAYS))
})

test('8.5 rename: Saving… then the new name in the window, on the tile and said; empty or unchanged sends nothing; Escape takes it back alone; leaving the field saves; 5xx, no connection and signed out keep the typed name and say so', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await lookAt(page, world, 2)
  const field = () => details(page).getByRole('textbox')
  /** the name pressed, once it has the keyboard's place again (a field that closes gives it back a frame later) */
  const rename = async (name = 'Hero-shot.jpg') => {
    await expect(details(page).getByRole('button', { name: W.rename(name) })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(field()).toBeFocused()
  }
  await rename()
  expect(await field().evaluate((f) => [f.selectionStart, f.selectionEnd, f.value.length])).toEqual([0, 13, 13])
  // Escape takes back the rename, and only the rename
  await page.keyboard.type('nope.jpg')
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(1)
  await expect(field()).toHaveCount(0)
  await expect(details(page).getByRole('button', { name: W.rename('Hero-shot.jpg') })).toBeFocused()
  // unchanged, and empty: nothing sent
  for (const typed of ['Hero-shot.jpg', '   ']) {
    await rename()
    await field().fill(typed)
    await page.keyboard.press('Enter')
    await expect(field()).toHaveCount(0)
  }
  expect(world.renames).toEqual([])
  // failures keep the typed name, and say why
  for (const [status, words] of [[502, W.notRenamed], [0, W.notRenamed], [401, W.signedOutRename]]) {
    world.answer = (at) => (at === 'rename' ? status : null)
    if ((await field().count()) === 0) await rename()
    await field().fill('boats.jpg')
    await page.keyboard.press('Enter')
    await expect(details(page).locator('[id$="-named"]')).toHaveText(words)
    await expect(field()).toHaveValue('boats.jpg')
  }
  world.answer = () => null
  const held = holding(world, 'rename')
  await page.keyboard.press('Enter')
  await expect(details(page).locator('[id$="-named"]')).toHaveText(W.saving)
  await expect(field()).toHaveAttribute('aria-busy', 'true')
  await expect(field()).toHaveAttribute('aria-disabled', 'true')
  world.held = null
  held.go()
  await expect(details(page).locator('[id$="-named"]')).toHaveText(W.renamed('boats.jpg'))
  await expect(details(page)).toHaveAccessibleName(W.details('boats.jpg'))
  await expect(details(page).getByRole('button', { name: W.rename('boats.jpg') })).toBeFocused()
  expect(world.renames.at(-1)).toEqual({ owner: '00000000-0000-4000-8000-0000000000aa', id: F(2), name: 'boats.jpg' })
  // leaving the field saves too
  await rename('boats.jpg')
  await field().fill('quay.jpg')
  await page.keyboard.press('Tab')
  await expect(details(page).locator('[id$="-named"]')).toHaveText(W.renamed('quay.jpg'))
  await page.keyboard.press('Escape')
  await expect(tile(page, 2).getByText('quay.jpg', { exact: true })).toHaveCount(1)
  await expect(pic(page, 2)).toHaveAccessibleName(W.details('quay.jpg'))
})

test('8.5 Download: Preparing… — busy, never disabled — then the file as an attachment and the page stays; signed out and failed say 7.23b\'s sentences', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await lookAt(page, world, 2)
  const held = holding(world, 'download')
  const arriving = page.waitForEvent('download')
  await downloadLink(page).press('Enter')
  await expect(downloadLink(page)).toHaveAttribute('aria-busy', 'true')
  await expect(downloadLink(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(action(page, 'copy')).toHaveAttribute('aria-disabled', 'true')
  world.held = null
  held.go()
  expect((await arriving).suggestedFilename()).toBe('harbour.webp')
  await expect(downloadLink(page)).not.toHaveAttribute('aria-busy', 'true')
  await expect(page).toHaveURL(new RegExp(`${HARNESS}$`))
  expect(world.downloads).toEqual([{ owner: '00000000-0000-4000-8000-0000000000aa', id: F(2), accept: 'application/json' }])
  for (const [status, words] of [[401, SIGNED_WORDS.signedOut], [502, SIGNED_WORDS.failed], [0, SIGNED_WORDS.failed]]) {
    world.answer = (at) => (at === 'download' ? status : null)
    await downloadLink(page).press('Enter')
    await expect(inDetails(page)).toHaveText(words)
  }
})

test('8.5 Copy URL (R-329): Copying…, then the link on the clipboard and the 7 days said; a clipboard refused shows the URL selected to copy from; 5xx and signed out say so', async ({ page, context }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await lookAt(page, world, 2)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const held = holding(world, 'link')
  await button(page, W.copyUrl).press('Enter')
  await expect(action(page, 'copy')).toHaveAttribute('aria-busy', 'true')
  await expect(action(page, 'copy')).toHaveAttribute('aria-disabled', 'true')
  expect(await action(page, 'copy').evaluate((b) => b.disabled), 'never `disabled`').toBe(false)
  world.held = null
  held.go()
  await expect(inDetails(page)).toHaveText(W.copied(SHARE_LINK_DAYS))
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(new RegExp(`/signed/${F(2)}\\?token=seven-days$`))
  // a clipboard the browser refuses: the URL in a field, selected, and nothing false said
  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new DOMException('refused', 'NotAllowedError'))))
  await button(page, W.copyUrl).press('Enter')
  await expect(inDetails(page)).toHaveText(W.copyHere)
  const field = details(page).getByRole('textbox', { name: W.linkLabel })
  await expect(field).toBeFocused()
  expect(await field.evaluate((f) => [f.readOnly, f.selectionEnd - f.selectionStart === f.value.length, f.value.endsWith('?token=seven-days')])).toEqual([true, true, true])
  for (const [status, words] of [[502, W.notCopied], [0, W.notCopied], [401, W.signedOutCopy]]) {
    world.answer = (at) => (at === 'link' ? status : null)
    await button(page, W.copyUrl).press('Enter')
    await expect(inDetails(page)).toHaveText(words)
  }
})

test('8.5 Replace file: Replacing… with Optimizing… and then the bytes under the buttons; then the new picture, its facts and the day it was replaced, the name kept, said — and the tile and the meter move', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 48 * MB)
  world.weighs = 300 * KB
  world.using[F(2)] = [{ ...ORBIT, sections: ['Hero'] }]
  await withRoom(page, world.room, { 'x-inflozo-harness-images': 'on' })
  await open(page)
  await lookAt(page, world, 2)
  const before = await details(page).locator('img').getAttribute('src')
  // held at the sign: optimized, nothing sent yet — "Optimizing…" under the buttons, and the button says "Replacing…" (its words, seen and named)
  const signing = holding(world, 'sign')
  await replaceWith(page, 'lighthouse.jpg', await picture(page, { w: 1600, h: 1200, seed: 7 }))
  await expect.poll(() => typeof signing.go, 'the sign reached the server and is held').toBe('function')
  await expect(details(page).locator('[id$="-progress"]')).toHaveText(W.optimizing)
  await expect(action(page, 'replace')).toHaveAccessibleName(W.replacing)
  expect(await action(page, 'replace').evaluate((b) => b.innerText.trim()), 'the words the button shows').toBe(W.replacing)
  await expect(action(page, 'replace')).toHaveAttribute('aria-busy', 'true')
  await expect(action(page, 'replace')).toHaveAttribute('aria-disabled', 'true')
  expect(await action(page, 'replace').evaluate((b) => b.disabled), 'never `disabled`').toBe(false)
  // …then held at the last call, its files sent: the bytes under the buttons
  const held = holding(world, 'done')
  signing.go()
  await expect.poll(() => typeof held.go, 'the last call reached the server and is held').toBe('function')
  await expect(details(page).locator('[id$="-progress"]')).toHaveText(/^[\d.]+ [KM]B of [\d.]+ [KM]B$/)
  await expect(action(page, 'replace')).toHaveAccessibleName(W.replacing)
  // a replace on its way is waited for: Escape, × and the backdrop. (Story 8.5's Review) And Escape again, which a page cannot refuse a
  // second time without a press between (a close watcher): the window opens again. And its project's link and the rename are held too, so
  // the replace still ends here, and says how
  const at = page.url()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(1)
  await button(page, W.close).press('Enter')
  await page.mouse.click(4, 4)
  await expect(details(page)).toHaveCount(1)
  await expect(button(page, W.rename('Hero-shot.jpg'))).toHaveAttribute('aria-disabled', 'true')
  await button(page, W.rename('Hero-shot.jpg')).press('Enter')
  await expect(details(page).getByRole('textbox'), 'no rename while it replaces').toHaveCount(0)
  await expect(details(page).getByRole('link', { name: /Orbit Weekly/ })).toHaveAttribute('aria-disabled', 'true')
  // a navigation asks for the editor's route at once (`next dev` prefetches nothing), long before its page is drawn: so it is the request
  const went = []
  const going = (r) => r.url().includes(ORBIT.id) && went.push(r.url())
  page.on('request', going)
  await details(page).getByRole('link', { name: /Orbit Weekly/ }).press('Enter')
  await page.waitForTimeout(500)
  page.off('request', going)
  expect(went, 'the page stays: the editor is never asked for').toEqual([])
  await expect(details(page)).toHaveCount(1)
  expect(page.url(), 'the page stays').toBe(at)
  world.held = null
  held.go()
  await expect(inDetails(page)).toHaveText(W.replaced('Hero-shot.jpg'))
  await expect(details(page).locator('[id$="-progress"]')).toHaveCount(0)
  const call = world.calls.find((c) => c.intent === 'done' && c.replaces === F(2))
  expect(call.from).toEqual({ mime: 'image/jpeg', bytes: call.from.bytes })
  expect(world.calls.filter((c) => c.replaces === F(2)).map((c) => c.intent)).toEqual(['sign', 'done'])
  expect(world.calls.find((c) => c.intent === 'sign' && c.replaces === F(2)).id, 'a fresh folder, of the server\'s naming').toBeUndefined()
  // the new file, wherever it is drawn: its address carries the new hash
  await expect(details(page).locator('img')).not.toHaveAttribute('src', before)
  await expect(details(page).locator('img')).toHaveAttribute('src', new RegExp(`hash=${call.hash.slice(0, 16)}$`))
  await expect(factOf(page, W.dimensions)).toHaveText('1600 × 1200')
  await expect(factOf(page, W.uploaded)).toHaveText(`${dayLabel(UPLOADED)} · ${W.replacedOn(dayLabel(new Date().toISOString()))}`)
  await expect(details(page)).toHaveAccessibleName(W.details('Hero-shot.jpg'))
  await expect(meter(page)).toHaveAttribute('aria-valuetext', spaceLabel(world.room))
  await page.keyboard.press('Escape')
  await expect(pic(page, 2).locator('img')).toHaveAttribute('src', new RegExp(`hash=${call.hash.slice(0, 16)}$`))
  await expect(tile(page, 2).getByText(bytesLabel(240 * KB))).toHaveCount(1)
})

test('8.5 Replace file refused: a wrong type, too big, its own file, another image\'s file, no room, lost part-way, signed out, too many — each said, nothing swapped; an SVG whose code parts went still replaces, and says so', async ({ page }) => {
  const world = await serve(page)
  world.room = room('free', 100 * MB - 50 * KB)
  world.weighs = 50 * KB
  await withRoom(page, world.room, { 'x-inflozo-harness-images': 'on' })
  await open(page)
  await lookAt(page, world, 4)
  const jpg = await picture(page, { w: 600, h: 400, seed: 3 })
  const expectSaid = async (name, buffer, words, type) => {
    await replaceWith(page, name, buffer, type)
    await expect(inDetails(page)).toHaveText(words)
    await expect(action(page, 'replace')).not.toHaveAttribute('aria-busy', 'true')
  }
  await expectSaid('notes.pdf', Buffer.from('%PDF'), W.wrongType('notes.pdf'), 'application/pdf')
  await expectSaid('huge.jpg', Buffer.alloc(11 * MB), W.tooBig('huge.jpg', 11 * MB, 10))
  for (const [at, status, words] of [['sign', 401, W.signedOutReplace], ['sign', 429, W.tooMany], ['done', 502, W.notReplaced('img2.jpg')], ['put', 0, W.notReplaced('img2.jpg')]]) {
    world.answer = (where) => (where === at ? status : null)
    await expectSaid('quay.jpg', jpg, words)
  }
  world.answer = () => null
  world.already = { id: F(5), display_name: 'a hero.webp', bytes: 1, mime: 'image/webp', hash: '05'.repeat(32) }
  await expectSaid('quay.jpg', jpg, W.alreadyAs('quay.jpg', 'a hero.webp'))
  world.already = undefined
  // what it adds is more than is left: 413 with the growth, which the line says rounded up beside what is left rounded down
  const big = await picture(page, { w: 2400, h: 1600, seed: 4 })
  const growth = (b) => b - LIBRARY()[4].stored
  await replaceWith(page, 'wide.jpg', big)
  await expect(inDetails(page)).toHaveText(/^wide\.jpg needs [\d.]+ [KM]B more, and you have 50 KB left\.$/)
  const sign = world.calls.filter((c) => c.intent === 'sign' && c.replaces === F(4)).at(-1)
  await expect(inDetails(page)).toHaveText(W.noRoomMore('wide.jpg', growth(sign.bytes), 50 * KB))
  expect(world.library.find((i) => i.id === F(4)).hash, 'the image as it was').toBe('04'.repeat(32))
  // it replaces once; then the same file again is the file it has
  world.room = room('free', 3 * MB)
  await expectSaid('quay.jpg', jpg, W.replaced('img2.jpg'))
  const sends = world.sent.length
  await expectSaid('quay-again.jpg', jpg, W.same('quay-again.jpg'))
  expect(world.sent.length, 'nothing sent').toBe(sends)
  // an SVG that lost a drawn part to the cleaning still replaces, with 8.1's sentence
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="40" height="40"><defs><rect id="r" width="9" height="9"/></defs><use href="#r"/><circle cx="20" cy="20" r="8"/></svg>')
  await expectSaid('mark.svg', svg, W.lost('mark.svg'), 'image/svg+xml')
})

test('8.5 gone meanwhile: Copy URL, Download, Replace file or the rename answered 404 — the window closes, the tile goes, and it is said', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  const steps = [
    async () => button(page, W.copyUrl).press('Enter'),
    async () => downloadLink(page).press('Enter'),
    async () => replaceWith(page, 'quay.jpg', await picture(page, { w: 300, h: 200, seed: 9 })),
    async () => {
      await page.keyboard.press('Enter')
      await expect(details(page).getByRole('textbox')).toBeFocused()
      await details(page).getByRole('textbox').fill('gone.jpg')
      await page.keyboard.press('Enter')
    },
  ]
  for (const [k, step] of steps.entries()) {
    const n = [0, 1, 4, 5][k]
    await lookAt(page, world, n)
    world.answer = (at) => (['link', 'download', 'rename'].includes(at) ? 404 : null)
    // another tab deleted it: the replace's sign finds no row
    if (k === 2) world.library = world.library.filter((i) => i.id !== F(n))
    await step()
    await expect(details(page)).toHaveCount(0)
    await expect(pic(page, n)).toHaveCount(0)
    await expect(said(page)).toHaveText(W.gone(LIBRARY()[n].display_name))
    world.answer = () => null
  }
  // opened on one deleted before it was read: it closes the same way
  world.library = LIBRARY().filter((i) => i.id !== F(2))
  await pic(page, 2).focus()
  await page.keyboard.press('Enter')
  await expect(said(page)).toHaveText(W.gone('Hero-shot.jpg'))
  await expect(pic(page, 2)).toHaveCount(0)
})

test('8.5 Delete from S10d: 8.4\'s window over it, focus on Cancel; Cancel gives the keyboard back to Delete; deleted, both close and the keyboard\'s place is the next image', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await lookAt(page, world, 1)
  await button(page, W.delete).press('Enter')
  await expect(window_(page)).toContainText(W.unused)
  await expect(window_(page).getByRole('button', { name: W.cancel })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(window_(page)).toHaveCount(0)
  await expect(details(page)).toHaveCount(1)
  await expect(button(page, W.delete)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(window_(page)).toContainText(W.unused)
  await deleteButton(page).press('Enter')
  await expect(window_(page)).toHaveCount(0)
  await expect(details(page)).toHaveCount(0)
  await expect(pic(page, 1)).toHaveCount(0)
  await expect(said(page)).toHaveText(W.deleted('old-logo.png'))
  await expect(pic(page, 2)).toBeFocused()
})

test('8.5 (Review) S10d, read again on open, finds the image renamed and replaced in another tab: drawn new there, and on its tile once closed; renamed out of the search, closing it gives the keyboard to the heading', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  world.library = LIBRARY().map((i) => (i.id === F(2) ? { ...i, display_name: 'ships.jpg', hash: 'c3'.repeat(32) } : i))
  await pic(page, 2).focus()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveAccessibleName(W.details('ships.jpg'))
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(0)
  await expect(pic(page, 2), 'one name for one thing: the tile says it too').toHaveAccessibleName(W.details('ships.jpg'))
  await expect(pic(page, 2).locator('img')).toHaveAttribute('src', new RegExp(`hash=${'c3'.repeat(8)}$`))
  // searched, then renamed out of the search: its tile is not drawn, so the keyboard goes to the heading, never lost to the page
  await open(page, '?q=hero')
  world.library = LIBRARY()
  await lookAt(page, world, 2)
  await renameIn(page, 'Hero-shot.jpg', 'boats.jpg')
  await expect(pic(page, 2)).toHaveCount(0)
  await expect(page.locator('#assets-heading')).toBeFocused()
})

test('8.5 (Review) a replace whose facts cannot be read again: the new file is drawn and said, the old file\'s facts are not drawn beside it, and that they could not be read is said', async ({ page }) => {
  const world = await serve(page)
  await withImages(page)
  await open(page)
  await lookAt(page, world, 2)
  await expect(factOf(page, W.dimensions)).toHaveText('2400 × 1600')
  await expect(details(page).locator('s')).toHaveCount(1)
  world.answer = (at) => (at === 'list' ? 502 : null)
  await replaceWith(page, 'lighthouse.jpg', await picture(page, { w: 900, h: 600, seed: 12 }))
  await expect(inDetails(page)).toHaveText(W.replaced('Hero-shot.jpg'))
  await expect(details(page).locator('[id$="-read"]')).toHaveText(W.unreadDetails)
  await expect(factOf(page, W.dimensions), 'the old file\'s size in pixels').toHaveCount(0)
  await expect(details(page).locator('s'), 'the old source\'s size, struck beside the new').toHaveCount(0)
  const hash = world.calls.find((c) => c.intent === 'done' && c.replaces === F(2)).hash.slice(0, 16)
  await expect(details(page).locator('img')).toHaveAttribute('src', new RegExp(`hash=${hash}$`))
})

test('8.5 an open editor: an image replaced or renamed elsewhere is learned when the tab is next looked at — the canvas draws the new file, the slot\'s row the new name; one unchanged repaints nothing; a read that fails changes nothing', async ({ page }) => {
  const world = await serve(page)
  await page.setExtraHTTPHeaders({ 'x-inflozo-harness-image': 'read' })
  await openEditor(page)
  expect(await drawn(page)).toBe(SAVED.id)
  expect(await drawnHash(page)).toBe(SAVED.hash.slice(0, 16))
  // unchanged: the same picture element stays
  world.library = [{ ...SAVED }]
  await canvas(page).locator('.cx__picture').evaluate((img) => (img.dataset.kept = 'yes'))
  await returnToTab(page)
  await expect.poll(() => world.lists.length).toBe(1)
  await page.waitForTimeout(300)
  expect(await canvas(page).locator('.cx__picture').getAttribute('data-kept'), 'one known unchanged repaints nothing').toBe('yes')
  // replaced and renamed in another tab, looked at while the library cannot be read: nothing changes
  world.library = [{ ...SAVED, hash: 'c3'.repeat(32), display_name: 'lighthouse.jpg', bytes: 240 * KB }]
  world.answer = (at) => (at === 'list' ? 502 : null)
  await returnToTab(page)
  await expect.poll(() => world.lists.length).toBe(2)
  await page.waitForTimeout(300)
  expect(await drawnHash(page)).toBe(SAVED.hash.slice(0, 16))
  world.answer = () => null
  await returnToTab(page)
  await expect.poll(() => drawnHash(page)).toBe('c3'.repeat(8))
  expect(await drawn(page)).toBe(SAVED.id)
  expect(await rowSays(page)).toEqual(['lighthouse.jpg', '240 KB · WebP', W.replace])
})

/* ───────── STORY 8.5 — the picker in the same tab as S10d (`harness/assets` with `x-inflozo-harness-picker: on`, its slot holding
   Hero-shot.jpg): what S10d renames or replaces reaches the picker's row, its last read and the queue's `added` through `revised`. */

const withPicker = (page) => page.setExtraHTTPHeaders({ 'x-inflozo-harness-images': 'on', 'x-inflozo-harness-picker': 'on' })
const pickerTrigger = (page) => page.locator('#harness-picture')
const pickedRow = async (page) => (await pickerTrigger(page).locator('..').innerText()).split('\n').map((t) => t.trim()).filter(Boolean)
const pickedSrc = (page) => pickerTrigger(page).locator('..').locator('img').getAttribute('src')
async function openHarnessPicker(page) {
  await pickerTrigger(page).press('Enter')
  await expect(dialog(page).getByRole('searchbox')).toBeFocused()
}
/** …and closed, its cells gone: they carry the page's tile ids (`tileId`), which the harness alone draws twice */
async function closeHarnessPicker(page) {
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-cell]')).toHaveCount(0)
}
/** S10d's rename, from the name focused to the window closed */
async function renameIn(page, from, to) {
  await expect(details(page).getByRole('button', { name: W.rename(from) })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(details(page).getByRole('textbox')).toBeFocused()
  await details(page).getByRole('textbox').fill(to)
  await page.keyboard.press('Enter')
  await expect(details(page).locator('[id$="-named"]')).toHaveText(W.renamed(to))
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(0)
}

test('8.5 a rename reaches the picker in the same tab: its row says the new name (`mine` prefers the revised tile), its last read shown while it reads again says it (`heldBy`), and an upload of this tab\'s, renamed, is renamed in the queue\'s `added`', async ({ page }) => {
  const world = await serve(page)
  await withPicker(page)
  await open(page)
  world.library = LIBRARY()
  // the slot's image as the page read it (`known`, the editor's server read), and then the picker's own read of the library
  await expect.poll(() => pickedRow(page)).toEqual(['Hero-shot.jpg', '2.1 MB · WebP', W.replace])
  await openHarnessPicker(page)
  await expect(cells(page)).toHaveCount(6)
  await closeHarnessPicker(page)
  await expect.poll(() => pickedRow(page)).toEqual(['Hero-shot.jpg', '2.1 MB · WebP', W.replace])
  // one uploaded in this tab: in the queue's `added`, and not in what the picker last read
  await choose(page, ['quay.jpg', await picture(page, { w: 300, h: 200, seed: 31 })])
  await expect(toast(page)).toBeVisible()
  const quay = world.calls.find((c) => c.intent === 'done').id
  // both renamed in S10d
  await lookAt(page, world, 2)
  await renameIn(page, 'Hero-shot.jpg', 'boats.jpg')
  await page.locator(`#asset-${quay}`).focus()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveCount(1)
  await renameIn(page, 'quay.jpg', 'pier.jpg')
  // the slot's row, with no read since
  await expect.poll(() => pickedRow(page)).toEqual(['boats.jpg', '2.1 MB · WebP', W.replace])
  // the picker again, its read held: what it shows meanwhile is its last read as renamed since, and `added` as renamed since
  const lists = world.lists.length
  const held = holding(world, 'list')
  await openHarnessPicker(page)
  // `next dev`'s StrictMode opens the picker's read twice: any read held will do
  await expect.poll(() => world.lists.length).toBeGreaterThan(lists)
  expect(await names(page), 'while it reads').toEqual(['pier.jpg', 'img10.jpg', 'old-logo.png', 'boats.jpg', 'mark.svg', 'img2.jpg', 'a hero.webp'])
  world.held = null
  held.go()
  await closeHarnessPicker(page)
  // (Story 8.5's Review) renamed again in another tab: a read begun after this tab's rename is newer, and wins in the row and the picker
  world.library = world.library.map((i) => (i.id === F(2) ? { ...i, display_name: 'ships.jpg' } : i))
  await openHarnessPicker(page)
  await expect.poll(() => names(page)).toContain('ships.jpg')
  await closeHarnessPicker(page)
  await expect.poll(() => pickedRow(page), 'never this tab\'s older name').toEqual(['ships.jpg', '2.1 MB · WebP', W.replace])
  // …and one renamed here, chosen, then deleted here: the slot lets it go, never drawing the name it had (`forget` takes it out of `revised`)
  await openHarnessPicker(page)
  await dialog(page).locator('[data-cell][title="pier.jpg"]').press('Enter')
  await expect.poll(() => pickedRow(page)).toEqual(['pier.jpg', '1 KB · WebP', W.replace])
  // chosen, it closes: its cells carry the tiles' ids, which the harness alone draws twice
  await expect(page.locator('[data-cell]')).toHaveCount(0)
  await page.locator(`#asset-${quay}`).focus()
  await page.keyboard.press('Enter')
  await expect(details(page)).toHaveCount(1)
  await button(page, W.delete).press('Enter')
  // Delete image is offered once the window has checked where it is used
  await expect(window_(page)).toContainText(W.unused)
  await deleteButton(page).press('Enter')
  await expect(details(page)).toHaveCount(0)
  await expect.poll(async () => (await pickedRow(page))[0], 'the deleted image\'s name is not drawn').toBe(W.noImage)
})

test('8.5 a replace reaches the picker in the same tab: its row\'s thumbnail and its last read\'s carry the new hash, before any read again', async ({ page }) => {
  const world = await serve(page)
  await withPicker(page)
  await open(page)
  world.library = LIBRARY()
  await openHarnessPicker(page)
  await expect(cells(page)).toHaveCount(6)
  await closeHarnessPicker(page)
  await expect.poll(() => pickedSrc(page)).toBe(`/app/canvas?image=${F(2)}&w=400&hash=${'02'.repeat(8)}`)
  await lookAt(page, world, 2)
  await replaceWith(page, 'lighthouse.jpg', await picture(page, { w: 900, h: 600, seed: 12 }))
  await expect(inDetails(page)).toHaveText(W.replaced('Hero-shot.jpg'))
  const hash = world.calls.find((c) => c.intent === 'done' && c.replaces === F(2)).hash.slice(0, 16)
  await page.keyboard.press('Escape')
  await expect(details(page)).toHaveCount(0)
  await expect.poll(() => pickedSrc(page), 'the slot\'s row').toBe(`/app/canvas?image=${F(2)}&w=400&hash=${hash}`)
  const held = holding(world, 'list')
  await openHarnessPicker(page)
  await expect(dialog(page).locator(`#asset-${F(2)} img`), 'its last read, while it reads again').toHaveAttribute('src', `/app/canvas?image=${F(2)}&w=400&hash=${hash}`)
  world.held = null
  held.go()
  await closeHarnessPicker(page)
})
