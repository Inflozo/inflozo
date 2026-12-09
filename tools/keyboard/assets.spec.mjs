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
// fixture section holds a picture). No section of a real project does before Story 9.1, so this is the only place the two meet.

import { expect, test } from '@playwright/test'

const { ASSET_WORDS: W, noneFound, objectNames } = await import(new URL('../../apps/web/lib/assets.ts', import.meta.url).href)
const { CLEAR_SEARCH } = await import(new URL('../../apps/web/lib/projects.ts', import.meta.url).href)
const HARNESS = '/app/harness/assets'
const EDITOR = '/app/harness/editor'

/** What stands in for the server: `sent` is every file that reached "Storage", `calls` every call of the route, and `answer` what each
 *  is told — null for yes, a status, or 0 for no connection at all — after `held`, where there is one. `library` is what the list route
 *  answers, newest first, `lists` what it was asked for and `owners` by whom, and `already` the image every file turns out to be */
async function serve(page) {
  const world = { sent: [], calls: [], library: [], lists: [], owners: new Set(), answer: () => null }
  const told = (at, route) => {
    const status = world.answer(at)
    if (status === null) return null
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
    if (world.already && call.intent === 'sign') return route.fulfill({ json: { already: world.already } })
    const refused = told(call.intent, route)
    if (refused) return refused
    if (call.intent === 'done') world.library.unshift({ ...image(id, call.name), mime: call.mime, w: call.w })
    return route.fulfill({
      json: call.intent === 'done'
        ? { asset: { id, display_name: call.name, bytes: 1000, mime: call.mime } }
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
  await page.route('**/stand-in/**', (route) => {
    world.sent.push({ key: route.request().url().split('/').at(-1), type: route.request().headers()['content-type'], body: route.request().postDataBuffer() })
    return told('put', route) ?? route.fulfill({ status: 200, body: '' })
  })
  return world
}

/** an image of the library, as the list route answers one */
const image = (id, display_name) => ({ id, display_name, bytes: 1000, mime: display_name.endsWith('.svg') ? 'image/svg+xml' : 'image/webp', w: 900, renditions: ['original'] })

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
  await expect(tiles(page).first()).toBeFocused()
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
const drawn = (page) => canvas(page).locator('#canvas').evaluate((c) => c.querySelector('.cx__picture')?.getAttribute('src')?.split('image=')[1] ?? null)
const trigger = (page) => page.locator('#editor-controls button[id$="-prop-picture"]')
const rowSays = async (page) => (await trigger(page).locator('..').innerText()).split('\n').map((t) => t.trim()).filter(Boolean)
const dialog = (page) => page.locator(`[role="dialog"][aria-label="${W.images}"]:popover-open`)
const cells = (page) => dialog(page).locator('[data-cell]')
/** the canvas route's own address, as a tile and the row ask it for a picture */
const thumb = (id) => `/app/harness/canvas?image=${id}&w=400`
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
