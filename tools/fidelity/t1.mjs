// Story 7.34 — T1'S DOOR: the one place the fidelity lane reads or writes the test server (`ghost6.inflozo.com`; R-238, T1 alone).
//
// T1 IS LEFT AS IT WAS FOUND. A run starts only while T1 wears Ghost's own theme; the theme to put back is saved to a file before
// the first write, so `node tools/fidelity/t1.mjs --restore` (the run's second step) knows it however the run ended; and before
// every upload T1 is asked what it wears — another theme means someone is using it, so the run stops and leaves theirs on.
//
// Every Admin request is the product's own (`adminRequest`), and its answers are read by the product's own rules. Two keys are
// enough, GitHub's two; the staff token is `routes`' alone. Keys come from the environment or tools/probe/.env, read here, in
// this process: never an argument, never printed.

import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SELF = fileURLToPath(import.meta.url)
const REPO = join(dirname(SELF), '..', '..')
const { adminRequest } = await import(join(REPO, 'apps/web/server/ghost-admin/admin-rule.ts'))
const { activateAnswer, uploadAnswer } = await import(join(REPO, 'apps/web/lib/deploy.ts'))
const { ROUTES_PATH, routesForm } = await import(join(REPO, 'apps/web/lib/routes-upload.ts'))

/** The one theme this lane uploads, outside the recorders' `inflozo-probe-` guard: an Admin key cannot delete a theme, so it stays. */
export const THEME = 'inflozo-fidelity'
/** Ghost's own themes: T1 wearing anything else is in use. */
export const AT_REST = ['casper', 'source']
/** The two probe members R-322 keeps on T1, by the visitor the canvas draws. */
const MEMBERS = { free: 'inflozo-fidelity-free@example.com', paid: 'inflozo-fidelity-paid@example.com' }
/** What changes every page whatever the theme does: T1 holding one is no ground for a comparison. */
const PREMISES = { codeinjection_head: 'code injection', codeinjection_foot: 'code injection', heading_font: 'a font chosen in Ghost Admin', body_font: 'a font chosen in Ghost Admin' }

const STATE = join(REPO, 'tools/fidelity/.t1-state.json')

/** A sentence for the sheet: nothing was compared, and T1 needs nothing from us. */
export class Refused extends Error {}
/** Someone else's theme is on: the run stops, and theirs stays. */
export class InUse extends Error {}

export function keys(staff = false) {
  const names = ['GHOST6_URL', 'GHOST6_ADMIN_API_KEY', 'GHOST6_CONTENT_API_KEY', ...(staff ? ['GHOST6_STAFF_ACCESS_TOKEN'] : [])]
  const file = join(REPO, 'tools/probe/.env')
  const held = existsSync(file) ? Object.fromEntries(readFileSync(file, 'utf8').split('\n').flatMap((l) => { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); return m && names.includes(m[1]) ? [[m[1], m[2].trim()]] : [] })) : {}
  const env = Object.fromEntries(names.map((n) => [n, process.env[n] || held[n]]))
  const missing = names.filter((n) => !env[n])
  if (missing.length > 0) throw new Refused(`${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} in neither the environment nor tools/probe/.env, so nothing was compared`)
  return { url: new URL(env.GHOST6_URL).origin, admin: env.GHOST6_ADMIN_API_KEY, content: env.GHOST6_CONTENT_API_KEY, staff: env.GHOST6_STAFF_ACCESS_TOKEN }
}

export function door(key, { fetch: ask = fetch, state = STATE } = {}) {
  const scrub = (s) => [key.admin, key.content, key.staff].filter(Boolean).flatMap((k) => [k, ...k.split(':')]).reduce((t, k) => t.split(k).join('<key>'), String(s))
  const send = async (credential, method, path, body) => {
    const { url, init } = adminRequest({ credential, siteUrl: key.url, method, path, body, major: 6 })
    try {
      const r = await ask(url, { ...init, signal: AbortSignal.timeout(120_000) })
      const text = await r.text()
      let json = null
      try { json = text ? JSON.parse(text) : null } catch { /* not JSON: routes.yaml, or a proxy's page */ }
      return { ok: r.ok, status: r.status, body: json, text }
    } catch (e) {
      throw new Error(scrub(`T1 did not answer ${method} ${path.split('?')[0]}: ${e.message}`))
    }
  }
  const admin = (method, path, body) => send(key.admin, method, path, body)
  const good = (what, r) => { if (!r.ok) throw new Error(scrub(`T1 answered ${what} with HTTP ${r.status}${r.body?.errors?.[0]?.message ? `: ${r.body.errors[0].message}` : ''}`)); return r }
  const settings = async () => Object.fromEntries((good('GET settings/', await admin('GET', 'settings/')).body.settings ?? []).map((s) => [s.key, s.value]))
  const active = async () => {
    const name = (await settings()).active_theme
    if (typeof name !== 'string') throw new Error('T1 named no active theme')
    return name
  }
  const saved = () => (existsSync(state) ? JSON.parse(readFileSync(state, 'utf8')) : null)
  const save = (s) => writeFileSync(state, JSON.stringify(s))
  const activate = async (name) => {
    const r = await admin('PUT', `themes/${name}/activate/`)
    if (!('ok' in activateAnswer(r))) good(`the activation of ${name}`, { ...r, ok: false })
  }
  /** the theme T1 wore when this run began, once `begin` has held */
  let previous = null
  let shipped = false

  return {
    /** The premises, read before anything is written; answers the theme to put back. */
    async begin() {
      const s = await settings()
      if (s.active_theme === THEME) throw new Refused(`T1 is wearing ${THEME}, so nothing was compared: an earlier run did not put its theme back. Run: pnpm fidelity --restore`)
      if (!AT_REST.includes(s.active_theme)) throw new Refused(`T1 is wearing ${s.active_theme}, so nothing was compared`)
      for (const [k, what] of Object.entries(PREMISES)) {
        if (!(k in s)) throw new Refused(`T1 did not say whether it holds ${what} (${k}), so nothing was compared`)
        if (s[k] !== null && s[k] !== '') throw new Refused(`T1 holds ${what} (${k}), which no theme draws, so nothing was compared`)
      }
      previous = s.active_theme
      return previous
    },

    /** The theme on T1, live: the first is activated, and every later upload under the active theme's name is live at once (§86). */
    async upload(zip) {
      if (previous === null) throw new Error('the premises were not read, so nothing is uploaded')
      const now = await active()
      if (now !== (shipped ? THEME : previous)) throw new InUse(`T1 is now wearing ${now}: someone is using it, so the run stopped and left it on`)
      if (!shipped) save({ theme: previous })
      const form = new FormData()
      form.append('file', new Blob([zip], { type: 'application/zip' }), `${THEME}.zip`)
      const r = await admin('POST', 'themes/upload/', form)
      const answer = uploadAnswer(r)
      if (!('ok' in answer)) good('the upload', { ...r, ok: false })
      if (!shipped) await activate(THEME)
      else if (!answer.active) throw new InUse(`T1 took the upload and it is not live, so another theme is on: the run stopped and left it on`)
      shipped = true
    },

    /** T1 put back, and read back: the sentence for the sheet. With nothing saved there is nothing to put back. */
    async restore() {
      const s = saved()
      if (s === null) return null
      const said = []
      if (s.routes !== undefined) {
        const read = async () => good(`GET ${ROUTES_PATH}`, await send(key.staff, 'GET', ROUTES_PATH)).text
        const now = await read()
        if (now === s.sent) {
          good(`POST ${ROUTES_PATH}`, await send(key.staff, 'POST', ROUTES_PATH, routesForm(s.routes)))
          if (await read() !== s.routes) throw new Error(`T1's routes.yaml was put back and does not read back as it was; its own is in ${state}`)
          said.push("T1's routes.yaml is back, byte for byte")
        } else if (now !== s.routes) said.push("T1's routes.yaml was changed by someone else during the run, and theirs was left")
      }
      const on = await active()
      if (on === THEME) {
        await activate(s.theme)
        const now = await active()
        if (now !== s.theme) throw new Error(`${s.theme} was put back on T1, which still says it wears ${now}`)
      } else if (on !== s.theme) said.push(`T1 is wearing ${on}, which is not this run's, and it was left on`)
      if (on === THEME || on === s.theme) said.push(`T1 wears ${s.theme}, read back`)
      rmSync(state, { force: true })
      return said.join(' · ')
    },

    /** T1's own content, by the Content API: what the pages are found in. */
    async content(path) {
      const r = await ask(`${key.url}/ghost/api/content/${path}${path.includes('?') ? '&' : '?'}key=${key.content}`, { headers: { 'Accept-Version': 'v6.0' } })
      if (!r.ok) throw new Error(`T1's Content API answered ${path.split('?')[0]} with HTTP ${r.status}`)
      return r.json()
    },

    /** The page a probe member is signed in by, once: the member is found, or made the first time. */
    async signIn(member) {
      const email = MEMBERS[member]
      const found = good('GET members/', await admin('GET', `members/?filter=${encodeURIComponent(`email:'${email}'`)}&limit=1`)).body.members[0]
      let m = found
      if (m === undefined) {
        const tier = member === 'paid' ? good('GET tiers/', await admin('GET', `tiers/?filter=${encodeURIComponent('type:paid+active:true')}&limit=1`)).body.tiers[0] : null
        if (tier === undefined) throw new Error('T1 has no paid tier, so no Paid member can be signed in')
        m = good('POST members/', await admin('POST', 'members/', { members: [{ email, name: `Fidelity ${member}`, note: 'Kept by Inflozo’s nightly comparison (R-322)', newsletters: [], ...(tier === null ? {} : { tiers: [{ id: tier.id }] }) }] })).body.members[0]
      }
      if (member === 'free' ? m.status !== 'free' : !['paid', 'comped'].includes(m.status)) throw new Error(`T1's ${member} probe member is ${m.status}`)
      const url = good('GET members/…/signin_urls/', await admin('GET', `members/${m.id}/signin_urls/`)).body.member_signin_urls?.[0]?.url
      if (typeof url !== 'string' || new URL(url).origin !== key.url) throw new Error('T1 answered no sign-in address')
      return url
    },

    /** Is this who Ghost says is signed in (`members/api/member/`)? */
    isProbe: (member, who) => who?.email === MEMBERS[member],

    /** `routes.yaml` uploaded with the staff token, T1's own saved first. Only once this run's theme is on. */
    async routes(text) {
      if (!shipped) throw new Error('no theme of this run is on T1, so its routes are not touched')
      const original = good(`GET ${ROUTES_PATH}`, await send(key.staff, 'GET', ROUTES_PATH)).text
      if (original.length === 0) throw new Error("T1's routes.yaml read back empty, so nothing is uploaded over it")
      save({ ...saved(), routes: original, sent: text })
      good(`POST ${ROUTES_PATH}`, await send(key.staff, 'POST', ROUTES_PATH, routesForm(text)))
    },
  }
}

if (process.argv[1] === SELF) {
  if (process.argv[2] !== '--restore') { console.error('node tools/fidelity/t1.mjs --restore'); process.exit(2) }
  try {
    const left = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : null
    if (left !== null) console.log(await door(keys(left.routes !== undefined)).restore())
  } catch (e) {
    console.error(`T1 WAS NOT PUT BACK — ${e.message}`)
    process.exitCode = 1
  }
}
