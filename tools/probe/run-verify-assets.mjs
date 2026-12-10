#!/usr/bin/env node
// Story 8.1's I/O matrix, and Story 8.2's and Story 8.3's, executed in a browser against the app and the live Supabase (R-82).
//
//   env $(grep -E '^SUPABASE_(URL|SECRET_KEY|PUBLISHABLE_KEY)=' tools/probe/.env | xargs) OUT_DIR=/tmp/x node tools/probe/run-verify-assets.mjs
//   APP_ORIGIN=http://localhost:3100 APP_PREFIX=/app …            # Dev: a local production build
//   AFTER_DROP=1 …                                                # Story 8.3's Review, once `assets_owner` is dropped
//
// STORY 8.4 — where an image is used and its delete: two projects saved through the app's own save, the index's rows read back (and a
// save that drops one, and another account's id that writes none), the chip, S10c listing both with Cancel focused, the delete — every
// file gone from Storage, the row, its index rows and the meter by its `stored_bytes` — full then room, the route by hand signed out
// and with the other account's id, and `readPictures` on production with the fixture library handed in. Axe with the window open.
//
// STORY 8.5 — an image's details and a replace: an upload keeping the customer's own file and S10d drawing it; harbour.jpg named by two
// projects saved through the app's own save, then replaced through S10d — the row's new folder, hash, `replaced_at`, id and name, both
// index rows kept, the meter by the difference, the old files left in Storage named by no row, the canvas address with the new hash
// redirecting into the new folder, `readPictures` reading the new hash; the same file ("nothing changed"), another image's ("already"),
// and a growth past the limit (413, the row as it was); a rename through S10d read back by the page and `/assets/list`, a session's
// update of `hash` refused (42501); Download's `Content-Disposition` and bytes; Copy URL fetched with no session, its token's life; the
// three routes and a replace with another account's id (404) and signed out (401). Axe with S10d open, and its photograph.
//
// STORY 8.3 — the image space: the meter against `assets_used()`, Free and then Pro by the `entitlements` row; a file that does not
// fit, and one that does after it; a library over its limit (one planted row's `stored_bytes`, large); the last call made by hand
// over the limit, and two at once with room for one; and `uncounted_asset_objects` naming an abandoned file of the walk's own, which it
// then removes, and nobody else's. With AFTER_DROP=1, a customer's own token is refused everything in its own folder, the app's own
// upload is the control, and the account signed out everywhere finds its old token refused at the routes. It changes the walk's own
// account's `entitlements` row and puts it back.
//
// Node 24. Keys reach it through process.env only and it prints none. IT WRITES TO PRODUCTION'S DATABASE AND STORAGE: two throwaway
// accounts, their images, and nothing of anybody else's — so it needs the owner's go in that session. Both are deleted at the end
// whatever failed, their folders emptied first (a cascade removes no bytes, AD-32), and the user count is read before and after.
//
// WHY IT EXISTS. `assets.test.ts`, `svg-clean.test.ts` and `asset-upload.test.ts` hold the rules; none of them has a canvas, a
// content-security policy or a Storage. Here the bytes are really made, sent, listed, read back and decoded — and Safari's path is
// walked in Chromium, with `toBlob` made to answer a PNG as Safari's does, so the encoder runs under the app's real policy.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const here = createRequire(import.meta.url)
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { chromium } = here('@playwright/test')
const { createClient } = web('@supabase/supabase-js')
const AXE = here.resolve('axe-core/axe.min.js')
const { ASSET_WORDS: W, bytesLabel, dayLabel, isLogo, noneFound, SHARE_LINK_DAYS, shrunkFrom, spaceLabel, UPLOADS_PER_HOUR } = await import('../../apps/web/lib/assets.ts')
const { storageBytes, storageSentence } = await import('../../apps/web/lib/plan.ts')
const { seed } = await import('./seed-editor-project.mjs')

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !SUPABASE_PUBLISHABLE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY / SUPABASE_PUBLISHABLE_KEY must be set')
const APP = process.env.APP_ORIGIN || 'https://app.inflozo.com'
// On localhost there is no host split, so the internal prefix is reached directly (`routing.ts`).
const PREFIX = process.env.APP_PREFIX ?? ''
const at = (path) => `${APP}${PREFIX}${path}`
const OUT = process.env.OUT_DIR || mkdtempSync(join(tmpdir(), 'assets-'))
mkdirSync(OUT, { recursive: true })
// a local Supabase signs its own certificate; production's is never waved through, for that switch is the whole process's
const LOCAL = process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0'
if (LOCAL && !['localhost', '127.0.0.1'].includes(new URL(SUPABASE_URL).hostname)) throw new Error('NODE_TLS_REJECT_UNAUTHORIZED=0 is for a Supabase on this computer, and this one is not')

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, options)
const bucket = admin.storage.from('assets')

let fails = 0
let passes = 0
const check = (name, ok, evidence = '') => {
  if (ok) passes += 1
  else fails += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${evidence === '' ? '' : ` — ${typeof evidence === 'string' ? evidence : JSON.stringify(evidence)}`}`)
  return ok
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')

// ───────────── accounts

const FIXTURE = /^assets-harness-\d+-[ab]@inflozo\.com$/
async function users() {
  const all = []
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw new Error(`the user list could not be read, so the cleanup has no control: ${error.message}`)
    if (data.users.length === 0) return all
    all.push(...data.users)
  }
}

/** Every object under an account's folder, as `{id}/{name}` */
async function objectsOf(userId) {
  const { data: folders, error } = await bucket.list(userId, { limit: 1000 })
  if (error) throw new Error(`storage could not be listed: ${error.message}`)
  const found = []
  for (const folder of folders) {
    const { data, error } = await bucket.list(`${userId}/${folder.name}`)
    if (error) throw new Error(`storage could not be listed: ${error.message}`)
    for (const o of data) found.push({ path: `${userId}/${folder.name}/${o.name}`, name: o.name, size: o.metadata?.size, type: o.metadata?.mimetype })
  }
  return found
}

async function drop(userId) {
  const objects = await objectsOf(userId)
  for (let i = 0; i < objects.length; i += 100) await bucket.remove(objects.slice(i, i + 100).map((o) => o.path))
  await admin.auth.admin.deleteUser(userId)
}

/** An account and its session, as `@supabase/ssr` keeps one: `sb-<ref>-auth-token`, base64url JSON, in chunks of 3180 */
async function account(email) {
  const password = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('base64url')
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (made.error) throw new Error(`no account: ${made.error.message}`)
  const signedIn = await createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, options).auth.signInWithPassword({ email, password })
  if (signedIn.error) throw new Error(`no session: ${signedIn.error.message}`)
  const value = `base64-${Buffer.from(JSON.stringify(signedIn.data.session)).toString('base64url')}`
  const key = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
  const parts = value.length <= 3180 ? [[key, value]] : Array.from({ length: Math.ceil(value.length / 3180) }, (_, i) => [`${key}.${i}`, value.slice(i * 3180, (i + 1) * 3180)])
  return {
    id: made.data.user.id,
    // Story 8.3 — the session's own token, for what a customer could ask Supabase for without the app
    token: signedIn.data.session.access_token,
    header: parts.map(([n, v]) => `${n}=${v}`).join('; '),
    cookies: parts.map(([name, v]) => ({ name, value: v, url: APP, httpOnly: true, secure: APP.startsWith('https:'), sameSite: 'Lax' })),
  }
}

// ───────────── files

/** A picture made by the browser: photographic enough that a JPEG of it has some weight, its top left corner red */
async function picture(page, { w, h, type, quality, see = false, seed = 1, grain = 5 }) {
  const base64 = await page.evaluate(
    async ({ w, h, type, quality, see, seed, grain }) => {
      const c = new OffscreenCanvas(w, h)
      const x = c.getContext('2d')
      if (!see) {
        const g = x.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, '#234')
        g.addColorStop(1, '#fc8')
        x.fillStyle = g
        x.fillRect(0, 0, w, h)
        let n = seed
        const next = () => (n = (n * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < (w * h) / (grain * grain * 8); i += 1) {
          x.fillStyle = `hsla(${next() * 360},60%,50%,.25)`
          x.fillRect(next() * w, next() * h, grain, grain)
        }
      }
      x.fillStyle = '#f00'
      x.fillRect(0, 0, w / 4, h / 4)
      const bytes = new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer())
      let s = ''
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return btoa(s)
    },
    { w, h, type, quality, see, seed, grain },
  )
  return Buffer.from(base64, 'base64')
}

/** The same JPEG as a camera turned on its side would save it: EXIF's Orientation 6, "turn me a quarter clockwise" */
function rotated(jpeg) {
  const tiff = Buffer.from('4d4d002a00000008' + '0001' + '0112000300000001' + '00060000' + '00000000', 'hex')
  const app1 = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff])
  const size = Buffer.alloc(2)
  size.writeUInt16BE(app1.length + 2)
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1]), size, app1, jpeg.subarray(2)])
}

/** What a stored object really is: its size, and the colour of its top left corner */
const decoded = (page, bytes, type) =>
  page.evaluate(
    async ({ base64, type }) => {
      const src = `data:${type};base64,${base64}`
      const img = new Image()
      await new Promise((ok, no) => ((img.onload = ok), (img.onerror = () => no(new Error('it does not decode'))), (img.src = src)))
      const c = document.createElement('canvas')
      c.width = img.naturalWidth || 100
      c.height = img.naturalHeight || 100
      const x = c.getContext('2d')
      x.drawImage(img, 0, 0, c.width, c.height)
      const px = (a, b) => [...x.getImageData(Math.floor(c.width * a), Math.floor(c.height * b), 1, 1).data]
      return { w: img.naturalWidth, h: img.naturalHeight, corner: px(0.06, 0.06), middle: px(0.75, 0.75), away: px(0.75, 0.06) }
    },
    { base64: bytes.toString('base64'), type },
  )
const red = ([r, g, b, a]) => r > 180 && g < 90 && b < 90 && a === 255

const SVG = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"'
const LOGO = `<?xml version="1.0"?><!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" [<!ENTITY ns "http://www.w3.org/2000/svg">]>
<svg ${SVG} viewBox="0 0 200 100" onload="alert(1)"><defs><style><![CDATA[.cls-1{fill:#f00}.cls-2{fill:#00f}]]></style></defs>
<script>alert(1)</script><a xlink:href="javascript:alert(1)"><rect class="cls-1" width="100" height="100"/></a><rect class="cls-2" x="100" width="100" height="100" onclick="alert(1)"/><title>a b</title></svg>`
const PARTS = `<svg ${SVG} width="60" height="30"><defs><circle id="a" r="9" cx="9" cy="9"/></defs><use xlink:href="#a"/><rect width="20" height="20"><animate attributeName="x" values="0;9"/></rect></svg>`

// ───────────── the walk

const before = await users().then(async (all) => {
  const stale = all.filter((u) => FIXTURE.test(u.email ?? ''))
  for (const u of stale) await drop(u.id)
  if (stale.length > 0) console.log(`note  swept ${stale.length} stale fixture account(s) an earlier run left behind`)
  return all.length - stale.length
})
console.log(`note  users before: ${before}; photographs in ${OUT}`)

const stamp = Date.now()
const made = []
const browser = await chromium.launch()
try {
  const A = await account(`assets-harness-${stamp}-a@inflozo.com`)
  made.push(A.id)
  const B = await account(`assets-harness-${stamp}-b@inflozo.com`)
  made.push(B.id)

  const rows = async (who = A) => {
    const { data, error } = await admin.from('assets').select('*').eq('user_id', who.id).order('created_at', { ascending: false })
    if (error) throw new Error(`the rows could not be read: ${error.code}`)
    return data
  }
  const call = async (who, body) => {
    const r = await fetch(at('/assets/upload'), { method: 'POST', headers: { 'content-type': 'application/json', ...(who ? { cookie: who.header } : {}) }, body: JSON.stringify({ owner: (who ?? A).id, ...body }) })
    return { status: r.status, body: await r.json().catch(() => null) }
  }

  // one blank page makes and reads pictures, so the app's policy has no say in the fixtures
  const lab = await (await browser.newContext()).newPage()
  const photo = await picture(lab, { w: 4000, h: 3000, type: 'image/jpeg', quality: 0.92, grain: 3 })
  const small = await picture(lab, { w: 600, h: 300, type: 'image/png', see: true })
  const tall = rotated(await picture(lab, { w: 4500, h: 3000, type: 'image/jpeg', quality: 0.8, seed: 7 }))
  const edge = await picture(lab, { w: 800, h: 500, type: 'image/png', seed: 11 })
  const others = await Promise.all([21, 22, 23].map((seed) => picture(lab, { w: 1200, h: 900, type: 'image/jpeg', quality: 0.9, seed })))
  console.log(`note  the photo is ${(photo.length / 1024 / 1024).toFixed(1)} MB`)
  const file = (name, buffer, mimeType = 'image/jpeg') => ({ name, buffer, mimeType })

  const context = async (who, { init = null, width = 1440 } = {}) => {
    const c = await browser.newContext({ viewport: { width, height: 900 }, ignoreHTTPSErrors: LOCAL })
    await c.addCookies(who.cookies)
    // what each upload really carries: the debugger does not count a Blob's bytes
    await c.addInitScript('window.__sent = []; const send = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (body) { if (body) window.__sent.push(body.size); return send.call(this, body) }')
    if (init) await c.addInitScript(init)
    const page = await c.newPage()
    const log = { puts: 0, posts: 0, encoder: [], policy: [], errors: [], windows: [] }
    // listened for from the start: the browser is told to hand its file window over, which takes a moment
    page.on('filechooser', (chooser) => log.windows.push(chooser))
    page.on('request', (r) => {
      if (r.method() === 'PUT' && r.url().includes('/object/upload/sign/')) log.puts += 1
      if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/assets/upload')) log.posts += 1
      if (/\.wasm(\?|$)/.test(r.url())) log.encoder.push(r.url())
    })
    page.on('console', (m) => /content security policy/i.test(m.text()) && log.policy.push(m.text()))
    page.on('pageerror', (e) => log.errors.push(String(e)))
    return { c, page, log }
  }
  /** Every sentence the lines and the live region have shown, kept from now on */
  const watch = (page) =>
    page.evaluate(() => {
      window.__said = []
      const read = () => {
        for (const el of document.querySelectorAll('ul[aria-label="Uploads"] li, main [role="log"] p')) {
          const t = el.textContent
          if (t && !window.__said.includes(t)) window.__said.push(t)
        }
      }
      new MutationObserver(read).observe(document.querySelector('main'), { subtree: true, childList: true, characterData: true })
    })
  const said = (page) => page.evaluate(() => window.__said)
  const open = async (page) => {
    await page.goto(at('/assets'), { waitUntil: 'load' })
    await page.locator('#asset-files').waitFor({ state: 'attached' })
    await page.waitForFunction(() => Object.keys(document.querySelector('#asset-files') ?? {}).some((k) => k.startsWith('__react')))
    await watch(page)
  }
  const choose = (page, ...files) => page.locator('#asset-files').setInputFiles(files)
  const toast = (page) => page.locator('[role="status"]', { has: page.locator('button', { hasText: 'View' }) })
  const lines = (page) => page.locator('ul[aria-label="Uploads"] li')
  const tiles = (page) => page.locator('ul[aria-label="Images"] li')
  /** Story 8.5 — one image's tile, by the picture inside it */
  const tileOf = (page, id) => page.locator(`li:has(> #asset-${id})`)
  const toasted = async (page) => {
    await toast(page).waitFor({ timeout: 90_000 })
    return (await toast(page).locator('span').first().innerText()).replace(/\s+/g, ' ').trim()
  }
  /** The line that says this, waited for: what it says in full, or what the lines say instead */
  const line = async (page, sentence) => {
    const one = lines(page).filter({ hasText: sentence }).first()
    // a call has been held for 69 seconds between this browser and Vercel, and answered at once when it got there (DW-204)
    await one.waitFor({ timeout: 100_000 }).catch(() => {})
    return ((await one.count()) > 0 ? await one.innerText() : (await lines(page).allInnerTexts()).join(' | ')).replace(/\s+/g, ' ')
  }
  const axe = async (page, what, { widths = [1440, 834, 390], within = null } = {}) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.waitForTimeout(250)
      await page.addScriptTag({ path: AXE }).catch(() => {})
      // the app's policy refuses an injected script, so axe goes in through the debugger
      if (!(await page.evaluate(() => 'axe' in window))) await page.evaluate(`${(await import('node:fs')).readFileSync(AXE, 'utf8')};0`)
      const found = await page.evaluate(async (within) => (await window.axe.run(within ?? document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations.map((v) => `${v.id} (${v.impact}): ${v.nodes[0]?.html.slice(0, 120)}`), within)
      check(`axe, ${what}, ${width}`, found.length === 0, found.join(' · ') || 'nothing')
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      check(`nothing hangs off the side, ${what}, ${width}`, wide === 0, `${wide}px`)
      await page.screenshot({ path: join(OUT, `${what.replace(/\W+/g, '-')}-${width}.png`) })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
  }
  /** A row, held to Storage's own listing, to the bytes that came back, and to the sizes the matrix names */
  const holds = async (what, row, { w, h, keys, corner }) => {
    const objects = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${A.id}/${row.id}/`))
    const ext = row.mime === 'image/svg+xml' ? 'svg' : 'webp'
    check(`${what}: the bucket holds exactly its objects`, same(objects.map((o) => o.name).sort(), keys.map((k) => `${k}.${ext}`).sort()), objects.map((o) => `${o.name} ${o.size} ${o.type}`).join(' · '))
    check(`${what}: each of its type`, objects.every((o) => o.type === row.mime))
    check(`${what}: renditions names each one`, same(Object.entries(row.renditions).sort(), keys.map((k) => [k, `${A.id}/${row.id}/${k}.${ext}`]).sort()))
    const size = (k) => objects.find((o) => o.name === `${k}.${ext}`)?.size
    check(`${what}: bytes is the original's, stored_bytes the sum`, row.bytes === size('original') && row.stored_bytes === objects.reduce((n, o) => n + o.size, 0), `${row.bytes} of ${row.stored_bytes}`)
    check(`${what}: w and h`, row.w === w && row.h === h, `${row.w} × ${row.h}`)
    const files = {}
    for (const k of keys) {
      const { data, error } = await bucket.download(`${A.id}/${row.id}/${k}.${ext}`)
      if (error) throw new Error(`${what}: ${k} could not be read back`)
      files[k] = Buffer.from(await data.arrayBuffer())
    }
    check(`${what}: hash is the stored original's own`, row.hash === sha(files.original))
    for (const k of keys) {
      const d = await decoded(lab, files[k], row.mime)
      const width = k === 'original' ? w : Number(k)
      if (ext === 'webp') check(`${what}: ${k} is a WebP, ${width} wide, upright`, files[k].toString('latin1', 0, 4) === 'RIFF' && files[k].toString('latin1', 8, 12) === 'WEBP' && d.w === width && d.h === Math.round((h * width) / w) && corner(d), `${d.w} × ${d.h}`)
      else check(`${what}: it opens as a picture, its colours kept`, corner(d), d)
    }
    return files
  }

  // ── D8d: none yet
  const main = await context(A)
  const { page, log } = main
  await page.goto(at('/sites'), { waitUntil: 'load' })
  const nav = page.locator('nav[aria-label="Sections"] a:visible', { hasText: 'Assets' })
  if (PREFIX === '') {
    await nav.click()
    await page.locator('#asset-files').waitFor({ state: 'attached' })
  }
  // under the internal prefix a link leaves it, so there the link itself is what is read
  check('the side menu’s Assets opens the library', PREFIX === '' ? new URL(page.url()).pathname === '/assets' : (await nav.getAttribute('href')) === '/assets', page.url())
  await open(page)
  check('the item is current', (await page.locator('nav[aria-label="Sections"] a[aria-current="page"]:visible').innerText()) === 'Assets')
  const none = await page.locator('main').innerText()
  const zone = ["Drop images — we'll optimize them ✨", 'Choose files', 'JPG, PNG, SVG or WebP · up to 10 MB each', "Images are optimized (WebP, max 2400 px); originals aren't stored"]
  check('D8d: the zone’s words, in its order', zone.every((w, i) => none.includes(w) && (i === 0 || none.indexOf(w) > none.indexOf(zone[i - 1]))), none.replace(/\s+/g, ' '))
  check('D8d alone: no filter and no sort', (await page.locator('#assets-sort, main [role="group"]').count()) === 0)
  await axe(page, 'D8d none yet')

  // ── the keyboard, and the photo
  for (const name of ['Upload', 'Choose files']) {
    const button = page.locator('button:visible', { hasText: name }).first()
    await button.focus()
    const opened = log.windows.length
    await page.keyboard.press('Enter')
    for (let i = 0; i < 50 && log.windows.length === opened; i += 1) await page.waitForTimeout(100)
    check(`${name}, from the keyboard, opens the file window, for several`, log.windows.length === opened + 1 && log.windows.at(-1).isMultiple())
  }
  // a slow line, so the byte count is really seen to move; and none at all, through the same session, whose word the browser takes
  // over Playwright's own `setOffline` once it has been given
  const cdp = await main.c.newCDPSession(page)
  const slow = (bytes, offline = false) => cdp.send('Network.emulateNetworkConditions', { offline, latency: bytes < 0 ? 0 : 20, downloadThroughput: -1, uploadThroughput: bytes })
  await slow(300 * 1024)
  await choose(page, file('photo.jpg', photo))
  await page.waitForFunction(() => /\d+ [KM]B of /.test(document.querySelector('ul[aria-label="Uploads"]')?.textContent ?? ''), null, { timeout: 60_000 })
  await page.screenshot({ path: join(OUT, 'uploading-1440.png') })
  const leave = new Promise((answer) => page.once('dialog', (d) => (answer(d.type()), d.dismiss())))
  await page.close({ runBeforeUnload: true })
  check('closing the tab part-way asks first', (await Promise.race([leave, new Promise((r) => setTimeout(() => r('nothing'), 5000))])) === 'beforeunload')
  const words = await toasted(page)
  await slow(-1)
  const heard = await said(page)
  check('a photo: its line says "Optimizing…", then a byte count that moves', heard.some((t) => t.includes('photo.jpg') && t.includes('Optimizing…')) && heard.filter((t) => /^photo\.jpg[\d.]+ [KM]B of [\d.]+ [KM]B/.test(t)).length >= 2, heard.filter((t) => / of /.test(t)).slice(0, 3).join(' · '))
  check('its progress and its outcome are announced', ['Optimizing photo.jpg…', 'Uploading photo.jpg…', 'photo.jpg is uploaded.'].every((t) => heard.includes(t)))
  check('a photo: the toast', /^Optimized: [\d.]+ MB → [\d.]+ [KM]B$/.test(words), words)
  const [first] = await rows()
  check('a photo: one row, its own name', (await rows()).length === 1 && first.display_name === 'photo.jpg')
  const halves = { w: 2400, h: 1800, keys: ['original', '1600', '800', '400'], corner: (d) => red(d.corner) && !red(d.away) }
  await holds('a photo', first, halves)
  const bodies = await page.evaluate(() => window.__sent.reduce((n, s) => n + s, 0))
  check('only optimised bytes left the browser, to Storage and nowhere else', log.puts === 4 && bodies === first.stored_bytes && bodies < photo.length, `${log.puts} files, ${bodies} bytes of the photo's ${photo.length}`)
  check('this browser needed no encoder, and fetched none', log.encoder.length === 0)
  await tiles(page).first().locator('img').evaluate((img) => (img.loading = 'eager') && img.decode())
  // Story 8.5 — the tile's id is on its picture, the button that opens S10d
  check('its tile comes first, and its picture opens', (await tiles(page).first().locator(':scope > button').getAttribute('id')) === `asset-${first.id}` && (await tiles(page).first().locator('img').evaluate((i) => i.naturalWidth)) === 400)
  await toast(page).getByText('View').click()
  // Story 8.5 — View goes to the new tile and opens its details; closed, the keyboard's place is its picture
  const viewed = page.locator('dialog[open]')
  await viewed.waitFor({ timeout: 30_000 })
  const viewedAs = await viewed.getAttribute('aria-label')
  await page.keyboard.press('Escape')
  await viewed.waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {})
  // the window's `close` arrives a task after it closes, and gives the keyboard's place back then: polled, never read once (Dev run 3)
  await page.waitForFunction((id) => document.activeElement?.id === id, `asset-${first.id}`, { timeout: 5_000 }).catch(() => {})
  check('View opens the new image’s details, and closed, its picture has the keyboard', viewedAs === W.details('photo.jpg') && (await page.evaluate(() => document.activeElement?.id)) === `asset-${first.id}`, `${viewedAs} · ${await page.evaluate(() => document.activeElement?.id)}`)

  // ── the same one again
  const puts = log.puts
  await choose(page, file('photo.jpg', photo))
  const twin = await line(page, 'photo.jpg is already in your library.')
  check('the same image again', twin.startsWith('photo.jpg is already'), `${twin} (${log.posts} calls made)`)
  check('… nothing sent, and no second row', log.puts === puts && (await rows()).length === 1 && (await tiles(page).count()) === 1)
  await lines(page).getByRole('button', { name: 'Dismiss photo.jpg' }).click()
  check('… and its line goes when it is dismissed, the focus kept on the page', (await lines(page).count()) === 0 && (await page.evaluate(() => document.activeElement?.id)) === 'assets-heading')

  // ── small, see-through, tall
  await choose(page, file('small.png', small, 'image/png'))
  await toasted(page)
  const littler = (await rows())[0]
  const clear = await holds('a small image', littler, { w: 600, h: 300, keys: ['original', '400'], corner: (d) => red(d.corner) && d.middle[3] === 0 })
  check('a small image: see-through still, and never enlarged', Object.keys(clear).length === 2)
  await choose(page, file('edge.png', edge, 'image/png'))
  await toasted(page)
  await holds('an image 800 wide', (await rows())[0], { w: 800, h: 500, keys: ['original', '400'], corner: (d) => red(d.corner) })
  await choose(page, file('tall.jpg', tall))
  await toasted(page)
  // turned a quarter clockwise, the corner drawn top left is top right
  await holds('a photo its camera turned', (await rows())[0], { w: 1600, h: 2400, keys: ['original', '800', '400'], corner: (d) => !red(d.corner) && red(d.away) })

  // ── SVG
  await choose(page, file('logo.svg', Buffer.from(LOGO), 'image/svg+xml'))
  await toasted(page)
  const logo = (await rows())[0]
  const { original: cleaned } = await holds('a logo', logo, { w: 200, h: 100, keys: ['original'], corner: (d) => red(d.corner) && d.middle[2] > 200 && d.middle[0] < 60 })
  const xml = cleaned.toString('utf8')
  check('a logo: its script, its handlers, its javascript: link and its <style> are gone', !/script|onload|onclick|javascript|alert|<style|DOCTYPE|nbsp/i.test(xml) && /<rect/.test(xml), xml.slice(0, 200))
  check('a logo that lost nothing drawn leaves no line', (await lines(page).count()) === 0)
  await choose(page, file('parts.svg', Buffer.from(PARTS), 'image/svg+xml'))
  const lost = 'parts.svg is uploaded. We removed parts that could run as code, so check it looks right.'
  check('a logo that lost a part is uploaded, and says so', (await line(page, lost)) === lost && (await rows())[0].display_name === 'parts.svg')
  await lines(page).getByRole('button', { name: 'Dismiss parts.svg' }).click()

  // ── refused before anything is sent
  const [posts, sentSoFar] = [log.posts, log.puts]
  await choose(
    page,
    file('dance.gif', Buffer.from('R0lGODlhAQABAAAAACw=', 'base64'), 'image/gif'),
    file('notes.pdf', Buffer.from('%PDF-1.7'), 'application/pdf'),
    file('film.mp4', Buffer.from('0000'), 'video/mp4'),
    file('big.jpg', Buffer.concat([photo, Buffer.alloc(14 * 1024 * 1024 - photo.length)])),
    file('empty.png', Buffer.alloc(0), 'image/png'),
    file('cut.png', edge.subarray(0, 900), 'image/png'),
    file('cut.jpg', photo.subarray(0, 400)),
    // a browser hands a broken file's readable half back, with the error inside it
    file('cut.svg', Buffer.from(`<svg ${SVG}><rect width="9" height="9"/><g>`), 'image/svg+xml'),
    file('not.svg', Buffer.from('<html/>'), 'image/svg+xml'),
  )
  await line(page, "couldn't read not.svg")
  for (const [name, sentence] of [
    ['dance.gif', "dance.gif isn't a JPG, PNG, SVG or WebP."],
    ['notes.pdf', "notes.pdf isn't a JPG, PNG, SVG or WebP."],
    ['film.mp4', "film.mp4 isn't a JPG, PNG, SVG or WebP."],
    ['big.jpg', 'big.jpg is 14 MB. Images can be up to 10 MB each.'],
    ...['empty.png', 'cut.png', 'cut.jpg', 'cut.svg', 'not.svg'].map((n) => [n, `We couldn't read ${n}. The file may be damaged.`]),
  ]) check(`refused: ${name}`, (await line(page, sentence)) === sentence, await line(page, sentence))
  check('… with no request made for any of them', log.posts === posts && log.puts === sentSoFar, `${log.posts - posts} calls`)
  check('… and all of it is announced, though a file behind them was started in the same breath', await page.evaluate(() => ['dance.gif', 'notes.pdf', 'big.jpg', 'cut.svg'].every((n) => [...document.querySelectorAll('[role="log"] p')].some((p) => p.textContent.includes(n)))))
  await axe(page, 'S10a with lines')
  while ((await lines(page).count()) > 0) await lines(page).first().getByRole('button').click()
  // exactly the cap: the same photo, filled out with bytes no decoder reads
  const ten = await picture(lab, { w: 1000, h: 700, type: 'image/jpeg', quality: 0.8, seed: 31 })
  await choose(page, file('ten.jpg', Buffer.concat([ten, Buffer.alloc(10 * 1024 * 1024 - ten.length)])))
  check('exactly 10 MB passes', /^Optimized: 10 MB → /.test(await toasted(page)))

  // ── the connection, cut: the second of three
  let cut = true
  let n = 0
  await page.route('**/object/upload/sign/**', (route) => (route.request().method() === 'PUT' && cut && (n += 1) === 4 ? route.abort('connectionreset') : route.continue()))
  const had = (await rows()).length
  await choose(page, ...others.map((b, i) => file(`three-${i + 1}.jpg`, b)))
  const three = await toasted(page)
  // 1200 wide is three files, so the fourth PUT is the second image's first
  check('several: one that fails keeps its line, and the rest go on to one toast', /^Optimized 2 images: /.test(three) && (await rows()).length === had + 2 && (await lines(page).count()) === 1, three)
  check('the connection lost: its line says so, with Try again', (await line(page, "three-2.jpg didn't upload.")).startsWith("three-2.jpg didn't upload.") && (await lines(page).getByRole('button', { name: 'Try again' }).count()) === 1)
  cut = false
  await slow(150 * 1024)
  const again = lines(page).getByRole('button', { name: /^Try/ })
  await again.click()
  check('Try again says it is working, and refuses a second press', (await again.innerText()).includes('Trying again…') && (await again.getAttribute('aria-disabled')) === 'true' && (await again.getAttribute('aria-busy')) === 'true')
  await toasted(page)
  await slow(-1)
  check('… and the file lands', (await rows()).length === had + 3 && (await rows())[0].display_name === 'three-2.jpg' && (await lines(page).count()) === 0)
  check('… and the focus its button held is on the new tile', (await page.evaluate(() => document.activeElement?.id)) === `asset-${(await rows())[0].id}`)

  // ── S10a, photographed: a tile hovered under the toast
  await page.evaluate(() => Promise.all([...document.querySelectorAll('ul[aria-label="Images"] img')].map((i) => ((i.loading = 'eager'), i.decode().catch(() => {})))))
  await tiles(page).nth(1).hover()
  await page.waitForTimeout(300)
  await page.screenshot({ path: join(OUT, 'S10a-hovered-1440.png') })
  const s10a = await page.evaluate(() => {
    const box = (el) => el?.getBoundingClientRect() ?? null
    const grid = [...document.querySelectorAll('ul[aria-label="Images"] li')]
    const tile = box(grid[0])
    const bar = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Upload' && b.offsetParent !== null)
    const foot = getComputedStyle(grid[1].querySelector('div'))
    const pill = box(document.querySelector('[role="status"] button')?.closest('[role="status"]'))
    return { across: grid.filter((li) => box(li).top === tile.top).length, ratio: tile.width / tile.height, radius: getComputedStyle(grid[0]).borderRadius, upload: { h: box(bar).height, right: innerWidth - box(bar).right }, bar: box(bar.closest('div.h-16')).height, foot: foot.opacity, pill: { x: pill.x + pill.width / 2, bottom: innerHeight - pill.bottom } }
  })
  check('S10a: five across, 4:3, at radius 10; Upload 36 high in the 64px bar, 24 from its edge; the hovered tile’s foot; the toast centred 22 up', s10a.across === 5 && Math.abs(s10a.ratio - 4 / 3) < 0.01 && s10a.radius === '10px' && s10a.upload.h === 36 && s10a.upload.right === 24 && s10a.bar === 64 && s10a.foot === '1' && Math.abs(s10a.pill.x - (220 + 1220 / 2)) < 2 && Math.abs(s10a.pill.bottom - 22) < 1, s10a)
  await page.mouse.move(0, 0)
  const bar = await page.evaluate(() => {
    const box = (el) => el.getBoundingClientRect()
    const search = document.querySelector('#q').closest('form')
    const [all, photos] = document.querySelectorAll('main [role="group"] button')
    const sort = document.querySelector('#assets-sort')
    const look = (el) => [el.textContent, getComputedStyle(el).backgroundColor]
    return { search: [box(search).width, box(search).height, document.querySelector('#q').placeholder, search.querySelector('kbd').textContent], all: look(all), photos: look(photos), sort: [sort.textContent, box(sort).height, innerWidth - box(sort).right] }
  })
  const [INK, SURFACE] = ['rgb(28, 27, 26)', 'rgb(255, 255, 255)']
  check('S10a: the 320×36 search with ⌘K; "All · n" filled ink and the rest outlined; the 32px sort, 24 from the right', same(bar.search, [320, 36, 'Search assets…', '⌘K']) && same(bar.all, [W.type('all', (await rows()).length), INK]) && same(bar.photos, ['Photos', SURFACE]) && same(bar.sort, ['Newest', 32, 24]), bar)
  await page.screenshot({ path: join(OUT, 'S10a-1440.png') })
  check('the line about originals is on this one too', (await page.locator('main').innerText()).includes(zone[3]))

  // ── S10b: dragged over
  const drag = (kind, types, image = null) =>
    page.evaluate(
      ({ kind, types, image }) => {
        const data = new DataTransfer()
        if (types === 'files') data.items.add(new File([new Uint8Array(4)], 'x.gif', { type: 'image/gif' }))
        if (image) data.items.add(new File([Uint8Array.from(atob(image), (c) => c.charCodeAt(0))], 'dropped.png', { type: 'image/png' }))
        else data.setData('text/plain', 'words')
        const event = new DragEvent(kind, { dataTransfer: data, bubbles: true, cancelable: true })
        document.querySelector('main').dispatchEvent(event)
        return event.defaultPrevented
      },
      { kind, types, image },
    )
  await drag('dragenter', 'text')
  await drag('dragover', 'text')
  check('text dragged over: no drop zone', (await page.locator('[data-drop]').count()) === 0)
  await drag('dragenter', 'files')
  check('files dragged over are taken from the browser, which would open them', await drag('dragover', 'files'))
  const over = await page.locator('[data-drop]').boundingBox()
  check('S10b: over everything but the side menu', same([over.x, over.y, over.x + over.width, over.y + over.height], [220, 0, 1440, 900]), over)
  await page.screenshot({ path: join(OUT, 'S10b-1440.png') })
  const undropped = (await rows()).length
  await drag('drop', 'files', (await picture(lab, { w: 420, h: 300, type: 'image/png', seed: 51 })).toString('base64'))
  check('let go, they are taken — the one refused, the other uploaded — and the zone goes', (await line(page, "x.gif isn't")).startsWith("x.gif isn't a JPG") && (await page.locator('[data-drop]').count()) === 0)
  await toasted(page)
  check('… and the dropped image is in the library', (await rows()).length === undropped + 1 && (await rows())[0].display_name === 'dropped.png')
  await lines(page).getByRole('button').click()

  // ── the whole connection, gone: the page stays, and what failed is still there to try again
  const still = () => page.evaluate(() => Array.isArray(window.__said)).catch(() => false)
  const asks = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  const pair = await Promise.all([61, 62].map((seed) => picture(lab, { w: 700, h: 500, type: 'image/jpeg', quality: 0.9, seed })))
  const online = (await rows()).length
  // gone before the first hears that it is in, so nothing of the second's can start
  await page.route('**/assets/upload', async (route) => {
    if (route.request().postDataJSON().intent !== 'done') return route.continue()
    const response = await route.fetch()
    await slow(-1, true)
    return route.fulfill({ response })
  })
  await choose(page, ...pair.map((b, i) => file(`pair-${i + 1}.jpg`, b)))
  await toasted(page)
  await page.waitForTimeout(2500)
  check('the connection gone part-way: the page stays, with the one that failed', (await still()) && (await line(page, "pair-2.jpg didn't upload.")).startsWith("pair-2.jpg didn't upload.") && (await rows()).length === online + 1, page.url())
  await page.unroute('**/assets/upload')
  await slow(-1)
  await lines(page).getByRole('button', { name: 'Try again' }).click()
  await toasted(page)
  check('… and it lands when the connection is back', (await rows()).length === online + 2 && (await lines(page).count()) === 0)

  // ── Story 8.2: found — the search, the filter and the sort, over what it uploaded, and nothing is asked for
  const library = await rows()
  const names = () => tiles(page).evaluateAll((all) => all.map((li) => li.querySelector('span').textContent))
  const where = (f) => library.filter(f).map((r) => r.display_name)
  const requests = []
  // a tile drawn again may ask for its picture again, and the browser answers that itself; and Next reads the side menu's own links
  // ahead, again at any change of address for one it has no copy of — on a local build all of them, which are 404 there (PREFIX)
  const hear = (r) => r.resourceType() !== 'image' && r.headers()['next-router-prefetch'] === undefined && requests.push(`${r.method()} ${r.url()}`)
  const settle = () => page.waitForTimeout(400)
  const find = async (words) => {
    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('#q').fill(words)
    await page.keyboard.press('Enter')
    await settle()
  }
  const show = async (type) => (await page.locator('main [role="group"] button', { hasText: type }).click(), settle())
  const sortBy = async (name) => {
    await page.locator('#assets-sort').click()
    await page.locator('#assets-sort-menu button', { hasText: name }).click()
    await settle()
  }
  await page.waitForLoadState('networkidle').catch(() => {})
  page.on('request', hear)
  await find('THREE')
  check('the search: in any case, in the address, how many announced, the keyboard’s place kept', same(await names(), where((r) => /three/i.test(r.display_name))) && page.url().endsWith('?q=THREE') && (await page.locator('#assets-count').innerText()) === W.found(3) && (await page.evaluate(() => document.activeElement?.id)) === 'q', (await names()).join(' · '))
  await show('Photos')
  await sortBy('Size')
  check('… with the filter and the sort', same(await names(), library.filter((r) => /three/i.test(r.display_name)).sort((a, b) => b.bytes - a.bytes).map((r) => r.display_name)))
  await show('Logos')
  check('none: the sentence, and a way back', (await page.locator('main').innerText()).includes(noneFound('THREE', 'logos')) && (await tiles(page).count()) === 0)
  check('nothing was asked of the server', requests.length === 0, requests.join(' '))
  // another width draws other links, which Next reads ahead
  await axe(page, 'S10a nothing found')
  await page.waitForLoadState('networkidle').catch(() => {})
  requests.length = 0
  await page.getByRole('button', { name: 'Clear search' }).click()
  await settle()
  check('Logos: each SVG, and nothing else of these; All still counts the whole library', same((await names()).sort(), ['logo.svg', 'parts.svg']) && same(where(isLogo).sort(), ['logo.svg', 'parts.svg']) && (await page.locator('main [role="group"] button').first().innerText()) === W.type('all', library.length), (await names()).join(' · '))
  await show('All')
  await sortBy('Name')
  check('Name: A to Z', same(await names(), where(() => true).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))), (await names()).join(' · '))
  await sortBy('Newest')
  await page.goBack()
  await settle()
  check('gone Back to, it is searched again, the field filled', (await page.locator('#q').inputValue()) === 'THREE' && (await names()).length === 3)
  check('… and still nothing was asked of it', requests.length === 0, requests.join(' '))
  // …and with the connection taken away, a failed file on the page
  await slow(-1, true)
  await choose(page, file('offline.jpg', await picture(lab, { w: 640, h: 480, type: 'image/jpeg', quality: 0.9, seed: 81 })))
  await line(page, "offline.jpg didn't upload.")
  check('the control: what is asked of the server is heard', requests.some((r) => r.startsWith('POST') && r.endsWith('/assets/upload')), requests.join(' '))
  requests.length = 0
  await find('pair')
  await show('Photos')
  await sortBy('Name')
  await page.waitForTimeout(1500)
  check('with no connection the search, the filter and the sort work, and the page and its failed line stay', (await still()) && same(await names(), where((r) => r.display_name.startsWith('pair')).sort()) && (await lines(page).count()) === 1 && requests.length === 0, `${(await names()).join(' · ')} ${requests.join(' ')}`)
  await sortBy('Newest')
  page.off('request', hear)
  await slow(-1)
  // …whose image, tried again under that search, has no tile until View takes the search off
  await lines(page).getByRole('button', { name: 'Try again' }).click()
  await toasted(page)
  check('an upload the search hides has no tile, and the keyboard’s place is the heading', !(await names()).includes('offline.jpg') && (await page.evaluate(() => document.activeElement?.id)) === 'assets-heading')
  await toast(page).getByText('View').click()
  await settle()
  // Story 8.5 — and opens its details: closed, the keyboard's place is its picture
  await page.locator('dialog[open]').waitFor({ timeout: 30_000 })
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {})
  await page.waitForFunction((id) => document.activeElement?.id === id, `asset-${(await rows())[0].id}`, { timeout: 5_000 }).catch(() => {})
  check('View takes the search off, and goes to it', (await page.evaluate(() => document.activeElement?.id)) === `asset-${(await rows())[0].id}` && !page.url().includes('q=') && (await names()).length === (await rows()).length)

  // ── another page of the app, part-way (under the internal prefix a link leaves it, so this is a deployed app's alone)
  if (PREFIX === '') {
    await slow(30 * 1024)
    await choose(page, file('away.jpg', await picture(lab, { w: 2000, h: 1500, type: 'image/jpeg', quality: 0.9, seed: 71, grain: 3 })))
    await page.waitForFunction(() => /\d+ [KM]B of /.test(document.querySelector('ul[aria-label="Uploads"]')?.textContent ?? ''), null, { timeout: 60_000 })
    await page.locator('nav[aria-label="Sections"] a:visible', { hasText: 'Sites' }).click()
    await page.waitForURL('**/sites')
    check('leaving for another page of the app, part-way: it goes on, and closing the tab would still ask', (await still()) && (await asks()))
    await page.locator('nav[aria-label="Sections"] a:visible', { hasText: 'Assets' }).click()
    await page.locator('#asset-files').waitFor({ state: 'attached' })
    await slow(-1)
    await toasted(page)
    check('… and it is there on the way back, uploaded', (await still()) && (await rows())[0].display_name === 'away.jpg' && (await tiles(page).first().locator(':scope > button').getAttribute('id')) === `asset-${(await rows())[0].id}`)
  }
  check('with nothing going up, closing the tab asks nothing', !(await asks()))

  // ── the forged last call, and the true one
  const promise = { intent: 'done', id: first.id, hash: first.hash, mime: first.mime, w: first.w, h: first.h, name: 'photo.jpg' }
  const all = (await objectsOf(A.id)).length
  const count = (await rows()).length
  const forged = await call(B, promise)
  check('another account’s id, forged: refused, no row, theirs untouched', forged.status === 409 && (await rows(B)).length === 0 && (await rows()).length === count && (await objectsOf(A.id)).length === all, `HTTP ${forged.status}`)
  const truly = await call(A, promise)
  check('the control, and the last call sent twice: the same answer, and still one row', truly.status === 200 && truly.body.asset.id === first.id && (await rows()).length === count && (await objectsOf(A.id)).length === all, `HTTP ${truly.status}`)
  check('signed out, the route answers 401 and goes nowhere', (await call(null, promise)).status === 401)
  const swapped = await call(B, { ...promise, owner: A.id })
  check('another account signed in meanwhile, under an open page: 401, and nothing of either changed', swapped.status === 401 && (await rows(B)).length === 0 && (await rows()).length === count, `HTTP ${swapped.status}`)
  // a link is for its own object, in its owner's folder, once
  const asked = await call(B, { intent: 'sign', hash: sha('never sent'), mime: 'image/webp', w: 900, bytes: 4 })
  const link = asked.body.uploads.find((u) => u.key === '400').url
  const write = (url) => fetch(url, { method: 'PUT', headers: { 'content-type': 'image/webp' }, body: Buffer.from('RIFF') }).then((r) => r.status)
  check('a signed link takes its file', (await write(link)) === 200)
  const twice = await write(link)
  check('… and will not write over it', twice !== 200, `HTTP ${twice}`)
  const elsewhere = await write(link.replace(B.id, A.id))
  check('… nor into another account’s folder', elsewhere !== 200 && (await objectsOf(A.id)).length === all, `HTTP ${elsewhere}`)
  const short = await call(B, { intent: 'done', id: asked.body.id, hash: sha('never sent'), mime: 'image/webp', w: 900, h: 600, name: 'short.jpg' })
  check('not what was promised: no row, and the folder emptied', short.status === 409 && (await rows(B)).length === 0 && (await objectsOf(B.id)).length === 0, `HTTP ${short.status}`)

  // ── two tabs at once: both signed for, both sent, and Postgres itself refuses the second
  const both = { hash: sha('two tabs'), mime: 'image/webp', w: 100 }
  const tabs = [await call(B, { intent: 'sign', ...both, bytes: 4 }), await call(B, { intent: 'sign', ...both, bytes: 4 })]
  for (const t of tabs) await write(t.body.uploads[0].url)
  const ends = []
  for (const t of tabs) ends.push(await call(B, { intent: 'done', ...both, id: t.body.id, h: 100, name: 'twice.jpg' }))
  check('two tabs at once: the second is told it is there already, with one row, and only the first’s file', same(ends.map((e) => [e.status, Object.keys(e.body)[0]]), [[200, 'asset'], [200, 'already']]) && ends[1].body.already.id === tabs[0].body.id && (await rows(B)).length === 1 && same((await objectsOf(B.id)).map((o) => o.path), [`${B.id}/${tabs[0].body.id}/original.webp`]), ends.map((e) => `HTTP ${e.status} ${Object.keys(e.body ?? {})}`).join(' · '))
  await admin.from('assets').delete().eq('user_id', B.id)

  // ── Safari's path: the canvas answers a PNG, whatever it is asked for
  const png = 'const was = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (made) { was.call(this, made, "image/png") }'
  const safari = await context(A, { init: png })
  await open(safari.page)
  const known = (await rows()).length
  await choose(safari.page, file('photo.jpg', photo), file('second.jpg', others[0]))
  await toasted(safari.page)
  const [second, made1] = await rows()
  check('no WebP in this browser: the encoder makes them', (await rows()).length === known + 2 && made1.display_name === 'photo.jpg' && second.display_name === 'second.jpg')
  await holds('no WebP in this browser', made1, halves)
  check('… at the quality the browser’s own are made at', made1.bytes > first.bytes / 2 && made1.bytes < first.bytes * 2, `${made1.bytes} beside ${first.bytes}`)
  check('… loaded once, under the app’s own policy, which refused nothing', safari.log.encoder.length === 1 && safari.log.policy.length === 0, [...safari.log.encoder, ...safari.log.policy].join(' '))
  check('the control: the page itself may compile none', (await safari.page.evaluate(() => WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])).then(() => 'compiled', () => 'refused'))) === 'refused')
  await safari.c.close()

  // ── and an encoder that will not come
  const broken = await context(A, { init: png })
  await broken.page.route('**/*.wasm', (route) => route.abort())
  await open(broken.page)
  await choose(broken.page, file('third.jpg', others[1]))
  const sorry = "We couldn't optimize third.jpg in this browser, so it wasn't uploaded."
  check('an encoder that fails: the sentence, and nothing sent', (await line(broken.page, sorry)) === sorry && broken.log.puts === 0 && broken.log.posts === 0 && (await rows()).length === known + 2)
  await broken.c.close()

  // ── too many: an hour's worth of rows, planted on the throwaway account and taken away again
  const plant = Array.from({ length: UPLOADS_PER_HOUR }, (_, i) => ({ user_id: B.id, path: `${B.id}/planted`, display_name: `planted-${i}`, bytes: 1, stored_bytes: 1, mime: 'image/webp', w: 1, h: 1, hash: sha(`planted-${i}`), renditions: { original: `${B.id}/planted` } }))
  const planted = await admin.from('assets').insert(plant.slice(1))
  check('one short of the hour’s limit: one more is signed for', planted.error === null && (await call(B, { intent: 'sign', hash: sha('x'), mime: 'image/webp', w: 100, bytes: 1 })).status === 200)
  const last = await admin.from('assets').insert(plant[0])
  if (last.error) throw new Error(`the last planted row was refused: ${last.error.code}`)
  const busy = await context(B)
  await open(busy.page)
  await choose(busy.page, file('many.jpg', others[2]), file('more.jpg', others[1]))
  check(`${UPLOADS_PER_HOUR} in the hour: "try again in an hour", for every file waiting`, (await line(busy.page, "That's a lot")) === "many.jpg That's a lot of images at once. Try again in an hour." && (await lines(busy.page).allInnerTexts()).every((t) => t.includes('Try again in an hour.')) && busy.log.posts === 1 && busy.log.puts === 0)
  await busy.c.close()
  await admin.from('assets').delete().eq('user_id', B.id)

  // ── Story 8.2: a big library — 1,200 rows with no files, on the second account, and taken away again
  const BIG = 1200
  const catalogue = Array.from({ length: BIG }, (_, i) => ({ user_id: B.id, path: `${B.id}/planted`, display_name: i === BIG - 1 ? 'the-last-of-them.jpg' : `item-${i}.jpg`, bytes: i + 1, stored_bytes: 1, mime: 'image/webp', w: 1, h: 1, hash: sha(`catalogue-${i}`), renditions: { original: `${B.id}/planted` }, created_at: new Date(stamp - i * 1000).toISOString() }))
  for (let i = 0; i < BIG; i += 400) {
    const { error } = await admin.from('assets').insert(catalogue.slice(i, i + 400))
    if (error) throw new Error(`the big library could not be planted: ${error.code}`)
  }
  const plain = await admin.from('assets').select('id').eq('user_id', B.id)
  check('the control: one plain read answers fewer than there are', plain.error === null && plain.data.length < BIG, `${plain.data?.length}`)
  const big = await context(B)
  await open(big.page)
  check(`${BIG} images: all counted, and all drawn`, (await big.page.locator('main [role="group"] button').first().innerText()) === W.type('all', BIG) && (await tiles(big.page).count()) === BIG, await big.page.locator('main [role="group"] button').first().innerText())
  await big.page.locator('#q').fill('LAST-OF')
  await big.page.keyboard.press('Enter')
  await big.page.waitForTimeout(800)
  check('… and the last of them is found by its name', same(await tiles(big.page).evaluateAll((all) => all.map((li) => li.querySelector('span').textContent)), ['the-last-of-them.jpg']))
  await big.c.close()
  const listed = async (who, query = '') => {
    const r = await fetch(at(`/assets/list${query}`), { headers: who ? { cookie: who.header } : {}, redirect: 'manual' })
    return { status: r.status, cache: r.headers.get('cache-control'), images: r.status === 200 ? (await r.json()).images : null }
  }
  const ofA = await listed(A)
  const ofB = await listed(B)
  check('GET /assets/list: its own account’s images alone, newest first, and all of them', same(ofA.images.map((i) => i.id), (await rows()).map((r) => r.id)) && ofB.images.length === BIG && ofB.images.at(-1).display_name === 'the-last-of-them.jpg' && ofA.cache === 'no-store', `${ofA.images.length} and ${ofB.images.length}`)
  check('… by their ids: another account’s is not there to be asked for', same((await listed(A, `?ids=${ofA.images[0].id},${ofB.images[0].id}`)).images.map((i) => i.id), [ofA.images[0].id]))
  check('… and 401, with no redirect, signed out or signed in as somebody else', (await listed(null)).status === 401 && (await listed(B, `?owner=${A.id}`)).status === 401)
  await admin.from('assets').delete().eq('user_id', B.id)

  // ── Story 8.2: the Image Picker, on the Controls review page (no section of a real project takes an image before Story 9.1a)
  const panel = await context(A)
  await panel.page.goto(at('/controls'), { waitUntil: 'load' })
  const sample = () => panel.page.evaluate(() => {
    const img = document.querySelector('iframe[title="The controls sample section"]').contentDocument.querySelector('.cx__picture')
    return { src: img?.getAttribute('src') ?? null, open: Boolean(img?.complete && img.naturalWidth > 0) }
  })
  const drawn = async (id) => {
    for (let i = 0; i < 60 && !((await sample()).src?.includes(id) && (await sample()).open); i += 1) await panel.page.waitForTimeout(250)
    return sample()
  }
  await drawn('feature-')
  await panel.page.locator('aside#section-controls button[id$="-group-content"]').click()
  const trigger = panel.page.locator('button[id$="-prop-picture"]')
  const picker = panel.page.locator(`[role="dialog"][aria-label="${W.images}"]`)
  const cells = picker.locator('[data-cell]')
  const says = async () => (await trigger.locator('..').innerText()).replace(/\s+/g, ' ')
  check('the picker’s row names a sample for what it is', (await says()).startsWith(W.sample) && (await trigger.innerText()) === W.replace, await says())
  let lists = 0
  panel.page.on('request', (r) => new URL(r.url()).pathname.endsWith('/assets/list') && (lists += 1))
  await panel.page.waitForTimeout(800)
  check('closed, it reads no library', lists === 0)
  await trigger.click()
  await cells.first().waitFor({ timeout: 30_000 })
  const offered = await cells.evaluateAll((all) => all.map((b) => b.title))
  check('/controls: the picker lists the customer’s own images alone, newest first, its search focused', same(offered, (await rows()).map((r) => r.display_name)) && lists === 1 && (await panel.page.evaluate(() => document.activeElement?.id.endsWith('-q'))), offered.join(' · '))
  // the images scrolled out of it are not asked for yet (`loading="lazy"`)
  const unopened = async () => cells.locator('img').evaluateAll((all) => all.slice(0, 8).filter((i) => !i.complete || i.naturalWidth === 0).length)
  for (let i = 0; i < 60 && (await unopened()) > 0; i += 1) await panel.page.waitForTimeout(250)
  check('… and each opens its picture', (await unopened()) === 0, `${await unopened()} did not`)
  // at the width it is at: another would move the page under the popover, which closes with it
  await axe(panel.page, 'the picker', { widths: [1440], within: `[role="dialog"][aria-label="${W.images}"]` })
  const target = (await rows()).find((r) => r.display_name === 'edge.png')
  await cells.and(panel.page.locator('[title="edge.png"]')).click()
  const chosen = await drawn(target.id)
  // the Controls review page names an image by its id alone (`controls/review.tsx`' `assetsFor`): it holds no row, so no hash (Story 8.5's
  // hash is the canvas's, `canvasAssets`, and S10a's, `pictureAt`)
  check('one chosen is the section’s picture, and it opens', chosen.src === `../canvas?image=${target.id}` && chosen.open && /^edge\.png \d+ KB · WebP Replace$/.test(await says()), `${JSON.stringify(chosen)} ${await says()}`)
  await trigger.click()
  await cells.first().waitFor()
  await picker.locator('input[type="file"]').setInputFiles([file('from-the-picker.jpg', await picture(lab, { w: 900, h: 700, type: 'image/jpeg', quality: 0.9, seed: 91 }))])
  await picker.waitFor({ state: 'hidden', timeout: 90_000 })
  const [uploaded] = await rows()
  const sent = await drawn(uploaded.id)
  check('one uploaded there is in the library, and is the section’s picture', uploaded.display_name === 'from-the-picker.jpg' && sent.src?.endsWith(uploaded.id) && sent.open && (await says()).startsWith('from-the-picker.jpg'), `${JSON.stringify(sent)} ${await says()}`)
  await trigger.locator('..').screenshot({ path: join(OUT, 'the-row.png') })
  await trigger.click()
  await picker.getByRole('button', { name: W.remove }).click()
  await panel.page.waitForTimeout(400)
  check('Remove image empties the slot', (await sample()).src === null && (await says()) === `${W.noImage} — ${W.chooseOne}`, await says())
  check('nothing threw there, and the policy refused nothing', panel.log.errors.length === 0 && panel.log.policy.length === 0, [...panel.log.errors, ...panel.log.policy].join(' · '))
  await panel.c.close()

  // ── Story 8.2: the editor of a project whose doc names an image: its read of the image's new columns
  const project = await seed({ email: `assets-harness-${stamp}-a@inflozo.com`, name: 'Assets walk' })
  const { data: home } = await admin.from('project_templates').select('doc').eq('project_id', project.id).eq('template_key', 'home').single()
  home.doc.instances[0].content.picture = first.id
  const named = await admin.from('project_templates').update({ doc: home.doc }).eq('project_id', project.id).eq('template_key', 'home')
  if (named.error) throw new Error(`the doc could not be planted: ${named.error.code}`)
  const editor = await context(A)
  const editorLists = []
  editor.page.on('request', (r) => new URL(r.url()).pathname.endsWith('/assets/list') && editorLists.push(r.url()))
  const opened = await editor.page.goto(at(`/projects/${project.id}`), { waitUntil: 'load' })
  const html = await opened.text()
  const painted = await editor.page.frameLocator('iframe[title$="canvas"]').locator('#canvas > *').first().waitFor({ timeout: 60_000 }).then(() => true, () => false)
  await editor.page.waitForTimeout(1500)
  check('the editor of a project whose doc names an image opens, its name read with it, and asks for none', opened.status() === 200 && painted && html.includes(first.id) && html.includes(first.display_name) && editorLists.length === 0 && editor.log.errors.length === 0, `HTTP ${opened.status()} ${editorLists.join(' ')} ${editor.log.errors.join(' ')}`)
  await editor.c.close()

  // ── Story 8.3: the image space
  const KB = 1024
  const MB = 1024 * KB
  const FREE = storageBytes('free')
  /** a client on the account's own live token: what a customer could ask Supabase for without the app */
  const asUser = (who) => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { ...options, global: { headers: { Authorization: `Bearer ${who.token}` } } })
  /** the database's own total, as the meter's read asks it: `assets_used()`, on the account's own token */
  const total = async (who = A) => {
    const { data, error } = await asUser(who).rpc('assets_used')
    if (error) throw new Error(`assets_used could not be read: ${error.code}`)
    return data
  }
  const meterSays = (p) => p.locator('[role="meter"]:visible').getAttribute('aria-valuetext', { timeout: 30_000 })
  const entitled = async (state) => {
    const { error } = await admin.from('entitlements').update({ state }).eq('user_id', A.id)
    if (error) throw new Error(`the entitlements row could not be set: ${error.code}`)
  }
  /** one row of this size, with no files, as Story 8.1's plants are */
  const plantRoom = async (who, stored_bytes) => {
    const { data, error } = await admin.from('assets').insert({ user_id: who.id, path: `${who.id}/planted`, display_name: 'planted.jpg', bytes: 1, stored_bytes, mime: 'image/webp', w: 1, h: 1, hash: sha(`room-${stamp}-${stored_bytes}`), renditions: { original: `${who.id}/planted` } }).select('id').single()
    if (error) throw new Error(`the space could not be planted: ${error.code}`)
    return data.id
  }
  const emptyB = async () => {
    await admin.from('assets').delete().eq('user_id', B.id)
    const left = await objectsOf(B.id)
    if (left.length > 0) await bucket.remove(left.map((o) => o.path))
  }

  // the meter, against the database's own total: before an upload and after it, on every page with the side menu, and on Pro
  const space = await context(A)
  await open(space.page)
  const usedBefore = await total()
  check('the meter: under Assets, the database’s own total, on Free', (await meterSays(space.page)) === spaceLabel({ plan: 'free', used: usedBefore }) && usedBefore === (await rows()).reduce((n, r) => n + r.stored_bytes, 0), `${await meterSays(space.page)}; assets_used ${usedBefore}`)
  check('… in the side menu’s landmark, by its name', (await space.page.locator('nav[aria-label="Sections"] [role="meter"]:visible').getAttribute('aria-label')) === W.meter)
  await choose(space.page, file('meter.jpg', await picture(lab, { w: 900, h: 600, type: 'image/jpeg', quality: 0.9, seed: 101 })))
  await toasted(space.page)
  const usedAfter = await total()
  check('… and after an upload, the answer’s own number, at once, the page never read again', usedAfter > usedBefore && (await meterSays(space.page)) === spaceLabel({ plan: 'free', used: usedAfter }) && (await space.page.evaluate(() => Array.isArray(window.__said))), `${await meterSays(space.page)}; assets_used ${usedAfter}`)
  for (const path of ['/sites', '/']) {
    await space.page.goto(at(path), { waitUntil: 'load' })
    check(`the meter on ${path} too`, (await meterSays(space.page)) === spaceLabel({ plan: 'free', used: usedAfter }), await meterSays(space.page))
  }
  await entitled('pro_active')
  await open(space.page)
  check('Pro, by the entitlements row: the same total, of 5 GB', (await meterSays(space.page)) === spaceLabel({ plan: 'pro', used: usedAfter }), await meterSays(space.page))
  await entitled('free')
  await space.c.close()

  // a file that does not fit, on the second account with one row planted large: 20 KB left
  await emptyB()
  const roomRow = await plantRoom(B, FREE - 20 * KB)
  const tight = await context(B)
  await open(tight.page)
  check('nearly full: the bar is gold', (await tight.page.locator('[role="meter"]:visible [style]').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(184, 122, 0)')
  await choose(tight.page, file('wide.jpg', others[2]))
  const noFit = await line(tight.page, 'wide.jpg needs')
  check('a file that does not fit: its line says what it needs and what is left, and no file is sent, nor any row', /^wide\.jpg needs [\d.]+ [KM]B, and you have 20 KB left\.$/.test(noFit) && tight.log.puts === 0 && tight.log.posts === 1 && (await rows(B)).length === 1, `${noFit} (${tight.log.puts} files, ${tight.log.posts} calls)`)
  const goPro = tight.page.locator('main a', { hasText: 'Go Pro' })
  check('… and the card under the lines: Free’s sentence, and Go Pro to Billing', (await tight.page.locator('main').getByText(storageSentence('free')).count()) === 1 && (await goPro.getAttribute('href')) === '/billing' && (await tight.page.locator('main').getByText(W.kept).count()) === 1)
  await tight.page.screenshot({ path: join(OUT, 'no-room-card-1440.png') })
  await axe(tight.page, 'a file that does not fit')
  await choose(tight.page, file('tiny.png', small, 'image/png'))
  await toasted(tight.page)
  const tinyUsed = await total(B)
  check('… a smaller one after it lands, and the meter moves with it', (await rows(B)).some((r) => r.display_name === 'tiny.png') && (await meterSays(tight.page)) === spaceLabel({ plan: 'free', used: tinyUsed }), await meterSays(tight.page))

  // over: the planted row made 312 MB
  const grown = await admin.from('assets').update({ stored_bytes: 312 * MB }).eq('id', roomRow)
  if (grown.error) throw new Error(`the planted row could not be grown: ${grown.error.code}`)
  await open(tight.page)
  check('over: the meter says by how much', (await meterSays(tight.page)) === spaceLabel({ plan: 'free', used: await total(B) }), await meterSays(tight.page))
  const greyed = tight.page.locator('button:visible', { hasText: W.upload })
  check('over: Upload greyed, its reason the card’s, and every image still there', (await greyed.getAttribute('aria-disabled')) === 'true' && (await tight.page.locator(`#${await greyed.getAttribute('aria-describedby')}`).innerText()) === W.uploadsOff && (await tiles(tight.page).count()) === (await rows(B)).length)
  const [overPosts, overPuts] = [tight.log.posts, tight.log.puts]
  const zoneDrawn = await tight.page.evaluate(async (b64) => {
    const data = new DataTransfer()
    data.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'late.png', { type: 'image/png' }))
    const main = document.querySelector('main')
    for (const kind of ['dragenter', 'dragover']) main.dispatchEvent(new DragEvent(kind, { dataTransfer: data, bubbles: true, cancelable: true }))
    await new Promise((r) => setTimeout(r, 300))
    const zone = document.querySelector('[data-drop]') !== null
    main.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }))
    return zone
  }, small.toString('base64'))
  check('over: no drop zone while a file is dragged over; one let go says why, and nothing is optimized or sent', !zoneDrawn && (await line(tight.page, "late.png wasn't")) === W.full('late.png') && tight.log.posts === overPosts && tight.log.puts === overPuts)
  await tight.page.screenshot({ path: join(OUT, 'full-1440.png') })
  await axe(tight.page, 'a full library')
  await tight.page.setViewportSize({ width: 390, height: 844 })
  check('390: the meter at the top of the page', (await tight.page.locator('main [role="meter"]:visible').count()) === 1)
  await tight.page.getByRole('button', { name: 'Menu' }).click()
  check('390: and in ☰, as S3 draws it', (await tight.page.locator('dialog[open] [role="meter"]').getAttribute('aria-valuetext')) === spaceLabel({ plan: 'free', used: await total(B) }))
  await tight.page.screenshot({ path: join(OUT, 'drawer-390.png') })
  await tight.page.keyboard.press('Escape')
  await tight.c.close()

  // the picker of a full library, on the Controls review page
  const full = await context(B)
  await full.page.goto(at('/controls'), { waitUntil: 'load' })
  const fullPicker = full.page.locator(`[role="dialog"][aria-label="${W.images}"]`)
  for (let i = 0; i < 20 && !(await fullPicker.getByText(storageSentence('free')).isVisible()); i += 1) {
    // pressed again until the page has woken to it
    const group = full.page.locator('aside#section-controls button[id$="-group-content"]')
    const trigger = full.page.locator('button[id$="-prop-picture"]')
    if (!(await trigger.isVisible())) await group.click()
    else if (!(await fullPicker.isVisible())) await trigger.click()
    await full.page.waitForTimeout(500)
  }
  // the card is drawn as the picker opens, from the page's own number; its images arrive with the library's read
  await fullPicker.locator('[data-cell]').first().waitFor({ timeout: 30_000 }).catch(() => {})
  const fullSaid = { card: await fullPicker.getByText(W.uploadsOff).count(), drop: await fullPicker.getByRole('button', { name: W.dropOne }).count(), cells: await fullPicker.locator('[data-cell]').count(), rows: (await rows(B)).length }
  check('the picker, full: its images, and the card where the drop box was', fullSaid.card === 1 && fullSaid.drop === 0 && fullSaid.cells === fullSaid.rows, fullSaid)
  await fullPicker.screenshot({ path: join(OUT, 'picker-full.png') })
  await full.c.close()

  // the last call made by hand: signed for by a size that fits, then sent more than there is room for
  await emptyB()
  await plantRoom(B, FREE - 150 * KB)
  const signFor = (seed) => call(B, { intent: 'sign', hash: sha(`over-${seed}`), mime: 'image/webp', w: 300, bytes: 1 })
  const sendTo = (signed, size) => fetch(signed.body.uploads[0].url, { method: 'PUT', headers: { 'content-type': 'image/webp' }, body: Buffer.alloc(size, 7) })
  const liar = await signFor('liar')
  await sendTo(liar, 200 * KB)
  const lied = await call(B, { intent: 'done', id: liar.body.id, hash: sha('over-liar'), mime: 'image/webp', w: 300, h: 200, name: 'liar.webp' })
  check('the last call by hand, over the limit: 413 with the space as it stands, no row, and its folder emptied', lied.status === 413 && lied.body?.room?.used === (await total(B)) && (await rows(B)).length === 1 && (await objectsOf(B.id)).length === 0, `HTTP ${lied.status} ${JSON.stringify(lied.body)}`)
  const racers = [await signFor('one'), await signFor('two')]
  for (const r of racers) await sendTo(r, 100 * KB)
  const raced = await Promise.all(racers.map((r, i) => call(B, { intent: 'done', id: r.body.id, hash: sha(`over-${['one', 'two'][i]}`), mime: 'image/webp', w: 300, h: 200, name: `race-${i}.webp` })))
  check('two last calls at once with room for one: one row, and the other refused with its folder emptied', same(raced.map((r) => r.status).sort(), [200, 413]) && (await rows(B)).length === 2 && (await objectsOf(B.id)).length === 1, raced.map((r) => `HTTP ${r.status}`).join(' · '))
  await emptyB()

  // the nightly pass's question, asked as of now, and its removal, of the walk's own abandoned file alone
  const abandoned = `${A.id}/${crypto.randomUUID()}/original.webp`
  const left = await bucket.upload(abandoned, Buffer.from('RIFF'), { contentType: 'image/webp' })
  if (left.error) throw new Error(`the abandoned file could not be planted: ${left.error.message}`)
  const { data: uncounted, error: uncountedError } = await admin.rpc('uncounted_asset_objects', { p_before: new Date(Date.now() + 60_000).toISOString(), p_limit: 1000 })
  const counted = (await rows())[0]
  check('uncounted_asset_objects, as of now: an abandoned file of its own is named, a counted one is not', uncountedError === null && uncounted.includes(abandoned) && !Object.values(counted.renditions).some((o) => uncounted.includes(o)), uncountedError?.code ?? `${uncounted.length} named`)
  const { data: removed, error: removeError } = await bucket.remove([abandoned])
  check('… and Storage takes it away', removeError === null && removed.length === 1 && !(await objectsOf(A.id)).some((o) => o.path === abandoned))

  // ── Story 8.4: where an image is used, and its delete
  {
  /** a project's Home saved through the app's own save, each of its first sections naming the id given for it ('' names none) */
  const saveHome = async (who, projectId, ids) => {
    const [{ data: home }, { data: p }] = await Promise.all([
      admin.from('project_templates').select('doc').eq('project_id', projectId).eq('template_key', 'home').single(),
      admin.from('projects').select('revision').eq('id', projectId).single(),
    ])
    ids.forEach((id, n) => {
      if (id === '') delete home.doc.instances[n].content.picture
      else home.doc.instances[n].content.picture = id
    })
    const r = await fetch(at(`/projects/${projectId}/sync`), { method: 'POST', headers: { 'content-type': 'application/json', cookie: who.header }, body: JSON.stringify({ base: p.revision, docs: { home: home.doc } }) })
    if (r.status !== 200) throw new Error(`the save answered HTTP ${r.status}`)
    return home.doc.instances.map((i) => i.layerName)
  }
  /** the index's rows of an account, as `asset@project`, read until `want` holds or 30 s pass: the save writes them after its answer */
  const usages = async (who, want = null) => {
    let found = []
    for (let i = 0; i < 60; i += 1) {
      const { data, error } = await admin.from('asset_usages').select('asset_id, project_id').eq('user_id', who.id)
      if (error) throw new Error(`the index could not be read: ${error.code}`)
      found = data.map((r) => `${r.asset_id}@${r.project_id}`).sort()
      if (want === null || same(found, [...want].sort())) break
      await new Promise((r) => setTimeout(r, 500))
    }
    return found
  }
  const window84 = (page) => page.locator('dialog[open]')
  /** S10c for one tile, opened as a customer does: the pointer over it, its ⋯, Delete — and its check waited for */
  const askToDelete = async (page, id) => {
    await page.locator(`#asset-${id}`).hover()
    await page.locator(`#asset-more-${id}`).click()
    await page.locator(`#asset-menu-${id}`).getByRole('button', { name: W.delete }).click()
    await window84(page).waitFor()
    await window84(page).locator('p', { hasNotText: W.checking }).first().waitFor({ timeout: 30_000 })
  }
  const second = await seed({ email: `assets-harness-${stamp}-a@inflozo.com`, name: 'Assets walk two' })
  // B's own image, with its file: what the other account's id names
  const theirs = await signFor('b84')
  await sendTo(theirs, 10 * KB)
  const theirsDone = await call(B, { intent: 'done', id: theirs.body.id, hash: sha('over-b84'), mime: 'image/webp', w: 300, h: 200, name: 'theirs.webp' })
  if (theirsDone.status !== 200) throw new Error(`B's image did not land: HTTP ${theirsDone.status}`)
  const theirsId = theirs.body.id
  const sections = await saveHome(A, project.id, [first.id])
  await saveHome(A, second.id, [first.id, theirsId])
  const both = [`${first.id}@${project.id}`, `${first.id}@${second.id}`]
  check('two projects saved through the app’s own save, each naming one image: asset_usages has both rows', same(await usages(A, both), [...both].sort()), await usages(A))
  check('… and a doc naming the other account’s image writes no row — its own image, beside it, did', !(await usages(A)).some((u) => u.startsWith(theirsId)) && (await usages(B)).length === 0)
  const used = await context(A)
  await open(used.page)
  // Story 8.5 — the picture is the button that opens S10d (`#asset-<id>`); the chip is in the tile around it
  await used.page.locator(`#asset-${first.id}`).hover()
  const chip = await tileOf(used.page, first.id).getByText(/^Used in/).allTextContents()
  check('/assets says “Used in 2 projects” on it, from the index', same(chip, [W.used(2)]), chip)
  await tileOf(used.page, first.id).screenshot({ path: join(OUT, 'S10a-tile-hovered.png') })
  await saveHome(A, second.id, ['', theirsId])
  check('a save that drops it removes its row', same(await usages(A, [both[0]]), [both[0]]), await usages(A))
  await saveHome(A, second.id, [first.id, theirsId])
  await usages(A, both)

  // the window: both projects, with their sections, and Cancel focused
  await open(used.page)
  await askToDelete(used.page, first.id)
  const listed = await window84(used.page).locator('ul[aria-label="Projects"] li').evaluateAll((all) => all.map((li) => [...li.children].slice(1).map((c) => c.textContent)))
  check('S10c: the image used in 2 projects, each listed with its sections', (await window84(used.page).innerText()).includes(W.inUse(2)) && same(listed, [['Assets walk', sections[0]], ['Assets walk two', sections[0]]]), listed)
  check('… with Cancel focused', await window84(used.page).getByRole('button', { name: W.cancel }).evaluate((b) => b === document.activeElement))
  await axe(used.page, 'S10c in use', { within: 'dialog[open]' })
  await window84(used.page).screenshot({ path: join(OUT, 'S10c-in-use.png') })
  const row = (await rows()).find((r) => r.id === first.id)
  const before84 = await total()
  await window84(used.page).getByRole('button', { name: W.deleteImage }).click()
  await window84(used.page).waitFor({ state: 'detached', timeout: 60_000 })
  const left84 = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${A.id}/${first.id}/`))
  const after84 = await total()
  check('Delete image: every file of the row gone from Storage, the row gone, and its asset_usages with it', left84.length === 0 && !(await rows()).some((r) => r.id === first.id) && !(await usages(A)).some((u) => u.startsWith(first.id)), `${left84.length} files left`)
  check('… the meter down by its stored_bytes, matching assets_used()', before84 - after84 === row.stored_bytes && (await meterSays(used.page)) === spaceLabel({ plan: 'free', used: after84 }) && (await tiles(used.page).count()) === (await rows()).length, `${before84} → ${after84}`)

  // an unused one's window, at every width
  const [unused] = await rows()
  await askToDelete(used.page, unused.id)
  check('an unused image: “isn’t used in any project”, and no list', (await window84(used.page).innerText()).includes(W.unused) && (await window84(used.page).locator('ul').count()) === 0)
  await axe(used.page, 'S10c unused', { within: 'dialog[open]' })
  await used.page.keyboard.press('Escape')
  // the window's `close` arrives a task later, and puts the keyboard back on the ⋯
  await used.page.waitForTimeout(300)
  check('Escape closes it, nothing deleted, focus on its ⋯', (await window84(used.page).count()) === 0 && (await rows()).some((r) => r.id === unused.id) && (await used.page.locator(`#asset-more-${unused.id}`).evaluate((b) => b === document.activeElement)))

  // full, then a delete below the limit: Upload pressable, and an upload lands. The planted row names a file Storage never held, so its
  // removal is the hypothesis executed: a name that is not there is no failure
  const roomy = await plantRoom(A, FREE * 3)
  await open(used.page)
  check('full: Upload greyed', (await used.page.locator('button:visible', { hasText: W.upload }).getAttribute('aria-disabled')) === 'true')
  await askToDelete(used.page, roomy)
  await window84(used.page).getByRole('button', { name: W.deleteImage }).click()
  await window84(used.page).waitFor({ state: 'detached', timeout: 60_000 })
  check('… a delete below the limit (its file never stored, which Storage takes as done): the row gone, Upload pressable again', !(await rows()).some((r) => r.id === roomy) && (await used.page.locator('button:visible', { hasText: W.upload }).getAttribute('aria-disabled')) === null)
  await choose(used.page, file('after-delete.jpg', await picture(lab, { w: 500, h: 400, type: 'image/jpeg', quality: 0.85, seed: 84 })))
  await toasted(used.page)
  check('… and an upload lands', (await rows())[0].display_name === 'after-delete.jpg')
  check('nothing threw there, and the policy refused nothing', used.log.errors.length === 0 && used.log.policy.length === 0, [...used.log.errors, ...used.log.policy].join(' · '))
  await used.c.close()

  // by hand: signed out, and the other account's id
  const del = async (who, owner, id) => {
    const r = await fetch(at('/assets/delete'), { method: 'POST', headers: { 'content-type': 'application/json', ...(who ? { cookie: who.header } : {}) }, body: JSON.stringify({ owner, id }), redirect: 'manual' })
    return { status: r.status, body: await r.json().catch(() => null) }
  }
  const theirsFiles = async () => (await objectsOf(B.id)).filter((o) => o.path.startsWith(`${B.id}/${theirsId}/`)).length
  const filesBefore = await theirsFiles()
  check('POST /assets/delete signed out: 401', (await del(null, A.id, theirsId)).status === 401)
  const foreign = await del(A, A.id, theirsId)
  check('the other account’s id: 200 with A’s own space, and B’s row and files untouched', foreign.status === 200 && foreign.body?.room?.used === (await total()) && (await rows(B)).some((r) => r.id === theirsId) && filesBefore > 0 && (await theirsFiles()) === filesBefore, `HTTP ${foreign.status}`)
  const own = await del(B, B.id, theirsId)
  check('the control: the same call on its own session deletes it, files first', own.status === 200 && !(await rows(B)).some((r) => r.id === theirsId) && (await theirsFiles()) === 0, `HTTP ${own.status}`)

  // the compile's read on production, with the fixture library handed in (7.29's way): the deleted id is missing with its file
  const { pictureIdsIn, readPictures } = await import('../../apps/web/server/deploy/project-input.ts')
  const { samples } = await import('../../apps/web/lib/controls-review.ts')
  const fixtures = new Map(samples().map((e) => [e.id, e]))
  const [kept] = await rows()
  const at84 = (designId, picture) => ({ instanceId: `w84-${designId.replace('/', '-')}-${picture.slice(0, 4)}`, layerName: 'W', designId, content: { picture }, controls: {}, data: {}, darkOverrides: {}, hidden: false })
  const ids84 = pictureIdsIn([{ key: 'home', doc: { schemaVersion: 1, instances: [at84('controls/1', first.id), at84('controls/2', kept.id)] } }], (id) => fixtures.get(id))
  const pictures84 = await readPictures(admin, { userId: A.id, ids: ids84 })
  check('readPictures on production: the deleted id is missing with its file, and the existing one is not', same(pictures84.missing, [{ id: first.id, file: 'home.hbs' }]) && Object.keys(pictures84.pictures).includes(kept.id), pictures84.missing)
  }

  // ── Story 8.5: an image's details, and a replace that reaches both projects that use it
  {
  const details = (page) => page.locator('dialog[open][aria-label^="Details of"]')
  const said85 = (page) => details(page).locator('[id$="-said"]')
  const lookAt = async (page, id) => {
    await page.locator(`#asset-${id}`).click()
    await details(page).waitFor()
    // read again on open, and its usage checked
    await details(page).locator('h3', { hasNotText: W.checking }).waitFor({ timeout: 30_000 })
  }
  const saveNaming = async (projectId, id) => {
    const { data: home } = await admin.from('project_templates').select('doc').eq('project_id', projectId).eq('template_key', 'home').single()
    const { data: p } = await admin.from('projects').select('revision').eq('id', projectId).single()
    home.doc.instances[0].content.picture = id
    const r = await fetch(at(`/projects/${projectId}/sync`), { method: 'POST', headers: { 'content-type': 'application/json', cookie: A.header }, body: JSON.stringify({ base: p.revision, docs: { home: home.doc } }) })
    if (r.status !== 200) throw new Error(`the save answered HTTP ${r.status}`)
  }
  /** the index's rows of A, as `asset@project`, read until `want` holds or 30 s pass (8.4's `usages`, whose block this is not): the save
   *  writes them after its answer */
  const usages = async (want = null) => {
    let found = []
    for (let i = 0; i < 60; i += 1) {
      const { data, error } = await admin.from('asset_usages').select('asset_id, project_id').eq('user_id', A.id)
      if (error) throw new Error(`the index could not be read: ${error.code}`)
      found = data.map((r) => `${r.asset_id}@${r.project_id}`).sort()
      if (want === null || want.every((w) => found.includes(w))) break
      await new Promise((r) => setTimeout(r, 500))
    }
    return found
  }
  const third = await seed({ email: `assets-harness-${stamp}-a@inflozo.com`, name: 'Assets walk three' })
  const routed = (path, who, init = {}) => fetch(at(path), { redirect: 'manual', ...init, headers: { 'content-type': 'application/json', accept: 'application/json', ...(who ? { cookie: who.header } : {}), ...init.headers } })

  // the upload keeps the customer's own file, and S10d draws it
  const looks = await context(A)
  const p85 = looks.page
  await p85.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP })
  await open(p85)
  const harbourJpg = await picture(lab, { w: 2400, h: 1600, type: 'image/jpeg', quality: 0.92, grain: 3, seed: 85 })
  await choose(p85, file('harbour.jpg', harbourJpg))
  await toasted(p85)
  const harbour = (await rows()).find((r) => r.display_name === 'harbour.jpg')
  check('an upload keeps the customer’s own file: a JPG, of its size on disk', harbour?.source_mime === 'image/jpeg' && harbour?.source_bytes === harbourJpg.length && harbour.replaced_at === null, `${harbour?.source_mime} ${harbour?.source_bytes} of ${harbourJpg.length}`)
  await saveNaming(project.id, harbour.id)
  await saveNaming(third.id, harbour.id)
  const both85 = [`${harbour.id}@${project.id}`, `${harbour.id}@${third.id}`].sort()
  check('two projects saved through the app’s own save name it: both index rows', same((await usages(both85)).filter((u) => u.startsWith(harbour.id)), both85), await usages())
  await open(p85)
  await lookAt(p85, harbour.id)
  const facts = (await details(p85).innerText()).replace(/\s+/g, ' ')
  const struck85 = shrunkFrom(harbour.source_bytes, harbour.bytes)
  check('S10d: WebP “optimized from JPG”, its size with the JPG’s struck, its dimensions and day, both projects',
    facts.includes(W.optimizedFrom('JPG')) && struck85 !== null && facts.includes(`${bytesLabel(harbour.bytes)} ${W.was} ${struck85}`) && facts.includes(`${harbour.w} × ${harbour.h}`) && facts.includes(dayLabel(harbour.created_at)) &&
      facts.toLowerCase().includes(W.used(2).toLowerCase()) && facts.includes('Assets walk') && facts.includes('Assets walk three'), facts.slice(0, 400))
  check('… opened with its first control focused', await details(p85).getByRole('button', { name: W.rename('harbour.jpg') }).evaluate((b) => b === document.activeElement))
  await details(p85).screenshot({ path: join(OUT, 'S10d-1440.png') })
  await axe(p85, 'S10d', { within: 'dialog[open]' })

  // Download: the follow, as an attachment named by its stem and the stored type; and the route by hand, its bytes the original's
  const downloading = p85.waitForEvent('download', { timeout: 60_000 })
  await details(p85).getByRole('link', { name: W.download }).click()
  const got = await downloading
  check('Download: the file arrives as harbour.webp, and the page stays', got.suggestedFilename() === 'harbour.webp' && new URL(p85.url()).pathname.endsWith('/assets'), got.suggestedFilename())
  const dl = await routed(`/assets/download?${new URLSearchParams({ owner: A.id, id: harbour.id })}`, A)
  const dlUrl = (await dl.json().catch(() => ({}))).url
  const head = dlUrl ? await fetch(dlUrl) : null
  const originalBytes = Buffer.from(await (await bucket.download(harbour.path)).data.arrayBuffer())
  check('… its Content-Disposition names harbour.webp, and the bytes are the original’s', dl.status === 200 && /attachment/.test(head?.headers.get('content-disposition') ?? '') && /harbour\.webp/.test(head?.headers.get('content-disposition') ?? '') && sha(Buffer.from(await head.arrayBuffer())) === sha(originalBytes), `HTTP ${dl.status} ${head?.headers.get('content-disposition')}`)

  // Copy URL (R-329): on the clipboard, fetched with no session, its token's life
  await details(p85).getByRole('button', { name: W.copyUrl }).click()
  await said85(p85).filter({ hasText: /\S/ }).waitFor({ timeout: 30_000 })
  const copied = await p85.evaluate(() => navigator.clipboard.readText())
  const shared = await fetch(copied)
  const payload = JSON.parse(Buffer.from((new URL(copied).searchParams.get('token') ?? '..').split('.')[1] ?? '', 'base64url').toString() || '{}')
  check('Copy URL: said for 7 days; with no session it is 200 and the original’s bytes', (await said85(p85).innerText()) === W.copied(SHARE_LINK_DAYS) && shared.status === 200 && sha(Buffer.from(await shared.arrayBuffer())) === sha(originalBytes), `HTTP ${shared.status}`)
  check('… its token lives SHARE_LINK_DAYS (exp − iat)', payload.exp - payload.iat === SHARE_LINK_DAYS * 24 * 60 * 60, `${payload.exp - payload.iat} s`)

  // the replace, through S10d
  const lighthouseJpg = await picture(lab, { w: 1600, h: 1200, type: 'image/jpeg', quality: 0.9, seed: 86 })
  const before85 = await total()
  const oldFolder = harbour.path.slice(0, harbour.path.lastIndexOf('/'))
  const oldFiles = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${oldFolder}/`)).map((o) => o.path).sort()
  await details(p85).locator('input[type="file"]').setInputFiles([file('lighthouse.jpg', lighthouseJpg)])
  await said85(p85).filter({ hasText: W.replaced('harbour.jpg') }).waitFor({ timeout: 120_000 }).catch(() => {})
  check('Replace file: said as replaced', (await said85(p85).innerText()) === W.replaced('harbour.jpg'), await said85(p85).innerText())
  const now85 = (await rows()).find((r) => r.id === harbour.id)
  const newFolder = now85.path.slice(0, now85.path.lastIndexOf('/'))
  const newFiles = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${newFolder}/`))
  const newOriginal = Buffer.from(await (await bucket.download(now85.path)).data.arrayBuffer())
  check('… the row: the same id, name and age; a new folder holding exactly its renditions; the new hash; replaced_at; its version back to 1; the new source',
    now85.display_name === 'harbour.jpg' && now85.created_at === harbour.created_at && newFolder !== oldFolder && newFolder.startsWith(`${A.id}/`) &&
      same(newFiles.map((o) => o.path).sort(), Object.values(now85.renditions).sort()) && now85.hash === sha(newOriginal) && now85.hash !== harbour.hash &&
      now85.replaced_at !== null && now85.renditions_version === 1 && now85.source_bytes === lighthouseJpg.length && now85.stored_bytes === newFiles.reduce((n, o) => n + o.size, 0),
    { path: now85.path, replaced_at: now85.replaced_at, version: now85.renditions_version })
  check('… both index rows stay', same((await usages()).filter((u) => u.startsWith(harbour.id)), both85))
  const after85 = await total()
  check('… the meter moves by the difference, matching assets_used()', after85 - before85 === now85.stored_bytes - harbour.stored_bytes && (await meterSays(p85)) === spaceLabel({ plan: 'free', used: after85 }), `${before85} → ${after85}`)
  const stillThere = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${oldFolder}/`)).map((o) => o.path).sort()
  const { data: unnamed } = await admin.rpc('uncounted_asset_objects', { p_before: new Date(Date.now() + 60_000).toISOString(), p_limit: 1000 })
  check('… the old files are still in Storage, named by no row (the nightly pass’s to take)', oldFiles.length > 0 && same(stillThere, oldFiles) && oldFiles.every((o) => unnamed?.includes(o)), `${stillThere.length} of ${oldFiles.length}`)
  const canvas85 = await fetch(at(`/canvas?image=${harbour.id}&w=400&hash=${now85.hash.slice(0, 16)}`), { headers: { cookie: A.header }, redirect: 'manual' })
  check('… canvas?image=<id>&hash=<new> redirects into the new folder', canvas85.status === 302 && (canvas85.headers.get('location') ?? '').includes(`/${newFolder}/`), `${canvas85.status} ${canvas85.headers.get('location')?.split('?')[0]}`)
  check('… S10d draws the new file, its facts and the day it was replaced', (await details(p85).locator('img').getAttribute('src'))?.endsWith(`hash=${now85.hash.slice(0, 16)}`) && (await details(p85).innerText()).includes(W.replacedOn(dayLabel(now85.replaced_at))))
  const { pictureIdsIn: idsIn85, readPictures: read85 } = await import('../../apps/web/server/deploy/project-input.ts')
  const { samples: samples85 } = await import('../../apps/web/lib/controls-review.ts')
  const fixtures85 = new Map(samples85().map((e) => [e.id, e]))
  const placing = (key) => idsIn85([{ key: 'home', doc: { schemaVersion: 1, instances: [{ instanceId: `w85-${key}-x9q`, layerName: 'W', designId: 'controls/1', content: { picture: harbour.id }, controls: {}, data: {}, darkOverrides: {}, hidden: false }] } }], (id) => fixtures85.get(id))
  const reads85 = await Promise.all([project.id, third.id].map((key) => read85(admin, { userId: A.id, ids: placing(key) })))
  check('… readPictures, with the fixture library, reads the new hash for both projects', reads85.every((r) => r.pictures[harbour.id]?.hash === now85.hash && r.missing.length === 0))
  // (Story 8.5's Review) and each project's own editor, as production serves it: the image its canvas is drawn from carries the new hash, never
  // the old — the acceptance criterion's "each project's canvas address", read per project rather than built by hand
  const editors85 = await Promise.all([project.id, third.id].map(async (id) => (await fetch(at(`/projects/${id}`), { headers: { cookie: A.header } })).text()))
  check('… each project’s editor reads the image with its new hash, and never the old', editors85.every((html) => html.includes(now85.hash) && !html.includes(harbour.hash)), editors85.map((h) => `${h.length}:${h.includes(now85.hash)}/${h.includes(harbour.hash)}`))
  // (Story 8.5's Review) R-329: the link copied before the replace names the old file, which the nightly pass takes within a day — not at once
  const oldLink = await fetch(copied)
  check('… the link copied before the replace still opens the old file until the nightly pass (R-329: "within a day")', oldLink.status === 200 && sha(Buffer.from(await oldLink.arrayBuffer())) === sha(originalBytes), `HTTP ${oldLink.status}`)

  // the same file again, and another image's
  const folders = async () => new Set((await objectsOf(A.id)).map((o) => o.path.split('/')[1])).size
  const foldersBefore = await folders()
  await details(p85).locator('input[type="file"]').setInputFiles([file('lighthouse.jpg', lighthouseJpg)])
  await said85(p85).filter({ hasText: W.same('lighthouse.jpg') }).waitFor({ timeout: 60_000 }).catch(() => {})
  check('the same file: “nothing changed”, and nothing sent', (await said85(p85).innerText()) === W.same('lighthouse.jpg') && (await folders()) === foldersBefore && (await rows()).find((r) => r.id === harbour.id).hash === now85.hash)
  await p85.keyboard.press('Escape')
  const streetJpg = await picture(lab, { w: 1200, h: 800, type: 'image/jpeg', quality: 0.9, seed: 87 })
  await choose(p85, file('street.jpg', streetJpg))
  await toasted(p85)
  await open(p85)
  await lookAt(p85, harbour.id)
  await details(p85).locator('input[type="file"]').setInputFiles([file('street-again.jpg', streetJpg)])
  await said85(p85).filter({ hasText: /\S/ }).waitFor({ timeout: 60_000 })
  check('another image’s file: “already in your library, as street.jpg”, the image as it was', (await said85(p85).innerText()) === W.alreadyAs('street-again.jpg', 'street.jpg') && (await rows()).find((r) => r.id === harbour.id).hash === now85.hash, await said85(p85).innerText())

  // a growth past the limit, by hand: refused at the sign with what it adds, and again at the last call, the folder emptied
  const nearly = await plantRoom(A, FREE - (await total()) - 50 * 1024)
  const signed85 = await call(A, { intent: 'sign', hash: sha('grow-85'), mime: 'image/webp', w: 300, bytes: now85.stored_bytes + 60 * 1024, replaces: harbour.id })
  check('a replace that grows past the limit: 413 at the sign, with what it adds', signed85.status === 413 && signed85.body?.more === 60 * 1024 && signed85.body?.room?.used === (await total()), `HTTP ${signed85.status} ${JSON.stringify(signed85.body)}`)
  const lied85 = await call(A, { intent: 'sign', hash: sha('grow-85'), mime: 'image/webp', w: 300, bytes: 1, replaces: harbour.id })
  await fetch(lied85.body.uploads[0].url, { method: 'PUT', headers: { 'content-type': 'image/webp' }, body: Buffer.alloc(now85.stored_bytes + 60 * 1024, 7) })
  const done85 = await call(A, { intent: 'done', id: lied85.body.id, hash: sha('grow-85'), mime: 'image/webp', w: 300, h: 200, name: 'grow.webp', replaces: harbour.id })
  check('… and at the last call: 413, its folder emptied, the row as it was', done85.status === 413 && (await objectsOf(A.id)).every((o) => !o.path.includes(lied85.body.id)) && (await rows()).find((r) => r.id === harbour.id).hash === now85.hash, `HTTP ${done85.status}`)
  await admin.from('assets').delete().eq('id', nearly)

  // rename, through S10d: the page and /assets/list both say it
  await open(p85)
  await lookAt(p85, harbour.id)
  await details(p85).getByRole('button', { name: W.rename('harbour.jpg') }).click()
  await details(p85).getByRole('textbox').fill('boats.jpg')
  await p85.keyboard.press('Enter')
  await details(p85).locator('[id$="-named"]', { hasText: W.renamed('boats.jpg') }).waitFor({ timeout: 30_000 }).catch(() => {})
  await p85.keyboard.press('Escape')
  const listed85 = await (await routed(`/assets/list?${new URLSearchParams({ owner: A.id, ids: harbour.id })}`, A)).json()
  check('Rename: the window, the tile and /assets/list say boats.jpg', (await tileOf(p85, harbour.id).innerText()).includes('boats.jpg') && listed85.images?.[0]?.display_name === 'boats.jpg' && (await rows()).find((r) => r.id === harbour.id).display_name === 'boats.jpg')
  const ownHash = await asUser(A).from('assets').update({ hash: sha('mine now') }).eq('id', harbour.id).select('id')
  const ownName = await asUser(A).from('assets').update({ display_name: 'boats.jpg' }).eq('id', harbour.id).select('id')
  check('a session may update display_name on its own row, and never hash (42501)', ownHash.error?.code === '42501' && ownName.error === null && ownName.data?.length === 1 && (await rows()).find((r) => r.id === harbour.id).hash === now85.hash, `${ownHash.error?.code} / ${ownName.error?.code ?? 'ok'}`)
  await axe(p85, 'S10a after a replace')
  check('nothing threw there, and the policy refused nothing', looks.log.errors.length === 0 && looks.log.policy.length === 0, [...looks.log.errors, ...looks.log.policy].join(' · '))
  await looks.c.close()

  // (Story 8.5's Review) a name that is not plain ASCII comes down named as it is, through the real Storage — `signFile` builds `download` by
  // hand because storage-js encodes such a name twice — then is named boats.jpg again
  const accent85 = 'café; boats 2.jpg'
  const renamed85 = await routed('/assets/rename', A, { method: 'POST', body: JSON.stringify({ owner: A.id, id: harbour.id, name: accent85 }) })
  const dlAccent = await routed(`/assets/download?${new URLSearchParams({ owner: A.id, id: harbour.id })}`, A)
  const accentUrl = (await dlAccent.json().catch(() => ({}))).url
  const disposition = accentUrl ? ((await fetch(accentUrl)).headers.get('content-disposition') ?? '') : ''
  const named85 = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1]
  await routed('/assets/rename', A, { method: 'POST', body: JSON.stringify({ owner: A.id, id: harbour.id, name: 'boats.jpg' }) })
  check('Download of a name not plain ASCII: Content-Disposition names "café; boats 2.webp", encoded once', renamed85.status === 200 && dlAccent.status === 200 && named85 !== undefined && decodeURIComponent(named85) === 'café; boats 2.webp', disposition)
  // (Story 8.5's Review) R-329: a delete ends a copied link at once — Copy URL for street.jpg, opened, the image deleted, opened again
  const street85 = (await rows()).find((r) => r.display_name === 'street.jpg')
  const streetLink = (await (await routed('/assets/link', A, { method: 'POST', body: JSON.stringify({ owner: A.id, id: street85.id }) })).json()).url
  const beforeDelete = (await fetch(streetLink)).status
  const streetFolder = street85.path.slice(0, street85.path.lastIndexOf('/'))
  const deleted85 = await routed('/assets/delete', A, { method: 'POST', body: JSON.stringify({ owner: A.id, id: street85.id }) })
  const filesLeft = (await objectsOf(A.id)).filter((o) => o.path.startsWith(`${streetFolder}/`)).length
  // the files go at once; the link ends when Storage stops serving what its CDN cached at the first opening (Review run 2: 200 straight after the
  // delete). Asked every 15 s, for at most 10 minutes, and how long it took is recorded with the cache's own headers
  const cacheOf = (r) => ['cf-cache-status', 'age', 'x-cache'].map((h) => `${h}: ${r.headers.get(h) ?? '—'}`).join(', ')
  const first = await fetch(streetLink)
  const since = Date.now()
  let after = first
  for (let i = 0; i < 40 && after.status < 400; i += 1) {
    await new Promise((r) => setTimeout(r, 15_000))
    after = await fetch(streetLink)
  }
  const took = Math.round((Date.now() - since) / 1000)
  check('Copy URL after a delete: the files gone at once, and the link ended once Storage stops serving its cached copy (R-329)', beforeDelete === 200 && deleted85.status === 200 && filesLeft === 0 && after.status >= 400,
    `${beforeDelete} → delete ${deleted85.status}, ${filesLeft} files left → at once ${first.status} (${cacheOf(first)}) → ${after.status} after ${took} s (${cacheOf(after)})`)
  // (Story 8.5's Review) what the real Storage sends with a 7-day link to an SVG: recorded, for an SVG's code runs where it is served inline
  const svg85 = (await rows()).find((r) => r.mime === 'image/svg+xml')
  if (svg85 === undefined) console.log('note  no SVG of the walk\'s is left to read a link\'s headers from')
  else {
    const svgLink = (await (await routed('/assets/link', A, { method: 'POST', body: JSON.stringify({ owner: A.id, id: svg85.id }) })).json()).url
    const served = await fetch(svgLink)
    console.log(`note  an SVG's 7-day link answers HTTP ${served.status}: ${['content-type', 'content-disposition', 'content-security-policy', 'x-content-type-options', 'cache-control'].map((h) => `${h}: ${served.headers.get(h) ?? '—'}`).join(' · ')}`)
  }

  // another account's id: 404 on all three and on a replace, the row untouched; and signed out, 401
  const asB = await Promise.all([
    routed('/assets/link', B, { method: 'POST', body: JSON.stringify({ owner: B.id, id: harbour.id }) }),
    routed('/assets/rename', B, { method: 'POST', body: JSON.stringify({ owner: B.id, id: harbour.id, name: 'theirs.jpg' }) }),
    routed(`/assets/download?${new URLSearchParams({ owner: B.id, id: harbour.id })}`, B),
  ])
  const replacedByB = await call(B, { intent: 'sign', hash: sha('b-85'), mime: 'image/webp', w: 300, bytes: 1, replaces: harbour.id })
  const untouched = (await rows()).find((r) => r.id === harbour.id)
  check('another account’s id: 404 on Copy URL, Rename, Download and a replace — and the row untouched', same(asB.map((r) => r.status), [404, 404, 404]) && replacedByB.status === 404 && untouched.display_name === 'boats.jpg' && untouched.hash === now85.hash, [...asB.map((r) => r.status), replacedByB.status])
  const signedOut85 = await Promise.all([
    routed('/assets/link', null, { method: 'POST', body: JSON.stringify({ owner: A.id, id: harbour.id }) }),
    routed('/assets/rename', null, { method: 'POST', body: JSON.stringify({ owner: A.id, id: harbour.id, name: 'x.jpg' }) }),
    routed(`/assets/download?${new URLSearchParams({ owner: A.id, id: harbour.id })}`, null),
  ])
  check('signed out: each route answers 401', same(signedOut85.map((r) => r.status), [401, 401, 401]), signedOut85.map((r) => r.status))

  // (Story 8.5's Review) R-332: a library OVER its space swaps an image's file for one no bigger, through S10d; one byte bigger is refused at the
  // sign with what it adds. Over by a planted row with no files, as 8.3's steps are, taken away after
  const overBy = await plantRoom(A, FREE - (await total()) + 1024 * 1024)
  const over = await context(A)
  await open(over.page)
  await lookAt(over.page, harbour.id)
  const before332 = (await rows()).find((r) => r.id === harbour.id)
  await details(over.page).locator('input[type="file"]').setInputFiles([file('small.jpg', await picture(lab, { w: 600, h: 400, type: 'image/jpeg', quality: 0.8, seed: 88 }))])
  await said85(over.page).filter({ hasText: /\S/ }).waitFor({ timeout: 120_000 }).catch(() => {})
  const said332 = await said85(over.page).innerText()
  const after332 = (await rows()).find((r) => r.id === harbour.id)
  const total332 = await total()
  check('R-332: over its space, a file no bigger replaces through S10d — said, the row moved, the library still over by less', said332 === W.replaced('boats.jpg') && after332.hash !== before332.hash && after332.stored_bytes <= before332.stored_bytes && total332 > FREE,
    `${said332} · ${before332.stored_bytes} → ${after332.stored_bytes}, ${total332} of ${FREE}`)
  const bigger332 = await call(A, { intent: 'sign', hash: sha('bigger-332'), mime: 'image/webp', w: 300, bytes: after332.stored_bytes + 1, replaces: harbour.id })
  check('… and one byte bigger, while over, is 413 at the sign with what it adds', bigger332.status === 413 && bigger332.body?.more === 1, `HTTP ${bigger332.status} ${JSON.stringify(bigger332.body)}`)
  await over.c.close()
  await admin.from('assets').delete().eq('id', overBy)
  }

  // ── signed out, under an open page
  await main.c.clearCookies()
  await choose(page, file('late.jpg', await picture(lab, { w: 500, h: 500, type: 'image/jpeg', quality: 0.8, seed: 41 })))
  check('signed out: its line says so, and the page stays', (await line(page, "You're signed out")) === "late.jpg You're signed out. Sign in again to upload." && new URL(page.url()).pathname.endsWith('/assets'), page.url())
  await main.c.addCookies(A.cookies)

  // ── as it is found again, and off the side of the desk
  await open(page)
  check('reloaded, they are all there, newest first', (await tiles(page).count()) === (await rows()).length && (await tiles(page).first().locator(':scope > button').getAttribute('id')) === `asset-${(await rows())[0].id}`)
  const broke = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('ul[aria-label="Images"] img')]
    const ok = await Promise.all(imgs.map((i) => ((i.loading = 'eager'), i.decode().then(() => true, () => false))))
    return ok.filter((x) => !x).length
  })
  check('every tile opens its picture', broke === 0, `${broke} did not`)
  await axe(page, 'S10a')
  const cards = async (width) => {
    await page.setViewportSize({ width, height: 844 })
    return page.evaluate(() => {
      const top = [...document.querySelectorAll('ul[aria-label="Images"] li')].map((li) => li.getBoundingClientRect())
      const upload = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Upload' && b.offsetParent !== null).getBoundingClientRect()
      return { across: top.filter((r) => r.top === top[0].top).length, upload: { w: upload.width, h: upload.height } }
    })
  }
  const phone = await cards(390)
  check('390: two across, under S3’s full-width button', phone.across === 2 && phone.upload.h === 48 && phone.upload.w === 350, phone)
  check('nothing threw, and the policy refused nothing', log.errors.length === 0 && log.policy.length === 0, [...log.errors, ...log.policy].join(' · '))

  // ── Story 8.3's Review, once `assets_owner` is dropped: what a customer's own token reaches in its own folder, then the control, then an
  // ended session. LAST: signed out everywhere, this account's browser is signed out too
  if (process.env.AFTER_DROP === '1') {
    const own = asUser(A).storage.from('assets')
    const [counted] = await rows()
    const mine = `${A.id}/${crypto.randomUUID()}/original.webp`
    const wrote = await own.upload(mine, Buffer.from('RIFF'), { contentType: 'image/webp' })
    const over = await own.upload(counted.path, Buffer.alloc(4 * MB, 1), { contentType: 'image/webp', upsert: true })
    const listed = await own.list(A.id)
    const read = await own.download(counted.path)
    const signedRead = await own.createSignedUrl(counted.path, 60)
    const deleted = await own.remove([counted.path])
    const after = await objectsOf(A.id)
    const said = { write: wrote.error?.message, overwrite: over.error?.message, listed: listed.data?.length, read: read.error?.message, sign: signedRead.error?.message, removed: deleted.data?.length }
    check('its own live token, in its own folder: a write, an overwrite, a list, a read and a delete, all refused', wrote.error !== null && over.error !== null && (listed.data ?? []).length === 0 && read.error !== null && signedRead.error !== null && (deleted.data ?? []).length === 0 && after.some((o) => o.path === counted.path && o.size === counted.bytes) && !after.some((o) => o.path === mine), said)
    check('the control: the service role lists that folder', after.length > 0)
    await page.setViewportSize({ width: 1440, height: 900 })
    await open(page)
    await choose(page, file('after.jpg', await picture(lab, { w: 640, h: 480, type: 'image/jpeg', quality: 0.9, seed: 111 })))
    await toasted(page)
    const opens = await tiles(page).first().locator('img').evaluate((img) => ((img.loading = 'eager'), img.decode().then(() => img.naturalWidth > 0, () => false)))
    check('the control: the app’s own upload lands, and its tile opens', (await rows())[0].display_name === 'after.jpg' && opens)
    const ended = await admin.auth.admin.signOut(A.token, 'global')
    const upload = await call(A, { intent: 'sign', hash: sha('ended'), mime: 'image/webp', w: 100, bytes: 1 })
    const tile = await fetch(at(`/canvas?image=${(await rows())[0].id}&w=400`), { headers: { cookie: A.header }, redirect: 'manual' })
    const store = await own.list(A.id)
    check('signed out everywhere: its old token is refused at /assets/upload and /canvas, and reaches nothing in Storage', ended.error === null && upload.status === 401 && tile.status >= 300 && tile.status < 400 && (tile.headers.get('location') ?? '').includes('/sign-in') && (store.data ?? []).length === 0, `upload ${upload.status}, canvas ${tile.status} ${tile.headers.get('location')}`)
  } else console.log('note  a customer’s own token in Storage, and an ended session, wait for `assets_owner` to be dropped: AFTER_DROP=1, at the Review')
} catch (error) {
  check('the walk ran to its end', false, String(error?.stack ?? error))
} finally {
  await browser.close()
  for (const id of made) await drop(id).catch((e) => console.log(`note  ${e.message}`))
  const left = await Promise.all(made.map((id) => objectsOf(id).catch(() => ['?'])))
  const { data: orphans } = await admin.from('assets').select('id').in('user_id', made)
  const after = await users()
  // its own, by id: a customer who signs up meanwhile is no leak, and one who leaves hides none
  check('its accounts, their rows and their files are gone', after.every((u) => !made.includes(u.id)) && left.every((l) => l.length === 0) && orphans?.length === 0, `users ${before} → ${after.length}`)
}
console.log(`\n${passes} PASS, ${fails} FAIL`)
process.exit(fails === 0 ? 0 : 1)
