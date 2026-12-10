#!/usr/bin/env node
// Story 8.5's Deploy: the account the owner's manual test signs in as, planted on production.
//
//   node --env-file=tools/probe/.env tools/probe/plant-assets-85.mjs <email>          # plant
//   node --env-file=tools/probe/.env tools/probe/plant-assets-85.mjs <email> --check  # only say whether it exists
//
// Node 24. Keys reach it through process.env only (--env-file keeps them off the command line) and it prints none. IT WRITES TO
// PRODUCTION: one account, its images and its two projects, and nothing of anybody else's — so it needs the owner's go in that session,
// and it refuses an address that already exists. It deletes nothing: the account is the owner's to test, and goes at Done, on his go,
// with its folder emptied first (a cascade removes no bytes, AD-32).
//
// Two photos go up through the app's own Upload — harbour.jpg and garden.jpg — so every tile is real and each row keeps the customer's
// own file (`source_mime`, `source_bytes`: S10d's "optimized from JPG" and the size struck). Two projects, Orbit Weekly and Field Notes,
// are seeded as the editor's fixture is (`seed-editor-project.mjs`), and their Home pages are saved THROUGH THE APP'S OWN SAVE
// (`/projects/<id>/sync`), each naming harbour.jpg: so the usage index is written by the code under test, never by this script. No
// library design declares an image prop before Story 9.1a, so the id sits in a section's content where the index reads every id
// (`imagesNamed`) and the canvas draws nothing (R-331 moved that hand test to 9.1, now 9.1a by R-341). The files his steps pick — lighthouse.jpg and
// photo.jpg — are only checked to be there. The controls: the rows' sources, the index's rows, the chip, and S10d opened on the harbour.
// It prints each file's size, which the manual test's "1.3 MB crossed out" and "4.2 MB" are filled in from at Deploy.
import { statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const here = createRequire(import.meta.url)
const web = createRequire(new URL('../../apps/web/package.json', import.meta.url))
const { chromium } = here('@playwright/test')
const { createClient } = web('@supabase/supabase-js')
const { ASSET_WORDS: W, bytesLabel, shrunkFrom } = await import('../../apps/web/lib/assets.ts')
const { seed } = await import('./seed-editor-project.mjs')

const { SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !SUPABASE_PUBLISHABLE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY / SUPABASE_PUBLISHABLE_KEY must be set')
const [EMAIL] = process.argv.slice(2)
if (!EMAIL?.includes('@')) throw new Error('usage: plant-assets-85.mjs <email> [--check]')
const APP = process.env.APP_ORIGIN || 'https://app.inflozo.com'
const PREFIX = process.env.APP_PREFIX ?? ''
const FILES = join(homedir(), 'Downloads', 'inflozo-images')
const PHOTOS = ['harbour.jpg', 'garden.jpg']
/** what his steps pick from the same folder, and this script never sends */
const PICKED = ['lighthouse.jpg', 'photo.jpg']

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
// his files, before anything is written: a step whose file is missing is a test he cannot run
const sizes = Object.fromEntries([...PHOTOS, ...PICKED].map((f) => [f, (() => { try { return statSync(join(FILES, f)).size } catch { return null } })()]))
for (const [f, size] of Object.entries(sizes)) console.log(`note  ${f}: ${size === null ? 'MISSING' : bytesLabel(size)}`)
if (process.argv.includes('--check')) process.exit(0)
if (taken) throw new Error('the address already exists: plant under a fresh one, or ask the owner')
if (Object.values(sizes).includes(null)) throw new Error(`a file his steps need is not in ${FILES}`)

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
  const { data, error } = await admin.from('assets').select('id, display_name, bytes, mime, source_mime, source_bytes').eq('user_id', id)
  if (error) throw new Error(`the rows could not be read: ${error.code}`)
  return data
}

/** A project's Home saved through the app's own save, its first `n` sections each naming one of `ids` (8.4's plant's) */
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
  check(`${PHOTOS.join(' and ')} uploaded through the app`, landed.length === PHOTOS.length, landed.map((r) => r.display_name))
  const rowOf = (name) => landed.find((r) => r.display_name === name)
  check('each row keeps the customer’s own file: a JPG, of the size on disk', PHOTOS.every((f) => rowOf(f)?.source_mime === 'image/jpeg' && rowOf(f)?.source_bytes === sizes[f]), landed.map((r) => `${r.display_name} ${r.source_mime} ${r.source_bytes}`))
  const harbour = rowOf('harbour.jpg')
  // (Story 8.5's Review) nothing below can be planted without it: say so, rather than fail on a missing id part-way
  if (harbour === undefined) throw new Error('harbour.jpg did not land, so no project was planted: delete the account and run this again')

  const orbit = await seed({ email: EMAIL, name: 'Orbit Weekly' })
  const field = await seed({ email: EMAIL, name: 'Field Notes' })
  const orbitSections = await saveNaming(who, orbit.id, [harbour.id])
  const fieldSections = await saveNaming(who, field.id, [harbour.id])
  console.log(`note  Orbit Weekly names harbour.jpg in ${orbitSections.join(', ')}; Field Notes in ${fieldSections.join(', ')}`)
  // the index is written after the save's answer (`after()`): read until it is there
  const want = [`${harbour.id}@${orbit.id}`, `${harbour.id}@${field.id}`].sort()
  let index = []
  for (let i = 0; i < 30; i += 1) {
    const { data } = await admin.from('asset_usages').select('asset_id, project_id').eq('user_id', who.id)
    index = (data ?? []).map((r) => `${r.asset_id}@${r.project_id}`).sort()
    if (JSON.stringify(index) === JSON.stringify(want)) break
    await page.waitForTimeout(1000)
  }
  check('the usage index, written by the app’s own save: harbour in both projects, garden in none', JSON.stringify(index) === JSON.stringify(want), index.length)

  // what his steps 1 and 2 will see
  await open()
  const tile = page.locator(`li:has(> #asset-${harbour.id})`)
  await tile.hover()
  check('the harbour’s tile says “Used in 2 projects”', (await tile.getByText(/^Used in/).allTextContents()).join() === W.used(2))
  await page.locator(`#asset-${harbour.id}`).click()
  const details = page.locator('dialog[open][aria-label^="Details of"]')
  await details.locator('h3', { hasText: W.used(2) }).waitFor({ timeout: 30_000 }).catch(() => {})
  const said = (await details.innerText()).replace(/\s+/g, ' ')
  const struck = shrunkFrom(harbour.source_bytes, harbour.bytes)
  check('S10d on the harbour: WebP optimized from JPG, its size with the JPG’s struck, both projects, and the four buttons',
    // (Story 8.5's Deploy) the list's heading is CSS `uppercase` and innerText returns it upper-cased: run 1's only FAIL was this comparison
    said.includes(W.optimizedFrom('JPG')) && struck !== null && said.includes(struck) && said.toLowerCase().includes(W.used(2).toLowerCase()) && said.includes('Orbit Weekly') && said.includes('Field Notes') &&
      [W.copyUrl, W.download, W.replaceFile, W.delete].every((b) => said.includes(b)), said.slice(0, 400))
  console.log(`note  for the manual test: harbour.jpg is ${bytesLabel(harbour.source_bytes)} (struck) and ${bytesLabel(harbour.bytes)} stored; photo.jpg is ${bytesLabel(sizes['photo.jpg'])}`)
  await page.screenshot({ path: join(process.env.OUT_DIR || tmpdir(), 'plant-details-85.png') })
  await c.close()
} finally {
  await browser.close()
}
console.log(`\n${fails === 0 ? 'planted' : `${fails} FAIL — the account is left as it is, for a look`}`)
process.exit(fails === 0 ? 0 : 1)
