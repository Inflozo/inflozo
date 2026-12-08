// Story 8.1's Review — THE IMAGE LIBRARY IN A BROWSER, ON EVERY PUSH, in the keyboard gate's own run (`pnpm keyboard`).
//
// `assets.test.ts`, `svg-clean.test.ts` and `asset-upload.test.ts` hold the rules and have no canvas; `run-verify-assets.mjs` has
// everything and is run by hand. CI publishes on every push, so what is here is what must not break unseen between two walks: the
// files the browser really makes, with its own encoder and with Safari's stand-in, and the queue when the connection goes.
//
// Supabase is stood in for: `serve` answers the upload route and the signed links, and keeps what it was sent. WHAT IT CANNOT PROVE
// is the walk's — Storage, the row, and the content-security policy, which `next dev` relaxes.

import { expect, test } from '@playwright/test'

const { ASSET_WORDS: W, objectNames } = await import(new URL('../../apps/web/lib/assets.ts', import.meta.url).href)
const HARNESS = '/app/harness/assets'

/** What stands in for the server: `sent` is every file that reached "Storage", `calls` every call of the route, and `answer` what each
 *  is told — null for yes, a status, or 0 for no connection at all */
async function serve(page) {
  const world = { sent: [], calls: [], answer: () => null }
  const told = (at, route) => {
    const status = world.answer(at)
    if (status === null) return null
    return status === 0 ? route.abort('internetdisconnected') : route.fulfill({ status, body: '' })
  }
  await page.route('**/app/canvas?image=*', (route) => route.fulfill({ status: 404, body: '' }))
  await page.route((url) => url.pathname === HARNESS, (route) => told('page', route) ?? route.fallback())
  await page.route('**/app/assets/upload', (route) => {
    const call = route.request().postDataJSON()
    world.calls.push(call)
    const id = call.id ?? `00000000-0000-4000-8000-${String(world.calls.length).padStart(12, '0')}`
    return told(call.intent, route) ?? route.fulfill({
      json: call.intent === 'done'
        ? { asset: { id, display_name: call.name, bytes: 1000, mime: call.mime } }
        : { id, uploads: Object.keys(objectNames(call.mime, call.w)).map((key) => ({ key, url: `${new URL(page.url()).origin}/stand-in/${key}` })) },
    })
  })
  await page.route('**/stand-in/**', (route) => {
    world.sent.push({ key: route.request().url().split('/').at(-1), type: route.request().headers()['content-type'], body: route.request().postDataBuffer() })
    return told('put', route) ?? route.fulfill({ status: 200, body: '' })
  })
  return world
}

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
  await expect(tiles(page).first()).toBeFocused()
})

test('a library that could not be read is never drawn as an empty one', async ({ page }) => {
  await serve(page)
  await open(page)
  await expect(page.getByText(W.drop), 'the control: an empty one is the drop zone').toBeVisible()
  await open(page, '?read=failed')
  await expect(page.getByText('load your images')).toBeVisible()
  await expect(page.getByText(W.drop)).toHaveCount(0)
})
