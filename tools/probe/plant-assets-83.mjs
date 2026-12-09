#!/usr/bin/env node
// Story 8.3's Deploy: the two accounts the owner's manual test signs in as (its steps 4 to 7), planted on production.
//
//   node --env-file=tools/probe/.env tools/probe/plant-assets-83.mjs <room email> <full email>          # plant
//   node --env-file=tools/probe/.env tools/probe/plant-assets-83.mjs <room email> <full email> --check  # only say whether either exists
//
// Node 24. Keys reach it through process.env only (--env-file keeps them off the command line) and it prints none. IT WRITES TO
// PRODUCTION: two accounts, their images, and nothing of anybody else's — so it needs the owner's go in that session, and it refuses an
// address that already exists (he may sign in from the board before Deploy plants). It deletes nothing: the accounts are the owner's to
// test, and go at Done, on his go, with their folders emptied first (a cascade removes no bytes, AD-32).
//
// Each account's photos go up through the app's own Upload, so every tile is real; then ONE row's `stored_bytes` is raised so the
// database's total is the step's: 20 KB short of Free's limit ("99.9 MB of 100 MB", gold), and 312 MB ("312 MB of 100 MB", full).
// The bytes counted are not the bytes stored, which only a plant may do (ponytail: the nightly pass keeps any file a row names).
// The controls: the meter read back against the plan's own label, the room account refusing lighthouse.jpg with nothing sent and
// no row, and the full account's Upload greyed with every image still drawn.
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const here = createRequire(import.meta.url)
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { chromium } = here('@playwright/test')
const { createClient } = web('@supabase/supabase-js')
const { spaceLabel } = await import('../../apps/web/lib/assets.ts')
const { storageBytes } = await import('../../apps/web/lib/plan.ts')

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !SUPABASE_PUBLISHABLE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY / SUPABASE_PUBLISHABLE_KEY must be set')
const [ROOM, FULL] = process.argv.slice(2)
if (!ROOM?.includes('@') || !FULL?.includes('@')) throw new Error('usage: plant-assets-83.mjs <room email> <full email> [--check]')
const APP = process.env.APP_ORIGIN || 'https://app.inflozo.com'
const FILES = join(homedir(), 'Downloads', 'inflozo-images')
const KB = 1024
const MB = 1024 * KB

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, options)

let fails = 0
const check = (name, ok, evidence = '') => {
  if (!ok) fails += 1
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${evidence === '' ? '' : ` — ${typeof evidence === 'string' ? evidence : JSON.stringify(evidence)}`}`)
}

const all = []
for (let page = 1; ; page += 1) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
  if (error) throw new Error(`the user list could not be read: ${error.message}`)
  if (data.users.length === 0) break
  all.push(...data.users)
}
const taken = [ROOM, FULL].filter((e) => all.some((u) => u.email === e))
console.log(`note  users: ${all.length}; taken: ${taken.length === 0 ? 'neither' : taken.join(', ')}`)
if (process.argv.includes('--check')) process.exit(0)
if (taken.length > 0) throw new Error('an address already exists: plant under a fresh one, or ask the owner')

/** An account and its session, as `@supabase/ssr` keeps one (the walk's `account()`); the password is thrown away: he signs in by email */
async function account(email) {
  const password = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('base64url')
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (made.error) throw new Error(`no account: ${made.error.message}`)
  const signedIn = await createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, options).auth.signInWithPassword({ email, password })
  if (signedIn.error) throw new Error(`no session: ${signedIn.error.message}`)
  const value = `base64-${Buffer.from(JSON.stringify(signedIn.data.session)).toString('base64url')}`
  const key = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`
  const parts = value.length <= 3180 ? [[key, value]] : Array.from({ length: Math.ceil(value.length / 3180) }, (_, i) => [`${key}.${i}`, value.slice(i * 3180, (i + 1) * 3180)])
  return { id: made.data.user.id, cookies: parts.map(([name, v]) => ({ name, value: v, url: APP, httpOnly: true, secure: true, sameSite: 'Lax' })) }
}
const rows = async (id) => {
  const { data, error } = await admin.from('assets').select('id, display_name, stored_bytes').eq('user_id', id)
  if (error) throw new Error(`the rows could not be read: ${error.code}`)
  return data
}

const browser = await chromium.launch()
try {
  for (const [email, photos, used] of [
    [ROOM, ['harbour.jpg'], storageBytes('free') - 20 * KB],
    [FULL, ['harbour.jpg', 'street.jpg', 'portrait.jpg'], 312 * MB],
  ]) {
    const who = await account(email)
    console.log(`note  ${email} is ${who.id}`)
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await c.addCookies(who.cookies)
    const page = await c.newPage()
    const sent = []
    page.on('request', (r) => r.method() === 'PUT' && r.url().includes('/object/upload/sign/') && sent.push(r.url()))
    const open = async () => {
      await page.goto(`${APP}/assets`, { waitUntil: 'load' })
      await page.waitForFunction(() => Object.keys(document.querySelector('#asset-files') ?? {}).some((k) => k.startsWith('__react')))
    }
    await open()
    await page.locator('#asset-files').setInputFiles(photos.map((f) => join(FILES, f)))
    for (let i = 0; i < 90 && (await rows(who.id)).length < photos.length; i += 1) await page.waitForTimeout(2000)
    const landed = await rows(who.id)
    check(`${email}: ${photos.join(', ')} uploaded through the app`, landed.length === photos.length, landed.map((r) => r.display_name))

    const [grow, ...rest] = landed
    const { error } = await admin.from('assets').update({ stored_bytes: used - rest.reduce((n, r) => n + r.stored_bytes, 0) }).eq('id', grow.id)
    if (error) throw new Error(`the row could not be grown: ${error.code}`)
    await open()
    const meter = page.locator('[role="meter"]:visible')
    const said = await meter.getAttribute('aria-valuetext', { timeout: 30_000 })
    check(`${email}: the meter reads the planted total`, said === spaceLabel({ plan: 'free', used }), said)
    const images = await page.locator('ul[aria-label="Images"] li img').evaluateAll((all) => Promise.all(all.map((img) => ((img.loading = 'eager'), img.decode().then(() => img.naturalWidth > 0, () => false)))))
    check(`${email}: every image is drawn`, images.length === photos.length && images.every(Boolean), images)

    if (email === ROOM) {
      check(`${email}: the bar is gold`, (await meter.locator('[style]').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(184, 122, 0)')
      const before = sent.length
      await page.locator('#asset-files').setInputFiles(join(FILES, 'lighthouse.jpg'))
      const line = page.locator('ul[aria-label="Uploads"] li', { hasText: 'lighthouse.jpg needs' })
      await line.waitFor({ timeout: 100_000 }).catch(() => {})
      const text = (await line.count()) > 0 ? (await line.innerText()).replace(/\s+/g, ' ') : ''
      check(`${email}: lighthouse.jpg does not fit — the control for step 4, nothing sent and no row`, /^lighthouse\.jpg needs [\d.]+ [KM]B, and you have 20 KB left\.$/.test(text) && sent.length === before && (await rows(who.id)).length === photos.length, text)
    } else {
      const upload = page.locator('button:visible', { hasText: 'Upload' })
      check(`${email}: Upload is greyed`, (await upload.getAttribute('aria-disabled')) === 'true')
    }
    await page.screenshot({ path: join(process.env.OUT_DIR || tmpdir(), `plant-${email === ROOM ? 'room' : 'full'}.png`) })
    await c.close()
  }
} finally {
  await browser.close()
}
console.log(`\n${fails === 0 ? 'planted' : `${fails} FAIL — the accounts are left as they are, for a look`}`)
process.exit(fails === 0 ? 0 : 1)
