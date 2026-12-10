#!/usr/bin/env node
// Story 8.4's Deploy: the account the owner's manual test signs in as, planted on production.
//
//   node --env-file=tools/probe/.env tools/probe/plant-assets-84.mjs <email>          # plant
//   node --env-file=tools/probe/.env tools/probe/plant-assets-84.mjs <email> --check  # only say whether it exists
//
// Node 24. Keys reach it through process.env only (--env-file keeps them off the command line) and it prints none. IT WRITES TO
// PRODUCTION: one account, its images and its two projects, and nothing of anybody else's — so it needs the owner's go in that session,
// and it refuses an address that already exists. It deletes nothing: the account is the owner's to test, and goes at Done, on his go,
// with its folder emptied first (a cascade removes no bytes, AD-32).
//
// Three photos go up through the app's own Upload — harbour.jpg, street.jpg and portrait.jpg — so every tile is real. Two projects,
// Orbit Weekly and Field Notes, are seeded as the editor's fixture is (`seed-editor-project.mjs`), and their Home pages are saved
// THROUGH THE APP'S OWN SAVE (`/projects/<id>/sync`), naming harbour.jpg in both and street.jpg in Field Notes: so the usage index is
// written by the code under test, never by this script. No library design declares an image prop before Story 9.1a, so the ids sit in a
// section's content where the index reads every id (`imagesNamed`) and the canvas draws nothing (R-328 moved that hand test to 9.1, now 9.1a by R-341).
// Then the harbour's counted size is raised, so the library is over its limit and a delete of the harbour brings it back under (the
// bytes counted are not the bytes stored, which only a plant may do). The controls: the index's rows read back, the chips and the
// greyed Upload on the page itself.
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const here = createRequire(import.meta.url)
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { chromium } = here('@playwright/test')
const { createClient } = web('@supabase/supabase-js')
const { ASSET_WORDS: W, spaceLabel } = await import('../../apps/web/lib/assets.ts')
const { seed } = await import('./seed-editor-project.mjs')

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !SUPABASE_PUBLISHABLE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY / SUPABASE_PUBLISHABLE_KEY must be set')
const [EMAIL] = process.argv.slice(2)
if (!EMAIL?.includes('@')) throw new Error('usage: plant-assets-84.mjs <email> [--check]')
const APP = process.env.APP_ORIGIN || 'https://app.inflozo.com'
const PREFIX = process.env.APP_PREFIX ?? ''
const FILES = join(homedir(), 'Downloads', 'inflozo-images')
const PHOTOS = ['harbour.jpg', 'street.jpg', 'portrait.jpg']
const MB = 1024 * 1024
const OVER = 312 * MB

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
const taken = all.some((u) => u.email === EMAIL)
console.log(`note  users: ${all.length}; ${EMAIL} ${taken ? 'exists' : 'is free'}`)
if (process.argv.includes('--check')) process.exit(0)
if (taken) throw new Error('the address already exists: plant under a fresh one, or ask the owner')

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
  return {
    id: made.data.user.id,
    header: parts.map(([n, v]) => `${n}=${v}`).join('; '),
    cookies: parts.map(([name, v]) => ({ name, value: v, url: APP, httpOnly: true, secure: APP.startsWith('https:'), sameSite: 'Lax' })),
  }
}
const rows = async (id) => {
  const { data, error } = await admin.from('assets').select('id, display_name, stored_bytes').eq('user_id', id)
  if (error) throw new Error(`the rows could not be read: ${error.code}`)
  return data
}

/** A project's Home saved through the app's own save, its first `n` sections each naming one of `ids` */
async function saveNaming(who, projectId, ids) {
  const [{ data: home, error }, { data: project, error: unread }] = await Promise.all([
    admin.from('project_templates').select('doc').eq('project_id', projectId).eq('template_key', 'home').single(),
    admin.from('projects').select('revision').eq('id', projectId).single(),
  ])
  if (error || unread) throw new Error(`the project could not be read: ${(error ?? unread).code}`)
  ids.forEach((id, n) => (home.doc.instances[n].content.picture = id))
  const r = await fetch(`${APP}${PREFIX}/projects/${projectId}/sync`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: who.header }, body: JSON.stringify({ base: project.revision, docs: { home: home.doc } }) })
  const body = await r.json().catch(() => null)
  if (r.status !== 200 || body?.applied !== true) throw new Error(`the save answered HTTP ${r.status}`)
  return home.doc.instances.slice(0, ids.length).map((i) => i.layerName)
}

const browser = await chromium.launch()
try {
  const who = await account(EMAIL)
  console.log(`note  ${EMAIL} is ${who.id}`)
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await c.addCookies(who.cookies)
  const page = await c.newPage()
  const open = async () => {
    await page.goto(`${APP}${PREFIX}/assets`, { waitUntil: 'load' })
    await page.waitForFunction(() => Object.keys(document.querySelector('#asset-files') ?? {}).some((k) => k.startsWith('__react')))
  }
  await open()
  await page.locator('#asset-files').setInputFiles(PHOTOS.map((f) => join(FILES, f)))
  for (let i = 0; i < 90 && (await rows(who.id)).length < PHOTOS.length; i += 1) await page.waitForTimeout(2000)
  const landed = await rows(who.id)
  check(`${PHOTOS.join(', ')} uploaded through the app`, landed.length === PHOTOS.length, landed.map((r) => r.display_name))
  const idOf = (name) => landed.find((r) => r.display_name === name)?.id

  const orbit = await seed({ email: EMAIL, name: 'Orbit Weekly' })
  const field = await seed({ email: EMAIL, name: 'Field Notes' })
  const orbitSections = await saveNaming(who, orbit.id, [idOf('harbour.jpg')])
  const fieldSections = await saveNaming(who, field.id, [idOf('harbour.jpg'), idOf('street.jpg')])
  console.log(`note  Orbit Weekly names harbour.jpg in ${orbitSections.join(', ')}; Field Notes names harbour.jpg and street.jpg in ${fieldSections.join(', ')}`)
  // the index is written after the save's answer (`after()`): read until it is there
  const want = [`${idOf('harbour.jpg')}@${orbit.id}`, `${idOf('harbour.jpg')}@${field.id}`, `${idOf('street.jpg')}@${field.id}`].sort()
  let index = []
  for (let i = 0; i < 30; i += 1) {
    const { data } = await admin.from('asset_usages').select('asset_id, project_id').eq('user_id', who.id)
    index = (data ?? []).map((r) => `${r.asset_id}@${r.project_id}`).sort()
    if (JSON.stringify(index) === JSON.stringify(want)) break
    await page.waitForTimeout(1000)
  }
  check('the usage index, written by the app’s own save: harbour in both projects, street in Field Notes', JSON.stringify(index) === JSON.stringify(want), index.length)

  const others = landed.filter((r) => r.display_name !== 'harbour.jpg').reduce((n, r) => n + r.stored_bytes, 0)
  const { error } = await admin.from('assets').update({ stored_bytes: OVER - others }).eq('id', idOf('harbour.jpg'))
  if (error) throw new Error(`the harbour could not be grown: ${error.code}`)
  await open()
  const said = await page.locator('[role="meter"]:visible').getAttribute('aria-valuetext', { timeout: 30_000 })
  check('the meter reads the planted total, over the limit', said === spaceLabel({ plan: 'free', used: OVER }), said)
  check('Upload is greyed', (await page.locator('button:visible', { hasText: W.upload }).getAttribute('aria-disabled')) === 'true')
  const chips = {}
  // Story 8.5: `#asset-<id>` is the tile's picture (the button that opens S10d); the chip is in the tile around it
  for (const name of PHOTOS) chips[name] = await page.locator(`li:has(> #asset-${idOf(name)})`).getByText(/^Used in/).allTextContents()
  check('the chips: harbour in 2 projects, street in 1, the portrait none', JSON.stringify(chips) === JSON.stringify({ 'harbour.jpg': [W.used(2)], 'street.jpg': [W.used(1)], 'portrait.jpg': [] }), chips)
  await page.screenshot({ path: join(process.env.OUT_DIR || tmpdir(), 'plant-used-84.png') })
  await c.close()
} finally {
  await browser.close()
}
console.log(`\n${fails === 0 ? 'planted' : `${fails} FAIL — the account is left as it is, for a look`}`)
process.exit(fails === 0 ? 0 : 1)
